import { DefenseRenderer } from './DefenseRenderer.ts';
import type { Simulation } from '../core/Simulation.ts';
import { OffscreenPlanetBuffer } from './OffscreenPlanetBuffer.ts';
import { Camera2D } from './Camera2D.ts';
import { RadarDisplay } from './RadarDisplay.ts';
import type { PlanetGrid } from '../world/PlanetGrid.ts';
import { mapBounds } from './MapBounds.ts';

export class MainCanvasRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly buffer = new OffscreenPlanetBuffer();
  readonly camera = new Camera2D();
  readonly radar = new RadarDisplay();
  readonly defense = new DefenseRenderer();
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly miningTargets = new Int16Array(5);
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
  }
  fitMap(grid: PlanetGrid): void {
    const camera = this.camera;
    camera.bounds = mapBounds(grid);
    camera.reset();
    camera.zoom = camera.targetZoom = camera.width < 500 ? 0.85 : 1;
    const scale = camera.zoom * camera.worldScale;
    const stationInset = camera.width < 500 ? 110 : 140;
    camera.x = grid.stationX + (camera.width / 2 - stationInset * camera.zoom) / scale;
    camera.y = grid.stationY - (camera.height / 2 - 64 * camera.zoom) / scale;
    camera.constrain();
  }
  resize(): void {
    const dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.round(innerWidth * dpr);
    this.canvas.height = Math.round(innerHeight * dpr);
    this.camera.width = innerWidth;
    this.camera.height = innerHeight;
    this.ctx.imageSmoothingEnabled = false;
  }
  flushTerrain(sim: Simulation): void {
    this.miningTargets.fill(-1);
    for (let i = 0; i < sim.harvesters.length && i < this.miningTargets.length; i++)
      if (sim.harvesters[i].state === 'MINING') this.miningTargets[i] = sim.harvesters[i].target;
    this.buffer.flush(sim.grid, sim.time, this.reducedMotion.matches, this.miningTargets);
  }
  draw(sim: Simulation): void {
    const c = this.ctx,
      cam = this.camera;
    cam.constrain();
    c.setTransform(this.canvas.width / innerWidth, 0, 0, this.canvas.height / innerHeight, 0, 0);
    c.fillStyle = '#090a0f';
    c.fillRect(0, 0, innerWidth, innerHeight);
    c.save();
    c.beginPath();
    c.rect(cam.left, cam.top, cam.width, cam.height);
    c.clip();
    if (cam.bounds) {
      const a = cam.worldToScreen(cam.bounds.left, cam.bounds.top),
        b = cam.worldToScreen(cam.bounds.right, cam.bounds.bottom);
      c.strokeStyle = '#314c59';
      c.lineWidth = 1;
      c.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
      c.beginPath();
      c.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      c.clip();
    }
    this.radar.drawBackdrop(c, sim, cam);
    this.flushTerrain(sim);
    c.save();
    cam.apply(c);
    c.drawImage(this.buffer.canvas, -256, -256, 512, 512);
    c.restore();
    const orbs = sim.orbs;
    for (let i = 0; i < orbs.capacity; i++)
      if (orbs.active[i]) {
        const p = cam.worldToScreen(orbs.x[i], orbs.y[i]);
        if (!cam.containsScreenPoint(p.x, p.y)) continue;
        c.fillStyle =
          orbs.type[i] === 3
            ? '#bd91ff'
            : orbs.type[i] === 4
              ? '#7cffff'
              : orbs.type[i] === 5
                ? '#ffd166'
                : '#9ab5aa';
        if (orbs.type[i] >= 3) {
          // Three visual fragments represent one resource; the ledger is unchanged.
          const spread =
            Math.min(1, cam.zoom) * 4 * Math.max(0, 1 - Math.max(0, orbs.age[i] - 0.5) / 0.2);
          c.fillRect(p.x - spread - 1, p.y + spread / 2 - 1, 2, 2);
          c.fillRect(p.x + spread - 1, p.y + spread / 2 - 1, 2, 2);
          c.fillRect(p.x - 1, p.y - spread - 1, 2, 2);
        } else c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
    this.radar.draw(c, sim, cam, this.reducedMotion.matches);
    c.restore();
    this.defense.draw(c, sim, cam, this.reducedMotion.matches);
  }
}
