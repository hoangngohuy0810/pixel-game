import { PlanetGrid, SIZE, TILE, CELLS } from '../world/PlanetGrid.ts';

export const BUFFER_SCALE = 2;
export const TILE_GAP = 1;
export const SURFACE_COLOR = '#3c5969';
export const MINERAL_COLORS = [
  SURFACE_COLOR,
  '#ffffff',
  '#ffffff',
  '#bd91ff',
  '#7cffff',
  '#ffd166',
];
export function surfaceColor(
  grid: PlanetGrid,
  i: number,
  time: number,
  reducedMotion = false,
  active = false,
): string {
  if (!active || !grid.revealed[i] || (!reducedMotion && Math.floor(time * 4) % 2 !== 0))
    return SURFACE_COLOR;
  return MINERAL_COLORS[grid.type[i]];
}

export class OffscreenPlanetBuffer {
  readonly canvas: OffscreenCanvas;
  readonly ctx: OffscreenCanvasRenderingContext2D;
  updated = 0;
  private pulse = -1;
  private readonly active = new Uint8Array(CELLS);
  private readonly nextActive = new Uint8Array(CELLS);
  constructor() {
    this.canvas = new OffscreenCanvas(SIZE * TILE * BUFFER_SCALE, SIZE * TILE * BUFFER_SCALE);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is required');
    this.ctx = ctx;
    ctx.imageSmoothingEnabled = false;
  }
  flush(grid: PlanetGrid, time = 0, reducedMotion = false, targets: Iterable<number> = []): void {
    this.nextActive.fill(0);
    for (const i of targets) if (i >= 0 && i < CELLS && grid.type[i]) this.nextActive[i] = 1;
    for (let i = 0; i < CELLS; i++) if (this.nextActive[i] !== this.active[i]) grid.dirty[i] = 1;
    this.active.set(this.nextActive);
    const pulse = reducedMotion ? 0 : Math.floor(time * 4) % 2;
    if (pulse !== this.pulse) {
      this.pulse = pulse;
      for (let i = 0; i < grid.type.length; i++)
        if (grid.type[i] && this.active[i]) grid.dirty[i] = 1;
    }
    this.updated = 0;
    for (let i = 0; i < grid.type.length; i++) {
      if (!grid.dirty[i]) continue;
      grid.dirty[i] = 0;
      this.updated++;
      const pitch = TILE * BUFFER_SCALE;
      const x = (i % SIZE) * pitch;
      const y = Math.floor(i / SIZE) * pitch;
      this.ctx.clearRect(x, y, pitch, pitch);
      if (!grid.type[i]) continue;
      const inset = (TILE_GAP * BUFFER_SCALE) / 2;
      this.ctx.strokeStyle =
        grid.revealed[i] && grid.type[i] >= 3 ? MINERAL_COLORS[grid.type[i]] : SURFACE_COLOR;
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(
        x + inset + 0.5,
        y + inset + 0.5,
        pitch - 2 * inset - 1,
        pitch - 2 * inset - 1,
      );
      if (this.active[i] && grid.revealed[i] && (reducedMotion || Math.floor(time * 4) % 2 === 0)) {
        this.ctx.fillStyle = MINERAL_COLORS[grid.type[i]];
        this.ctx.fillRect(
          x + inset + 1,
          y + inset + 1,
          pitch - 2 * inset - 2,
          pitch - 2 * inset - 2,
        );
      }
    }
  }
}
