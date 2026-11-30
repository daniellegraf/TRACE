#!/usr/bin/env node
/* KOSMOSSCAN V13 — real-source regression checks, deterministic and DOM-free.
 * Run: node kosmosscan/tests/v13-regression.cjs
 * These tests verify source-level simulation and artistic rendering but do
 * not substitute for a full browser GPU/performance/interaction test.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const files=['life-genetics-v7.js','life-technology-v7.js','life-society-v9.js',
 'life-taxonomy-v12.js','life-emergence-v11.js','life-economy-v12.js'];
const src={};for(const p of [...files,'life-worker-v9.js','v13-art.js','v12-world.js'])
 src[p]=fs.readFileSync(path.join(root,p),'utf8');
for(const [p,source] of Object.entries(src)){
 assert.doesNotThrow(()=>new vm.Script(source,{filename:p}),
  'All V13 scripts must parse');
}
function engine(seed){
 let now=0,frame=null,errors=[],details=null,followAck=0;
 const scope=vm.createContext({
  console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
  onmessage:null,
  postMessage(m){
   if(m.type==='error')errors.push(m.message);
   if(m.type==='frame')frame=m;
   if(m.type==='organismDetail')details=m.agent;
   if(m.type==='following')followAck=m.id;
  }
 });
 scope.self=scope;
 scope.importScripts=(...names)=>{
  for(const name of names)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),
   scope,{filename:name});
 };
 vm.runInContext(src['life-worker-v9.js'],scope,{filename:'life-worker-v9.js'});
 const send=m=>scope.onmessage({data:m});
 send({type:'start',seed});
 return{scope,send,get frame(){return frame},get errors(){return errors},
  get detail(){return details},get followAck(){return followAck},
  ticks(n){for(let i=0;i<n&&!errors.length;i++){now+=291;
   vm.runInContext('heartbeat()',scope)}},
  save(){return vm.runInContext('saveSnapshot()',scope)}};
}
const sim=engine(231196);
sim.send({type:'followOrganism',id:12});
sim.send({type:'camera',view:{x:50,y:45,zoom:12}});
sim.send({type:'inspectOrganism',id:12});
sim.ticks(380);
const s=sim.save(),agents=s.agents,ec=s.emergenceState;
assert.equal(sim.errors.length,0,'Following an individual must not stop simulation');
assert.equal(sim.followAck,12,'Following must acknowledge the real organism ID');
assert.equal(sim.frame.focus.id,12,'Every frame must report the selected real organism');
assert(sim.frame.creatures.some(x=>x.id===12),'Camera sampling must never lose selected organism');
assert(sim.detail&&sim.detail.id===12,'Actual agent inspector must work while following');
assert(agents.length>125,'Reproduction continues during follow and high zoom');
assert(agents.every((a,i)=>a.id===i+1),'No individual may be deleted by rendering');
assert(agents.every(a=>a.g.bio.loci?.length===12),'All V13 organisms carry inherited genomic loci');
assert(agents.every(a=>a.taxonomicId>0),'All organisms retain a genealogy');
assert(s.viabilitySelections>0,'Reproductive selection must use heritable ecological fitness');
const niches=new Set(agents.map(a=>a.trophic));
assert(niches.size>=3,'Ecology must support multiple functional trophic strategies');
const morphs=new Set(agents.slice(0,200).map(a=>a.g.bio.development.map(g=>g.kind).join(',')));
assert(morphs.size>20,'Developmental morphologies must differ heritably');
const bodies=agents.slice(0,100).map(a=>a.body);
assert(bodies.some(b=>b.photosynthesis>0)&&bodies.some(b=>b.predation>0),
 'Body plans must have ecologically distinct functions');
assert(s.cities.every(c=>c.assets.every(a=>a.author&&a.architecture)),
 'Actual construction must preserve named workers and architectural biology');
assert(s.cities.every(c=>c.assets.every(a=>a.zone)),
 'Construction must have functional geographic zoning');
const physicalRoads=s.cities.flatMap(c=>c.localRoads||[]);
assert(physicalRoads.every(r=>r.workers.length&&r.project),
 'Every internal street must be attributed to an actual construction project');
const digest=x=>JSON.stringify({population:x.agents.length,genetics:x.agents.slice(-20).map(a=>
 [a.id,a.speciesId,a.g.bio.mutations]),towns:x.cities.map(c=>[c.id,c.assets.length]),
 species:x.emergenceState.species.length,roads:x.emergenceState.roads.length,
 selection:x.viabilitySelections});
const same=engine(231196);same.ticks(380);
assert.equal(digest(s),digest(same.save()),
 'Identical seeds and schedules must remain deterministic even when followed/camera moves');
const c=documentMock();
const scope=vm.createContext({window:{},document:c.document});
vm.runInContext(src['v13-art.js'],scope,{filename:'v13-art.js'});
const art=scope.window.KosmosArtV13;
const kinds=['dwelling','farm','workshop','academy','power','observatory',
 'exchange','archive','clinic','council','transport','factory','shipyard',
 'commons','communication'];
for(const [i,kind] of kinds.entries()){
 assert.doesNotThrow(()=>art.building(c.ctx,{style:4},{
  id:i+1,kind,architecture:{radial:i%4===0,hue:180},modules:[['frame',2,.7,.5]]
 },{x:100,y:100},15),'Every building has a renderable 2.5D model');
}
assert.doesNotThrow(()=>art.organism(c.ctx,{
 id:12,nodes:sim.frame.creatures.find(x=>x.id===12).nodes,
 color:181,segments:15,heading:1,maturity:1,trophic:'predator'
},{x:25,y:25},44,1000,true),'Selected organism render must not freeze');
console.log(JSON.stringify({result:'PASS',organisms:agents.length,
 trophicStrategies:[...niches],genomeDiversity:morphs.size,
 species:ec.species.length,cities:s.cities.length,
 streetSegments:physicalRoads.length,geneticSelection:s.viabilitySelections,
 individualFollow:true,deterministic:true,buildingStyles:kinds.length},null,2));
function documentMock(){
 const noop=()=>{},ctx={};
 for(const fn of ['beginPath','ellipse','fill','moveTo','lineTo','closePath',
  'stroke','save','restore','translate','rotate','fillRect','drawImage',
  'arc','strokeRect','bezierCurveTo'])ctx[fn]=noop;
 ctx.measureText=t=>({width:String(t).length*6});
 return{ctx,document:{createElement:()=>({
  width:192,height:192,getContext:()=>ctx
 })}};
}
