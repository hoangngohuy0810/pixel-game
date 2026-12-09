import test from 'node:test';
import assert from 'node:assert/strict';
import { RefineryFeedback } from '../src/station/RefineryFeedback.ts';
import { Simulation } from '../src/core/Simulation.ts';
import { VALUE } from '../src/world/PlanetGrid.ts';

test('feedback distinguishes crack/break and bounds marks at six targets', () => {
  const f = new RefineryFeedback();
  f.impact(1, 10, 20, false);
  assert.equal(f.hits[0].broken, false);
  f.impact(1, 10, 20, true);
  assert.equal(f.hits.length, 1);
  assert.equal(f.hits[0].broken, true);
  for (let i = 0; i < 50; i++) f.impact(2, i, i, false);
  assert.equal(f.hits.length, 6);
});
test('deposit hint groups simultaneous credits but resets bounded windows', () => {
  const f = new RefineryFeedback();
  f.deposit(1, 2);
  f.deposit(1.05, 6);
  assert.equal(f.depositAmount, 8);
  f.deposit(1.4, 1);
  assert.equal(f.depositAmount, 1);
});
test('break travel precedes one credit and feedback observes without changing economy', () => {
  const s = new Simulation(123),
    f = new RefineryFeedback();
  s.harvesters.length = 0;
  s.hopper.push(1);
  s.refinery.loadBatch(s);
  s.refinery.drop[0] = 0;
  const events: string[] = [];
  s.onEvent = (name, value) => {
    events.push(name);
    if (name === 'deposit') {
      assert.equal(s.dust, 1);
      f.deposit(s.time, VALUE[value] * s.refinery.efficiency);
    }
  };
  s.refinery.hit(s, 0, true);
  assert.equal(s.refinery.active[0], 1);
  s.refinery.hit(s, 0, true);
  assert.equal(s.refinery.active[0], 2);
  s.refinery.update(s, 0.29);
  assert.equal(s.dust, 0);
  assert.equal(f.depositAmount, 0);
  s.refinery.update(s, 0.02);
  assert.equal(s.dust, 1);
  assert.equal(f.depositAmount, 1);
  s.refinery.update(s, 1);
  assert.equal(s.dust, 1);
  assert.deepEqual(events, ['crack', 'crack', 'crystal', 'deposit']);
});
