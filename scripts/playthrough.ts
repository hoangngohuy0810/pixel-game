import { Simulation } from '../src/core/Simulation.ts';
import { generateMap } from '../src/world/MapGenerator.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
export const PURCHASE_PLAN = [
  1, 2, 1, 0, 3, 2, 4, 7, 0, 1, 3, 2, 0, 7, 4, 1, 3, 2, 0, 7, 5, 1, 0, 4, 7, 2, 5, 1, 0, 7, 6, 5, 1,
  0, 7, 5, 1, 0, 7, 5, 1, 0, 7, 5, 1, 0, 7,
];
export function playthrough(seed: number, roundtrip = false, existing?: Simulation) {
  let s = existing ?? new Simulation();
  if (!existing) {
    s.seed = seed;
    s.grid = generateMap(seed, true);
  }
  let next = 0,
    swipe = 0,
    dir = false,
    peakOrbs = 0,
    saves = 0;
  const dt = 1 / 60,
    marks: number[] = [];
  for (let frame = 0; frame < 60 * 2400; frame++) {
    s.update(dt);
    swipe += dt;
    if (swipe >= 0.3) {
      swipe -= 0.3;
      dir = !dir;
      s.refinery.loadBatch(s);
      for (const y of [290, 390]) s.refinery.swipe(s, dir ? 0 : 480, y, dir ? 480 : 0, y);
    }
    if (frame % 60 === 0) {
      if (next < PURCHASE_PLAN.length && s.economy.buy(s, PURCHASE_PLAN[next])) next++;
      if (s.cores >= 2 && !s.magnet) s.unlockTech(0);
      if (s.cores >= 4 && !s.relay) s.unlockTech(1);
      if (s.grid.total - s.grid.remaining !== s.pendingResources + s.refined)
        throw new Error('Resource conservation failed at ' + s.time);
    }
    peakOrbs = Math.max(peakOrbs, s.orbs.count);
    for (let i = 0; i < 3; i++) if (s.milestones[i] && !marks[i]) marks[i] = Math.round(s.time);
    if (roundtrip && frame > 0 && frame % (60 * 41) === 0) {
      const restored = restore(JSON.stringify(snapshot(s)));
      if (!restored) throw new Error('Save rejected at ' + s.time);
      s = restored;
      saves++;
    }
    if (s.completedAt && !s.pendingResources) break;
  }
  return {
    sim: s,
    report: {
      seed,
      clearedSeconds: +s.completedAt.toFixed(2),
      finishedSeconds: +s.time.toFixed(2),
      minutes: +(s.completedAt / 60).toFixed(2),
      progress: +(s.grid.progress * 100).toFixed(2),
      remaining: s.grid.remaining,
      pending: s.pendingResources,
      refined: s.refined,
      total: s.grid.total,
      levels: [...s.economy.levels],
      fleet: s.harvesters.length,
      dust: Math.floor(s.dust),
      cores: s.cores,
      marks,
      peakOrbs,
      saveRoundTrips: saves,
    },
  };
}
