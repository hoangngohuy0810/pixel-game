import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { CARGO, HOPPER, UPGRADE } from '../src/core/EconomyManager.ts';
test('phase 5: exponential price, atomic spending, max levels and all capacity steps', () => {
  const s = new Simulation(),
    e = s.economy;
  assert.equal(e.cost(0), 24);
  assert.equal(e.buy(s, 0), false);
  s.dust = 100000;
  assert(e.buy(s, 0));
  assert.equal(s.dust, 99976);
  assert.equal(e.cost(0), 34);
  assert.equal(s.harvesters[0].speed, 48 * 1.12);
  for (let n = 1; n <= 5; n++) {
    assert(e.buy(s, 2));
    assert(e.buy(s, 4));
    assert.equal(s.harvesters[0].capacity, CARGO[n]);
    assert.equal(s.hopper.capacity, HOPPER[n]);
  }
  assert.equal(e.buy(s, 2), false);
  assert.equal(e.buy(s, 4), false);
  assert.equal(e.buy(s, 99), false);
  for (const u of UPGRADE) while (e.levels[u.id] < u.max) assert(e.buy(s, u.id));
  assert.equal(s.harvesters.length, 4);
  assert.equal(s.harvesters[0].dps, 61);
  assert.equal(s.refinery.efficiency, 2.5);
});
test('phase 5: milestones fire once, fifth bonus machine, return x1.5 and 60% cleanup', () => {
  const s = new Simulation();
  s.dust = 100000;
  for (let n = 0; n < 3; n++) s.economy.buy(s, 3);
  s.grid.remaining = Math.floor(s.grid.total * 0.74);
  s.checkMilestones();
  assert.equal(s.harvesters.length, 5);
  assert.equal(s.milestones[0], 1);
  assert.equal(s.fogRadius, 400);
  s.checkMilestones();
  assert.equal(s.harvesters.length, 5);
  s.grid.remaining = Math.floor(s.grid.total * 0.49);
  s.checkMilestones();
  assert.equal(s.returnMultiplier, 1.5);
  s.grid.remaining = Math.floor(s.grid.total * 0.24);
  s.checkMilestones();
  assert.equal(s.superResonance, true);
  assert.deepEqual([...s.milestones], [1, 1, 1]);
});
