import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, generateLegacyMap } from '../src/world/MapGenerator.ts';
import {
  PlanetGrid,
  SIZE,
  TILE,
  MINING_REACH,
  worldX,
  worldY,
  cellAt,
} from '../src/world/PlanetGrid.ts';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { Camera2D } from '../src/render/Camera2D.ts';
import {
  surfaceColor,
  SURFACE_COLOR,
  MINERAL_COLORS,
} from '../src/render/OffscreenPlanetBuffer.ts';

test('continents vary with seed, form one elongated connected landmass above the station', () => {
  const silhouettes = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) {
    const grid = generateMap(seed, true);
    assert.deepEqual(grid.type, generateMap(seed, true).type);
    silhouettes.add(Array.from(grid.original, (t) => Number(t > 0)).join(''));
    const land = [...grid.type.keys()].filter((i) => grid.type[i]);
    const xs = land.map(worldX),
      ys = land.map(worldY);
    assert(Math.max(...xs) - Math.min(...xs) > 1.7 * (Math.max(...ys) - Math.min(...ys)));
    const nearest = Math.min(
      ...land.map((i) => Math.hypot(worldX(i) - grid.stationX, worldY(i) - grid.stationY)),
    );
    assert(
      nearest >= TILE && nearest <= 2 * TILE,
      'Station is close to land without overlapping it',
    );
    assert(grid.stationX < -180);
    assert.equal(grid.type[cellAt(grid.stationX, grid.stationY)], 0);
    assert(grid.total > 700 && grid.total < 1500);
    const seen = new Set([land[0]]),
      queue = [land[0]];
    for (let at = 0; at < queue.length; at++) {
      const i = queue[at];
      for (const j of [i - SIZE, i + SIZE, i % SIZE ? i - 1 : -1, i % SIZE < SIZE - 1 ? i + 1 : -1])
        if (grid.type[j] && !seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
    }
    assert.equal(seen.size, grid.total, 'No unreachable islands');
    assert.equal(grid.revealed.some(Boolean), false);
  }
  assert.equal(silhouettes.size, 30);
});

test('frontier starts nearest the station, ignores distant damage and advances through excavated land only', () => {
  const sim = new Simulation();
  const h = sim.harvesters[0];
  const first = sim.findTarget(h);
  const land = [...sim.grid.original.keys()].filter((i) => sim.grid.original[i]);
  const distance = (i: number) =>
    (worldX(i) - sim.grid.stationX) ** 2 + (worldY(i) - sim.grid.stationY) ** 2;
  assert.equal(distance(first), Math.min(...land.map(distance)));
  const distant = land.filter((i) => worldX(i) > 160 && sim.grid.exposed(i)).at(-1)!;
  sim.hitTile(distant, 255);
  sim.beacon.set(worldX(distant), worldY(distant));
  const routeFirst = sim.findTarget(h);
  assert.equal(routeFirst, sim.route.target);
  assert.notEqual(routeFirst, distant);
  sim.hitTile(routeFirst, 255);
  const next = sim.findTarget(h);
  assert.equal(next, sim.route.target);
  assert(
    Math.abs(worldX(next) - worldX(routeFirst)) + Math.abs(worldY(next) - worldY(routeFirst)) === 8,
  );
});

test('uncontacted minerals share one color; only actively mined cells pulse', () => {
  const grid = new PlanetGrid();
  for (let type = 1; type <= 5; type++) {
    grid.set(type, type);
    for (const time of [0, 0.25, 0.5, 1])
      assert.equal(surfaceColor(grid, type, time), SURFACE_COLOR);
    grid.reveal(type);
    assert.equal(surfaceColor(grid, type, 0), SURFACE_COLOR);
    assert.equal(surfaceColor(grid, type, 0.5), SURFACE_COLOR);
    assert.equal(surfaceColor(grid, type, 0, false, true), MINERAL_COLORS[type]);
    assert.equal(surfaceColor(grid, type, 0.25, false, true), SURFACE_COLOR);
    grid.damage(type, 1);
    assert.equal(surfaceColor(grid, type, 0.5, false, true), MINERAL_COLORS[type]);
    assert.equal(surfaceColor(grid, type, 0.75, false, true), SURFACE_COLOR);
    assert.equal(surfaceColor(grid, type, 0.75, true, true), MINERAL_COLORS[type]);
    grid.damage(type, 255);
    assert.equal(grid.type[type], 0);
  }
  assert.equal(MINERAL_COLORS[1], '#ffffff');
  assert.equal(MINERAL_COLORS[2], '#ffffff');
});

test('the machine reveals a tile on contact before damage, stands clear and delivers at the relocated station', () => {
  const sim = new Simulation();
  const h = sim.harvesters[0];
  assert.deepEqual([h.x, h.y], [sim.grid.stationX, sim.grid.stationY]);
  let target = -1;
  for (let step = 0; step < 1200 && h.state !== 'MINING'; step++) {
    h.update(sim, 1 / 60);
    target = h.target;
  }
  assert.equal(h.state, 'MINING');
  assert.equal(sim.grid.revealed[target], 1);
  assert.equal(sim.grid.hp[target], sim.grid.maxHp[target]);
  assert(Math.hypot(h.x - worldX(target), h.y - worldY(target)) >= MINING_REACH - 0.01);
  for (let step = 0; step < 3600 && !h.returned; step++) {
    h.update(sim, 1 / 60);
    sim.updateOrbs(1 / 60);
  }
  assert(h.returned > 0);
  assert(Math.hypot(h.x - sim.grid.stationX, h.y - sim.grid.stationY) < 1);
});

test('new save preserves discovery even before damage, and version 2 asteroid saves remain readable', () => {
  const sim = new Simulation(9123);
  const tile = sim.grid.type.findIndex((t) => t === 3);
  sim.grid.reveal(tile);
  const loaded = restore(JSON.stringify(snapshot(sim)));
  assert(loaded);
  assert.equal(loaded.grid.layout, 'continent');
  assert.equal(loaded.grid.revealed[tile], 1);
  assert.deepEqual(snapshot(loaded), snapshot(sim));
  const legacy = new Simulation(68142, 'asteroid');
  const data = JSON.parse(JSON.stringify(snapshot(legacy)));
  data.version = 2;
  delete data.mapLayout;
  delete data.revealed;
  const old = restore(JSON.stringify(data));
  assert(old);
  assert.equal(old.grid.layout, 'asteroid');
  assert.deepEqual(old.grid.original, generateLegacyMap(68142, true).original);
});

test('camera viewport offsets preserve pointer zoom and roundtrip screen/world coordinates', () => {
  const camera = new Camera2D();
  camera.left = 314;
  camera.top = 184;
  camera.width = 732;
  camera.height = 488;
  const before = camera.screenToWorld(700, 300);
  camera.zoomAt(700, 300, -400);
  for (let n = 0; n < 180; n++) camera.update(1 / 60);
  const after = camera.screenToWorld(700, 300);
  assert(Math.abs(before.x - after.x) < 1e-8 && Math.abs(before.y - after.y) < 1e-8);
  const screen = camera.worldToScreen(after.x, after.y);
  assert(Math.abs(screen.x - 700) < 1e-8 && Math.abs(screen.y - 300) < 1e-8);
});

test('version 3 preserves minerals, discovery and cargo while moving docked ships to the closer station', () => {
  const sim = new Simulation();
  const tile = sim.grid.type.findIndex((t) => t === 1);
  sim.hitTile(tile, 255);
  sim.orbs.remove((sim.orbs.cursor + 4095) % 4096);
  const h = sim.harvesters[0];
  h.receive(1);
  h.state = 'WAITING';
  h.x = -212;
  h.y = 180;
  const data = snapshot(sim);
  data.version = 3;
  const restored = restore(JSON.stringify(data));
  assert(restored);
  assert.equal(restored.harvesters[0].y, restored.grid.stationY);
  assert.equal(restored.harvesters[0].load, 1);
  assert.equal(restored.harvesters[0].state, 'WAITING');
  assert.equal(restored.grid.remaining, sim.grid.remaining);
  assert.deepEqual(restored.grid.revealed, sim.grid.revealed);
});
