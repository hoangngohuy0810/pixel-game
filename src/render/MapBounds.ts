import { TILE, worldX, worldY, type PlanetGrid } from '../world/PlanetGrid.ts';

export type WorldBounds = { left: number; top: number; right: number; bottom: number };

export function mapBounds(grid: PlanetGrid): WorldBounds {
  const margin = TILE * 4;
  let left = grid.stationX,
    right = left,
    top = grid.stationY,
    bottom = top;
  for (let i = 0; i < grid.original.length; i++)
    if (grid.original[i]) {
      const x = worldX(i),
        y = worldY(i);
      left = Math.min(left, x - TILE / 2);
      right = Math.max(right, x + TILE / 2);
      top = Math.min(top, y - TILE / 2);
      bottom = Math.max(bottom, y + TILE / 2);
    }
  // Include the existing Zero-G drift area, so drifting resources remain reachable.
  top = Math.min(top, -310);
  return { left: left - margin, right: right + margin, top: top - margin, bottom: bottom + margin };
}
