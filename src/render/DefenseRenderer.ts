import type { Simulation } from '../core/Simulation.ts';
import type { PirateEvent } from '../core/PirateSystem.ts';
import type { Camera2D } from './Camera2D.ts';
import { radarPoint } from './RadarDisplay.ts';
import { drawPirateArtwork } from './PirateArtwork.ts';
export class DefenseRenderer {
 private effects: {x:number;y:number;fromX:number;fromY:number;until:number;shot:boolean}[]=[];
 private positions=new Map<number,{x:number;y:number}>();
 private endedUntil=0;
 handleEvent(e:PirateEvent,sim:Simulation):void {
  const sys=sim.pirates;
  if(e.type==='raid-end'){this.endedUntil=sys.time+2;this.effects=[];return;}
  if(e.type==='raid-start') this.endedUntil=0;
  const p=sys.pirates.find(p=>p.id===e.pirateId) ?? this.positions.get(e.pirateId??-1);
  const h=sim.harvesters.find(h=>h.id===e.harvesterId);
  const target=e.type==='station-shot'?p:e.type==='harvester-hit'?h:e.type==='station-hit'?{x:sim.grid.stationX,y:sim.grid.stationY}:undefined;
  if(!target)return;
  this.effects.push({x:target.x,y:target.y,fromX:e.type==='station-shot'?sim.grid.stationX:p?.x??target.x,fromY:e.type==='station-shot'?sim.grid.stationY:p?.y??target.y,until:sys.time+.25,shot:e.type==='station-shot'});
  if(this.effects.length>20)this.effects.shift();
 }
 draw(c:CanvasRenderingContext2D,sim:Simulation,cam:Camera2D,reduced:boolean):void {
  const sys=sim.pirates;
  c.save();c.beginPath();c.rect(cam.left,cam.top,cam.width,cam.height);c.clip();
  const bar=(x:number,y:number,value:number,max:number,color:string)=>{c.fillStyle='#09131d';c.fillRect(x-15,y,30,4);c.fillStyle=color;c.fillRect(x-14,y+1,28*Math.max(0,Math.min(1,value/Math.max(1,max))),2);};
  c.font='10px monospace';c.textAlign='center';
  for(const p of sys.pirates){
   this.positions.set(p.id,{x:p.x,y:p.y});
   const point=radarPoint(cam,p.x,p.y,22);
   const target=p.targetId===null?null:sim.harvesters.find(h=>h.id===p.targetId&&h.recoveryRemaining<=0&&h.hull>0);
   const dest=target??{x:sim.grid.stationX,y:sim.grid.stationY};
   const angle=point.offscreen?Math.atan2(point.actualY-point.y,point.actualX-point.x):Math.atan2(dest.y-p.y,dest.x-p.x);
   c.save();c.translate(point.x,point.y);c.rotate(angle);drawPirateArtwork(c,Math.max(22,Math.min(32,18*cam.zoom)));c.restore();
   bar(point.x,point.y+17,p.hp,p.maxHp,'#eaa083');
   c.fillStyle='#f3c0a7';c.fillText(point.offscreen?'! NGOÀI RÌA':'CƯỚP',Math.max(cam.left+42,Math.min(cam.left+cam.width-42,point.x)),Math.max(cam.top+12,point.y-18));
   // Only highlight a target already selected by the simulation, never an inferred one.
   if(sys.reactionRemaining<=0&&target){const t=radarPoint(cam,target.x,target.y,22);if(!t.offscreen){c.strokeStyle='#b87379';c.lineWidth=1;c.strokeRect(t.x-13,t.y-13,26,26);}}
  }
  for(const id of this.positions.keys())if(!sys.pirates.some(p=>p.id===id))this.positions.delete(id);
  if(sys.active||sys.stationHp<sys.maxStationHp){const s=radarPoint(cam,sim.grid.stationX,sim.grid.stationY,22);bar(s.x,s.y+21,sys.stationHp,sys.maxStationHp,'#8fd0bc');}
  for(const h of sim.harvesters){if(!sys.unlocked&&h.recoveryRemaining<=0)continue;const p=radarPoint(cam,h.x,h.y,22);if(p.offscreen)continue;
   if(sys.active||h.hull<h.maxHull||h.recoveryRemaining>0){bar(p.x,p.y+16,h.hull,h.maxHull,'#a9d2ab');if(h.maxArmor>0)bar(p.x,p.y+21,h.armor,h.maxArmor,'#7bc6df');}
   if(h.recoveryRemaining>0||sim.fleetRetreat){c.fillStyle='#d3cfac';c.fillText(h.recoveryRemaining>0?`SỬA ${Math.ceil(h.recoveryRemaining)}s`:'RÚT VỀ',p.x,p.y-17);}
  }
  this.effects=this.effects.filter(e=>e.until>sys.time);
  for(const e of this.effects){const p=cam.worldToScreen(e.x,e.y);if(!cam.containsScreenPoint(p.x,p.y))continue;c.strokeStyle=e.shot?'#acd8cb':'#e1a088';c.lineWidth=1.5;
   if(!reduced){const from=cam.worldToScreen(e.fromX,e.fromY);c.beginPath();c.moveTo(from.x,from.y);c.lineTo(p.x,p.y);c.stroke();}
   c.strokeRect(p.x-7,p.y-7,14,14);
  }
  if(this.endedUntil>sys.time){c.fillStyle='#15232d';c.fillRect(cam.left+10,cam.top+10,220,26);c.fillStyle='#c6cbb7';c.textAlign='left';c.fillText('Đợt tập kích đã kết thúc',cam.left+20,cam.top+27);}
  c.restore();
 }
}
