import test from 'node:test';
import assert from 'node:assert/strict';
import { PlanetGrid, cellAt, worldX, worldY, MACHINE_RADIUS } from '../src/world/PlanetGrid.ts';
import { NavigationGrid } from '../src/world/NavigationGrid.ts';
import { Simulation } from '../src/core/Simulation.ts';
import { playthrough } from '../scripts/playthrough.ts';

test('navigation routes around solid walls even at high speed and never cuts a blocked corner', () => {
  const grid = new PlanetGrid('asteroid'),
    nav = new NavigationGrid();
  for (let y = -36; y <= 36; y += 8) grid.set(cellAt(20, y), 2);
  const mover = { x: 4, y: 4, angle: 0 },
    goal = { x: 52, y: 4 };
  assert(!nav.segmentClear(grid, mover.x, mover.y, goal.x, goal.y));
  let arrived = false;
  for (let i = 0; i < 100 && !arrived; i++) {
    const before = { ...mover };
    arrived = nav.travel(grid, mover, goal, 1000, 0.1);
    assert(nav.segmentClear(grid, before.x, before.y, mover.x, mover.y));
    assert(nav.pointClear(grid, mover.x, mover.y));
  }
  assert(arrived);
  const corner = new PlanetGrid('asteroid');
  corner.set(cellAt(12, 4), 2);
  corner.set(cellAt(4, 12), 2);
  assert(!nav.segmentClear(corner, 4, 4, 12, 12));
  mover.x = 4;
  mover.y = 4;
  arrived = false;
  for (let i = 0; i < 300 && !arrived; i++) {
    const before = { ...mover };
    arrived = nav.travel(corner, mover, { x: 12, y: 12 }, 200, 1 / 60);
    assert(nav.segmentClear(corner, before.x, before.y, mover.x, mover.y));
  }
  assert(arrived);
});

test('mining stand points are on a reachable empty side with room for the whole machine', () => {
  const grid = new PlanetGrid('asteroid'),
    nav = new NavigationGrid();
  for (let y = -12; y <= 20; y += 8) for (let x = 20; x <= 36; x += 8) grid.set(cellAt(x, y), 2);
  const target = cellAt(20, 4),
    stand = nav.miningPoint(grid, target);
  assert(stand);
  assert(nav.standingAt(grid, target, stand.x, stand.y));
  assert.equal(grid.type[cellAt(stand.x, stand.y)], 0);
  const clearance =
    Math.max(Math.abs(stand.x - worldX(target)), Math.abs(stand.y - worldY(target))) - 4;
  assert(clearance > MACHINE_RADIUS);
});

test('returning to a relay inside solid terrain docks at reachable empty space and reroutes when moved', () => {
  const sim = new Simulation();
  sim.grid = new PlanetGrid('asteroid');
  for (let y = -20; y <= 20; y += 8) sim.grid.set(cellAt(20, y), 2);
  sim.relay = true;
  sim.beacon.set(20, 4);
  const h = sim.harvesters[0];
  h.x = 0;
  h.y = 0;
  h.receive(1);
  h.state = 'RETURNING';
  while (sim.hopper.push(1)) {}
  for (let i = 0; i < 1200 && h.state !== 'WAITING'; i++) {
    const before = { x: h.x, y: h.y };
    h.update(sim, 1 / 60);
    assert(sim.navigation.segmentClear(sim.grid, before.x, before.y, h.x, h.y));
  }
  assert.equal(h.state, 'WAITING');
  assert.equal(h.count, 1);
  sim.beacon.set(52, 4);
  for (let i = 0; i < 1200 && Math.hypot(h.x - 52, h.y - 4) > 0.01; i++) {
    const before = { x: h.x, y: h.y };
    h.update(sim, 1 / 60);
    assert(sim.navigation.segmentClear(sim.grid, before.x, before.y, h.x, h.y));
  }
  assert(Math.hypot(h.x - 52, h.y - 4) < 0.01);
  assert.equal(h.count, 1);
});

test('a machine left inside solid terrain by an old save is moved to reachable space without losing cargo', () => {
  const sim = new Simulation(),
    h = sim.harvesters[0];
  const target = sim.findTarget(h);
  h.x = worldX(target);
  h.y = worldY(target);
  h.target = target;
  h.state = 'MINING';
  h.capacity = 4;
  h.receive(1);
  h.state = 'MINING';
  h.update(sim, 1 / 60);
  assert(sim.navigation.pointClear(sim.grid, h.x, h.y));
  assert.equal(h.load, 1);
  assert.equal(h.count, 1);
});

test('a complete five-machine run uses collision-free segments for travel, pickup, mining and return', () => {
  const sim = new Simulation();
  const step = sim.update.bind(sim);
  let checked = 0,
    mining = 0;
  sim.update = (dt: number) => {
    const before = sim.harvesters.map((h) => ({ x: h.x, y: h.y }));
    step(dt);
    for (let i = 0; i < before.length; i++) {
      const h = sim.harvesters[i],
        p = before[i];
      assert(
        sim.navigation.segmentClear(sim.grid, p.x, p.y, h.x, h.y),
        'Machine crossed unmined terrain',
      );
      assert(sim.navigation.pointClear(sim.grid, h.x, h.y));
      checked++;
      if (h.state === 'MINING' && sim.grid.type[h.target]) {
        assert(sim.navigation.standingAt(sim.grid, h.target, h.x, h.y));
        mining++;
      }
    }
  };
  const { report } = playthrough(sim.seed, false, sim);
  assert.equal(report.progress, 100);
  assert.equal(report.pending, 0);
  assert.equal(report.refined + report.lost, report.total);
  assert(checked > 10000 && mining > 1000);
});
