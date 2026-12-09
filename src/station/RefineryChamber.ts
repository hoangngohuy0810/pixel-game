import { ParticlePool } from '../entities/ParticlePool.ts';
import type { Simulation } from '../core/Simulation.ts';
import { VALUE, Tile } from '../world/PlanetGrid.ts';

export const BENCH_X = [110, 240, 370, 100, 240, 380] as const;
export const BENCH_Y = [285, 290, 282, 385, 393, 382] as const;
function segmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax,
    dy = by - ay,
    t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
export class RefineryChamber {
  readonly debris = new ParticlePool(192);
  readonly size = 6;
  readonly active = new Uint8Array(6);
  readonly type = new Uint8Array(6);
  readonly hp = new Uint8Array(6);
  readonly x = new Float32Array(6);
  readonly y = new Float32Array(6);
  readonly drop = new Float32Array(6);
  readonly vy = new Float32Array(6);
  readonly hitAt = new Float64Array(6).fill(-100);
  readonly coreTime = new Float32Array(6);
  combo = 0;
  lastManual = -100;
  autoBank = 0;
  spawnBank = 0;
  autoRate = 0;
  radius = 22;
  efficiency = 1;
  shake = 0;
  laser = 0;
  laserX = 240;
  laserY = 290;
  impactX = 240;
  impactY = 290;
  manualImpactAt = -100;
  loadAt = -100;

  get count(): number {
    let n = 0;
    for (let i = 0; i < 6; i++) if (this.active[i]) n++;
    return n;
  }
  get shellCount(): number {
    let n = 0;
    for (let i = 0; i < 6; i++) if (this.active[i] === 1) n++;
    return n;
  }

  private supply(sim: Simulation, i: number): void {
    this.active[i] = 1;
    this.type[i] = sim.hopper.shift();
    this.hp[i] = this.type[i] === Tile.DUST ? 2 : 3;
    this.x[i] = BENCH_X[i];
    this.y[i] = BENCH_Y[i];
    this.drop[i] = 64 + (i % 3) * 9;
    this.vy[i] = 0;
    this.hitAt[i] = -100;
    this.coreTime[i] = 0;
  }
  loadBatch(sim: Simulation): number {
    let loaded = 0;
    for (let i = 0; i < 6 && sim.hopper.count; i++)
      if (!this.active[i]) {
        this.supply(sim, i);
        loaded++;
      }
    if (loaded) {
      this.loadAt = sim.time;
      sim.onEvent('load', loaded);
    }
    return loaded;
  }
  strike(sim: Simulation, i: number): boolean {
    if (this.active[i] !== 1 || this.drop[i] > 3 || sim.time - this.hitAt[i] < 0.2) return false;
    this.hitAt[i] = sim.time;
    this.hit(sim, i, true);
    return true;
  }
  hit(sim: Simulation, i: number, manual: boolean): boolean {
    if (this.active[i] !== 1) return false;
    this.hp[i]--;
    this.shake = 0.12;
    this.impactX = this.x[i];
    this.impactY = this.y[i];
    if (manual) this.manualImpactAt = sim.time;
    this.debris.emit(this.x[i], this.y[i], this.type[i], 3);
    sim.onEvent('crack', this.combo);
    if (this.hp[i]) return false;
    this.active[i] = 2;
    this.coreTime[i] = 0;
    this.debris.emit(this.x[i], this.y[i], this.type[i], 14);
    this.shake = 0.2;
    if (manual) {
      this.combo = sim.time - this.lastManual > 5 ? 1 : this.combo + 1;
      this.lastManual = sim.time;
      if (this.combo % 10 === 0) {
        sim.overload = 15;
        sim.onEvent('overload', this.combo);
        sim.waves.emit(sim.grid.stationX, sim.grid.stationY);
      }
    }
    sim.onEvent('crystal', manual ? this.combo : 0);
    return true;
  }
  swipe(sim: Simulation, ax: number, ay: number, bx: number, by: number): number {
    if (Math.hypot(bx - ax, by - ay) < 4) return 0;
    let hits = 0;
    for (let i = 0; i < 6; i++)
      if (
        this.active[i] === 1 &&
        this.drop[i] <= 3 &&
        sim.time - this.hitAt[i] >= 0.2 &&
        segmentDistance(this.x[i], this.y[i], ax, ay, bx, by) < this.radius + 15
      ) {
        this.hitAt[i] = sim.time;
        this.hit(sim, i, true);
        hits++;
      }
    return hits;
  }
  update(sim: Simulation, dt: number): void {
    this.debris.update(dt);
    this.shake = Math.max(0, this.shake - dt);
    this.laser = Math.max(0, this.laser - dt);
    if (sim.time - this.lastManual > 5) this.combo = 0;
    // No free feeder or crusher: both remain inert until automation is purchased.
    if (this.autoRate > 0) {
      this.spawnBank += dt;
      if (this.spawnBank >= 0.14 && sim.hopper.count)
        for (let i = 0; i < 6; i++)
          if (!this.active[i]) {
            this.supply(sim, i);
            this.spawnBank = 0;
            break;
          }
    } else {
      this.autoBank = 0;
      this.spawnBank = 0;
    }
    for (let i = 0; i < 6; i++)
      if (this.active[i]) {
        if (this.active[i] === 1) {
          if (this.drop[i] > 0) {
            this.vy[i] += dt * 650;
            this.drop[i] = Math.max(0, this.drop[i] - this.vy[i] * dt);
            if (!this.drop[i]) this.vy[i] = 0;
          }
        } else {
          this.coreTime[i] += dt;
          if (this.coreTime[i] >= 0.3) {
            sim.dust += VALUE[this.type[i]] * this.efficiency;
            if (this.type[i] === Tile.HEAVY) sim.cores++;
            sim.refined++;
            this.active[i] = 0;
            sim.onEvent('deposit', this.type[i]);
          }
        }
      }
    if (this.autoRate <= 0) return;
    this.autoBank = Math.min(1, this.autoBank + dt * this.autoRate);
    if (this.autoBank >= 1)
      for (let i = 0; i < 6; i++)
        if (this.active[i] === 1 && this.drop[i] <= 3) {
          this.autoBank = 0;
          this.laser = 0.15;
          this.laserX = this.x[i];
          this.laserY = this.y[i];
          this.hit(sim, i, false);
          break;
        }
  }
}
