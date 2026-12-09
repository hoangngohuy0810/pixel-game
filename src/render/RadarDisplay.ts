import { drawHarvesterArtwork } from './HarvesterArtwork.ts';
import type { Simulation } from '../core/Simulation.ts';
import type { Harvester } from '../entities/Harvester.ts';
import { TILE, WORLD_SCALE, worldX, worldY } from '../world/PlanetGrid.ts';
import { TILE_GAP } from './OffscreenPlanetBuffer.ts';
import type { Camera2D } from './Camera2D.ts';

export const RADAR_STATION_RATIO = 0.5;
export const RADAR_HARVESTER_RATIO = 0.2;
export const radarCellSize = (camera: Camera2D): number =>
  (TILE - TILE_GAP) * WORLD_SCALE * camera.zoom;
export type RadarPoint = {
  x: number;
  y: number;
  actualX: number;
  actualY: number;
  offscreen: boolean;
};
export type RadarContact = RadarPoint & { machine: Harvester };

export function radarPoint(camera: Camera2D, x: number, y: number, inset = 16): RadarPoint {
  const p = camera.worldToScreen(x, y);
  const px = Math.max(camera.left + inset, Math.min(camera.left + camera.width - inset, p.x));
  const py = Math.max(camera.top + inset, Math.min(camera.top + camera.height - inset, p.y));
  return { x: px, y: py, actualX: p.x, actualY: p.y, offscreen: px !== p.x || py !== p.y };
}

export function radarContacts(sim: Simulation, camera: Camera2D): RadarContact[] {
  const inset = Math.max(16, (radarCellSize(camera) * RADAR_HARVESTER_RATIO) / 2 + 8);
  return sim.harvesters.map((machine) => ({
    ...radarPoint(camera, machine.x, machine.y, inset),
    machine,
  }));
}

export class RadarDisplay {
  station: RadarPoint = { x: 0, y: 0, actualX: 0, actualY: 0, offscreen: false };
  contacts: RadarContact[] = [];
  stationSize = 24.5;
  harvesterSize = 9.8;

  drawBackdrop(c: CanvasRenderingContext2D, sim: Simulation, camera: Camera2D): void {
    c.fillStyle = '#0b141c';
    c.fillRect(camera.left, camera.top, camera.width, camera.height);
    const origin = camera.worldToScreen(sim.grid.stationX, sim.grid.stationY);
    const spacing = Math.max(28, 56 * camera.zoom);
    c.strokeStyle = '#15252e';
    c.lineWidth = 1;
    c.beginPath();
    for (
      let x = camera.left + ((((origin.x - camera.left) % spacing) + spacing) % spacing);
      x < camera.left + camera.width;
      x += spacing
    ) {
      c.moveTo(x, camera.top);
      c.lineTo(x, camera.top + camera.height);
    }
    for (
      let y = camera.top + ((((origin.y - camera.top) % spacing) + spacing) % spacing);
      y < camera.top + camera.height;
      y += spacing
    ) {
      c.moveTo(camera.left, y);
      c.lineTo(camera.left + camera.width, y);
    }
    c.stroke();
    c.strokeStyle = '#1b3539';
    for (const radius of [112, 224, 336, 448]) {
      c.beginPath();
      c.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
      c.stroke();
    }
  }

  draw(c: CanvasRenderingContext2D, sim: Simulation, camera: Camera2D, reducedMotion = false): void {
    const cell = radarCellSize(camera);
    this.stationSize = cell * RADAR_STATION_RATIO;
    this.harvesterSize = cell * RADAR_HARVESTER_RATIO;
    this.station = radarPoint(
      camera,
      sim.grid.stationX,
      sim.grid.stationY,
      Math.max(16, this.stationSize / 2 + 4),
    );
    this.contacts = radarContacts(sim, camera);
    c.save();
    c.setLineDash([4, 6]);
    c.strokeStyle = '#49746b';
    c.lineWidth = 1;
    for (const contact of this.contacts) {
      c.beginPath();
      c.moveTo(this.station.x, this.station.y);
      c.lineTo(contact.x, contact.y);
      c.stroke();
    }
    c.setLineDash([]);
    for (const contact of this.contacts) {
      const h = contact.machine;
      if (h.state === 'MINING' && h.target >= 0 && !contact.offscreen) {
        const target = camera.worldToScreen(worldX(h.target), worldY(h.target));
        const dx = target.x - contact.x,
          dy = target.y - contact.y,
          d = Math.hypot(dx, dy);
        if (d > cell / 2) {
          c.strokeStyle = '#b9d7ab';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(
            contact.x + ((dx / d) * this.harvesterSize) / 2,
            contact.y + ((dy / d) * this.harvesterSize) / 2,
          );
          c.lineTo(target.x - ((dx / d) * cell) / 2, target.y - ((dy / d) * cell) / 2);
          c.stroke();
        }
      }
    }
    if (sim.beacon.active) {
      const p = camera.worldToScreen(sim.beacon.x, sim.beacon.y);
      c.strokeStyle = sim.relay ? '#bd91ff' : '#8bd8c5';
      c.lineWidth = 1.2;
      c.strokeRect(p.x - 6, p.y - 6, 12, 12);
    }
    const s = this.station,
      half = this.stationSize / 2;
    c.strokeStyle = '#8bd8c5';
    c.lineWidth = 1.2;
    c.fillStyle = '#0b171f';
    c.fillRect(s.x - half, s.y - half, this.stationSize, this.stationSize);
    c.strokeRect(s.x - half, s.y - half, this.stationSize, this.stationSize);
    c.beginPath();
    c.moveTo(s.x - half * 0.55, s.y);
    c.lineTo(s.x + half * 0.55, s.y);
    c.moveTo(s.x, s.y - half * 0.55);
    c.lineTo(s.x, s.y + half * 0.55);
    c.stroke();
    for (const contact of this.contacts) {
      const h = contact.machine;
      const color = h.state === 'WAITING' || contact.offscreen ? '#ffd166' : '#a0f4cd';
      const r = this.harvesterSize / 2;
      c.save();
      c.translate(contact.x, contact.y);
      c.rotate(
        contact.offscreen
          ? Math.atan2(contact.actualY - contact.y, contact.actualX - contact.x)
          : h.angle,
      );
      if (contact.offscreen) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(r, 0); c.lineTo(-r, -r * 0.7); c.lineTo(-r, r * 0.7);
        c.closePath(); c.fill();
      } else {
        drawHarvesterArtwork(c, h, Math.max(18, this.harvesterSize), sim.time, reducedMotion);
      }
      c.restore();
      if (this.harvesterSize < 3) {
        c.fillStyle = color;
        c.fillRect(Math.floor(contact.x), Math.floor(contact.y), 1, 1);
      }
    }
    c.restore();
  }

  hitStation(x: number, y: number): boolean {
    const half = Math.max(12, this.stationSize / 2 + 3);
    return Math.abs(x - this.station.x) <= half && Math.abs(y - this.station.y) <= half;
  }
  hitHarvester(x: number, y: number): Harvester | undefined {
    const radius = Math.max(18, this.harvesterSize / 2 + 4);
    return this.contacts.find((p) => Math.hypot(x - p.x, y - p.y) <= radius)?.machine;
  }
}
