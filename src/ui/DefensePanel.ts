import type { Simulation } from '../core/Simulation.ts';
import {
  DEFENSE_CONFIG as C,
  DEFENSE_KEYS,
  defenseTierProgress,
  type DefenseUpgrade,
} from '../core/DefenseConfig.ts';
import './defense-panel.css';
const names: Record<DefenseUpgrade, string> = {
  stationDamage: 'Sát thương súng trạm',
  stationCadence: 'Nhịp bắn trạm',
  stationRange: 'Tầm bắn trạm',
  stationHull: 'Thân trạm',
  hull: 'Thân máy khai thác',
  shield: 'Giáp từ tính máy',
};
import { defenseEffect, lossSummary } from './DefensePresentation.ts';
const fmt = (n: number) => n.toLocaleString('vi', { maximumFractionDigits: 1 });
export class DefensePanel {
  readonly root = document.createElement('section');
  private readonly status: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly toggle: HTMLButtonElement;
  private readonly retreat: HTMLButtonElement;
  private readonly buttons = new Map<DefenseUpgrade, HTMLButtonElement>();
  private lastStatus = '';
  constructor(
    private sim: Simulation,
    private station: () => boolean,
    private persist: () => void,
  ) {
    this.root.id = 'defense-dock';
    this.root.hidden = true;
    this.root.innerHTML = `<div class="defense-bar"><strong id="defense-status" role="status" aria-live="polite"></strong><div class="defense-commands"><button id="defense-open" aria-expanded="false" aria-controls="defense-content">Phòng thủ</button><button id="defense-retreat">Rút toàn đội</button></div></div><section id="defense-content" aria-label="Phòng thủ và tổn thất" hidden><p class="defense-live">Không tạm dừng trận. Chỉ trạm chính bảo vệ máy đã về; Relay chỉ nhận hàng.</p><p id="defense-station"></p><div id="defense-upgrades"></div><p id="defense-fleet"></p><p id="defense-loss"></p><button id="defense-close">Đóng bảng</button></section>`;
    document.body.append(this.root);
    this.status = this.root.querySelector('#defense-status')!;
    this.panel = this.root.querySelector('#defense-content')!;
    this.toggle = this.root.querySelector('#defense-open')!;
    this.retreat = this.root.querySelector('#defense-retreat')!;
    this.toggle.addEventListener('click', () => this.setOpen(this.panel.hidden));
    this.root.querySelector('#defense-close')!.addEventListener('click', () => {
      this.setOpen(false);
      this.toggle.focus();
    });
    this.retreat.addEventListener('click', () => {
      if (sim.fleetRetreat) sim.resumeFleet();
      else sim.retreatAll();
      this.persist();
      this.update();
    });
    for (const kind of DEFENSE_KEYS) {
      const b = document.createElement('button');
      b.dataset.defense = kind;
      b.addEventListener('click', () => {
        if (sim.buyDefenseUpgrade(kind)) {
          this.persist();
          this.update();
        }
      });
      this.root.querySelector('#defense-upgrades')!.append(b);
      this.buttons.set(kind, b);
    }
    addEventListener('resize', () => this.position());
  }
  private setOpen(open: boolean): void {
    this.panel.hidden = !open;
    this.toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('defense-panel-open', open);
    this.position();
  }
  private position(): void {
    const station = this.station();
    const anchor = document
      .querySelector(station ? '.station-hud' : 'header')!
      .getBoundingClientRect();
    const footer = document
      .querySelector(station ? '.station-bottom' : 'footer')!
      .getBoundingClientRect();
    const toggle = document.getElementById('toggle-upgrades')?.getBoundingClientRect();
    const top = Math.max(8, anchor.bottom + 8, !station && toggle ? toggle.bottom + 8 : 0);
    this.root.style.top = top + 'px';
    this.root.style.maxHeight = Math.max(100, footer.top - top - 8) + 'px';
    this.root.classList.toggle('in-chamber', station);
    const bar = this.root.querySelector('.defense-bar')!.getBoundingClientRect();
    document.body.style.setProperty('--defense-safe-top', bar.bottom + 8 + 'px');
  }
  update(): void {
    const s = this.sim,
      p = s.pirates;
    this.root.hidden = s.grid.progress < C.unlock && !p.active;
    document.body.classList.toggle('defense-unlocked', !this.root.hidden);
    if (this.root.hidden) return;
    let text = p.active
      ? `CẢNH BÁO · ${p.pirates.length} tàu hải tặc đang trên bản đồ`
      : s.fleetRetreat
        ? 'Đội đang rút/ở trạm chính · cờ cũ được giữ'
        : p.unlocked && p.nextRaidAt !== null
          ? `Đợt kế tiếp sau khoảng ${Math.max(0, Math.ceil(p.nextRaidAt - p.time))}s`
          : 'Phòng thủ đã mở · hải tặc từ 25%';
    if (s.grid.progress >= 1 && !p.active)
      text = 'Không có đợt mới · tiếp tục tinh luyện hàng còn lại';
    if (text !== this.lastStatus) {
      this.status.textContent = text;
      this.lastStatus = text;
    }
    this.root.classList.toggle('under-attack', p.active);
    this.retreat.textContent = s.fleetRetreat ? 'Tiếp tục ra ngoài' : 'Rút toàn đội';
    this.retreat.title = 'Giữ nguyên cờ mục tiêu. Relay không phải nơi trú an toàn.';
    this.root.querySelector('#defense-station')!.textContent =
      `Trạm: ${fmt(p.stationHp)}/${p.maxStationHp} HP · ${p.active ? 'Đang giao chiến' : 'Súng tự động'}.`;
    for (const [kind, b] of this.buttons) {
      const level = p.levels[kind],
        cost = p.upgradeCost(kind, s.grid.progress);
      b.disabled = cost === null || s.dust < cost;
      const gate = defenseTierProgress(level);
      b.textContent = `${names[kind]} · cấp ${level}\n${defenseEffect(kind, level)}${cost !== null ? ' → ' + defenseEffect(kind, level + 1) + ' · ' + cost + ' Bụi' : Number.isFinite(gate) ? ' · mở cấp tiếp ở ' + Math.round(gate * 100) + '%' : ' · tối đa'}`;
    }
    this.root.querySelector('#defense-fleet')!.textContent = s.harvesters
      .map(
        (h) =>
          `Máy ${h.id + 1}: thân ${fmt(h.hull)}/${h.maxHull}, giáp ${fmt(h.armor)}/${h.maxArmor}${h.recoveryRemaining > 0 ? ' · phục hồi ' + Math.ceil(h.recoveryRemaining) + 's' : s.fleetRetreat ? ' · đang rút/ở trạm chính' : ''}`,
      )
      .join(' | ');
    this.root.querySelector('#defense-loss')!.textContent = lossSummary(s);
    this.position();
  }
}
