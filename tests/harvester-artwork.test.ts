import test from 'node:test';
import assert from 'node:assert/strict';
import { drawHarvesterArtwork } from '../src/render/HarvesterArtwork.ts';
import type { HarvesterState } from '../src/entities/Harvester.ts';
test('harvester visuals are read-only, bounded and restore context in every state/LOD',()=>{
for(const state of ['IDLE','MOVING_TO_TILE','MINING','PICKUP','RETURNING','WAITING'] as HarvesterState[]) for(const size of [5,18,32,64]) {
const h=Object.freeze({state,load:2,capacity:3,heavy:false}); const calls: unknown[][]=[];
const c=new Proxy({}, {get:(_,k)=>(...a:unknown[])=>calls.push([k,...a]),set:()=>true}) as CanvasRenderingContext2D;
drawHarvesterArtwork(c,h,size,12,true);
assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)?.[0],'restore');
for(const [kind,x,y,w,height] of calls) if(kind==='fillRect') {assert.ok(Number(x)>=-22 && Number(x)+Number(w)<=18);assert.ok(Number(y)>=-15&&Number(y)+Number(height)<=15);}
}});
test('reduced motion sprite is independent of time',()=>{
const draw=(time:number)=>{const calls:unknown[][]=[];const c=new Proxy({}, {get:(_,k)=>(...a:unknown[])=>calls.push([k,...a]),set:()=>true}) as CanvasRenderingContext2D;drawHarvesterArtwork(c,{state:'RETURNING',load:1,capacity:1,heavy:false},32,time,true);return calls;};assert.deepEqual(draw(0),draw(12));
});
