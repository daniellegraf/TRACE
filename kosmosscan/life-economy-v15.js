/* KOSMOSSCAN V15 — resource-backed industry and company ledger.
 * Unlike a decorative firm counter, every company is anchored to a built,
 * persistent asset and all physical output comes from finite ecological
 * biomass via identified working organisms.
 *
 * Path: forest biomass -> harvested wood -> sawmill lumber ->
 *       construction material, or freight of lumber to another settlement.
 * Virtual invoices are NOT treated as additional physical stock.
 */
(function(root){
'use strict';
function create(random){
 const R=random||Math.random,W=180,H=112,SIZE=W*H;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const mod=(v,n)=>(v%n+n)%n;
 const pos=(x,y)=>(mod(Math.floor(y),H)*W+mod(Math.floor(x),W));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const companies=[],jobs=[],events=[];
 let nextCompany=0,nextJob=0,rawHarvested=0,lumberProduced=0,
     fabricated=0,harvestJobsCompleted=0,workTasks=0,woodLost=0,energyProduced=0;
 let forest=null,forestBaseline=0,stepLast=-1;
 const companyByKey=new Map(),assetsScanned=new Map();
 const boundedEvent=(event)=>{
  events.push(event);if(events.length>160)events.shift();
 };
 function setup(world){
  forest=new Float32Array(SIZE);forestBaseline=0;
  for(let i=0;i<SIZE;i++){
   // Forest classification is an actual environment cell (type 1).
   // Biomass is an independent, finite raw material—not food nor art.
   if(world.terrain[i]!==1)continue;
   const climate=clamp((world.water?.[i]??.5)*.8+
     (world.temperature?.[i]??.5)*.2,.15,1);
   forest[i]=1.5+climate*1.5;forestBaseline+=forest[i];
  }
  companies.length=0;jobs.length=0;events.length=0;
  companyByKey.clear();assetsScanned.clear();nextCompany=nextJob=0;
  rawHarvested=lumberProduced=fabricated=harvestJobsCompleted=workTasks=woodLost=energyProduced=0;
  stepLast=-1;
 }
 const companyKind=kind=>kind==='farm'?'agriculture':
  kind==='workshop'?'sawmill':
  kind==='factory'?'fabrication':
  kind==='exchange'?'market':kind==='shop'?'retail':
  kind==='mall'?'retail-center':null;
 function register(world){
  for(const city of world.cities){
   if(!city.stock)city.stock={food:0,material:0};
   const assets=city.assets||[];
   const last=assetsScanned.get(city.id)||0;
   // Existing city assets are immutable and append-only. Check only newly
   // built facilities instead of rescanning every structure every tick.
   for(let i=last;i<assets.length;i++){
    const asset=assets[i];
    const kind=companyKind(asset.kind);
    if(!kind)continue;
    const key=city.id+':'+asset.id;
    if(companyByKey.has(key))continue;
    // Assets originate from completed construction projects. No firm is
    // created without an actual constructed production/market location.
    const founder=(Number.isSafeInteger(asset.author)&&
      world.agents[asset.author-1])?asset.author:null;
    const company={
     id:++nextCompany,assetId:asset.id,cityId:city.id,kind,
     founder,created:world.step,employees:[],harvested:0,manufactured:0,
     sold:0,paid:0,transactions:0,productionCost:0,lastProductionMilestone:0,
     inventory:{food:0},cash:0,active:true
    };
    companies.push(company);companyByKey.set(key,company.id);
    boundedEvent({step:world.step,type:'company',company:company.id,
     city:city.id,actor:founder,text:'Verksamhet #'+company.id+
      ' startade vid färdig '+asset.kind+' i '+city.name+'.'});
   }
   assetsScanned.set(city.id,assets.length);
  }
 }
 function lookup(cityId,kind){
  return companies.find(c=>c.cityId===cityId&&c.kind===kind&&c.active);
 }
 function chooseActor(world,city){
  const n=world.agents.length;
  for(let i=0;i<45;i++){
   const a=world.agents[(R()*n)|0];
   if(!a||a.alive===false||(a.lifeKind&&a.lifeKind!=='human')||
     a.clan!==city.clan||a.age<14||
     a.deliveryId||a.tradeJobId||a.industryJobId)continue;
   if(distance(a,city)>35)continue;
   return a;
  }
  return null;
 }
 function woodland(world,city){
  let cell=-1,quality=-Infinity;
  // Search a bounded physical area; no magic global timber inventory.
  for(let k=0;k<110;k++){
   const dx=((k*19)%23)-11,dy=((k*13)%21)-10;
   const x=mod(city.x+dx,W),y=mod(city.y+dy,H);
   const p=pos(x,y),amount=forest[p]||0;
   if(amount<.18||world.terrain[p]!==1)continue;
   const score=amount-distance({x,y},city)*.045;
   if(score>quality){quality=score;cell=p;}
  }
  return cell;
 }
 function assign(world,city,company){
  if(jobs.filter(j=>j.status!=='complete'&&j.status!=='cancelled').length>70)return;
  const stock=city.stock||{};
  if((stock.wood||0)>5.5)return;
  if(jobs.some(j=>j.status!=='complete'&&j.status!=='cancelled'&&j.cityId===city.id))return;
  const cell=woodland(world,city),actor=cell>=0?chooseActor(world,city):null;
  if(!actor)return;
  const job={id:++nextJob,companyId:company.id,cityId:city.id,
   actor:actor.id,forestCell:cell,wood:0,created:world.step,
   x:cell%W+.5,y:Math.floor(cell/W)+.5,status:'toForest'};
  jobs.push(job);actor.industryJobId=job.id;
  company.employees.push(actor.id);
  if(company.employees.length>12)company.employees.shift();
  if(jobs.length>250){
   const active=jobs.filter(j=>j.status!=='complete'&&j.status!=='cancelled');
   jobs.splice(0,jobs.length,...active,...jobs.filter(j=>j.status==='complete').slice(-80));
  }
 }
 function walkToward(a,x,y,world){
  // In the actual universe movement is owned by V16 terrain navigation.
  // This module must only issue an intention, never independently move x/y.
  if(world?.navigation){
   const dist=Math.hypot(x-a.x,y-a.y);
   if(dist<1.6)return true;
   a.navTarget={x,y};
   return false;
  }
  let dx=x-a.x,dy=y-a.y;
  // Periodic world coordinates remain valid for individual navigation.
  if(dx>W/2)dx-=W;
  if(dx<-W/2)dx+=W;
  if(dy>H/2)dy-=H;
  if(dy<-H/2)dy+=H;
  const d=Math.hypot(dx,dy);
  if(d<1.6)return true;
  const target=Math.atan2(dy,dx);
  const turn=Math.atan2(Math.sin(target-a.angle),Math.cos(target-a.angle));
  a.angle+=turn*.72;
  const speed=clamp((a.body?.motor||.45)*.38,.14,.8);
  const nx=mod(a.x+Math.cos(a.angle)*speed,W);
  const ny=mod(a.y+Math.sin(a.angle)*speed,H);
  if(!world?.terrain||world.terrain[pos(nx,ny)]!==0){a.x=nx;a.y=ny;}
  return false;
 }
 function agentTick(a,world){
  if(!a?.industryJobId||a.alive===false)return;
  const job=jobs.find(j=>j.id===a.industryJobId);
  if(!job||job.status==='complete'||job.status==='cancelled'){
   a.industryJobId=null;return;
  }
  const city=world.cities[job.cityId-1];
  if(!city){job.status='cancelled';a.industryJobId=null;return;}
  if(job.status==='toForest'&&walkToward(a,job.x,job.y,world)){
   const current=forest[job.forestCell]||0;
   const taken=Math.min(current,.20+(a.body?.processing||0)*.06);
   if(taken<=.005){job.status='cancelled';a.industryJobId=null;return;}
   forest[job.forestCell]-=taken;job.wood=taken;
   rawHarvested+=taken;job.status='toMill';workTasks++;
   world.life?.record(a,'forestry',world.step,
    'Harvested '+taken.toFixed(2)+' wood from forest cell '+job.forestCell,
    {companyId:job.companyId,forestCell:job.forestCell,quantity:taken},2);
  }else if(job.status==='toMill'&&walkToward(a,city.x,city.y,world)){
   city.stock.wood=(city.stock.wood||0)+job.wood;
   job.delivered=job.wood;job.wood=0;job.finished=world.step;
   job.status='complete';a.industryJobId=null;harvestJobsCompleted++;
   const firm=companies.find(c=>c.id===job.companyId);
   if(firm){firm.harvested+=job.delivered;firm.paid+=job.delivered*.18;}
   world.life?.record(a,'forestry_delivery',world.step,
    'Delivered '+job.delivered.toFixed(2)+' wood to '+city.name,
    {companyId:job.companyId,cityId:city.id,quantity:job.delivered},2);
   if(harvestJobsCompleted<12||harvestJobsCompleted%30===0)
    boundedEvent({step:world.step,type:'forestry',actor:a.id,city:city.id,
     company:job.companyId,text:'Arbetare #'+a.id+' levererade '+
     job.delivered.toFixed(2)+' skogsråvara till '+city.name+'.'});
  }
 }
 function manufacture(world,city){
  const woodshop=lookup(city.id,'sawmill');
  const fabricator=lookup(city.id,'fabrication');
  const active=(city.projects||[]).filter(p=>p.status==='active');
  if(woodshop&&(city.stock.wood||0)>.08){
   // Named sawmill processes actual harvested logs. Input shrinks.
   const input=Math.min(city.stock.wood,.24);
   const output=input*.79;
   city.stock.wood-=input;city.stock.lumber=(city.stock.lumber||0)+output;
   woodshop.manufactured+=output;woodshop.productionCost+=input*.04;
   lumberProduced+=output;workTasks++;
   const milestone=Math.floor(woodshop.manufactured/7);
   if(milestone>woodshop.lastProductionMilestone){
    woodshop.lastProductionMilestone=milestone;
    boundedEvent({step:world.step,type:'production',company:woodshop.id,city:city.id,
     text:'Sågverk #'+woodshop.id+' har producerat '+
     woodshop.manufactured.toFixed(2)+' enheter träprodukter.'});
   }
  }
  // Existing construction work still consumes material through V9Society.
  // A real workshop/factory or an active worksite can prepare delivered
  // lumber into construction-ready material at a documented 0.82 yield.
  const siteWorkforce=active.some(p=>p.workers?.length||p.contributions?.length);
  if((fabricator||siteWorkforce)&&(city.stock.lumber||0)>.08){
   const input=Math.min(city.stock.lumber,
    active.length?.26:.12);
   city.stock.lumber-=input;
   const output=input*.82;
   city.stock.material=(city.stock.material||0)+output;
   fabricated+=output;workTasks++;
   const firm=fabricator||woodshop;
   if(firm)firm.manufactured+=output;
  }
 }
 function restockShop(world,city,company){
  // The actual finished retail business buys physically present farm output.
  // Debts and credits are recorded with opposing signs; food cannot be cloned.
  if(!['retail','retail-center'].includes(company.kind))return;
  const capacity=company.kind==='retail-center'?12:4;
  if(!company.inventory)company.inventory={food:0};
  const available=Math.max(0,(city.stock?.food||0)-.7);
  const purchased=Math.min(.35,available,capacity-(company.inventory.food||0));
  if(purchased<.015)return;
  city.stock.food-=purchased;
  company.inventory.food+=purchased;
  const cost=purchased*.58;
  city.economy??={ledger:0};
  city.economy.ledger=(city.economy.ledger||0)+cost;
  company.cash=(company.cash||0)-cost;
  company.productionCost+=cost;
 }
 function purchaseFood(group,city,buyer,recipient,quantity,w){
  if(!group||!buyer||buyer.alive===false||!recipient||recipient.alive===false||
    !Number.isFinite(quantity)||quantity<=0)return null;
  const firm=companies.find(c=>c.cityId===city.id&&
   ['retail','retail-center'].includes(c.kind)&&
   (c.inventory?.food||0)>=quantity);
  if(!firm)return null;
  // A buyer must have credits earned from a real material/food service.
  // An unfunded household retains the older physical communal food option.
  const supply=Math.max(.1,(city.stock?.food||0)+(firm.inventory?.food||0));
  const price=1.05+Math.max(0,2.4-supply)*.24;
  const due=quantity*price;
  if((buyer.wallet||0)+1e-8<due)return null;
  buyer.wallet-=due;firm.cash=(firm.cash||0)+due;
  firm.inventory.food-=quantity;firm.sold+=quantity;firm.transactions++;
  const event={step:w.step,type:'retail-purchase',company:firm.id,
   buyer:buyer.id,recipient:recipient.id,household:group.id,
   city:city.id,quantity,price:due};
  if(firm.transactions<4||firm.transactions%18===0){
   boundedEvent({...event,text:'Hushåll #'+group.id+' köpte '+
    quantity.toFixed(2)+' verkliga matvaror från butik #'+firm.id+
    ' för '+due.toFixed(2)+' arbetskrediter.'});
   w.life?.record(buyer,'retail_purchase',w.step,
    'Purchased '+quantity.toFixed(2)+' food from business #'+firm.id,
    {firmId:firm.id,householdId:group.id,recipientId:recipient.id,
     quantity,paid:due},2);
  }
  return event;
 }
 function wageForHarvest(a,city,quantity,w){
  // Only actual named farmworkers producing non-negative net food earn
  // a claim. Debiting the municipality prevents money creation by UI timers.
  if(!a||a.alive===false||quantity<=0||!city)return;
  const wage=Math.min(1,quantity*.68);
  a.wallet=(a.wallet||0)+wage;
  city.economy??={ledger:0};
  city.economy.ledger=(city.economy.ledger||0)-wage;
  a.totalWages=(a.totalWages||0)+wage;
  a.wageTasks=(a.wageTasks||0)+1;
  if(a.wageTasks===1||a.wageTasks%30===0)
   w.life?.record(a,'paid_farm_work',w.step,
    'Farm labor produced '+quantity.toFixed(2)+
    ' food and earned '+wage.toFixed(2)+' balanced credits.',
    {cityId:city.id,production:quantity,credits:wage},2);
 }
 function regenerate(world){
  // The forest is not an unlimited dispenser. Growth is local and slow.
  const start=(world.step*97)%SIZE;
  for(let n=0;n<128;n++){
   const i=(start+n*131)%SIZE;
   if(world.terrain[i]!==1)continue;
   const max=1.5+clamp((world.water?.[i]??.5)*.8+
    (world.temperature?.[i]??.5)*.2,.15,1)*1.5;
   forest[i]=Math.min(max,forest[i]+.0012);
  }
 }
 function step(world){
  if(!forest||world.step===stepLast)return;
  stepLast=world.step;
  register(world);
  if(world.step%12===0)regenerate(world);
  if(world.step%5===0&&world.cities.length){
   // A constructed power facility, actual operator and solar resource are
   // required: motor vehicles cannot burn a made-up energy counter.
   const cursor=Math.floor(world.step/5)%world.cities.length;
   for(let i=0;i<Math.min(14,world.cities.length);i++){
    const city=world.cities[(cursor+i)%world.cities.length];
    const power=(city.assets||[]).filter(a=>a.kind==='power').length;
    if(!power)continue;
    const operator=chooseActor(world,city);if(!operator)continue;
    const cell=world.pos?.(city.x,city.y)??pos(city.x,city.y);
    const sunlight=clamp(world.sunlight?.[cell]??.5,0,1);
    const generated=Math.min(5,power)*sunlight*.18;
    city.stock.energy=Math.min(35,(city.stock.energy||0)+generated);
    energyProduced+=generated;workTasks++;
   }
  }
  // Bounded partial-city rotation, proportional to the number of registered
  // operating sites instead of iterating all cities on every social pulse.
  const start=companies.length?world.step%companies.length:0;
  const processed=new Set();
  for(let i=0;i<Math.min(16,companies.length);i++){
   const company=companies[(start+i)%companies.length];
   if(!company||!company.active)continue;
   const city=world.cities[company.cityId-1];
   if(!city)continue;
   if(company.kind==='sawmill'&&world.step%4===0)assign(world,city,company);
   if(['retail','retail-center'].includes(company.kind)&&world.step%3===0)
    restockShop(world,city,company);
   if((company.kind==='sawmill'||company.kind==='fabrication')&&world.step%3===0&&
     !processed.has(city.id)){
    manufacture(world,city);processed.add(city.id);
   }
  }
  // An actual construction crew can prepare purchased lumber without
  // also needing a decorative "factory" building. Distribute this work
  // among geographically distinct projects, with no free materials.
  if(world.step%3===0&&world.cities.length){
   const cursor=world.step%world.cities.length;
   for(let i=0;i<Math.min(12,world.cities.length);i++){
    const city=world.cities[(cursor+i)%world.cities.length];
    if(processed.has(city.id)||(city.stock?.lumber||0)<=.08)continue;
    if(!(city.projects||[]).some(p=>p.status==='active'&&
      (p.workers?.length||p.contributions?.length)))continue;
    manufacture(world,city);processed.add(city.id);
   }
  }
 }
 function abort(a,world){
  if(!a?.industryJobId)return;
  const job=jobs.find(j=>j.id===a.industryJobId&&j.status!=='complete'&&j.status!=='cancelled');
  if(!job)return;
  if(job.wood>0)woodLost+=job.wood;
  job.status='cancelled';job.finished=world.step;
  boundedEvent({step:world.step,type:'forestry-loss',actor:a.id,city:job.cityId,
   text:'Skogsarbetare #'+a.id+' avled; '+job.wood.toFixed(2)+
    ' träenheter förlorades i terrängen.'});
  a.industryJobId=null;
 }
 function onTrade(trade,world){
  if(!trade||trade.kind!=='lumber')return;
  const firm=lookup(trade.from,'sawmill');
  if(!firm)return;
  // This invoice is linked to a completed, identified transporter delivery.
  firm.sold+=trade.quantity||0;firm.transactions++;
  firm.paid+=(trade.price||0)*(trade.quantity||0);
  boundedEvent({step:world.step,type:'sale',company:firm.id,
   city:trade.from,actor:trade.actor,tradeId:trade.id,
   text:'Sågverk #'+firm.id+' sålde '+Number(trade.quantity||0).toFixed(2)+
    ' träprodukter via verifierad leverans #'+trade.id+'.'});
 }
 function forCity(cityId){return companies.filter(c=>c.cityId===cityId&&c.active);}
 function view(world){
  let inTransit=0,woodHeld=0,forestRemaining=0;
  for(const j of jobs)if(j.status==='toForest'||j.status==='toMill'){
   inTransit++;woodHeld+=j.wood;
  }
  for(const v of forest||[])forestRemaining+=v;
  return{companies:companies.length,activeJobs:inTransit,
   harvested:+rawHarvested.toFixed(3),
   lumberProduced:+lumberProduced.toFixed(3),
   fabricated:+fabricated.toFixed(3),
   energyProduced:+energyProduced.toFixed(3),
   forestRemaining:+forestRemaining.toFixed(2),
   initialForest:+forestBaseline.toFixed(2),
   transportedWood:+(rawHarvested-woodHeld-woodLost).toFixed(3),
   woodLost:+woodLost.toFixed(3),
   companyOverview:companies.slice(-20).map(c=>({...c,employees:c.employees.slice(-8)})),
   jobs:jobs.filter(j=>j.status!=='complete'&&j.status!=='cancelled').slice(-30)
    .map(j=>({id:j.id,company:j.companyId,city:j.cityId,actor:j.actor,
     x:world.agents[j.actor-1]?.x??j.x,y:world.agents[j.actor-1]?.y??j.y,
     quantity:j.wood,status:j.status})),
   events:events.slice(-12)};
 }
 function snapshot(){
  return{version:1,forest,forestBaseline,companies,jobs,events,
   nextCompany,nextJob,rawHarvested,lumberProduced,fabricated,
   harvestJobsCompleted,workTasks,woodLost,energyProduced,stepLast};
 }
 function restore(s,world){
  if(!s){setup(world);return;}
  forest=s.forest instanceof Float32Array?s.forest:new Float32Array(s.forest||SIZE);
  forestBaseline=s.forestBaseline||0;
  companies.splice(0,companies.length,...(s.companies||[]));
  jobs.splice(0,jobs.length,...(s.jobs||[]));
  events.splice(0,events.length,...(s.events||[]));
  nextCompany=s.nextCompany||0;nextJob=s.nextJob||0;
  rawHarvested=s.rawHarvested||0;lumberProduced=s.lumberProduced||0;
  fabricated=s.fabricated||0;harvestJobsCompleted=s.harvestJobsCompleted||0;
  workTasks=s.workTasks||0;woodLost=s.woodLost||0;
  energyProduced=s.energyProduced||0;stepLast=-1;
  companyByKey.clear();assetsScanned.clear();
  for(const c of companies)companyByKey.set(c.cityId+':'+c.assetId,c.id);
  // Rechecking existing assets once after a restore detects gaps in older
  // snapshots without generating duplicate enterprises.
  for(const city of world?.cities||[])assetsScanned.set(city.id,0);
 }
 return{setup,step,agentTick,abort,onTrade,forCity,purchaseFood,wageForHarvest,view,snapshot,restore};
}
root.V15Economy={create};
})(typeof self!=='undefined'?self:globalThis);
