/* KOSMOSSCAN V15: demographic life/death and verifiable cultural remembrance.
 * Permanent IDs remain in agents[id-1], including deceased organisms.
 * A separate dense live-index schedules biology and reproduction at O(living).
 * All events are recorded against actual participants and geographic sites.
 */
(function(root){
'use strict';
function create(seed=1){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let rng=(seed^0x7f4a7c15)|0;
 let living=[],births=0,deaths=0,funerals=0,extinctions=0,records=[];
 let causes={},legacy=false,nextCeremony=0;
 function random(){
  let x=rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;
  rng=x|0;return(x>>>0)/4294967296;
 }
 function init(newSeed,options={}){
  rng=((newSeed||1)^0x7f4a7c15)|0;
  living=[];births=0;deaths=0;funerals=0;extinctions=0;
  causes={};records=[];legacy=!!options.legacy;nextCeremony=0;
 }
 function register(a,step=0){
  if(!a||a.alive===false)return;
  if(a.livingSlot!==undefined&&living[a.livingSlot]===a.id)return;
  const bio=a.g?.bio||{},functions=a.body||{};
  // Distinct heritable developmental and metabolism features predict life span.
  // This is a simplified model of life-history evolution, not a human clock.
  if(!Number.isFinite(a.lifeSpan)){
   // Generational longevity V16: long-lived adult populations coexist
   // while successive cohorts reproduce. Genes still influence lifespan.
   const baseline=clamp(2600+(bio.latency||14)*44+
     (functions.armor||0)*300+(functions.storage||0)*340+
     (functions.processing||0)*180-(functions.cost||0)*110,2400,8200);
   a.lifeSpan=Math.max(2200,Math.round(baseline*(.87+random()*.33)));
  }
  a.alive=true;a.livingSlot=living.length;living.push(a.id);
  if(a.parents?.some(Number.isInteger))births++;
 }
 function isAlive(a){return !!a&&a.alive!==false;}
 function activeIds(){return living;}
 function count(){return living.length;}
 function pick(agents,randomSource){
  if(!living.length)return null;
  const index=Math.min(living.length-1,Math.floor(
   (randomSource||random)()*living.length));
  return agents[living[index]-1]||null;
 }
 function record(event){
  records.push(event);if(records.length>180)records.shift();
 }
 function remove(a){
  const i=a.livingSlot;
  if(i===undefined||living[i]!==a.id)return;
  const last=living.pop();
  if(i<living.length){
   living[i]=last;
   // The final identity index remains stable; only live-iteration order changes.
   // Agent lookup happens in the outer world where agents[id-1] is authoritative.
   // Caller updates livingSlot via the supplied id-to-agent collection.
  }
  a.livingSlot=-1;
  return {index:i,swapped:i<living.length?last:null};
 }
 function communityCeremony(a,world,cause){
  const c=world.clans[a.clan];
  if(!c||!world.cities?.length||!(c.languageAge>=2||c.knowledge))return null;
  const kin=new Set([...(a.parents||[]),...(a.life?.offspring||[])]);
  for(const r of a.life?.relations||[])if(
   ['co-parent','neighbor-cooperation','partner','caregiver'].includes(r.type))kin.add(r.id);
  const related=[];
  for(const id of kin){
   const b=world.agents[id-1];if(isAlive(b)&&b.clan===a.clan)related.push(b);
  }
  const sites=c.cities.map(id=>world.cities[id-1]).filter(x=>x&&
   (x.assets||[]).some(z=>['commons','council','archive','dwelling'].includes(z.kind)));
  if(!sites.length)return null;
  const nearest=sites.sort((x,y)=>
   Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y))[0];
  const attending=related.filter(p=>Math.hypot(p.x-nearest.x,p.y-nearest.y)<38).slice(0,12);
  if(!attending.length)return null;
  // A memorial uses documented participants and an existing building, not
  // a prewritten religious claim or an automatic ceremony for all deaths.
  const site=(nearest.assets||[]).find(z=>['commons','council','archive','dwelling'].includes(z.kind));
  const ceremony={id:++nextCeremony,deceased:a.id,step:world.step,
   cityId:nearest.id,siteId:site.id,participants:attending.map(p=>p.id),
   cause,kind:'community-remembrance',clan:a.clan};
  if((nearest.stock?.food||0)>.05){
   nearest.stock.food-=.05;ceremony.offering={kind:'food',quantity:.05};
  }
  funerals++;
  world.culture?.memorial(a,ceremony);
  world.life?.record(a,'memorial',world.step,
   'Living relatives gathered at built site #'+site.id+' to remember individual #'+a.id,
   {ceremonyId:ceremony.id,participants:ceremony.participants,cityId:nearest.id},4);
  for(const p of attending.slice(0,6)){
   world.life?.record(p,'memorial_attendance',world.step,
    'Attended memorial for relative #'+a.id,
    {ceremonyId:ceremony.id,deceased:a.id,cityId:nearest.id},2);
  }
  record({step:world.step,type:'memorial',actor:a.id,city:nearest.id,
   text:'Samhället '+nearest.name+' samlades till minnesstund för #'+a.id+'.',
   ceremony});
  return ceremony;
 }
 function die(a,cause,world){
  if(!isAlive(a)||legacy)return false;
  const removal=remove(a);
  if(removal?.swapped)world.agents[removal.swapped-1].livingSlot=removal.index;
  world.trade?.abort(a,world);
  world.emergence?.abort(a,world);
  world.industry?.abort(a,world);
  a.alive=false;a.diedTick=world.step;a.deathCause=cause;
  a.tradeJobId=null;a.deliveryId=null;a.industryJobId=null;
  deaths++;causes[cause]=(causes[cause]||0)+1;
  const clan=world.clans[a.clan];
  if(clan)clan.members=Math.max(0,(clan.members||0)-1);
  if(a.life?.homeCity){
   const city=world.cities[a.life.homeCity-1];
   if(city)city.registeredPopulation=Math.max(0,(city.registeredPopulation||0)-1);
  }
  if(world.emergence?.death(a,world.step))extinctions++;
  world.households?.death(a,world);
  world.life?.record(a,'death',world.step,
   'Individual #'+a.id+' died; recorded cause: '+cause,
   {cause,x:a.x,y:a.y,age:a.age,speciesId:a.speciesId},5);
  record({step:world.step,type:'death',actor:a.id,city:a.life?.homeCity||null,
   text:'Individ #'+a.id+' dog av '+cause+' vid biologisk ålder '+a.age+'.'});
  communityCeremony(a,world,cause);
  return true;
 }
 function tick(a,world){
  if(!isAlive(a)||legacy)return false;
  // Aging follows actual simulated biological ticks; a death does NOT occur
  // merely because the renderer, clock display, or tab becomes active.
  if(a.age>=a.lifeSpan)return die(a,'åldersrelaterad funktionssvikt',world);
  // Extreme scarcity/injury can still be lethal, but ordinary low-energy
  // fluctuations no longer exterminate whole growing generations.
  if(a.age>600&&a.age%128===0){
   const scarcity=clamp((.055-a.energy)*.48,0,.025);
   const injury=clamp((a.recentPredation||0)*.018,0,.014);
   const health=clamp(1-(a.body?.armor||0)*.12,.65,1);
   if(random()<(scarcity+injury)*health)
    return die(a,scarcity>=injury?
      'långvarig energibrist':'predationsskada',world);
  }
  return false;
 }
 function snapshot(){return{version:2,rng,living:living.slice(),births,deaths,
  funerals,extinctions,records:records.slice(),causes:{...causes},legacy,nextCeremony};}
 function restore(data,world,options={}){
  if(!data){
   init(world.seed,options);
   for(const a of world.agents){a.livingSlot=undefined;register(a,world.step);}
   births=world.agents.filter(a=>!!a.parents?.some(Number.isInteger)).length;
   return;
  }
  rng=data.rng|0;living=(data.living||[]).slice();
  // Existing V15 worlds must receive the new lifespan too. Persist V16
  // version 2 so reloading the same world does not multiply ages again.
  if((data.version||1)<2){
   for(const a of world.agents){
    if(a.alive===false)continue;
    a.lifeSpan=Math.max(a.age+2200,Math.round((a.lifeSpan||1000)*3.8));
   }
  }
  births=data.births||0;deaths=data.deaths||0;funerals=data.funerals||0;
  extinctions=data.extinctions||0;records=(data.records||[]).slice(-180);
  causes={...(data.causes||{})};legacy=!!data.legacy;nextCeremony=data.nextCeremony||0;
  for(const a of world.agents){a.livingSlot=-1;if(a.alive===undefined)a.alive=true;}
  living=living.filter(id=>world.agents[id-1]?.alive!==false);
  for(let i=0;i<living.length;i++)world.agents[living[i]-1].livingSlot=i;
 }
 function view(){return{living:living.length,births,deaths,funerals,extinctions,
  recordedDead:deaths,legacyImmortality:legacy,causes:{...causes},
  recent:records.slice(-12).reverse()};}
 return{init,register,isAlive,activeIds,count,pick,tick,die,snapshot,restore,view};
}
root.V15Demography={create};
})(typeof self!=='undefined'?self:globalThis);
