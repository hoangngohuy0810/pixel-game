import {
  DEFENSE_CONFIG as C,
  DEFENSE_KEYS,
  freshDefenseLevels,
  defenseUpgradeCost,
  defenseTierProgress,
  type DefenseLevels,
  type DefenseUpgrade,
} from './DefenseConfig.ts';
export interface Pirate {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  targetId: number | null;
  attackRemaining: number;
}
export interface PirateHost {
  grid: { progress: number; stationX: number; stationY: number };
  harvesters: readonly {
    id: number;
    x: number;
    y: number;
    hull: number;
    recoveryRemaining: number;
  }[];
  isHarvesterTargetable(id: number): boolean;
  damageHarvester(id: number, amount: number): void;
  raidStationLoss(raidId: number, cap: number): number;
  movePirate(
    p: { x: number; y: number },
    target: { x: number; y: number },
    speed: number,
    dt: number,
  ): void;
}
export type PirateEventType =
  | 'raid-unlocked'
  | 'raid-start'
  | 'pirate-hit'
  | 'station-shot'
  | 'harvester-hit'
  | 'station-hit'
  | 'station-breached'
  | 'raid-end';
export interface PirateEvent {
  type: PirateEventType;
  time: number;
  raidId: number;
  pirateId?: number;
  harvesterId?: number;
  amount?: number;
}
export interface PirateSnapshot {
  version: 1;
  rng: number;
  time: number;
  unlocked: boolean;
  nextRaidAt: number | null;
  raidId: number;
  nextPirateId: number;
  raidStartedAt: number;
  stationHp: number;
  stationCooldown: number;
  breached: boolean;
  levels: DefenseLevels;
  pirates: Pirate[];
}
/** Only game-state arithmetic; movement uses the host's real navigation topology. */
export class PirateSystem {
  private rng: number;
  time = 0;
  unlocked = false;
  nextRaidAt: number | null = null;
  raidId = 0;
  private nextPirateId = 1;
  private raidStartedAt = 0;
  stationHp: number = C.stationHp;
  private stationCooldown = 0;
  private breached = false;
  readonly levels = freshDefenseLevels();
  readonly pirates: Pirate[] = [];
  readonly events: PirateEvent[] = [];
  constructor(seed = 68142) {
    this.rng = ((seed >>> 0) ^ 0x9e3779b9) >>> 0 || 1;
  }
  get active(): boolean {
    return this.pirates.length > 0;
  }
  get maxStationHp(): number {
    return C.stationHp + this.levels.stationHull * 45;
  }
  get stationRange(): number {
    return C.stationRange + this.levels.stationRange * 55;
  }
  get reactionRemaining(): number {
    return this.active ? Math.max(0, this.raidStartedAt + C.reactionSeconds - this.time) : 0;
  }
  private random(): number {
    let n = this.rng;
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    this.rng = n >>> 0;
    return this.rng / 4294967296;
  }
  private delay(range: readonly [number, number]): number {
    return range[0] + this.random() * (range[1] - range[0]);
  }
  private emit(type: PirateEventType, detail: Partial<PirateEvent> = {}): void {
    // Backpressure drops old cosmetic history, never game-state mutations.
    if (this.events.length >= C.eventLimit) this.events.shift();
    this.events.push({ type, time: this.time, raidId: this.raidId, ...detail });
  }
  drainEvents(): PirateEvent[] {
    return this.events.splice(0);
  }
  upgradeCost(kind: DefenseUpgrade, progress: number): number | null {
    if (!DEFENSE_KEYS.includes(kind) || !Number.isFinite(progress)) return null;
    const level = this.levels[kind];
    return progress >= defenseTierProgress(level) ? defenseUpgradeCost(kind, level) : null;
  }
  buyUpgrade(kind: DefenseUpgrade, progress: number, dust: number): number | null {
    const cost = this.upgradeCost(kind, progress);
    if (cost === null || !Number.isFinite(dust) || dust < cost) return null;
    this.levels[kind]++;
    if (kind === 'stationHull') this.stationHp = Math.min(this.maxStationHp, this.stationHp + 45);
    return cost;
  }
  update(host: PirateHost, dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    // A suspended browser is not an offline combat simulator. Bound catch-up work.
    let remaining = Math.min(dt, 1);
    while (remaining > 1e-8) {
      const step = Math.min(remaining, 0.05);
      this.step(host, step);
      remaining -= step;
    }
  }
  private step(host: PirateHost, dt: number): void {
    this.time += dt;
    const progress = host.grid.progress;
    if (!this.unlocked && progress >= C.raidUnlock && progress < 1) {
      this.unlocked = true;
      this.nextRaidAt = this.time + this.delay(C.firstDelay);
      this.emit('raid-unlocked');
    }
    if (progress >= 1) this.nextRaidAt = null;
    if (!this.active) {
      this.stationHp = Math.min(this.maxStationHp, this.stationHp + dt * 8);
      if (this.nextRaidAt !== null && this.time >= this.nextRaidAt && progress < 1)
        this.start(host);
      return;
    }
    if (this.time - this.raidStartedAt >= C.raidLimitSeconds) {
      this.end(progress);
      return;
    }
    if (this.reactionRemaining > 0) return;
    const station = { x: host.grid.stationX, y: host.grid.stationY };
    this.stationCooldown = Math.max(0, this.stationCooldown - dt);
    if (this.stationCooldown <= 0 && this.stationHp > 0) {
      const enemy = this.pirates
        .filter((p) => Math.hypot(p.x - station.x, p.y - station.y) <= this.stationRange)
        .sort(
          (a, b) =>
            Math.hypot(a.x - station.x, a.y - station.y) -
              Math.hypot(b.x - station.x, b.y - station.y) || a.id - b.id,
        )[0];
      if (enemy) {
        const amount = C.stationDamage + this.levels.stationDamage * 6;
        enemy.hp = Math.max(0, enemy.hp - amount);
        this.stationCooldown = C.stationCadence / (1 + this.levels.stationCadence * 0.3);
        this.emit('station-shot', { pirateId: enemy.id, amount });
        this.emit('pirate-hit', { pirateId: enemy.id, amount });
        if (enemy.hp === 0) this.pirates.splice(this.pirates.indexOf(enemy), 1);
      }
    }
    if (!this.active) {
      this.end(progress);
      return;
    }
    for (const p of this.pirates) {
      // Re-evaluate after every hit: a downed machine cannot absorb a second hit.
      const candidates = host.harvesters.filter(
        (h) => h.hull > 0 && h.recoveryRemaining <= 0 && host.isHarvesterTargetable(h.id),
      );
      const target = candidates.sort(
        (a, b) =>
          Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y) || a.id - b.id,
      )[0];
      p.targetId = target?.id ?? null;
      const destination = target ?? station;
      p.attackRemaining = Math.max(0, p.attackRemaining - dt);
      if (Math.hypot(p.x - destination.x, p.y - destination.y) > C.pirateRange) {
        host.movePirate(p, destination, C.pirateSpeed, dt);
        continue;
      }
      if (p.attackRemaining > 0) continue;
      p.attackRemaining = C.pirateCadence;
      if (target) {
        host.damageHarvester(target.id, p.damage);
        this.emit('harvester-hit', { pirateId: p.id, harvesterId: target.id, amount: p.damage });
      } else {
        this.stationHp = Math.max(0, this.stationHp - p.damage);
        this.emit('station-hit', { pirateId: p.id, amount: p.damage });
        if (this.stationHp === 0 && !this.breached) {
          this.breached = true;
          const lost = host.raidStationLoss(this.raidId, C.breachCap);
          this.emit('station-breached', { amount: lost });
          this.end(progress);
          return;
        }
      }
    }
  }
  private start(host: PirateHost): void {
    this.raidId++;
    this.raidStartedAt = this.time;
    this.nextRaidAt = null;
    this.breached = false;
    this.stationCooldown = 0;
    const tier = host.grid.progress >= 0.75 ? 2 : host.grid.progress >= 0.5 ? 1 : 0;
    const count = this.raidId === 1 ? 2 : 2 + tier;
    for (let i = 0; i < count; i++) {
      // Choose the safest of sampled perimeter points, never a ship-adjacent spawn.
      let best = { x: 0, y: 0 },
        bestDistance = -1;
      for (let n = 0; n < 16; n++) {
        const side = Math.floor(this.random() * 4),
          along = -280 + this.random() * 560;
        const point =
          side === 0
            ? { x: -280, y: along }
            : side === 1
              ? { x: 280, y: along }
              : side === 2
                ? { x: along, y: -280 }
                : { x: along, y: 280 };
        const d = Math.min(
          ...host.harvesters.map((h) => Math.hypot(h.x - point.x, h.y - point.y)),
          Math.hypot(host.grid.stationX - point.x, host.grid.stationY - point.y),
        );
        if (d > bestDistance) {
          best = point;
          bestDistance = d;
        }
      }
      const hp = 36 + tier * 12;
      this.pirates.push({
        id: this.nextPirateId++,
        ...best,
        hp,
        maxHp: hp,
        damage: 9 + tier * 3,
        targetId: null,
        attackRemaining: 0,
      });
    }
    this.emit('raid-start', { amount: count });
  }
  private end(progress: number): void {
    this.pirates.length = 0;
    this.emit('raid-end');
    this.nextRaidAt = progress < 1 ? this.time + this.delay(C.restDelay) : null;
  }
  snapshot(): PirateSnapshot {
    return {
      version: 1,
      rng: this.rng,
      time: this.time,
      unlocked: this.unlocked,
      nextRaidAt: this.nextRaidAt,
      raidId: this.raidId,
      nextPirateId: this.nextPirateId,
      raidStartedAt: this.raidStartedAt,
      stationHp: this.stationHp,
      stationCooldown: this.stationCooldown,
      breached: this.breached,
      levels: { ...this.levels },
      pirates: this.pirates.map((p) => ({ ...p })),
    };
  }
  restore(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as PirateSnapshot;
    const finite = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
      typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
    if (
      s.version !== 1 ||
      !finite(s.rng, 1, 4294967295) ||
      !Number.isInteger(s.rng) ||
      !finite(s.time) ||
      typeof s.unlocked !== 'boolean' ||
      typeof s.breached !== 'boolean' ||
      !finite(s.raidId) ||
      !Number.isInteger(s.raidId) ||
      !finite(s.nextPirateId, 1) ||
      !Number.isInteger(s.nextPirateId) ||
      !finite(s.raidStartedAt, 0, s.time) ||
      !finite(s.stationCooldown, 0, 10) ||
      !s.levels ||
      !Array.isArray(s.pirates) ||
      s.pirates.length > 4
    )
      return false;
    if (DEFENSE_KEYS.some((k) => !finite(s.levels[k], 0, 3) || !Number.isInteger(s.levels[k])))
      return false;
    if (
      !finite(s.stationHp, 0, C.stationHp + s.levels.stationHull * 45) ||
      (s.nextRaidAt !== null && !finite(s.nextRaidAt, s.time))
    )
      return false;
    const ids = new Set<number>();
    for (const p of s.pirates) {
      if (
        !p ||
        !finite(p.id, 1, s.nextPirateId - 1) ||
        !Number.isInteger(p.id) ||
        ids.has(p.id) ||
        !finite(p.x, -1024, 1024) ||
        !finite(p.y, -1024, 1024) ||
        !finite(p.maxHp, 1, 1000) ||
        !finite(p.hp, 0.000001, p.maxHp) ||
        !finite(p.damage, 0, 100) ||
        !finite(p.attackRemaining, 0, 10) ||
        (p.targetId !== null && (!finite(p.targetId) || !Number.isInteger(p.targetId)))
      )
        return false;
      ids.add(p.id);
    }
    if (s.pirates.length && (!s.unlocked || s.raidId < 1 || s.nextRaidAt !== null || s.breached))
      return false;
    this.rng = s.rng;
    this.time = s.time;
    this.unlocked = s.unlocked;
    this.nextRaidAt = s.nextRaidAt;
    this.raidId = s.raidId;
    this.nextPirateId = s.nextPirateId;
    this.raidStartedAt = s.raidStartedAt;
    this.stationHp = s.stationHp;
    this.stationCooldown = s.stationCooldown;
    this.breached = s.breached;
    Object.assign(this.levels, s.levels);
    this.pirates.splice(0, this.pirates.length, ...s.pirates.map((p) => ({ ...p })));
    this.events.length = 0;
    return true;
  }
}
