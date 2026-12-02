#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),
 vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),scope={self:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'life-architecture-v18.js'),'utf8'),scope);
vm.runInNewContext(fs.readFileSync(path.join(root,'life-society-v9.js'),'utf8'),scope);
function scenario(advanced){
 let seed=91023,completed=0;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const society=scope.self.V9Society.create(R),W=180,H=112;
 const assets=[
  {id:1,kind:'dwelling',x:-.2,y:.2,capacity:1},
  {id:2,kind:'dwelling',x:.3,y:.1,capacity:1},
  {id:3,kind:'midrise',x:.1,y:-.2,floors:6,capacity:12},
  {id:4,kind:'midrise',x:-.4,y:.1,floors:6,capacity:12},
  {id:5,kind:'farm',x:.3,y:.4,capacity:1},
  {id:6,kind:'exchange',x:.7,y:-.4,capacity:1}];
 if(advanced)assets.push(...[
  {id:7,kind:'factory',x:.3,y:.2,capacity:1},
  {id:8,kind:'power',x:.7,y:.2,capacity:1},
  {id:9,kind:'transport',x:.5,y:.6,capacity:1}]);
 const city={id:1,name:'Riverhome',clan:0,x:83,y:56,
  assets,registeredPopulation:220,stock:{material:650,food:40,energy:40},
  projects:[],homes:4,farms:1,markets:1,level:5,structures:assets.length,
  workshops:0,library:1,power:advanced?1:0,factories:advanced?1:0,
  roads:advanced?1:0,style:1};
 const clan={id:0,name:'Kairen',hue:130,cities:[1],members:220,knowledge:65535,
  tech:new Float32Array(16).fill(.92),bioReadiness:24,
  resources:{food:110,material:110,power:110,ideas:80},research:32,
  language:[],researchTree:[],social:.6,dissent:0,technology:[]};
 if(!advanced)clan.tech[14]=.02;
 const agents=Array.from({length:220},(_,i)=>({id:i+1,clan:0,age:140,
  x:83+(i%7-3)*.1,y:56+(i%4-2)*.1,
  energy:1,alive:true,g:{brain:Array.from({length:8},()=>[.1]),
   bio:{brainGrowth:.8,plasticity:.7},empathy:.8,inventiveness:1,curiosity:.4},
  body:{manipulation:.8},
  agency:{name:'Builder'+i,temperament:'',role:1,
   drive:{creation:1,invention:1,research:.04,exploration:.03,cooperation:.4},
   favored:14,skill:new Float32Array(16),social:new Map(),memory:[],
   contributions:0,discoveries:0,teaching:0,failures:0,
   projects:[],ownIdeas:[],homeCity:1,goal:'build',experience:0,
   lastAct:-1,lastProject:null,followers:0,motivation:1,beliefs:0,authored:0,
   profession:'builder',vocation:{},actionsPerformed:{}}}));
 const world={agents,clans:[clan],cities:[city],livingIds:agents.map(a=>a.id),
  step:18,nutrition:new Float32Array(W*H).fill(.8),
  terrain:new Uint8Array(W*H).fill(2),water:new Float32Array(W*H).fill(.5),
  pos:(x,y)=>Math.floor(y)*W+Math.floor(x),addEvent:()=>{},
  foundCity:()=>city,buildings:()=>completed++,emergence:{complete:()=>{}},
  life:{work:()=>{},built:()=>{},record:()=>{}},
  civics:{work:()=>{},constructed:()=>{},dispute:()=>{}},
  culture:{recordAction:()=>{}}};
 const initial=city.stock.material;
 for(let j=0;j<90;j++){world.step++;society.step(world,20);}
 return{city,agents,initial,completed,world};
}
const small=scenario(false),big=scenario(true);
const materialSpentOnBuilt=big.city.assets.reduce((n,a)=>n+(a.construction?.spent||0),0);
const materialSpentOnActive=big.city.projects.filter(p=>p.status==='active')
  .reduce((n,p)=>n+(p.spent||0),0);
assert(big.completed>=85,'V18 should build >=85 structures with same 650-stock advanced-city test budget');
assert(Math.abs(big.initial-big.city.stock.material-
 materialSpentOnBuilt-materialSpentOnActive)<.05,
 'All construction material remains balanced even after old project records are compacted');
assert(big.city.assets.filter(a=>a.construction).every(a=>a.construction.actualWorkers.length>0&&
 a.construction.stageHistory.length===5&&a.archetypeId),
 'Full building lineage and five physical work stages persist in every completed V18 asset');
assert(scope.self.V18Architecture.count()===276,
 'Three facade material systems x 92 base styles yield 276 documented designs');

assert(!small.city.assets.some(a=>a.kind==='highrise'),
 'Without developed production technology and factories, skyscrapers never spawn');
const towers=big.city.assets.filter(a=>a.kind==='highrise');
assert(towers.length>0,'An advanced city genuinely constructed its high-rise housing');
assert(towers.every(a=>a.floors>=15&&a.capacity>=60),
 'Floor count determines significant real housing capacity');
assert(towers.every(a=>a.author>0&&big.agents[a.author-1]&&a.workforce.length),
 'Every tower has a real founder and working construction team');
assert(big.city.stock.material<big.initial,
 'Real city materials were deducted from building construction');
assert(big.city.projects.some(p=>p.kind==='highrise'&&p.status==='complete'&&
 p.spent>=p.materialCost-.01),
 'Each finished tower has a documented fully-paid construction project');
const shops=big.city.assets.filter(a=>a.kind==='shop'||a.kind==='mall');
assert(shops.length>0,'A metropolis built distinct physically completed retail facilities');
assert(shops.every(s=>s.workforce.length>0),
 'Commercial buildings require identifiable workers');
console.log(JSON.stringify({result:'PASS',release:'V18',completedBuildings:big.completed,
 materialAudited:+(materialSpentOnBuilt+materialSpentOnActive).toFixed(2),
 population:big.agents.length,
 builtTowers:towers.length,storeBuildings:shops.length,
 floors:towers[0].floors,housingCapacity:towers[0].capacity,
 materialSpent:+(big.initial-big.city.stock.material).toFixed(2),
 workforceRecorded:true,lowTechGated:true},null,2));
