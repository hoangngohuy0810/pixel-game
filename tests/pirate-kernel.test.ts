import test from 'node:test';
import { defenseUpgradeCost } from '../src/core/DefenseConfig.ts';
import assert from 'node:assert/strict';
import { PirateSystem, type PirateHost } from '../src/core/PirateSystem.ts';
function host(): PirateHost & { losses: number; hits: number } {
  return {
    grid: { progress: 0.25, stationX: 0, stationY: 0 },
    harvesters: [{ id: 0, x: 200, y: 200, hull: 35, recoveryRemaining: 0 }],
    losses: 0,
    hits: 0,
    isHarvesterTargetable() {
      return true;
    },
    damageHarvester() {
      this.hits++;
    },
    raidStationLoss() {
      this.losses++;
      return 20;
    },
    movePirate(p, t, s, dt) {
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      const f = Math.min(1, (s * dt) / d);
      if (d) {
        p.x += (t.x - p.x) * f;
        p.y += (t.y - p.y) * f;
      }
    },
  };
}
function advance(p: PirateSystem, h: PirateHost, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 20); i++) p.update(h, 0.05);
}
test('gated first raid, two enemies, notice and reaction, no overlap, rest from end', () => {
  const p = new PirateSystem(1),
    h = host();
  h.grid.progress = 0.249;
  advance(p, h, 100);
  assert.equal(p.raidId, 0);
  h.grid.progress = 0.25;
  p.update(h, 0.05);
  const due = p.nextRaidAt!;
  assert.ok(due - p.time >= 30 && due - p.time <= 45);
  advance(p, h, due - p.time + 0.1);
  assert.equal(p.pirates.length, 2);
  assert.ok(p.events.some((e) => e.type === 'raid-start'));
  const pos = p.pirates.map((x) => [x.x, x.y]);
  advance(p, h, 4);
  assert.deepEqual(
    p.pirates.map((x) => [x.x, x.y]),
    pos,
  );
  assert.equal(h.hits, 0);
  advance(p, h, 70);
  assert.equal(p.raidId, 1);
  assert.equal(p.active, false);
  const end = p.events.find((e) => e.type === 'raid-end')!;
  assert.ok(p.nextRaidAt! - end.time >= 150 && p.nextRaidAt! - end.time <= 210);
});
test('active save restores identical future RNG, timing and effects; malformed restore atomic', () => {
  const p = new PirateSystem(21),
    h = host();
  advance(p, h, 50);
  const q = new PirateSystem(999);
  assert.equal(q.restore(JSON.parse(JSON.stringify(p.snapshot()))), true);
  p.drainEvents();
  const h2 = host();
  advance(p, h, 240);
  advance(q, h2, 240);
  assert.deepEqual(q.snapshot(), p.snapshot());
  assert.deepEqual(q.events, p.events);
  const before = q.snapshot();
  assert.equal(q.restore({ ...before, rng: 0 }), false);
  assert.deepEqual(q.snapshot(), before);
});
test('100% disables new raids and existing raid finishes, no reward paths', () => {
  const p = new PirateSystem(),
    h = host();
  advance(p, h, 50);
  assert.ok(p.active);
  h.grid.progress = 1;
  advance(p, h, 400);
  assert.equal(p.active, false);
  assert.equal(p.raidId, 1);
  assert.equal(p.nextRaidAt, null);
});
test('targetable harvester has priority over nearby station, breach occurs once', () => {
  const p = new PirateSystem(),
    h = host();
  advance(p, h, 50);
  for (const e of p.pirates) {
    e.x = 0;
    e.y = 0;
    e.hp = 1000;
    e.maxHp = 1000;
  }
  p.stationHp = 1;
  advance(p, h, 1);
  assert.equal(h.losses, 0);
  assert.ok(p.pirates.every((e) => e.targetId === 0));
  h.isHarvesterTargetable = () => false;
  for (const e of p.pirates) {
    e.x = 0;
    e.y = 0;
  }
  advance(p, h, 1);
  assert.equal(h.losses, 1);
  assert.equal(p.active, false);
  advance(p, h, 10);
  assert.equal(h.losses, 1);
});
test('upgrade affordability, gates and cap validated; failed requests do not mutate', () => {
  const p = new PirateSystem();
  assert.equal(p.buyUpgrade('hull', 0.19, 100), null);
  assert.equal(p.buyUpgrade('hull', 0.2, 0), null);
  assert.equal(p.buyUpgrade('hull', 0.2, 100), defenseUpgradeCost('hull', 0));
  assert.equal(p.buyUpgrade('hull', 0.49, 100), null);
  assert.notEqual(p.buyUpgrade('hull', 0.5, 100), null);
  assert.notEqual(p.buyUpgrade('hull', 0.75, 100), null);
  assert.equal(p.buyUpgrade('hull', 1, 1000), null);
  assert.equal(p.buyUpgrade('invalid' as never, 1, 1000), null);
  assert.equal(p.buyUpgrade('shield', 1, NaN), null);
});
test('event backpressure does not stop simulation and invalid dt is harmless', () => {
  const p = new PirateSystem(),
    h = host();
  advance(p, h, 3000);
  assert.ok(p.raidId > 5);
  assert.ok(p.events.length <= 256);
  const old = p.snapshot();
  p.update(h, NaN);
  p.update(h, -1);
  assert.deepEqual(p.snapshot(), old);
});

