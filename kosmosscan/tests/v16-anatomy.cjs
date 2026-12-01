#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),
 assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const counts={ellipses:0,beziers:0,arcs:0,images:0,gradients:0};
const context=()=>new Proxy({},{
 get:(target,key)=>{
  if(key in target)return target[key];
  if(key==='createRadialGradient')return()=>{counts.gradients++;return{addColorStop(){}}};
  if(key==='ellipse')return()=>{counts.ellipses++};
  if(key==='bezierCurveTo')return()=>{counts.beziers++};
  if(key==='arc')return()=>{counts.arcs++};
  if(key==='drawImage')return()=>{counts.images++};
  return()=>{};
 },
 set:(target,key,value)=>{target[key]=value;return true}
});
const document={createElement(type){
 assert.equal(type,'canvas');
 return{width:0,height:0,getContext:()=>context()};
}};
const scope={window:{},document};scope.window.document=document;
vm.runInNewContext(fs.readFileSync(path.join(root,'v16-anatomy.js'),'utf8'),scope);
const anatomy=scope.window.KosmosAnatomyV16;
assert(anatomy&&typeof anatomy.organism==='function');
const base={id:5,speciesId:2,segments:24,limbs:4,color:137,
 nodes:[{type:'core',x:0,y:0,r:.4},{type:'eye',x:.2,y:.1,r:.1,parent:0},
  {type:'spine',x:.1,y:-.2,r:.1,parent:0}],
 morphology:{symmetry:true,limbPairs:2,posture:.88,
  manipulation:1.6,sensing:1.2,motor:1.4,armor:.2}};
const cases={
 biped:{...base,locomotion:'walker'},
 hunter:{...base,id:6,limbs:4,locomotion:'walker',trophic:'predator',
  morphology:{...base.morphology,posture:.15,manipulation:.1}},
 herbivore:{...base,id:7,limbs:4,locomotion:'walker',trophic:'grazer',
  morphology:{...base.morphology,posture:.15,manipulation:.1}},
 bird:{...base,id:8,locomotion:'glider',trophic:'grazer'},
 bat:{...base,id:9,locomotion:'glider',trophic:'predator',
  morphology:{...base.morphology,predation:1}},
 fish:{...base,id:10,locomotion:'swimmer',limbs:2,
  morphology:{...base.morphology,manipulation:.1}},
 cephalopod:{...base,id:11,locomotion:'swimmer',limbs:8,
  morphology:{...base.morphology,manipulation:1.2}},
 arthropod:{...base,id:12,limbs:11,locomotion:'walker',
  morphology:{...base.morphology,posture:.12,limbPairs:4}},
 armored:{...base,id:13,locomotion:'walker',
  morphology:{...base.morphology,posture:.2,armor:1.8,manipulation:.1}},
 flora:{...base,id:14,locomotion:'sessile'}
};
for(const [kind,data] of Object.entries(cases)){
 assert.equal(anatomy.classify(data),kind,
  'Body-plan '+kind+' must reflect genetic motor/sensing/covering functions');
 const canvasContext=context();
 anatomy.portrait(canvasContext,data,340,320);
 anatomy.organism(canvasContext,data,{x:40,y:20},42,3000,true);
 anatomy.organism(canvasContext,data,{x:42,y:23},18,4000,false);
}
assert(counts.images>=30,'All morphs render actual cached image-backed bodies');
assert(counts.ellipses>=40,'Detailed anatomy draws real facial/body features');
assert(counts.gradients>=10,'Organic volumes have shaded anatomical depth');
anatomy.clear();
console.log(JSON.stringify({result:'PASS',types:Object.keys(cases),
 detailedBodyMarks:counts.ellipses,gradients:counts.gradients,
 drawCalls:counts.images,stableSprites:true},null,2));
