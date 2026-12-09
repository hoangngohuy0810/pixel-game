import assert from 'node:assert/strict';
import test from 'node:test';
import { drawMiningHammer, MINING_HAMMER_BOUNDS } from '../src/station/MiningHammer.ts';

test('hammer anchors its striking face without drawing an arm outside compact bounds', () => {
  const calls: [string, ...unknown[]][] = [];
  const ctx = new Proxy({}, { get: (_, name) => (...args: unknown[]) => calls.push([String(name), ...args]), set: () => true }) as CanvasRenderingContext2D;
  drawMiningHammer(ctx, 100, 200, -0.4, 0.8);
  assert.deepEqual(calls.slice(0, 4), [['save'], ['translate', 100, 200], ['rotate', -0.4], ['scale', 0.8, 0.8]]);
  assert.deepEqual(calls.at(-1), ['restore']);
  for (const [name, ...args] of calls) {
    if (!['moveTo', 'lineTo', 'fillRect'].includes(name)) continue;
    const [x, y, w = 0, h = 0] = args as number[];
    assert.ok(x >= MINING_HAMMER_BOUNDS.left && x + w <= MINING_HAMMER_BOUNDS.right);
    assert.ok(y >= MINING_HAMMER_BOUNDS.top && y + h <= MINING_HAMMER_BOUNDS.bottom);
  }
});

test('invalid hammer pose does not corrupt the canvas transform', () => {
  const ctx = new Proxy({}, { get: () => () => assert.fail('must not draw invalid pose') }) as CanvasRenderingContext2D;
  drawMiningHammer(ctx, NaN, 1, 0);
  drawMiningHammer(ctx, 1, 1, Infinity);
  drawMiningHammer(ctx, 1, 1, 0, 0);
});
