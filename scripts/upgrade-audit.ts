import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { PURCHASE_PLAN } from './playthrough.ts';

// Audit only: production balance and saves are never changed.
const seeds = [68142, 9123, 2026];
const out = 'artifacts/upgrade-audit-2026-12-09';
const dt = 1 / 60;
const round = (n: number) => +n.toFixed(3);
type Mode = 'active' | 'slow' | 'passive';
type Tune =
  | 'current'
  | 'cargo-soft'
  | 'cutter-soft'
  | 'no-efficiency'
  | 'no-combo'
  | 'no-auto'
  | 'no-engine'
  | 'no-bonus'
  | 'fleet-prices'
  | 'auto-stronger'
  | 'zoom-close'
  | 'candidate';

function tune(s: Simulation, variant: Tune) {
  if (variant === 'fleet-prices' || variant === 'candidate') {
    const cost = s.economy.cost.bind(s.economy);
    s.economy.cost = (id) => (id === 3 ? Math.ceil(150 * 1.4 ** s.economy.levels[3]) : cost(id));
  }
  if (variant === 'zoom-close') s.zoom = 2;
  if (variant === 'candidate') {
    // Proposed gameplay cleanup is independent of rendering/camera zoom.
    const updateMacro = s.macro.update.bind(s.macro);
    s.macro.update = (sim, dt) => {
      const zoom = sim.zoom;
      sim.zoom = 1.2;
      updateMacro(sim, dt);
      sim.zoom = zoom;
    };
  }
  const apply = s.economy.apply.bind(s.economy);
  s.economy.apply = (sim) => {
    const bonus = sim.milestones[0];
    if (variant === 'no-bonus') sim.milestones[0] = 0;
    apply(sim);
    sim.milestones[0] = bonus;
    for (const h of sim.harvesters) {
      if (variant === 'cargo-soft') h.capacity = [1, 2, 4, 6, 9, 13][sim.economy.levels[2]];
      if (variant === 'cutter-soft') h.dps = 10 + 2 * sim.economy.levels[1];
      if (variant === 'no-engine') h.speed = 64;
    }
    if (variant === 'no-efficiency') sim.refinery.efficiency = 1;
    if (variant === 'no-auto') sim.refinery.autoRate = 0;
    if ((variant === 'auto-stronger' || variant === 'candidate') && sim.economy.levels[5])
      sim.refinery.autoRate = 0.9 + 0.3 * (sim.economy.levels[5] - 1);
  };
  s.economy.apply(s);
}

function manual(s: Simulation) {
  s.refinery.loadBatch(s);
  for (const y of [290, 390]) s.refinery.swipe(s, 0, y, 480, y);
}

function run(seed: number, mode: Mode, variant: Tune = 'current', plan: number[] = PURCHASE_PLAN) {
  const s = new Simulation(seed);
  tune(s, variant);
  let next = 0,
    swipe = 0,
    waiting = 0,
    idle = 0,
    buff = 0,
    empty = 0;
  const marks: number[] = [],
    purchases: object[] = [],
    checkpoints: object[] = [];
  for (let frame = 0; frame < 60 * 2400; frame++) {
    if (variant === 'no-combo') s.overload = 0;
    s.update(dt);
    swipe += dt;
    const active = mode !== 'passive' || s.time < 60;
    if (active && swipe >= (mode === 'slow' ? 1.2 : 0.3)) {
      swipe = 0;
      manual(s);
    }
    if (s.overload > 0) buff += dt;
    for (const h of s.harvesters) {
      if (h.state === 'WAITING') waiting += dt;
      if (h.state === 'IDLE') idle += dt;
    }
    if (!s.hopper.count && !s.refinery.shellCount) empty += dt;
    for (let i = 0; i < 3; i++) if (s.milestones[i] && !marks[i]) marks[i] = round(s.time);
    if (frame % 60 === 0) {
      const id = plan[next],
        cost = s.economy.cost(id);
      if (next < plan.length && s.economy.buy(s, id)) {
        purchases.push({ time: round(s.time), id, cost });
        next++;
      }
      if (!s.magnet) s.unlockTech(0);
      if (!s.relay) s.unlockTech(1);
      assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
      if ([90, 300, 600].includes(frame / 60)) checkpoints.push(snapshot(s));
    }
    if (s.completedAt && !s.pendingResources) break;
  }
  return {
    checkpoints,
    report: {
      seed,
      mode,
      variant,
      clear: round(s.completedAt),
      finish: round(s.time),
      progress: round(s.grid.progress * 100),
      refined: s.refined,
      total: s.grid.total,
      dust: round(s.dust),
      levels: [...s.economy.levels],
      marks,
      waiting: round(waiting),
      idle: round(idle),
      buffSeconds: round(buff),
      emptyBenchSeconds: round(empty),
      purchases,
    },
  };
}

const full: object[] = [],
  windows: object[] = [];
const leanPlan = [
  4, 2, 2, 1, 3, 7, 1, 3, 2, 0, 7, 1, 3, 2, 0, 7, 1, 0, 7, 2, 1, 0, 7, 1, 0, 7, 1, 0, 7,
];
const efficiencyPlan = [7, 7, 2, 2, 1, 3, 4, 7, 3, 1, 2, 0, 7, 3, 1, 2, 0, 7, 1, 0, 7, 2, 1, 0, 7];
const passivePlan = [
  5, 2, 2, 5, 1, 7, 5, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 4, 5, 7, 5, 1,
  4, 5,
];
for (const seed of seeds) {
  for (const [mode, variant] of [
    ['active', 'current'],
    ['slow', 'current'],
    ['passive', 'current'],
    ['active', 'cargo-soft'],
    ['active', 'cutter-soft'],
    ['active', 'no-efficiency'],
    ['active', 'no-combo'],
    ['active', 'no-auto'],
    ['active', 'no-engine'],
    ['active', 'no-bonus'],
    ['active', 'fleet-prices'],
    ['active', 'zoom-close'],
    ['active', 'candidate'],
  ] as [Mode, Tune][]) {
    const r = run(seed, mode, variant);
    full.push(r.report);
    console.log(JSON.stringify(r.report));
    if (mode !== 'active' || variant !== 'current') continue;
    for (const checkpoint of r.checkpoints) {
      for (const testMode of ['active', 'passive'] as Mode[]) {
        for (const id of [-1, 0, 1, 2, 3, 4, 5, 7]) {
          const s = restore(JSON.stringify(checkpoint));
          assert(s);
          const before = s.refined,
            delivered = s.delivered,
            mined = s.grid.remaining;
          const at = s.time,
            levels = [...s.economy.levels],
            startDust = s.dust;
          const cost = id < 0 ? 0 : s.economy.cost(id);
          // Marginal experiment: grant exactly the purchase cost, then spend it.
          // All branches retain the same unspent cash; no subsequent purchases.
          if (id >= 0) {
            s.dust += cost;
            if (!s.economy.buy(s, id)) continue;
          }
          let buff = 0,
            waiting = 0;
          for (let frame = 0; frame < 120 * 60; frame++) {
            s.update(dt);
            if (testMode === 'active' && frame % 18 === 0) manual(s);
            if (s.overload > 0) buff += dt;
            for (const h of s.harvesters) if (h.state === 'WAITING') waiting += dt;
          }
          assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
          windows.push({
            seed,
            at: round(at),
            mode: testMode,
            id,
            cost,
            levels,
            mined: mined - s.grid.remaining,
            refined: s.refined - before,
            delivered: s.delivered - delivered,
            income: round(s.dust - startDust),
            waiting: round(waiting),
            buff: round(buff),
          });
        }
      }
    }
  }
  for (const [name, plan] of [
    ['lean', leanPlan],
    ['efficiency-first', efficiencyPlan],
  ] as const) {
    const r = run(seed, 'active', 'current', [...plan]);
    full.push({ ...r.report, strategy: name });
    console.log(JSON.stringify({ ...r.report, strategy: name }));
  }
  for (const variant of ['current', 'auto-stronger', 'candidate'] as Tune[]) {
    const r = run(seed, 'passive', variant, passivePlan);
    full.push({ ...r.report, strategy: 'passive-focused' });
    console.log(JSON.stringify({ ...r.report, strategy: 'passive-focused' }));
  }
}
await mkdir(out, { recursive: true });
await writeFile(
  `${out}/results.json`,
  JSON.stringify(
    {
      method:
        '60 Hz; three fixed seeds; full runs from zero dust; active two-row swipes every >=0.3s; slow >=1.2s; passive after 60s bootstrap. Marginal tests clone baseline at 90/300/600s, grant and spend one upgrade cost, then freeze purchases for 120s. Default zoom=1.2, no beacon, cursor or relay use. All variants preserve resource counts. Artificial marginal funding is not a player economy run.',
      full,
      windows,
    },
    null,
    2,
  ),
);
