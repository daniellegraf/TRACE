#!/usr/bin/env node
/* KOSMOSSCAN V12 / deterministic causal simulation regression suite.
 Run: node kosmosscan/tests/v12-smoke.cjs
 Optional: node kosmosscan/tests/v12-smoke.cjs --long
 No fake seeds, no external dependencies, no DOM.
*/
'use strict';
const fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function engine(){
 let now=0,last=null,terrain=null,errors=[],taxon=null;
 const context=vm.createContext({
  console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
  onmessage:null,postMessage(m){
   if(m.type==='error')errors.push(m.message);
   if(m.type==='frame')last=m;
   if(m.type==='world')terrain=m;
   if(m.type==='taxonDetail')taxon=m.data;
  }
 });
 context.self=context;
 context.importScripts=(...files)=>{
  for(const name of files)
   vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
 };
 vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),
  context,{filename:'life-worker-v9.js'});
 return {
  send:m=>context.onmessage({data:m}),
  step(n=1,pan=false){
   for(let i=0;i<n&&!errors.length;i++){
    now+=291;vm.runInContext('heartbeat()',context);
    if(pan&&i%23===0)context.onmessage({data:{type:'camera',
      view:{x:45+i%60,y:56,zoom:i%2?7:1}}});
   }
  },
  save:()=>vm.runInContext('saveSnapshot()',context),
  detail:()=>taxon,
  getFrame:()=>last,
  getWorld:()=>terrain,
  errors
 };
}
function simulate(seed=20261230,n=380,pan=false){
 const e=engine();e.send({type:'start',seed});e.step(n,pan);
 const s=e.save(),eco=s.economyState,em=s.emergenceState;
 const youngest=em.taxonomyState.nodes.at(-1);
 if(youngest)e.send({type:'inspectTaxon',id:youngest.id});
 const digest=JSON.stringify({
  tick:s.step,people:s.agents.length,
  villages:s.cities.map(c=>[c.id,c.assets?.length,c.stock?.food,c.stock?.material]),
  species:em.species.map(sp=>[sp.id,sp.parent,sp.founder]),
  taxonomy:em.taxonomyState.nodes.map(t=>[t.id,t.parentId,t.path,t.founder]),
  roads:em.roads.map(r=>[r.id,r.from,r.to,r.length]),
  trade:eco.trades.map(t=>[t.id,t.actor,t.from,t.to,t.quantity]),
  rules:eco.rules.map(r=>[r.id,r.city,r.type])
 });
 return{e,s,eco,em,digest};
}
const iterations=process.argv.includes('--long')?900:380;
const A=simulate(20261230,iterations),B=simulate(20261230,iterations);
const C=simulate(20261230,iterations,true);
assert.deepEqual(A.e.errors,[],'No worker errors for seed A');
assert.deepEqual(B.e.errors,[],'No worker errors for repeated seed');
assert.deepEqual(C.e.errors,[],'No worker errors from camera changes');
assert.equal(A.digest,B.digest,'Same seed => same state');
assert.equal(A.digest,C.digest,'Camera must not change biology, governance or economics');
assert(A.e.getWorld()?.terrain?.length===180*112,'Worker exposes actual world terrain');
assert(A.s.agents.length>125,'Reproduction must generate real organisms');
assert(A.s.agents.every((a,i)=>a.id===i+1),'No organism IDs may be deleted');
assert(A.s.agents.every(a=>a.taxonomicId>0&&A.em.taxonomyState.nodes[a.taxonomicId-1]),
 'All creatures must have a real branch of the evolutionary tree');
assert(A.em.taxonomyState.nodes.every(n=>n.parentId<n.id),'Taxonomy is acyclic');
assert(A.em.species.length>1,'Genetic speciation must occur');
assert(A.s.cities.every(c=>c.assets.every(a=>a.id>0&&a.author)),
 'Every completed building requires real attributed construction');
assert(A.em.roads.every(r=>r.polyline?.length>=2),'Roads need constructed geographical paths');
assert(A.eco.orders.filter(x=>x.status==='transit').every(o=>
 A.s.agents[o.actor-1]?.tradeJobId===o.id),'Every active trade is carried by a real organism');
assert(A.eco.trades.every(t=>t.quantity>0&&t.from!==t.to),'Trades transfer real goods between settlements');
// V15 compensation and shop transactions transfer credits to identifiable
// citizens and businesses, not just between city ledgers. Conservation
// must include all three account classes; otherwise a valid wage transfer
// looks like missing municipal credits even though no money was created.
const cityCredits=A.s.cities.reduce((v,c)=>v+(c.economy?.ledger||0),0);
const citizenCredits=A.s.agents.reduce((v,a)=>v+(a.wallet||0),0);
const businessCredits=(A.s.industryState?.companies||[]).reduce((v,c)=>v+(c.cash||0),0);
assert(Math.abs(cityCredits+citizenCredits+businessCredits)<1e-6,
 'Trade, wage and retail credits are globally conserved across all accounts');
assert(A.e.detail()?.path,'Taxon inspector must return an actual genealogy');
assert(A.s.cities.every(c=>c.projects.filter(p=>p.status==='active').every(p=>
 Number.isFinite(p.x)&&Number.isFinite(p.y))),
 'Worksites have stable geographic coordinates');
console.log(JSON.stringify({result:'PASS',step:A.s.step,
 organisms:A.s.agents.length,mainSpecies:A.em.species.length,
 observedBranches:A.em.taxonomyState.nodes.length,
 cities:A.s.cities.length,completedBuildings:A.s.cities.reduce((v,c)=>v+c.assets.length,0),
 builtRoads:A.em.roads.length,physicalConstructionDeliveries:A.em.delivered,
 completedMarketTrades:A.eco.completed,economicRules:A.eco.rules.length,
 cameraIndependent:true,deterministic:true},null,2));
