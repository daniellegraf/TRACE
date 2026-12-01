#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),
 path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),scope={self:{}};
for(const name of ['life-v14.js','life-demography-v15.js'])
 vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
const life=scope.self.V14Lives.create(7001),d=scope.self.V15Demography.create(7001);
const terrain=new Uint8Array(180*112).fill(1);
const records=[],assets=[{id:100,kind:'commons'}];
const cities=[{id:1,name:'Riverhome',clan:0,x:45,y:40,
 assets,stock:{food:5,material:2},registeredPopulation:0}];
const clans=[{id:0,members:0,languageAge:9,knowledge:7,cities:[1]}];
const agents=[];
const other={id:1,clan:0,x:45,y:40,age:200,energy:.8,
 parents:[],body:{armor:.3,storage:.4},g:{bio:{latency:20}}};
const a={id:2,clan:0,x:46,y:40,age:1200,energy:.8,
 parents:[1],body:{armor:.2,storage:.4},g:{bio:{latency:20}}};
const child={id:3,clan:0,x:46,y:40,age:5,energy:.8,
 parents:[2,1],body:{armor:.2},g:{bio:{latency:20}}};
agents.push(other,a,child);
d.init(7001);
for(const person of agents){d.register(person,3);clans[0].members++;}
life.birth(other,null,null,3,cities);life.birth(a,other,null,5,cities);
life.birth(child,a,other,7,cities);
assert.equal(d.count(),3);
const hook={deaths:0,aborts:0,death(){this.deaths++},abort(){this.aborts++}};
const world={seed:7001,step:1800,terrain,agents,cities,clans,life,
 emergence:hook,trade:{abort(){records.push('trade-abort')}},
 industry:{abort(){records.push('industry-abort')}},mobility:{}};
a.tradeJobId=77;a.industryJobId=98;
a.lifeSpan=550;
const death=d.tick(a,world);
assert.equal(death,true,'Aging caused a genuine recorded death');
assert.equal(a.alive,false,'Dead organism becomes inactive');
assert.equal(d.count(),2,'Live index excludes deceased organism');
assert.strictEqual(agents[a.id-1],a,'The permanent historical ID is never recycled');
assert.equal(clans[0].members,2,'Community resident counts track live organisms');
assert.equal(hook.deaths,1,'Species extinction census receives death signal');
assert.equal(hook.aborts,1,'Construction courier is canceled before death');
assert.equal(d.view().funerals,1,'Real surviving kin and an existing commons triggered memorial');
assert.equal(cities[0].stock.food,4.95,'Memorial consumes a real material offering');
assert(a.life.events.some(x=>x.kind==='death'),'Life archive records the cause of death');
assert(a.life.events.some(x=>x.kind==='memorial'),'Memorial tied to the deceased');
assert.equal(life.inspect(a,agents,cities).state.alive,false,'Deceased biography persists');
assert.equal(life.inspect(child,agents,cities).family.parents.some(x=>x.id===2&&!x.alive),true,
 'Children can inspect deceased biological parents');
assert.equal(d.tick(a,world),false,'No duplicate death events');
const snapshot=d.snapshot();
const d2=scope.self.V15Demography.create(1);
d2.restore(snapshot,world);
assert.equal(d2.count(),2,'Restored living IDs preserve live index');
assert.equal(d2.view().funerals,1,'Real memorial history is persistent');
assert(d2.pick(agents,()=>0)?.alive!==false);
const old=scope.self.V15Demography.create(1);
const legacy=agents.map((p,i)=>({...p,id:i+1,alive:undefined,livingSlot:undefined}));
old.restore(null,{seed:7001,step:1500,agents:legacy},{legacy:true});
assert.equal(old.view().legacyImmortality,true,'Old worlds are not silently converted to mortality rules');
assert.equal(old.tick(legacy[0],{...world,agents:legacy}),false,'Legacy no-death rule is enforced');
const empty=scope.self.V15Demography.create(1);
empty.init(1);const lone={...other,id:1,alive:undefined,livingSlot:undefined,
 lifeSpan:100};
const worldNoCeremony={...world,agents:[lone],cities:[{...cities[0],assets:[]}],clans:[{...clans[0],members:1}]};
empty.register(lone,0);lone.age=100;
empty.tick(lone,worldNoCeremony);
assert.equal(empty.view().funerals,0,'No fabricated funeral without an actual ceremony site');
console.log(JSON.stringify({result:'PASS',deaths:d.view().deaths,
 archived:a.id,active:d.count(),memorials:d.view().funerals,
 kinLink:true,legacy:true,restore:true},null,2));
