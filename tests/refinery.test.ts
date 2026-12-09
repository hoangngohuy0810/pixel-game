import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { BENCH_X, BENCH_Y } from '../src/station/RefineryChamber.ts';

test('initial refinery never feeds or cracks by itself; unrelated upgrades do not unlock automation', () => {
  const s = new Simulation();
  s.harvesters.length = 0;
  s.hopper.push(2);
  for (let n = 0; n < 60 * 30; n++) s.update(1 / 60);
  assert.equal(s.hopper.count, 1);
  assert.equal(s.refinery.count, 0);
  assert.equal(s.dust, 0);
  assert.equal(s.refinery.autoRate, 0);
  s.dust = s.economy.cost(0);
  assert(s.economy.buy(s, 0));
  assert.equal(s.refinery.autoRate, 0);
  assert.equal(s.refinery.loadBatch(s), 1);
  for (let n = 0; n < 60 * 10; n++) s.update(1 / 60);
  assert.equal(s.refinery.hp[0], 3);
  assert.equal(s.refinery.active[0], 1);
  assert.equal(s.refined, 0);
});

test('manual load and 2-3 strikes reveal cores, which slide to the tray and pay correct currencies', () => {
  const s = new Simulation();
  s.harvesters.length = 0;
  s.hopper.push(1);
  s.hopper.push(3);
  const r = s.refinery;
  assert.equal(r.loadBatch(s), 2);
  assert.equal(s.hopper.count, 0);
  assert.equal(r.strike(s, 0), false, 'Cannot hit a rock while dropping');
  for (let n = 0; n < 60; n++) s.update(1 / 60);
  assert.equal(r.drop[0], 0);
  assert.equal(r.x[0], BENCH_X[0]);
  assert.equal(r.y[0], BENCH_Y[0]);
  assert(r.strike(s, 0));
  assert.equal(r.hp[0], 1);
  assert(!r.strike(s, 0), 'One tap cannot count twice');
  s.time += 0.25;
  assert(r.strike(s, 0));
  assert.equal(r.active[0], 2);
  assert.equal(s.dust, 0);
  for (let n = 0; n < 30; n++) s.update(1 / 60);
  assert.equal(s.dust, 1);
  assert.equal(s.refined, 1);
  for (let i = 0; i < 3; i++) {
    s.time += 0.25;
    assert(r.strike(s, 1));
  }
  assert.equal(s.cores, 0);
  for (let n = 0; n < 30; n++) s.update(1 / 60);
  assert.equal(s.dust, 7);
  assert.equal(s.cores, 1);
});

test('automation begins only after purchasing its first level and works while the POV screen is closed', () => {
  const s = new Simulation();
  s.harvesters.length = 0;
  s.hopper.push(1);
  s.dust = 19;
  assert(!s.economy.buy(s, 5));
  assert.equal(s.refinery.autoRate, 0);
  s.dust = 20;
  assert(s.economy.buy(s, 5));
  assert.equal(s.refinery.autoRate, 0.65);
  s.harvesters.length = 0;
  for (let n = 0; n < 60 * 12; n++) s.update(1 / 60);
  assert.equal(s.refined, 1);
  assert.equal(s.dust, 1);
  assert.equal(s.hopper.count, 0);
  assert(s.economy.levels[5] > 0);
});

test('ten manual geodes trigger overload; automation does not create combo and 5s gap resets it', () => {
  const s = new Simulation(),
    r = s.refinery;
  for (let n = 0; n < 10; n++) {
    r.active[0] = 1;
    r.hp[0] = 1;
    r.type[0] = 1;
    r.hit(s, 0, true);
    s.time += 0.3;
  }
  assert.equal(r.combo, 10);
  assert.equal(s.overload, 15);
  r.active[0] = 1;
  r.hp[0] = 1;
  r.hit(s, 0, false);
  assert.equal(r.combo, 10);
  s.time += 5.1;
  r.update(s, 0);
  assert.equal(r.combo, 0);
});

function loadedGame(): Simulation {
  const s = new Simulation();
  const i = s.grid.type.findIndex((t) => t === 2);
  s.hitTile(i, 255);
  s.orbs.remove((s.orbs.cursor + 4095) % 4096);
  s.hopper.push(2);
  s.refinery.loadBatch(s);
  return s;
}
test('new save preserves a falling geode and continues identically after restore', () => {
  const s = loadedGame();
  for (let i = 0; i < 6; i++) s.update(1 / 60);
  const r = restore(JSON.stringify(snapshot(s)));
  assert(r);
  assert.deepEqual(snapshot(r), snapshot(s));
  for (let i = 0; i < 120; i++) {
    s.update(1 / 60);
    r.update(1 / 60);
  }
  assert.deepEqual(snapshot(r), snapshot(s));
});

test('legacy saves migrate physical bench slots without granting free automation or losing minerals', () => {
  for (const bought of [false, true]) {
    const s = loadedGame();
    if (bought) {
      s.dust = 20;
      assert(s.economy.buy(s, 5));
    }
    const old = JSON.parse(JSON.stringify(snapshot(s)));
    old.version = 1;
    delete old.refinery.drop;
    old.refinery.x[0] = 55;
    old.refinery.y[0] = 325;
    old.refinery.vy[0] = 0;
    const loaded = restore(JSON.stringify(old));
    assert(loaded);
    assert.equal(loaded.refinery.x[0], BENCH_X[0]);
    assert.equal(loaded.refinery.y[0], BENCH_Y[0]);
    assert.equal(loaded.refinery.drop[0], 0);
    assert.equal(loaded.pendingResources, 1);
    assert.equal(loaded.grid.remaining, s.grid.remaining);
    assert.equal(loaded.refinery.autoRate > 0, bought);
    if (!bought) {
      for (let i = 0; i < 60; i++) loaded.update(1 / 60);
      assert.equal(loaded.refinery.hp[0], 3);
    }
  }
});
