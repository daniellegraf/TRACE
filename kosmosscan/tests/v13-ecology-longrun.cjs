#!/usr/bin/env node
/* KOSMOSSCAN V13 — long-run ecological recovery and civilization growth.
 * Tests 1,200 real worker heartbeats, not fabricated counts or scripted events.
 * Run: node kosmosscan/tests/v13-ecology-longrun.cjs
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
let now=0,errors=[],lastFrame=null;
const scope=vm.createContext({
 console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
 onmessage:null,
 postMessage:m=>{if(m.type==='error')errors.push(m.message);
  if(m.type==='frame')lastFrame=m;}
});
scope.self=scope;
scope.importScripts=(...names)=>{
 for(const name of names)vm.runInContext(
  fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
};
vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),
 scope,{filename:'life-worker-v9.js'});
scope.onmessage({data:{type:'start',seed:20261230}});
let firstPopulation=0,midPopulation=0;
for(let i=0;i<1200&&!errors.length;i++){
 now+=290;vm.runInContext('heartbeat()',scope);
 if(i===350)firstPopulation=vm.runInContext('agents.length',scope);
 if(i===800)midPopulation=vm.runInContext('agents.length',scope);
}
const s=vm.runInContext('saveSnapshot()',scope),e=s.emergenceState;
assert.equal(errors.length,0,'No simulation stalls or motor errors');
assert(s.agents.length>midPopulation&&midPopulation>firstPopulation,
 'Evolutionary reproduction continues across successive long-run windows');
assert(s.agents.length>4000,'Growing population remains simulated individually');
assert(s.sexualBirths>0&&s.clonalBirths>0,
 'Real local sexual reproduction and inherited clonal strategies both function');
assert(s.agents.every((a,i)=>a.id===i+1),'No organisms silently deleted');
assert(s.agents.every(a=>a.taxonomicId>0&&a.g.bio.loci?.length===12),
 'Retain true nested genealogy and complete developmental DNA');
assert(e.species.length>500,'Emergent major genome-distance lineages continue branching');
assert(s.predationInteractions>0&&s.mutualisticInteractions>0,
 'The food web interacts through actual energetic exchange');
assert(s.cities.length>4,'Multiple independent settlements form');
assert(s.cities.reduce((v,c)=>v+c.assets.length,0)>50,
 'City production and completed physical construction do not freeze');
assert(s.cities.some(c=>c.localRoads?.length>0),
 'Infrastructure workers build physical roads into occupied districts');
assert(s.economyState.completed>0,'Cities complete real material deliveries');
// V15 implements identified worker wages, grocery buying and physically
// stocked companies. The proper zero-sum financial invariant now spans all
// accounts (municipal IOUs, individual earnings, and shop cash), not only the
// V13 inter-city municipal ledger.
const municipal=s.cities.reduce((v,c)=>v+(c.economy?.ledger||0),0);
const personal=s.agents.reduce((v,a)=>v+(a.wallet||0),0);
const businesses=(s.industryState?.companies||[]).reduce((v,c)=>v+(c.cash||0),0);
assert(Math.abs(municipal+personal+businesses)<1e-6,
 'Double-entry market credits remain conserved across all genuine owners');
let growable=0;for(let i=0;i<s.nutrition.length;i++)
 if(i%4!==0&&s.nutrition[i]>.01)growable++;
assert(growable>10000,
 'Formerly starved 75% of world cells must recover nutrition');
console.log(JSON.stringify({result:'PASS',tick:s.step,organisms:s.agents.length,
 mainSpecies:e.species.length,subspecies:s.emergenceState.taxonomyState.nodes.length,
 cities:s.cities.length,
 completeBuildings:s.cities.reduce((n,c)=>n+c.assets.length,0),
 localStreets:s.cities.reduce((n,c)=>n+(c.localRoads?.length||0),0),
 trades:s.economyState.completed,
 sexualBirths:s.sexualBirths,clonalBirths:s.clonalBirths,
 nutrientCellsRecovered:growable,
 predation:s.predationInteractions,symbiosis:s.mutualisticInteractions},null,2));
