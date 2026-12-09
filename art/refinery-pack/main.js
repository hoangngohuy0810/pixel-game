import {
 createApp, setFrame, PixelBuf, paintSurface, shapeRect, shapePoly, shapeEllipse, shapeOp,
 formFlat, formPlane, formRound, formBevel, formFacet, formRelief, patternOf,
 buildPalette, registerPalette, rampFrom, keyLight, mergeEnv, hexToLinear, OCC_CAST, bakeOcclusion
} from './engine/pixelcore.js';

const W=640,H=360;setFrame(W,H);
export const RAMPS={
 steel:[0x090a0f,0x12151e,0x202b39,0x374b5c,0x6d8597,0xa9c4d4,0xe7f4ff],
 rock:[0x0d141e,0x242e3b,0x435464,0x697c8a,0xa1b6c5,0xd6e6ef],
 cyan:[0x06202f,0x0a354b,0x0c5a7b,0x148ab5,0x38bdf8,0x82e1ff,0xe9fcff],
 purple:[0x160e29,0x30204c,0x57377e,0x8e60c5,0xb38af2,0xddb8ff,0xf5eaff],
 gold:[0x261905,0x53401a,0x8e6d2c,0xc59b39,0xf0cb64,0xffe7a3,0xfff8de],
 white:[0x243243,0x455d73,0x819eaf,0xc6dce8,0xf2fbff]
};
const palette=buildPalette({ramps:[rampFrom(RAMPS.steel.slice(0,5),56),rampFrom(RAMPS.rock,28),rampFrom(RAMPS.cyan,28),rampFrom(RAMPS.purple,24),rampFrom(RAMPS.gold,24),rampFrom(RAMPS.white,12)],colors:[0x090a0f,0x12151e,0x38bdf8,0x020407]});
registerPalette('refinery',palette);
const ENV=mergeEnv({
 palette:'refinery',ambient:{near:[.025,.035,.05],far:[.015,.023,.035],form:.5},
 sun:{color:[.82,.92,1],intensity:.55},fog:{density:0},
 bloom:{enabled:true,gain:.18,threshold:.7,halo:0},lights:{dither:0,gain:1,wobble:.035,breath:0,arrive:0},
 grade:{exposure:1,contrast:1,saturation:1,dither:0},litClamp:1,gi:{enabled:false,intensity:0,sky:[0,0,0]},
 background:[.002,.003,.006]
},keyLight({azimuth:110,elevation:65}));
let layers=[],mask=new Uint8Array(W*H),selection='preview',app;
const LIGHTS=[
 {x:270,y:227,radius:170,aspect:.6,color:hexToLinear(0xe9f6ff),intensity:1.1,soft:true,kind:'point'},
 {x:553,y:263,radius:74,color:hexToLinear(0x38bdf8),intensity:.65,soft:true,kind:'point'}
];
function buf(){return new PixelBuf(W,H);}
function surf(pb,s,ramp=RAMPS.steel,body=2,form=null,extra={}){
 const {z=.44,emis=0,occ=OCC_CAST,light={receive:1,gloss:.2},...rest}=extra;
 paintSurface(pb,s,form??formBevel(s,{width:2,profile:'chamfer',tilt:.6,depth:1}),
 {ramp,body,emis,occ,light:{...light,gloss:(light.gloss??.2)*.08},...rest},{z,ztest:false});
}
function rect(pb,x,y,w,h,r=RAMPS.steel,b=2,f=null,e={}){surf(pb,shapeRect(x,y,w,h),r,b,f,e);}
function poly(pb,pts,r=RAMPS.steel,b=2,f=null,e={}){surf(pb,shapePoly(pts),r,b,f,e);}
function plain(pb,s,color,z=.44,emis=0){
 pb.brush({z,occ:0,emis,nx:0,ny:0,mat:{unlit:true},ztest:false});
 for(let yy=0;yy<s.h;yy++)for(let xx=0;xx<s.w;xx++)if(s.m[yy*s.w+xx])pb.put(s.x+xx,s.y+yy,color);
}
function bolt(pb,x,y,z=.44){rect(pb,x,y,4,4,RAMPS.steel,3,null,{z});rect(pb,x+1,y+1,2,1,RAMPS.steel,5,formFlat(),{z:z-.002});}
const aperture=shapePoly([222,35,418,35,442,59,442,138,424,156,216,156,198,138,198,59]);
function background(){
 const sky=buf(),wall=buf(),shell=buf(),bench=buf(),fore=buf();
 plain(sky,shapeRect(0,0,W,H),0x090a0f,.96);
 const body=shapePoly([293,155,302,137,312,126,322,114,343,110,362,101,383,104,407,110,429,124,452,145,467,175,475,207,290,207]);
 const asteroid=shapeOp(body,aperture,'and');
 surf(sky,asteroid,RAMPS.rock,3,formFacet(formRound({of:'sphere',box:[294,103,176,176],light:[.7,-1],bands:5}),{cell:18,seed:33,tilt:.8}),{z:.91,occ:0,light:{receive:3,gloss:.15}});
 // Directly sunlit rim: distinct outward-facing facets, not an outline around the asteroid.
 const rim=shapeOp(shapePoly([303,137,316,119,340,109,360,101,384,103,400,107,417,118,414,123,391,114,369,111,348,117,327,126,312,143]),aperture,'and');
 surf(sky,rim,RAMPS.white,4,formPlane({pitch:20,yaw:-25}),{z:.90,occ:0,light:{receive:1.3,gloss:.5}});
 for(const [x,y]of [[230,54],[270,110],[407,66],[255,136],[345,51]])plain(sky,shapeRect(x,y,2,1),0x819eaf,.96);
 const wallShape=shapeOp(shapeRect(45,10,550,182),aperture,'sub');
 surf(wall,wallShape,RAMPS.steel,2,formPlane({yaw:60,pitch:8}),{z:.78,occ:0});
 rect(wall,451,20,144,151,RAMPS.steel,2,formPlane({yaw:-60,pitch:8}),{z:.775,occ:0});
 // Quiet broad pressure panels. Seams and recessed joints remain structural.
 for(const x of [65,174,463,574])rect(wall,x,26,2,151,RAMPS.steel,0,formFlat(),{z:.77,occ:0});
 rect(wall,60,171,520,7,RAMPS.steel,1,null,{z:.77,occ:0});
 poly(shell,[0,0,640,0,595,20,45,20],RAMPS.steel,1,formPlane({pitch:-35}),{z:.64,occ:0});
 poly(shell,[0,0,45,20,62,181,17,327,0,360],RAMPS.steel,2,formPlane({yaw:48}),{z:.64,occ:0});
 poly(shell,[640,0,595,20,578,181,623,327,640,360],RAMPS.steel,1,formPlane({yaw:-48}),{z:.64,occ:0});
 const ring=shapeOp(shapePoly([220,27,422,27,451,56,451,141,428,165,212,165,189,141,189,56]),aperture,'sub');
 surf(shell,ring,RAMPS.steel,3,formBevel(ring,{width:3,profile:'chamfer',tilt:.85}),{z:.63,occ:0,light:{receive:1,gloss:.45}});
 for(const [x,y]of [[210,43],[430,43],[203,141],[435,141]])bolt(shell,x,y,.625);
 // Empty brushed-metal bench, a pitched work surface with a protective perimeter.
 poly(bench,[76,183,564,183,630,325,10,325],RAMPS.steel,1,formPlane({pitch:44,origin:[320,325],horizon:128}),{z:.49,occ:0,light:{receive:1,gloss:.38}});
 poly(bench,[88,190,552,190,612,317,28,317],RAMPS.steel,2,formPlane({pitch:44,origin:[320,317],horizon:128}),{z:.485,occ:0,light:{receive:1,gloss:.3}});
 poly(bench,[76,183,564,183,567,189,73,189],RAMPS.steel,3,formPlane({pitch:20}),{z:.48,occ:0});
 poly(bench,[10,325,630,325,624,335,16,335],RAMPS.steel,3,formPlane({pitch:-30}),{z:.47,occ:0});
 for(const [x,y]of [[82,188],[552,188],[27,323],[609,323]])bolt(bench,x,y,.465);
 // A recessed horizontal joint at the back; no decorative objects in the work area.
 rect(bench,131,194,378,1,RAMPS.steel,0,formFlat(),{z:.46,occ:0});
 // Cold white articulated task light.
 poly(bench,[151,182,160,182,179,110,173,108],RAMPS.steel,3,formPlane({yaw:30}),{z:.43,occ:0});
 poly(bench,[175,104,181,109,229,119,235,112],RAMPS.steel,3,formPlane({pitch:40}),{z:.425,occ:0});
 rect(bench,171,104,11,11,RAMPS.steel,3,null,{z:.42,occ:0});
 poly(bench,[228,104,271,110,282,123,220,120],RAMPS.steel,3,null,{z:.415,occ:0});
 poly(bench,[222,120,280,123,275,127,223,124],RAMPS.white,4,formPlane({pitch:60}),{z:.41,emis:110,occ:0});
 // Left ore feed with a cuffed tube and a wide, empty slanted mouth.
 const tube=shapeRect(73,78,29,105);
 surf(bench,tube,RAMPS.steel,3,formRound({of:'cylinder',box:[73,78,29,105],bands:5}),{z:.43,occ:OCC_CAST});
 for(const y of [83,117,152])rect(bench,69,y,37,7,RAMPS.steel,3,null,{z:.425,occ:0});
 poly(bench,[73,171,101,171,136,204,120,221,76,189],RAMPS.steel,3,formPlane({yaw:35,pitch:20}),{z:.42});
 const mouth=shapePoly([98,196,135,207,134,227,100,234,82,218]);
 surf(bench,mouth,RAMPS.steel,3,formBevel(mouth,{width:4,profile:'chamfer',tilt:.9}),{z:.41});
 plain(bench,shapePoly([100,203,127,211,126,222,102,226,91,217]),0x090a0f,.405);
 // Cyan funnel: thick top lip, dark aperture, visibly different sloping front and neck.
 const funnel=shapePoly([520,220,589,220,605,246,586,271,567,298,542,298,520,269,503,246]);
 surf(bench,funnel,RAMPS.steel,3,formBevel(funnel,{width:3,profile:'chamfer',tilt:.9}),{z:.42,occ:0});
 poly(bench,[510,244,598,244,577,270,533,270],RAMPS.steel,2,formPlane({pitch:40}),{z:.415,occ:0,light:{receive:1,gloss:.45}});
 poly(bench,[533,270,577,270,565,295,544,295],RAMPS.steel,3,formPlane({pitch:25}),{z:.41,occ:0});
 plain(bench,shapePoly([521,228,588,228,595,241,512,241]),0x090a0f,.405);
 poly(bench,[520,225,590,225,593,228,517,228],RAMPS.cyan,4,formPlane({pitch:40}),{z:.40,emis:100,occ:0,light:{receive:.4,gloss:.45}});
 rect(bench,545,278,20,7,RAMPS.cyan,4,null,{z:.40,emis:105,occ:0});
 rect(bench,545,290,20,3,RAMPS.cyan,3,formFlat(),{z:.40,emis:80,occ:0});
 // Near fascia and the shaded footwell are architecture, with no character/body silhouettes.
 poly(fore,[16,331,624,331,640,360,0,360],RAMPS.steel,2,formPlane({pitch:-35}),{z:.27,occ:0});
 rect(fore,38,339,564,4,RAMPS.steel,2,formFlat(),{z:.265,occ:0});
 return [{pb:sky,z:.94,name:'space'},{pb:wall,z:.78,name:'rear'},{pb:shell,z:.64,name:'shell'},{pb:bench,z:.48,name:'play'},{pb:fore,z:.27,name:'fore'}];
}
const ROCK_OUTLINE=[15,9,28,5,44,9,54,21,55,37,46,50,29,55,14,49,7,36,8,20];
function translated(pts,x,y){return pts.map((v,i)=>v+(i%2?y:x));}
function crystal(pb,x,y,color='cyan',size=1){
 const r=RAMPS[color],pts=[11,3,21,5,27,14,17,29,5,17,5,9].map(v=>Math.round(v*size));
 const s=shapePoly(translated(pts,x,y));surf(pb,s,r,3,formFacet(formRound({of:'sphere',box:[x,y,32*size,32*size],bands:4}),{cell:12*size,seed:41,tilt:.75}),{z:.37,occ:0,emis:105,light:{receive:.5,gloss:.55}});
 poly(pb,translated([11*size,3*size,14*size,13*size,6*size,16*size],x,y),r,5,formPlane({yaw:25}),{z:.365,occ:0,emis:120});
}
function geode(pb,x,y,state=0,color='cyan'){
 const shape=shapePoly(translated(ROCK_OUTLINE,x,y));
 if(state<2){
  surf(pb,shape,RAMPS.rock,3,formFacet(formRelief({shape,round:4,bulge:.4,seed:27,tilt:.8}),{cell:13,seed:14,tilt:.65,shear:.4}),{z:.40,occ:OCC_CAST,light:{receive:1,gloss:.1}});
  // A few structural chipped faces, all under the same computed cold key.
  poly(pb,translated([15,9,28,5,28,16,18,22,10,20],x,y),RAMPS.rock,3,formPlane({pitch:40,yaw:20}),{z:.395});
  poly(pb,translated([28,16,42,12,52,23,43,30,30,26],x,y),RAMPS.rock,3,formPlane({yaw:-40,pitch:15}),{z:.394});
  poly(pb,translated([13,33,28,29,34,42,22,48,14,44],x,y),RAMPS.rock,3,formPlane({pitch:-30,yaw:20}),{z:.393});
  if(state===1){
   const crack=shapePoly(translated([29,7,32,7,33,17,28,25,32,30,29,39,34,50,30,52,25,40,28,31,24,26,29,17],x,y));
   surf(pb,crack,RAMPS[color],4,formFlat(),{z:.38,emis:115,occ:0,light:{receive:.4,gloss:.3}});
   poly(pb,translated([27,26,20,29,13,25,12,28,20,32,29,29],x,y),RAMPS[color],3,formFlat(),{z:.379,emis:100,occ:0});
   poly(pb,translated([30,36,40,32,48,35,49,38,40,36,31,40],x,y),RAMPS[color],4,formFlat(),{z:.378,emis:115,occ:0});
  }
 }else{
  // Fully split: independent open halves, pale fracture planes and a free core.
  const left=shapePoly(translated([10,18,22,13,28,24,23,34,26,47,15,54,4,45,3,30],x,y));
  const right=shapePoly(translated([38,14,51,17,61,30,59,46,48,54,36,47,41,34,36,25],x,y));
  surf(pb,left,RAMPS.rock,3,formFacet(formRelief({shape:left,round:3,seed:13}),{cell:12,seed:29,tilt:.65}),{z:.40});
  surf(pb,right,RAMPS.rock,3,formFacet(formRelief({shape:right,round:3,seed:17}),{cell:12,seed:71,tilt:.65}),{z:.40});
  poly(pb,translated([22,13,28,24,23,34,26,47,19,46,17,33,22,24,17,18],x,y),RAMPS.rock,4,formPlane({yaw:-40}),{z:.395});
  poly(pb,translated([38,14,44,20,41,32,44,43,39,47,36,47,41,34,36,25],x,y),RAMPS.rock,4,formPlane({yaw:40}),{z:.395});
  poly(pb,translated([23,24,25,27,22,33,24,42,21,43,19,33],x,y),RAMPS[color],4,formFlat(),{z:.39,emis:100,occ:0});
  poly(pb,translated([38,25,40,31,38,40,40,44,43,41,41,31],x,y),RAMPS[color],4,formFlat(),{z:.39,emis:100,occ:0});
  if(state!==3)crystal(pb,x+22,y+16,color,.65);
 }
}
function cursor(pb,x,y,active=false){
 const body=shapePoly(translated([10,5,29,5,34,12,32,28,28,34,11,34,7,26,6,13],x,y));
 surf(pb,body,RAMPS.steel,3,formBevel(body,{width:3,profile:'chamfer',tilt:.85}),{z:.38,occ:0,light:{receive:1,gloss:.4}});
 poly(pb,translated([9,12,13,8,25,8,29,13,28,24,11,24],x,y),RAMPS.steel,2,formPlane({pitch:18}),{z:.375,occ:0});
 rect(pb,x+8,y+14,3,12,RAMPS.cyan,4,formFlat(),{z:.37,emis:90,occ:0});
 rect(pb,x+29,y+14,3,12,RAMPS.cyan,4,formFlat(),{z:.37,emis:90,occ:0});
 poly(pb,translated([12,33,28,33,25,42,15,42],x,y),RAMPS.steel,4,formPlane({pitch:40}),{z:.37,occ:0});
 rect(pb,x+14,y+39,12,4,RAMPS.cyan,5,formFlat(),{z:.36,emis:120,occ:0});
 poly(pb,translated([16,43,24,43,22,47,18,47],x,y),RAMPS.cyan,5,formFlat(),{z:.355,emis:125,occ:0});
 for(const sy of [12,17,22])rect(pb,x+16,y+sy,8,2,RAMPS.steel,0,formFlat(),{z:.365,occ:0});
 if(active){poly(pb,translated([17,47,23,47,25,53,15,53],x,y),RAMPS.cyan,4,formFlat(),{z:.35,emis:130,occ:0});rect(pb,x+19,y+47,2,8,RAMPS.white,4,formFlat(),{z:.345,emis:130,occ:0});}
}
function rail(pb,x,y,withHead=true){
 rect(pb,x+2,y+8,476,19,RAMPS.steel,3,null,{z:.38,occ:0,light:{receive:1,gloss:.4}});
 rect(pb,x+12,y+13,456,7,RAMPS.steel,0,formFlat(),{z:.375,occ:0});
 rect(pb,x+14,y+12,452,2,RAMPS.steel,5,formPlane({pitch:40}),{z:.37,occ:0});
 rect(pb,x+14,y+22,452,2,RAMPS.steel,4,formPlane({pitch:-40}),{z:.37,occ:0});
 for(const cx of [5,459]){rect(pb,x+cx,y+4,16,26,RAMPS.steel,4,null,{z:.37,occ:0});bolt(pb,x+cx+6,y+7,.365);bolt(pb,x+cx+6,y+22,.365);}
 if(withHead)carriage(pb,x+220,y+8);
}
function carriage(pb,x,y){
 rect(pb,x+2,y+3,36,22,RAMPS.steel,3,null,{z:.365,occ:0});
 rect(pb,x+7,y+3,26,3,RAMPS.steel,5,formPlane({pitch:25}),{z:.36,occ:0});
 rect(pb,x+10,y+11,20,9,RAMPS.steel,1,formFlat(),{z:.355,occ:0});
 poly(pb,translated([10,25,30,25,27,41,23,49,17,49,13,41],x,y),RAMPS.steel,3,formBevel(shapePoly(translated([10,25,30,25,27,41,23,49,17,49,13,41],x,y)),{width:2}),{z:.35,occ:0});
 rect(pb,x+15,y+42,10,4,RAMPS.cyan,4,formFlat(),{z:.345,emis:110,occ:0});
 rect(pb,x+17,y+47,6,4,RAMPS.cyan,5,formFlat(),{z:.34,emis:120,occ:0});
}
function debris(pb,x,y,n){
 const silhouettes=[[2,4,7,2,10,5,8,9,3,8],[3,2,9,3,10,7,5,10,1,7],[1,4,5,1,10,4,8,8,4,10],[2,1,7,3,9,8,4,10,1,6],[4,1,9,4,7,10,2,8,1,3],[1,3,6,2,10,6,8,10,2,9]];
 const s=shapePoly(translated(silhouettes[n%6],x,y));surf(pb,s,RAMPS.rock,3,formBevel(s,{width:2,tilt:.7}),{z:.4,occ:0});
}
function pulse(pb,x,y){poly(pb,translated([4,0,8,0,8,14,10,24,7,37,8,47,3,47,4,34,2,23,4,13],x,y),RAMPS.cyan,4,formFlat(),{z:.35,emis:120,occ:0});rect(pb,x+5,y,2,47,RAMPS.white,4,formFlat(),{z:.34,emis:130,occ:0});}
function spark(pb,x,y){for(const pts of [[11,1,13,1,13,8,11,8],[1,10,8,10,8,12,1,12],[15,10,23,10,23,12,15,12],[10,15,13,15,13,23,10,23],[4,3,6,3,10,8,8,9],[18,3,20,4,16,9,14,8]])poly(pb,translated(pts,x,y),RAMPS.cyan,5,formFlat(),{z:.35,emis:120,occ:0});}
export const assets=[];
function asset(id,w,h,painter,anchor,layer){assets.push({id,w,h,painter,anchor,layer});}
asset('background/refinery-chamber',640,360,null,[0,0],0);
asset('geodes/geode-intact',64,64,(p,x,y)=>geode(p,x,y,0),[32,54],1);
for(const color of ['cyan','purple','gold']){
 asset('geodes/geode-cracked-'+color,64,64,(p,x,y)=>geode(p,x,y,1,color),[32,54],1);
 asset('geodes/geode-split-'+color,64,64,(p,x,y)=>geode(p,x,y,2,color),[32,54],1);
 asset('crystals/'+(color==='cyan'?'energy-cyan':'rare-core-'+color),32,32,(p,x,y)=>crystal(p,x,y,color),[16,28],3);
}
asset('tools/cursor-emitter-idle',40,56,(p,x,y)=>cursor(p,x,y),[20,47],4);
asset('tools/cursor-emitter-active',40,56,(p,x,y)=>cursor(p,x,y,true),[20,47],4);
asset('automation/laser-rail',480,80,(p,x,y)=>rail(p,x,y),[240,8],2);
asset('automation/rail-only',480,40,(p,x,y)=>rail(p,x,y,false),[240,8],2);
asset('automation/laser-carriage',40,56,(p,x,y)=>carriage(p,x,y),[20,49],2);
for(const c of ['cyan','purple','gold'])asset('geodes/geode-empty-halves-'+c,64,64,(p,x,y)=>geode(p,x,y,3,c),[32,54],1);
for(let i=0;i<6;i++)asset('particles/debris-grey-0'+(i+1),12,12,(p,x,y)=>debris(p,x,y,i),[6,6],3);
asset('effects/laser-pulse',12,48,(p,x,y)=>pulse(p,x,y),[6,0],3);
asset('effects/impact-spark',24,24,(p,x,y)=>spark(p,x,y),[12,12],3);

function rebuild(id='preview'){
 selection=id;mask.fill(0);
 if(id==='preview'||id==='background/refinery-chamber'){
  layers=background();
  if(id==='preview'){
   const p=layers.find(l=>l.name==='play').pb;
   geode(p,208,226,0);geode(p,292,220,1,'cyan');geode(p,386,226,2,'purple');
   rail(p,80,158);spark(p,404,248);
   for(let i=0;i<6;i++)debris(p,383+(i*17%50),273+(i*7%17),i);
   crystal(p,456,263,'cyan');crystal(p,484,248,'gold');cursor(p,398,184,true);
  }mask.fill(255);
 }else{
  const a=assets.find(a=>a.id===id);if(!a)throw new Error('Unknown asset '+id);
  const p=buf(),x=Math.floor((W-a.w)/2),y=180;a.painter(p,x,y);
  layers=[{pb:p,z:.42,name:'play'}];
  for(let i=0;i<W*H;i++)if(p.aux[i*4])mask[i]=255;
 }
 app.setLayers(layers.map(l=>l.pb.toLayer(l.name,l.z,l.name==='space'?[.25,.25]:l.name==='rear'?[.5,.5]:l.name==='shell'?[.75,.75]:l.name==='fore'?[1.1,1.1]:[1,1])));
}
const scene=host=>({
 camera:{x:0,y:0},
 enter(){app=host;host.renderer.setEnvironment(ENV);host.renderer.preloadPalette('refinery');rebuild(new URLSearchParams(location.search).get('asset')??'preview');},
 render(r){for(const l of LIGHTS)r.addLight(l);if(selection==='preview')r.addLight({x:332,y:207,radius:36,color:hexToLinear(0x38bdf8),intensity:.35,soft:true});},
 set(o){if(o.asset)rebuild(o.asset);},
 inspect:()=>({asset:selection,regions:5,warnings:[],palette:palette.length}),
 boxes:()=>[]
});
app=await createApp({canvas:document.getElementById('view'),width:W,height:H,seed:817,rendererOptions:{nopasses:['gi','shafts']},scenes:{main:scene},initial:'main'});
app.start();
window.__pack={
 list:()=>assets.map(({painter,...a})=>a),palette,
 async capture(id,scale=1){
  await window.__px.time(0);window.__px.set({asset:id});
  window.__px.capture('final',1);const cap=app.renderer.capture('final');
  const a=assets.find(a=>a.id===id),isBg=id==='background/refinery-chamber',w=isBg?W:a.w,h=isBg?H:a.h;
  const x=isBg?0:Math.floor((W-w)/2),y=isBg?0:180,data=new Uint8ClampedArray(w*h*4);
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const si=(y+yy)*W+x+xx,di=(yy*w+xx)*4,alpha=isBg?255:mask[si];if(alpha){data[di]=cap.data[si*4];data[di+1]=cap.data[si*4+1];data[di+2]=cap.data[si*4+2];data[di+3]=alpha;}}
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
  if(scale===1)return c.toDataURL('image/png');
  const out=document.createElement('canvas');out.width=w*scale;out.height=h*scale;const g=out.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(c,0,0,out.width,out.height);return out.toDataURL('image/png');
 }
};




