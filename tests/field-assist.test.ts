import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { PlanetGrid, Tile, cellAt } from '../src/world/PlanetGrid.ts';
import { Harvester } from '../src/entities/Harvester.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';

function mining(type = Tile.STONE) {
  const s = new Simulation(733);
  s.grid = new PlanetGrid('asteroid');
  const tile = cellAt(20, 4);
  s.grid.set(tile, type);
  const h = s.harvesters[0],
    point = s.navigation.miningPoint(s.grid, tile)!;
  h.x = point.x;
  h.y = point.y;
  h.target = tile;
  h.targetBeaconRevision = s.beacon.revision;
  h.state = 'MINING';
  return { s, h, tile };
}

test('assist is one exclusive renewable hold, capped at +50%, not stacked by repeated calls', () => {
  const { s, h, tile } = mining();
  for (let i = 0; i < 100; i++) assert(s.assistHarvester(0));
  h.update(s, 0.1);
  assert.equal(s.grid.hp[tile], 28);
  assert(Math.abs(h.miningBank - 0.4) < 1e-9);
  const other = new Harvester(1, h.x, h.y);
  other.x = h.x;
  other.state = 'MINING';
  other.target = tile;
  s.harvesters.push(other);
  assert(s.assistHarvester(1));
  assert.equal(s.fieldAssistMultiplier(0), 1);
  assert.equal(s.fieldAssistMultiplier(1), 1.5);
  s.time += 0.21;
  assert.equal(s.assistedHarvesterId, -1);
  assert.equal(s.fieldAssistMultiplier(1), 1);
  assert(s.assistHarvester(0));
  s.assistHarvester(null);
  assert.equal(s.fieldAssistMultiplier(0), 1);
});

test('assist rejects work already at bench, stale targets, Heavy Core capacity and non-working states', () => {
  const { s, h } = mining(Tile.HEAVY);
  assert(!s.canAssistHarvester(0));
  h.capacity = 4;
  assert(s.canAssistHarvester(0));
  s.hopper.push(Tile.DUST);
  assert(!s.canAssistHarvester(0));
  s.hopper.shift();
  s.refinery.active[0] = 1;
  assert(!s.canAssistHarvester(0));
  s.refinery.active[0] = 0;
  s.beacon.set(100, 100);
  assert(!s.canAssistHarvester(0));
  h.state = 'IDLE';
  assert(!s.canAssistHarvester(0));
  assert(!s.assistHarvester(100));
});

test('early dispatch sends only genuine legal cargo without granting resources or taking a pending pickup', () => {
  const { s, h } = mining();
  assert(!s.dispatchEarly(0));
  h.capacity = 4;
  h.receive(Tile.HEAVY);
  h.state = 'MINING';
  const before = { dust: s.dust, remaining: s.grid.remaining, pending: s.pendingResources };
  assert(s.dispatchEarly(0));
  assert.equal(h.state, 'RETURNING');
  assert.equal(h.count, 1);
  assert.equal(h.load, 3);
  assert.deepEqual(
    { dust: s.dust, remaining: s.grid.remaining, pending: s.pendingResources },
    before,
  );
  assert(!s.dispatchEarly(0));
  h.state = 'PICKUP';
  assert(!s.dispatchEarly(0));
  h.state = 'WAITING';
  assert(!s.dispatchEarly(0));
  h.state = 'IDLE';
  h.load = 2;
  assert(!s.dispatchEarly(0));
  h.load = 3;
  h.capacity = 2;
  assert(!s.dispatchEarly(0));
});

test('assisted travel retains wall routing and speed budget; unloading and real pickup preserve counts', () => {
  const { s, h } = mining();
  h.capacity = 4;
  h.receive(Tile.DUST);
  h.state = 'RETURNING';
  h.x = 52;
  h.y = 4;
  for (let y = -36; y <= 36; y += 8) s.grid.set(cellAt(28, y), Tile.STONE);
  for (let n = 0; n < 600 && h.count; n++) {
    const old = { x: h.x, y: h.y };
    s.assistHarvester(0);
    h.update(s, 1 / 60);
    assert(s.navigation.segmentClear(s.grid, old.x, old.y, h.x, h.y));
    assert(Math.hypot(h.x - old.x, h.y - old.y) <= (h.speed * 2.5 * 1.5) / 60 + 1e-7);
  }
  assert.equal(h.count, 0);
  assert.equal(s.hopper.count, 1);
  assert.equal(s.delivered, 1);
  assert.equal(s.dust, 0);
});

test('passive simulation and legacy save schema remain identical without assistance', () => {
  const a = new Simulation(101),
    b = new Simulation(101);
  for (let i = 0; i < 900; i++) {
    b.assistHarvester(null);
    assert(!b.assistHarvester(100));
    a.update(1 / 60);
    b.update(1 / 60);
  }
  assert.deepEqual(snapshot(a), snapshot(b));
  const h = b.harvesters.find((x) => b.canAssistHarvester(x.id));
  if (h) {
    const before = snapshot(b);
    b.assistHarvester(h.id);
    assert.deepEqual(snapshot(b), before);
  }
  const restored = restore(JSON.stringify(snapshot(b)));
  assert(restored);
  assert.equal(restored.assistedHarvesterId, -1);
});

test('seed733 optional help creates no free ore: every delivered item came from existing mined resources', () => {
  const s = new Simulation(733),
    total = s.grid.remaining;
  for (let n = 0; n < 7200; n++) {
    if (s.hopper.count) s.refinery.loadBatch(s);
    for (let i = 0; i < s.refinery.size; i++) s.refinery.strike(s, i);
    const h = s.harvesters.find((x) => s.canAssistHarvester(x.id));
    if (h) s.assistHarvester(h.id);
    s.update(1 / 60);
    assert.equal(s.grid.remaining + s.pendingResources + s.refined, total);
  }
  assert(s.refined > 0);
});
