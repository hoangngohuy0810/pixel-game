import { chromium } from '@playwright/test';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {decodePNG,encodePNG} from '../.agents/skills/pixelcore/scripts/lib/png.mjs';
import {resizeNearest,blit,createImage,fillRect} from '../.agents/skills/pixelcore/scripts/lib/image.mjs';
function paste(dst,src,x=0,y=0){return blit(dst,src,x,y,{blend:true});}
const OUT=path.resolve('exports/refinery-16bit');
await mkdir(OUT,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
const errors=[],failures=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 page.setDefaultTimeout(180000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('requestfailed',r=>failures.push(r.url()));
 await page.goto('http://localhost:8191/?asset=background/refinery-chamber',{waitUntil:'load',timeout:180000});
 await page.waitForFunction(()=>window.__pack&&window.__px?.ready);
 const assets=await page.evaluate(()=>window.__pack.list()),images=new Map(),report=[];
 await writeFile(path.join(OUT,'palette.json'),JSON.stringify(await page.evaluate(()=>window.__pack.palette.map(n=>'#'+n.toString(16).padStart(6,'0'))),null,2));
 for(const a of assets){
  let png;
  if(process.argv.includes('--cached')&&!(a.layer===0&&process.argv.includes('--refresh-background'))){try{png=await readFile(path.join(OUT,'native',a.id+'.png'));}catch{}}
  if(!png){const url=await page.evaluate(async id=>await window.__pack.capture(id),a.id);png=Buffer.from(url.split(',')[1],'base64');}
  const im=decodePNG(png);
  assert.equal(im.width,a.w);assert.equal(im.height,a.h);
  let solid=0,clear=0;const colors=new Set(),alphas=new Set();
  for(let i=0;i<im.data.length;i+=4){
   const alpha=im.data[i+3];alphas.add(alpha);
   if(alpha){solid++;colors.add((im.data[i]<<16)|(im.data[i+1]<<8)|im.data[i+2]);}else{
    clear++;assert.equal(im.data[i]+im.data[i+1]+im.data[i+2],0,'Transparent RGB must be zero');
   }
  }
  assert(solid>0,'Asset must not be empty');assert(colors.size<=256,'Pixel palette overflow');
  if(a.layer===0)assert.equal(clear,0);else assert(clear>0&&alphas.size===2&&alphas.has(0)&&alphas.has(255),'Sprite alpha must be crisp');
  for(const [dir,scale]of[['native',1],['3x',3]]){
   const target=path.join(OUT,dir,a.id+'.png');await mkdir(path.dirname(target),{recursive:true});
   const out=scale===1?im:resizeNearest(im,im.width*scale,im.height*scale);
   const bytes=encodePNG(out);await writeFile(target,bytes);
   const decoded=decodePNG(bytes);
   for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){
    const si=(Math.floor(y/scale)*im.width+Math.floor(x/scale))*4,di=(y*out.width+x)*4;
    for(let c=0;c<4;c++)assert.equal(decoded.data[di+c],im.data[si+c],'Nearest pixel mismatch');
   }
  }
  images.set(a.id,im);
  report.push({id:a.id,width:im.width,height:im.height,opaquePixels:solid,transparentPixels:clear,colors:colors.size,alpha:[...alphas].sort(),sha256:createHash('sha256').update(encodePNG(im)).digest('hex')});
  console.log('exported '+a.id+' '+im.width+'x'+im.height+' '+colors.size+' colors');
 }
 assert.equal(errors.length,0,errors.join('\n'));assert.equal(failures.length,0,failures.join('\n'));
 const glErrors=await page.evaluate(()=>{const gl=document.getElementById('view').getContext('webgl2'),out=[];for(let i=0;i<16;i++){const e=gl.getError();if(e===gl.NO_ERROR)break;out.push(e);}return out;});assert.equal(glErrors.length,0,'WebGL errors');
 // Assemble FROM exported pixels, preserving the same one-pixel density and explicit layer order.
 const scene=(auto=false)=>{
  const out=createImage(640,360);paste(out,images.get('background/refinery-chamber'));
  for(const [id,x,y]of[['geode-intact',208,226],['geode-cracked-cyan',292,220],['geode-split-purple',386,226]])paste(out,images.get('geodes/'+id),x,y);
  if(auto)paste(out,images.get('automation/laser-rail'),80,158);
  for(let i=0;i<6;i++)paste(out,images.get('particles/debris-grey-0'+(i+1)),383+(i*17%50),273+(i*7%17));
  paste(out,images.get('crystals/energy-cyan'),456,263);paste(out,images.get('crystals/rare-core-gold'),484,248);
  paste(out,images.get('effects/impact-spark'),404,248);
  paste(out,images.get('tools/cursor-emitter-active'),398,200);return out;
 };
 await mkdir(path.join(OUT,'previews'),{recursive:true});
 for(const auto of[false,true]){const im=scene(auto);await writeFile(path.join(OUT,'previews',auto?'assembled-automation.png':'assembled-manual.png'),encodePNG(resizeNearest(im,1920,1080)));}
 // Label-free checkerboard proof sheet. Filenames are shown separately in the HTML gallery.
 const sprites=assets.filter(a=>a.layer!==0),sheet=createImage(640,480,[18,21,30,255]);
 for(let y=0;y<480;y+=8)for(let x=0;x<640;x+=8)if(((x+y)/8)%2===0)fillRect(sheet,x,y,8,8,[28,35,47,255]);
 let slot=0;for(const a of sprites){if(a.w>100)continue;const x=20+(slot%8)*78,y=20+Math.floor(slot/8)*100;paste(sheet,images.get(a.id),x,y);slot++;}
 paste(sheet,images.get('automation/laser-rail'),80,340);paste(sheet,images.get('automation/rail-only'),80,425);
 await writeFile(path.join(OUT,'previews','sprites-checkerboard.png'),encodePNG(resizeNearest(sheet,1280,960)));
 const manifest={name:'Crust & Core - Refinery Chamber POV',version:1,style:'16-bit pixel art',nativeFrame:[640,360],pngEncoding:'RGB/RGBA 8 bits per channel; 16-bit denotes visual style',scales:[1,3],alpha:'straight; hard 0/255; hidden RGB zero',filter:'nearest',light:{keyAzimuth:110,keyElevation:65,whiteLamp:[247,124],whitePool:[270,227],cyanFunnel:[553,263]},layerOrder:['background','geodes','automation','particles/crystals/effects','tools'],placements:{tablePolygon:[[88,190],[552,190],[612,317],[28,317]],safeWorkArea:[166,205,332,105],oreFeedAnchor:[109,215],funnelCollectAnchor:[554,235],automationTopLeft:[80,158]},assets:assets.map(a=>({id:a.id,file:'native/'+a.id+'.png',file3x:'3x/'+a.id+'.png',size:[a.w,a.h],anchor:a.anchor,layer:a.layer,notes:a.id.includes('rail')?'Only show after automation unlock':a.id.includes('geode-split')?'Display on the break frame, then switch to geode-empty-halves and animate the separate crystal sprite toward the funnel':undefined}))};
 await writeFile(path.join(OUT,'manifest.json'),JSON.stringify(manifest,null,2));
 await writeFile(path.join(OUT,'validation.json'),JSON.stringify({assets:report.length,pngs:report.length*2,consoleErrors:errors,failedRequests:failures,glErrors,dimensions:true,crispAlpha:true,nearest3x:true,paletteLimit:256,files:report},null,2));
 await writeFile(path.join(OUT,'gallery.html'),'<!doctype html><html lang="vi"><meta charset="utf-8"><title>Crust & Core - Refinery asset pack</title><style>body{background:#090a0f;color:#c6dce8;font:14px monospace;margin:32px}img{image-rendering:pixelated;max-width:100%}section{display:flex;gap:16px;flex-wrap:wrap}figure{padding:16px;border:1px solid #262b3d;margin:0}figure img{min-height:80px;object-fit:contain;background:repeating-conic-gradient(#12151e 0% 25%,#202b39 0% 50%) 0/16px 16px}figcaption{max-width:240px;margin-top:12px}</style><h1>Refinery Chamber - PNG Pack</h1><p>640 x 360 native / exact 3x. No HUD, text or hands in image assets.</p><img src="previews/assembled-manual.png"><h2>Separate sprites</h2><section>'+assets.map(a=>'<figure><a href="native/'+a.id+'.png"><img src="3x/'+a.id+'.png"></a><figcaption>'+a.id+'<br>'+a.w+' x '+a.h+' | anchor '+a.anchor.join(',')+'</figcaption></figure>').join('')+'</section></html>');
 console.log(JSON.stringify({out:OUT,assets:assets.length,pngs:assets.length*2,errors,failures}));
}finally{await browser.close();}


