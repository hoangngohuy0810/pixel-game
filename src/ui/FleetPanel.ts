import type { Simulation } from '../core/Simulation.ts';
import type { Harvester, HarvesterState } from '../entities/Harvester.ts';
import { collectionSeconds, formatSeconds } from '../core/EconomyManager.ts';

const STATES: Record<HarvesterState, string> = {
  IDLE: 'Tìm mục tiêu',
  MOVING_TO_TILE: 'Đang di chuyển',
  MINING: 'Đang khai thác',
  PICKUP: 'Đang thu gom',
  RETURNING: 'Đang trở về',
  WAITING: 'Chờ dỡ hàng',
};

export class FleetPanel {
  readonly root: HTMLElement;
  readonly toggle: HTMLButtonElement;
  readonly sim: Simulation;
  open = innerWidth > 1100;
  onLocate: (machine: Harvester) => void = () => {};
  onRefine: () => void = () => {};
  onOpen: () => void = () => {};
  onLayout: () => void = () => {};
  private readonly cards = new Map<number, HTMLElement>();

  constructor(sim: Simulation) {
    this.sim = sim;
    this.toggle = document.querySelector<HTMLButtonElement>('#fleet')!;
    this.toggle.setAttribute('aria-controls', 'fleet-panel');
    document.querySelector('#app')!.insertAdjacentHTML(
      'beforeend',
      `<aside id="fleet-panel" class="fleet-panel" aria-labelledby="fleet-heading">
        <div class="fleet-heading"><div><small>VẬN HÀNH TRỰC TIẾP</small><h2 id="fleet-heading">Đội máy khai thác</h2></div><button id="close-fleet" aria-label="Đóng bảng đội máy">×</button></div>
        <dl class="fleet-specs"><div><dt>Thu thập Bụi</dt><dd id="fleet-power"></dd></div><div><dt>Bay đi</dt><dd id="fleet-speed"></dd></div><div><dt>Sức chứa</dt><dd id="fleet-capacity"></dd></div></dl>
        <p class="fleet-spec-note" id="fleet-return-speed"></p>
        <div class="fleet-list-heading"><b id="fleet-count"></b><span>Cuộn để xem ↓</span></div><div class="fleet-list" aria-label="Trạng thái từng máy" tabindex="0"></div>
        <div class="fleet-advice"><p id="fleet-advice"></p><button id="fleet-refine" class="primary" hidden>Mở khoang tinh luyện →</button></div>
        <p class="fleet-tip" id="fleet-route">Đặt cờ để mở tuyến thẳng từ trạm. Máy đào tới cờ rồi mới đào lan quanh đó.</p>
      </aside>`,
    );
    this.root = document.querySelector('#fleet-panel')!;
    const labels = this.root.querySelectorAll('.fleet-specs dt');
    labels[0].textContent = 'Bụi · cơ bản';
    labels[1].textContent = 'Bay đi · cơ bản';
    this.toggle.addEventListener('click', () => {
      this.setOpen(!this.open);
      if (this.open) this.onOpen();
    });
    this.root.querySelector('#close-fleet')!.addEventListener('click', () => {
      this.setOpen(false);
      this.toggle.focus();
    });
    this.root.querySelector('#fleet-refine')!.addEventListener('click', () => this.onRefine());
    this.root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-locate]');
      if (!button) return;
      const machine = this.sim.harvesters.find((h) => h.id === Number(button.dataset.locate));
      if (machine) this.onLocate(machine);
    });
    this.setOpen(this.open);
    this.update();
  }

  setOpen(open: boolean): void {
    const changed = open !== this.open;
    this.open = open;
    this.root.hidden = !open;
    this.toggle.setAttribute('aria-expanded', String(open));
    if (changed) this.onLayout();
  }

  update(): void {
    const sim = this.sim;
    const first = sim.harvesters[0];
    this.toggle.textContent = 'Đội máy · ' + sim.harvesters.length;
    if (!this.open) return;
    const text = (selector: string, value: string) => {
      const element = this.root.querySelector(selector)!;
      if (element.textContent !== value) element.textContent = value;
    };
    text('#fleet-count', sim.harvesters.length + ' máy đang triển khai');
    text('#fleet-power', formatSeconds(collectionSeconds(1, sim.economy.levels[1], false)) + '/ô');
    text(
      '#fleet-speed',
      (first.speed / 8).toLocaleString('vi', { maximumFractionDigits: 1 }) + ' ô/s',
    );
    text('#fleet-capacity', first.capacity + ' chỗ');
    text(
      '#fleet-return-speed',
      'Bay về nhanh ×' +
        (sim.returnSpeedFactor * sim.returnMultiplier).toLocaleString('vi') +
        (sim.overload > 0 ? ' · Quá tải: đào +50%' : ' so với bay đi') +
        (sim.starterCollectorCalibrated
          ? ' · Khởi động: đào +60%, bay +35%; hết khi có 2 máy.'
          : '') +
        ' Các chỉ số trên là cơ bản, chưa gồm các mức tăng hoặc hỗ trợ tay.',
    );

    const list = this.root.querySelector('.fleet-list')!;
    for (const machine of sim.harvesters) {
      let card = this.cards.get(machine.id);
      const name = 'Máy ' + String(machine.id + 1).padStart(2, '0');
      if (!card) {
        card = document.createElement('article');
        card.className = 'machine-card';
        card.dataset.machine = String(machine.id);
        card.innerHTML = `<div class="machine-heading"><button data-locate="${machine.id}" title="Định vị ${name.toLowerCase()} trên bản đồ">${name} <span aria-hidden="true">⌖</span></button><span class="machine-state"></span></div><div class="machine-cargo"><span>Khoang hàng</span><b></b></div><progress max="1" value="0" aria-label="Sức chứa ${name.toLowerCase()}"></progress><div class="machine-delivery"></div><div class="machine-defense"></div><p class="machine-heavy" hidden>Heavy Core chiếm 3 chỗ · Bay về chậm 50%</p>`;
        this.cards.set(machine.id, card);
        list.append(card);
      }
      card.dataset.state = machine.state;
      const set = (selector: string, value: string) => {
        const element = card.querySelector(selector)!;
        if (element.textContent !== value) element.textContent = value;
      };
      set(
        '.machine-state',
        (machine.recoveryRemaining > 0
          ? 'Phục hồi ' + Math.ceil(machine.recoveryRemaining) + 's'
          : sim.fleetRetreat
            ? 'Rút/ở trạm chính'
            : STATES[machine.state]) +
          (sim.assistedHarvesterId === machine.id ? ' · Hỗ trợ tay' : ''),
      );
      set(
        '.machine-defense',
        'Thân ' +
          Math.ceil(machine.hull) +
          '/' +
          machine.maxHull +
          ' · Giáp ' +
          Math.ceil(machine.armor) +
          '/' +
          machine.maxArmor +
          (machine.recoveryRemaining > 0
            ? ' · Phục hồi ' + Math.ceil(machine.recoveryRemaining) + 's'
            : ''),
      );
      set('.machine-cargo b', machine.load + ' / ' + machine.capacity);
      set('.machine-delivery', 'Đã giao ' + machine.returned.toLocaleString('vi') + ' khoáng');
      const meter = card.querySelector('progress')!;
      meter.max = machine.capacity;
      meter.value = machine.load;
      card.querySelector<HTMLElement>('.machine-heavy')!.hidden = !machine.heavy;
    }
    const waiting = sim.harvesters.filter((h) => h.state === 'WAITING').length;
    if (sim.beacon.active) sim.route.ensure(sim.grid, sim.beacon);
    const blocked =
      sim.beacon.active &&
      sim.route.target >= 0 &&
      sim.grid.type[sim.route.target] === 3 &&
      first.capacity < 3;
    text(
      '#fleet-route',
      blocked
        ? 'Tuyến gặp Heavy Core. Nâng khoang lên 4 chỗ hoặc đổi cờ sang hướng khác để tiếp tục thu thập.'
        : sim.beacon.active && sim.route.target >= 0
          ? 'Đang mở tuyến từ trạm đến cờ, lần lượt từng ô. Máy khác chờ nhận lượt khi ô phía trước mở.'
          : 'Đặt cờ để mở tuyến thẳng từ trạm. Máy đào tới cờ rồi mới đào lan quanh đó.',
    );
    const full = sim.hopper.count >= sim.hopper.capacity;
    const workAvailable = sim.hopper.count > 0 || sim.refinery.shellCount > 0;
    this.root.classList.toggle('fleet-blocked', waiting > 0 || full);
    const flow = sim.economy.flowStats;
    const bottleneck = sim.economy.bottleneck();
    const recent =
      flow.seconds >= 6
        ? ' Trong ' +
          Math.round(flow.seconds) +
          's: máy chờ ' +
          Math.round(flow.waitingRatio * 100) +
          '% tổng thời gian máy; vào ' +
          flow.inputRate.toLocaleString('vi', { maximumFractionDigits: 2 }) +
          ', ra ' +
          flow.outputRate.toLocaleString('vi', { maximumFractionDigits: 2 }) +
          ' khoáng/s.'
        : '';
    text(
      '#fleet-advice',
      (bottleneck === 'processing'
        ? 'Hàng ùn lâu ở khâu xử lý. Nạp và đập thủ công hoặc nâng búa tự động; thêm kho chỉ trì hoãn ùn hàng.'
        : bottleneck === 'capacity'
          ? 'Máy chờ dỡ hàng kéo dài dù khâu xử lý theo kịp. Có thể tăng Kho Thô để đệm các chuyến về.'
          : waiting || full
            ? 'Kho đang đầy: nạp và tinh luyện để giải phóng chỗ. Đang theo dõi để phân biệt ùn tạm với nút thắt kéo dài.'
            : workAvailable
              ? 'Có đá chờ tinh luyện. Đập thủ công để nhận Bụi và tạo combo tăng tốc đào.'
              : 'Máy đang thu thập. Bạn có thể đặt cờ để mở tuyến khác.') + recent,
    );
    this.root.querySelector<HTMLButtonElement>('#fleet-refine')!.hidden =
      !waiting && !full && !workAvailable;
  }
}
