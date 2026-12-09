import type { Simulation } from '../core/Simulation.ts';
import { BenchProjection } from './BenchProjection.ts';
import { createStationArtwork, polygon } from './StationArtwork.ts';
import { drawMiningHammer } from './MiningHammer.ts';
import { RefineryFeedback } from './RefineryFeedback.ts';
import { VALUE } from '../world/PlanetGrid.ts';
import { GeodeArtwork } from './GeodeArtwork.ts';

export class RefineryView {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly sim: Simulation;
  readonly projection = new BenchProjection();
  readonly minerals = new GeodeArtwork();
  readonly planet: CanvasImageSource | undefined;
  private background: OffscreenCanvas;
  readonly feedback = new RefineryFeedback();
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  open = false;
  pointer = false;
  lastX = -1;
  lastY = -1;
  hoverX = -1;
  hoverY = -1;
  private manualContact = { x: 240, y: 290 };
  constructor(canvas: HTMLCanvasElement, sim: Simulation, planet?: CanvasImageSource) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.sim = sim;
    this.planet = planet;
    this.background = createStationArtwork(this.projection);
    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * this.projection.width,
        y: ((e.clientY - r.top) / r.height) * this.projection.height,
      };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const p = point(e);
      this.hoverX = p.x;
      this.hoverY = p.y;
      if (this.overSupply(p.x, p.y)) {
        sim.refinery.loadBatch(sim);
        return;
      }
      this.pointer = true;
      this.lastX = p.x;
      this.lastY = p.y;
      canvas.setPointerCapture(e.pointerId);
      const i = this.nearestOre(p.x, p.y);
      if (i >= 0 && sim.refinery.strike(sim, i))
        this.manualContact = { x: sim.refinery.impactX, y: sim.refinery.impactY };
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = point(e);
      this.hoverX = p.x;
      this.hoverY = p.y;
      if (this.pointer && this.lastX >= 0) {
        const a = this.projection;
        const hits = sim.refinery.swipe(
          sim,
          a.unprojectX(this.lastX, this.lastY),
          a.unprojectY(this.lastY),
          a.unprojectX(p.x, p.y),
          a.unprojectY(p.y),
        );
        if (hits) this.manualContact = { x: sim.refinery.impactX, y: sim.refinery.impactY };
      }
      this.lastX = p.x;
      this.lastY = p.y;
    });
    canvas.addEventListener('pointerleave', () => {
      if (!this.pointer) {
        this.lastX = -1;
        this.lastY = -1;
        this.hoverX = -1;
        this.hoverY = -1;
      }
    });
    canvas.addEventListener('pointerup', () => {
      this.pointer = false;
      this.lastX = -1;
    });
    canvas.addEventListener('pointercancel', () => {
      this.pointer = false;
      this.lastX = -1;
    });
  }
  get width(): number {
    return this.projection.width;
  }
  get height(): number {
    return this.projection.height;
  }
  fit(): void {
    const parent = this.canvas.parentElement!;
    if (parent.clientWidth < 1 || parent.clientHeight < 1) return;
    const portrait = parent.clientWidth < 600;
    const w = portrait
      ? 400
      : Math.max(640, Math.round((parent.clientWidth / parent.clientHeight) * 480));
    const h = portrait
      ? Math.max(560, Math.round((parent.clientHeight / parent.clientWidth) * 400))
      : 480;
    if (this.projection.width !== w || this.projection.height !== h) {
      this.projection.width = w;
      this.projection.height = h;
      this.background = createStationArtwork(this.projection);
    }
    if (this.canvas.width !== w * 2 || this.canvas.height !== h * 2) {
      this.canvas.width = w * 2;
      this.canvas.height = h * 2;
      this.ctx.imageSmoothingEnabled = false;
    }
    const scale = Math.min(parent.clientWidth / w, parent.clientHeight / h);
    this.canvas.style.width = w * scale + 'px';
    this.canvas.style.height = h * scale + 'px';
  }
  pointFor(i: number): { x: number; y: number } {
    const r = this.sim.refinery,
      p = this.projection;
    return { x: p.projectX(r.x[i], r.y[i]), y: p.projectY(r.y[i]) - r.drop[i] * 0.65 };
  }
  private nearestOre(x: number, y: number): number {
    let best = -1,
      distance = Infinity;
    const r = this.sim.refinery,
      p = this.projection;
    for (let i = 0; i < 6; i++)
      if (r.active[i] === 1 && r.drop[i] <= 3) {
        const d = Math.hypot(x - p.projectX(r.x[i], r.y[i]), y - p.projectY(r.y[i]));
        if (d < 35 + r.radius * 0.3 && d < distance) {
          best = i;
          distance = d;
        }
      }
    return best;
  }
  private overSupply(x: number, y: number): boolean {
    const p = this.projection;
    return x >= 4 && x < p.width * 0.2 && y > p.back - 16 && y < p.back + 75;
  }
  private drawBins(): void {
    const c = this.ctx,
      p = this.projection,
      s = this.sim,
      x = p.width * 0.085,
      y = p.back + 23;
    polygon(c, [x - 29, y - 18, x + 28, y - 18, x + 34, y + 24, x - 34, y + 24], '#12212a');
    polygon(c, [x - 25, y - 16, x + 24, y - 16, x + 29, y + 13, x - 29, y + 13], '#364a50');
    for (let i = 0; i < Math.min(6, s.hopper.count); i++) {
      const type = s.hopper.items[(s.hopper.head + i) % 150];
      c.drawImage(
        this.minerals.shells[type - 1][i][0],
        Math.round(x - 22 + (i % 3) * 13),
        Math.round(y - 30 + Math.floor(i / 3) * 10),
        29,
        29,
      );
    }
    polygon(c, [x - 34, y + 14, x + 34, y + 14, x + 31, y + 31, x - 31, y + 31], '#496168');
    c.fillStyle = '#8d9b91';
    c.fillRect(Math.round(x - 32), Math.round(y + 14), 64, 2);
    c.fillStyle = '#bdad80';
    c.font = '7px monospace';
    c.fillText('THÔ / ' + s.hopper.count, Math.round(x - 23), Math.round(y + 26));
    if (this.overSupply(this.hoverX, this.hoverY) && s.hopper.count) {
      c.strokeStyle = '#e5c380';
      c.lineWidth = 1;
      c.strokeRect(Math.round(x - 35), Math.round(y - 20), 70, 53);
    }
    const tx = p.width * 0.905,
      ty = p.back + p.depth - 27;
    polygon(c, [tx - 31, ty - 18, tx + 30, ty - 18, tx + 35, ty + 12, tx - 35, ty + 12], '#152c32');
    polygon(c, [tx - 26, ty - 14, tx + 25, ty - 14, tx + 28, ty + 7, tx - 28, ty + 7], '#355954');
    polygon(c, [tx - 35, ty + 12, tx + 35, ty + 12, tx + 30, ty + 25, tx - 30, ty + 25], '#8d855d');
    c.fillStyle = '#c8bd87';
    c.fillRect(Math.round(tx - 33), Math.round(ty + 12), 66, 2);
    c.fillStyle = '#dbc98e';
    c.font = '7px monospace';
    c.fillText('LÕI ĐÃ TÁCH', Math.round(tx - 25), Math.round(ty + 23));
    for (let i = 0; i < Math.min(4, s.refined); i++)
      c.drawImage(
        this.minerals.cores[i % 5],
        Math.round(tx - 19 + i * 9),
        Math.round(ty - 8 - (i % 2) * 3),
        18,
        18,
      );
  }
  private drawAutomation(): void {
    const c = this.ctx,
      p = this.projection,
      r = this.sim.refinery;
    if (r.autoRate <= 0) return;
    const bx = p.width * 0.87,
      by = p.back - 18;
    const x = r.laser > 0 ? p.projectX(r.laserX, r.laserY) : bx - 35,
      y = r.laser > 0 ? p.projectY(r.laserY) : by + 51;
    polygon(c, [bx - 19, by - 26, bx + 19, by - 26, bx + 23, by + 12, bx - 23, by + 12], '#263b44');
    c.fillStyle = '#84978e';
    c.fillRect(Math.round(bx - 17), Math.round(by - 26), 34, 4);
    polygon(c, [bx - 9, by, x - 9, y - 39, x + 7, y - 38, bx + 10, by + 4], '#627c7d');
    polygon(c, [bx - 4, by, x - 4, y - 37, x + 3, y - 37, bx + 4, by + 2], '#a3b5a6');
    polygon(c, [x - 14, y - 41, x + 14, y - 41, x + 17, y - 23, x - 17, y - 23], '#354d55');
    c.fillStyle = '#c2a76e';
    c.fillRect(Math.round(x - 10), Math.round(y - 40), 20, 4);
    c.fillStyle = r.laser > 0 ? '#e5fcce' : '#3f9a94';
    c.fillRect(Math.round(x - 7), Math.round(y - 25), 14, 3);
    if (r.laser > 0) {
      c.globalAlpha = r.laser / 0.15;
      c.fillStyle = '#b5ffed';
      c.fillRect(Math.round(x - 1), Math.round(y - 22), 2, 23);
      c.globalAlpha = 1;
    }
  }
  /** Presentation only. Deposit is emitted after the simulation credits the wallet. */
  onFeedback(name: string, value: number): void {
    const s = this.sim,
      r = s.refinery;
    if (name === 'crack' || name === 'crystal')
      this.feedback.impact(s.time, r.impactX, r.impactY, name === 'crystal');
    if (name === 'deposit') this.feedback.deposit(s.time, VALUE[value] * r.efficiency);
  }
  private drawHammer(): void {
    const p = this.projection,
      r = this.sim.refinery;
    const age = this.sim.time - r.manualImpactAt;
    const striking = age >= 0 && age < 0.24;
    const recoil = this.reducedMotion.matches ? 0 : Math.sin(Math.min(1, age / 0.24) * Math.PI);
    const x = striking
      ? p.projectX(this.manualContact.x, this.manualContact.y) + recoil * 11
      : p.width * (p.width < 500 ? 0.7 : 0.79);
    const y = striking
      ? p.projectY(this.manualContact.y) - recoil * 15
      : p.height * (p.width < 500 ? 0.76 : 0.78);
    drawMiningHammer(this.ctx, x, y, striking ? -recoil * 0.22 : -0.35, p.width < 500 ? 0.8 : 1);
  }
  private drawFeedback(): void {
    const c = this.ctx,
      p = this.projection,
      now = this.sim.time;
    for (const hit of this.feedback.hits) {
      const age = now - hit.at;
      if (age < 0 || age > 0.18) continue;
      const x = p.projectX(hit.x, hit.y),
        y = p.projectY(hit.y);
      const size = hit.broken ? 15 : 7;
      c.globalAlpha = 1 - age / 0.18;
      c.strokeStyle = hit.broken ? '#ffe4a5' : '#c7d2c1';
      c.lineWidth = hit.broken ? 2 : 1;
      for (let n = 0; n < (hit.broken ? 6 : 4); n++) {
        const angle = (n * Math.PI * 2) / (hit.broken ? 6 : 4);
        c.beginPath();
        c.moveTo(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4);
        c.lineTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    const age = now - this.feedback.depositAt;
    if (age >= 0 && age < 0.8) {
      const x = p.width * 0.905,
        y = p.back + p.depth - 27;
      c.strokeStyle = '#f5d888';
      c.globalAlpha = Math.max(0, 1 - age / 0.8);
      c.lineWidth = 2;
      c.strokeRect(Math.round(x - 34), Math.round(y - 19), 68, 34);
      c.globalAlpha = 1;
      c.fillStyle = '#ffe2a0';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText('+' + Number(this.feedback.depositAmount.toFixed(2)) + ' BỤI', x, y - 27);
      c.textAlign = 'start';
    }
  }
  draw(): void {
    if (!this.open) return;
    const c = this.ctx,
      p = this.projection,
      s = this.sim,
      r = s.refinery,
      w = p.width,
      h = p.height;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, w, h);
    c.save();
    c.drawImage(this.background, 0, 0);
    if (this.planet) {
      const ww = w < 500 ? 112 : 144,
        wh = Math.min(96, p.back - 100);
      c.save();
      c.beginPath();
      c.rect(w / 2 - ww / 2 + 7, p.windowY + 6, ww - 14, wh - 12);
      c.clip();
      c.drawImage(
        this.planet,
        Math.round(w / 2 - 33),
        Math.round(p.windowY + 2 + wh / 2 - 33),
        66,
        66,
      );
      c.fillStyle = '#7197b512';
      c.fillRect(w / 2 - ww / 2 + 7, p.windowY + 6, ww - 14, wh - 12);
      c.restore();
    }
    this.drawBins();
    for (let i = 0; i < 6; i++)
      if (r.active[i]) {
        const px = p.projectX(r.x[i], r.y[i]),
          floor = p.projectY(r.y[i]),
          v = (r.y[i] - 220) / 220,
          size = Math.round(57 + v * 12);
        c.fillStyle = '#071a216e';
        c.beginPath();
        c.ellipse(
          Math.round(px),
          Math.round(floor + 12),
          Math.round(size * 0.38),
          Math.round(size * 0.1),
          0,
          0,
          Math.PI * 2,
        );
        c.fill();
        if (r.active[i] === 2) {
          // Brief reveal at contact, then travel; arrival remains the existing 0.3s credit.
          const t = Math.max(0, Math.min(1, (r.coreTime[i] - 0.05) / 0.25)),
            tx = w * 0.905,
            ty = p.back + p.depth - 30;
          const x = px + (tx - px) * t,
            y =
              floor +
              (ty - floor) * t -
              Math.sin(t * Math.PI) * (this.reducedMotion.matches ? 0 : 22);
          c.drawImage(
            this.minerals.cores[r.type[i] - 1],
            Math.round(x - 14),
            Math.round(y - 14),
            28,
            28,
          );
        } else {
          const damage = Math.min(2, (r.type[i] === 1 ? 2 : 3) - r.hp[i]),
            hit = this.feedback.hits.find((hit) => hit.x === r.x[i] && hit.y === r.y[i]),
            age = hit ? s.time - hit.at : 1,
            recoil =
              !this.reducedMotion.matches && age >= 0 && age < 0.12
                ? Math.sin((age / 0.12) * Math.PI) * 2
                : 0,
            y = floor - r.drop[i] * 0.65 + recoil;
          c.drawImage(
            this.minerals.shells[r.type[i] - 1][i][damage],
            Math.round(px - size / 2),
            Math.round(y - size / 2),
            size,
            size,
          );
        }
      }
    const d = r.debris;
    for (let i = 0; i < d.capacity; i++)
      if (d.active[i] && !this.reducedMotion.matches) {
        c.globalAlpha = Math.min(1, d.life[i] * 2);
        c.fillStyle = i % 3 ? '#8e9786' : '#c6b897';
        c.fillRect(
          Math.round(p.projectX(d.x[i], d.y[i])),
          Math.round(p.projectY(d.y[i])),
          2 + (i % 2),
          2,
        );
      }
    c.globalAlpha = 1;
    this.drawAutomation();
    this.drawHammer();
    this.drawFeedback();
    c.restore();
    const selected = this.nearestOre(this.hoverX, this.hoverY);
    if (selected >= 0) {
      const x = p.projectX(r.x[selected], r.y[selected]),
        y = p.projectY(r.y[selected]);
      c.strokeStyle = '#d6c89a';
      c.lineWidth = 1;
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const px = Math.round(x + sx * 30),
          py = Math.round(y + sy * 25);
        c.beginPath();
        c.moveTo(px - sx * 5, py);
        c.lineTo(px, py);
        c.lineTo(px, py - sy * 5);
        c.stroke();
      }
    }
  }
}
