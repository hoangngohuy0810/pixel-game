import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { Camera2D } from '../src/render/Camera2D.ts';
import {
  radarContacts,
  radarCellSize,
  RADAR_STATION_RATIO,
  RADAR_HARVESTER_RATIO,
} from '../src/render/RadarDisplay.ts';

test('radar preserves real on-screen positions and scales station/machines to one half/one fifth of a cell', () => {
  const sim = new Simulation();
  sim.economy.levels[3] = 3;
  sim.milestones[0] = 1;
  sim.economy.apply(sim);
  const camera = new Camera2D();
  camera.left = 14;
  camera.top = 212;
  camera.width = 352;
  camera.height = 406;
  camera.x = sim.grid.stationX + 10;
  camera.y = sim.grid.stationY - 10;
  for (const zoom of [0.1, 0.35, 1, 6])
    for (const docked of [true, false]) {
      camera.zoom = zoom;
      for (const h of sim.harvesters) {
        h.x = docked ? sim.grid.stationX : 250;
        h.y = docked ? sim.grid.stationY : -250;
      }
      const contacts = radarContacts(sim, camera);
      assert.equal(contacts.length, 5);
      for (const p of contacts) {
        assert(p.x >= camera.left && p.x <= camera.left + camera.width);
        assert(p.y >= camera.top && p.y <= camera.top + camera.height);
        const actual = camera.worldToScreen(p.machine.x, p.machine.y);
        if (!p.offscreen)
          assert.deepEqual(
            { x: p.x, y: p.y },
            actual,
            'Never shift a visible machine onto a solid tile',
          );
        if (!docked) assert(p.offscreen);
      }
      assert.equal(radarCellSize(camera) * RADAR_STATION_RATIO, 49 * zoom * 0.5);
      assert.equal(radarCellSize(camera) * RADAR_HARVESTER_RATIO, 49 * zoom * 0.2);
    }
});
