#!/usr/bin/env node
'use strict';
// V16 geography / ecology regression: the actual navigation code must
// reject impossible crossings even when two visible map points are adjacent.
const assert=require('node:assert/strict'),fs=require('node:fs'),
 path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({self:{},console});
const code=fs.readFileSync(path.join(__dirname,'..','life-navigation-v16.js'),'utf8');
vm.runInContext(code,scope,{filename:'life-navigation-v16.js'});
const W=20,H=12,terrain=new Uint8Array(W*H).fill(1);
const food=new Float32Array(W*H).fill(.55);
const xy=(x,y)=>Math.floor(x)+Math.floor(y)*W;
// A sea channel divides the continent, with one traversable bridge at y=5.
for(let y=0;y<H;y++)if(y!==5)terrain[9+y*W]=0;
const nav=scope.self.V16Movement.create({W,H,terrain,nutrition:food,
 cities:[],roads:()=>[]});
function checkRoute(route,mode){
 assert(route&&route.length>=2,'A real route should be found');
 for(let i=1;i<route.length;i++){
  const [ax,ay]=route[i-1],[bx,by]=route[i];
  const n=Math.max(1,Math.ceil(Math.hypot(ax-bx,ay-by)*12));
  for(let k=0;k<=n;k++){
   const x=ax+(bx-ax)*k/n,y=ay+(by-ay)*k/n;
   assert(nav.pass(x,y,mode),'Route must never clip an impassable terrain tile');
  }
 }
}
const land=nav.route({x:4.5,y:2.5},{x:15.5,y:2.5},'land',true);
checkRoute(land,'land');
assert(land.some(p=>Math.floor(p[0])===9&&Math.floor(p[1])===5),
 'Land travel must cross the actual bridge, not float across the channel');
assert.equal(nav.route({x:9.5,y:2.5},{x:15.5,y:2.5},'land'),null,
 'A land route may not start at sea');
assert(nav.pass(9.5,2.5,'air'),'Birds may overfly the channel');
assert(!nav.pass(4.5,2.5,'water'),'Fish cannot swim on land');
assert(!nav.pass(9.5,2.5,'land'),'Land animals cannot walk in sea');
assert.deepEqual(JSON.parse(JSON.stringify(nav.route({x:9.5,y:2.5},{x:9.5,y:3.5},'water'))),
 [[9.5,2.5],[9.5,3.5]]);
const world={step:0,cities:[],clans:[{cities:[],x:4.5,y:2.5}]};
const cow={id:1,lifeKind:'cow',x:4.5,y:2.5,homeX:4.5,homeY:2.5,clan:0,
 body:{},trophic:'grazer',cognition:{goal:'forage'}};
const fish={id:2,lifeKind:'fish',x:9.5,y:2.5,homeX:9.5,homeY:2.5,clan:0,
 body:{},trophic:'grazer'};
const tree={id:3,lifeKind:'plant',x:4.5,y:2.5,homeX:4.5,homeY:2.5,clan:0,body:{}};
const human={id:4,lifeKind:'human',x:4.5,y:2.5,homeX:4.5,homeY:2.5,clan:0,
 body:{},cognition:{goal:'forage'}};
for(let step=0;step<80;step++){
 world.step=step;
 for(const a of [cow,fish,tree,human]){
  nav.move(a,world,.9,null);
  assert(nav.pass(a.x,a.y,a.lifeKind==='fish'?'water':'land'),
   'Agent '+a.id+' must remain in its viable biome at step '+step);
 }
}
assert.equal(tree.x,4.5);assert.equal(tree.y,2.5);
assert.equal(nav.habitat(human),'human');
assert.equal(nav.habitat(fish),'fish');
assert.equal(nav.habitat(cow),'cow');
assert(Number.isFinite(nav.diagnostics().routes));
console.log(JSON.stringify({result:'PASS',landBridge:true,
 habitatLocks:true,plantRooted:true,fishWaterOnly:true,humanGrounded:true,
 pathsPlanned:nav.diagnostics().routes},null,2));
