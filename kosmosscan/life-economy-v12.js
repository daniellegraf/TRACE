/* KOSMOSSCAN V12: geographically settled barter, physical freight and policy.
 * No external money creation and no shipment without a real agent.
 * Local production draws down real ecological resources or finite deposits.
 */
(function(root){
'use strict';
function create(random){
 const R=random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hypot=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
 let orders=[],trades=[],rules=[],nextOrder=0,nextTrade=0,nextRule=0,localTasks=0;
 let producedFood=0,producedMaterial=0,goodsMoved=0,completed=0;
 const memo=[];
 const cityOf=(w,id)=>w.cities[id-1];
 function ensure(city,w){
  if(!city.stock)city.stock={material:0,food:0};
  if(!city.economy){
   const cell=w.pos(city.x,city.y),environment=w.terrain[cell];
   city.economy={oreRemaining:8+(environment>=2?28:12)+(city.workshops||0)*2,
    reserveFood:1,reserveMaterial:1.5,ledger:0,shipped:0,received:0,
    production:0,transactions:0,harvested:0,regime:'shared',charter:0};
  }
  return city.economy;
 }
 function chronicle(step,type,description,data={}){
  memo.push({step,type,text:description,...data});
  if(memo.length>260)memo.shift();
 }
 function chooseWorker(w,city,onlyAvailable=true){
  // Bound search, but retain real agent IDs and actual spatial proximity.
  const clan=w.clans[city.clan],roster=clan?.socialRoster||[];
  let actor=null,best=Infinity;
  for(let k=0;k<40;k++){
   const a=w.agents[roster.length?roster[(R()*roster.length)|0]-1:(R()*w.agents.length)|0];
   if(!a||a.alive===false||(a.lifeKind&&a.lifeKind!=='human')||a.clan!==city.clan||a.age<10)continue;
   if(onlyAvailable&&(a.deliveryId||a.tradeJobId||a.industryJobId))continue;
   const d=hypot(a,city),score=d+R()*3;
   if(score<best){best=score;actor=a}
  }
  return actor;
 }
 function localProduction(w){
  if(!w.cities.length)return;
  // Workers produce near registered, actually finished structures.
  for(let k=0;k<Math.min(14,w.cities.length);k++){
   const city=w.cities[(k+Math.floor(w.step/11))%w.cities.length];
   if(!city)continue;
   const e=ensure(city,w),a=chooseWorker(w,city,false);
   if(!a)continue;
   if(hypot(a,city)>35)continue;
   const farms=(city.assets||[]).filter(x=>x.kind==='farm'||x.kind==='commons').length;
   const workshops=(city.assets||[]).filter(x=>x.kind==='workshop'||x.kind==='factory').length;
   if(farms>0&&R()<.52){
    const j=w.pos(city.x+(R()-.5)*5,city.y+(R()-.5)*5),available=w.nutrition[j];
    const value=Math.min(available*.38,.10+farms*.025);
    if(value>.002){
     w.nutrition[j]=Math.max(0,available-value);
     const gain=value*(1+Math.min(1.6,(a.body?.processing||0)*.32));
     city.stock.food=(city.stock.food||0)+gain;e.production+=gain;
     e.harvested+=gain;producedFood+=gain;localTasks++;
     w.industry?.wageForHarvest(a,city,gain,w);
    }
   }
   if(workshops>0&&e.oreRemaining>0&&R()<.50){
    const gain=Math.min(e.oreRemaining,.06+workshops*.028);
    e.oreRemaining-=gain;city.stock.material=(city.stock.material||0)+gain;
    e.production+=gain;producedMaterial+=gain;localTasks++;
   }
  }
 }
 function updateRules(w){
  // A governance rule becomes active only after a response to actual stock and
  // operating conditions. Rules directly constrain withdrawals or trade.
  for(const city of w.cities){
   const e=ensure(city,w),stock=city.stock;
   const needsFood=stock.food<.55,criticalMat=stock.material<.7;
   const newFoodReserve=needsFood?1.7:stock.food>5?.65:1;
   const newMaterialReserve=criticalMat?2.2:stock.material>7?1.1:1.5;
   if(Math.abs(e.reserveFood-newFoodReserve)>.45||Math.abs(e.reserveMaterial-newMaterialReserve)>.45){
    e.reserveFood=newFoodReserve;e.reserveMaterial=newMaterialReserve;
    const charter={id:++nextRule,city:city.id,created:w.step,
     type:'municipal_reserve',foodMinimum:e.reserveFood,materialMinimum:e.reserveMaterial,
     enforcer:'local inventory policy'};
    rules.push(charter);
    if(rules.length>300)rules.shift();
    chronicle(w.step,'governance','Staden '+city.name+' ändrade sin faktiska lagerreservpolicy.',
     {city:city.id,rule:charter.id});
   }
   if(!e.charter&&(city.assets||[]).some(a=>a.kind==='exchange')){
    e.charter=1;e.regime='exchange';rules.push({id:++nextRule,city:city.id,created:w.step,
     type:'exchange_charter',requireDelivery:true});
    chronicle(w.step,'institution','Marknadsstadgan i '+city.name+' reglerar leveranser och utbyte.',{city:city.id});
   }
  }
 }
 function findDemand(w,source,kind,available){
  if(available<.7)return null;
  let best=null,score=-Infinity;
  for(const dest of w.cities){
   if(dest.id===source.id)continue;
   const stock=dest.stock?.[kind]||0,dist=hypot(dest,source);
   const hunger=kind==='food'?2.8:kind==='lumber'?2.7:3.5;
   const need=Math.max(0,hunger-stock);
   if(need<=.35)continue;
   if(kind==='lumber'&&!(dest.projects||[]).some(p=>p.status==='active')&&
     !(dest.assets||[]).some(a=>a.kind==='factory'||a.kind==='workshop'))continue;
   const social=(dest.clan===source.clan?1.2:.88);
   const value=need*social/(1+dist*.035);
   if(value>score){score=value;best=dest;}
  }
  return best;
 }
 function initiate(w){
  if(orders.filter(o=>o.status==='transit').length>32)return;
  const n=Math.min(9,w.cities.length);
  for(let k=0;k<n;k++){
   const city=w.cities[(k+Math.floor(w.step/7))%w.cities.length];
   const e=ensure(city,w),kind=city.stock.food>e.reserveFood+1?'food':
    city.stock.lumber>2.1?'lumber':
    city.stock.material>e.reserveMaterial+1.6?'material':null;
   if(!kind)continue;
   const available=(city.stock[kind]||0)-(kind==='food'?e.reserveFood:kind==='lumber'?1:e.reserveMaterial);
   const dest=findDemand(w,city,kind,available);
   if(!dest)continue;
   const current=orders.some(o=>o.status==='transit'&&o.from===city.id&&o.to===dest.id&&o.kind===kind);
   if(current)continue;
   const actor=chooseWorker(w,city);
   if(!actor)continue;
   const amount=Math.min(2.4,available,Math.max(.5,3.8-(dest.stock?.[kind]||0)));
   if(amount<.65)continue;
   let transport=w.mobility?w.mobility.assign(w,city,dest,actor,amount,kind):null;
   if(!w.mobility&&w.terrain){
    // Historical standalone economy simulations do not inject the mobility
    // service; their walking deliveries must still respect the actual map.
    const width=w.W||180,height=w.H||112;
    const steps=Math.max(1,Math.ceil(Math.hypot(dest.x-city.x,dest.y-city.y)*4));
    let clear=true;
    for(let i=0;i<=steps;i++){
     const t=i/steps,x=Math.floor(city.x+(dest.x-city.x)*t),
      y=Math.floor(city.y+(dest.y-city.y)*t);
     if(x<0||y<0||x>=width||y>=height||w.terrain[x+y*width]===0){
      clear=false;break;
     }
    }
    if(clear)transport={vehicleId:null,mode:'walk',
     route:[[city.x,city.y],[dest.x,dest.y]],capacity:amount,speed:1};
   }
   if(!transport)continue; // No magic walk across a water barrier.
   city.stock[kind]-=amount; // Physical inventory now belongs to the actual carrier.
   const order={id:++nextOrder,from:city.id,to:dest.id,kind,amount,
    actor:actor.id,x:actor.x,y:actor.y,status:'transit',created:w.step,
    vehicleId:transport.vehicleId,mode:transport.mode,
    route:transport.route,waypoint:1};
   actor.tradeJobId=order.id;orders.push(order);e.shipped++; 
   if(orders.length>400)orders=orders.filter(o=>o.status==='transit')
    .concat(orders.filter(o=>o.status!=='transit').slice(-80));
  }
 }
 function agentTick(a,w){
  if(a.alive===false||!a.tradeJobId)return;
  const order=orders.find(o=>o.id===a.tradeJobId);
  if(!order||order.status!=='transit'){a.tradeJobId=null;return;}
  const dest=cityOf(w,order.to);
  if(!dest){order.status='failed';a.tradeJobId=null;return;}
  order.x=a.x;order.y=a.y;
  const route=order.route||[];
  let target=dest;
  if(route.length>1){
   let i=clamp(order.waypoint||1,1,route.length-1);
   while(i<route.length-1&&
     Math.hypot(a.x-route[i][0],a.y-route[i][1])<2.2)i++;
   order.waypoint=i;
   target={x:route[i][0],y:route[i][1]};
  }
  const delta=Math.atan2(target.y-a.y,target.x-a.x);
  const dir=Math.atan2(Math.sin(delta-a.angle),Math.cos(delta-a.angle));
  a.angle+=dir*.52;
  a.navTarget={x:target.x,y:target.y};
  a.navRoute=order.route||null;
  a.navTravelMode=order.mode==='walk'?null:order.mode;
  if(hypot(a,dest)<1.9){
   ensure(dest,w);dest.stock[order.kind]=(dest.stock[order.kind]||0)+order.amount;
   dest.economy.received++;dest.economy.transactions++;
   const source=cityOf(w,order.from);
   const se=ensure(source,w);
   const dist=hypot(source,dest);
   const price=(order.kind==='food'?1.3:order.kind==='lumber'?1.8:2.1)*(1+dist*.008)*
    (1+1/Math.max(.2,1+(dest.stock[order.kind]||0)));
   const credit=order.amount*price;
   se.ledger+=credit;dest.economy.ledger-=credit;
   order.status='delivered';order.finished=w.step;order.price=price;
   w.mobility?.finish(a,order,w,true);
   trades.push({id:++nextTrade,order:order.id,actor:a.id,from:order.from,
    to:order.to,kind:order.kind,quantity:order.amount,price,step:w.step});
   if(trades.length>300)trades.shift();
   w.life?.traded(a,trades.at(-1),w.step);
   w.civics?.traded(w,trades.at(-1),a);
   w.industry?.onTrade(trades.at(-1),w);
   completed++;goodsMoved+=order.amount;a.tradeJobId=null;
   chronicle(w.step,'market','Verklig bytesleverans: '+order.amount.toFixed(2)+' '+order.kind+
    ' från '+source.name+' till '+dest.name+'.',{from:source.id,to:dest.id,actor:a.id,trade:nextTrade});
  }
 }
 function abort(a,w){
  if(!a?.tradeJobId)return;
  const order=orders.find(o=>o.id===a.tradeJobId&&o.status==='transit');
  if(!order)return;
  order.status='lost';order.finished=w.step;
  w.mobility?.finish(a,order,w,false);
  // Cargo remains removed from source stock and is *not* fabricated at
  // destination when its real carrier dies. This is a true physical loss.
  chronicle(w.step,'cargo_loss','Transportör #'+a.id+
   ' avled; '+order.amount.toFixed(2)+' '+order.kind+' gick förlorade.',
   {actor:a.id,order:order.id,quantity:order.amount,kind:order.kind});
  a.tradeJobId=null;
 }
 function step(w){
  if(!w.cities.length)return;
  localProduction(w);
  if(w.step%9===0)updateRules(w);
  if(w.step%4===0)initiate(w);
 }
 function view(w){
  return{completed,goodsMoved:+goodsMoved.toFixed(2),producedFood:+producedFood.toFixed(2),
   producedMaterial:+producedMaterial.toFixed(2),localTasks,marketCenters:w.cities.filter(c=>c.economy?.charter).length,
   activeTrades:orders.filter(o=>o.status==='transit').length,
   carriers:orders.filter(o=>o.status==='transit').slice(-60).map(o=>({
    id:o.id,x:w.agents[o.actor-1]?.x??o.x,y:w.agents[o.actor-1]?.y??o.y,
    actor:o.actor,from:o.from,to:o.to,kind:o.kind,amount:o.amount,
    vehicleId:o.vehicleId||null,mode:o.mode||'walk'
   })),
   transactions:trades.slice(-12),rules:rules.slice(-10),
   events:memo.slice(-12)};
 }
 function snapshot(){
  return{orders,trades,rules,nextOrder,nextTrade,nextRule,localTasks,
   producedFood,producedMaterial,goodsMoved,completed,memo};
 }
 function restore(s){
  orders=s?.orders||[];trades=s?.trades||[];rules=s?.rules||[];
  nextOrder=s?.nextOrder||0;nextTrade=s?.nextTrade||0;nextRule=s?.nextRule||0;
  localTasks=s?.localTasks||0;producedFood=s?.producedFood||0;
  producedMaterial=s?.producedMaterial||0;goodsMoved=s?.goodsMoved||0;
  completed=s?.completed||0;memo.length=0;memo.push(...(s?.memo||[]));
 }
 return{step,agentTick,abort,view,snapshot,restore};
}
root.V12Economy={create};
})(typeof self!=='undefined'?self:globalThis);