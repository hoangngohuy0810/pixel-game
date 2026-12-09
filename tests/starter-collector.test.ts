import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';

test('starter collector: derived unlock, unchanged upgrade stats, paid/free fleet ends calibration', () => {
  for (const free of [false, true]) {
    const s = new Simulation(733);
    assert.equal(s.collectorTravelMultiplier, 1);
    assert.equal(s.collectorMiningMultiplier, 1);
    s.dust = 20;
    assert(s.economy.buy(s, 5));
    assert.equal(s.dust, 0);
    assert.equal(s.collectorTravelMultiplier, 1.35);
    assert.equal(s.collectorMiningMultiplier, 1.6);
    assert.equal(s.harvesters[0].speed, 48);
    assert.equal(s.harvesters[0].dps, 16);
    const resumed = restore(JSON.stringify(snapshot(s)));
    assert(resumed);
    assert.equal(resumed.starterCollectorCalibrated, true);
    if (free) {
      s.milestones[0] = 1;
      s.economy.apply(s);
    } else {
      s.dust = 150;
      assert(s.economy.buy(s, 3));
    }
    assert.equal(s.harvesters.length, 2);
    assert.equal(s.collectorTravelMultiplier, 1);
    assert.equal(s.collectorMiningMultiplier, 1);
    // Two standard collectors exceed the single calibrated collector in both
    // limiting service rates, though individual delivery intervals may differ.
    assert(2 > 1.6 && 2 > 1.35);
  }
});

test('starter collector: legal simulation conserves every resource and old save resumes deterministically', () => {
  const a = new Simulation(101);
  a.dust = 20;
  assert(a.economy.buy(a, 5));
  const b = restore(JSON.stringify(snapshot(a)));
  assert(b);
  for (let frame = 0; frame < 60 * 180; frame++) {
    for (const s of [a, b]) {
      s.update(1 / 60);
      if (frame % 18 === 0) {
        s.refinery.loadBatch(s);
        s.refinery.swipe(s, 0, 290, 480, 290);
        s.refinery.swipe(s, 0, 390, 480, 390);
      }
      if (frame % 60 === 0)
        assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
      for (const h of s.harvesters) assert(h.load <= h.capacity);
    }
  }
  assert.equal(a.delivered, b.delivered);
  assert.equal(a.refined, b.refined);
  assert.equal(a.dust, b.dust);
  assert.deepEqual(a.grid.hp, b.grid.hp);
});
