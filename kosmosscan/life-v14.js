/* KOSMOSSCAN V14 · THE INDIVIDUAL LIFE ENGINE
 * Real actor-indexed life histories, kinship and experience. No invented biographies.
 * No global actor sweep on ordinary ticks: O(1) updates per actual action.
 * The observer PRNG is independent of the biological simulation PRNG.
 */
(function(root){
'use strict';
function create(seed=1){
 const K=24,REL=18,globalMax=360;
 let nextEvent=0,observer=(seed^0x6d2b79f5)|0,records=[],relationships=0,
     completedConstructions=0,completedTrades=0,recordedMigrations=0;
 const valid=n=>Number.isSafeInteger(n)&&n>0;
 function observerRandom(){let x=observer|0;x^=x<<13;x^=x>>>17;x^=x<<5;observer=x|0;return(x>>>0)/4294967296;}
 function ensure(a){
  if(!a)return null;
  if(!a.life){
   a.life={birthTick:a.birthTick??0,birthPlace:a.birthPlace??{x:a.x,y:a.y},
    originClan:a.clan,parents:(a.parents||[]).filter(valid),householdId:null,
    offspring:[],relations:[],homeCity:null,profession:'unaffiliated',
    workplace:null,career:[],tasks:{},built:0,traded:0,carried:0,
    inventions:0,migrations:0,collaborations:0,
    events:[],goal:'survive',goalReason:'Resources and inherited needs',
    lastRecordedAction:null,experience:0};
  }
  return a.life;
 }
 function record(a,kind,step,description,context={},importance=1){
  const life=ensure(a);if(!life)return null;
  const event={id:++nextEvent,actor:a.id,kind,tick:step,description,
   context,importance};
  life.events.push(event);
  if(life.events.length>K)life.events.shift();
  if(importance>=3){
   records.push(event);if(records.length>globalMax)records.shift();
  }
  return event;
 }
 function birth(a,parent,mate,step,cities){
  const p=ensure(a);p.birthTick=step;p.birthPlace={x:a.x,y:a.y};
  p.originClan=a.clan;p.parents=(a.parents||[]).filter(valid);
  const cityId=parent?.life?.homeCity||null;
  if(cityId&&cities?.[cityId-1]){
   p.homeCity=cityId;
   const residence=cities[cityId-1];residence.registeredPopulation=(residence.registeredPopulation||0)+1;
  }
  record(a,'birth',step,'Individual '+a.id+' was born in clan '+a.clan,
   {parentIds:p.parents,clan:a.clan,x:a.x,y:a.y,speciesId:a.speciesId},1);
  if(parent&&mate&&parent.id!==mate.id)relate(parent,mate,step,'co-parent');
  for(const old of [parent,mate]){
   if(!old)continue;
   const o=ensure(old);
   if(!o.offspring.includes(a.id))o.offspring.push(a.id);
   // All offspring remain available through their actual parent IDs. The
   // recent child preview stays compact even if a prolific adult has 1000s.
   if(o.offspring.length>32)o.offspring.shift();
   if(o.offspring.length<=5||o.offspring.length%12===0)
    record(old,'offspring',step,'Offspring #'+a.id+' was born',
     {childId:a.id,parentId:old.id,otherParentId:old.id===parent?.id?mate?.id||null:parent?.id||null},2);
  }
  return p;
 }
 const occupations={harvest:'collector',study:'researcher',work:'builder',
  design:'architect',explore:'explorer',teach:'teacher',debate:'organizer'};
 function work(a,action,p,city,step,world){
  const life=ensure(a);if(!life)return;
  life.tasks[action]=(life.tasks[action]||0)+1;
  life.experience+=(p?.vocation?.[action]||0)*.0004+.008;
  const intended=occupations[action]||'explorer';
  const real=p?.profession||intended;
  if(real&&life.profession!==real){
   const old=life.profession;life.profession=real;
   life.career.push({profession:real,cityId:city?.id||null,start:step});
   if(life.career.length>16)life.career.shift();
   record(a,'career',step,'Changed occupation from '+old+' to '+real,
    {from:old,to:real,cityId:city?.id||null},3);
  }
  if(city&&life.workplace!==city.id){
   const previous=life.workplace;
   if(life.homeCity&&world?.cities?.[life.homeCity-1])
    world.cities[life.homeCity-1].registeredPopulation=Math.max(0,
     (world.cities[life.homeCity-1].registeredPopulation||0)-1);
   city.registeredPopulation=(city.registeredPopulation||0)+1;
   life.workplace=city.id;life.homeCity=city.id;
   if(previous&&previous!==city.id){
    life.migrations++;
    recordedMigrations++;
    record(a,'migration',step,'Moved workplace from city '+previous+' to '+city.id,
     {from:previous,to:city.id,cityName:city.name},3);
   }else if(!previous){
    record(a,'employment',step,'Began working in '+city.name,
     {cityId:city.id,profession:life.profession},2);
   }
  }
  life.goal=p?.goal||action;
  life.goalReason=city?.projects?.some(q=>q.status==='active')&&action==='work'?
   'Active construction work requires materials and labor':
   action==='study'?'Research and accumulated learning opportunities':
   action==='harvest'?'Energy and local resource needs':
   action==='teach'?'Social learning and cooperation':
   action==='design'?'Unmet settlement construction needs':
   'Current abilities, learned habits and local conditions';
  if(life.tasks[action]===1||life.tasks[action]===25||life.tasks[action]===100)
   record(a,'skill',step,'Performed '+action+' '+life.tasks[action]+' time(s)',
    {task:action,count:life.tasks[action],cityId:city?.id||null},1);
 }
 function relate(a,b,step,type='cooperation'){
  if(!a||!b||a.id===b.id)return;
  const x=ensure(a),y=ensure(b);
  for(const [life,other] of [[x,b],[y,a]]){
   let r=life.relations.find(q=>q.id===other.id&&q.type===type);
   if(r){r.count++;r.last=step;r.strength=Math.min(1,r.strength+.03);}
   else{
    r={id:other.id,type,count:1,strength:.15,last:step};
    life.relations.push(r);
    if(life.relations.length>REL)life.relations.shift();
    record(life===x?a:b,'relation',step,'Established '+type+' with #'+other.id,
     {otherId:other.id,type},2);
    relationships++;
   }
  }
  x.collaborations++;y.collaborations++;
 }
 function built(a,city,asset,project,step,agents){
  if(!asset||!city)return;
  const participants=new Set([(a?.id||0),...(asset.workforce||[]),project?.founder||0]
    .filter(valid));
  for(const id of participants){
   const person=agents[id-1];if(!person)continue;
   const life=ensure(person);life.built++;
   record(person,'construction',step,'Completed '+asset.kind+' in '+city.name,
    {assetId:asset.id,kind:asset.kind,cityId:city.id,
     projectId:project?.id||asset.id,contributors:participants.length,
     founder:project?.founder||null},4);
  }
  completedConstructions++;
 }
 function traded(a,trade,step){
  if(!a||!trade)return;
  const life=ensure(a);life.traded++;life.carried+=trade.quantity||trade.amount||0;
  if(life.traded<=6||life.traded%8===0)
   record(a,'trade',step,'Delivered '+(trade.quantity||trade.amount||0)+' '+
    trade.kind+' from settlement '+trade.from+' to '+trade.to,
    {tradeId:trade.id,source:trade.from,destination:trade.to,
     kind:trade.kind,quantity:trade.quantity||trade.amount||0},3);
  completedTrades++;
 }
 function founded(a,city,step){
  if(!a||!city)return;
  const p=ensure(a);p.homeCity=city.id;
  record(a,'founding',step,'Founded settlement '+city.name,
   {cityId:city.id,clan:city.clan,x:city.x,y:city.y},5);
 }
 function invented(a,invention,step){
  if(!a||!invention)return;
  ensure(a).inventions++;
  record(a,'invention',step,'Developed '+invention.name,
   {inventionId:invention.id,effect:invention.effect,parents:invention.parents||[]},5);
 }
 function migrate(a,oldClan,newClan,step,cities){
  if(!a||oldClan===newClan)return;
  const life=ensure(a);life.migrations++;recordedMigrations++;
  if(life.homeCity&&cities?.[life.homeCity-1]){
   const city=cities[life.homeCity-1];
   city.registeredPopulation=Math.max(0,(city.registeredPopulation||0)-1);
  }
  life.homeCity=null;life.workplace=null;
  record(a,'migration',step,'Moved from community '+oldClan+' to '+newClan,
   {from:oldClan,to:newClan},3);
 }
 function interest(a){
  const life=ensure(a);return (life?.built||0)*3+(life?.inventions||0)*7+
   (life?.migrations||0)*2+(life?.collaborations||0)*.3+
   (life?.traded||0)*1.5+(life?.events||[]).filter(e=>e.importance>=3).length*2+
   (a.g?.bio?.mutationHistory?.length||0)*.2;
 }
 function randomLife(agents,interesting=false){
  if(!agents.length)return null;
  if(!interesting)return agents[Math.floor(observerRandom()*agents.length)];
  let winner=null,max=-Infinity;
  // Bounded reservoir-like probes. Unlike generating a "special" NPC,
  // every candidate is one of the real persistent population identities.
  for(let n=0;n<Math.min(100,agents.length);n++){
   const a=agents[Math.floor(observerRandom()*agents.length)];
   const score=interest(a)+observerRandom()*2;
   if(score>max){winner=a;max=score;}
  }
  return winner;
 }
 function inspect(a,agents,cities){
  if(!a)return null;
  const p=ensure(a);
  const family={
   parents:p.parents.filter(valid).map(id=>({id,exists:!!agents[id-1],alive:agents[id-1]?.alive!==false})),
   recentOffspring:p.offspring.filter(valid).map(id=>({id,exists:!!agents[id-1],alive:agents[id-1]?.alive!==false})),
   offspringCount:0};
  // This is the exact authoritative count; the recent offspring preview is
  // intentionally limited without losing true child-parent references.
  // O(N) only when a specific life is opened, never on routine simulation.
  for(const other of agents){
   if(other.parents?.includes(a.id))family.offspringCount++;
  }
  return{
   id:a.id,born:p.birthTick,birthPlace:p.birthPlace,
   originClan:p.originClan,community:a.clan,
   career:p.career.slice(),profession:p.profession,
   workplace:p.workplace,homeCity:p.homeCity,householdId:p.householdId||null,
   tasks:{...p.tasks},built:p.built,traded:p.traded,carried:p.carried,
   inventions:p.inventions,migrations:p.migrations,
   collaborations:p.collaborations,experience:p.experience,
   goal:p.goal,reason:p.goalReason,
   timeline:p.events.slice().reverse(),
   family,relationships:p.relations.map(r=>({...r,exists:!!agents[r.id-1]})),
   state:{alive:a.alive!==false,diedTick:a.diedTick??null,deathCause:a.deathCause??null,lifeSpan:a.lifeSpan,
    position:{x:a.x,y:a.y},energy:a.energy,age:a.age,
    fitness:a.fitness,learned:a.learning?.success||0},
   notableScore:interest(a)
  };
 }
 function snapshot(){return{version:1,nextEvent,observer,records,
  relationships,completedConstructions,completedTrades,recordedMigrations};}
 function restore(s){
  if(!s)return;
  nextEvent=s.nextEvent||0;observer=s.observer|0||observer;
  records=s.records||[];relationships=s.relationships||0;
  completedConstructions=s.completedConstructions||0;
  completedTrades=s.completedTrades||0;
  recordedMigrations=s.recordedMigrations||0;
 }
 function diagnostics(){return{events:nextEvent,relationships,completedConstructions,
  completedTrades,recordedMigrations,recent:records.slice(-12).reverse()};}
 return{ensure,record,birth,work,relate,built,traded,founded,invented,migrate,
  inspect,randomLife,snapshot,restore,diagnostics};
}
root.V14Lives={create};
})(typeof self!=='undefined'?self:globalThis);
