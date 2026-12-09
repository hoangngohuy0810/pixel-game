import type { HarvesterState } from '../entities/Harvester.ts';
export interface HarvesterVisual {
  state: HarvesterState;
  load: number;
  capacity: number;
  heavy: boolean;
}
/** Original 32px industrial tug, nose points +X. No simulation mutations or assets. */
export function drawHarvesterArtwork(c: CanvasRenderingContext2D, h: HarvesterVisual, size: number, time = 0, reducedMotion = false): void {
  if (!Number.isFinite(size) || size <= 0) return;
  const mining = h.state === 'MINING';
  const traveling = h.state === 'RETURNING' || h.state === 'MOVING_TO_TILE' || h.state === 'PICKUP';
  const cargo = Math.max(0, Math.min(1, h.load / Math.max(1, h.capacity)));
  c.save();
  c.scale(size / 32, size / 32);
  const r = (color: string, x: number, y: number, w: number, height: number) => { c.fillStyle = color; c.fillRect(x,y,w,height); };
  // Simplified overview silhouette keeps nose, paired pods and payload distinct.
  if (size < 12) {
    r('#10232d', -15,-11,29,22);
    r('#adc8c5', -10,-5,23,10);
    r('#527e89', -12,-11,16,4); r('#527e89',-12,7,16,4);
    r(mining ? '#bff4df' : '#e2c881',11,-2,5,4);
    if(cargo > 0) r('#d7aa60',-9,-3,6,6);
    c.restore(); return;
  }
  // Twin protected lift pods, separated from main hull by dark channels.
  r('#0b1d28',-16,-13,26,8); r('#0b1d28',-16,5,26,8);
  r('#527b87',-14,-12,22,6); r('#527b87',-14,6,22,6);
  r('#9bb8b7',-12,-12,17,2); r('#9bb8b7',-12,6,17,2);
  r('#284c5b',-13,-8,20,2); r('#284c5b',-13,10,20,2);
  r('#c6ac70',4,-11,3,3); r('#c6ac70',4,7,3,3);
  // Exhaust length indicates travel, not stochastic flicker; reduced motion static.
  if (traveling) {
    const length = reducedMotion ? 3 : 3 + Math.floor((Math.sin(time * 9) + 1) * 1.5);
    r('#437c89',-16-length,-10,length,3); r('#437c89',-16-length,7,length,3);
    r('#a3d4cf',-17,-10,2,2); r('#a3d4cf',-17,7,2,2);
  }
  r('#0b1d28',-14,-6,27,12);
  r('#6e939a',-12,-5,23,10); r('#bdd0be',-10,-5,18,2);
  r('#365967',-11,3,22,2);
  // Recessed cargo deck: amber payload is visible without relying on status colour.
  r('#1b3540',-11,-3,11,6);
  for(let i=0;i<3;i++) if(cargo > i/3) {
    r(h.heavy ? '#c5b29a' : '#d5a85f',-10+i*3,-2,2,4);
    r('#f0d18a',-10+i*3,-2,2,1);
  }
  // Armoured cockpit, directional nose and independent mining emitter.
  r('#1c424e',1,-4,8,7); r('#78c4c3',2,-3,5,3); r('#c5e2ce',2,-3,4,1);
  r('#243f4b',10,-3,5,6); r('#8aa7a7',11,-2,5,4);
  r(mining ? '#dcffe3' : '#5b989c',15,-1,mining ? 3 : 2,2);
  r(h.state === 'WAITING' ? '#f0c675' : '#8cd6bb',-3,-5,2,2);
  // Two small steady stabilizer feet signal active mining without camera shake.
  if(mining) { r('#b8c6ab',5,-15,2,3); r('#b8c6ab',5,12,2,3); }
  c.restore();
}
