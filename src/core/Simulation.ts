import { PirateSystem } from './PirateSystem.ts';
import { harvesterHull, harvesterShield, type DefenseUpgrade } from './DefenseConfig.ts';
import { OnboardingState } from './OnboardingState.ts';
import { MiningFrontier } from '../world/MiningFrontier.ts';
import { MiningRoute } from '../world/MiningRoute.ts';
import { EconomyManager } from './EconomyManager.ts';
import { RefineryChamber } from '../station/RefineryChamber.ts';
import { MacroLOD } from '../world/MacroLOD.ts';
import { generateMap, generateLegacyMap } from '../world/MapGenerator.ts';
import { Tile, worldX, worldY, type PlanetGrid, type MapLayout } from '../world/PlanetGrid.ts';
import { Harvester } from '../entities/Harvester.ts';
import { TargetBeacon } from '../entities/TargetBeacon.ts';
import { OrbPool } from '../entities/OrbPool.ts';
import { ParticlePool, WavePool } from '../entities/ParticlePool.ts';
import { RawHopper } from './RawHopper.ts';
import { NavigationGrid } from '../world/NavigationGrid.ts';
import { technologyCosts } from './Technology.ts';
export const SPECIAL_PICKUP_DELAY = 0.5;
export class Simulation {
  readonly onboarding = new OnboardingState();
  readonly pirates: PirateSystem;
  readonly frontier = new MiningFrontier();
  readonly route = new MiningRoute();
  readonly navigation = new NavigationGrid();
  readonly economy = new EconomyManager();
  readonly milestones = new Uint8Array(3);
  fogRadius = 180;
  seed: number;
  grid: PlanetGrid;
  completedAt = 0;
  readonly harvesters = [new Harvester(0)];
  readonly beacon = new TargetBeacon();
  readonly orbs = new OrbPool();
  readonly debris = new ParticlePool();
  readonly waves = new WavePool();
  readonly hopper = new RawHopper();
  readonly refinery = new RefineryChamber();
  readonly macro = new MacroLOD();
  zoom = 1.2;
  superResonance = false;
  time = 0;
  delivered = 0;
  overload = 0;
  readonly returnSpeedFactor = 1.5;
  returnMultiplier = 1;
  relay = false;
  magnet = false;
  cursorBank = 0;
  dust = 0;
  cores = 0;
  refined = 0;
  onEvent: (name: string, value: number) => void = () => {};
  constructor(seed = 68142, layout: MapLayout = 'continent') {
    this.seed = seed;
    this.pirates = new PirateSystem(seed);
    this.grid = layout === 'asteroid' ? generateLegacyMap(seed, true) : generateMap(seed, true);
    this.harvesters[0].x = this.grid.stationX;
    this.harvesters[0].y = this.grid.stationY;
  }
  // A short, renewable hold lease. Never serialized; only one ship can be assisted.
  private assistId = -1;
  private assistUntil = 0;
  get assistedHarvesterId(): number {
    return this.time < this.assistUntil && this.canAssistHarvester(this.assistId)
      ? this.assistId
      : -1;
  }
  private legalCargo(h: Harvester): boolean {
    if (h.count < 1 || h.count > h.cargo.length) return false;
    let load = 0;
    for (let i = 0; i < h.count; i++) {
      const type = h.cargo[i];
      if (type < Tile.DUST || type > Tile.RESONANT) return false;
      load += type === Tile.HEAVY ? 3 : 1;
    }
    return load === h.load && load <= h.capacity;
  }
  canAssistHarvester(id: number): boolean {
    const h = this.harvesters.find((ship) => ship.id === id);
    if (
      !h ||
      h.recoveryRemaining > 0 ||
      this.fleetRetreat ||
      this.hopper.count ||
      this.refinery.shellCount
    )
      return false;
    if (h.state === 'RETURNING') return this.legalCargo(h);
    if (h.state === 'PICKUP') {
      const i = h.orb;
      return (
        i >= 0 &&
        !!this.orbs.active[i] &&
        this.orbs.owner[i] === h.id &&
        this.orbs.type[i] < Tile.HEAVY &&
        h.load < h.capacity
      );
    }
    if (h.state !== 'MINING' && h.state !== 'MOVING_TO_TILE') return false;
    const type = this.grid.type[h.target];
    return (
      !!type &&
      h.targetBeaconRevision === this.beacon.revision &&
      this.targetAllowed(h.target) &&
      h.capacity - h.load >= (type === Tile.HEAVY ? 3 : 1) &&
      (h.state !== 'MINING' || this.navigation.standingAt(this.grid, h.target, h.x, h.y))
    );
  }
  assistHarvester(id: number | null): boolean {
    if (id === null) {
      this.assistId = -1;
      this.assistUntil = 0;
      return false;
    }
    if (!this.canAssistHarvester(id)) return false;
    this.assistId = id;
    this.assistUntil = this.time + 0.2;
    return true;
  }
  // Starter calibration bridges the single-collector supply gap after automation.
  // Derived from progression, never persisted or tied to a held input. A second
  // collector (paid or milestone) ends it permanently under normal progression.
  get starterCollectorCalibrated(): boolean {
    return this.economy.levels[5] > 0 && this.harvesters.length === 1;
  }
  get collectorTravelMultiplier(): number {
    return this.starterCollectorCalibrated ? 1.35 : 1;
  }
  get collectorMiningMultiplier(): number {
    return this.starterCollectorCalibrated ? 1.6 : 1;
  }
  fieldAssistMultiplier(id: number): number {
    return this.assistedHarvesterId === id ? 1.5 : 1;
  }
  canDispatchEarly(id: number): boolean {
    const h = this.harvesters.find((ship) => ship.id === id);
    return (
      !!h &&
      h.recoveryRemaining <= 0 &&
      !this.fleetRetreat &&
      this.legalCargo(h) &&
      this.hopper.count < this.hopper.capacity &&
      (h.state === 'IDLE' || h.state === 'MINING' || h.state === 'MOVING_TO_TILE')
    );
  }
  dispatchEarly(id: number): boolean {
    if (!this.canDispatchEarly(id)) return false;
    const h = this.harvesters.find((ship) => ship.id === id)!;
    h.target = -1;
    h.miningBank = 0;
    h.state = 'RETURNING';
    return true;
  }
  isHarvesterTargetable(id: number): boolean {
    const h = this.harvesters.find((ship) => ship.id === id);
    return (
      !!h &&
      h.hull > 0 &&
      h.recoveryRemaining <= 0 &&
      Math.hypot(h.x - this.grid.stationX, h.y - this.grid.stationY) > 8
    );
  }
  movePirate(
    p: { x: number; y: number },
    target: { x: number; y: number },
    speed: number,
    dt: number,
  ): void {
    const start = this.navigation.accessPoint(this.grid, p.x, p.y);
    const mover = { x: start.x, y: start.y, angle: 0 };
    const destination = this.navigation.accessPoint(this.grid, target.x, target.y);
    this.navigation.travel(this.grid, mover, destination, speed, dt);
    p.x = mover.x;
    p.y = mover.y;
  }
  applyDefenseUpgrades(): void {
    for (const h of this.harvesters) {
      const hull = harvesterHull(this.pirates.levels.hull),
        armor = harvesterShield(this.pirates.levels.shield);
      if (h.recoveryRemaining <= 0) {
        h.hull = Math.min(hull, h.hull + Math.max(0, hull - h.maxHull));
        h.armor = Math.min(armor, h.armor + Math.max(0, armor - h.maxArmor));
      }
      h.maxHull = hull;
      h.maxArmor = armor;
    }
  }
  buyDefenseUpgrade(kind: DefenseUpgrade): boolean {
    const cost = this.pirates.buyUpgrade(kind, this.grid.progress, this.dust);
    if (cost === null) return false;
    this.dust -= cost;
    this.applyDefenseUpgrades();
    this.onEvent('defense-upgrade', cost);
    return true;
  }
  readonly lostCargoByType = new Uint32Array(6);
  lostDust = 0;
  stationLossRaids: number[] = [];
  fleetRetreat = false;
  get lostResources(): number {
    return this.lostCargoByType.reduce((sum, n) => sum + n, 0);
  }
  releasePickup(h: Harvester): void {
    for (let i = 0; i < this.orbs.capacity; i++)
      if (this.orbs.active[i] && this.orbs.owner[i] === h.id) this.orbs.owner[i] = -1;
    h.orb = -1;
  }
  damageHarvester(id: number, amount: number): boolean {
    const h = this.harvesters.find((ship) => ship.id === id);
    if (!h || h.recoveryRemaining > 0 || !Number.isFinite(amount) || amount <= 0) return false;
    h.lastDamageAt = this.time;
    const absorbed = Math.min(h.armor, amount);
    h.armor -= absorbed;
    h.hull = Math.max(0, h.hull - (amount - absorbed));
    if (h.hull > 0) return false;
    for (let i = 0; i < h.count; i++) this.lostCargoByType[h.cargo[i]]++;
    h.cargo.fill(0);
    h.count = 0;
    h.load = 0;
    h.heavy = false;
    this.releasePickup(h);
    h.target = -1;
    h.miningBank = 0;
    h.state = 'IDLE';
    h.x = this.grid.stationX;
    h.y = this.grid.stationY;
    h.returnHome = true;
    h.recoveryRemaining = 15;
    this.onEvent('harvester-disabled', id);
    return true;
  }
  raidStationLoss(raidId: number, cap = 30, fraction = 0.1): number {
    if (!Number.isFinite(cap) || !Number.isFinite(fraction)) return 0;
    if (!Number.isInteger(raidId) || raidId < 1 || this.stationLossRaids.includes(raidId)) return 0;
    this.stationLossRaids.push(raidId);
    const loss = Math.min(
      this.dust,
      Math.max(0, cap),
      Math.floor(this.dust * Math.max(0, Math.min(1, fraction))),
    );
    this.dust -= loss;
    this.lostDust += loss;
    this.onEvent('station-loss', loss);
    return loss;
  }
  retreatAll(): void {
    this.fleetRetreat = true;
    this.assistHarvester(null);
    for (const h of this.harvesters) {
      this.releasePickup(h);
      h.target = -1;
      h.miningBank = 0;
      h.returnHome = true;
      if (h.recoveryRemaining <= 0) h.state = 'RETURNING';
    }
  }
  resumeFleet(): void {
    this.fleetRetreat = false;
    for (const h of this.harvesters) if (h.recoveryRemaining <= 0) h.returnHome = false;
  }
  get pendingResources(): number {
    let n = this.orbs.count + this.hopper.count + this.refinery.count;
    for (const h of this.harvesters) n += h.count;
    return n;
  }
  findTarget(h: Harvester): number {
    let best = -1,
      score = Infinity,
      travel = Infinity;
    const bx = this.beacon.active ? this.beacon.x : this.grid.stationX,
      by = this.beacon.active ? this.beacon.y : this.grid.stationY;
    if (this.beacon.active) this.route.ensure(this.grid, this.beacon);
    const routeTarget = this.beacon.active ? this.route.target : -1;
    if (routeTarget < 0)
      this.frontier.ensure(this.grid, this.beacon.active ? this.route.destination : -1);
    for (let i = 0; i < 4096; i++) {
      if (
        (routeTarget >= 0 ? i !== routeTarget : !this.frontier.boundary[i]) ||
        (this.grid.type[i] === Tile.HEAVY && h.capacity - h.load < 3)
      )
        continue;
      let reserved = false;
      for (const other of this.harvesters)
        if (
          other !== h &&
          other.target === i &&
          (other.state === 'MINING' || other.state === 'MOVING_TO_TILE')
        ) {
          reserved = true;
          break;
        }
      if (reserved) continue;
      const dx = worldX(i) - bx,
        dy = worldY(i) - by,
        d = dx * dx + dy * dy,
        tx = worldX(i) - h.x,
        ty = worldY(i) - h.y,
        t = tx * tx + ty * ty;
      if (d < score || (d === score && t < travel)) {
        score = d;
        travel = t;
        best = i;
      }
    }
    return best;
  }
  targetAllowed(i: number): boolean {
    if (this.beacon.active) {
      this.route.ensure(this.grid, this.beacon);
      if (this.route.target >= 0) return i === this.route.target;
      return this.frontier.has(this.grid, i, this.route.destination);
    }
    return this.frontier.has(this.grid, i);
  }
  findOrb(h: Harvester): number {
    let best = -1,
      dist = Infinity;
    const bx = this.beacon.active ? this.beacon.x : h.x,
      by = this.beacon.active ? this.beacon.y : h.y;
    for (let i = 0; i < this.orbs.capacity; i++)
      if (this.orbs.active[i] && this.orbs.owner[i] === -1) {
        const type = this.orbs.type[i];
        if (h.capacity - h.load < (type === Tile.HEAVY ? 3 : 1)) continue;
        const dx = this.orbs.x[i] - bx,
          dy = this.orbs.y[i] - by,
          d = dx * dx + dy * dy;
        if (d < dist) {
          dist = d;
          best = i;
        }
      }
    return best;
  }
  hitTile(i: number, amount: number, owner = -1): void {
    const type = this.grid.type[i];
    if (!type || !this.grid.damage(i, amount)) return;
    const x = worldX(i),
      y = worldY(i);
    this.debris.emit(x, y, type);
    const orb = this.orbs.spawn(x, y, type, owner);
    this.onEvent('mine', type);
    if (owner >= 0) {
      const h = this.harvesters[owner];
      h.target = -1;
      h.orb = orb;
      h.state = 'PICKUP';
    }
    if (type === Tile.RESONANT) {
      this.waves.emit(x, y);
      this.onEvent('resonance', type);
      const col = i % 64,
        row = Math.floor(i / 64);
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++) {
          if ((!ox && !oy) || col + ox < 0 || col + ox >= 64 || row + oy < 0 || row + oy >= 64)
            continue;
          const j = i + oy * 64 + ox;
          if (this.grid.type[j] === Tile.DUST || this.grid.type[j] === Tile.STONE)
            this.hitTile(j, 25);
        }
    }
  }
  updateOrbs(dt: number): void {
    const p = this.orbs;
    for (let i = 0; i < p.capacity; i++)
      if (p.active[i]) {
        const previousAge = p.age[i];
        p.age[i] += dt;
        const flightDt =
          p.type[i] >= Tile.HEAVY
            ? Math.max(0, dt - Math.max(0, SPECIAL_PICKUP_DELAY - previousAge))
            : dt;
        const owner = p.owner[i];
        if (owner >= 0) {
          if (flightDt <= 0) continue;
          const h = this.harvesters[owner],
            dx = h.x - p.x[i],
            dy = h.y - p.y[i],
            d = Math.hypot(dx, dy);
          if (d < 3) {
            h.receive(p.type[i]);
            p.remove(i);
          } else {
            const speed = Math.min(d, 90 * flightDt);
            p.x[i] += (dx / d) * speed;
            p.y[i] += (dy / d) * speed;
          }
        } else if (owner === -2) {
          if (flightDt <= 0) continue;
          const dx = this.grid.stationX - p.x[i],
            dy = this.grid.stationY - p.y[i],
            d = Math.hypot(dx, dy);
          if (d < 3) {
            if (this.hopper.push(p.type[i])) {
              p.remove(i);
              this.delivered++;
            }
          } else {
            const speed = Math.min(d, 110 * flightDt);
            p.x[i] += (dx / d) * speed;
            p.y[i] += (dy / d) * speed;
          }
        } else if (p.type[i] === Tile.ZERO) {
          p.x[i] += Math.sin(i * 2.4) * dt * 0.6;
          if (p.y[i] > -310) p.y[i] -= dt * 2;
        }
      }
  }
  unlockTech(id: number): boolean {
    if (id !== 0 && id !== 1) return false;
    const cost = this.techCost(id);
    if (this.cores < cost || (id === 0 ? this.magnet : this.relay)) return false;
    this.cores -= cost;
    if (id === 0) this.magnet = true;
    else this.relay = true;
    this.onEvent('upgrade', id);
    return true;
  }
  techCost(id: number): number {
    return id === 0 || id === 1 ? technologyCosts(this.grid)[id] : Infinity;
  }
  cursor(x: number, y: number, dt: number): void {
    const p = this.orbs,
      radius = this.magnet ? 28 : 7;
    for (let i = 0; i < p.capacity; i++)
      if (
        p.active[i] &&
        p.type[i] === Tile.ZERO &&
        p.owner[i] === -1 &&
        Math.hypot(p.x[i] - x, p.y[i] - y) < radius
      )
        p.owner[i] = -2;
    if (this.magnet) {
      const col = Math.floor(x / 8) + 32,
        row = Math.floor(y / 8) + 32;
      if (col >= 0 && col < 64 && row >= 0 && row < 64) {
        const i = row * 64 + col;
        if (this.grid.type[i] === Tile.DUST) {
          this.cursorBank += dt * 6;
          if (this.cursorBank >= 1) {
            const damage = Math.floor(this.cursorBank);
            this.cursorBank -= damage;
            this.hitTile(i, damage);
          }
        }
      }
    }
  }
  checkMilestones(): void {
    const p = this.grid.progress;
    for (let i = 0; i < 3; i++)
      if (!this.milestones[i] && p >= (i + 1) * 0.25) {
        this.milestones[i] = 1;
        if (i === 0) {
          const before = this.harvesters.length;
          this.economy.apply(this);
          this.fogRadius = 400;
          this.onEvent('milestone-harvester', this.harvesters.length - before);
        }
        if (i === 1) this.returnMultiplier = 1.5;
        if (i === 2) this.superResonance = true;
        this.waves.emit(this.grid.stationX, this.grid.stationY);
        this.onEvent('milestone', (i + 1) * 25);
      }
  }
  update(dt: number): void {
    const deliveredBefore = this.delivered,
      refinedBefore = this.refined;
    this.time += dt;
    this.overload = Math.max(0, this.overload - dt);
    for (const h of this.harvesters) h.update(this, dt);
    this.refinery.update(this, dt);
    this.macro.update(this, dt);
    this.checkMilestones();
    this.pirates.update(this, dt);
    if (
      !this.grid.remaining &&
      !this.pendingResources &&
      !this.pirates.active &&
      !this.completedAt
    ) {
      this.completedAt = this.time;
      this.onEvent('complete', 100);
    }
    this.updateOrbs(dt);
    this.debris.update(dt);
    this.waves.update(dt);
    this.economy.observe(this, dt, this.delivered - deliveredBefore, this.refined - refinedBefore);
  }
}
