import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { PlanetGrid } from '../src/world/PlanetGrid.ts';
test('phase 6: partial unload maintains exact weighted cargo, and waiting ships fly to a moved relay', () => {
  const s = new Simulation(),
    h = s.harvesters[0];
  s.grid = new PlanetGrid('asteroid');
  h.capacity = 7;
  h.receive(3);
  h.receive(2);
  h.receive(1);
  for (let i = 0; i < 4; i++) s.hopper.push(1);
  h.state = 'RETURNING';
  h.x = s.grid.stationX;
  h.y = s.grid.stationY;
  h.update(s, 0.1);
  assert.equal(h.state, 'WAITING');
  assert.equal(h.count, 2);
  assert.equal(h.load, 2);
  assert.equal(h.heavy, false);
  s.relay = true;
  s.beacon.set(s.grid.stationX + 120, s.grid.stationY);
  h.update(s, 0.1);
  assert.equal(h.state, 'RETURNING');
  assert.equal(h.x, s.grid.stationX + h.speed * s.returnSpeedFactor * 0.1);
  assert.equal(h.count, 2);
});
