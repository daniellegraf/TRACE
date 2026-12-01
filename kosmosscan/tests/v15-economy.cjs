#!/usr/bin/env node
'use strict';
/* V15 phase C: real actor + ecology backed production and trade. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function engine(seed){
 const sandbox={self:{}};
 for(const file of ['life-economy-v12.js','life-economy-v15.js'])
  vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox,{filename:file});
 let x=seed|0;
 const R=()=>((x=Math.imul(x,1664525)+1013904223|0)>>>0)/4294967296;
 const E12=sandbox.self.V12Economy.create(R),E15=sandbox.self.V15Economy.create(R);
 const W=180,H=112,terrain=new Uint8Array(W*H).fill(2);
 const water=new Float32Array(W*H).fill(.6),
  temperature=new Float32Array(W*H).fill(.55),
  nutrition=new Float32Array(W*H).fill(.5);
 for(let y=42;y<=58;y++)for(let x=58;x<=78;x++)terrain[y*W+x]=1;
 const agents=Array.from({length:36},(_,i)=>({
  id:i+1,clan:0,x:66+(i%6)*.5,y:49+Math.floor(i/6)*.5,
  age:100,angle:0,body:{motor:1,processing:1},g:{empathy:.7}
 }));
 const cities=[
  {id:1,name:'Forested Town',clan:0,x:70,y:50,
   assets:[{id:100,kind:'workshop',author:1}],
   stock:{food:1,material:0},projects:[]},
  {id:2,name:'Growing City',clan:0,x:105,y:50,
   assets:[{id:200,kind:'factory',author:2}],
   stock:{food:1,material:0},
   projects:[{id:1,status:'active',workers:[2],materialCost:30,required:500,work:5}]}
 ];
 const records=[];
 const world={step:0,agents,cities,clans:[{id:0}],terrain,water,temperature,nutrition,
  pos:(x,y)=>((Math.floor(y)%H+H)%H)*W+((Math.floor(x)%W+W)%W),
  life:{record:(a,kind,step,description,context)=>records.push({actor:a.id,kind,step,description,context}),
   traded:()=>{}},
  civics:{traded:()=>{}},industry:E15};
 E15.setup(world);
 const initial=E15.snapshot().forest.reduce((a,b)=>a+b,0);
 let maxTransit=0;
 for(let t=0;t<2500;t++){
  world.step=t;
  E15.step(world);E12.step(world);
  for(const a of agents){
   E12.agentTick(a,world);
   E15.agentTick(a,world);
   // Normal organism locomotion; this harness does not invent a delivery.
   if(!a.industryJobId){
    a.x=(a.x+Math.cos(a.angle)*.47+W)%W;
    a.y=(a.y+Math.sin(a.angle)*.47+H)%H;
   }
   assert(!(a.industryJobId&&a.tradeJobId),
    'No real actor can be hired for two active freight/forestry jobs');
  }
  maxTransit=Math.max(maxTransit,E12.view(world).activeTrades);
 }
 return{E12,E15,world,records,initial,maxTransit};
}
const A=engine(14933),B=engine(14933);
const a=A.E15.view(A.world),b=B.E15.view(B.world),ship=A.E12.view(A.world);
assert.equal(a.companies,2,'Only two constructed production assets create companies');
assert.deepEqual(JSON.parse(JSON.stringify(a.companyOverview.map(x=>[x.kind,x.founder]))),
 [['sawmill',1],['fabrication',2]],'Firm founder IDs refer to real builders');
assert(a.harvested>5,'Identified workers collected physical forest biomass');
assert(a.forestRemaining<A.initial,'Finite forest resources were consumed');
assert(a.lumberProduced>4,'Sawmill actually converted harvested wood');
assert(a.lumberProduced<=a.harvested*.79+.001,
 'No lumber is invented without harvested wood');
assert(a.fabricated>3&&a.fabricated<=a.lumberProduced*.82+.001,
 'Factory converts delivered lumber to building supplies with losses');
assert(ship.completed>1&&A.maxTransit>0,
 'Actual identified carriers completed multiple multi-city shipments');
assert(ship.transactions.some(x=>x.kind==='lumber'),
 'Intercity trade contains physical lumber, not just abstract material');
assert(A.world.cities[1].stock.material>0,
 'Receiving factory has genuinely created new construction supplies');
assert(a.companyOverview[0].transactions>0&&a.companyOverview[0].sold>0,
 'A real sawmill records revenue only when its lumber shipment is delivered');
assert(A.records.some(e=>e.kind==='forestry')&&A.records.some(e=>e.kind==='forestry_delivery'),
 'Individual biographies preserve resource extraction and freight events');
assert(A.records.every(e=>A.world.agents[e.actor-1]?.id===e.actor),
 'Every recorded forestry event links to an existing organism ID');
for(const c of A.world.cities)
 for(const [k,v] of Object.entries(c.stock))
  assert(v>=-1e-8,'No negative inventory for '+k);
assert.equal(JSON.stringify(a.companyOverview.map(x=>x.sold)),JSON.stringify(b.companyOverview.map(x=>x.sold)),
 'Same seeded decisions give identical completed sales');
assert.equal(JSON.stringify(A.E12.view(A.world).transactions),JSON.stringify(B.E12.view(B.world).transactions),
 'Seeded economies produce identical deliveries and pricing');
const saved=A.E15.snapshot();
const next=A.E15.view(A.world);
const C=A.E15.snapshot(),r=A.E15;
r.restore(saved,A.world);
assert.equal(r.view(A.world).companies,next.companies,'Firms persist across restore');
assert.equal(r.view(A.world).forestRemaining,next.forestRemaining,
 'Remaining physical forest stock persists across restore');
assert.deepEqual(r.view(A.world).companyOverview.map(x=>x.id),
 next.companyOverview.map(x=>x.id),'Company identities persist');
const extra={id:3,name:'Unbuilt region',clan:0,x:160,y:80,assets:[],stock:{food:0,material:0},projects:[]};
A.world.cities.push(extra);A.world.step=2501;r.step(A.world);
assert.equal(r.view(A.world).companies,2,
 'A region with no constructed business facility cannot acquire a fake firm');
console.log(JSON.stringify({result:'PASS',companies:a.companies,
 harvest:a.harvested,lumber:a.lumberProduced,processed:a.fabricated,
 delivered:ship.completed,intercityTrades:ship.transactions.length,
 uniqueFounders:true,agentHistory:true,noDuplicatedResources:true,
 exactSeedReplay:true,restore:true},null,2));
