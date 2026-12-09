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
    this.grid = layout === 'asteroid' ? generateLegacyMap(seed, true) : generateMap(seed, true);
    this.harvesters[0].x = this.grid.stationX;
    this.harvesters[0].y = this.grid.stationY;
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
          p.x[i] += Math.sin(p.age[i] + i * 2.4) * dt * 0.6;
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
          this.economy.apply(this);
          this.fogRadius = 400;
        }
        if (i === 1) this.returnMultiplier = 2;
        if (i === 2) this.superResonance = true;
        this.waves.emit(this.grid.stationX, this.grid.stationY);
        this.onEvent('milestone', (i + 1) * 25);
      }
  }
  update(dt: number): void {
    this.time += dt;
    this.overload = Math.max(0, this.overload - dt);
    for (const h of this.harvesters) h.update(this, dt);
    this.refinery.update(this, dt);
    this.macro.update(this, dt);
    this.checkMilestones();
    if (!this.grid.remaining && !this.completedAt) {
      this.completedAt = this.time;
      this.onEvent('complete', 100);
    }
    this.updateOrbs(dt);
    this.debris.update(dt);
    this.waves.update(dt);
  }
}
