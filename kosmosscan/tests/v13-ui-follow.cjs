#!/usr/bin/env node
/* KOSMOSSCAN V13 — synthetic DOM integration for the formerly freezing
 * "follow individual" workflow. Tests browser-UI logic, not GPU rendering.
 * Run: node kosmosscan/tests/v13-ui-follow.cjs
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
 ui:fs.readFileSync(path.join(root,'v12-world.js'),'utf8')};
const context=vm.createContext({
 window,document,Worker:WorkerMock,
 performance:{now:()=>clock},
 requestAnimationFrame:fn=>{frames.push(fn);return frames.length},
 setTimeout:()=>1,clearTimeout:()=>{},
 URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},
 Blob:class{}
});
vm.runInContext(source.art,context,{filename:'v13-art.js'});
assert(window.KosmosArtV13,'Premium graphic module loads before the UI');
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
console.log(JSON.stringify({result:'PASS',followingOrganism:12,
 followCamera:latest,cameraMessages:sent.filter(x=>x.type==='camera').length,
 noMainThreadException:true,renderLoopContinuing:true},null,2));
