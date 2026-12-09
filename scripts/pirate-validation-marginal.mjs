import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const root = resolve(import.meta.dirname, '..'),
  temp = await mkdtemp(join(tmpdir(), 'pixel-pirate-raid-validation-'));
await cp(process.env.PIRATE_FROZEN || join(root, 'src'), join(temp, 'src'), { recursive: true });
await writeFile(join(temp, 'package.json'), '{"type":"module"}');
const variant = process.env.PIRATE_VARIANT || 'baseline';
if (variant !== 'baseline') {
  const p = join(temp, 'src/core/DefenseConfig.ts');
  let text = await readFile(p, 'utf8');
  for (const [a, b] of [
    ['stationDamage: 24', 'stationDamage: 14'],
    ['stationCadence: 28', 'stationCadence: 16'],
    ['stationRange: 22', 'stationRange: 12'],
    ['stationHull: 20', 'stationHull: 12'],
    ['hull: 18', 'hull: 12'],
    ['shield: 24', 'shield: 14'],
  ])
    text = text.replace(a, b);
  if (variant === 'calibrated' || variant === 'survival')
    text = text
      .replace('stationDamage: 8', 'stationDamage: 10')
      .replace('35 + 20 * level', '35 + 30 * level')
      .replace('18 * level', '24 * level');
  if (variant === 'survival')
    text = text
      .replace('24 * level', '60 * level')
      .replace('stationDamage: 14', 'stationDamage: 8')
      .replace('stationCadence: 16', 'stationCadence: 8')
      .replace('stationRange: 12', 'stationRange: 8');
  const head = text.indexOf('export function defenseUpgradeCost');
  let before = text.slice(0, head),
    after = text.slice(head);
  before = before.replace(/stationDamage: \d+/, 'stationDamage: 10');
  for (const [k, v] of Object.entries({
    stationDamage: 8,
    stationCadence: 8,
    stationRange: 8,
    stationHull: 12,
    hull: 12,
    shield: 14,
  }))
    after = after.replace(new RegExp(k + ': \\d+'), k + ': ' + v);
  after = after
    .replace(/35 \+ \d+ \* level/, '35 + 30 * level')
    .replace(/return \d+ \* level/, 'return 60 * level');
  text = before + after;
  await writeFile(p, text);
}
const { Simulation } = await import(pathToFileURL(join(temp, 'src/core/Simulation.ts')));
const { VALUE } = await import(pathToFileURL(join(temp, 'src/world/PlanetGrid.ts')));
const hashes = {};
for (const p of [
  'core/Simulation.ts',
  'core/EconomyManager.ts',
  'core/PirateSystem.ts',
  'core/DefenseConfig.ts',
  'entities/Harvester.ts',
])
  hashes[p] = createHash('sha256')
    .update(await readFile(join(temp, 'src', p)))
    .digest('hex');
const seeds = process.argv.includes('--full')
  ? [68142, 9123, 2026, 17, 101, 733, 4242, 65537, 314159, 271828]
  : process.env.PIRATE_QUICK
    ? [68142]
    : [68142, 9123, 733];
const manual = [
  4, 5, 1, 2, 4, 1, 0, 3, 2, 4, 7, 0, 1, 3, 2, 0, 7, 4, 1, 3, 2, 0, 7, 5, 1, 0, 4, 7, 2, 5, 1, 0, 7,
];
const auto = [
  5, 2, 2, 5, 1, 7, 5, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 3, 4, 5, 2, 7, 5, 1, 4, 5, 7, 5, 1,
  4, 5,
];
const prior = process.env.PIRATE_RESUME
  ? (await readFile(process.env.PIRATE_RESUME, 'utf8')).split(/\r?\n/).flatMap((l) => {
      try {
        return [JSON.parse(l)];
      } catch {
        return [];
      }
    })
  : [];
const reports = [],
  dt = 1 / 60;
for (const seed of seeds)
  for (const mode of process.env.PIRATE_QUICK ? ['fast', 'auto'] : ['fast', 'slow', 'auto'])
    for (const route of [
      ['near', 'far'][(seeds.indexOf(seed) + ['fast', 'slow', 'auto'].indexOf(mode)) % 2],
    ])
      for (const policy of ['armor', 'station']) {
        const old = prior.find(
          (x) => x.seed === seed && x.mode === mode && x.route === route && x.policy === policy,
        );
        if (old) {
          reports.push(old);
          console.log(JSON.stringify(old));
          continue;
        }
        const s = new Simulation(seed);
        assert(s.pirates, 'integration required');
        if (policy === 'control') s.pirates.update = () => {};
        const apply = s.economy.apply.bind(s.economy);
        s.economy.apply = (sim) => {
          apply(sim);
          for (const h of sim.harvesters) {
            h.speed = 48 * (1 + 0.12 * sim.economy.levels[0]);
            h.dps = 16 + 3 * sim.economy.levels[1];
          }
        };
        s.economy.apply(s);
        let grossEarned = 0,
          income = 0,
          next = 0,
          swipe = 0,
          spend = 0,
          productionSpend = 0,
          engineBuys = 0,
          clear = null,
          downTime = 0,
          retreatTime = 0,
          disabled = 0,
          empty = 0,
          emptyMax = 0,
          emptyTotal = 0,
          first25 = null,
          routeEnd = null,
          raidOpen = null;
        const events = [],
          purchases = [];
        s.onEvent = (name, type) => {
          if (name === 'deposit') income += VALUE[type] * s.refinery.efficiency;
        };
        for (let frame = 0; frame < 2400 * 60; frame++) {
          const cash = s.dust,
            loss = s.lostDust,
            prevDown = s.harvesters.map((h) => h.recoveryRemaining > 0);
          income = 0;
          s.returnMultiplier = s.milestones[1] ? 1.5 : 1;
          const returning = s.harvesters.filter(
            (h) => h.state === 'RETURNING' || h.state === 'WAITING',
          );
          for (const h of returning) h.speed *= 1.5 / (s.returnSpeedFactor ?? 2.5);
          s.update(dt);
          for (const h of returning) h.speed = 48 * (1 + 0.12 * s.economy.levels[0]);
          grossEarned += income;
          assert(
            Math.abs(s.dust - (cash + income - (s.lostDust - loss))) < 1e-6,
            'unearned reward/dust discrepancy',
          );
          for (const h of s.harvesters) {
            if (h.recoveryRemaining > 0) {
              downTime += dt;
              if (!prevDown[h.id]) disabled++;
            }
            assert(h.load <= h.capacity);
          }
          if (s.fleetRetreat) retreatTime += dt;
          for (const e of s.pirates.drainEvents()) {
            events.push({ ...e, progress: s.grid.progress, dust: s.dust, refined: s.refined });
            if (e.type === 'raid-start') {
              assert(raidOpen === null, 'overlap');
              assert(s.grid.progress >= 0.25 && s.grid.progress < 1);
              raidOpen = e.time;
              if (policy === 'retreat') s.retreatAll();
            }
            if (e.type === 'raid-end') {
              assert(raidOpen !== null);
              raidOpen = null;
              if (policy === 'retreat') s.resumeFleet();
            }
          }
          if (s.grid.progress >= 0.25 && first25 === null) {
            first25 = s.time;
            routeEnd = s.time + 110;
            s.beacon.set(
              route === 'near' ? s.grid.stationX + 32 : 180,
              route === 'near' ? s.grid.stationY - 32 : -170,
            );
          }
          if (routeEnd !== null && s.time >= routeEnd && s.beacon.active) {
            s.beacon.active = false;
            s.beacon.revision++;
            routeEnd = null;
          }
          if (!s.hopper.count && !s.refinery.shellCount) {
            empty += dt;
            emptyTotal += dt;
            emptyMax = Math.max(emptyMax, empty);
          } else empty = 0;
          swipe += dt;
          if ((mode !== 'auto' || s.time < 60) && swipe >= (mode === 'slow' ? 1.2 : 0.3)) {
            swipe = 0;
            s.refinery.loadBatch(s);
            for (const y of [290, 390]) s.refinery.swipe(s, 0, y, 480, y);
          }
          if (frame % 60 === 0) {
            if (s.grid.progress >= 0.2) {
              if (policy === 'engine' && engineBuys < 1) {
                const before = s.dust;
                if (s.economy.buy(s, 0)) {
                  engineBuys++;
                  spend += before - s.dust;
                  purchases.push({ time: s.time, id: 'engine', cost: before - s.dust });
                }
              }
              const keys =
                policy === 'armor' ? ['shield'] : policy === 'station' ? ['stationRange'] : [];
              for (const k of keys
                .sort((a, b) => s.pirates.levels[a] - s.pirates.levels[b])
                .filter((k) => s.pirates.upgradeCost(k, s.grid.progress) !== null))
                if (s.pirates.levels[k] < 1) {
                  const before = s.dust;
                  if (s.buyDefenseUpgrade(k)) {
                    spend += before - s.dust;
                    purchases.push({ time: s.time, id: k, cost: before - s.dust });
                  }
                  break;
                }
            }
            const plan = mode === 'auto' ? auto : manual,
              before = s.dust;
            if (s.economy.buy(s, plan[next])) {
              productionSpend += before - s.dust;
              next++;
            }
            s.unlockTech(0);
            s.unlockTech(1);
            assert.equal(
              s.grid.total - s.grid.remaining,
              s.pendingResources + s.refined + s.lostResources,
              'conservation',
            );
          }
          if (!s.grid.remaining && clear === null) clear = s.time;
          if (!s.grid.remaining && !s.pendingResources && !s.pirates.active) break;
        }
        reports.push({
          seed,
          mode,
          route,
          policy,
          clear,
          finish: !s.grid.remaining && !s.pendingResources && !s.pirates.active ? s.time : null,
          elapsed: s.time,
          remaining: s.grid.remaining,
          pending: s.pendingResources,
          finalDust: s.dust,
          grossEarned,
          lostResources: s.lostResources,
          lostCargoByType: [...s.lostCargoByType],
          lostDust: s.lostDust,
          refined: s.refined,
          cores: s.cores,
          magnet: s.magnet,
          relay: s.relay,
          spend,
          productionSpend,
          disabled,
          downTime,
          retreatTime,
          emptyMax,
          emptyTotal,
          first25,
          events,
          purchases,
        });
        console.log(JSON.stringify(reports.at(-1)));
      }
await writeFile(
  join(
    root,
    'docs/pirate-validation-raids-' +
      variant +
      '-marginal-compact' +
      (process.argv.includes('--full') ? '-full' : '-pilot') +
      '.json',
  ),
  JSON.stringify(
    {
      temp,
      hashes,
      method:
        'Frozen real integrated engine;48/16,return1.5,50%bonus1.5;60Hz;manual swipes .3/1.2s,auto60s bootstrap. Near/far beacon25% for110s; defense max1level cash-paid;40min censor; no field assist. No live saves.',
      reports,
    },
    null,
    2,
  ),
);
