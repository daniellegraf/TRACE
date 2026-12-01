#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),
 assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
let now=0,last=null;const errors=[],updates=[];
const scope=vm.createContext({
 console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
 onmessage:null,
 postMessage:m=>{
  if(m.type==='error')errors.push(m.message);
  if(m.type==='frame')last=m;
  if(m.type==='timeScale')updates.push(m.value);
 }
});
scope.self=scope;
scope.importScripts=(...names)=>{
 for(const name of names)vm.runInContext(
  fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
};
vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),
 scope,{filename:'life-worker-v9.js'});
scope.onmessage({data:{type:'start',seed:20261230}});
const phase=[];
for(let i=0;i<360&&!errors.length;i++){
 now+=290;vm.runInContext('heartbeat()',scope);
 if([80,160,240,360].includes(i+1)){
  phase.push(vm.runInContext(
   '({step,live:D15.count(),births:D15.view().births,deaths:D15.view().deaths,'+
   'sexualBirths,clonalBirths,total:agents.length})',scope));
 }
}
assert.deepEqual(errors,[],'No real integration motor crashes');
assert(phase.every(x=>x.live>=x.total-x.deaths),
 'Living index always agrees with real born/dead identities');
assert(phase.every((x,i)=>i===0||x.live>phase[i-1].live),
 'Real population must rise throughout initial generations');
assert(phase.at(-1).live>phase[0].live*2,
 'Reproduction must substantially outpace deaths over real 360-cycle window');
assert(phase.at(-1).births>phase.at(-1).deaths*8+700,
 'Real newborns must strongly outnumber natural deaths');
assert(phase.at(-1).sexualBirths>0,
 'Paired and genetically recombined reproduction still occurs');
assert(phase.at(-1).clonalBirths>0,
 'Clonal ecological lineages still reproduce');
const state=vm.runInContext('saveSnapshot()',scope);
const parents=new Map();
for(const a of state.agents)if(a.parents?.length===2){
 const key=a.parents.join(':')+':'+a.gen;
 const line=parents.get(key)||[];
 line.push(a);parents.set(key,line);
}
const litters=state.agents.filter(a=>a.litterSize===4||a.litterSize===5);
assert(litters.length>=100,'Four- and five-child litters actually occur');
assert(litters.every(a=>a.litterOrder>0&&a.litterOrder<=a.litterSize),
 'Every actual offspring has a correct individually tracked sibling index');
assert(litters.every(a=>a.parents.length===2&&a.parents[0]&&a.parents[1]),
 'Paired litters contain real identified co-parents');
assert(state.agents.every(a=>a.lifeSpan>=2200),
 'All new V16 organisms inherit extended developmental life expectancies');
assert(state.agents.every(a=>a.g.bio?.anatomy?.posture!==undefined),
 'Every new organism has a genuinely inherited skeletal morphology genotype');
assert(last?.creatures?.every(a=>a.morphology?.posture!==undefined),
 'Renderer receives real expressed anatomy instead of invented shapes');
scope.onmessage({data:{type:'setTimeScale',value:100000}});
assert.equal(updates.at(-1),100000,
 'Maximum ×100000 simulation target is actually accepted by worker');
assert.equal(vm.runInContext('timeScale',scope),100000);
assert.equal(vm.runInContext('achievedScale',scope),0,
 'Requested 100000× target is never falsely claimed as measured performance');
const archive=state.demographyState,original=state.agents[42].lifeSpan;
archive.version=1;
state.agents[42].lifeSpan=750;
const restored=vm.runInContext('D15=V15Demography.create(12);D15',scope);
restored.restore(archive,{seed:12,agents:state.agents,clans:state.clans,
 cities:state.cities,step:state.step});
assert(state.agents[42].lifeSpan>=2850&&state.agents[42].lifeSpan>750*3.5,
 'Existing V15 saved world obtains expanded lifespan through one-time migration');
const lifeAfter=state.agents[42].lifeSpan;
const saved=restored.snapshot();
restored.restore(saved,{seed:12,agents:state.agents,clans:state.clans,
 cities:state.cities,step:state.step});
assert.equal(state.agents[42].lifeSpan,lifeAfter,
 'V16 migration does not repeatedly multiply lifespan on every save reload');
console.log(JSON.stringify({result:'PASS',phases:phase,
 pairedChildren:litters.length,geneticAnatomy:true,
 migration:true,maximumTarget:100000,errors:0},null,2));
