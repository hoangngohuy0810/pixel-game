import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {decodePNG} from '../.agents/skills/pixelcore/scripts/lib/png.mjs';
const root=path.resolve('exports/refinery-16bit'),m=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))),r=JSON.parse(fs.readFileSync(path.join(root,'validation.json')));
const palette=new Set(JSON.parse(fs.readFileSync(path.join(root,'palette.json'))).map(s=>parseInt(s.slice(1),16))),used=new Set();
assert.equal(m.assets.length,27);assert.equal(r.files.length,27);
for(const a of m.assets){
 const file=fs.readFileSync(path.join(root,a.file)),im=decodePNG(file),row=r.files.find(v=>v.id===a.id);
 assert.equal(createHash('sha256').update(file).digest('hex'),row.sha256,a.id+' hash');
 assert.deepEqual([im.width,im.height],a.size);
 assert(a.anchor[0]>=0&&a.anchor[1]>=0&&a.anchor[0]<a.size[0]&&a.anchor[1]<a.size[1],a.id+' anchor');
 for(let i=0;i<im.data.length;i+=4)if(im.data[i+3]){const c=(im.data[i]<<16)|(im.data[i+1]<<8)|im.data[i+2];assert(palette.has(c),a.id+' shared palette');used.add(c);}
 const big=decodePNG(fs.readFileSync(path.join(root,a.file3x)));assert.equal(big.width,im.width*3);assert.equal(big.height,im.height*3);
}
assert(used.size<=256);
for(const name of ['assembled-manual','assembled-automation']){const im=decodePNG(fs.readFileSync(path.join(root,'previews',name+'.png')));assert.deepEqual([im.width,im.height],[1920,1080]);for(let i=3;i<im.data.length;i+=4)assert.equal(im.data[i],255,'Assembly must not punch transparent rectangles');}
console.log(JSON.stringify({assets:27,productionPNGs:54,sharedPalette:palette.size,usedColors:used.size,dimensions:'pass',hashes:'pass',anchors:'pass',opaqueAssembly:'pass',nearest3x:r.nearest3x}));

