import test from 'node:test';import assert from 'node:assert/strict';
import {Simulation} from '../src/core/Simulation.ts';import {Camera2D} from '../src/render/Camera2D.ts';import {DefenseRenderer} from '../src/render/DefenseRenderer.ts';
test('raid drawing preserves simulation, event queue, and canvas state',()=>{
const sim=new Simulation(68142);sim.pirates.unlocked=true;sim.pirates.pirates.push({id:1,x:280,y:0,hp:36,maxHp:36,damage:9,targetId:null,attackRemaining:0});
const cam=new Camera2D();cam.width=390;cam.height=500;
const before=JSON.stringify(sim.pirates.snapshot());const calls:unknown[][]=[];const ctx=new Proxy({}, {get:(_,k)=>(...a:unknown[])=>calls.push([k,...a]),set:()=>true})as CanvasRenderingContext2D;
new DefenseRenderer().draw(ctx,sim,cam,true);assert.equal(JSON.stringify(sim.pirates.snapshot()),before);assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)?.[0],'restore');assert.ok(calls.some(c=>c[0]==='fillText'&&c[1]==='! NGOÀI RÌA'));
});
