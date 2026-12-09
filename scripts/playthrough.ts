import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
export const PURCHASE_PLAN = [
  4, 5, 1, 2, 4, 1, 0, 3, 2, 4, 7, 0, 1, 3, 2, 0, 7, 4, 1, 3, 2, 0, 7, 5, 1, 0, 4, 7, 2, 5, 1, 0, 7,
  5, 1, 0, 7, 5, 1, 0, 7, 5, 1, 0, 7, 5, 1, 0, 7,
];
export function playthrough(
  seed: number,
  roundtrip = false,
  existing?: Simulation,
  options: { swipeInterval?: number } = {},
) {
  const swipeInterval = options.swipeInterval ?? 0.3,
    plan = PURCHASE_PLAN;
  let s = existing ?? new Simulation(seed);
  let next = 0,
    swipe = 0,
    dir = false,
    peakOrbs = 0,
    saves = 0;
  const dt = 1 / 60,
    marks: number[] = [];
  const purchases: {
    time: number;
    id: number;
    cost: number;
    fleet: number;
    returnMultiplier: number;
  }[] = [];
  const stages = Array.from({ length: 4 }, () => ({
    seconds: 0,
    delivered: 0,
    waitingMachineSeconds: 0,
    emptyBenchSeconds: 0,
  }));
  let emptyRun = 0,
    longestEmptyBench = 0,
    lastDelivered = s.delivered;
  for (let frame = 0; frame < 60 * 2400; frame++) {
    s.update(dt);
    const stage = stages[s.milestones.reduce((a, b) => a + b, 0)];
    stage.seconds += dt;
    stage.delivered += s.delivered - lastDelivered;
    lastDelivered = s.delivered;
    for (const h of s.harvesters) if (h.state === 'WAITING') stage.waitingMachineSeconds += dt;
    if (!s.hopper.count && !s.refinery.shellCount) {
      stage.emptyBenchSeconds += dt;
      emptyRun += dt;
      longestEmptyBench = Math.max(longestEmptyBench, emptyRun);
    } else emptyRun = 0;
    swipe += dt;
    if (swipe >= swipeInterval) {
      swipe -= swipeInterval;
      dir = !dir;
      s.refinery.loadBatch(s);
      for (const y of [290, 390]) s.refinery.swipe(s, dir ? 0 : 480, y, dir ? 480 : 0, y);
    }
    if (frame % 60 === 0) {
      const id = plan[next],
        cost = s.economy.cost(id);
      if (next < plan.length && s.economy.buy(s, id)) {
        purchases.push({
          time: +s.time.toFixed(2),
          id,
          cost,
          fleet: s.harvesters.length,
          returnMultiplier: s.returnMultiplier,
        });
        next++;
      }
      if (!s.magnet) s.unlockTech(0);
      if (!s.relay) s.unlockTech(1);
      if (s.grid.total - s.grid.remaining !== s.pendingResources + s.refined + s.lostResources)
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
      lost: s.lostResources,
      lostByType: [...s.lostCargoByType],
      lostDust: s.lostDust,
      total: s.grid.total,
      levels: [...s.economy.levels],
      fleet: s.harvesters.length,
      dust: Math.floor(s.dust),
      cores: s.cores,
      marks,
      peakOrbs,
      saveRoundTrips: saves,
      purchases,
      stages: stages.map((stage) =>
        Object.fromEntries(Object.entries(stage).map(([key, value]) => [key, +value.toFixed(2)])),
      ),
      longestEmptyBenchSeconds: +longestEmptyBench.toFixed(2),
    },
  };
}
