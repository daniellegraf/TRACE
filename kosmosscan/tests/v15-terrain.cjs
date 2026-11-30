#!/usr/bin/env node
/* KOSMOSSCAN — V15 terrain LOD is derived from real ecological fields.
 * Reproducible sampler, periodic world seams and honest zoom detail.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const win={};
const scope=vm.createContext({window:win,console,Uint8Array,Float32Array,
 Uint8ClampedArray,Math,ImageData:undefined,
 setTimeout:()=>1});
vm.runInContext(fs.readFileSync(path.join(root,'v15-terrain.js'),'utf8'),scope,
 {filename:'v15-terrain.js'});
const T=win.KosmosTerrainV15;
assert(T,'Terrain renderer must load');
const W=180,H=112,cellCount=W*H;
const world={width:W,height:H,
 terrain:new Uint8Array(cellCount),
 water:new Float32Array(cellCount),
 temperature:new Float32Array(cellCount)};
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=x+y*W;
 world.terrain[i]=x<32?0:x<92?1:x<147?2:3;
 world.water[i]=.4+y/H*.36;
 world.temperature[i]=.35+x/W*.35;
}
const sample=(x,y,lod=6,seed=617)=>T.sample(world,seed,x,y,lod);
const same=JSON.stringify(sample(55.42,32.17,48));
assert.equal(same,JSON.stringify(sample(55.42,32.17,48)),
 'Same seed and same geology result in the same pixels');
for(const [x,y] of [[11.7,66],[39.43,21],[70.22,71.8],[160.3,103.7]]){
 assert.equal(JSON.stringify(sample(x,y,48)),
  JSON.stringify(sample(x+W,y+H,48)),
  'Torus visual texture must meet perfectly at periodic boundaries');
}
const water=sample(15,50),forest=sample(55,50),meadow=sample(122,50);
assert(water[2]>water[0],'Water should read as blue/teal');
assert(forest[1]>forest[0],'Forest should be green');
assert(meadow[1]>meadow[2],'Meadows should be green');
let difference=0,variance=0;
for(let i=0;i<60;i++){
 const x=45+i*.019,y=40+(i%7)*.017;
 const low=sample(x,y,6),high=sample(x,y,48);
 if(low.some((v,j)=>j<3&&v!==high[j]))difference++;
 if(i&&JSON.stringify(high)!==JSON.stringify(sample(x-.022,y-.013,48)))variance++;
}
assert(difference>25,'High zoom must reveal additional canopy/surface detail');
assert(variance>25,'Close-up terrain must vary at sub-cell scales');
const tileA=T.renderPixels(world,314,16,24,64,64,32);
const tileB=T.renderPixels(world,314,16,24,64,64,32);
assert.equal(Buffer.from(tileA).compare(Buffer.from(tileB)),0,
 'Pixels are deterministic independent of observer camera/render RNG');
const fakeCanvas={width:0,height:0,getContext(){
 return{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData(){},drawImage(){}};
}};
scope.document={createElement:()=>({...fakeCanvas})};
const renderer=vm.runInContext('KosmosTerrainV15',scope);
const instance=renderer.create(world,314);
const project=(x,y)=>({x:x*3,y:y*3});
const unproject=(x,y)=>({x:15+x/3,y:20+y/3});
instance.drawDetail({drawImage(){}},project,unproject,300,200,12);
assert(instance.stats().pending<=13,'Tile scheduler is bounded');
assert(instance.stats().pending>0,'Close zoom actually requests detailed tiles');
instance.dispose();
assert.equal(instance.stats().pending,0,'New worlds free pending requests');
console.log(JSON.stringify({result:'PASS',periodicSeams:true,
 independentDetailLevels:true,deterministic:true,
 closeZoomSamples:60,workerTilesBounded:true},null,2));
