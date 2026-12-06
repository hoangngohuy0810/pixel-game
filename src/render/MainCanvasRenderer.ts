import type { Simulation } from '../core/Simulation.ts';
import { OffscreenPlanetBuffer } from './OffscreenPlanetBuffer.ts';
import { Camera2D } from './Camera2D.ts';
export class MainCanvasRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly buffer = new OffscreenPlanetBuffer();
  readonly camera = new Camera2D();
  readonly fog = new OffscreenCanvas(512, 512);
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    this.camera.zoom = this.camera.targetZoom =
      innerWidth < 700 ? 0.8 : Math.max(0.8, Math.min(1.2, (innerHeight - 240) / 512));
    const f = this.fog.getContext('2d')!;
    f.imageSmoothingEnabled = false;
    const g = f.createRadialGradient(256, 256, 125, 256, 256, 260);
    g.addColorStop(0, '#090a0f00');
    g.addColorStop(1, '#090a0f85');
    f.fillStyle = g;
    f.beginPath();
    f.arc(256, 256, 256, 0, Math.PI * 2);
    f.fill();
  }
  resize(): void {
    const dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.round(innerWidth * dpr);
    this.canvas.height = Math.round(innerHeight * dpr);
    this.camera.width = innerWidth;
    this.camera.height = innerHeight;
    this.ctx.imageSmoothingEnabled = false;
  }
  gridLines(size: number, alpha: number): void {
    if (alpha < 0.001) return;
    const c = this.ctx;
    c.globalAlpha = alpha;
    c.beginPath();
    for (let k = -256; k <= 256; k += size) {
      c.moveTo(k, -256);
      c.lineTo(k, 256);
      c.moveTo(-256, k);
      c.lineTo(256, k);
    }
    c.stroke();
  }
  draw(sim: Simulation): void {
    const c = this.ctx,
      cam = this.camera;
    c.setTransform(this.canvas.width / innerWidth, 0, 0, this.canvas.height / innerHeight, 0, 0);
    c.fillStyle = '#090a0f';
    c.fillRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < 130; i++) {
      const x = (i * 719 + 43) % innerWidth,
        y = (i * i * 53 + 61) % innerHeight;
      c.fillStyle = i % 8 === 0 ? '#647c91' : '#24303e';
      c.fillRect(x, y, i % 8 === 0 ? 2 : 1, i % 8 === 0 ? 2 : 1);
    }
    c.save();
    cam.apply(c);
    c.strokeStyle = '#1f2c3b';
    c.lineWidth = 1 / cam.zoom;
    c.setLineDash([3, 14]);
    c.beginPath();
    c.arc(0, 0, 270, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    this.buffer.flush(sim.grid);
    c.drawImage(this.buffer.canvas, -256, -256);
    const micro = Math.max(0, Math.min(1, (cam.zoom - 2.7) / 0.6)),
      macro = Math.max(0, Math.min(1, (1.7 - cam.zoom) / 0.4)),
      mid = 1 - Math.max(micro, macro);
    c.strokeStyle = '#d2e6f2';
    c.lineWidth = 1 / cam.zoom;
    c.save();
    c.beginPath();
    c.arc(0, 0, 256, 0, Math.PI * 2);
    c.clip();
    this.gridLines(8, micro * 0.17);
    this.gridLines(16, mid * 0.1);
    this.gridLines(32, macro * 0.07);
    c.restore();
    c.globalAlpha = 1;
    for (let b = 0; b < 256; b++)
      if (sim.macro.fading[b]) {
        c.globalAlpha = sim.macro.fading[b] / 0.35;
        c.fillStyle = '#090a0f';
        c.fillRect((b % 16) * 32 - 256, Math.floor(b / 16) * 32 - 256, 32, 32);
      }
    c.globalAlpha = 1;
    if (sim.fogRadius < 300) c.drawImage(this.fog, -256, -256);
    if (sim.beacon.active) {
      const b = sim.beacon;
      c.strokeStyle = sim.relay ? '#c49bfa' : '#38bdf8';
      c.lineWidth = 1 / cam.zoom;
      c.globalAlpha = 0.45;
      c.beginPath();
      c.arc(b.x, b.y, 12 + Math.sin(sim.time * 3) * 3, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = sim.relay ? '#c49bfa' : '#38bdf8';
      c.fillRect(b.x, b.y - 13, 1, 14);
      c.fillRect(b.x + 1, b.y - 13, 7, 5);
      if (sim.relay) {
        c.fillStyle = '#273a51';
        c.fillRect(b.x - 9, b.y + 2, 18, 4);
        c.fillStyle = '#c49bfa';
        c.fillRect(b.x - 7, b.y + 2, 3, 1);
        c.fillRect(b.x + 4, b.y + 2, 3, 1);
      }
    }
    // Pixel-built station: pressure hull, solar collectors, glass core, landing lights.
    c.fillStyle = '#0c1019';
    c.fillRect(-20, -16, 40, 34);
    c.fillStyle = '#62788b';
    c.fillRect(-18, -16, 36, 3);
    c.fillStyle = '#283548';
    c.fillRect(-18, -13, 36, 26);
    c.fillStyle = '#38bdf8';
    c.fillRect(-10, -8, 20, 13);
    c.fillStyle = '#d6f5ff';
    c.fillRect(-6, -6, 12, 6);
    c.fillStyle = '#fbbf24';
    c.fillRect(-13, 10, 5, 2);
    c.fillRect(8, 10, 5, 2);
    c.fillStyle = '#27465c';
    c.fillRect(-27, -11, 8, 19);
    c.fillRect(19, -11, 8, 19);
    c.fillStyle = '#437388';
    c.fillRect(-27, -11, 8, 1);
    c.fillRect(19, -11, 8, 1);
    const p = sim.debris;
    for (let i = 0; i < p.capacity; i++)
      if (p.active[i]) {
        c.globalAlpha = Math.min(1, p.life[i] * 2);
        c.fillStyle = p.kind[i] === 1 ? '#c8975c' : p.kind[i] === 3 ? '#b891ed' : '#a2b0bc';
        c.fillRect(Math.round(p.x[i]), Math.round(p.y[i]), 2, 2);
      }
    c.globalAlpha = 1;
    const o = sim.orbs;
    for (let i = 0; i < o.capacity; i++)
      if (o.active[i]) {
        c.fillStyle = o.type[i] === 4 ? '#7cffff' : o.type[i] === 3 ? '#c49bfa' : '#fbbf24';
        const x = Math.round(o.x[i]),
          y = Math.round(o.y[i]);
        c.fillRect(x - 1, y - 1, 3, 3);
        if (o.type[i] === 4) {
          c.globalAlpha = 0.3;
          c.strokeStyle = '#7cffff';
          c.lineWidth = 1 / cam.zoom;
          c.strokeRect(x - 3, y - 3, 7, 7);
          c.globalAlpha = 1;
        }
      }
    for (const h of sim.harvesters) {
      c.save();
      c.translate(Math.round(h.x), Math.round(h.y));
      c.rotate(h.angle);
      c.fillStyle = '#172330';
      c.fillRect(-7, -6, 14, 12);
      c.fillStyle = '#a7c3cf';
      c.fillRect(-4, -3, 8, 6);
      c.fillStyle = sim.overload > 0 ? '#fbbf24' : '#38bdf8';
      c.fillRect(0, -2, 5, 4);
      c.fillStyle = '#3d6177';
      c.fillRect(-5, -6, 7, 2);
      c.fillRect(-5, 4, 7, 2);
      c.fillStyle = '#fbbf24';
      c.fillRect(-8, -2, h.state === 'RETURNING' ? -5 : -2, 4);
      if (h.state === 'MINING') {
        c.strokeStyle = sim.overload > 0 ? '#ffdd8b' : '#fbbf24';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(5, 0);
        c.lineTo(10 + (Math.floor(sim.time * 20) % 3), 0);
        c.stroke();
      }
      c.restore();
      if (h.state === 'WAITING') {
        c.fillStyle = '#fbbf24';
        c.font = '7px monospace';
        c.fillText('FULL', h.x - 9, h.y - 10);
      }
      if (h.load) {
        c.fillStyle = '#142638';
        c.fillRect(h.x - 6, h.y + 9, 12, 1);
        c.fillStyle = h.heavy ? '#c49bfa' : '#fbbf24';
        c.fillRect(h.x - 6, h.y + 9, (12 * h.load) / h.capacity, 1);
      }
    }
    for (let i = 0; i < 16; i++)
      if (sim.waves.life[i] > 0) {
        c.globalAlpha = sim.waves.life[i];
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(sim.waves.x[i], sim.waves.y[i], sim.waves.radius[i], 0, Math.PI * 2);
        c.stroke();
      }
    c.restore();
    c.globalAlpha = 1;
  }
}
