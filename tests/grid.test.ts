import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLegacyMap as generateMap } from '../src/world/MapGenerator.ts';
import { PlanetGrid, SIZE, HP, worldX, worldY, cellAt } from '../src/world/PlanetGrid.ts';
test('phase 1: typed arrays, circle, strata and exact 5x5 safe area', () => {
  const g = generateMap();
  assert(
    g.type instanceof Uint8Array && g.hp instanceof Uint8Array && g.maxHp instanceof Uint8Array,
  );
  assert.equal(g.type.length, 4096);
  assert(g.total > 3100 && g.total < 3300);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x,
        dx = x - 32,
        dy = y - 32,
        r = Math.hypot(dx + 0.5, dy + 0.5);
      if (r > 32 || (Math.abs(dx) <= 2 && Math.abs(dy) <= 2)) assert.equal(g.type[i], 0);
      else {
        assert.equal(g.type[i], r >= 18 ? 1 : 2);
        assert.equal(g.hp[i], HP[g.type[i]]);
      }
      assert.equal(cellAt(worldX(i), worldY(i)), i);
    }
  assert.equal(g.progress, 0);
});
test('phase 1: damage changes only dirty cell, exposed boundary and completion are consistent', () => {
  const g = new PlanetGrid();
  g.set(32 * 64 + 32, 2);
  g.dirty.fill(0);
  const i = 32 * 64 + 32;
  assert(g.exposed(i));
  assert.equal(g.damage(i, 10), false);
  assert.equal(g.hp[i], 20);
  assert.equal(
    g.dirty.reduce((s, v) => s + v, 0),
    1,
  );
  assert.equal(g.damage(i, 20), true);
  assert.equal(g.remaining, 0);
  assert.equal(g.progress, 1);
  assert.equal(g.damage(i, 10), false);
  assert.equal(g.remaining, 0);
});
