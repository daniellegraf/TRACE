#!/usr/bin/env node
'use strict';
/* V18 2.5D and planetary graphics smoke: render all persistent typologies. */
const assert=require('node:assert/strict'),fs=require('node:fs'),
 path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function context(){
 const counts={paths:0,rects:0,lines:0,images:0};
 const cache={};
 const canvas=new Proxy(cache,{get(obj,key){
   if(key==='measureText')return()=>({width:20});
   if(key in obj)return obj[key];
   if(typeof key==='symbol')return undefined;
   return(...args)=>{
    if(args.some(x=>typeof x==='number'&&!Number.isFinite(x)))
     throw Error('Nonfinite coordinate in '+String(key));
    if(key==='fillRect')counts.rects++;
    if(key==='beginPath')counts.paths++;
    if(key==='lineTo')counts.lines++;
    if(key==='drawImage')counts.images++;
   };
 },set(obj,key,value){obj[key]=value;return true;}});
 return{canvas,counts,document:{createElement:()=>({
  width:208,height:168,getContext:()=>canvas})}};
}
const scope={self:{},...context()};
scope.window=scope.self; // Both browser graphics modules register on window.
for(const script of ['life-architecture-v18.js','v13-art.js','v14-planet.js']){
 vm.runInNewContext(fs.readFileSync(path.join(root,script),'utf8'),scope,{filename:script});
}
const A=scope.self.V18Architecture;
let count=0,kindCount=0;const city={id:1,style:2,assets:[],
 x:70,y:50,localRoads:[],works:[],assetCount:0};
for(const kind of ['dwelling','midrise','highrise','shop','mall','farm','commons',
 'workshop','factory','academy','power','observatory','exchange','archive',
 'clinic','council','transport','shipyard','communication']){
 kindCount++;
 for(const variant of A.variants(kind)){
  const id=++count;
  // Look up an actual stored blueprint by ID; rendering does not invent assets.
  const catalog=A.variants(kind),n=catalog.length;
  const target=catalog.findIndex(v=>v.id===variant.id);
  const k=((target-(6+id))%n+n)%n;
  const selected=A.select(kind,{style:2},{id},()=>(k+.5)/n);
  assert.equal(selected.archetypeId,variant.id,
   'Every V18 style must be constructible deterministically');
  const asset={id,kind,architecture:selected.design,archetype:selected.archetype,
   x:((id%13)-6)/10,y:((id%11)-5)/10,
   floors:kind==='highrise'?27:kind==='midrise'?6:1,modules:[]};
  const before=scope.counts.rects+scope.counts.paths;
  scope.self.KosmosArtV13.building(scope.canvas,city,asset,{x:80,y:80},9);
  assert(scope.counts.rects+scope.counts.paths>before,
   'Architectural asset must draw actual shapes: '+variant.id);
  city.assets.push(asset);
 }
}
assert.equal(count,276,'All 276 catalog designs enumerated');
assert.equal(city.assets.length,276,'All 276 constructed design profiles draw into city layer');
city.assetCount=city.assets.length;
const planet=scope.self.KosmosPlanetV14.stamp(scope.canvas,city,
 {x:100,y:100},3,1000,true);
assert(planet!==false,'Planet renderer must accept actual city assets');
assert(scope.counts.paths>200&&scope.counts.images>0,'Both render paths produced geometry');
console.log(JSON.stringify({result:'PASS',catalogue:count,
 kinds:kindCount,drawn:city.assets.length,canvasPaths:scope.counts.paths,
 drawImages:scope.counts.images}));
