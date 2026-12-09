import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap } from '../src/world/MapGenerator.ts';
import { worldX, worldY, TILE } from '../src/world/PlanetGrid.ts';
import { mapBounds } from '../src/render/MapBounds.ts';
import { Camera2D } from '../src/render/Camera2D.ts';

test('map limits include the complete original continent, station and drifting resources, and never shrink after mining', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const grid = generateMap(seed, true),
      b = mapBounds(grid);
    assert(grid.stationX > b.left && grid.stationX < b.right);
    assert(grid.stationY > b.top && grid.stationY < b.bottom);
    assert(b.top < -310);
    for (let i = 0; i < 4096; i++)
      if (grid.original[i]) {
        assert(worldX(i) - TILE / 2 > b.left && worldX(i) + TILE / 2 < b.right);
        assert(worldY(i) - TILE / 2 > b.top && worldY(i) + TILE / 2 < b.bottom);
        grid.damage(i, 255);
      }
    assert.deepEqual(mapBounds(grid), b);
  }
});

test('camera stops at every map edge including inertia, and zooms out only far enough to show the whole region', () => {
  for (const [width, height] of [
    [732, 496],
    [352, 406],
    [1600, 300],
    [300, 1600],
  ]) {
    const c = new Camera2D(),
      b = mapBounds(generateMap(68142, true));
    c.bounds = b;
    c.width = width;
    c.height = height;
    c.zoom = c.targetZoom = 1;
    for (const [dx, dy] of [
      [1e6, 1e6],
      [-1e6, -1e6],
      [1e6, -1e6],
      [-1e6, 1e6],
    ]) {
      c.pan(dx, dy);
      const x = c.x,
        y = c.y;
      for (let i = 0; i < 120; i++) c.update(1 / 60);
      assert.equal(c.x, x);
      assert.equal(c.y, y);
      const hw = width / (2 * c.zoom * c.worldScale),
        hh = height / (2 * c.zoom * c.worldScale);
      if (b.right - b.left > 2 * hw)
        assert(c.x - hw >= b.left - 1e-8 && c.x + hw <= b.right + 1e-8);
      else assert.equal(c.x, (b.left + b.right) / 2);
      if (b.bottom - b.top > 2 * hh)
        assert(c.y - hh >= b.top - 1e-8 && c.y + hh <= b.bottom + 1e-8);
      else assert.equal(c.y, (b.top + b.bottom) / 2);
    }
    c.zoomAt(c.centerX, c.centerY, 1e6);
    for (let i = 0; i < 180; i++) c.update(1 / 60);
    assert.equal(c.zoom, c.minZoom);
    const a = c.worldToScreen(b.left, b.top),
      z = c.worldToScreen(b.right, b.bottom);
    assert(a.x >= -1e-7 && a.y >= -1e-7 && z.x <= width + 1e-7 && z.y <= height + 1e-7);
    const center = [c.x, c.y];
    c.pan(1e6, -1e6);
    c.update(1);
    assert.deepEqual([c.x, c.y], center, 'At full-map zoom there is nowhere further to pan');
  }
});
