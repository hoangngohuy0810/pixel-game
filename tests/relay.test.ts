import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
test('phase 6: partial unload maintains exact weighted cargo, and waiting ships fly to a moved relay', () => {
  const s = new Simulation(),
    h = s.harvesters[0];
  h.capacity = 7;
  h.receive(3);
  h.receive(2);
  h.receive(1);
  for (let i = 0; i < 4; i++) s.hopper.push(1);
  h.state = 'RETURNING';
  h.x = 0;
  h.y = 0;
  h.update(s, 0.1);
  assert.equal(h.state, 'WAITING');
  assert.equal(h.count, 2);
  assert.equal(h.load, 2);
  assert.equal(h.heavy, false);
  s.relay = true;
  s.beacon.set(120, 0);
  h.update(s, 0.1);
  assert.equal(h.state, 'RETURNING');
  assert.equal(h.x, 16);
  assert.equal(h.count, 2);
});
