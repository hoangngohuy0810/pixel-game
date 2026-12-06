import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { worldX, worldY } from '../src/world/PlanetGrid.ts';
test('phase 2: beacon selects station-connected exposed tile and a full hopper stalls return without losing cargo', () => {
  const s = new Simulation();
  s.beacon.set(250, 0);
  const h = s.harvesters[0],
    i = s.findTarget(h);
  assert(s.grid.exposed(i));
  assert(worldX(i) > 0 && worldX(i) < 40);
  assert(Math.abs(worldY(i)) < 35);
  for (let n = 0; n < 60 * 120 && h.state !== 'WAITING'; n++) {
    h.update(s, 1 / 60);
    s.updateOrbs(1 / 60);
  }
  assert.equal(s.hopper.count, 5);
  assert.equal(h.state, 'WAITING');
  assert.equal(h.count, 1);
  const removed = s.grid.total - s.grid.remaining;
  assert.equal(removed, 6);
  s.hopper.shift();
  for (let n = 0; n < 60; n++) {
    h.update(s, 1 / 60);
    s.updateOrbs(1 / 60);
  }
  assert.equal(s.hopper.count, 5);
  assert.equal(h.count, 0);
  assert.equal(s.delivered, 6);
});
test('phase 2: pooled effects reuse bounded storage; return speed is 2.5 times outbound', () => {
  const s = new Simulation(),
    h = s.harvesters[0];
  h.x = 100;
  h.state = 'RETURNING';
  h.receive(1);
  h.state = 'RETURNING';
  h.update(s, 0.1);
  assert(Math.abs(h.x - 84) < 0.0001);
  const ref = s.debris.x;
  for (let n = 0; n < 2000; n++) s.debris.emit(0, 0, 1);
  assert.equal(s.debris.x, ref);
  assert.equal(s.debris.active.length, 768);
  for (let n = 0; n < 120; n++) s.debris.update(1 / 60);
  assert.equal(
    s.debris.active.reduce((a, b) => a + b, 0),
    0,
  );
});
