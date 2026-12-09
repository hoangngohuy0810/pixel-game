import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Only isolated engine copies and new report files are written. No player saves.
const root = resolve(import.meta.dirname, '..');
const seeds = [68142, 9123, 2026, 17, 101, 733, 4242, 65537, 314159, 271828];
const zooms = [1, 1.49, 1.5, 2];
const dt = 1 / 60,
  cap = 2400;
const plan = [
  4, 5, 1, 2, 4, 1, 0, 3, 2, 4, 7, 0, 1, 3, 2, 0, 7, 4, 1, 3, 2, 0, 7, 5, 1, 0, 4, 7, 2, 5, 1, 0, 7,
  5, 1, 0, 7, 5, 1, 0, 7, 5, 1, 0, 7,
];
const passive = [
  5, 2, 2, 5, 1, 7, 5, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 4, 5, 7, 5, 1,
  4, 5,
];
const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20e6 }).trim();
const baselineCommit = git('rev-parse', 'HEAD');
const temp = await mkdtemp(join(tmpdir(), 'pixel-final-balance-matrix-'));
const files = git('ls-tree', '-r', '--name-only', 'HEAD', 'src')
  .split(/\r?\n/)
  .filter((x) => x.endsWith('.ts'));
for (const variant of ['baseline', 'candidate']) {
  const selected =
    variant === 'baseline'
      ? files
      : (await readdir(join(root, 'src'), { recursive: true }))
          .filter((x) => x.endsWith('.ts'))
          .map((x) => 'src/' + x.replaceAll('\\', '/'));
  for (const file of selected) {
    const target = join(temp, variant, file);
    await mkdir(dirname(target), { recursive: true });
    const content =
      variant === 'baseline'
        ? execFileSync('git', ['show', `HEAD:${file}`], { cwd: root, maxBuffer: 20e6 })
        : await readFile(join(root, file));
    await writeFile(target, content);
  }
  await writeFile(join(temp, variant, 'package.json'), ' {"type":"module"} ');
}
const round = (x) => +x.toFixed(3);
function manual(s) {
  s.refinery.loadBatch(s);
  for (const y of [290, 390]) s.refinery.swipe(s, 0, y, 480, y);
}
function run(Simulation, seed, mode, zoom, route = 'free') {
  const s = new Simulation(seed);
  s.zoom = zoom;
  const purchasePlan = mode === 'auto' ? passive : plan;
  let next = 0,
    swipe = 0,
    waiting = 0,
    machineTime = 0,
    heavyMined = 0,
    freeMachineAt = null,
    checksum = 2166136261;
  const purchases = [];
  s.onEvent = (name, type) => {
    if (name === 'mine' && type === 3) heavyMined++;
  };
  for (let frame = 0; frame < cap * 60; frame++) {
    s.update(dt);
    swipe += dt;
    if ((mode !== 'auto' || s.time < 60) && swipe >= (mode === 'slow' ? 1.2 : 0.3)) {
      swipe = 0;
      manual(s);
    }
    machineTime += s.harvesters.length * dt;
    for (const h of s.harvesters) if (h.state === 'WAITING') waiting += dt;
    if (s.milestones[0] && freeMachineAt === null) {
      freeMachineAt = round(s.time);
      assert.equal(s.harvesters.length, 2 + s.economy.levels[3]);
    }
    if (frame % 60 === 0) {
      const id = purchasePlan[next],
        cost = s.economy.cost(id),
        cash = s.dust;
      if (next < purchasePlan.length && s.economy.buy(s, id)) {
        assert(Math.abs(s.dust - (cash - cost)) < 1e-6);
        purchases.push({ at: round(s.time), id, cost });
        next++;
      }
      if (!s.magnet) s.unlockTech(0);
      if (!s.relay) s.unlockTech(1);
      if (route !== 'free' && frame === 60 * 30)
        s.beacon.set(
          route === 'near' ? s.grid.stationX + 32 : 180,
          route === 'near' ? s.grid.stationY - 32 : -170,
        );
      // Use a fixed, visible beacon for first 3 minutes, then clear it. This is a route scenario, not perpetual tunnel optimization.
      if (route !== 'free' && frame === 60 * 210) {
        s.beacon.active = false;
        s.beacon.revision++;
      }
      assert.equal(
        s.grid.total - s.grid.remaining,
        s.pendingResources + s.refined,
        `conservation ${seed}/${mode}/${zoom}/${route} at ${s.time}`,
      );
      assert(s.harvesters.length <= 5);
      for (const value of [
        s.grid.remaining,
        s.pendingResources,
        s.refined,
        Math.round(s.dust * 1e6),
        ...s.economy.levels,
      ]) {
        checksum = Math.imul(checksum ^ value, 16777619) >>> 0;
      }
    }
    if (s.completedAt && !s.pendingResources) break;
  }
  assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined);
  return {
    seed,
    mode,
    zoom,
    route,
    clearSeconds: s.completedAt ? round(s.completedAt) : null,
    finishSeconds: s.completedAt && !s.pendingResources ? round(s.time) : null,
    elapsed: round(s.time),
    remaining: s.grid.remaining,
    pending: s.pendingResources,
    total: s.grid.total,
    refined: s.refined,
    cores: s.cores,
    dust: round(s.dust),
    levels: [...s.economy.levels],
    fleet: s.harvesters.length,
    freeMachineAt,
    heavyMined,
    waitingFraction: round(waiting / machineTime),
    machineSeconds: round(machineTime),
    purchases,
    checksum,
  };
}
const results = [];
for (const variant of ['baseline', 'candidate']) {
  const { Simulation } = await import(
    pathToFileURL(join(temp, variant, 'src/core/Simulation.ts')).href
  );
  for (const seed of seeds) {
    for (const mode of ['fast', 'slow', 'auto'])
      for (const zoom of zooms) results.push({ variant, ...run(Simulation, seed, mode, zoom) });
    // Near/far routes use active manual play at both sides of old zoom gate.
    for (const route of ['near', 'far'])
      for (const zoom of [1, 2])
        results.push({ variant, ...run(Simulation, seed, 'fast', zoom, route) });
    console.log(`${variant}: seed ${seed} complete (${results.length} runs)`);
  }
}
const errors = [];
for (const seed of seeds)
  for (const mode of ['fast', 'slow', 'auto']) {
    const rows = results.filter(
      (r) => r.variant === 'candidate' && r.seed === seed && r.mode === mode && r.route === 'free',
    );
    if (new Set(rows.map((r) => r.checksum)).size !== 1)
      errors.push(`candidate zoom drift seed=${seed} mode=${mode}`);
  }
for (const seed of seeds)
  for (const route of ['near', 'far']) {
    const rows = results.filter(
      (r) => r.variant === 'candidate' && r.seed === seed && r.route === route,
    );
    if (new Set(rows.map((r) => r.checksum)).size !== 1)
      errors.push(`candidate zoom drift seed=${seed} route=${route}`);
  }
const summary = [];
for (const variant of ['baseline', 'candidate'])
  for (const mode of ['fast', 'slow', 'auto']) {
    const rows = results.filter(
      (r) => r.variant === variant && r.mode === mode && r.zoom === 1 && r.route === 'free',
    );
    const clear = rows.flatMap((r) => (r.clearSeconds == null ? [] : [r.clearSeconds / 60])),
      finish = rows.flatMap((r) => (r.finishSeconds == null ? [] : [r.finishSeconds / 60]));
    const stats = (a) =>
      a.length
        ? {
            min: round(Math.min(...a)),
            mean: round(a.reduce((a, b) => a + b, 0) / a.length),
            max: round(Math.max(...a)),
          }
        : null;
    summary.push({
      variant,
      mode,
      completed: finish.length,
      mapMinutes: stats(clear),
      refineryMinutes: stats(finish),
    });
  }
const output = {
  baselineCommit,
  candidateSource: 'frozen working-tree src copy at command start',
  createdAt: new Date().toISOString(),
  method:
    '60Hz; 10 fixed seeds, fast two-row swipes >=0.3s, slow >=1.2s; auto receives 60s manual bootstrap then no manual input. Auto uses hammer-focused plan, manual uses existing audit plan. No free cash, one purchase attempt per second. 40min censoring; null finish is not a completed run. Near/far beacons held 30–210s, then free mining. No browser/input-latency or human testing. Separate map-clear and processing complete. All simulated source imports frozen outside checkout. Legacy-save tests owned by Macro worker.',
  runCount: results.length,
  errors,
  summary,
  results,
};
await writeFile(
  join(root, 'docs/final-balance-matrix-results.json'),
  JSON.stringify(output, null, 2) + '\n',
);
const lines = [
  '# Final balance acceptance matrix',
  '',
  `Baseline: ${baselineCommit}. Runs: ${results.length}.`,
  '',
  output.method,
  '',
  '| Version | Play | Complete | Map min/mean/max (min) | Refinery min/mean/max (min) |',
  '|---|---|---|---|---|',
];
for (const s of summary)
  lines.push(
    `| ${s.variant} | ${s.mode} | ${s.completed}/10 | ${s.mapMinutes ? Object.values(s.mapMinutes).join(' / ') : 'censored'} | ${s.refineryMinutes ? Object.values(s.refineryMinutes).join(' / ') : 'censored'} |`,
  );
lines.push(
  '',
  'Candidate zoom invariance: ' +
    (errors.length
      ? errors.join('; ')
      : 'PASS for every sampled second in all 50 seed/mode/route groups.'),
  '',
  'Conservation, purchase debits, five-machine limit and free-machine milestone assertions passed in every run. Goals of 12–15 minutes manual and 20–25 minutes automatic are hypotheses, not universal promises; results depend on purchasing and input model. No gameplay parameters were tuned by this script.',
  '',
  'Reproduce: `node --experimental-strip-types scripts/final-balance-matrix.mjs`. Outputs are these two new files only; isolated engine copies remain in the system temp directory for inspection.',
);
await writeFile(join(root, 'docs/final-balance-matrix.md'), lines.join('\n') + '\n');
console.log(JSON.stringify({ summary, errors, runCount: results.length }, null, 2));
if (errors.length) process.exitCode = 1;
