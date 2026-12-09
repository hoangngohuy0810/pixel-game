import { lossSummary } from './DefensePresentation.ts';
import type { Simulation } from '../core/Simulation.ts';
import { SAVE_KEY } from '../core/SaveManager.ts';
export function formatTime(seconds: number): string {
  return (
    Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0') +
    ':' +
    Math.floor(seconds % 60)
      .toString()
      .padStart(2, '0')
  );
}
export class CompletionModal {
  readonly sim: Simulation;
  readonly dialog: HTMLDialogElement;
  shown = false;
  onRestart: () => void = () => {};
  constructor(sim: Simulation) {
    this.sim = sim;
    document
      .querySelector('#app')!
      .insertAdjacentHTML(
        'beforeend',
        `<dialog id="completion"><small class="complete-code">MISSION 01 / SURFACE CLEARED</small><div class="complete-icon">✦</div><h1>Lớp vỏ đã lùi.<br>Lõi sáng đã lên.</h1><p>Bạn đã khai thác xong lục địa khoáng.</p><div class="result-grid"><div><small>DIỆN TÍCH</small><b>100.0%</b></div><div><small>THỜI GIAN</small><b id="result-time"></b></div><div><small>ĐÃ TINH LUYỆN</small><b id="result-refined"></b></div><div><small>ĐỘI MÁY</small><b id="result-fleet"></b></div></div><p id="pending-refine"></p><p id="completion-loss"></p><button id="continue-refining" class="primary">TIẾP TỤC TINH LUYỆN</button><button class="restart">CHƠI LẠI</button></dialog>`,
      );
    this.dialog = document.querySelector('#completion')!;
    document
      .querySelector('#continue-refining')!
      .addEventListener('click', () => this.dialog.close());
    document.addEventListener('click', (e) => {
      if (
        (e.target as HTMLElement).closest('.restart') &&
        confirm('Bắt đầu lại? Tiến trình hiện tại sẽ được xóa.')
      ) {
        this.onRestart();
        localStorage.removeItem(SAVE_KEY);
        location.reload();
      }
    });
  }
  update(): void {
    const s = this.sim;
    if (!s.completedAt) return;
    document.querySelector('#result-time')!.textContent = formatTime(s.completedAt);
    document.querySelector('#result-refined')!.textContent = s.refined.toLocaleString('vi');
    document.querySelector('#result-fleet')!.textContent = String(s.harvesters.length);
    document.querySelector('#completion-loss')!.textContent = lossSummary(s);
    const pending = s.pendingResources;
    document.querySelector('#pending-refine')!.textContent = pending
      ? pending + ' khoáng vật đang trên đường hoặc chờ tinh luyện.'
      : 'Mọi khoáng vật đã được tinh luyện.';
    if (!this.shown) {
      this.shown = true;
      this.dialog.showModal();
    }
  }
}
