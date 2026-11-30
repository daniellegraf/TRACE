#!/usr/bin/env node
'use strict';
/* KOSMOSSCAN V14 · true-world biography and institution integration.
  Run: node kosmosscan/tests/v14-regression.cjs */
const fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function engine(seed){
 let now=0,frame=null,errors=[],details=null,pick=null;
 const scope=vm.createContext({
  console,performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},
  onmessage:null,
  postMessage(m){
   if(m.type==='error')errors.push(m.message);
   if(m.type==='frame')frame=m;
   if(m.type==='organismDetail')details=m.agent;
   if(m.type==='randomLife')pick=m;
  }
 });
 scope.self=scope;
 scope.importScripts=(...names)=>{
  for(const name of names)vm.runInContext(
   fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
 };
 vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),
  scope,{filename:'life-worker-v9.js'});
 const send=m=>scope.onmessage({data:m});
 send({type:'start',seed});
 return{
  send,errors,get frame(){return frame;},
  get details(){return details;},get pick(){return pick;},
  tick(n,pan=false){
   for(let i=0;i<n&&!errors.length;i++){
    now+=291;vm.runInContext('heartbeat()',scope);
    if(pan&&i%27===0)send({type:'camera',
      view:{x:30+i%100,y:20+i%70,zoom:i%2?7:1}});
   }
  },
  save:()=>vm.runInContext('saveSnapshot()',scope)
 };
}
const a=engine(20261230),b=engine(20261230);
a.tick(1100);b.tick(1100,true);
assert.deepEqual(a.errors,[]);
assert.deepEqual(b.errors,[]);
const x=a.save(),y=b.save();
assert(x.agents.length>3000);
assert(x.agents.every((p,i)=>p.id===i+1));
assert(x.agents.every(p=>p.life&&p.life.birthTick>=0));
assert(x.agents.some(p=>p.life.career.length>=2));
assert(x.lifeState.relationships>0);
assert(x.lifeState.completedConstructions>0);
assert.equal(x.lifeState.completedTrades,x.economyState.completed);
assert.equal(x.civicState.links.reduce((n,pair)=>n+pair[1].trades,0),
 x.economyState.completed);
assert(x.civicState.organizations.length>0);
assert(x.civicState.organizations.every(org=>
 x.cities[org.cityId-1].assets.some(asset=>asset.id===org.assetId)));
const digest=q=>JSON.stringify({
 size:q.agents.length,
 cities:q.cities.map(c=>[c.id,c.assets.length]),
 species:q.emergenceState.species.length,
 civic:q.civicState.organizations.map(o=>[o.id,o.type,o.workCount]),
 trade:q.economyState.completed,
 histories:q.lifeState.nextEvent,
 people:q.agents.slice(-10).map(p=>[p.id,p.g.bio.mutations,p.life.built])
});
assert.equal(digest(x),digest(y),'Camera movement does not alter physical world');
a.send({type:'randomLife',mode:'random'});
const standard=a.pick;
assert(standard.id>=1&&standard.id<=x.agents.length);
a.send({type:'randomLife',mode:'interesting'});
const interesting=a.pick;
assert(interesting.id>=1&&interesting.id<=x.agents.length);
a.send({type:'inspectOrganism',id:interesting.id});
assert(a.details&&a.details.life&&a.details.life.timeline.length>0);
assert(a.details.life.timeline.every(ev=>ev.actor===interesting.id));
a.tick(7);b.tick(7,true);
assert.equal(digest(a.save()),digest(b.save()),
 'Observer selections do not perturb evolutionary RNG');
const legacy=engine(993);
legacy.send({type:'restore',data:{...x,version:'13.0.0',lifeState:null,civicState:null}});
legacy.tick(40);
assert.deepEqual(legacy.errors,[],'V13 snapshot compatibility');
console.log(JSON.stringify({result:'PASS',organisms:x.agents.length,
 cities:x.cities.length,completedStructures:x.cities.reduce((n,c)=>n+c.assets.length,0),
 institutions:x.civicState.organizations.length,partners:x.civicState.links.length,
 deliveries:x.economyState.completed,lifeEvents:x.lifeState.nextEvent,
 relationshipLinks:x.lifeState.relationships,
 randomID:standard.id,interestingID:interesting.id,
 deterministic:true,saveCompatibility:true},null,2));
