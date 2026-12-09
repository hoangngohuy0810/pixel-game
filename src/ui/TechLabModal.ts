import type { Simulation } from '../core/Simulation.ts';
export class TechLabModal {
  readonly sim: Simulation;
  readonly dialog: HTMLDialogElement;
  constructor(sim: Simulation) {
    this.sim = sim;
    document
      .querySelector('#app')!
      .insertAdjacentHTML(
        'beforeend',
        `<dialog id="tech-lab"><div class="panel-heading"><div><small>PURE CORE RESEARCH</small><h2>Phòng công nghệ</h2></div><button id="close-tech" aria-label="Đóng phòng công nghệ">×</button></div><p class="tech-intro">Tách Heavy Core để thu Lõi Tinh Khiết.<br>Lượt này có ${sim.techCost(0) + sim.techCost(1)} Lõi, bằng tổng chi phí mở cả hai công nghệ.</p><button data-tech="0" class="tech-card"><span class="tech-symbol">⌁</span><span><b>Con trỏ từ tính</b><small>Mở rộng vùng hút Zero-G quanh con trỏ và gây sát thương phụ lên vỏ bụi.</small></span><strong>${sim.techCost(0)}<small>LÕI</small></strong></button><button data-tech="1" class="tech-card"><span class="tech-symbol">⚑</span><span><b>Trạm tiếp vận</b><small>Biến cờ mục tiêu thành điểm nộp hàng. Máy không cần bay về trạm chính.</small></span><strong>${sim.techCost(1)}<small>LÕI</small></strong></button><div class="tech-balance">LÕI KHẢ DỤNG <b id="lab-cores">0</b></div></dialog>`,
      );
    this.dialog = document.querySelector('#tech-lab')!;
    const open = document.querySelector<HTMLButtonElement>('#open-tech')!;
    open.disabled = false;
    open.querySelector('span')!.textContent = '2 CÔNG NGHỆ';
    open.addEventListener('click', () => {
      this.update();
      this.dialog.showModal();
    });
    document.querySelector('#close-tech')!.addEventListener('click', () => this.dialog.close());
    this.dialog.addEventListener('click', (e) => {
      if (e.target === this.dialog) this.dialog.close();
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tech]');
      if (b) {
        this.sim.unlockTech(Number(b.dataset.tech));
        this.update();
      }
    });
  }
  update(): void {
    document.querySelector('#lab-cores')!.textContent = String(this.sim.cores);
    for (const b of this.dialog.querySelectorAll<HTMLButtonElement>('[data-tech]')) {
      const id = Number(b.dataset.tech),
        unlocked = id === 0 ? this.sim.magnet : this.sim.relay;
      const cost = this.sim.techCost(id);
      b.disabled = unlocked || this.sim.cores < cost;
      b.classList.toggle('unlocked', unlocked);
      b.querySelector('strong')!.innerHTML = unlocked ? 'ĐÃ MỞ' : cost + '<small>LÕI</small>';
    }
  }
}
