import { snapshot, restore } from '../src/core/SaveManager.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { generateLegacyMap as generateMap } from '../src/world/MapGenerator.ts';
import { SIZE, worldX, worldY } from '../src/world/PlanetGrid.ts';

test('beacon near any outer rim starts at the station frontier in that direction', () => {
  for (const [x, y] of [
    [250, 0],
    [-250, 0],
    [0, 250],
    [0, -250],
  ]) {
    const s = new Simulation(68142, 'asteroid'),
      h = s.harvesters[0];
    s.beacon.set(x, y);
    const i = s.findTarget(h),
      tx = worldX(i),
      ty = worldY(i);
    assert(s.frontier.has(s.grid, i));
    assert(Math.hypot(tx, ty) < 40, 'Must not jump to the outer rim');
    if (x) assert(tx * x > 0);
    if (y) assert(ty * y > 0);
  }
});

test('isolated old excavation does not attract mining; cached frontier advances after a tile breaks', () => {
  const s = new Simulation(68142, 'asteroid'),
    h = s.harvesters[0];
  s.grid = generateMap(68142, false);
  s.beacon.set(240, 4);
  s.grid.damage(32 * SIZE + 60, 255);
  assert(s.grid.exposed(32 * SIZE + 59), 'Legacy hole is exposed under old rule');
  assert(!s.frontier.has(s.grid, 32 * SIZE + 59));
  const boundary = s.frontier.boundary,
    queue = s.frontier.queue;
  const first = s.findTarget(h);
  assert.equal(worldX(first), 28);
  s.hitTile(first, 255);
  const next = s.findTarget(h);
  assert.equal(worldX(next), 36);
  assert.equal(worldY(next), 4);
  assert.equal(s.frontier.boundary, boundary);
  assert.equal(s.frontier.queue, queue);
});

test('a tunnel reaching the rim does not flood the frontier through outside space', () => {
  const s = new Simulation(68142, 'asteroid');
  s.grid = generateMap(68142, false);
  for (let x = 35; x < SIZE; x++) s.grid.damage(32 * SIZE + x, 255);
  assert(s.frontier.has(s.grid, 31 * SIZE + 63), 'Tunnel edge remains mineable');
  assert(!s.frontier.has(s.grid, 32 * SIZE), 'Opposite outer rim stays excluded');
  s.beacon.set(-250, 4);
  const target = s.findTarget(s.harvesters[0]);
  assert(worldX(target) > -40 && worldX(target) < 0, 'New direction starts from central opening');
});

test('loaded ships retarget obsolete outer-rim orders immediately without losing existing cargo', () => {
  for (const state of ['MOVING_TO_TILE', 'MINING'] as const) {
    const s = new Simulation(68142, 'asteroid'),
      h = s.harvesters[0];
    s.grid = generateMap(68142, false);
    s.beacon.set(250, 0);
    h.target = 32 * SIZE + 63;
    h.targetBeaconRevision = s.beacon.revision;
    h.state = state;
    h.x = 252;
    h.y = 4;
    const hp = s.grid.hp[h.target];
    h.update(s, 1 / 60);
    assert(Math.hypot(worldX(h.target), worldY(h.target)) < 40);
    assert.equal(s.grid.hp[32 * SIZE + 63], hp);
    assert(h.x < 252);
    h.receive(2);
    h.state = 'RETURNING';
    const cargo = h.count;
    s.beacon.set(-250, 0);
    h.update(s, 1 / 60);
    assert.equal(h.count, cargo);
  }
});

test('moving the beacon redirects an active dig to the opposite station-side edge', () => {
  const s = new Simulation(68142, 'asteroid'),
    h = s.harvesters[0];
  s.beacon.set(250, 4);
  h.update(s, 1 / 60);
  const old = h.target;
  s.beacon.set(-250, 4);
  h.update(s, 1 / 60);
  assert.notEqual(h.target, old);
  assert(worldX(h.target) < 0);
  assert(s.frontier.has(s.grid, h.target));
});

test('legacy save preserves progress and redirects an outer-rim mining order on the first tick', () => {
  const s = new Simulation(68142, 'asteroid'),
    h = s.harvesters[0],
    outer = 32 * SIZE;
  s.beacon.set(-250, 4);
  s.grid.damage(outer, 1);
  h.target = outer;
  h.state = 'MINING';
  h.x = worldX(outer);
  h.y = worldY(outer);
  s.time = 120;
  const loaded = restore(JSON.stringify(snapshot(s)));
  assert(loaded);
  assert.equal(loaded.time, 120);
  assert.equal(loaded.grid.hp[outer], 9);
  loaded.update(1 / 60);
  const target = loaded.harvesters[0].target;
  assert(loaded.frontier.has(loaded.grid, target));
  assert(Math.hypot(worldX(target), worldY(target)) < 40);
  assert.equal(loaded.grid.hp[outer], 9);
});
