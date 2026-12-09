import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { UPGRADE, collectionSeconds } from '../src/core/EconomyManager.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { PlanetGrid, Tile, cellAt, worldX, worldY } from '../src/world/PlanetGrid.ts';

test('collection investments cost more than early storage/automation, and the removed upgrade cannot be bought', () => {
  const s = new Simulation(),
    e = s.economy;
  for (const id of [0, 1, 2, 3]) {
    assert(e.cost(id) > e.cost(4));
    assert(e.cost(id) > e.cost(5));
    const initial = e.cost(id);
    e.levels[id] = 1;
    assert.equal(e.cost(id), Math.ceil(initial * (id === 3 ? 1.65 : 1.4)));
  }
  s.dust = 1000;
  assert(!UPGRADE.some((u) => Number(u.id) === 6));
  assert.equal(e.buy(s, 6), false);
  assert.equal(s.dust, 1000);
  assert.equal(e.buy(s, NaN), false);
  assert.equal(e.buy(s, 1.5), false);
  assert.equal(collectionSeconds(Tile.DUST, 0), 1);
  assert.equal(collectionSeconds(Tile.STONE, 0), 3);
  assert.equal(collectionSeconds(Tile.HEAVY, 1), 45 / 13);
  assert.equal(collectionSeconds(Tile.RESONANT, 2, true), 80 / 24);
});

test('all map cores exactly fund all technologies for every seed and stay fixed after mining', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = new Simulation(seed);
    const total = s.grid.original.reduce((sum, t) => sum + Number(t === Tile.HEAVY), 0);
    const costs = [s.techCost(0), s.techCost(1)];
    assert.equal(costs[0] + costs[1], total);
    assert(costs[0] > 2 && costs[1] > 4);
    const heavy = s.grid.type.findIndex((t) => t === Tile.HEAVY);
    s.hitTile(heavy, 255);
    assert.deepEqual([s.techCost(0), s.techCost(1)], costs);
    s.cores = costs[0] - 1;
    assert(!s.unlockTech(0));
    assert.equal(s.cores, costs[0] - 1);
    s.cores = total;
    assert(s.unlockTech(1));
    assert(s.unlockTech(0));
    assert.equal(s.cores, 0);
    assert(!s.unlockTech(0));
    const loaded = restore(JSON.stringify(snapshot(s)));
    assert(loaded);
    assert.deepEqual([loaded.techCost(0), loaded.techCost(1)], costs);
  }
});

test('old saves refund every removed radius level once and retain resources and other upgrades', () => {
  const s = new Simulation();
  s.dust = 25;
  const data = snapshot(s);
  data.version = 4;
  data.levels[6] = 3;
  data.levels[1] = 2;
  const loaded = restore(JSON.stringify(data));
  assert(loaded);
  assert.equal(loaded.dust, 25 + 18 + 25 + 33);
  assert.equal(loaded.economy.levels[6], 0);
  assert.equal(loaded.economy.levels[1], 2);
  assert.equal(loaded.refinery.radius, 22);
  assert.equal(loaded.grid.remaining, s.grid.remaining);
  const again = restore(JSON.stringify(snapshot(loaded)));
  assert(again);
  assert.equal(again.dust, loaded.dust);
});

test('special fragments wait 0.5 seconds then fly to the stationary mining machine, including Zero-G without magnet', () => {
  for (const type of [Tile.HEAVY, Tile.ZERO, Tile.RESONANT]) {
    const s = new Simulation();
    s.grid = new PlanetGrid('asteroid');
    const i = cellAt(20, 4);
    s.grid.set(i, type);
    const h = s.harvesters[0];
    h.x = worldX(i) - 5.5;
    h.y = worldY(i);
    h.capacity = 4;
    s.hitTile(i, 255, h.id);
    const orb = h.orb;
    assert.equal(s.orbs.owner[orb], h.id);
    assert.equal(h.state, 'PICKUP');
    const x = h.x,
      y = h.y;
    s.update(0.25);
    s.update(0.24);
    assert.equal(s.orbs.x[orb], worldX(i));
    assert.equal(s.orbs.y[orb], worldY(i));
    assert.equal(h.count, 0);
    s.update(0.02);
    assert(s.orbs.x[orb] < worldX(i));
    assert.deepEqual([h.x, h.y], [x, y]);
    for (let frame = 0; frame < 120 && s.orbs.active[orb]; frame++) s.update(1 / 60);
    assert.equal(s.orbs.count, 0);
    assert.equal(h.count, 1);
    assert.equal(h.cargo[0], type);
    assert.equal(s.pendingResources, 1);
  }
});

test('the half-second special pickup delay survives an actual mid-flight save/reload', () => {
  const s = new Simulation();
  const i = s.grid.type.findIndex((t) => t === Tile.ZERO),
    h = s.harvesters[0];
  s.hitTile(i, 255, h.id);
  s.updateOrbs(0.25);
  const loaded = restore(JSON.stringify(snapshot(s)));
  assert(loaded);
  const orb = h.orb;
  assert.equal(loaded.orbs.age[orb], 0.25);
  for (const sim of [s, loaded]) {
    sim.updateOrbs(0.24);
    assert.equal(sim.orbs.x[orb], worldX(i));
    sim.updateOrbs(0.02);
  }
  assert.deepEqual(snapshot(loaded), snapshot(s));
});

test('unclaimed Zero-G from an older save can be reclaimed by a machine without magnet', () => {
  const s = new Simulation();
  const tile = s.grid.type.findIndex((t) => t === Tile.ZERO);
  s.hitTile(tile, 255);
  const orb = (s.orbs.cursor + s.orbs.capacity - 1) % s.orbs.capacity;
  const loaded = restore(JSON.stringify(snapshot(s)));
  assert(loaded);
  assert(!loaded.magnet);
  assert.equal(loaded.findOrb(loaded.harvesters[0]), orb);
  for (let i = 0; i < 1800 && loaded.orbs.active[orb]; i++) loaded.update(1 / 60);
  assert(!loaded.orbs.active[orb]);
  assert(loaded.harvesters[0].count > 0 || loaded.delivered > 0);
});
