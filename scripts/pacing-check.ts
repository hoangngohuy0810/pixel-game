import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { Simulation } from '../src/core/Simulation.ts';
import { playthrough } from './playthrough.ts';

const reports = [];
for (const seed of [68142, 9123, 2026]) {
  for (const variant of [
    'full',
    'slower-manual',
    'without-bonus-machine',
    'without-return-bonus',
  ]) {
    const s = new Simulation(seed);
    // Counterfactuals retain milestone timing; only one actual reward is suppressed.
    if (variant === 'without-bonus-machine') {
      const apply = s.economy.apply.bind(s.economy);
      s.economy.apply = (sim) => {
        const bonus = sim.milestones[0];
        sim.milestones[0] = 0;
        apply(sim);
        sim.milestones[0] = bonus;
      };
    }
    if (variant === 'without-return-bonus') {
      const check = s.checkMilestones.bind(s);
      s.checkMilestones = () => {
        check();
        s.returnMultiplier = 1;
      };
    }
    const { report: r } = playthrough(seed, false, s, {
      swipeInterval: variant === 'slower-manual' ? 1.2 : 0.3,
    });
    assert.equal(r.progress, 100);
    assert.equal(r.pending, 0);
    assert.equal(r.refined, r.total);
    assert.equal(r.cores, 0);
    assert(
      r.purchases[0].time <= 30,
      'An early investment must be reachable without initial funds',
    );
    if (variant === 'full') {
      assert(r.longestEmptyBenchSeconds <= 15, 'Avoid long stretches without manual refining work');
      assert(r.purchases.some((p) => p.fleet === 5 && p.returnMultiplier === 2));
    }
    reports.push({
      seed,
      variant,
      seconds: r.clearedSeconds,
      finished: r.finishedSeconds,
      firstUpgrade: r.purchases[0].time,
      longestEmptyBench: r.longestEmptyBenchSeconds,
      stages: r.stages,
    });
  }
}
await mkdir('artifacts', { recursive: true });
await writeFile(
  'artifacts/pacing.json',
  JSON.stringify(
    {
      method:
        'Fixed steps at 60 Hz; real costs and manual refining; full rewards versus individual reward suppression; 0.3 s/1.2 s swipe intervals.',
      reports,
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify(
    reports.map(({ stages, ...brief }) => brief),
    null,
    2,
  ),
);
