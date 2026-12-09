import type { Simulation } from '../core/Simulation.ts';
import {
  UPGRADE,
  upgradeById,
  collectionSeconds,
  formatSeconds,
  autoHammerRate,
} from '../core/EconomyManager.ts';
export class UpgradeDrawer {
  readonly sim: Simulation;
  readonly root: HTMLElement;
  readonly buttons: HTMLButtonElement[] = [];
  open = innerWidth > 850;
  onLayout: () => void = () => {};
  constructor(sim: Simulation) {
    this.sim = sim;
    const groups = [
      ['collection', '01', 'Thu thập'],
      ['capacity', '02', 'Sức chứa trạm'],
      ['processing', '03', 'Xử lý'],
    ];
    const html = groups
      .map(
        ([key, num, title]) =>
          `<section class="upgrade-branch" data-branch="${key}"><h3><span>${num}</span> ${title}<em>TẮC NGHẼN</em></h3>${UPGRADE.filter(
            (u) => u.branch === key,
          )
            .map(
              (u) =>
                `<button class="upgrade-row" data-upgrade="${u.id}"><span class="upgrade-copy"><b>${u.name}</b><small>${u.hint}</small><span class="upgrade-level" id="level-${u.id}">0 / ${u.max}</span></span><span class="upgrade-price" id="price-${u.id}">${u.base}<small>BỤI</small></span></button>`,
            )
            .join('')}</section>`,
      )
      .join('');
    document
      .querySelector('#app')!
      .insertAdjacentHTML(
        'beforeend',
        `<button id="toggle-upgrades" class="drawer-toggle" aria-expanded="${this.open}">NÂNG CẤP <span>↗</span></button><aside id="upgrades" class="upgrade-drawer"><div class="drawer-heading"><small>STATION SYSTEMS</small><h2>Nâng cấp vận hành</h2></div><div class="upgrade-scroll">${html}</div><button id="open-tech" class="tech-button" disabled>◇ PHÒNG CÔNG NGHỆ <span>GIAI ĐOẠN 06</span></button><p class="drawer-note">Ba mắt xích. Một dòng tài nguyên.</p></aside>`,
      );
    this.root = document.querySelector('#upgrades')!;
    for (const b of this.root.querySelectorAll<HTMLButtonElement>('[data-upgrade]'))
      this.buttons.push(b);
    document.querySelector('#toggle-upgrades')!.addEventListener('click', () => {
      this.open = !this.open;
      this.layout();
      this.onLayout();
    });
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-upgrade]');
      if (b) {
        this.sim.economy.buy(this.sim, Number(b.dataset.upgrade));
        this.update();
      }
    });
    this.layout();
    this.update();
  }
  layout(): void {
    document.body.classList.toggle('drawer-open', this.open);
    this.root.hidden = !this.open;
    document.querySelector('#toggle-upgrades')!.setAttribute('aria-expanded', String(this.open));
  }
  update(): void {
    const s = this.sim,
      e = s.economy;
    for (const b of this.buttons) {
      const id = Number(b.dataset.upgrade),
        u = upgradeById(id)!,
        max = e.levels[id] >= u.max;
      b.disabled = max || s.dust < e.cost(id);
      b.classList.toggle('maxed', max);
      const level = b.querySelector('.upgrade-level')!,
        label = 'CẤP ' + e.levels[id] + ' / ' + u.max;
      if (level.textContent !== label) level.textContent = label;
      if (id === 1) {
        const seconds = (type: number, next = false) =>
          formatSeconds(collectionSeconds(type, e.levels[1] + Number(next && !max)));
        b.querySelector('.upgrade-copy>small')!.textContent = max
          ? `Bụi ${seconds(1)} · Đá ${seconds(2)}`
          : `Bụi ${seconds(1)} → ${seconds(1, true)} · Đá ${seconds(2)} → ${seconds(2, true)}`;
        b.title = `Thời gian cơ bản để đào trọn một ô, chưa tính combo, bay và thu gom. Heavy Core ${seconds(3)}; Zero-G ${seconds(4)}; Cộng hưởng ${seconds(5)}.`;
      }
      if (id === 5) {
        b.querySelector('.upgrade-copy b')!.textContent =
          e.levels[5] === 0 ? 'Lắp bộ tinh luyện tự động' : 'Tốc độ bộ tinh luyện';
        const rate = (level: number) =>
          autoHammerRate(level).toLocaleString('vi', { maximumFractionDigits: 1 });
        b.querySelector('.upgrade-copy>small')!.textContent = max
          ? rate(e.levels[5]) + ' nhát/giây'
          : rate(e.levels[5]) + ' → ' + rate(e.levels[5] + 1) + ' nhát/giây';
        b.title = 'Cấp 0: nạp và đập thủ công. Tự động không tạo combo; mỗi khoáng cần 2–3 nhát.';
      }
      const key = max ? 'MAX' : String(e.cost(id));
      if (b.dataset.price !== key) {
        b.dataset.price = key;
        b.querySelector('.upgrade-price')!.innerHTML = max ? 'MAX' : key + '<small>BỤI</small>';
      }
    }
    for (const section of this.root.querySelectorAll<HTMLElement>('[data-branch]'))
      section.classList.toggle('bottleneck', section.dataset.branch === e.bottleneck(s));
    for (const el of document.querySelectorAll<HTMLElement>('[data-milestone]'))
      el.classList.toggle('earned', !!s.milestones[Number(el.dataset.milestone)]);
  }
}
