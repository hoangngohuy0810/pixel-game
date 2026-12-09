import { ONBOARDING_CATALOG, definitionKey } from './OnboardingCatalog.ts';
import { BENCH_X, BENCH_Y } from '../station/RefineryChamber.ts';
import { Simulation } from './Simulation.ts';
import { generateMap, generateLegacyMap } from '../world/MapGenerator.ts';
import { UPGRADE } from './EconomyManager.ts';
import type { HarvesterState } from '../entities/Harvester.ts';
export const SAVE_KEY = 'crust-core-continent-v3';
export function snapshot(s: Simulation) {
  const orbs: number[][] = [];
  for (let i = 0; i < s.orbs.capacity; i++)
    if (s.orbs.active[i])
      orbs.push([i, s.orbs.x[i], s.orbs.y[i], s.orbs.type[i], s.orbs.owner[i], s.orbs.age[i]]);
  const r = s.refinery,
    hopper: number[] = [];
  for (let i = 0; i < s.hopper.count; i++) hopper.push(s.hopper.items[(s.hopper.head + i) % 150]);
  return {
    version: 5,
    onboarding: s.onboarding.snapshot(),
    defense: s.pirates.snapshot(),
    lostCargoByType: Array.from(s.lostCargoByType),
    lostDust: s.lostDust,
    stationLossRaids: [...s.stationLossRaids],
    fleetRetreat: s.fleetRetreat,
    mapLayout: s.grid.layout,
    revealed: Array.from(s.grid.revealed),
    seed: s.seed,
    time: s.time,
    dust: s.dust,
    cores: s.cores,
    refined: s.refined,
    delivered: s.delivered,
    overload: s.overload,
    completedAt: s.completedAt,
    magnet: s.magnet,
    relay: s.relay,
    grid: [Array.from(s.grid.type), Array.from(s.grid.hp)],
    levels: Array.from(s.economy.levels),
    flags: Array.from(s.milestones),
    hopper,
    macro: { timer: s.macro.timer, cleaned: s.macro.cleaned, fading: Array.from(s.macro.fading) },
    orbCursor: s.orbs.cursor,
    cursorBank: s.cursorBank,
    zoom: s.zoom,
    beacon: [Number(s.beacon.active), s.beacon.x, s.beacon.y],
    orbs,
    ships: s.harvesters.map((h) => ({
      x: h.x,
      y: h.y,
      angle: h.angle,
      state: h.state,
      target: h.target,
      orb: h.orb,
      bank: h.miningBank,
      returned: h.returned,
      cargo: Array.from(h.cargo.slice(0, h.count)),
      hull: h.hull,
      armor: h.armor,
      lastDamageAt: h.lastDamageAt,
      recoveryRemaining: h.recoveryRemaining,
      returnHome: h.returnHome,
    })),
    refinery: {
      active: Array.from(r.active),
      type: Array.from(r.type),
      hp: Array.from(r.hp),
      x: Array.from(r.x),
      y: Array.from(r.y),
      vy: Array.from(r.vy),
      drop: Array.from(r.drop),
      hitAt: Array.from(r.hitAt),
      coreTime: Array.from(r.coreTime),
      combo: r.combo,
      lastManual: r.lastManual,
      autoBank: r.autoBank,
      spawnBank: r.spawnBank,
    },
  };
}
function number(v: number, min: number, max: number, int = false): number {
  if (
    typeof v !== 'number' ||
    !Number.isFinite(v) ||
    v < min ||
    v > max ||
    (int && !Number.isInteger(v))
  )
    throw new Error('Invalid save number');
  return v;
}
function array(a: number[], length: number, min: number, max: number, int = false): number[] {
  if (!Array.isArray(a) || a.length !== length) throw new Error('Invalid save array');
  for (const v of a) number(v, min, max, int);
  return a;
}
export function restore(json: string): Simulation | null {
  try {
    if (json.length > 1000000) return null;
    const d = JSON.parse(json) as ReturnType<typeof snapshot>;
    if (
      (d.version !== 1 &&
        d.version !== 2 &&
        d.version !== 3 &&
        d.version !== 4 &&
        d.version !== 5) ||
      typeof d.magnet !== 'boolean' ||
      typeof d.relay !== 'boolean'
    )
      return null;
    if (d.version >= 3 && d.mapLayout !== 'continent' && d.mapLayout !== 'asteroid') return null;
    const s = new Simulation(number(d.seed, 0, 4294967295, true));
    s.seed = number(d.seed, 0, 4294967295, true);
    s.grid =
      d.mapLayout === 'continent' ? generateMap(s.seed, true) : generateLegacyMap(s.seed, true);
    s.time = number(d.time, 0, 1e9);
    s.dust = number(d.dust, 0, 1e12);
    s.cores = number(d.cores, 0, 1e9, true);
    s.refined = number(d.refined, 0, s.grid.total, true);
    s.delivered = number(d.delivered, 0, s.grid.total, true);
    s.overload = number(d.overload, 0, 15);
    s.completedAt = number(d.completedAt, 0, s.time);
    s.magnet = d.magnet;
    s.relay = d.relay;
    array(d.grid[0], 4096, 0, 5, true);
    array(d.grid[1], 4096, 0, 80, true);
    if (d.version >= 3) s.grid.revealed.set(array(d.revealed, 4096, 0, 1, true));
    s.grid.remaining = 0;
    for (let i = 0; i < 4096; i++) {
      const t = d.grid[0][i],
        hp = d.grid[1][i];
      if (
        (t && t !== s.grid.original[i]) ||
        (t && (hp === 0 || hp > s.grid.maxHp[i])) ||
        (!t && hp !== 0)
      )
        return null;
      s.grid.type[i] = t;
      s.grid.hp[i] = hp;
      if (d.version < 3 && t && hp < s.grid.maxHp[i]) s.grid.revealed[i] = 1;
      s.grid.dirty[i] = 1;
      if (t) s.grid.remaining++;
    }
    s.economy.levels.set(array(d.levels, 8, 0, 15, true));
    for (const u of UPGRADE) if (s.economy.levels[u.id] > u.max) return null;
    if (s.economy.levels[6] > (d.version < 5 ? 8 : 0)) return null;
    if (d.version < 5) {
      for (let level = 0; level < s.economy.levels[6]; level++)
        s.dust += Math.ceil(18 * Math.pow(1.35, level));
      s.economy.levels[6] = 0;
    }
    s.milestones.set(array(d.flags, 3, 0, 1, true));
    for (let i = 0; i < 3; i++)
      if (s.milestones[i] && s.grid.progress < (i + 1) * 0.25) return null;
    if (d.defense !== undefined && !s.pirates.restore(d.defense)) return null;
    if (d.lostCargoByType !== undefined) {
      s.lostCargoByType.set(array(d.lostCargoByType, 6, 0, s.grid.total, true));
      if (s.lostCargoByType[0]) return null;
      const minedByType = new Uint32Array(6);
      for (let i = 0; i < 4096; i++)
        if (s.grid.original[i] && !s.grid.type[i]) minedByType[s.grid.original[i]]++;
      for (let type = 1; type <= 5; type++)
        if (s.lostCargoByType[type] > minedByType[type]) return null;
    }
    if (d.lostDust !== undefined) s.lostDust = number(d.lostDust, 0, 1e12);
    if (d.stationLossRaids !== undefined) {
      if (!Array.isArray(d.stationLossRaids) || d.stationLossRaids.length > 100000) return null;
      s.stationLossRaids = d.stationLossRaids.map((id) => number(id, 1, 1e9, true));
      if (new Set(s.stationLossRaids).size !== s.stationLossRaids.length) return null;
    }
    if (d.fleetRetreat !== undefined) {
      if (typeof d.fleetRetreat !== 'boolean') return null;
      s.fleetRetreat = d.fleetRetreat;
    }
    s.economy.apply(s);
    s.returnMultiplier = s.milestones[1] ? 1.5 : 1;
    s.superResonance = !!s.milestones[2];
    s.fogRadius = s.milestones[0] ? 400 : 180;
    if (!Array.isArray(d.hopper) || d.hopper.length > s.hopper.capacity) return null;
    for (const t of d.hopper) s.hopper.push(number(t, 1, 5, true));
    array(d.beacon, 3, -1024, 1024);
    s.beacon.active = !!d.beacon[0];
    s.beacon.x = d.beacon[1];
    s.beacon.y = d.beacon[2];
    if (!Array.isArray(d.ships) || d.ships.length !== s.harvesters.length) return null;
    const states: HarvesterState[] = [
      'IDLE',
      'MOVING_TO_TILE',
      'MINING',
      'PICKUP',
      'RETURNING',
      'WAITING',
    ];
    for (let i = 0; i < d.ships.length; i++) {
      const a = d.ships[i],
        h = s.harvesters[i];
      h.x = number(a.x, -1024, 1024);
      h.y = number(a.y, -1024, 1024);
      if (d.version < 4 && s.grid.layout === 'continent' && Math.hypot(h.x + 212, h.y - 180) < 32)
        h.y += s.grid.stationY - 180;
      h.angle = number(a.angle, -10, 10);
      if (!states.includes(a.state) || !Array.isArray(a.cargo) || a.cargo.length > 20) return null;
      h.state = a.state;
      h.target = number(a.target, -1, 4095, true);
      h.orb = number(a.orb, -1, 4095, true);
      h.miningBank = number(a.bank, 0, 2);
      h.returned = number(a.returned, 0, s.grid.total, true);
      for (const t of a.cargo) {
        number(t, 1, 5, true);
        h.cargo[h.count++] = t;
        h.load += t === 3 ? 3 : 1;
        h.heavy ||= t === 3;
      }
      if (h.load > h.capacity) return null;
      if (a.hull !== undefined) h.hull = number(a.hull, 0, h.maxHull);
      if (a.armor !== undefined) h.armor = number(a.armor, 0, h.maxArmor);
      if (a.lastDamageAt !== undefined) h.lastDamageAt = number(a.lastDamageAt, -100, s.time);
      if (a.recoveryRemaining !== undefined)
        h.recoveryRemaining = number(a.recoveryRemaining, 0, 15);
      if (a.returnHome !== undefined) {
        if (typeof a.returnHome !== 'boolean') return null;
        h.returnHome = a.returnHome;
      }
      if (
        h.recoveryRemaining &&
        (h.count || h.orb !== -1 || h.target !== -1 || h.hull !== 0 || h.state !== 'IDLE')
      )
        return null;
    }
    if (!Array.isArray(d.orbs) || d.orbs.length > 4096) return null;
    for (const row of d.orbs) {
      array(row, 6, -1024, 1e9);
      const [i, x, y, t, owner, age] = row;
      number(i, 0, 4095, true);
      number(t, 1, 5, true);
      number(owner, -2, s.harvesters.length - 1, true);
      number(x, -1024, 1024);
      number(y, -1024, 1024);
      number(age, 0, 1e9);
      if (s.orbs.active[i]) return null;
      s.orbs.active[i] = 1;
      s.orbs.x[i] = x;
      s.orbs.y[i] = y;
      s.orbs.type[i] = t;
      s.orbs.owner[i] = owner;
      s.orbs.age[i] = age;
      s.orbs.count++;
      if (owner >= 0 && (s.harvesters[owner].state !== 'PICKUP' || s.harvesters[owner].orb !== i))
        return null;
    }
    for (const h of s.harvesters)
      if (
        h.state === 'PICKUP' &&
        (h.orb < 0 || !s.orbs.active[h.orb] || s.orbs.owner[h.orb] !== h.id)
      )
        return null;
    s.orbs.cursor = number(d.orbCursor, 0, 4095, true);
    s.cursorBank = number(d.cursorBank, 0, 1);
    s.zoom = number(d.zoom, 0.1, 6);
    // Before zoom-independent cleanup, zoom >= 1.5 could accumulate this timer
    // for the whole session. Bound it like game time, then schedule one scan,
    // never a catch-up burst; preserve the normal active phase unchanged.
    const macroTimer = number(d.macro.timer, 0, 1e9);
    s.macro.timer = macroTimer > 0.3 ? 0.2 : macroTimer;
    s.macro.cleaned = number(d.macro.cleaned, 0, s.grid.total, true);
    s.macro.fading.set(array(d.macro.fading, 256, 0, 0.4));
    const a = d.refinery,
      r = s.refinery;
    r.active.set(array(a.active, 6, 0, 2, true));
    r.type.set(array(a.type, 6, 0, 5, true));
    r.hp.set(array(a.hp, 6, 0, 3, true));
    r.x.set(array(a.x, 6, 0, 480));
    r.y.set(array(a.y, 6, 0, 520));
    r.vy.set(array(a.vy, 6, 0, 1e9));
    if (d.version === 1) {
      for (let i = 0; i < 6; i++)
        if (r.active[i]) {
          r.drop[i] = r.active[i] === 1 ? Math.max(0, 1 - r.y[i] / 325) * 64 : 0;
          r.x[i] = BENCH_X[i];
          r.y[i] = BENCH_Y[i];
          r.vy[i] = 0;
        }
    } else r.drop.set(array(a.drop, 6, 0, 1000));
    r.hitAt.set(array(a.hitAt, 6, -100, s.time));
    r.coreTime.set(array(a.coreTime, 6, 0, 1));
    r.combo = number(a.combo, 0, 100000, true);
    r.lastManual = number(a.lastManual, -100, s.time);
    r.autoBank = number(a.autoBank, 0, 1);
    r.spawnBank = number(a.spawnBank, 0, 1e9);
    for (let i = 0; i < 6; i++)
      if (r.active[i] && (!r.type[i] || (r.active[i] === 1 && !r.hp[i]))) return null;
    // Every removed tile must exist once in the physical resource pipeline or refined ledger.
    if (s.grid.total - s.grid.remaining !== s.pendingResources + s.refined + s.lostResources)
      return null;
    // Optional UI metadata must never invalidate an otherwise sound game save.
    if (d.onboarding === undefined || !s.onboarding.restore(d.onboarding)) {
      // Existing saves do not replay the opening or discoveries already mined.
      s.onboarding.pending = [];
      s.onboarding.acknowledged = ONBOARDING_CATALOG.filter(
        (definition) =>
          definition.id === 'intro' ||
          (definition.legacyProgress !== undefined &&
            s.grid.progress * 100 >= definition.legacyProgress) ||
          (definition.legacyMineral !== undefined &&
            s.grid.original.some(
              (original, i) => original === definition.legacyMineral && s.grid.type[i] !== original,
            )),
      ).map(definitionKey);
    }
    return s;
  } catch {
    return null;
  }
}
export function loadGame(): Simulation | null {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    return text ? restore(text) : null;
  } catch {
    return null;
  }
}
export function saveGame(s: Simulation): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot(s)));
    return true;
  } catch {
    return false;
  }
}
