import { CELLS, PlanetGrid, SIZE } from './PlanetGrid.ts';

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

  private visit(grid: PlanetGrid, i: number): void {
    if (!INTERIOR[i]) return;
    if (grid.type[i]) {
      this.boundary[i] = 1;
    } else if (!this.reachable[i]) {
      this.reachable[i] = 1;
      this.queue[this.tail++] = i;
    }
  }

  ensure(grid: PlanetGrid): void {
    if (this.grid === grid && this.revision === grid.revision) return;
    this.grid = grid;
    this.revision = grid.revision;
    this.reachable.fill(0);
    this.boundary.fill(0);
    this.tail = 0;
    const station = (SIZE / 2) * SIZE + SIZE / 2;
    if (grid.type[station]) return;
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

  has(grid: PlanetGrid, i: number): boolean {
    this.ensure(grid);
    return this.boundary[i] === 1;
  }
}
