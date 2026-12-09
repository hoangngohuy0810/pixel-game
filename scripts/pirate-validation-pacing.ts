import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { Simulation } from '../src/core/Simulation.ts';
import { PURCHASE_PLAN } from './playthrough.ts';

// Design study only. No enemies are added and no production file is changed.
const out = 'artifacts/pirate-design-2026-12-09';
const sources = [
  'src/core/Simulation.ts',
  'src/core/EconomyManager.ts',
  'src/entities/Harvester.ts',
  'src/world/MacroLOD.ts',
];
async function fingerprints() {
  return Object.fromEntries(
    await Promise.all(
      sources.map(async (path) => [
        path,
        createHash('sha256')
          .update(await readFile(path))
          .digest('hex'),
      ]),
    ),
  );
}
const sourceHashes = await fingerprints();
const passivePlan = [
  5, 2, 2, 5, 1, 7, 5, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 4, 5, 7, 5, 1,
  4, 5,
];
const configs = [
  [64, 10, 2.5, 2],
  [48, 16, 2.5, 2],
  [48, 16, 1.5, 1.5],
  [48, 16, 1.5, 1],
] as const;
const round = (n: number) => +n.toFixed(3);
const quantile = (values: number[], q: number) =>
  values.length
    ? round([...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * q)])
    : null;
const reports = [];
for (const seed of [68142, 9123, 2026, 17, 101, 733, 4242, 65537, 314159, 271828])
  for (const [speed, power, returnBase, returnBonus] of configs)
    for (const mode of ['fast', 'slow', 'auto']) {
      const s = new Simulation(seed);
      // Explicit no-raid control even after production integration.
      if ('pirates' in s) (s as any).pirates.update = () => {};

      const apply = s.economy.apply.bind(s.economy);
      s.economy.apply = (sim) => {
        apply(sim);
        for (const h of sim.harvesters) {
          h.speed = speed * (1 + 0.12 * sim.economy.levels[0]);
          h.dps = power + 3 * sim.economy.levels[1];
        }
      };
      s.economy.apply(s);
      const plan = mode === 'auto' ? passivePlan : PURCHASE_PLAN;
      let next = 0,
        swipe = 0,
        firstDelivered = 0,
        firstUpgrade = 0,
        firstHeavy = 0,
        emptyRun = 0,
        longestEmpty = 0;
      let before25Empty = 0,
        lastDeposit = 0,
        earlyLongestDeliveryGap = 0;
      const marks: object[] = [],
        early: object[] = [],
        returns: { stage: number; seconds: number; distance: number; heavy: boolean }[] = [];
      const returning = new Map<
        number,
        { time: number; distance: number; heavy: boolean; stage: number }
      >();
      for (let frame = 0; frame < 2400 * 60; frame++) {
        const before = s.harvesters.map((h) => ({
          state: h.state,
          x: h.x,
          y: h.y,
          heavy: h.heavy,
        }));
        const deliveredBefore = s.delivered;
        s.returnMultiplier = s.milestones[1] ? returnBonus : 1;
        const slowed = s.harvesters.filter((h) => h.state === 'RETURNING' || h.state === 'WAITING');
        for (const h of slowed) h.speed *= returnBase / ((s as any).returnSpeedFactor ?? 2.5);
        s.update(1 / 60);
        for (const h of slowed) h.speed = speed * (1 + 0.12 * s.economy.levels[0]);
        if (!firstDelivered && s.delivered) firstDelivered = s.time;
        if (s.delivered > deliveredBefore && s.time <= 180) {
          earlyLongestDeliveryGap = Math.max(earlyLongestDeliveryGap, s.time - lastDeposit);
          lastDeposit = s.time;
        }
        for (const h of s.harvesters) {
          const prev = before[h.id];
          if (h.state === 'RETURNING' && prev?.state !== 'RETURNING')
            returning.set(h.id, {
              time: s.time,
              distance: 0,
              heavy: h.heavy,
              stage: Math.min(3, Math.floor(s.grid.progress * 4)),
            });
          const r = returning.get(h.id);
          if (r && prev) r.distance += Math.hypot(h.x - prev.x, h.y - prev.y);
          if (r && h.state !== 'RETURNING') {
            returns.push({
              stage: r.stage,
              seconds: round(s.time - r.time),
              distance: round(r.distance),
              heavy: r.heavy,
            });
            returning.delete(h.id);
          }
          if (!firstHeavy && h.heavy) firstHeavy = s.time;
        }
        const empty = !s.hopper.count && !s.refinery.shellCount;
        if (empty) {
          emptyRun += 1 / 60;
          if (!s.milestones[0]) before25Empty += 1 / 60;
        } else emptyRun = 0;
        if (s.time <= 180) longestEmpty = Math.max(longestEmpty, emptyRun);
        swipe += 1 / 60;
        if ((mode !== 'auto' || s.time < 60) && swipe >= (mode === 'slow' ? 1.2 : 0.3)) {
          swipe = 0;
          s.refinery.loadBatch(s);
          for (const y of [290, 390]) s.refinery.swipe(s, 0, y, 480, y);
        }
        if (frame % 60 === 0) {
          if (s.economy.buy(s, plan[next])) {
            next++;
            if (!firstUpgrade) firstUpgrade = s.time;
          }
          if (!s.magnet) s.unlockTech(0);
          if (!s.relay) s.unlockTech(1);
          assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
          if ([30, 60, 120, 180].includes(frame / 60))
            early.push({
              time: round(s.time),
              delivered: s.delivered,
              refined: s.refined,
              dust: round(s.dust),
              progress: round(s.grid.progress * 100),
              levels: [...s.economy.levels],
            });
        }
        for (let i = 0; i < 3; i++)
          if (s.milestones[i] && !marks[i])
            marks[i] = {
              progress: (i + 1) * 25,
              time: round(s.time),
              dust: round(s.dust),
              refined: s.refined,
              hopper: s.hopper.count,
              fleet: s.harvesters.length,
              maxDistanceFromStation: round(
                Math.max(
                  ...s.harvesters.map((h) =>
                    Math.hypot(h.x - s.grid.stationX, h.y - s.grid.stationY),
                  ),
                ),
              ),
            };
        if (s.completedAt && !s.pendingResources) break;
      }
      const returnSummary = Array.from({ length: 4 }, (_, stage) => {
        const a = returns.filter((r) => r.stage === stage),
          heavy = a.filter((r) => r.heavy);
        return {
          stage,
          count: a.length,
          p50Seconds: quantile(
            a.map((r) => r.seconds),
            0.5,
          ),
          p90Seconds: quantile(
            a.map((r) => r.seconds),
            0.9,
          ),
          maxSeconds: quantile(
            a.map((r) => r.seconds),
            1,
          ),
          heavyP90Seconds: quantile(
            heavy.map((r) => r.seconds),
            0.9,
          ),
          distanceP90: quantile(
            a.map((r) => r.distance),
            0.9,
          ),
        };
      });
      const report = {
        seed,
        speed,
        returnBase,
        returnBonus,
        power,
        mode,
        clear: round(s.completedAt),
        finish: round(s.time),
        progress: round(s.grid.progress * 100),
        firstDelivered: round(firstDelivered),
        firstUpgrade: round(firstUpgrade),
        firstHeavy: round(firstHeavy),
        longestEmptyFirst180: round(longestEmpty),
        before25Empty: round(before25Empty),
        earlyLongestDeliveryGap: round(earlyLongestDeliveryGap),
        early,
        marks,
        returnSummary,
        total: s.grid.total,
        refined: s.refined,
      };
      reports.push(report);
      console.log(JSON.stringify(report));
    }
assert.deepEqual(
  await fingerprints(),
  sourceHashes,
  'Study source changed during execution; discard mixed-version results',
);
await mkdir(out, { recursive: true });
await writeFile(
  `${out}/pacing.json`,
  JSON.stringify(
    {
      sourceHashes,
      method:
        'Current local source, calibration retained, no field assist; zero starting dust; fixed 60 Hz; existing manual plan / hammer-focused automatic plan; two-row manual swipes >=0.3 or >=1.2 seconds, auto after 60s manual bootstrap. No combat, defense expenses, retreat or resource loss implemented. Quantiles describe completed ordinary return trips and exclude blocked unloading time.',
      reports,
    },
    null,
    2,
  ),
);
