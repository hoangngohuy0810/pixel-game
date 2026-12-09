import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { PlanetGrid } from '../src/world/PlanetGrid.ts';
import { generateMap } from '../src/world/MapGenerator.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
test('phase 6: deterministic rare generation; every heavy cluster has two or three cells and normal lanes stay open', () => {
  for (const seed of [68142, 9123, 2026]) {
    const g = generateMap(seed, true);
    assert.deepEqual(g.type, generateMap(seed, true).type);
    const seen = new Uint8Array(4096);
    let cores = 0;
    for (let i = 0; i < 4096; i++)
      if (g.type[i] === 3 && !seen[i]) {
        const todo = [i];
        seen[i] = 1;
        let count = 0;
        while (todo.length) {
          const j = todo.pop()!;
          count++;
          for (const d of [-64, -1, 1, 64])
            if (g.type[j + d] === 3 && !seen[j + d]) {
              seen[j + d] = 1;
              todo.push(j + d);
            }
        }
        assert(count === 2 || count === 3);
        cores += count;
      }
    assert(cores >= 20);
    assert(g.type.includes(4));
    assert(g.type.includes(5));
    for (let i = 0; i < 4096; i++)
      if ((i % 64) % 8 === 0 || Math.floor(i / 64) % 8 === 0) assert.notEqual(g.type[i], 3);
  }
});
test('phase 6: heavy capacity gate and half-speed laden return; resonance damages only 8 ordinary neighbors', () => {
  const s = new Simulation();
  s.grid = new PlanetGrid();
  const i = 32 * 64 + 38;
  s.grid.set(i, 3);
  assert.equal(s.findTarget(s.harvesters[0]), -1);
  s.harvesters[0].capacity = 4;
  assert.equal(s.findTarget(s.harvesters[0]), i);
  const h = s.harvesters[0];
  h.x = s.grid.stationX + 100;
  h.y = s.grid.stationY;
  h.receive(3);
  h.state = 'RETURNING';
  h.update(s, 0.1);
  assert.equal(h.x, s.grid.stationX + 92);
  s.grid = new PlanetGrid();
  const center = 32 * 64 + 32;
  for (let oy = -1; oy <= 1; oy++)
    for (let ox = -1; ox <= 1; ox++) s.grid.set(center + oy * 64 + ox, !ox && !oy ? 5 : 2);
  s.hitTile(center, 80);
  for (let oy = -1; oy <= 1; oy++)
    for (let ox = -1; ox <= 1; ox++)
      if (ox || oy) assert.equal(s.grid.hp[center + oy * 64 + ox], 5);
  assert.equal(s.orbs.count, 1);
});
test('phase 6: Zero-G requires manual cursor or unlocked magnet, respects full hopper; tech purchases are atomic', () => {
  const s = new Simulation();
  s.harvesters.length = 0;
  const i = s.orbs.spawn(70, 80, 4);
  s.cursor(70, 80, 0);
  assert.equal(s.orbs.owner[i], -2);
  for (let n = 0; n < 5; n++) s.hopper.push(1);
  for (let n = 0; n < 300; n++) s.updateOrbs(1 / 60);
  assert(s.orbs.active[i]);
  assert.equal(s.hopper.count, 5);
  s.hopper.shift();
  s.updateOrbs(1 / 60);
  assert.equal(s.orbs.count, 0);
  assert.equal(s.hopper.count, 5);
  assert.equal(s.unlockTech(0), false);
  s.cores = s.techCost(0) + s.techCost(1);
  assert(s.unlockTech(0));
  assert(s.unlockTech(1));
  assert.equal(s.cores, 0);
  assert.equal(s.unlockTech(0), false);
});
test('phase 6: save roundtrip preserves entire physical resource pipeline and deterministic continuation; corrupt saves rejected', () => {
  const s = new Simulation();
  s.dust = 150;
  s.economy.buy(s, 2);
  s.economy.buy(s, 3);
  for (let n = 0; n < 60 * 80; n++) s.update(1 / 60);
  const json = JSON.stringify(snapshot(s)),
    r = restore(json);
  assert(r);
  assert.deepEqual(snapshot(r), snapshot(s));
  for (let n = 0; n < 60 * 30; n++) {
    s.update(1 / 60);
    r.update(1 / 60);
  }
  assert.deepEqual(snapshot(r), snapshot(s));
  assert.equal(restore('{bad'), null);
  const bad = JSON.parse(json);
  bad.grid[1][0] = 3;
  assert.equal(restore(JSON.stringify(bad)), null);
  bad.version = 999;
  assert.equal(restore(JSON.stringify(bad)), null);
});
test('regression: zoomed-in macro timer, float dust clamping, and Zero-G horizontal drift stay valid across save/restore', () => {
  const s = new Simulation();
  s.zoom = 2.5;
  for (let n = 0; n < 60; n++) s.update(1 / 60);
  assert.equal(s.macro.timer, 0);
  const restoredZoom = restore(JSON.stringify(snapshot(s)));
  assert(restoredZoom);
  assert.equal(restoredZoom.zoom, 2.5);

  const s2 = new Simulation();
  s2.dust = s2.economy.cost(0) - 1e-12;
  assert.equal(s2.economy.buy(s2, 0), true);
  assert.equal(s2.dust, 0);
  assert(restore(JSON.stringify(snapshot(s2))));

  const s3 = new Simulation();
  const zeroTile = s3.grid.type.indexOf(4);
  assert(zeroTile >= 0);
  s3.hitTile(zeroTile, 255);
  const idx = s3.orbs.active.indexOf(1);
  assert(idx >= 0);
  const startX = s3.orbs.x[idx];
  for (let n = 0; n < 2000; n++) s3.updateOrbs(1);
  assert(Math.abs(s3.orbs.x[idx] - startX) < 2);
  assert.equal(s3.orbs.y[idx], -310);
  assert(restore(JSON.stringify(snapshot(s3))));
});
