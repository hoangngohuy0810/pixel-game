import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { Tile } from '../src/world/PlanetGrid.ts';

function cargo(s: Simulation, type: number) {
  const i = s.grid.type.findIndex((t) => t === type);
  assert(i >= 0);
  s.hitTile(i, 255, 0);
  const h = s.harvesters[0],
    orb = h.orb;
  s.orbs.remove(orb);
  h.receive(type);
  return i;
}
function conserved(s: Simulation) {
  assert.equal(s.grid.total - s.grid.remaining, s.pendingResources + s.refined + s.lostResources);
}

test('disable loses actual cargo once by type, preserves processed balances and releases owned pickup', () => {
  const s = new Simulation(733),
    h = s.harvesters[0];
  h.capacity = 7;
  cargo(s, Tile.HEAVY);
  cargo(s, Tile.DUST);
  const pending = s.grid.type.findIndex((t) => t === Tile.STONE);
  s.hitTile(pending, 255, 0);
  const orb = h.orb;
  s.dust = 50;
  s.cores = 3;
  assert(s.damageHarvester(0, 1000));
  assert(!s.damageHarvester(0, 1000));
  assert.equal(s.lostCargoByType[Tile.HEAVY], 1);
  assert.equal(s.lostCargoByType[Tile.DUST], 1);
  assert.equal(s.lostResources, 2);
  assert.equal(s.orbs.owner[orb], -1);
  assert(s.orbs.active[orb]);
  assert.equal(h.count, 0);
  assert.equal(h.load, 0);
  assert.equal(s.dust, 50);
  assert.equal(s.cores, 3);
  conserved(s);
});

test('disabled machine recovers free at real station, not relay, cannot mine or receive during recovery', () => {
  const s = new Simulation(101),
    h = s.harvesters[0];
  s.relay = true;
  s.beacon.set(150, 100);
  cargo(s, Tile.DUST);
  s.damageHarvester(0, 1000);
  assert.equal(h.x, s.grid.stationX);
  assert.equal(h.y, s.grid.stationY);
  assert.equal(h.recoveryRemaining, 15);
  const remaining = s.grid.remaining;
  h.receive(Tile.DUST);
  assert.equal(h.count, 0);
  for (let i = 0; i < 899; i++) s.update(1 / 60);
  assert(h.recoveryRemaining > 0);
  assert.equal(s.grid.remaining, remaining);
  assert.equal(h.count, 0);
  s.update(0.1);
  assert.equal(h.recoveryRemaining, 0);
  assert.equal(h.hull, h.maxHull);
  assert.equal(s.harvesters.length, 1);
  conserved(s);
});

test('retreat releases pickups, keeps beacon and docks at station despite relay; explicit resume', () => {
  const s = new Simulation(101),
    h = s.harvesters[0];
  s.relay = true;
  s.beacon.set(100, 100);
  const flag = [s.beacon.x, s.beacon.y, s.beacon.revision];
  cargo(s, Tile.DUST);
  h.x = s.grid.stationX + 30;
  s.retreatAll();
  assert(s.fleetRetreat);
  assert(h.returnHome);
  assert.equal(h.state, 'RETURNING');
  for (let n = 0; n < 600; n++) s.update(1 / 60);
  assert(Math.hypot(h.x - s.grid.stationX, h.y - s.grid.stationY) < 8);
  assert.equal(s.hopper.count, 1);
  assert.deepEqual([s.beacon.x, s.beacon.y, s.beacon.revision], flag);
  s.resumeFleet();
  assert(!s.fleetRetreat);
  assert(!h.returnHome);
  conserved(s);
});

test('station breach is unique and capped; defense consumes dust only and preserves hull damage', () => {
  const s = new Simulation();
  s.dust = 1000;
  s.cores = 5;
  assert.equal(s.raidStationLoss(1, 30), 30);
  assert.equal(s.raidStationLoss(1, 30), 0);
  assert.equal(s.lostDust, 30);
  assert.equal(s.cores, 5);
  assert.equal(s.dust, 970);
  assert.equal(s.raidStationLoss(2, NaN), 0);
  assert.equal(s.dust, 970);
  assert(!s.buyDefenseUpgrade('hull'));
  s.grid.remaining = Math.floor(s.grid.total * 0.79);
  const h = s.harvesters[0];
  s.damageHarvester(0, 10);
  const deficit = h.maxHull - h.hull;
  assert(s.buyDefenseUpgrade('hull'));
  assert.equal(h.maxHull - h.hull, deficit);
  assert.equal(s.cores, 5);
});

test('raid schedule and loss/recovery save roundtrip retain RNG and reject invented losses', () => {
  const s = new Simulation(733);
  s.economy.levels[2] = 2;
  s.economy.apply(s);
  cargo(s, Tile.HEAVY);
  s.damageHarvester(0, 1000);
  s.retreatAll();
  const saved = snapshot(s),
    r = restore(JSON.stringify(saved));
  assert(r);
  assert.deepEqual(snapshot(r), saved);
  for (let n = 0; n < 120; n++) {
    s.update(1 / 60);
    r.update(1 / 60);
  }
  assert.deepEqual(snapshot(r), snapshot(s));
  const bad = structuredClone(saved);
  bad.lostCargoByType[Tile.HEAVY]++;
  assert.equal(restore(JSON.stringify(bad)), null);
  const legacy = structuredClone(snapshot(new Simulation(101))) as any;
  delete legacy.defense;
  delete legacy.lostCargoByType;
  delete legacy.lostDust;
  delete legacy.stationLossRaids;
  delete legacy.fleetRetreat;
  for (const h of legacy.ships) {
    delete h.hull;
    delete h.armor;
    delete h.lastDamageAt;
    delete h.recoveryRemaining;
    delete h.returnHome;
  }
  const old = restore(JSON.stringify(legacy));
  assert(old);
  assert.equal(old.lostResources, 0);
  assert.equal(old.harvesters[0].hull, old.harvesters[0].maxHull);
});

test('midraid restore preserves enemy state and does not reroll; completion waits pipeline without requiring technologies', () => {
  const s = new Simulation(733);
  const needed = Math.ceil(s.grid.total * 0.26);
  let mined = 0;
  for (let i = 0; i < 4096 && mined < needed; i++)
    if (s.grid.type[i]) {
      s.hitTile(i, 255);
      mined++;
    }
  s.checkMilestones();
  s.pirates.update(s, 0.1);
  for (let n = 0; n < 46; n++) s.pirates.update(s, 1);
  assert(s.pirates.active);
  const r = restore(JSON.stringify(snapshot(s)));
  assert(r);
  assert.deepEqual(r.pirates.snapshot(), s.pirates.snapshot());
  for (let n = 0; n < 60; n++) {
    s.pirates.update(s, 1 / 60);
    r.pirates.update(r, 1 / 60);
  }
  assert.deepEqual(r.pirates.snapshot(), s.pirates.snapshot());
  const end = new Simulation(101);
  for (let i = 0; i < 4096; i++) if (end.grid.type[i]) end.hitTile(i, 255);
  end.update(1 / 60);
  assert.equal(end.completedAt, 0);
  assert(end.pendingResources > 0);
  // All outstanding real resources explicitly lost for this end-state fixture; no tech requirement.
  for (let i = 0; i < end.orbs.capacity; i++)
    if (end.orbs.active[i]) {
      end.lostCargoByType[end.orbs.type[i]]++;
      end.orbs.remove(i);
    }
  for (const h of end.harvesters) {
    h.orb = -1;
    h.state = 'IDLE';
  }
  conserved(end);
  end.update(1 / 60);
  assert(end.completedAt > 0);
  assert(!end.magnet && !end.relay);
  assert(!end.pirates.active);
});
