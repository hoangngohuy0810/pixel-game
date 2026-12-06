export const SIZE = 64;
export const TILE = 8;
export const CELLS = SIZE * SIZE;
export const Tile = { EMPTY: 0, DUST: 1, STONE: 2, HEAVY: 3, ZERO: 4, RESONANT: 5 } as const;
export const HP = [0, 10, 30, 45, 20, 80];
export const VALUE = [0, 1, 2, 6, 3, 4];
export function worldX(i: number): number {
  return ((i % SIZE) - 32) * TILE + TILE / 2;
}
export function worldY(i: number): number {
  return (Math.floor(i / SIZE) - 32) * TILE + TILE / 2;
}
export function cellAt(x: number, y: number): number {
  const col = Math.floor(x / TILE) + 32,
    row = Math.floor(y / TILE) + 32;
  return col >= 0 && row >= 0 && col < SIZE && row < SIZE ? row * SIZE + col : -1;
}
export class PlanetGrid {
  readonly type = new Uint8Array(CELLS);
  readonly hp = new Uint8Array(CELLS);
  readonly maxHp = new Uint8Array(CELLS);
  readonly original = new Uint8Array(CELLS);
  readonly dirty = new Uint8Array(CELLS);
  total = 0;
  remaining = 0;
  revision = 0;
  get progress(): number {
    return this.total ? 1 - this.remaining / this.total : 0;
  }
  set(i: number, type: number): void {
    this.type[i] = type;
    this.hp[i] = HP[type];
    this.maxHp[i] = HP[type];
    this.revision++;
    this.original[i] = type;
    this.dirty[i] = 1;
    if (type) {
      this.total++;
      this.remaining++;
    }
  }
  damage(i: number, amount: number): boolean {
    if (!this.type[i] || amount <= 0) return false;
    this.hp[i] = Math.max(0, this.hp[i] - amount);
    this.dirty[i] = 1;
    if (this.hp[i] === 0) {
      this.type[i] = 0;
      this.remaining--;
      this.revision++;
      if (i >= 64) this.dirty[i - 64] = 1;
      if (i < 4032) this.dirty[i + 64] = 1;
      if (i % 64) this.dirty[i - 1] = 1;
      if (i % 64 < 63) this.dirty[i + 1] = 1;
      return true;
    }
    return false;
  }
  exposed(i: number): boolean {
    if (!this.type[i]) return false;
    const x = i % SIZE,
      y = Math.floor(i / SIZE);
    return (
      x === 0 ||
      x === SIZE - 1 ||
      y === 0 ||
      y === SIZE - 1 ||
      !this.type[i - 1] ||
      !this.type[i + 1] ||
      !this.type[i - SIZE] ||
      !this.type[i + SIZE]
    );
  }
}
