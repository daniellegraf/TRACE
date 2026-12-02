#!/usr/bin/env node
'use strict';
/* V18 regression: architectural plurality, resource-backed accelerated build,
 * persistence and backward-compatible worker loading. No phantom structures.
 */
const fs=require('node:fs'),path=require('node:path'),
 vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),scope={self:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'life-architecture-v18.js'),'utf8'),scope,
 {filename:'life-architecture-v18.js'});
vm.runInNewContext(fs.readFileSync(path.join(root,'life-society-v9.js'),'utf8'),scope,
 {filename:'life-society-v9.js'});
const A=scope.self.V18Architecture;
assert.equal(A.baseCount(),92,'There should be 92 fundamentally different base typologies');
assert.equal(A.count(),276,'Material-facade combinations yield 276 individually persistent design variants');
const types=['dwelling','midrise','highrise','shop','mall','farm','commons','workshop',
 'factory','academy','power','observatory','exchange','archive','clinic','council',
 'transport','shipyard','communication'];
for(const kind of types){
 assert(A.variants(kind).length>=4,'Each supported building kind has real variations: '+kind);
 for(const variant of A.variants(kind))
  assert(variant.width>0&&variant.height>0&&variant.label&&variant.id);
}
const distinct=new Set(Array.from({length:80},(_,i)=>
 A.select('dwelling',{style:i%8},{id:i+1},()=>((i*37)%101)/101).archetype));
assert(distinct.size>=8,'Small residential buildings actually vary in form');
function scenario(initialStock,seed,biome=1){
 let built=0;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const society=scope.self.V9Society.create(R),W=180,H=112;
 const city={id:1,clan:0,name:'Kuststad',x:40,y:40,style:2,assets:[],
  assetCounts:{},projects:[],stock:{material:initialStock,food:80},
  registeredPopulation:180,homes:0,level:1,activity:[]};
 const clan={id:0,name:'Kultur',cities:[1],members:200,
  tech:new Float32Array(16).fill(.65),
  resources:{material:300,food:300,power:80,ideas:80},research:0,
  researchTree:[],inventions:[],bioReadiness:1,social:0,knowledge:0};
 const agents=Array.from({length:80},(_,i)=>({id:i+1,clan:0,x:40,y:40,
  age:30,alive:true,lifeKind:'human',energy:1,body:{manipulation:1},
  g:{bio:{brainGrowth:.7,plasticity:.7},brain:[[0],[0]],
   empathy:.8,inventiveness:.8,curiosity:.6}}));
 const world={agents,clans:[clan],cities:[city],step:150,
  terrain:new Uint8Array(W*H).fill(biome),nutrition:new Float32Array(W*H).fill(.8),
  water:new Float32Array(W*H).fill(.5),
  pos:(x,y)=>((Math.floor(y)+H)%H)*W+(Math.floor(x)+W)%W,
  citizenIds:agents.map(x=>x.id),addEvent:()=>{},buildings:()=>{built++},
  foundCity:()=>false,emergence:{complete:asset=>{
   // Earlier engine writes builder-biological geometry before V18 adds a
   // persistent roof/form profile. Both must survive.
   asset.architecture={radial:true,builderSpecies:42};
  }}};
 for(let k=0;k<8;k++){world.step++;society.step(world,800);}
 return{city,clan,agents,built};
}
const supplied=scenario(500,49119);
assert(supplied.built>=20,'A populated supplied society should build many sites');
assert(supplied.city.assets.length===supplied.built);
assert(supplied.city.assets.every(a=>a.construction?.spent>0&&a.construction?.actualWorkers.length),
 'Each completed asset carries a real five-stage labor and materials audit');
assert(supplied.city.projects.filter(p=>p.status==='complete').every(p=>
 p.stageHistory.length>=3&&p.stageHistory[0].stage==='planering'),
 'Projects advance through documented construction phases');
assert(supplied.city.assets.every(a=>a.author>=1&&a.workforce.length>=1),
 'Every completed building retains real founder and working crew');
assert(supplied.city.assets.every(a=>a.archetype&&a.archetypeId&&
 a.architecture.form&&a.architecture.builderSpecies===42),
 'Built assets keep both archetype and original builder morphology');
assert(new Set(supplied.city.assets.map(a=>a.archetype)).size>=12,
 'Actual completed assets display diverse architecture');
const materials=supplied.city.projects.reduce((sum,p)=>sum+(p.spent||0),0);
assert(Math.abs(500-supplied.city.stock.material-materials)<.01,
 'Construction material stock equals actual project spending');
const snapshot=JSON.parse(JSON.stringify(supplied.city));
assert(snapshot.assets.every(a=>a.archetypeId&&a.architecture.roofStyle!==undefined),
 'Arch styles remain serializable across save/restore');
const flooded=scenario(500,49119,0);
assert.equal(flooded.built,0,'A terrestrial city cannot invent buildable plots on open ocean');
const unfunded=scenario(0,49119);
assert.equal(unfunded.built,0,'No local materials means no invented finished buildings');
const worker=fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8');
assert(worker.includes("'./life-architecture-v18.js'"),'Worker imports V18 catalog');
for(const old of ["'15.0.0'","'16.0.0'","'17.0.0'"])
 assert(worker.includes("s.version!=="+old),'Old save compatibility: '+old);
for(const script of ['v13-art.js','v14-planet.js','v12-world.js'])
 new vm.Script(fs.readFileSync(path.join(root,script),'utf8'),{filename:script});
console.log(JSON.stringify({result:'PASS',archetypes:A.count(),baseArchetypes:A.baseCount(),types:types.length,
 built:supplied.built,distinctCompleted:new Set(supplied.city.assets.map(a=>a.archetype)).size,
 materialSpent:+materials.toFixed(2),noPhantomBuild:unfunded.built===0,
 oldSaveVersions:true},null,2));
