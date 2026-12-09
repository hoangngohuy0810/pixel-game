import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { PURCHASE_PLAN } from './playthrough.ts';

const reports = [];
function step(s: Simulation, frame: number) {
  s.update(1 / 60);
  if (frame % 18 === 0) {
    s.refinery.loadBatch(s);
    for (const y of [290, 390]) s.refinery.swipe(s, 0, y, 480, y);
  }
}
for (const seed of [68142, 9123, 2026]) {
  const initial = new Simulation(seed);
  let next = 0;
  for (let frame = 0; frame < 300 * 60; frame++) {
    step(initial, frame);
    if (frame % 60 === 0 && initial.economy.buy(initial, PURCHASE_PLAN[next])) next++;
  }
  const data = JSON.stringify(snapshot(initial));
  for (const ids of [[], [3], [0, 1, 5], [1, 2], [0, 2, 7], [1, 7, 5]]) {
    const s = restore(data);
    assert(s);
    const incomeBefore = s.dust,
      refined = s.refined,
      remaining = s.grid.remaining;
    s.dust += 120;
    let spent = 0;
    for (const id of ids) {
      spent += s.economy.cost(id);
      assert(spent <= 120);
      assert(s.economy.buy(s, id));
    }
    for (let frame = 0; frame < 120 * 60; frame++) step(s, frame);
    assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
    reports.push({
      seed,
      ids,
      budget: 120,
      spent,
      mined: remaining - s.grid.remaining,
      refined: s.refined - refined,
      income: +(s.dust - incomeBefore - 120 + spent).toFixed(3),
      cashIncreaseAfterSpending: +(s.dust - incomeBefore - 120).toFixed(3),
    });
  }
}
console.log(JSON.stringify(reports, null, 2));
await mkdir('artifacts/upgrade-audit-2026-12-09', { recursive: true });
await writeFile(
  'artifacts/upgrade-audit-2026-12-09/budget.json',
  JSON.stringify(
    {
      method:
        'Independent replay to 300s using current plan, then clone. Every choice receives exactly 120 dust, spends its listed cost and retains change. No purchases for 120s; active two-row manual swipes each 0.3s. No milestone or combo suppression.',
      reports,
    },
    null,
    2,
  ),
);
