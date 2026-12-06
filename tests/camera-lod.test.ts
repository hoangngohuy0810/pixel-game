import test from 'node:test';
import assert from 'node:assert/strict';
import { Camera2D } from '../src/render/Camera2D.ts';
import { Simulation } from '../src/core/Simulation.ts';
import { PlanetGrid } from '../src/world/PlanetGrid.ts';
import { MacroLOD } from '../src/world/MacroLOD.ts';
test('phase 3: smooth zoom preserves cursor world position and clamps zoom; pan has decaying inertia', () => {
  const c = new Camera2D();
  c.width = 1000;
  c.height = 700;
  const p = c.screenToWorld(700, 240);
  c.zoomAt(700, 240, -600);
  for (let i = 0; i < 120; i++) c.update(1 / 60);
  const q = c.screenToWorld(700, 240);
  assert(Math.abs(p.x - q.x) < 1e-8);
  assert(Math.abs(p.y - q.y) < 1e-8);
  c.zoomAt(500, 350, -100000);
  for (let i = 0; i < 120; i++) c.update(1 / 60);
  assert.equal(c.zoom, 6);
  c.zoomAt(500, 350, 100000);
  for (let i = 0; i < 120; i++) c.update(1 / 60);
  assert.equal(c.zoom, 0.8);
  c.dragging = true;
  c.pan(20, 10);
  c.dragging = false;
  const x = c.x;
  c.update(0.1);
  assert(c.x < x);
  assert(Math.abs(c.vx) < 1000);
  assert.deepEqual([MacroLOD.level(4), MacroLOD.level(2), MacroLOD.level(1)], [1, 2, 4]);
});
test('phase 3: cleanup needs more than 75%, preserves rare tiles and turns ordinary leftovers into pickups', () => {
  const s = new Simulation();
  s.grid = new PlanetGrid();
  s.zoom = 1;
  s.harvesters.length = 0;
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) s.grid.set(y * 64 + x, x === 3 && y === 3 ? 3 : 1);
  for (let i = 0, n = 0; i < 4096 && n < 12; i++)
    if (s.grid.type[i]) {
      s.grid.damage(i, 255);
      n++;
    }
  for (let i = 0; i < 60; i++) s.macro.update(s, 1 / 60);
  assert.equal(s.grid.remaining, 4);
  s.grid.damage(3 * 64, 255);
  for (let i = 0; i < 60; i++) s.macro.update(s, 1 / 60);
  assert.equal(s.grid.remaining, 1);
  assert.equal(s.grid.type[3 * 64 + 3], 3);
  assert.equal(s.orbs.count, 2);
  assert.equal(s.dust, 0);
});
