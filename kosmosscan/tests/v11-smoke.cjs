#!/usr/bin/env node
/* KOSMOSSCAN V11 deterministic simulation regression — no external dependencies.
   Run: node kosmosscan/tests/v11-smoke.cjs
   A passing test validates the worker's causal bookkeeping, not browser FPS.
*/
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..');
function run(seed=411203,pulses=620,moveCamera=false){
 let now=0,frame=null,failures=[],speciesDetail=null;
 const context=vm.createContext({
  console,Math,Date,Map,Set,Float32Array,Uint8Array,Uint32Array,Int32Array,ArrayBuffer,
  performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
  onmessage:null,postMessage:m=>{
   if(m.type==='error')failures.push(m.message);
   if(m.type==='frame')frame=m;
   if(m.type==='speciesDetail')speciesDetail=m.data;
  }
 });
 context.self=context;
 context.importScripts=(...files)=>{
  for(const name of files)vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),
    context,{filename:name});
 };
 vm.runInContext(fs.readFileSync(path.join(base,'life-worker-v9.js'),'utf8'),
  context,{filename:'life-worker-v9.js'});
 context.onmessage({data:{type:'start',seed}});
 for(let i=0;i<pulses;i++){
  now+=295;vm.runInContext('heartbeat()',context);
  if(moveCamera&&i%25===0)context.onmessage({data:{type:'camera',
   view:{x:80+(i%60),y:56,zoom:i%2?7:1}}});
  if(failures.length)break;
 }
 const s=vm.runInContext('saveSnapshot()',context);
 const speciesID=frame?.v11?.speciesPreview?.[0]?.id;
 if(speciesID)context.onmessage({data:{type:'inspectSpecies',id:speciesID}});
 return{s,frame,failures,speciesDetail,
  digest:JSON.stringify({population:s.agents.length,step:s.step,
   cities:s.cities.map(c=>[c.id,c.name,c.assets?.length,c.stock?.material]),
   roads:s.emergenceState.roads.map(r=>[r.id,r.from,r.to,r.length]),
   delivered:s.emergenceState.delivered,
   species:s.emergenceState.species.map(x=>[x.id,x.parent,x.founder])})};
}
console.log('KOSMOSSCAN V11 / deterministic smoke test');
const a=run(),b=run(),c=run(411203,620,true);
assert.deepEqual(a.failures,[],'The worker must not report errors');
assert.deepEqual(b.failures,[]);assert.deepEqual(c.failures,[]);
assert.equal(a.digest,b.digest,'Identical seed must produce identical history');
assert.equal(a.digest,c.digest,'Changing only the camera must not change evolution');
assert(a.s.agents.length>125,'Biological reproduction should occur');
assert(a.s.emergenceState.species.length>1,'Genetic divergence should form species');
assert(a.s.cities.length>0,'Actual settlements should be founded');
assert(a.s.emergenceState.delivered>0,'Actual couriers should deliver material');
assert(a.s.cities.some(x=>x.assets.length>0),'Completed buildings should exist');
assert(a.s.agents.every((x,i)=>x.id===i+1),'No simulated agents silently deleted');
assert(a.s.cities.every(x=>x.assets.every(y=>y.id>0&&y.author)),
 'No houses should be created without causal project attribution');
assert(a.s.cities.every(x=>x.projects.filter(p=>p.status==='active')
 .every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))),
 'Works in progress should have stable physical locations');
assert(a.s.emergenceState.shipments.filter(x=>x.status==='transit')
 .every(x=>a.s.agents[x.courier-1]?.deliveryId===x.id),'Every active shipment has a real courier');
assert(a.s.emergenceState.roads.every(r=>a.s.cities[r.from-1]&&r.length>=0),
 'All roads need a real city and geometry');
assert(a.speciesDetail?.phenotype?.nodes?.length>0,
 'A species should expose a genetically generated body');
console.log(JSON.stringify({
 result:'PASS',steps:a.s.step,population:a.s.agents.length,
 species:a.s.emergenceState.species.length,cities:a.s.cities.length,
 completedProjects:a.frame?.metrics?.social?.constructed,
 roads:a.s.emergenceState.roads.length,
 deliveries:a.s.emergenceState.delivered,
 deterministic:true,cameraInvariant:true
},null,2));
