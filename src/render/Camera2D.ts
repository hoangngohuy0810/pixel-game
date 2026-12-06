export class Camera2D {
  x = 0;
  y = 0;
  zoom = 1.2;
  targetZoom = 1.2;
  width = 1;
  height = 1;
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
      x: (x - this.width / 2) / this.zoom + this.x,
      y: (y - this.height / 2) / this.zoom + this.y,
    };
  }
  zoomAt(x: number, y: number, delta: number): void {
    const p = this.screenToWorld(x, y);
    this.anchorX = p.x;
    this.anchorY = p.y;
    this.anchorScreenX = x;
    this.anchorScreenY = y;
    this.targetZoom = Math.max(0.8, Math.min(6, this.targetZoom * Math.exp(-delta * 0.0015)));
    this.zooming = true;
    this.vx = 0;
    this.vy = 0;
  }
  pan(dx: number, dy: number): void {
    this.zooming = false;
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.vx = (-dx / this.zoom) * 40;
    this.vy = (-dy / this.zoom) * 40;
  }
  update(dt: number): void {
    if (this.zooming) {
      this.zoom += (this.targetZoom - this.zoom) * (1 - Math.exp(-dt * 14));
      if (Math.abs(this.targetZoom - this.zoom) < 0.0001) {
        this.zoom = this.targetZoom;
        this.zooming = false;
      }
      this.x = this.anchorX - (this.anchorScreenX - this.width / 2) / this.zoom;
      this.y = this.anchorY - (this.anchorScreenY - this.height / 2) / this.zoom;
    }
    if (!this.dragging && !this.zooming) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const drag = Math.exp(-dt * 8);
      this.vx *= drag;
      this.vy *= drag;
    }
    this.x = Math.max(-600, Math.min(600, this.x));
    this.y = Math.max(-600, Math.min(600, this.y));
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
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}
