import { PlanetGrid, SIZE, TILE } from '../world/PlanetGrid.ts';
const PALETTES = [
  ['#090a0f', '#090a0f', '#090a0f'],
  ['#956237', '#a5713d', '#af7a43'],
  ['#465c6c', '#526b79', '#607886'],
  ['#694495', '#7951ae', '#8961bf'],
  ['#318c9f', '#3eabc2', '#53becb'],
  ['#a8812f', '#c89c38', '#d9ad47'],
];
export class OffscreenPlanetBuffer {
  readonly canvas: OffscreenCanvas;
  readonly ctx: OffscreenCanvasRenderingContext2D;
  updated = 0;
  constructor() {
    this.canvas = new OffscreenCanvas(SIZE * TILE, SIZE * TILE);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is required');
    this.ctx = ctx;
    ctx.imageSmoothingEnabled = false;
  }
  flush(grid: PlanetGrid): void {
    const c = this.ctx;
    this.updated = 0;
    for (let i = 0; i < grid.type.length; i++) {
      if (!grid.dirty[i]) continue;
      grid.dirty[i] = 0;
      this.updated++;
      const col = i % 64,
        row = Math.floor(i / 64),
        x = col * TILE,
        y = row * TILE,
        type = grid.type[i];
      c.clearRect(x, y, TILE, TILE);
      if (!type) continue;
      const block = ((col >> 1) * 71 + (row >> 1) * 113) % 13,
        shade = block < 3 ? 0 : block > 9 ? 2 : 1;
      c.fillStyle = PALETTES[type][shade];
      c.fillRect(x, y, TILE, TILE);
      const hash = ((i * 1103515245) >>> 16) % 17;
      if (hash < 4) {
        c.fillStyle = '#ffffff0c';
        c.fillRect(x + 1, y + 1, 4, 2);
      }
      if (hash > 12) {
        c.fillStyle = '#00000014';
        c.fillRect(x + 3, y + 4, 4, 3);
      }
      if (row === 0 || !grid.type[i - 64]) {
        c.fillStyle = '#d4e3e530';
        c.fillRect(x, y, TILE, 1);
      }
      if (row === 63 || !grid.type[i + 64]) {
        c.fillStyle = '#00000055';
        c.fillRect(x, y + 6, TILE, 2);
      }
      if (col === 0 || !grid.type[i - 1]) {
        c.fillStyle = '#cfe1e41c';
        c.fillRect(x, y, 1, TILE);
      }
      if (grid.hp[i] < grid.maxHp[i]) {
        c.fillStyle = '#111421';
        c.fillRect(x + 3, y + 1, 1, 3);
        c.fillRect(x + 4, y + 4, 2, 1);
        if (grid.hp[i] < grid.maxHp[i] * 0.5) c.fillRect(x + 2, y + 5, 1, 3);
      }
      if (type >= 3) {
        c.fillStyle = type === 3 ? '#b891ed' : type === 4 ? '#a7ffff' : '#fff0ad';
        c.fillRect(x + 2, y + 2, 3, 3);
        c.fillStyle = type === 3 ? '#e3c3ff' : type === 4 ? '#e0ffff' : '#ffffff';
        c.fillRect(x + 2, y + 2, 2, 1);
      }
    }
  }
}
