import type { Simulation } from '../core/Simulation.ts';
import type { Harvester } from '../entities/Harvester.ts';
import './supply-panel.css';

export interface SupplyActions {
  station(): boolean;
  openBench(): void;
  locate(machine: Harvester): void;
  canAssist(id: number): boolean;
  assist(id: number, dt: number): void;
  stop(): void;
  canDispatch(id: number): boolean;
  dispatch(id: number): void;
}
/** Input/presentation only: all production effects are validated by the simulation. */
export class SupplyPanel {
  readonly root = document.createElement('section');
  private readonly status: HTMLElement;
  private readonly detail: HTMLElement;
  private readonly primary: HTMLButtonElement;
  private readonly dispatch: HTMLButtonElement;
  private readonly progress: HTMLProgressElement;
  private selected = -1;
  private focused = -1;
  private held = -1;
  private tapUntil = 0;
  private mode = '';
  private lastAnnouncement = '';
  constructor(
    private sim: Simulation,
    private actions: SupplyActions,
  ) {
    this.root.id = 'supply-panel';
    this.root.setAttribute('aria-label', 'Nguồn khoáng và hỗ trợ');
    this.root.innerHTML = `<strong id="supply-status" role="status" aria-live="polite"></strong><span id="supply-detail"></span><progress id="supply-progress" max="100" aria-label="Tiến độ khai thác"></progress><div class="supply-actions"><button id="supply-primary"></button><button id="supply-dispatch">Gửi lô sớm</button></div>`;
    document.body.append(this.root);
    this.status = this.root.querySelector('#supply-status')!;
    this.detail = this.root.querySelector('#supply-detail')!;
    this.primary = this.root.querySelector('#supply-primary')!;
    this.dispatch = this.root.querySelector('#supply-dispatch')!;
    this.progress = this.root.querySelector('#supply-progress')!;
    this.primary.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.mode !== 'assist') return;
      e.preventDefault();
      this.primary.focus();
      this.primary.setPointerCapture(e.pointerId);
      this.held = this.selected;
      this.tapUntil = this.sim.time + 0.2;
    });
    this.primary.addEventListener('pointerup', () => {
      this.held = -1;
    });
    this.primary.addEventListener('pointercancel', () => this.cancel());
    this.primary.addEventListener('lostpointercapture', () => {
      if (this.held >= 0) this.cancel();
    });
    this.primary.addEventListener('blur', () => this.cancel());
    this.primary.addEventListener('click', () => {
      if (this.mode === 'bench') this.actions.openBench();
      else if (this.mode === 'load') this.sim.refinery.loadBatch(this.sim);
      else if (this.mode === 'locate') {
        const h = this.sim.harvesters.find((h) => h.id === this.selected);
        if (h) {
          this.focused = h.id;
          this.actions.locate(h);
        }
      }
    });
    this.dispatch.addEventListener('click', () => {
      if (this.actions.canDispatch(this.selected)) this.actions.dispatch(this.selected);
      this.cancel();
    });
    addEventListener('keydown', (e) => {
      if (
        e.repeat ||
        this.root.hidden ||
        this.mode !== 'assist' ||
        document.querySelector('dialog[open]')
      )
        return;
      const focused = e.target === this.primary && ['Space', 'Enter'].includes(e.code);
      const shortcut =
        e.code === 'KeyH' &&
        !(
          e.target instanceof HTMLElement &&
          e.target.closest('input,textarea,select,[contenteditable="true"]')
        );
      if (focused || shortcut) {
        e.preventDefault();
        this.held = this.selected;
      }
    });
    addEventListener('keyup', (e) => {
      if (['KeyH', 'Space', 'Enter'].includes(e.code)) this.cancel();
    });
    addEventListener('blur', () => this.cancel());
    document.addEventListener('visibilitychange', () => this.cancel());
    addEventListener('resize', () => this.positionAboveFooter());
    new ResizeObserver(() => this.positionAboveFooter()).observe(document.querySelector('footer')!);
  }
  cancel(): void {
    this.actions.stop();
    this.held = -1;
    this.tapUntil = 0;
    this.primary?.classList.remove('assisting');
  }
  tick(dt: number): void {
    if (
      this.root.hidden ||
      this.actions.station() ||
      document.hidden ||
      document.querySelector('dialog[open]')
    ) {
      this.cancel();
      return;
    }
    const id = this.held >= 0 ? this.held : this.sim.time < this.tapUntil ? this.selected : -1;
    const active = id >= 0 && this.actions.canAssist(id);
    if (active) this.actions.assist(id, dt);
    else if (id >= 0) this.cancel();
    this.primary.classList.toggle('assisting', active);
  }
  private positionAboveFooter(): void {
    if (this.actions.station()) return;
    const footer = document.querySelector('footer')!.getBoundingClientRect();
    const header = document.querySelector('header')!.getBoundingClientRect();
    const defense = document.querySelector<HTMLElement>('#defense-dock');
    const topBoundary =
      defense && !defense.hidden
        ? Math.max(header.bottom, defense.getBoundingClientRect().bottom)
        : header.bottom;
    // Footer wraps differently with viewport size, font zoom and translated labels.
    // Measure its actual top, never assume a fixed footer height.
    this.root.style.setProperty(
      '--supply-bottom',
      Math.max(8, innerHeight - footer.top + 8) + 'px',
    );
    this.root.style.setProperty(
      '--supply-max-height',
      Math.max(88, footer.top - topBoundary - 16) + 'px',
    );
  }
  update(): void {
    const s = this.sim,
      r = s.refinery,
      station = this.actions.station();
    const ready = [...r.active].some((a, i) => a === 1 && r.drop[i] <= 3);
    const available = ready || s.hopper.count > 0;
    const h =
      s.harvesters.find(
        (h) =>
          h.id === this.focused && (this.actions.canAssist(h.id) || this.actions.canDispatch(h.id)),
      ) ??
      s.harvesters.find((h) => this.actions.canAssist(h.id)) ??
      s.harvesters.find((h) => this.actions.canDispatch(h.id)) ??
      s.harvesters.find((h) => h.state === 'RETURNING') ??
      s.harvesters.find((h) => h.state !== 'IDLE');
    if (this.selected !== (h?.id ?? -1)) this.cancel();
    this.selected = h?.id ?? -1;
    let title = '',
      text = '',
      label = '',
      mode = '';
    if (available) {
      title = ready ? 'Có đá trên bàn' : 'Kho đã có nguyên liệu';
      text =
        r.autoRate > 0
          ? 'Máy vẫn tự xử lý. Đập tay là lựa chọn để hoàn thành nhanh hơn.'
          : 'Nạp bằng E hoặc chạm khay, rồi đập đá. Lõi tự vào khay.';
      if (!station) {
        mode = 'bench';
        label = 'Về bàn tinh luyện';
      } else if (!ready && s.hopper.count) {
        mode = 'load';
        label = 'Nạp đá lên bàn';
      }
    } else if (r.count > 0) {
      title = 'Đang đưa khoáng vào vị trí';
      text = 'Đá đang rơi hoặc lõi đang vào khay. Không cần thao tác thêm.';
    } else if (s.fleetRetreat) {
      title = 'Đội đang rút/ở trạm chính';
      text =
        'Đào đã dừng; cờ cũ vẫn được giữ. Chọn Tiếp tục ra ngoài ở thanh Phòng thủ khi muốn quay lại. Relay không phải nơi trú an toàn.';
    } else if (s.harvesters.every((machine) => machine.recoveryRemaining > 0)) {
      title = 'Máy đang phục hồi tại trạm chính';
      text =
        'Đội sẽ tự hoạt động lại sau phục hồi; không phải mua lại máy. Hàng đã mất không được hoàn lại.';
    } else if (h) {
      const name = 'Máy ' + String(h.id + 1).padStart(2, '0');
      title = 'Bàn trống · đang chờ nguyên liệu';
      if (this.actions.canAssist(h.id)) {
        text =
          name +
          (h.state === 'MINING'
            ? ' đang khai thác.'
            : h.state === 'RETURNING'
              ? ' đang mang ' + h.count + ' khoáng về.'
              : h.state === 'PICKUP'
                ? ' đang nhặt khoáng.'
                : ' đang tới điểm đào.') +
          (station
            ? ' Có thể tới bản đồ để hỗ trợ; máy vẫn tự chạy.'
            : ' Giữ nút/H để hỗ trợ, hoặc chạm một nhịp. Máy vẫn tự chạy.');
        mode = station ? 'locate' : 'assist';
        label = station ? 'Đến hỗ trợ máy' : 'Giữ để hỗ trợ · H';
      } else if (h.state === 'RETURNING')
        text = name + ' đang mang ' + h.count + ' khoáng về. Hàng sẽ tự nạp khi tới trạm.';
      else if (h.state === 'PICKUP') text = name + ' đang nhặt khoáng đã tách.';
      else if (h.state === 'MOVING_TO_TILE')
        text = name + ' đang tới điểm đào. Chưa có đá để xử lý ở bàn.';
      else text = name + ' đang tìm tuyến khai thác hợp lệ.';
      text += ' Thiếu hàng: ưu tiên khoang máy/động cơ/thêm máy, không tăng búa.';
    } else {
      title = s.grid.remaining ? 'Chưa có tuyến khai thác' : 'Đã xử lý hết khoáng';
      text = s.grid.remaining
        ? 'Về bản đồ để chọn tuyến phù hợp với sức chứa máy.'
        : 'Không cần thao tác thêm.';
    }
    this.mode = mode;
    this.root.classList.toggle('at-bench', station);
    const host = station ? document.querySelector('.station-bottom')! : document.body;
    if (this.root.parentElement !== host) host.append(this.root);
    const overlayOpen =
      document.body.classList.contains('defense-panel-open') ||
      (innerWidth <= 1100 && !!document.querySelector('.fleet-panel:not([hidden])')) ||
      (innerWidth <= 850 && !!document.querySelector('.upgrade-drawer:not([hidden])'));
    this.root.hidden =
      !station && (s.pirates.active || overlayOpen || (this.focused < 0 && available));
    if (this.root.hidden) this.cancel();
    if (title !== this.lastAnnouncement) {
      this.status.textContent = title;
      this.lastAnnouncement = title;
    }
    if (s.starterCollectorCalibrated)
      text += ' Khởi động: đào +60%, bay +35%; hết khi có 2 máy (khác hỗ trợ tay).';
    this.detail.textContent = text;
    this.primary.hidden = !mode;
    this.primary.textContent = label;
    this.dispatch.hidden = !h || !this.actions.canDispatch(h.id);
    this.dispatch.title = 'Đưa hàng hiện có về sớm; máy tự tiếp tục chuyến sau.';
    this.progress.hidden = !h || h.state !== 'MINING' || h.target < 0;
    if (!this.progress.hidden && h) {
      const percent = Math.round(
        100 * (1 - s.grid.hp[h.target] / Math.max(1, s.grid.maxHp[h.target])),
      );
      this.progress.value = percent;
      this.progress.setAttribute('aria-valuetext', percent + '%');
    }
    const help = document.getElementById('bench-help');
    if (help) {
      help.textContent = text;
      help.hidden = station;
    }
    this.positionAboveFooter();
    if (mode !== 'assist') this.cancel();
  }
}
