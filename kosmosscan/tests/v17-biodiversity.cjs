#!/usr/bin/env node
'use strict';
/* V17 regression: recorded lineages, real city founding, human sex diversity,
 * habitat-appropriate founders and individually trackable citizens.
 * All population, construction and species assertions use actual worker state.
 */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),
 assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
let now=0,frame=null,ready=null,humanFound=null,errors=[];
const scope=vm.createContext({
 console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},onmessage:null,
 postMessage:m=>{
  if(m.type==='error')errors.push(m.message);
  if(m.type==='frame')frame=m;
  if(m.type==='ready')ready=m;
  if(m.type==='foundHuman')humanFound=m;
 }
});
scope.self=scope;
scope.importScripts=(...names)=>{
 for(const name of names)vm.runInContext(
  fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
};
vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),
 scope,{filename:'life-worker-v9.js'});
const catalog=vm.runInContext('KosmosBiodiversityV17.catalog()',scope);
assert.equal(catalog.length,1024,'1024 distinct catalogued biological lineages');
assert.equal(new Set(catalog.map(x=>x.id)).size,1024,'Species identities are unique');
assert.equal(new Set(catalog.map(x=>x.family)).size,32,'32 ecological families exist');
assert.equal(new Set(catalog.map(x=>x.habitat)).size,4,'Rooted, marine, aerial and terrestrial habitats');
scope.onmessage({data:{type:'start',seed:119073}});
const initial=vm.runInContext('saveSnapshot()',scope);
assert.equal(ready.baseline,1289,'Real organisms are spawned at world creation');
const founders=initial.agents.slice(0,1289);
const catalogFounders=founders.filter(a=>a.catalogSpeciesId);
assert.equal(catalogFounders.length,1024,'Each catalog species has a physical founder');
assert.equal(new Set(catalogFounders.map(a=>a.catalogSpeciesId)).size,1024);
assert.equal(new Set(catalogFounders.map(a=>a.speciesId)).size,1024,
 'Taxonomy does not collapse separate catalog founders into one simulated species');
const citizens=founders.filter(a=>a.lifeKind==='human');
assert(citizens.length>=160,'Distinct human communities begin with a real population');
assert(Math.abs(citizens.filter(a=>a.sex==='female').length-
 citizens.filter(a=>a.sex==='male').length)<=1,
 'Human founding population has balanced biological sexes');
const habitatErrors=vm.runInContext(`(function(){
 const nav=NV16;return agents.filter(a=>a.catalogSpeciesId).filter(a=>
 !nav.pass(a.x,a.y,a.ecoHabitat==='water'?'water':a.ecoHabitat==='air'?'air':'land')).length;
})()`,scope);
assert.equal(habitatErrors,0,'Every catalog organism is born in its correct biome');
const sampleHuman=vm.runInContext(`(function(){
 const nav=V16Movement.create({W:20,H:20,terrain:new Uint8Array(400).fill(1),
  nutrition:new Float32Array(400).fill(.6),
  cities:[{id:1,x:12,y:14,assets:[{kind:'dwelling',x:.2,y:-.1}],
   localRoads:[]}],roads:()=>[]});
 const person={id:7,lifeKind:'human',clan:0,x:11,y:14,homeX:11,homeY:14};
 nav.move(person,{step:0,clans:[{cities:[1]}],cities:[{id:1,x:12,y:14,
  assets:[{kind:'dwelling',x:.2,y:-.1}]}]},.5,null);
 return{x:person.x,y:person.y,activity:person.activity};
})()`,scope);
assert(sampleHuman.x>10&&sampleHuman.y>10&&sampleHuman.activity==='home',
 'A human follows real plot coordinates, not local offsets as world coordinates');
for(let i=0;i<140&&!errors.length;i++){
 now+=290;vm.runInContext('heartbeat()',scope);
}
assert.equal(errors.length,0,'Simulation has no worker errors');
const s=vm.runInContext('saveSnapshot()',scope);
assert(s.cities.length>8,'Many real, geographically founded settlements now emerge');
const built=s.cities.reduce((n,c)=>n+c.assets.length,0);
assert(built>70,'Real human builders complete many funded structures');
const gender=s.agents.filter(a=>a.lifeKind==='human'&&a.alive!==false);
assert(gender.filter(a=>a.sex==='female').length>=50);
assert(gender.filter(a=>a.sex==='male').length>=50);
assert(frame?.creatures?.every(a=>a.lifeKind!=='human'||a.sex==='female'||a.sex==='male'),
 'Human sprites receive their real biological sex');
scope.onmessage({data:{type:'findHuman'}});
const firstHuman=humanFound.id;
scope.onmessage({data:{type:'findHuman'}});
assert(humanFound.id&&firstHuman!==humanFound.id,
 'Find Human cycles between distinct people instead of recentering a city');
scope.onmessage({data:{type:'followOrganism',id:firstHuman}});
vm.runInContext('render()',scope);
assert.equal(frame.focus?.id,firstHuman,
 'A named human remains the actual tracked target in rendered frames');
console.log(JSON.stringify({result:'PASS',catalogSpecies:1024,
 families:32,initialHumanFounders:citizens.length,founderHabitatsChecked:1024,
 foundedCities:s.cities.length,completedBuildings:built,
 femaleHumans:gender.filter(a=>a.sex==='female').length,
 maleHumans:gender.filter(a=>a.sex==='male').length,
 humanFollow:true,errors:0},null,2));
