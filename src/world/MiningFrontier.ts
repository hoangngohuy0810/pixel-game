import { CELLS, PlanetGrid, SIZE, worldX, worldY } from './PlanetGrid.ts';

// The outside vacuum never joins the station's cleared area, even after a tunnel reaches the rim.
const INTERIOR = new Uint8Array(CELLS);
for (let i = 0; i < CELLS; i++) {
  const x = (i % SIZE) - SIZE / 2 + 0.5;
  const y = Math.floor(i / SIZE) - SIZE / 2 + 0.5;
  INTERIOR[i] = Number(x * x + y * y <= (SIZE / 2) ** 2);
}

/** Cached boundary of the empty region connected to the station; no per-cell objects. */
export class MiningFrontier {
  readonly reachable = new Uint8Array(CELLS);
  readonly boundary = new Uint8Array(CELLS);
  readonly queue = new Uint16Array(CELLS);
  private grid: PlanetGrid | null = null;
  private revision = -1;
  private tail = 0;
  private entrance = -1;
  private source = -2;

  private visit(grid: PlanetGrid, i: number): void {
    if (grid.layout === 'asteroid' ? !INTERIOR[i] : !grid.original[i]) return;
    if (grid.type[i]) {
      this.boundary[i] = 1;
    } else if (!this.reachable[i]) {
      this.reachable[i] = 1;
      this.queue[this.tail++] = i;
    }
  }

  ensure(grid: PlanetGrid, source = -1): void {
    if (this.grid === grid && this.revision === grid.revision && this.source === source) return;
    if (this.grid !== grid) {
      this.entrance = -1;
      let nearest = Infinity;
      for (let i = 0; i < CELLS; i++) {
        if (!grid.original[i]) continue;
        const distance = (worldX(i) - grid.stationX) ** 2 + (worldY(i) - grid.stationY) ** 2;
        if (distance < nearest) {
          nearest = distance;
          this.entrance = i;
        }
      }
    }
    this.grid = grid;
    this.source = source;
    this.revision = grid.revision;
    this.reachable.fill(0);
    this.boundary.fill(0);
    this.tail = 0;
    const station =
      source >= 0
        ? source
        : grid.layout === 'asteroid'
          ? (SIZE / 2) * SIZE + SIZE / 2
          : this.entrance;
    if (station < 0) return;
    if (grid.type[station]) {
      this.boundary[station] = 1;
      return;
    }
    this.reachable[station] = 1;
    this.queue[this.tail++] = station;
    for (let head = 0; head < this.tail; head++) {
      const i = this.queue[head],
        col = i % SIZE;
      if (i >= SIZE) this.visit(grid, i - SIZE);
      if (i < CELLS - SIZE) this.visit(grid, i + SIZE);
      if (col > 0) this.visit(grid, i - 1);
      if (col < SIZE - 1) this.visit(grid, i + 1);
    }
  }

  has(grid: PlanetGrid, i: number, source = -1): boolean {
    this.ensure(grid, source);
    return this.boundary[i] === 1;
  }
}
