#!/usr/bin/env node
/* KOSMOSSCAN V14 — synthetic DOM integration for the formerly freezing
 * "follow individual" workflow. Tests browser-UI logic, not GPU rendering.
 * Run: node kosmosscan/tests/v14-ui.cjs
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const ctxMethods=['save','restore','setTransform','clearRect','drawImage',
 'beginPath','ellipse','fill','stroke','moveTo','lineTo','closePath',
 'arc','translate','rotate','fillRect','strokeRect','setLineDash',
 'scale','putImageData','roundRect','bezierCurveTo','fillText'];
function Ctx(){
 const obj={};for(const m of ctxMethods)obj[m]=()=>{};
 obj.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
 obj.measureText=s=>({width:String(s).length*6});
 return obj;
}
const elById=new Map(),listener=new Map(),frames=[],sent=[];
let clock=1000,worker=null;
class Element{
 constructor(id=''){this.id=id;this.textContent='';this.children=[];
  this.width=1000;this.height=600;this.style={};
  this.value=id==='seedInput'?'231196':'';
  this.classList={add:()=>{},remove:()=>{},toggle:()=>{}};}
 getContext(){return Ctx();}
 getBoundingClientRect(){return{width:1000,height:600,left:0,top:0};}
 addEventListener(type,fn){listener.set(this.id+':'+type,fn);}
 append(...objects){this.children.push(...objects);}
 replaceChildren(...objects){this.children=objects;}
 setPointerCapture(){} remove(){} scrollIntoView(){}
}
const document={
 hidden:false,
 getElementById(id){if(!elById.has(id))elById.set(id,new Element(id));return elById.get(id);},
 querySelectorAll:()=>[],
 createElement:tag=>new Element(tag),
 createTextNode:text=>({textContent:text})
};
const window={devicePixelRatio:1,addEventListener:()=>{}};
class WorkerMock{
 constructor(){worker=this;}
 postMessage(data){sent.push(data);}
 terminate(){}
}
const source={art:fs.readFileSync(path.join(root,'v13-art.js'),'utf8'),
 terrain:fs.readFileSync(path.join(root,'v15-terrain.js'),'utf8'),
 planet:fs.readFileSync(path.join(root,'v14-planet.js'),'utf8'),
 ui:fs.readFileSync(path.join(root,'v12-world.js'),'utf8')};
const context=vm.createContext({
 window,self:window,document,Worker:WorkerMock,
 performance:{now:()=>clock},
 requestAnimationFrame:fn=>{frames.push(fn);return frames.length},
 setTimeout:()=>1,clearTimeout:()=>{},
 URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},
 Blob:class{}
});
vm.runInContext(source.art,context,{filename:'v13-art.js'});
vm.runInContext(source.planet,context,{filename:'v14-planet.js'});
vm.runInContext(source.terrain,context,{filename:'v15-terrain.js'});
assert(window.KosmosTerrainV15,'Multiresolution habitat renderer loaded before main observer');
assert(window.KosmosArtV13&&window.KosmosPlanetV14,'Organism and city atlas renderers load');
vm.runInContext(source.ui,context,{filename:'v12-world.js'});
assert(sent.some(m=>m.type==='start'),'App creates its initial universe');
const organism={id:12,x:72,y:51,heading:.25,color:178,segments:3,maturity:1,
 nodes:[{x:0,y:0,parent:-1,r:.3,hue:178,type:'core'},
 {x:1,y:0,parent:0,r:.15,hue:160,type:'eye'},
 {x:-1,y:0,parent:0,r:.13,hue:165,type:'fin'}]};
const city={id:1,name:'Ullen',clanName:'Ull',clan:0,style:1,x:80,y:40,
 assetCount:1,assets:[{id:5,kind:'dwelling',x:.1,y:.3,
 modules:[],architecture:{hue:100}}],works:[],localRoads:[],
 zones:{residential:1},population:40,level:1,inventory:{}};
worker.onmessage({data:{type:'world',terrain:new Uint8Array(180*112).fill(1),
 water:new Float32Array(180*112).fill(.4),
 temperature:new Float32Array(180*112).fill(.5)}});
function frame(tick,position,focused=false){
 worker.onmessage({data:{type:'frame',metrics:{count:125,ticks:tick,
  emergence:{species:1},ecology:{census:{grazer:125}}},sites:[city],
  creatures:[{...organism,x:position.x,y:position.y}],
  focus:focused?{id:12,x:position.x,y:position.y}:null,
  density:new Uint32Array(36*24),
  v11:{speciesPreview:[],roads:[],carriers:[]},
  v12:{carriers:[],transactions:[],rules:[]},events:[]}});
}
frame(1,{x:72,y:51});
if(frames.length)frames.shift()(clock+120);
assert(window.KosmosPlanetV14.size>0,'World atlas renders actual city on first map frame');
worker.onmessage({data:{type:'speciesDetail',data:{id:1,founder:12,count:1,created:0,
 phenotype:{nodes:organism.nodes,color:180,segments:3},
 individuals:[{id:12,x:72,y:51,gen:2}]}}});
const followButton=elById.get('inspectorBody')?.children.find(x=>
 x.textContent?.includes('FÖLJ INDIVID'));
assert.equal(typeof followButton?.onclick,'function','Species inspector offers follow action');
followButton.onclick();
assert(sent.some(x=>x.type==='followOrganism'&&x.id===12),
 'Following starts an actual persistent worker subscription');
clock+=700;frame(2,{x:76,y:55},true);
if(frames.length)frames.shift()(clock+120);
const latest=sent.filter(m=>m.type==='camera').at(-1)?.view;
assert.equal(latest.x,76,'Follow camera stays centered on the moving organism');
assert.equal(latest.y,55,'Follow camera tracks real organism Y, not the nearby city');
assert(latest.zoom>=9,'Follow retains an inspection-level zoom');
assert(frames.length>0,'Main render loop continues after follow and frame update');
assert(sent.filter(x=>x.type==='camera').length<8,
 'Camera does not flood the worker with synchronous render requests');
// V14 creates actual worker random-life requests. No fictional user data is
// generated by the UI and the biography exists only after a worker reply.
elById.get('surpriseBtn').onclick();
assert.equal(sent.at(-1).type,'randomLife');
assert.equal(sent.at(-1).mode,'random');
worker.onmessage({data:{type:'randomLife',mode:'random',id:12,
 x:72,y:51,population:125}});
assert.equal(sent.at(-1).type,'inspectOrganism');
worker.onmessage({data:{type:'organismDetail',agent:{
 id:12,gen:2,lineage:1,parents:[7],genome:{
  development:[],regulators:[],chromosomes:[],loci:[]},
 body:{nodes:organism.nodes,segments:3,color:180,functions:{motor:.7}},
 agency:{name:'Sample',profession:'builder',workplace:1},
 emergence:{speciesId:1,lineage:[]},
 life:{born:0,originClan:0,profession:'builder',workplace:1,
  goal:'work',reason:'Active project',built:3,traded:2,carried:4,
  inventions:0,migrations:0,collaborations:2,experience:1,
  family:{parents:[{id:7,exists:true}],recentOffspring:[],
   offspringCount:0},
  tasks:{work:30},career:[{start:1,profession:'builder',cityId:1}],
  relationships:[{id:9,type:'cooperation',count:3,exists:true}],
  timeline:[{id:4,actor:12,kind:'construction',tick:1,
   description:'Completed a documented house'}]}
}}});
assert(elById.get('inspectorBody').children.length>=20,
 'A real organism with recorded events must open a substantial biography');
assert(frames.length>0,'World rendering continues after biography inspection');
const down=listener.get('worldCanvas:pointerdown');
const move=listener.get('worldCanvas:pointermove');
const up=listener.get('worldCanvas:pointerup');
assert(typeof down==='function'&&typeof move==='function'&&typeof up==='function',
 'Map supports multi-touch pointer events');
const zoomBefore=sent.filter(m=>m.type==='camera').at(-1)?.view.zoom||1;
down({pointerId:1,clientX:140,clientY:190});
down({pointerId:2,clientX:260,clientY:190});
move({pointerId:2,clientX:340,clientY:190});
up({pointerId:2,clientX:340,clientY:190});
up({pointerId:1,clientX:140,clientY:190});
const zoomAfter=sent.filter(m=>m.type==='camera').at(-1)?.view.zoom||1;
assert(zoomAfter>zoomBefore,'Pinch gesture increases actual camera zoom');
elById.get('speedBtn').onclick();
assert.equal(sent.at(-1).type,'setTimeScale',
 'Turbo button requests real worker time acceleration');
assert.equal(sent.at(-1).value,100000,
 'One tap should request the maximum ×100000 real-work time-warp target');
worker.onmessage({data:{type:'timeScale',value:100000,paused:false}});
assert.equal(elById.get('timeScaleSelect').value,'100000',
 'Actual worker acknowledgment synchronizes speed selector');
const speedSelect=elById.get('timeScaleSelect');
speedSelect.value='10000';
speedSelect.onchange({target:speedSelect});
assert.equal(sent.at(-1).value,10000,
 'Higher ×10000 simulation target is available on request');
speedSelect.value='1';
speedSelect.onchange({target:speedSelect});
assert.equal(sent.at(-1).value,1,
 'Normal playback can always be restored from selector');
elById.get('turboMapBtn').onclick();
assert.equal(sent.at(-1).type,'setTimeScale',
 'Map lightning button reaches actual worker speed control');
assert.equal(sent.at(-1).value,100000,
 'Map lightning button enables ×100000 target with one touch');
elById.get('turboMapBtn').onclick();
assert.equal(sent.at(-1).value,1,
 'Map lightning button can return to real-time simulation');
console.log(JSON.stringify({result:'PASS',followingOrganism:12,
 followCamera:latest,cameraMessages:sent.filter(x=>x.type==='camera').length,
 cityAtlas:window.KosmosPlanetV14.size>0,terrainV15:true,pinchZoom:true,randomLife:true,
 timeWarp100000:true,timeWarp10000:true,mobileTurbo:true,biography:true,renderLoopContinuing:true},null,2));
