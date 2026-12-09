import type { Simulation } from './Simulation.ts';
import { Harvester } from '../entities/Harvester.ts';
import { HP } from '../world/PlanetGrid.ts';
export const UPGRADE = [
  {
    id: 0,
    name: 'Tốc độ động cơ',
    base: 24,
    max: 15,
    branch: 'collection',
    hint: '+12% tốc độ bay',
  },
  {
    id: 1,
    name: 'Công suất mũi cắt',
    base: 28,
    max: 15,
    branch: 'collection',
    hint: 'Giảm thời gian thu thập mỗi ô',
  },
  {
    id: 2,
    name: 'Sức chứa khoang máy',
    base: 30,
    max: 5,
    branch: 'collection',
    hint: '1 → 2 → 4 → 7 → 12 → 20',
  },
  {
    id: 3,
    name: 'Triển khai thêm máy',
    base: 150,
    max: 3,
    branch: 'collection',
    hint: '+1 máy thu thập độc lập',
  },
  {
    id: 4,
    name: 'Mở rộng Kho Thô',
    base: 15,
    max: 5,
    branch: 'capacity',
    hint: '5 → 12 → 25 → 45 → 80 → 150',
  },
  {
    id: 5,
    name: 'Tốc độ búa laser',
    base: 20,
    max: 12,
    branch: 'processing',
    hint: 'Tốc độ nhát đập/giây hiện tại → kế tiếp',
  },
  {
    id: 7,
    name: 'Hiệu suất tinh luyện',
    base: 35,
    max: 10,
    branch: 'processing',
    hint: '+15% Bụi nhận được',
  },
] as const;
export const CARGO = [1, 2, 4, 7, 12, 20],
  HOPPER = [5, 12, 25, 45, 80, 150];
export const miningPower = (level: number): number => 16 + 3 * level;
export const collectionSeconds = (type: number, level: number, overload = false): number =>
  HP[type] / (miningPower(level) * (overload ? 1.5 : 1));
export const formatSeconds = (seconds: number): string =>
  seconds.toLocaleString('vi', { maximumFractionDigits: 2 }) + ' s';
export const autoHammerRate = (level: number): number =>
  level > 0 ? (9 + 3 * (level - 1)) / 10 : 0;
export type Bottleneck = 'collection' | 'capacity' | 'processing';
interface FlowBucket {
  seconds: number;
  machineSeconds: number;
  waitingSeconds: number;
  hopperFillSeconds: number;
  shellFillSeconds: number;
  delivered: number;
  refined: number;
}
const emptyBucket = (): FlowBucket => ({
  seconds: 0,
  machineSeconds: 0,
  waitingSeconds: 0,
  hopperFillSeconds: 0,
  shellFillSeconds: 0,
  delivered: 0,
  refined: 0,
});
export const upgradeById = (id: number) => UPGRADE.find((u) => u.id === id);
export class EconomyManager {
  // Slot 6 is reserved for saves from before the swipe-radius upgrade was removed.
  readonly levels = new Uint8Array(8);
  // Runtime observations only: old saves load unchanged and warm up fresh advice.
  private readonly flow: FlowBucket[] = [];
  private bucket = emptyBucket();
  private recommendation: Bottleneck = 'collection';
  private candidate: Bottleneck = 'collection';
  private candidateSeconds = 0;
  get flowStats() {
    const sum = emptyBucket();
    for (const b of this.flow)
      for (const key of Object.keys(sum) as (keyof FlowBucket)[]) sum[key] += b[key];
    return {
      seconds: sum.seconds,
      waitingRatio: sum.machineSeconds ? sum.waitingSeconds / sum.machineSeconds : 0,
      hopperFill: sum.seconds ? sum.hopperFillSeconds / sum.seconds : 0,
      shellFill: sum.seconds ? sum.shellFillSeconds / sum.seconds : 0,
      inputRate: sum.seconds ? sum.delivered / sum.seconds : 0,
      outputRate: sum.seconds ? sum.refined / sum.seconds : 0,
    };
  }
  observe(sim: Simulation, dt: number, delivered: number, refined: number): void {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    const waiting = sim.harvesters.filter((h) => h.state === 'WAITING').length;
    let remaining = dt;
    while (remaining > 1e-9) {
      const part = Math.min(remaining, 1 - this.bucket.seconds);
      this.bucket.seconds += part;
      this.bucket.machineSeconds += sim.harvesters.length * part;
      this.bucket.waitingSeconds += waiting * part;
      this.bucket.hopperFillSeconds += (sim.hopper.count / sim.hopper.capacity) * part;
      this.bucket.shellFillSeconds += (sim.refinery.shellCount / sim.refinery.size) * part;
      this.bucket.delivered += (Math.max(0, delivered) * part) / dt;
      this.bucket.refined += (Math.max(0, refined) * part) / dt;
      remaining -= part;
      if (this.bucket.seconds >= 1 - 1e-9) {
        this.flow.push(this.bucket);
        if (this.flow.length > 12) this.flow.shift();
        this.bucket = emptyBucket();
        const stats = this.flowStats;
        if (stats.seconds < 6) continue;
        const backlog = stats.hopperFill >= 0.6 || stats.waitingRatio >= 0.15;
        // Throughput can equal arrivals precisely because blocked machines throttle input.
        // Sustained occupied shells, or a full queue with no output, reveal the downstream limit.
        const slowOutput = stats.inputRate > stats.outputRate * 1.1 + 0.02;
        const stalled = stats.hopperFill >= 0.8 && stats.outputRate < 0.05;
        const next: Bottleneck =
          backlog && (stats.shellFill >= 0.6 || slowOutput || stalled)
            ? 'processing'
            : stats.waitingRatio >= 0.15 || stats.hopperFill >= 0.85
              ? 'capacity'
              : 'collection';
        this.candidateSeconds = next === this.candidate ? this.candidateSeconds + 1 : 1;
        this.candidate = next;
        if (this.candidateSeconds >= 3) this.recommendation = next;
      }
    }
  }
  cost(id: number): number {
    const u = upgradeById(id);
    // Exact integer ratio prevents floating-point ceil from charging an extra unit.
    if (id === 3) return Math.ceil((150 * 7 ** this.levels[id]) / 5 ** this.levels[id]);
    return u
      ? Math.ceil(u.base * Math.pow(u.branch === 'collection' ? 1.4 : 1.35, this.levels[id]))
      : Infinity;
  }
  buy(sim: Simulation, id: number): boolean {
    const u = upgradeById(id);
    if (!u || this.levels[id] >= u.max) return false;
    const cost = this.cost(id);
    if (sim.dust + 1e-8 < cost) return false;
    sim.dust -= cost;
    this.levels[id]++;
    this.apply(sim);
    sim.onEvent('upgrade', id);
    return true;
  }
  apply(sim: Simulation): void {
    const target = 1 + this.levels[3] + sim.milestones[0];
    while (sim.harvesters.length < target)
      sim.harvesters.push(
        new Harvester(sim.harvesters.length, sim.grid.stationX, sim.grid.stationY),
      );
    for (const h of sim.harvesters) {
      h.capacity = CARGO[this.levels[2]];
      h.speed = 48 * (1 + 0.12 * this.levels[0]);
      h.dps = miningPower(this.levels[1]);
    }
    sim.applyDefenseUpgrades();
    sim.hopper.capacity = HOPPER[this.levels[4]];
    sim.refinery.autoRate = autoHammerRate(this.levels[5]);
    sim.refinery.radius = 22;
    sim.refinery.efficiency = 1 + 0.15 * this.levels[7];
  }
  bottleneck(_sim?: Simulation): Bottleneck {
    return this.recommendation;
  }
}
