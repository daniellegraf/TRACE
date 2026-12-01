#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),
 vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ctx={self:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'life-mobility-v15.js'),'utf8'),ctx);
let s=717;
const R=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
const m=ctx.self.V15Mobility.create(R),W=180,H=112;
const terrain=new Uint8Array(W*H).fill(2);
const road={id:1,from:1,to:2,polyline:[[40,40],[55,40],[75,40]]};
const cities=[
 {id:1,name:'Westfield',x:40,y:40,clan:0,
  stock:{food:15,material:30,energy:40},assets:[
   {id:12,kind:'transport'},{id:13,kind:'workshop'},
   {id:14,kind:'factory'},{id:15,kind:'power'}]},
 {id:2,name:'Eastgate',x:75,y:40,clan:0,
  stock:{food:15,material:30,energy:40},assets:[
   {id:22,kind:'transport'},{id:23,kind:'workshop'},
   {id:24,kind:'factory'},{id:25,kind:'power'}]}
];
const agents=Array.from({length:36},(_,i)=>({id:i+1,
 clan:0,x:i<18?41:75,y:40,age:90,alive:true}));
const events=[];
const world={seed:717,step:0,cities,agents,clans:[{tech:Array(16).fill(.7)}],
 livingIds:agents.map(x=>x.id),terrain,
 emergence:{roadLinks:()=>[road]},
 life:{record:(a,kind,step,text,data)=>events.push({id:a.id,kind,step,data})}};
const from=cities[0],to=cities[1],a=agents[0];
let initial=from.stock.material;
const q=m.assign(world,from,to,a,1.2,'lumber');
assert(q.vehicleId,'A completed road/industry plus paid material constructs a real vehicle');
assert(['truck','cart'].includes(q.mode));
assert.equal(m.view(world).fleet,1);
assert(from.stock.material<initial,'Actual building materials are deducted for vehicle creation');
assert.equal(m.view(world).active[0].driver,a.id,'Persistent freight vehicle has an actual driver');
assert(q.route.length>=2,'Road freight uses registered built infrastructure');
m.finish(a,{vehicleId:q.vehicleId,to:to.id},world,true);
assert.equal(m.view(world).deliveries,1);
assert.equal(m.view(world).latest[0].garageCity,to.id,
 'A delivered vehicle is physically garaged at destination, not teleported home');
const b=agents[21],old=to.stock.material;
const q2=m.assign(world,to,from,b,1.2,'material');
assert.equal(q2.vehicleId,q.vehicleId,
 'Vehicle can be reused from the actual geographic depot without paying the factory twice');
assert.equal(to.stock.material,old,'Reusing an existing truck cannot duplicate production costs');
m.finish(b,{vehicleId:q2.vehicleId,to:from.id},world,true);
const noRoadWorld={...world,emergence:{roadLinks:()=>[]}};
const isolated={id:3,name:'Unconnected',x:120,y:20,clan:0,stock:{material:30},
 assets:[{id:31,kind:'transport'},{id:32,kind:'workshop'}]};
const walk=m.assign(noRoadWorld,isolated,from,agents[31],2.2,'material');
assert.equal(walk.vehicleId,null,'No built connection => no imaginary road vehicle');
assert.equal(walk.mode,'walk');
const snap=m.snapshot(),r=ctx.self.V15Mobility.create(R);
r.restore(snap);
assert.equal(r.view(world).fleet,1,'Fleet IDs and actual garages survive saves');
assert.equal(r.view(world).deliveries,2,'Completed freight histories survive saves');
// Build real rail and airport projects. Each construction pulse must have
// a living worker in range and a physically deducted supply budget.
for(let t=18;t<=1500;t+=18){
 world.step=t;m.step(world);
}
const links=m.view(world).links;
assert(links.some(x=>x.type==='airfield'&&x.from===1),
 'Airfield needs workers, material, built factory/power and transport');
assert(links.some(x=>x.type==='rail'&&x.from===1&&x.to===2),
 'Real workers must build a persistent railway before any train can use it');
assert(links.every(x=>x.workers.length>0&&x.spent>0),
 'Infrastructure cannot appear without named workers or spent materials');
// The rail may be preferred to a truck if the airfield is absent.
const noPlane=m.assign(world,from,to,a,2.4,'food');
assert(noPlane.mode==='aircraft'||noPlane.mode==='train',
 'Actual completed advanced infrastructure enables higher-order transportation');
console.log(JSON.stringify({result:'PASS',vehicles:m.view(world).fleet,
 modes:m.view(world).modes,completeInfrastructure:links.length,
 realBuilders:events.filter(x=>x.kind==='infrastructure').length,
 deliveries:m.view(world).deliveries},null,2));
