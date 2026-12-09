import { Tile, type PlanetGrid } from '../world/PlanetGrid.ts';

/** One core per original Heavy Core, including those already mined or refined. */
export function technologyCosts(grid: PlanetGrid): readonly [number, number] {
  let total = 0;
  for (const type of grid.original) if (type === Tile.HEAVY) total++;
  const magnet = Math.ceil(total / 3);
  return [magnet, total - magnet];
}
