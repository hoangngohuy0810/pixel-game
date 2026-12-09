import { WORLD_SCALE } from '../world/PlanetGrid.ts';
import type { WorldBounds } from './MapBounds.ts';
export class Camera2D {
  x = 0;
  y = 0;
  zoom = 1.2;
  targetZoom = 1.2;
  width = 1;
  height = 1;
  left = 0;
  top = 0;
  readonly worldScale = WORLD_SCALE;
  bounds: WorldBounds | null = null;
  get minZoom(): number {
    const b = this.bounds;
    return b
      ? Math.min(
          6,
          this.width / ((b.right - b.left) * this.worldScale),
          this.height / ((b.bottom - b.top) * this.worldScale),
        )
      : 0.1;
  }
  constrain(): void {
    const b = this.bounds;
    if (!b) return;
    this.zoom = Math.max(this.minZoom, Math.min(6, this.zoom));
    this.targetZoom = Math.max(this.minZoom, Math.min(6, this.targetZoom));
    const halfWidth = this.width / (2 * this.zoom * this.worldScale),
      halfHeight = this.height / (2 * this.zoom * this.worldScale);
    const x =
      b.right - b.left <= 2 * halfWidth + 1e-9
        ? (b.left + b.right) / 2
        : Math.max(b.left + halfWidth, Math.min(b.right - halfWidth, this.x));
    const y =
      b.bottom - b.top <= 2 * halfHeight + 1e-9
        ? (b.top + b.bottom) / 2
        : Math.max(b.top + halfHeight, Math.min(b.bottom - halfHeight, this.y));
    if (x !== this.x) this.vx = 0;
    if (y !== this.y) this.vy = 0;
    this.x = x;
    this.y = y;
  }
  get centerX(): number {
    return this.left + this.width / 2;
  }
  get centerY(): number {
    return this.top + this.height / 2;
  }
  worldToScreen(x: number, y: number): { x: number; y: number } {
    return {
      x: this.centerX + (x - this.x) * this.zoom * this.worldScale,
      y: this.centerY + (y - this.y) * this.zoom * this.worldScale,
    };
  }
  containsScreenPoint(x: number, y: number): boolean {
    return (
      x >= this.left && x <= this.left + this.width && y >= this.top && y <= this.top + this.height
    );
  }
  vx = 0;
  vy = 0;
  dragging = false;
  anchorX = 0;
  anchorY = 0;
  anchorScreenX = 0;
  anchorScreenY = 0;
  zooming = false;
  screenToWorld(x: number, y: number): { x: number; y: number } {
    return {
      x: (x - this.centerX) / (this.zoom * this.worldScale) + this.x,
      y: (y - this.centerY) / (this.zoom * this.worldScale) + this.y,
    };
  }
  zoomAt(x: number, y: number, delta: number): void {
    const p = this.screenToWorld(x, y);
    this.anchorX = p.x;
    this.anchorY = p.y;
    this.anchorScreenX = x;
    this.anchorScreenY = y;
    this.targetZoom = Math.max(
      this.minZoom,
      Math.min(6, this.targetZoom * Math.exp(-delta * 0.0015)),
    );
    this.zooming = true;
    this.vx = 0;
    this.vy = 0;
  }
  pan(dx: number, dy: number): void {
    this.zooming = false;
    this.x -= dx / (this.zoom * this.worldScale);
    this.y -= dy / (this.zoom * this.worldScale);
    this.vx = (-dx / (this.zoom * this.worldScale)) * 40;
    this.vy = (-dy / (this.zoom * this.worldScale)) * 40;
    this.constrain();
  }
  update(dt: number): void {
    if (this.zooming) {
      this.zoom += (this.targetZoom - this.zoom) * (1 - Math.exp(-dt * 14));
      if (Math.abs(this.targetZoom - this.zoom) < 0.0001) {
        this.zoom = this.targetZoom;
        this.zooming = false;
      }
      this.x = this.anchorX - (this.anchorScreenX - this.centerX) / (this.zoom * this.worldScale);
      this.y = this.anchorY - (this.anchorScreenY - this.centerY) / (this.zoom * this.worldScale);
    }
    if (!this.dragging && !this.zooming) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const drag = Math.exp(-dt * 8);
      this.vx *= drag;
      this.vy *= drag;
    }
    this.constrain();
  }
  reset(): void {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.zoom = this.targetZoom = 1.2;
    this.zooming = false;
  }
  apply(ctx: CanvasRenderingContext2D): void {
    ctx.translate(this.centerX, this.centerY);
    ctx.scale(this.zoom * this.worldScale, this.zoom * this.worldScale);
    ctx.translate(-this.x, -this.y);
  }
}
