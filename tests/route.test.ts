import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { generateLegacyMap } from '../src/world/MapGenerator.ts';
import { PlanetGrid, TILE, worldX, worldY, cellAt } from '../src/world/PlanetGrid.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';

test('invisible routes follow the complete segment in all directions with connected grid steps', () => {
  for (let seed = 1; seed <= 20; seed++)
    for (const [x, y] of [
      [220, -180],
      [-220, -200],
      [220, 200],
      [-220, 200],
      [0, 250],
      [250, 0],
    ]) {
      const s = new Simulation(seed, 'asteroid');
      s.beacon.set(x, y);
      s.route.ensure(s.grid, s.beacon);
      assert.equal(s.route.destination, cellAt(x, y));
      let projection = -Infinity;
      for (let n = 0; n < s.route.count; n++) {
        const i = s.route.cells[n],
          tx = worldX(i),
          ty = worldY(i),
          d = Math.hypot(x, y);
        assert(Math.abs(tx * y - ty * x) / d <= TILE / Math.sqrt(2) + 1e-6);
        const next = tx * x + ty * y;
        assert(next >= projection);
        projection = next;
        if (n) {
          const prev = s.route.cells[n - 1];
          assert.equal(Math.abs(worldX(prev) - tx) + Math.abs(worldY(prev) - ty), TILE);
        }
      }
    }
});

test('miners clear the line from the station before selecting anything around the flag', () => {
  const s = new Simulation(68142, 'asteroid');
  s.grid = generateLegacyMap(s.seed, false);
  s.beacon.set(196, -148);
  s.economy.levels[3] = 3;
  s.economy.apply(s);
  s.route.ensure(s.grid, s.beacon);
  const expected = Array.from(s.route.cells.slice(0, s.route.count)).filter((i) => s.grid.type[i]);
  assert(expected.length > 20);
  for (const i of expected) {
    const h = s.harvesters[0];
    assert.equal(s.findTarget(h), i, 'Never skip ahead to a tile closer to the flag');
    const stand = s.navigation.miningPoint(s.grid, i);
    assert(stand, 'A mining side is accessible without crossing solid terrain');
    h.target = i;
    h.state = 'MOVING_TO_TILE';
    h.targetBeaconRevision = s.beacon.revision;
    assert.equal(s.findTarget(s.harvesters[1]), -1, 'Other miners must not carve a side branch');
    assert(s.targetAllowed(i));
    s.hitTile(i, 255);
    h.target = -1;
    h.state = 'IDLE';
  }
  assert.equal(s.route.target, expected.at(-1));
  const after = s.findTarget(s.harvesters[0]);
  assert.equal(s.route.target, -1);
  assert(after >= 0 && s.targetAllowed(after));
  assert(Math.hypot(worldX(after) - s.beacon.x, worldY(after) - s.beacon.y) < TILE * 2);
});

test('moving a flag or loading mid-route recomputes orders and preserves cargo and partial damage', () => {
  const s = new Simulation(9123, 'asteroid'),
    h = s.harvesters[0];
  s.beacon.set(220, 180);
  h.update(s, 1 / 60);
  const old = h.target;
  s.grid.damage(old, 1);
  const loaded = restore(JSON.stringify(snapshot(s)));
  assert(loaded);
  assert.equal(loaded.findTarget(loaded.harvesters[0]), old);
  loaded.beacon.set(-220, -180);
  loaded.update(1 / 60);
  assert.notEqual(loaded.harvesters[0].target, old);
  assert.equal(loaded.grid.hp[old], s.grid.hp[old]);
  assert(loaded.targetAllowed(loaded.harvesters[0].target));
});

test('heavy on the route cannot be bypassed, and raising cargo capacity unlocks that exact cell', () => {
  const s = new Simulation();
  s.grid = new PlanetGrid('asteroid');
  const heavy = cellAt(20, 4);
  s.grid.set(heavy, 3);
  s.grid.set(cellAt(28, 4), 1);
  s.beacon.set(28, 4);
  assert.equal(s.findTarget(s.harvesters[0]), -1);
  assert.equal(s.route.target, heavy);
  s.economy.levels[2] = 2;
  s.economy.apply(s);
  assert.equal(s.findTarget(s.harvesters[0]), heavy);
});
