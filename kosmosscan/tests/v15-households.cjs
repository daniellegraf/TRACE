#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),
 vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ctx={self:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'life-households-v15.js'),'utf8'),ctx);
const engine=ctx.self.V15Households.create();
const parent={id:1,clan:0,x:24,y:30,alive:true,age:220,
 energy:.9,life:{homeCity:1}};
const mate={id:2,clan:0,x:24,y:30,alive:true,age:230,
 energy:.9,life:{homeCity:1}};
const child={id:3,clan:0,x:25,y:30,alive:true,age:10,
 energy:.30,lifeSpan:800,life:{}};
const city={id:1,name:'Riverhome',x:24,y:30,clan:0,
 assets:[{id:17,kind:'dwelling',capacity:1}],stock:{food:1,material:0}};
const records=[],w={step:1,agents:[parent,mate,child],cities:[city],
 life:{record:(a,k,step,text,info)=>records.push({actor:a.id,k,step,info})}};
engine.born(child,parent,mate,w);
assert.equal(engine.view(w).households,1,'Real biological parents and child form a household');
engine.step(w);
assert.equal(engine.view(w).housed,1,'Housing requires an existing dwelling');
assert.equal(engine.view(w).preview[0].buildingId,17,'Occupancy is tied to actual building ID');
w.step=4;engine.step(w);
assert(engine.view(w).careActions>=1,'Living caregiver actually fed their dependent');
assert(city.stock.food<1,'Care physically debits settlement food inventory');
assert(child.energy>.30,'Child actually receives feeding and gains energy');
assert(records.some(e=>e.k==='received_care'&&e.actor===3),
 'Child biography contains only completed physical care actions');
assert(records.some(e=>e.k==='care'&&e.actor===1),
 'Caregiver biography records the transaction');
const ledger=engine.inspect(1,w);
assert.deepEqual(JSON.parse(JSON.stringify(ledger.parents)),[1,2]);
const previous=engine.view(w).foodDistributed;
parent.alive=false;parent.deathCause='old-age';w.step=12;
engine.death(parent,w);engine.step(w);
assert.equal(engine.inspect(1,w).members.find(x=>x.id===1).alive,false,
 'A deceased parent remains a persistent ancestor in household genealogy');
assert(engine.inspect(1,w).history.some(x=>x.type==='loss'),
 'Family history records actual death without deleting household');
const snapshot=engine.snapshot(),restored=ctx.self.V15Households.create();
restored.restore(snapshot,w);
assert.equal(restored.view(w).households,1);
assert.equal(restored.view(w).foodDistributed,engine.view(w).foodDistributed);
const noHome=ctx.self.V15Households.create(),world2={...w,
 cities:[{...city,assets:[],stock:{food:5,material:0}}]};
const child2={...child,id:4,life:{},energy:.25};world2.agents=[parent,mate,child,child2];
w.step=13;world2.step=13;
noHome.born(child2,mate,null,world2);noHome.step(world2);
assert.equal(noHome.view(world2).housed,0,
 'No fictitious housing or care is awarded without a completed dwelling');
assert.equal(noHome.view(world2).foodDistributed,0);
console.log(JSON.stringify({result:'PASS',households:1,
 housed:1,careEvents:engine.view(w).careActions,
 foodDistributed:previous,persistentKin:true,noFakeHomes:true,
 restored:true},null,2));
