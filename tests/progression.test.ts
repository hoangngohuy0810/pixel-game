import test from 'node:test';
import assert from 'node:assert/strict';
import { playthrough } from '../scripts/playthrough.ts';
test('phase 6: actual 0→100% run, affordable upgrades, both technologies, all resources refined, repeated mid-run save restores', () => {
  const { sim: s, report: r } = playthrough(68142, true);
  assert.equal(r.remaining, 0);
  assert.equal(r.progress, 100);
  assert.equal(r.pending, 0);
  assert.equal(r.refined, r.total);
  assert(s.magnet && s.relay);
  assert.equal(s.harvesters.length, 5);
  assert.deepEqual([...s.milestones], [1, 1, 1]);
  assert(r.saveRoundTrips >= 8);
  assert(r.clearedSeconds >= 600 && r.clearedSeconds <= 1200, JSON.stringify(r));
  assert.equal(s.cores, 0, 'All map cores are needed by the complete technology tree');
  assert(r.peakOrbs <= 4096);
  assert.equal(
    s.orbs.active.reduce((a, b) => a + b, 0),
    0,
  );
});
