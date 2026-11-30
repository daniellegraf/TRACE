#!/usr/bin/env node
'use strict';
/* KOSMOSSCAN / V14.3 TIME-WARP regression
 * Runs the real worker and all actual biology, trade, civics & genetics.
 * Target ×1000 is a scheduler request, not a fabricated performance claim.
 * node kosmosscan/tests/v15-time-warp.cjs
 */
const fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function engine(seed){
 let now=0,cpuSamples=0,frames=[],errors=[],messages=[],timerDelay=[];
 const scope=vm.createContext({
  console,performance:{now:()=>now+cpuSamples++*.05},
  setTimeout:(fn,delay)=>{timerDelay.push(delay);return 1},
  clearTimeout:()=>{},
  postMessage:m=>{
   messages.push(m);
   if(m.type==='error')errors.push(m.message);
   if(m.type==='frame')frames.push(m);
  },
  onmessage:null
 });
 scope.self=scope;
 scope.importScripts=(...names)=>{
  for(const name of names)
   vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
 };
 vm.runInContext(fs.readFileSync(path.join(root,'life-worker-v9.js'),'utf8'),
  scope,{filename:'life-worker-v9.js'});
 const send=m=>scope.onmessage({data:m});
 send({type:'start',seed});
 return{
  send,errors,frames,messages,timerDelay,
  advance(n,interval=28){
   for(let i=0;i<n&&!errors.length;i++){
    now+=interval;vm.runInContext('heartbeat()',scope);
   }
  },
  save:()=>vm.runInContext('saveSnapshot()',scope)
 };
}
const normal=engine(241192),turbo=engine(241192);
normal.advance(5);
turbo.send({type:'setTimeScale',value:1000});
assert(turbo.messages.some(m=>m.type==='timeScale'&&m.value===1000),
 'Time control must acknowledge a real ×1000 target');
turbo.advance(5);
const a=normal.save(),b=turbo.save();
assert.deepEqual(normal.errors,[]);
assert.deepEqual(turbo.errors,[]);
assert.equal(a.timeScale,1);
assert.equal(b.timeScale,1000);
assert(b.step>a.step*8,
 'Turbo must perform substantially more genuine completed biology cycles');
assert(b.agents.length>a.agents.length,
 'Real reproduction and DNA histories advance, not just a clock label');
assert(b.lifeState.nextEvent>a.lifeState.nextEvent,
 'Real individual life histories advance faster too');
assert(b.agents.every((p,i)=>p.id===i+1),'No organisms deleted or duplicated');
assert(turbo.timerDelay.some(x=>x===0),
 'Turbo yields to pause/camera messages at zero-delay scheduled slices');
assert(turbo.frames.length<20,
 'Even accelerated biology must never flood the UI with render frames');
assert(b.virtualDebt>=0&&b.virtualDebt<=60000,
 'Unfinished simulations remain honestly bounded');
turbo.send({type:'pause'});
const frozen=turbo.save();
turbo.advance(10);
const afterPause=turbo.save();
assert.equal(frozen.step,afterPause.step,'Pause halts true accelerated work');
assert.equal(frozen.agents.length,afterPause.agents.length,'Pause halts births');
turbo.send({type:'resume'});
turbo.advance(1);
assert(turbo.save().step>afterPause.step,'Resume genuinely restarts turbo work');
turbo.send({type:'setTimeScale',value:1});
assert.equal(turbo.save().timeScale,1,'Can return to ×1 on demand');
turbo.send({type:'setTimeScale',value:999999});
assert.equal(turbo.save().timeScale,1,'Unsupported speed never triggers unbounded loops');
const save=engine(346573);
save.send({type:'setTimeScale',value:1000});
save.advance(2);
const snapshot=save.save();
const restored=engine(8675309);
restored.send({type:'restore',data:snapshot});
assert.deepEqual(restored.errors,[],'V14.3 world restores at ×1000');
assert.equal(restored.save().timeScale,1000,'Speed target survives save and restore');
assert(restored.messages.some(m=>m.type==='ready'&&m.restored&&m.timeScale===1000),
 'UI receives the saved speed on restore');
const old=engine(198712);
old.send({type:'restore',data:{
 ...snapshot,version:'14.0.0',timeScale:undefined,virtualDebt:undefined
}});
assert.deepEqual(old.errors,[],'Old save version without speed loads safely');
assert.equal(old.save().timeScale,1,'Old save starts in standard time mode');
console.log(JSON.stringify({result:'PASS',normalCycles:a.step,turboCycles:b.step,
 actualExtraBirths:b.agents.length-a.agents.length,
 actualExtraLifeEvents:b.lifeState.nextEvent-a.lifeState.nextEvent,
 targetFactor:1000,maxQueuedVirtualMs:b.virtualDebt,
 pauseResume:true,saveRestore:true,oldSave:true,noFakedFrames:true},null,2));
