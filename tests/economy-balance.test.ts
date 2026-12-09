import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { autoHammerRate, CARGO, HOPPER } from '../src/core/EconomyManager.ts';
import { Harvester } from '../src/entities/Harvester.ts';
import { snapshot } from '../src/core/SaveManager.ts';

function flow(fleet = 1, waiting = 1, shells = 6) {
  const s = new Simulation();
  while (s.harvesters.length < fleet) s.harvesters.push(new Harvester(s.harvesters.length, 0, 0));
  s.harvesters.forEach((h, i) => {
    h.state = i < waiting ? 'WAITING' : 'IDLE';
  });
  s.hopper.count = s.hopper.capacity;
  for (let i = 0; i < shells; i++) s.refinery.active[i] = 1;
  return s;
}
function sample(s: Simulation, seconds: number, dt = 1, input = 1, output = 1) {
  for (let n = 0; n < Math.round(seconds / dt); n++)
    s.economy.observe(s, dt, input * dt, output * dt);
}

test('balance: machine prices are exactly 150/210/294 and milestone preserves five-machine cap', () => {
  const s = new Simulation();
  s.dust = 10000;
  for (const price of [150, 210, 294]) {
    assert.equal(s.economy.cost(3), price);
    const before = s.dust;
    assert(s.economy.buy(s, 3));
    assert.equal(before - s.dust, price);
  }
  assert.equal(s.harvesters.length, 4);
  assert(!s.economy.buy(s, 3));
  s.grid.remaining = Math.floor(s.grid.total * 0.74);
  s.checkMilestones();
  s.checkMilestones();
  assert.equal(s.harvesters.length, 5);
});

test('balance: hammer rate is linear; other upgrade tables and prices remain unchanged', () => {
  assert.deepEqual([0, 1, 2, 6, 12].map(autoHammerRate), [0, 0.9, 1.2, 2.4, 4.2]);
  assert.deepEqual(CARGO, [1, 2, 4, 7, 12, 20]);
  assert.deepEqual(HOPPER, [5, 12, 25, 45, 80, 150]);
  const s = new Simulation();
  s.dust = 100000;
  for (const [id, base, next] of [
    [0, 24, 34],
    [1, 28, 40],
    [2, 30, 42],
    [4, 15, 21],
    [5, 20, 27],
    [7, 35, 48],
  ]) {
    assert.equal(s.economy.cost(id), base);
    assert(s.economy.buy(s, id));
    assert.equal(s.economy.cost(id), next);
  }
  assert.equal(s.refinery.autoRate, 0.9);
  s.harvesters.length = 0;
  s.hopper.push(1);
  for (let i = 0; i < 600; i++) s.update(1 / 60);
  assert.equal(s.refined, 1);
  assert.equal(s.refinery.combo, 0);
  assert.equal(s.overload, 0);
});

test('telemetry: sustained processing differs from capacity; a short burst cannot switch advice', () => {
  const processing = flow();
  sample(processing, 7);
  assert.equal(processing.economy.bottleneck(), 'collection');
  sample(processing, 1);
  assert.equal(processing.economy.bottleneck(), 'processing');
  const capacity = flow(1, 1, 0);
  sample(capacity, 12);
  assert.equal(capacity.economy.bottleneck(), 'capacity');
  const burst = flow(1, 0, 0);
  burst.hopper.count = 0;
  sample(burst, 12);
  burst.harvesters[0].state = 'WAITING';
  burst.hopper.count = 5;
  burst.refinery.active.fill(1);
  sample(burst, 1, 1, 5, 0);
  assert.equal(burst.economy.bottleneck(), 'collection');
  processing.harvesters[0].state = 'IDLE';
  processing.hopper.count = 0;
  processing.refinery.active.fill(0);
  sample(processing, 1);
  assert.equal(processing.economy.bottleneck(), 'processing');
  sample(processing, 16);
  assert.equal(processing.economy.bottleneck(), 'collection');
});

test('telemetry: machine-time normalized and invariant under frame subdivisions', () => {
  const a = flow(5, 1),
    b = flow(5, 1);
  sample(a, 12, 1, 2, 0.5);
  sample(b, 12, 0.25, 2, 0.5);
  assert.deepEqual(a.economy.flowStats, b.economy.flowStats);
  assert.equal(a.economy.flowStats.waitingRatio, 0.2);
  assert.equal(a.economy.flowStats.inputRate, 2);
  assert.equal(a.economy.flowStats.outputRate, 0.5);
  const changing = flow();
  sample(changing, 6);
  for (let i = 1; i < 5; i++) changing.harvesters.push(new Harvester(i, 0, 0));
  sample(changing, 6);
  assert.equal(changing.economy.flowStats.waitingRatio, 1 / 3);
});

test('telemetry: observation is runtime-only and Simulation populates elapsed window', () => {
  const s = new Simulation();
  const before = JSON.stringify(snapshot(s));
  sample(s, 20);
  assert.equal(JSON.stringify(snapshot(s)), before);
  assert.equal(s.economy.flowStats.seconds, 12);
  const live = new Simulation();
  for (let i = 0; i < 120; i++) live.update(1 / 60);
  assert(Math.abs(live.economy.flowStats.seconds - 2) < 1e-9);
});
