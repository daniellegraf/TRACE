#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),
 vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),scope={self:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'life-culture-v15.js'),'utf8'),scope);
const culture=scope.self.V15Culture.create(()=>0);
const agents=Array.from({length:3},(_,i)=>({id:i+1,clan:0,
 x:24+i,y:30,energy:.5,alive:true,g:{speech:1}}));
const clans=[{id:0,name:'Toshin',knowledge:11,languageAge:16,
 language:['ta','li','sen'],social:.55,research:.35}];
const city={id:1,name:'Toshin-en',clan:0,x:24,y:30,
 assets:[{id:41,kind:'commons'}],stock:{food:1,material:2}};
const records=[],w={step:0,clans,cities:[city],agents,
 life:{record:(a,k,step,text,info)=>records.push({id:a.id,kind:k,step,info})}};
for(let step=1;step<=24;step++){
 w.step=step;const a=agents[step%2];
 culture.recordAction(a,'teach',city,w);
}
const v=culture.view();
assert.equal(v.groups,1,'Real co-located individuals founded a cultural practice');
assert(v.cultures[0].founders.length>=2,'Founders are actual distinct organisms');
assert.equal(v.cultures[0].siteId,41,'Tradition is anchored to a constructed commons');
assert(agents[0].culturalAffiliations.includes(v.cultures[0].id));
const outsider=agents[2];w.step++;
culture.contact(agents[0],outsider,w);
assert(outsider.culturalAffiliations.includes(v.cultures[0].id),
 'Culture is learned only through actual member-to-individual contact');
assert(records.some(e=>e.kind==='cultural_learning'&&e.id===outsider.id),
 'Real recipient has a historical learning event');
const child={id:4,clan:0};
culture.birth(child,outsider);
assert(child.culturalExposure.includes(v.cultures[0].id));
assert(!child.culturalAffiliations,'Birth cannot automatically fabricate formal membership');
const departed=agents[0];
for(let i=0;i<4;i++){
 culture.memorial(departed,{cityId:city.id,step:100+i,
  deceased:departed.id,participants:[agents[1].id],siteId:41});
}
assert.equal(culture.view().cultures[0].memorials,4,
 'Religious/ceremonial development is caused by documented memorials');
assert.equal(culture.view().cultures[0].category,'ritual-belief',
 'Repeated real events transform an older shared-memory tradition');
const s=culture.snapshot(),restored=scope.self.V15Culture.create(()=>.5);
restored.restore(s);
assert.equal(restored.view().groups,1);
assert.equal(restored.view().cultures[0].memorials,4);
const empty=scope.self.V15Culture.create(()=>0);
const groundless={...city,assets:[]};
for(let i=0;i<200;i++)empty.recordAction(agents[i%2],'teach',groundless,{...w,step:i});
assert.equal(empty.view().groups,0,'No decorative religion without completed physical venue');
console.log(JSON.stringify({result:'PASS',cultures:v.groups,
 realMembers:v.cultures[0].memberCount,
 culturalContact:true,relationalExposure:true,causalMemorials:4,
 historicalRecords:records.length,persistence:true},null,2));
