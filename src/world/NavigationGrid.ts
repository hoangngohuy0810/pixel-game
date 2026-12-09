import {
  PlanetGrid,
  SIZE,
  TILE,
  MACHINE_RADIUS,
  MINING_REACH,
  worldX,
  worldY,
} from './PlanetGrid.ts';

export type NavPoint = { x: number; y: number };
const PAD = 8;
const WIDTH = SIZE + PAD * 2;
const COUNT = WIDTH * WIDTH;
type Field = {
  goal: number;
  revision: number;
  grid: PlanetGrid | null;
  age: number;
  next: Int16Array;
  distance: Int16Array;
};

/** Orthogonal routes through empty cells; the visual gaps between solid cells are not corridors. */
export class NavigationGrid {
  private readonly queue = new Int16Array(COUNT);
  private readonly fields: Field[] = [];
  private age = 0;
  private readonly accessCache: {
    grid: PlanetGrid;
    revision: number;
    x: number;
    y: number;
    point: NavPoint;
  }[] = [];

  private node(x: number, y: number): number {
    const col = Math.floor(x / TILE) + SIZE / 2 + PAD;
    const row = Math.floor(y / TILE) + SIZE / 2 + PAD;
    return col >= 0 && row >= 0 && col < WIDTH && row < WIDTH ? row * WIDTH + col : -1;
  }
  private point(i: number): NavPoint {
    return {
      x: ((i % WIDTH) - PAD - SIZE / 2) * TILE + TILE / 2,
      y: (Math.floor(i / WIDTH) - PAD - SIZE / 2) * TILE + TILE / 2,
    };
  }
  private open(grid: PlanetGrid, node: number): boolean {
    const col = (node % WIDTH) - PAD,
      row = Math.floor(node / WIDTH) - PAD;
    return col < 0 || row < 0 || col >= SIZE || row >= SIZE || !grid.type[row * SIZE + col];
  }
  private field(grid: PlanetGrid, goal: number): Field {
    let field = this.fields.find(
      (f) => f.grid === grid && f.goal === goal && f.revision === grid.revision,
    );
    if (field) {
      field.age = ++this.age;
      return field;
    }
    if (this.fields.length < 8) {
      field = {
        goal: -1,
        revision: -1,
        grid: null,
        age: 0,
        next: new Int16Array(COUNT),
        distance: new Int16Array(COUNT),
      };
      this.fields.push(field);
    } else field = this.fields.reduce((oldest, f) => (f.age < oldest.age ? f : oldest));
    field.grid = grid;
    field.goal = goal;
    field.revision = grid.revision;
    field.age = ++this.age;
    field.next.fill(-1);
    field.distance.fill(-1);
    if (goal < 0 || !this.open(grid, goal)) return field;
    let tail = 1;
    this.queue[0] = goal;
    field.next[goal] = goal;
    field.distance[goal] = 0;
    const visit = (next: number, parent: number) => {
      if (field.next[next] >= 0 || !this.open(grid, next)) return;
      field.next[next] = parent;
      field.distance[next] = field.distance[parent] + 1;
      this.queue[tail++] = next;
    };
    for (let head = 0; head < tail; head++) {
      const i = this.queue[head],
        col = i % WIDTH;
      if (i >= WIDTH) visit(i - WIDTH, i);
      if (col > 0) visit(i - 1, i);
      if (col < WIDTH - 1) visit(i + 1, i);
      if (i < COUNT - WIDTH) visit(i + WIDTH, i);
    }
    return field;
  }

  segmentClear(grid: PlanetGrid, ax: number, ay: number, bx: number, by: number): boolean {
    const r = MACHINE_RADIUS;
    const left = Math.max(0, Math.floor((Math.min(ax, bx) - r) / TILE) + SIZE / 2);
    const right = Math.min(SIZE - 1, Math.floor((Math.max(ax, bx) + r) / TILE) + SIZE / 2);
    const top = Math.max(0, Math.floor((Math.min(ay, by) - r) / TILE) + SIZE / 2);
    const bottom = Math.min(SIZE - 1, Math.floor((Math.max(ay, by) + r) / TILE) + SIZE / 2);
    const dx = bx - ax,
      dy = by - ay;
    for (let row = top; row <= bottom; row++)
      for (let col = left; col <= right; col++) {
        if (!grid.type[row * SIZE + col]) continue;
        const x0 = (col - SIZE / 2) * TILE - r,
          x1 = x0 + TILE + 2 * r;
        const y0 = (row - SIZE / 2) * TILE - r,
          y1 = y0 + TILE + 2 * r;
        let enter = 0,
          exit = 1;
        if (Math.abs(dx) < 1e-9) {
          if (ax < x0 || ax > x1) continue;
        } else {
          const a = (x0 - ax) / dx,
            b = (x1 - ax) / dx;
          enter = Math.max(enter, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
        if (Math.abs(dy) < 1e-9) {
          if (ay < y0 || ay > y1) continue;
        } else {
          const a = (y0 - ay) / dy,
            b = (y1 - ay) / dy;
          enter = Math.max(enter, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
        if (enter <= exit) return false;
      }
    return true;
  }
  pointClear(grid: PlanetGrid, x: number, y: number): boolean {
    return this.segmentClear(grid, x, y, x, y);
  }

  /** Choose a reachable empty point for a relay, drifting pickup, or old save position. */
  accessPoint(grid: PlanetGrid, x: number, y: number): NavPoint {
    const field = this.field(grid, this.node(grid.stationX, grid.stationY));
    const at = this.node(x, y);
    if (this.pointClear(grid, x, y) && (at >= 0 ? field.next[at] >= 0 : field.next[0] >= 0))
      return { x, y };
    const cached = this.accessCache.find(
      (p) => p.grid === grid && p.revision === grid.revision && p.x === x && p.y === y,
    );
    if (cached) return cached.point;
    let best = -1,
      distance = Infinity;
    for (let i = 0; i < COUNT; i++)
      if (field.next[i] >= 0) {
        const p = this.point(i),
          d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < distance) {
          distance = d;
          best = i;
        }
      }
    const point = best >= 0 ? this.point(best) : { x: grid.stationX, y: grid.stationY };
    if (this.accessCache.length >= 16) this.accessCache.shift();
    this.accessCache.push({ grid, revision: grid.revision, x, y, point });
    return point;
  }

  miningPoint(grid: PlanetGrid, target: number): NavPoint | null {
    if (target < 0 || !grid.type[target]) return null;
    const field = this.field(grid, this.node(grid.stationX, grid.stationY));
    const col = target % SIZE,
      row = Math.floor(target / SIZE);
    const tx = worldX(target),
      ty = worldY(target);
    let best: NavPoint | null = null,
      score = Infinity;
    for (const [dx, dy] of [
      [0, 1],
      [-1, 0],
      [1, 0],
      [0, -1],
    ]) {
      const cx = col + dx,
        cy = row + dy;
      if (cx >= 0 && cy >= 0 && cx < SIZE && cy < SIZE && grid.type[cy * SIZE + cx]) continue;
      const node = this.node(tx + dx * TILE, ty + dy * TILE);
      if (node < 0 || field.distance[node] < 0) continue;
      const x = tx + dx * MINING_REACH,
        y = ty + dy * MINING_REACH;
      if (!this.pointClear(grid, x, y)) continue;
      if (field.distance[node] < score) {
        score = field.distance[node];
        best = { x, y };
      }
    }
    return best;
  }
  standingAt(grid: PlanetGrid, target: number, x: number, y: number): boolean {
    if (target < 0 || !grid.type[target] || !this.pointClear(grid, x, y)) return false;
    const dx = Math.abs(x - worldX(target)),
      dy = Math.abs(y - worldY(target));
    return (
      (Math.abs(dx - MINING_REACH) < 0.01 && dy < 0.01) ||
      (Math.abs(dy - MINING_REACH) < 0.01 && dx < 0.01)
    );
  }

  /** Recompute guidance from position each tick, so saves need no hidden route cursor. */
  travel(
    grid: PlanetGrid,
    mover: { x: number; y: number; angle: number },
    goal: NavPoint,
    speed: number,
    dt: number,
  ): boolean {
    const originX = mover.x,
      originY = mover.y;
    let budget = speed * dt;
    for (let step = 0; step < 256 && budget > 1e-9; step++) {
      let next = goal;
      if (!this.segmentClear(grid, mover.x, mover.y, goal.x, goal.y)) {
        let destination = this.node(goal.x, goal.y),
          current = this.node(mover.x, mover.y);
        if (destination < 0) {
          const limit = (WIDTH * TILE) / 2 - TILE / 2;
          destination = this.node(
            Math.max(-limit, Math.min(limit, goal.x)),
            Math.max(-limit, Math.min(limit, goal.y)),
          );
        }
        if (current < 0) {
          const limit = (WIDTH * TILE) / 2 - TILE / 2;
          next = {
            x: Math.max(-limit, Math.min(limit, mover.x)),
            y: Math.max(-limit, Math.min(limit, mover.y)),
          };
        } else {
          const field = this.field(grid, destination);
          if (field.next[current] < 0) return false;
          const parent = field.next[current];
          next = this.point(parent);
          if (!this.segmentClear(grid, mover.x, mover.y, next.x, next.y))
            next = this.point(current);
        }
      }
      const dx = next.x - mover.x,
        dy = next.y - mover.y,
        distance = Math.hypot(dx, dy);
      if (distance < 1e-7) return Math.hypot(goal.x - mover.x, goal.y - mover.y) < 1e-6;
      if (!this.segmentClear(grid, mover.x, mover.y, next.x, next.y)) return false;
      mover.angle = Math.atan2(dy, dx);
      const advance = Math.min(distance, budget);
      const x = mover.x + (dx / distance) * advance,
        y = mover.y + (dy / distance) * advance;
      if (!this.segmentClear(grid, originX, originY, x, y)) return false;
      mover.x = x;
      mover.y = y;
      budget -= advance;
      if (advance === distance) {
        mover.x = next.x;
        mover.y = next.y;
      }
      if (Math.hypot(goal.x - mover.x, goal.y - mover.y) < 1e-6) return true;
    }
    return Math.hypot(goal.x - mover.x, goal.y - mover.y) < 1e-6;
  }
}
