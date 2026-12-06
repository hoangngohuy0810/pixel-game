import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
test('phase 4: physical geodes take 2-3 swipes, cores slide to funnel and pay correct currencies', () => {
  const s = new Simulation();
  s.harvesters.length = 0;
  s.refinery.autoRate = 0;
  s.hopper.push(1);
  for (let n = 0; n < 120; n++) s.update(1 / 60);
  const r = s.refinery;
  assert.equal(r.active[0], 1);
  assert.equal(r.y[0], 325);
  assert.equal(r.swipe(s, 0, 325, 100, 325), 1);
  assert.equal(r.hp[0], 1);
  s.time += 0.25;
  r.swipe(s, 100, 325, 0, 325);
  assert.equal(r.active[0], 2);
  assert.equal(s.dust, 0);
  for (let n = 0; n < 40; n++) s.update(1 / 60);
  assert.equal(s.dust, 1);
  assert.equal(s.refined, 1);
  s.hopper.push(3);
  for (let n = 0; n < 120; n++) s.update(1 / 60);
  for (let i = 0; i < 3; i++) {
    s.time += 0.25;
    r.swipe(s, i % 2 ? 100 : 0, 325, i % 2 ? 0 : 100, 325);
  }
  for (let n = 0; n < 40; n++) s.update(1 / 60);
  assert.equal(s.dust, 7);
  assert.equal(s.cores, 1);
});
test('phase 4: ten manual geodes trigger 15s overload; automatic hits do not create combo; 5s gap resets', () => {
  const s = new Simulation();
  const r = s.refinery;
  r.autoRate = 0;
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
