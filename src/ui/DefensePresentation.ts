import type { Simulation } from '../core/Simulation.ts';
import {
  DEFENSE_CONFIG as C,
  harvesterHull,
  harvesterShield,
  type DefenseUpgrade,
} from '../core/DefenseConfig.ts';
const fmt = (n: number) => n.toLocaleString('vi', { maximumFractionDigits: 1 });
export function defenseEffect(kind: DefenseUpgrade, level: number): string {
  switch (kind) {
    case 'stationDamage':
      return fmt(C.stationDamage + level * 6) + ' / phát';
    case 'stationCadence':
      return fmt(C.stationCadence / (1 + level * 0.3)) + ' giây / phát';
    case 'stationRange':
      return fmt(C.stationRange + level * 55) + ' đơn vị';
    case 'stationHull':
      return fmt(C.stationHp + level * 45) + ' HP';
    case 'hull':
      return harvesterHull(level) + ' HP';
    case 'shield':
      return harvesterShield(level) + ' giáp';
  }
}
export function lossSummary(sim: Simulation): string {
  const labels = ['', 'Bụi thô', 'Đá', 'Heavy', 'Zero-G', 'Cộng hưởng'];
  const cargo = labels
    .slice(1)
    .map((name, i) => name + ': ' + sim.lostCargoByType[i + 1])
    .join(' · ');
  const transit = sim.orbs.count + sim.harvesters.reduce((sum, h) => sum + h.count, 0);
  return `Đã mất theo loại: ${cargo}. Bụi dự trữ đã mất: ${fmt(sim.lostDust)}. Đang thu gom/vận chuyển: ${transit}; kho/bàn chờ: ${sim.hopper.count + sim.refinery.count}; đã tinh luyện: ${sim.refined}. Thắng không nhận thưởng.`;
}
