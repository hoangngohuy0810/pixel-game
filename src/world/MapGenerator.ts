import { PlanetGrid, SIZE, Tile } from './PlanetGrid.ts';
export function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function generateMap(seed = 68142, rare = false): PlanetGrid {
  const grid = new PlanetGrid(),
    rng = random(seed),
    types = new Uint8Array(4096);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const dx = x - 32,
        dy = y - 32,
        r = Math.hypot(dx + 0.5, dy + 0.5),
        i = y * SIZE + x;
      if (r > 32 || (Math.abs(dx) <= 2 && Math.abs(dy) <= 2)) continue;
      types[i] = r >= 18 ? Tile.DUST : Tile.STONE;
      if (rare && r > 9 && x % 8 !== 0 && y % 8 !== 0) {
        const roll = rng();
        if (r > 12 && roll < 0.018) types[i] = Tile.ZERO;
        else if (r < 17 && roll > 0.987) types[i] = Tile.RESONANT;
      }
    }
  if (rare) {
    let clusters = 0;
    for (let attempt = 0; attempt < 600 && clusters < 14; attempt++) {
      const x = 18 + Math.floor(rng() * 28),
        y = 18 + Math.floor(rng() * 28),
        i = y * 64 + x,
        n = rng() < 0.5 ? 2 : 3,
        ids = [i, i + 1, i + 64];
      let valid = true;
      for (let k = 0; k < n; k++) {
        const j = ids[k],
          cx = j % 64,
          cy = Math.floor(j / 64),
          r = Math.hypot(cx - 31.5, cy - 31.5);
        if (r < 8 || r > 17 || cx % 8 === 0 || cy % 8 === 0 || types[j] !== Tile.STONE) {
          valid = false;
          break;
        }
        for (const d of [-65, -64, -63, -1, 1, 63, 64, 65])
          if (types[j + d] === Tile.HEAVY) {
            valid = false;
            break;
          }
      }
      if (valid) {
        for (let k = 0; k < n; k++) types[ids[k]] = Tile.HEAVY;
        clusters++;
      }
    }
  }
  for (let i = 0; i < 4096; i++) if (types[i]) grid.set(i, types[i]);
  return grid;
}
