/* KOSMOSSCAN V15: persistent manufactured multimodal freight.
 * Every mode has an owner, real builder, paid material cost, capacity,
 * actual driver and geographical infrastructure prerequisites.
 * Incomplete rail/air projects cannot carry cargo. Air/water movement
 * is conditional on actual built terminals and feasible mapped routes.
 */
(function(root){
'use strict';
function create(random){
 const R=random||Math.random,W=180,H=112,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const mod=(a,b)=>(a%b+b)%b,point=(x,y)=>(Math.floor(y)*W+Math.floor(x));
 let fleet=[],links=[],events=[],nextVehicle=0,nextLink=0,produced=0,delivered=0,energyConsumed=0;
 let lastStep=-1;
 const vehicleKinds={
  bicycle:{cost:.20,capacity:.8,speed:1.55,wear:.002},
  cart:{cost:.40,capacity:1.6,speed:1.35,wear:.002},
  truck:{cost:1.8,capacity:5.2,speed:2.4,wear:.006},
  train:{cost:4.7,capacity:12,speed:3.2,wear:.008},
  boat:{cost:1.7,capacity:4,speed:1.8,wear:.004},
  aircraft:{cost:7,capacity:7,speed:4.3,wear:.012}
 };
 function note(step,type,text,data={}){
  events.push({step,type,text,...data});
  if(events.length>150)events.shift();
 }
 const has=(city,kind)=>(city?.assets||[]).some(a=>a.kind===kind);
 const nearSea=(city,w)=>{
  if(!city)return null;
  let best=null,dist=100;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
   const x=Math.floor(city.x)+dx,y=Math.floor(city.y)+dy;
   if(x<0||y<0||x>=W||y>=H||w.terrain[x+y*W]!==0)continue;
   const d=Math.hypot(dx,dy);if(d<dist){best=[x,y];dist=d}
  }
  return best;
 };
 function waterRoute(a,b,w){
  if(!has(a,'shipyard')||!has(b,'shipyard'))return null;
  const src=nearSea(a,w),dst=nearSea(b,w);
  if(!src||!dst)return null;
  const queue=new Int32Array(W*H),parent=new Int32Array(W*H).fill(-1);
  let head=0,tail=0;
  const start=point(...src),end=point(...dst);
  queue[tail++]=start;parent[start]=start;
  const dirs=[1,-1,W,-W];
  while(head<tail){
   const i=queue[head++];if(i===end)break;
   for(const d of dirs){
    const j=i+d;if(j<0||j>=W*H||parent[j]!==-1||w.terrain[j]!==0)continue;
    if((d===1&&i%W===W-1)||(d===-1&&i%W===0))continue;
    parent[j]=i;queue[tail++]=j;
   }
  }
  if(parent[end]===-1)return null;
  const reverse=[];let p=end;
  for(let i=0;i<20000&&p!==start;i++){reverse.push(p);p=parent[p];}
  reverse.push(start);reverse.reverse();
  // Shore walks, actual coast boarding, continuous sea passage, and landing.
  // Never simplify water paths across intervening islands.
  const seaPoints=reverse.map(n=>[n%W+.5,Math.floor(n/W)+.5]);
  if(!w.navigation)return[[a.x,a.y],...seaPoints,[b.x,b.y]];
  const adjacentShore=sea=>{
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=sea[0]+dx,y=sea[1]+dy;
    if(x>=0&&x<W&&y>=0&&y<H&&w.terrain[x+y*W]!==0)
     return{x:x+.5,y:y+.5};
   }
   return null;
  };
  const boarding=adjacentShore(src),landing=adjacentShore(dst);
  if(!boarding||!landing)return null;
  const toPort=w.navigation.route(a,boarding,'land',true);
  const fromPort=w.navigation.route(landing,b,'land',true);
  if(!toPort||!fromPort)return null;
  return[...toPort,...seaPoints,[landing.x,landing.y],...fromPort.slice(1)];
 }
 function rail(a,b){
  return links.find(x=>x.type==='rail'&&x.status==='complete'&&
   ((x.from===a.id&&x.to===b.id)||(x.from===b.id&&x.to===a.id)));
 }
 function airfield(city){
  return links.some(x=>x.type==='airfield'&&x.status==='complete'&&x.from===city.id);
 }
 function road(a,b,w){
  return (w.emergence?.roadLinks?.()||[]).find(x=>
   (x.from===a.id&&x.to===b.id)||(x.from===b.id&&x.to===a.id));
 }
 function routeRoad(a,b,w){
  const r=road(a,b,w);if(!r)return null;
  const points=r.polyline||[[r.x1,r.y1],[r.x2,r.y2]];
  return r.from===a.id?points.map(p=>[p[0],p[1]]):
   points.slice().reverse().map(p=>[p[0],p[1]]);
 }
 function chooseModes(from,to,w){
  const possible=[];
  const roads=routeRoad(from,to,w);
  if(airfield(from)&&airfield(to))
   possible.push({mode:'aircraft',route:[[from.x,from.y],[to.x,to.y]]});
  if(rail(from,to)&&roads)
   possible.push({mode:'train',route:roads});
  const sea=waterRoute(from,to,w);
  if(sea)possible.push({mode:'boat',route:sea});
  if(roads&&has(from,'factory')&&has(from,'power'))
   possible.push({mode:'truck',route:roads});
  if(roads&&has(from,'transport')&&has(from,'workshop'))
   possible.push({mode:'bicycle',route:roads});
  if(roads&&has(from,'transport'))
   possible.push({mode:'cart',route:roads});
  return possible;
 }
 function assign(w,from,to,actor,requested,kind='material'){
  const stock=from.stock||{};
  // No access to built infrastructure => walk, never draw a fake vehicle.
  const possible=chooseModes(from,to,w);
  for(const plan of possible){
   const spec=vehicleKinds[plan.mode];
   if(requested>spec.capacity)continue;
   const first={x:plan.route[0][0],y:plan.route[0][1]};
   const approach=w.navigation?.route(actor,first,'land',true);
   if(w.navigation&&!approach)continue; // Driver cannot board from another island.
   const distance=Math.hypot(to.x-from.x,to.y-from.y);
   const energyNeeded=['truck','train','aircraft'].includes(plan.mode)?
    (.25+distance*(plan.mode==='aircraft'?.050:.024)+requested*.06):0;
   if(energyNeeded&&(stock.energy||0)<energyNeeded)continue;
   let vehicle=fleet.find(v=>v.garageCity===from.id&&v.mode===plan.mode&&
    v.status==='idle'&&v.condition>.14);
   if(!vehicle&&((stock.material||0)>=spec.cost+.1+
     (kind==='material'?requested:0))){
    stock.material-=spec.cost;
    vehicle={id:++nextVehicle,mode:plan.mode,owner:from.id,builder:actor.id,
     created:w.step,driver:null,status:'idle',garageCity:from.id,capacity:spec.capacity,
     weight:spec.cost*3,speed:spec.speed,condition:1,expendedMaterial:spec.cost,
     cargo:0,deliveries:0,distance:0,route:null,location:{x:from.x,y:from.y}};
    fleet.push(vehicle);produced++;
    w.life?.record(actor,'vehicle_build',w.step,
     'Built '+plan.mode+' #'+vehicle.id+' for '+from.name,
     {vehicleId:vehicle.id,cityId:from.id,cost:spec.cost,materials:'material'},3);
    note(w.step,'vehicle','Farkost #'+vehicle.id+' byggdes med '+spec.cost+
     ' faktiska materialenheter.',{vehicleId:vehicle.id,city:from.id,actor:actor.id});
   }
   if(!vehicle)continue;
   if(energyNeeded){stock.energy-=energyNeeded;energyConsumed+=energyNeeded;}
   vehicle.status='carrying';vehicle.garageCity=null;vehicle.driver=actor.id;
   vehicle.cargo=requested;vehicle.route=[from.id,to.id];
   actor.vehicleId=vehicle.id;
   // Driver actually walks to the depot before using the vehicle.
   const route=approach?.length>1?[...approach.slice(0,-1),...plan.route]:plan.route;
   return{vehicleId:vehicle.id,mode:plan.mode,
    route,capacity:spec.capacity,speed:spec.speed,energyConsumed:energyNeeded};
  }
  actor.vehicleId=null;
  let foot=w.navigation?.route(from,to,'land',true)||null;
  if(!w.navigation&&w.terrain){
   // Older isolated test worlds may lack the V16 navigator.
   // Fallback still checks every quarter-cell; sea makes walking impossible.
   const distance=Math.hypot(to.x-from.x,to.y-from.y),segments=Math.max(1,Math.ceil(distance*4));
   let clear=true;
   for(let i=0;i<=segments;i++){
    const t=i/segments,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;
    const ix=Math.floor(x),iy=Math.floor(y);
    if(ix<0||ix>=W||iy<0||iy>=H||w.terrain[ix+iy*W]===0){clear=false;break}
   }
   if(clear)foot=[[from.x,from.y],[to.x,to.y]];
  }
  if(!foot)return null; // Never deliver over ocean without a valid boat/air route.
  return{vehicleId:null,mode:'walk',route:foot,capacity:requested,speed:1};
 }
 function finish(a,order,w,success){
  const v=fleet.find(v=>v.id===order?.vehicleId);
  if(!v)return;
  v.status='idle';v.driver=null;v.route=null;v.cargo=0;
  if(success){v.deliveries++;delivered++;v.garageCity=order.to;}
  else v.garageCity=null;
  v.condition=clamp(v.condition-(vehicleKinds[v.mode]?.wear||.005),0,1);
  v.location={x:a.x,y:a.y};a.vehicleId=null;
 }
 function speedFactor(a){return fleet.find(v=>v.id===a?.vehicleId)?.speed||1;}
 function step(w){
  if(w.step===lastStep)return;lastStep=w.step;
  if(w.step%18!==0)return;
  const candidates=w.cities.filter(c=>has(c,'transport')&&
   has(c,'factory')&&has(c,'power')&&(w.clans[c.clan]?.tech?.[14]||0)>.30);
  // Infrastructure is built only by an existing, identified workforce,
  // with real material expenditure and a persistent construction lifecycle.
  for(const city of candidates.slice(0,8)){
   if(!airfield(city)&&!links.some(l=>l.type==='airfield'&&l.from===city.id)){
    links.push({id:++nextLink,type:'airfield',from:city.id,to:null,
     status:'construction',work:0,required:19,material:2.7,
     spent:0,started:w.step,workers:[]});
   }
   const other=candidates.find(c=>c.id!==city.id&&road(city,c,w));
   if(other&&!rail(city,other)&&!links.some(l=>l.type==='rail'&&
      ((l.from===city.id&&l.to===other.id)||(l.from===other.id&&l.to===city.id)))){
    links.push({id:++nextLink,type:'rail',from:city.id,to:other.id,
     status:'construction',work:0,required:34,material:4.2,
     spent:0,started:w.step,workers:[]});
   }
  }
  const projects=links.filter(l=>l.status==='construction').slice(0,14);
  for(const project of projects){
   const city=w.cities[project.from-1];if(!city)continue;
   if((city.stock?.material||0)<.1)continue;
   const ids=w.livingIds||[],workers=[];
   for(let i=0;i<Math.min(15,ids.length);i++){
    const actor=w.agents[ids[Math.floor(R()*ids.length)]-1];
    if(!actor||actor.alive===false||actor.clan!==city.clan||actor.age<12)continue;
    if(Math.hypot(actor.x-city.x,actor.y-city.y)>30)continue;
    workers.push(actor);break;
   }
   if(!workers.length)continue;
   const actor=workers[0],need=Math.max(0,project.material-project.spent);
   const material=Math.min(city.stock.material,.20,need);
   if(material<.015)continue;
   city.stock.material-=material;project.spent+=material;
   project.work+=material*project.required/project.material;
   if(!project.workers.includes(actor.id)&&project.workers.length<12)project.workers.push(actor.id);
   if(project.work>=project.required-.01){
    project.status='complete';project.finished=w.step;
    w.life?.record(actor,'infrastructure',w.step,
     'Completed '+project.type+' infrastructure #'+project.id,
     {linkId:project.id,from:project.from,to:project.to,workers:project.workers.slice()},4);
    note(w.step,'infrastructure','Verkligt '+project.type+'projekt #'+project.id+
     ' färdigställt av '+project.workers.length+' arbetare.',
     {linkId:project.id,city:city.id,actor:actor.id});
   }
  }
 }
 function view(w){
  const modes={};
  for(const v of fleet)modes[v.mode]=(modes[v.mode]||0)+1;
  return{fleet:fleet.length,produced,deliveries:delivered,modes,energyConsumed:+energyConsumed.toFixed(3),
   links:links.filter(l=>l.status==='complete').slice(-80)
    .map(x=>({...x,workers:x.workers.slice(-8)})),
   active:fleet.filter(v=>v.status==='carrying').slice(-80)
    .map(v=>({id:v.id,mode:v.mode,driver:v.driver,
     x:w.agents[v.driver-1]?.x??v.location.x,
     y:w.agents[v.driver-1]?.y??v.location.y,
     owner:v.owner,capacity:v.capacity,cargo:v.cargo,
     condition:v.condition,route:v.route})),
   latest:fleet.slice(-30).map(v=>({...v,location:{...v.location}})),
   events:events.slice(-12)};
 }
 function snapshot(){return{version:1,fleet,links,events,nextVehicle,nextLink,
  produced,delivered,energyConsumed,lastStep};}
 function restore(data){fleet=data?.fleet||[];links=data?.links||[];
  events=data?.events||[];nextVehicle=data?.nextVehicle||0;
  nextLink=data?.nextLink||0;produced=data?.produced||0;delivered=data?.delivered||0;
  energyConsumed=data?.energyConsumed||0;
  lastStep=-1;}
 return{assign,finish,speedFactor,step,view,snapshot,restore};
}
root.V15Mobility={create};
})(typeof self!=='undefined'?self:globalThis);
