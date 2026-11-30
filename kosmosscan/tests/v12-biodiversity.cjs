#!/usr/bin/env node
/* KOSMOSSCAN V12 / long-run biodiversity checkpoint.
 * Run manually: node kosmosscan/tests/v12-biodiversity.cjs
 * This tests simulated genome-distance species, not biological truth.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const SEED=20261230,TICKS=1950;
let now=0,errors=[],lastFrame=null;
const ctx=vm.createContext({
 console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
 onmessage:null,
 postMessage:m=>{if(m.type==='error')errors.push(m.message);if(m.type==='frame')lastFrame=m;}
});
ctx.self=ctx;
ctx.importScripts=(...names)=>{
 for(const name of names)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx,{filename:name});
};
vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),ctx,{filename:'life-worker-v9.js'});
ctx.onmessage({data:{type:'start',seed:SEED}});
for(let i=0;i<TICKS&&!errors.length;i++){
 now+=291;vm.runInContext('heartbeat()',ctx);
}
const state=vm.runInContext('saveSnapshot()',ctx),em=state.emergenceState,eco=state.economyState;
assert.deepEqual(errors,[],'No motor errors');
assert(state.agents.length>1000,'Living individual population persists');
assert(em.species.length>=1000,
 'Must demonstrate at least 1,000 observed approximate genome-distance major species');
assert(em.taxonomyState.nodes.length>=em.species.length,
 'Every major species has an actual lineage origin');
assert(state.agents.every((a,i)=>a.id===i+1),'No live individual identity was deleted');
assert(state.agents.every(a=>a.taxonomicId>0&&em.taxonomyState.nodes[a.taxonomicId-1]),
 'Every individual belongs to a concrete recursive taxonomic branch');
assert(state.cities.length>1&&state.cities.some(c=>c.assets.length>10),
 'Civilization builds multiple sites and attributable structures');
assert(eco.completed>0&&em.roads.length>0,
 'Actual trade and constructed routes emerge during the long run');
assert(Math.abs(state.cities.reduce((s,c)=>s+(c.economy?.ledger||0),0))<1e-7,
 'Intercity recorded barter balances conserve value');
console.log(JSON.stringify({result:'PASS',seed:SEED,ticks:state.step,
 organisms:state.agents.length,simulatedMajorSpecies:em.species.length,
 realizedTaxonomicNodes:em.taxonomyState.nodes.length,
 maxTaxonomicDepth:Math.max(...em.taxonomyState.nodes.map(n=>n.depth)),
 settlements:state.cities.length,
 completeBuildings:state.cities.reduce((s,c)=>s+c.assets.length,0),
 builtRoutes:em.roads.length,marketTrades:eco.completed,
 note:'Approximate in-simulation species classification, not validated biological speciation'},null,2));
