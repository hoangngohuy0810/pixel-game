import type { Simulation } from './Simulation.ts';
import { Harvester } from '../entities/Harvester.ts';
export const UPGRADE = [
  {
    id: 0,
    name: 'Tốc độ động cơ',
    base: 10,
    max: 15,
    branch: 'collection',
    hint: '+15% tốc độ bay',
  },
  {
    id: 1,
    name: 'Công suất mũi cắt',
    base: 12,
    max: 15,
    branch: 'collection',
    hint: '+5 sát thương / giây',
  },
  {
    id: 2,
    name: 'Sức chứa khoang máy',
    base: 15,
    max: 5,
    branch: 'collection',
    hint: '1 → 2 → 4 → 7 → 12 → 20',
  },
  {
    id: 3,
    name: 'Triển khai thêm máy',
    base: 80,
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
    hint: '+25% tốc độ tự động',
  },
  {
    id: 6,
    name: 'Bán kính con trỏ vuốt',
    base: 18,
    max: 8,
    branch: 'processing',
    hint: '+20% vùng tác động',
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
export class EconomyManager {
  readonly levels = new Uint8Array(8);
  cost(id: number): number {
    return Math.ceil(UPGRADE[id].base * Math.pow(1.35, this.levels[id]));
  }
  buy(sim: Simulation, id: number): boolean {
    if (!Number.isInteger(id) || id < 0 || id >= 8 || this.levels[id] >= UPGRADE[id].max)
      return false;
    const cost = this.cost(id);
    if (sim.dust + 1e-8 < cost) return false;
    sim.dust = Math.max(0, sim.dust - cost);
    this.levels[id]++;
    this.apply(sim);
    sim.onEvent('upgrade', id);
    return true;
  }
  apply(sim: Simulation): void {
    const target = 1 + this.levels[3] + sim.milestones[0];
    while (sim.harvesters.length < target)
      sim.harvesters.push(new Harvester(sim.harvesters.length));
    for (const h of sim.harvesters) {
      h.capacity = CARGO[this.levels[2]];
      h.speed = 64 * (1 + 0.15 * this.levels[0]);
      h.dps = 10 + 5 * this.levels[1];
    }
    sim.hopper.capacity = HOPPER[this.levels[4]];
    sim.refinery.autoRate = this.levels[5] > 0 ? 0.65 * (1 + 0.25 * (this.levels[5] - 1)) : 0;
    sim.refinery.radius = 22 * (1 + 0.2 * this.levels[6]);
    sim.refinery.efficiency = 1 + 0.15 * this.levels[7];
  }
  bottleneck(sim: Simulation): 'collection' | 'capacity' | 'processing' {
    let waiting = false;
    for (const h of sim.harvesters) waiting ||= h.state === 'WAITING';
    if (sim.refinery.count >= 5 && (sim.hopper.count > sim.hopper.capacity * 0.6 || waiting))
      return 'processing';
    if (waiting || sim.hopper.count >= sim.hopper.capacity * 0.9) return 'capacity';
    return 'collection';
  }
}
