#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),
 vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ctx={self:{}};
for(const name of ['life-economy-v12.js','life-economy-v15.js','life-households-v15.js'])
 vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
let seed=1312;
const R=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const legacy=ctx.self.V12Economy.create(R),industry=ctx.self.V15Economy.create(R),
 households=ctx.self.V15Households.create();
const W=180,H=112,terrain=new Uint8Array(W*H).fill(1),
 nutrition=new Float32Array(W*H).fill(.80),
 water=new Float32Array(W*H).fill(.60),
 temperature=new Float32Array(W*H).fill(.5);
const parent={id:1,clan:0,x:70,y:50,age:260,alive:true,
 energy:1,body:{processing:1},g:{bio:{latency:20}},life:{homeCity:1}};
const child={id:2,clan:0,x:70,y:50,age:10,alive:true,
 energy:.2,body:{},lifeSpan:880,life:{}};
const city={id:1,name:'Farmmarket',clan:0,x:70,y:50,
 assets:[{id:10,kind:'farm',author:1},{id:11,kind:'shop',author:1},
  {id:12,kind:'dwelling',author:1,capacity:3}],
 stock:{food:.30,material:2},projects:[]};
const evidence=[],world={step:0,agents:[parent,child],cities:[city],
 clans:[{id:0,socialRoster:[1]}],terrain,nutrition,water,temperature,
 pos:(x,y)=>((Math.floor(y)%H+H)%H)*W+((Math.floor(x)%W+W)%W),
 life:{record:(a,k,t,msg,data)=>evidence.push({actor:a.id,k,t,data})},
 industry,households};
industry.setup(world);
households.born(child,parent,null,world);
const initial=.30;
for(let step=1;step<=720;step++){
 world.step=step;
 // Biological energy needs continue in the long-running organism core.
 if(step%5===0)child.energy=.24;
 legacy.step(world);industry.step(world);households.step(world);
}
const e=legacy.view(world),m=industry.view(world),h=households.view(world),
 market=m.companyOverview.find(c=>c.kind==='retail');
assert(market,'Completed shop must become a persistent asset-backed business');
assert(market.transactions>0,'Caregivers with earned wages actually purchase real food');
assert(market.sold>0,'Store sales reduce finite retail stock');
assert(e.producedFood>0,'Food originated from a named farmworker consuming ecology');
assert(parent.totalWages>0&&parent.wageTasks>0,'Actual harvest work funded the buyer');
assert(parent.wallet>=0,'Households cannot buy goods beyond verified earned credit');
assert(market.inventory.food>=0&&city.stock.food>=0,'No negative goods inventory');
const physical=city.stock.food+market.inventory.food+h.foodDistributed;
assert(Math.abs(physical-(initial+e.producedFood))<.035,
 'Physical mass is conserved across producer, retail inventory and consumed meals');
const monetary=(city.economy.ledger||0)+(market.cash||0)+(parent.wallet||0);
assert(Math.abs(monetary)<.00001,
 'Worker wages, producer-shop and household purchases are double-entry balanced');
assert(evidence.some(x=>x.k==='retail_purchase'&&x.actor===1),
 'Actual retail purchase is documented in the buyer biography');
assert.equal(h.housed,1,'Child and parent live in a real finished dwelling');
const save=industry.snapshot(),replay=ctx.self.V15Economy.create(R);
replay.restore(save,world);
assert.equal(replay.view(world).companies,m.companies);
console.log(JSON.stringify({result:'PASS',shops:m.companies,
 foodProduced:+e.producedFood.toFixed(2),foodSold:+market.sold.toFixed(2),
 familyMeals:h.careActions,paidWages:+parent.totalWages.toFixed(3),
 stockConservation:true,zeroSumMonetaryCredits:true,realBuyer:true,
 saveRestore:true},null,2));
