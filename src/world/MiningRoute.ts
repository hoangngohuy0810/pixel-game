import { PlanetGrid, SIZE, TILE, cellAt } from './PlanetGrid.ts';
import type { TargetBeacon } from '../entities/TargetBeacon.ts';

/** Ordered, four-connected cells intersected by the invisible station-to-flag segment. */
export class MiningRoute {
  readonly cells = new Uint16Array(SIZE * 2 + 2);
  count = 0;
  target = -1;
  destination = -1;
  private grid: PlanetGrid | null = null;
  private beaconRevision = -1;
  private gridRevision = -1;

  ensure(grid: PlanetGrid, beacon: TargetBeacon): void {
    if (this.grid !== grid || this.beaconRevision !== beacon.revision) {
      this.grid = grid;
      this.beaconRevision = beacon.revision;
      this.gridRevision = -1;
      this.count = 0;
      let col = Math.floor(grid.stationX / TILE) + SIZE / 2,
        row = Math.floor(grid.stationY / TILE) + SIZE / 2;
      const endCol = Math.floor(beacon.x / TILE) + SIZE / 2,
        endRow = Math.floor(beacon.y / TILE) + SIZE / 2;
      const dx = beacon.x - grid.stationX,
        dy = beacon.y - grid.stationY;
      const sx = Math.sign(dx),
        sy = Math.sign(dy);
      const deltaX = dx ? TILE / Math.abs(dx) : Infinity,
        deltaY = dy ? TILE / Math.abs(dy) : Infinity;
      let nextX = dx ? ((col - SIZE / 2 + Number(sx > 0)) * TILE - grid.stationX) / dx : Infinity,
        nextY = dy ? ((row - SIZE / 2 + Number(sy > 0)) * TILE - grid.stationY) / dy : Infinity;
      for (let step = 0; step < 1024; step++) {
        if (col >= 0 && col < SIZE && row >= 0 && row < SIZE)
          this.cells[this.count++] = row * SIZE + col;
        if (col === endCol && row === endRow) break;
        if (nextX <= nextY) {
          col += sx;
          nextX += deltaX;
        } else {
          row += sy;
          nextY += deltaY;
        }
      }
      this.destination = cellAt(beacon.x, beacon.y);
      if (this.destination < 0 && this.count) this.destination = this.cells[this.count - 1];
    }
    if (this.gridRevision === grid.revision) return;
    this.gridRevision = grid.revision;
    this.target = -1;
    for (let n = 0; n < this.count; n++)
      if (grid.type[this.cells[n]]) {
        this.target = this.cells[n];
        break;
      }
  }
}
