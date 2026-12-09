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
export function generateLegacyMap(seed = 68142, rare = false): PlanetGrid {
  const grid = new PlanetGrid('asteroid'),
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

export function generateMap(seed = 68142, rare = false): PlanetGrid {
  const grid = new PlanetGrid('continent');
  const rng = random(seed);
  const center = Array.from({ length: 9 }, () => rng() * 2 - 1);
  const widths = Array.from({ length: 9 }, () => rng());
  const sample = (values: number[], x: number) => {
    const at = Math.min(values.length - 2, Math.floor(x));
    const t = x - at;
    const blend = t * t * (3 - 2 * t);
    return values[at] * (1 - blend) + values[at + 1] * blend;
  };
  const phase = rng() * Math.PI * 2;
  const bays = Array.from({ length: 4 }, (_, i) => ({
    center: 0.12 + rng() * 0.76,
    width: 0.06 + rng() * 0.08,
    depth: 3 + rng() * 5,
    side: i % 2,
  }));
  for (let x = 3; x <= 60; x++) {
    const t = (x - 3) / 57;
    const middle = 22 - t * 5 + Math.sin(t * Math.PI * 2 + phase) * 2 + sample(center, t * 8) * 2;
    const half = 2 + (8 + sample(widths, t * 8) * 4) * Math.pow(Math.sin(t * Math.PI), 0.55);
    const coast = [0, 0];
    for (const bay of bays)
      coast[bay.side] += bay.depth * Math.max(0, 1 - Math.abs(t - bay.center) / bay.width);
    const top = Math.max(3, Math.round(middle - half + coast[0] + rng() * 2 - 1));
    const bottom = Math.max(
      top + 3,
      Math.min(39, Math.round(middle + half - coast[1] + rng() * 2 - 1)),
    );
    for (let y = top; y <= bottom; y++) {
      const depth = Math.min(y - top, bottom - y, x - 3, 60 - x);
      let type: number = depth < 4 ? Tile.DUST : Tile.STONE;
      if (rare && depth >= 2 && x % 8 !== 0 && y % 8 !== 0) {
        const roll = rng();
        if (roll < 0.022) type = Tile.ZERO;
        else if (roll > 0.982) type = Tile.RESONANT;
      }
      grid.set(y * SIZE + x, type);
    }
  }
  if (rare) {
    let clusters = 0;
    for (let attempt = 0; attempt < 1500 && clusters < 14; attempt++) {
      const x = 7 + Math.floor(rng() * 50);
      const y = 6 + Math.floor(rng() * 30);
      const ids = [y * SIZE + x, y * SIZE + x + 1, (y + 1) * SIZE + x];
      const count = rng() < 0.5 ? 2 : 3;
      const valid = ids.slice(0, count).every((i) => {
        if ((i % SIZE) % 8 === 0 || Math.floor(i / SIZE) % 8 === 0 || grid.type[i] !== Tile.STONE)
          return false;
        return [-65, -64, -63, -1, 1, 63, 64, 65].every((d) => grid.type[i + d] !== Tile.HEAVY);
      });
      if (!valid) continue;
      for (const i of ids.slice(0, count)) {
        grid.type[i] = grid.original[i] = Tile.HEAVY;
        grid.hp[i] = grid.maxHp[i] = 45;
      }
      clusters++;
    }
  }
  return grid;
}
