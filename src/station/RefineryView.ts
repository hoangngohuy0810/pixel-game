import type { Simulation } from '../core/Simulation.ts';
export class RefineryView {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly sim: Simulation;
  open = false;
  lastX = -1;
  lastY = -1;
  pointer = false;
  constructor(canvas: HTMLCanvasElement, sim: Simulation) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.sim = sim;
    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * 480,
        y: ((e.clientY - r.top) / r.height) * 520,
      };
    };
    canvas.addEventListener('pointerdown', (e) => {
      const p = point(e);
      this.lastX = p.x;
      this.lastY = p.y;
      this.pointer = true;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = point(e);
      if (this.lastX >= 0) this.sim.refinery.swipe(this.sim, this.lastX, this.lastY, p.x, p.y);
      this.lastX = p.x;
      this.lastY = p.y;
    });
    canvas.addEventListener('pointerleave', () => {
      if (!this.pointer) {
        this.lastX = -1;
        this.lastY = -1;
      }
    });
    canvas.addEventListener('pointerup', () => {
      this.pointer = false;
    });
    canvas.addEventListener('pointercancel', () => {
      this.pointer = false;
      this.lastX = -1;
    });
  }
  fit(): void {
    const parent = this.canvas.parentElement!;
    const w = Math.max(1, Math.min(parent.clientWidth, (parent.clientHeight * 480) / 520));
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = (w * 520) / 480 + 'px';
  }
  draw(): void {
    if (!this.open) return;
    const c = this.ctx,
      s = this.sim,
      r = s.refinery;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.fillStyle = '#0c1019';
    c.fillRect(0, 0, 480, 520);
    c.save();
    if (r.shake > 0) c.translate(Math.sin(s.time * 91) * 2, Math.cos(s.time * 83) * 2);
    // Recessed chamber, ribbed bulkheads, hopper chute and a hanging laser gantry.
    c.fillStyle = '#151e2a';
    c.fillRect(22, 36, 436, 362);
    c.fillStyle = '#202f3d';
    for (let x = 30; x < 460; x += 48) c.fillRect(x, 38, 3, 355);
    c.fillStyle = '#263748';
    c.fillRect(12, 18, 456, 15);
    c.fillStyle = '#657888';
    c.fillRect(16, 18, 448, 3);
    c.fillStyle = '#334351';
    c.fillRect(210, 32, 60, 42);
    c.fillStyle = '#090e17';
    c.fillRect(225, 64, 30, 17);
    c.fillStyle = '#38bdf8';
    c.fillRect(231, 72, 18, 4);
    c.fillStyle = '#fbbf24';
    c.font = '10px monospace';
    c.fillText('RAW IN', 28, 24);
    c.fillStyle = '#637e93';
    c.fillText('AUTO CRUSHER / ONLINE', 275, 24);
    c.fillStyle = '#253847';
    c.fillRect(27, 346, 426, 15);
    c.fillStyle = '#7b91a0';
    c.fillRect(27, 346, 426, 3);
    c.fillStyle = '#111923';
    c.fillRect(38, 361, 12, 52);
    c.fillRect(427, 361, 12, 52);
    for (let x = 30; x < 450; x += 16) {
      c.fillStyle = '#121b26';
      c.fillRect(x, 354, 9, 4);
    }
    c.strokeStyle = '#334a5a';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(60, 397);
    c.lineTo(380, 448);
    c.lineTo(430, 448);
    c.stroke();
    c.fillStyle = '#1d3440';
    c.beginPath();
    c.moveTo(365, 436);
    c.lineTo(454, 436);
    c.lineTo(430, 468);
    c.lineTo(390, 468);
    c.fill();
    c.fillStyle = '#38bdf8';
    c.fillRect(389, 468, 42, 3);
    c.fillStyle = '#8ec5d8';
    c.font = '9px monospace';
    c.fillText('ENERGY DUST', 340, 494);
    for (let i = 0; i < 6; i++)
      if (r.active[i]) {
        const type = r.type[i],
          color =
            type === 3 ? '#c393ff' : type === 4 ? '#76f9ff' : type === 5 ? '#ffe18b' : '#fbbf24';
        let x = r.x[i],
          y = r.y[i];
        if (r.active[i] === 2) {
          const t = Math.min(1, r.coreTime[i] / 0.3);
          x += (410 - x) * t;
          y += (449 - y) * t;
          c.fillStyle = color;
          c.fillRect(x - 6, y - 6, 12, 12);
          c.fillStyle = '#fff4d1';
          c.fillRect(x - 2, y - 3, 4, 4);
          continue;
        }
        c.save();
        c.translate(Math.round(x), Math.round(y));
        c.fillStyle = '#1b2632';
        c.fillRect(-18, -12, 36, 27);
        c.fillRect(-13, -19, 26, 38);
        c.fillStyle = '#50606d';
        c.fillRect(-16, -10, 32, 23);
        c.fillRect(-11, -17, 22, 33);
        c.fillStyle = '#7c8c95';
        c.fillRect(-11, -17, 20, 4);
        c.fillRect(-16, -10, 5, 19);
        c.fillStyle = '#384957';
        c.fillRect(4, -6, 12, 18);
        c.fillStyle = color;
        c.fillRect(-5, -5, 9, 9);
        if (r.hp[i] < (type === 1 ? 2 : 3)) {
          c.strokeStyle = color;
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(-13, -13);
          c.lineTo(-3, -4);
          c.lineTo(-7, 4);
          c.lineTo(9, 14);
          c.stroke();
        }
        c.restore();
      }
    const debris = r.debris;
    for (let i = 0; i < debris.capacity; i++)
      if (debris.active[i]) {
        c.globalAlpha = Math.min(1, debris.life[i] * 2);
        c.fillStyle = '#9ba7af';
        c.fillRect(Math.round(debris.x[i]), Math.round(debris.y[i]), 3, 3);
      }
    c.globalAlpha = 1;
    if (r.laser > 0) {
      c.globalAlpha = r.laser / 0.15;
      c.fillStyle = '#64deff';
      c.fillRect(r.laserX - 1, 80, 2, 255);
      c.fillStyle = '#e9ffff';
      c.fillRect(r.laserX - 5, 316, 10, 10);
      c.globalAlpha = 1;
    }
    if (r.shake > 0) {
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? '#89949c' : '#d6a665';
        const a = i * 2.4,
          d = (0.2 - r.shake) * 130;
        c.fillRect(r.laserX + Math.cos(a) * d, 325 + Math.sin(a) * d, 3, 3);
      }
    }
    c.restore();
    c.fillStyle = '#8297a8';
    c.font = '10px monospace';
    c.fillText('VUỐT QUA GEODE ĐỂ TÁCH VỎ', 26, 475);
    c.fillStyle = r.combo >= 7 ? '#fbbf24' : '#38bdf8';
    c.font = 'bold 18px monospace';
    c.fillText('COMBO ' + r.combo, 26, 501);
    if (s.overload > 0) {
      c.fillStyle = '#fbbf24';
      c.font = '10px monospace';
      c.fillText('QUÁ TẢI +50% · ' + Math.ceil(s.overload) + 's', 230, 501);
    }
  }
}
