import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { PlanetGrid, Tile, type MapLayout } from '../src/world/PlanetGrid.ts';

const ZOOMS = [0.1, 1, 1.49, 1.5, 2, 6];
const cells = Array.from({ length: 16 }, (_, n) => Math.floor(n / 4) * 64 + n % 4);
function cluster(zoom: number, resonance: boolean, total = 16): Simulation {
  const s = new Simulation(123);
  s.grid = new PlanetGrid();
  s.harvesters.length = 0;
  s.zoom = zoom;
  s.superResonance = resonance;
  cells.slice(0, total).forEach((i, n) => s.grid.set(i, n === total - 1 ? Tile.HEAVY : n % 2 + 1));
  return s;
}
function conservation(s: Simulation): void {
  assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
}
function advanceMacro(s: Simulation, seconds = 1): void {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) s.macro.update(s, 1 / 60);
}
function physical(s: Simulation) {
  const d = snapshot(s);
  return { grid: d.grid, orbs: d.orbs, dust: d.dust, cores: d.cores, refined: d.refined,
    macro: d.macro, hopper: d.hopper, ships: d.ships, refinery: d.refinery };
}

test('Macro cleanup is zoom independent with strict normal/resonance thresholds and conserved pickups', () => {
  for (const resonance of [false, true]) {
    // 12/16 and 9/15 are exactly 75% and 60%, respectively.
    const total = resonance ? 15 : 16;
    const exact = resonance ? 9 : 12;
    let expected: ReturnType<typeof physical> | undefined;
    for (const zoom of ZOOMS) {
      const s = cluster(zoom, resonance, total);
      for (const i of cells.slice(0, exact)) s.hitTile(i, 255);
      advanceMacro(s);
      assert.equal(s.grid.remaining, total - exact, `must not trigger at exact threshold, zoom ${zoom}`);
      assert.equal(s.macro.cleaned, 0);
      s.hitTile(cells[exact], 255);
      advanceMacro(s);
      assert.equal(s.grid.remaining, 1);
      assert.equal(s.grid.type[cells[total - 1]], Tile.HEAVY);
      assert.equal(s.macro.cleaned, total - exact - 2);
      assert.equal(s.orbs.count, total - 1);
      assert.equal(s.dust, 0);
      assert.equal(s.cores, 0);
      conservation(s);
      if (expected) assert.deepEqual(physical(s), expected, `zoom ${zoom}, resonance ${resonance}`);
      else expected = physical(s);
    }
  }
});

test('Macro keeps its scan interval, fade delay, 4x4 boundary and all rare types intact', () => {
  for (const rare of [Tile.HEAVY, Tile.ZERO, Tile.RESONANT]) {
    const s = cluster(2, false);
    const rareCell = cells[15];
    s.grid.type[rareCell] = s.grid.original[rareCell] = rare;
    // A neighboring block must not inherit this block\'s cleared fraction.
    s.grid.set(4, Tile.DUST);
    for (const i of cells.slice(0, 13)) s.hitTile(i, 255);
    s.macro.update(s, 0.19);
    assert.equal(s.macro.fading[0], 0);
    s.macro.update(s, 0.011);
    assert(s.macro.fading[0] > 0 && s.macro.fading[0] < 0.02);
    s.macro.update(s, 0.3);
    assert.equal(s.macro.cleaned, 0);
    s.macro.update(s, 0.04);
    assert.equal(s.macro.cleaned, 2);
    assert.equal(s.grid.type[rareCell], rare);
    assert.equal(s.grid.type[4], Tile.DUST);
    conservation(s);
  }
});

function savedPipeline(layout: MapLayout, relay: boolean, zoom: number): Simulation {
  const s = new Simulation(68142, layout);
  s.relay = relay;
  s.zoom = zoom;
  s.beacon.set(0, 0);
  const block = Array.from({ length: 256 }, (_, b) => {
    const x = (b % 16) * 4, y = Math.floor(b / 16) * 4;
    return cells.map(i => i + y * 64 + x).filter(i => s.grid.original[i]);
  }).find(indices => indices.length >= 8 && indices.every(i => s.grid.type[i] <= 2));
  assert(block, 'seed must have a populated ordinary block');
  const removed = Math.floor(block.length * 0.75) + 1;
  for (const i of block.slice(0, removed)) s.hitTile(i, 255);
  // Move real, mined resources between each physical container, never minting any.
  const orbIds = Array.from({ length: s.orbs.capacity }, (_, i) => i).filter(i => s.orbs.active[i]);
  const take = () => { const i = orbIds.shift()!; const t = s.orbs.type[i]; s.orbs.remove(i); return t; };
  s.harvesters[0].receive(take());
  s.harvesters[0].state = 'RETURNING';
  s.hopper.push(take());
  s.refinery.loadBatch(s);
  s.hopper.push(take());
  s.macro.update(s, 0.2);
  assert(s.macro.fading.some(f => f > 0));
  conservation(s);
  return s;
}

test('legacy versions 1-5 retain relay, queued cargo and pending Macro fade without loss or duplication', () => {
  for (const version of [1, 2, 3, 4, 5]) for (const relay of [false, true]) for (const zoom of ZOOMS) {
    const s = savedPipeline(version < 3 ? 'asteroid' : 'continent', relay, zoom);
    const old = JSON.parse(JSON.stringify(snapshot(s)));
    old.version = version;
    if (version < 3) { delete old.mapLayout; delete old.revealed; }
    if (version === 1) delete old.refinery.drop;
    const r = restore(JSON.stringify(old));
    assert(r, `version ${version}, relay ${relay}, zoom ${zoom}`);
    assert.equal(r.relay, relay);
    assert.equal(r.zoom, zoom);
    assert.deepEqual(r.macro.fading, s.macro.fading);
    assert.equal(r.harvesters[0].count, 1);
    assert.equal(r.hopper.count, 1);
    assert.equal(r.refinery.count, 1);
    conservation(r);
    const twin = restore(JSON.stringify(snapshot(r)));
    assert(twin);
    for (let n = 0; n < 120; n++) {
      r.update(1 / 60);
      twin.update(1 / 60);
      conservation(r);
      conservation(twin);
    }
    assert.deepEqual(snapshot(r), snapshot(twin));
    assert(r.macro.cleaned > 0);
    assert(restore(JSON.stringify(snapshot(r))));
  }
});

test('realistic legacy high-zoom elapsed timers restore once without catch-up or pipeline loss', () => {
  for (const version of [1, 2, 3, 4, 5]) for (const relay of [false, true]) {
    const s = savedPipeline(version < 3 ? 'asteroid' : 'continent', relay, 2);
    // Exact baseline inactive-scan branch: at zoom 2 without resonance every
    // frame adds dt but never resets timer. Start before the pending fade;
    // no other baseline Macro work happens when the fading array is empty.
    let legacyTimer = 0;
    for (let frame = 0; frame < 120; frame++) legacyTimer += 1 / 60;
    assert(legacyTimer > 1.99);
    s.time = legacyTimer;
    s.macro.timer = legacyTimer;
    const old = JSON.parse(JSON.stringify(snapshot(s)));
    old.version = version;
    if (version < 3) { delete old.mapLayout; delete old.revealed; }
    if (version === 1) delete old.refinery.drop;
    const r = restore(JSON.stringify(old));
    assert(r, `old zoom-gated timer, version ${version}, relay ${relay}`);
    assert.equal(r.macro.timer, 0.2);
    assert.equal(r.macro.cleaned, old.macro.cleaned);
    assert.deepEqual(Array.from(r.macro.fading), old.macro.fading);
    assert.deepEqual(snapshot(r).ships, old.ships);
    assert.deepEqual(snapshot(r).hopper, old.hopper);
    assert.deepEqual(snapshot(r).orbs, old.orbs);
    assert.equal(r.dust, old.dust);
    assert.equal(r.refinery.count, s.refinery.count);
    conservation(r);
    const twin = restore(JSON.stringify(snapshot(r)))!;
    assert(twin);
    r.macro.update(r, 1 / 60);
    twin.macro.update(twin, 1 / 60);
    assert.equal(r.macro.timer, 0);
    assert.equal(r.macro.cleaned, old.macro.cleaned, 'overdue scan cannot skip pending fade');
    assert.equal(r.dust, old.dust);
    for (let n = 0; n < 120; n++) {
      r.update(1 / 60); twin.update(1 / 60);
      conservation(r); conservation(twin);
    }
    assert.deepEqual(snapshot(r), snapshot(twin));
    assert(r.macro.cleaned > old.macro.cleaned);
    assert(restore(JSON.stringify(snapshot(r))));
  }
});

test('Macro timer migration preserves active phases and rejects malformed or absurd elapsed time', () => {
  const old = snapshot(new Simulation(68142));
  for (const timer of [0, 0.1, 0.2, 0.3, 0.300001, 2, 86400, 1e9]) {
    old.macro.timer = timer;
    const restored = restore(JSON.stringify(old));
    assert(restored, `timer ${timer}`);
    assert.equal(restored.macro.timer, timer > 0.3 ? 0.2 : timer);
  }
  for (const timer of [-1, -Number.EPSILON, 1e9 + 1, Number.MAX_VALUE, NaN, Infinity, -Infinity]) {
    old.macro.timer = timer;
    assert.equal(restore(JSON.stringify(old)), null, `invalid timer ${timer}`);
  }
  const raw = JSON.stringify({ ...old, macro: { ...old.macro, timer: 0 } });
  assert.equal(restore(raw.replace('"timer":0', '"timer":1e999')), null);
});
