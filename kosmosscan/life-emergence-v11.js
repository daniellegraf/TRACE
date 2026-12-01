/* KOSMOSSCAN V11 — causal species, intention, material logistics and actual transport.
   This module owns the state it claims: no decorative roads, invented couriers,
   scripted age-to-technology jumps or random visual agents. */
(function(root){
'use strict';
function create(random,genetics,taxonomy){
 const R=random,G=genetics,T12=taxonomy.create(genetics),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 let species=[],roads=[],shipments=[],history=[],nextShipment=0,nextRoad=0;
 let delivered=0,totalCargo=0,brokenProjects=0,decisions=0;
 const speciesByID=id=>species[id-1]||null;
 const remember=(a,kind,info,step)=>{
  if(!a.episodes)a.episodes=[];
  if(a.episodes.length>=12)a.episodes.shift();
  a.episodes.push({step,kind,...info});
 };
 const cloneGenome=g=>({development:(g.development||[]).map(n=>({...n})),regulators:[...(g.regulators||[])],
  pigment:g.pigment,saturation:g.saturation,bilateral:g.bilateral,metabolicTradeoff:g.metabolicTradeoff,
  anatomy:{...(g.anatomy||{})}});
 function register(a,parent,step){
  const genome=a.g.bio,phen=G.phenotype(genome,a.maturity);
  let matched=null;
  if(parent&&parent.speciesId){
   const ancestral=speciesByID(parent.speciesId);
   // A single new appendage is variation, not a new biological species.
   if(ancestral&&(a.gen<7||G.distance(genome,ancestral.reference)<.72))matched=ancestral;
  }
  // Catalog entries are independent seeded lineages with real founder IDs;
   // never merge two deliberately distinct ecological species by proximity.
   if(!matched&&!a.catalogSpeciesId&&species.length){
   let best=.46;
   const start=Math.max(0,species.length-80);
   for(let j=start;j<species.length;j++){
    const s=species[j],d=G.distance(genome,s.reference);
    if(d<best){best=d;matched=s;}
   }
  }
  if(!matched){
   const s={id:species.length+1,parent:parent?.speciesId||null,founder:a.id,created:step,
    reference:cloneGenome(genome),originClan:a.clan,kind:a.catalogSpeciesId?'seeded ecological species':'divergent lineage',
     label:a.speciesLabel||null,catalogSpeciesId:a.catalogSpeciesId||null,
    signatures:[phen.segments,phen.eyes,phen.appendages,genome.bilateral?1:0],
    size:0,descendants:0};
   species.push(s);matched=s;
   history.push({step,type:'species',actor:a.id,id:s.id,parent:s.parent,
    text:'En ny genetiskt avgränsad släktlinje observerades'});
   if(history.length>300)history.shift();
  }
  matched.size++;a.speciesId=matched.id;
  T12.assign(a,parent,step,matched.id);
  if(parent&&parent.speciesId!==matched.id){
   const old=speciesByID(parent.speciesId);if(old)old.descendants++;
  }
  a.cognition={goal:'forage',target:null,reward:0,values:[.3,.3,.3,.3,.3],
   novelty:.5,plans:0,visits:0,successes:0};
  a.episodes=[];
 }
 function death(a,step){
  const speciesRecord=speciesByID(a?.speciesId);
  if(!speciesRecord)return false;
  speciesRecord.size=Math.max(0,(speciesRecord.size||0)-1);
  T12.death(a);
  if(speciesRecord.size===0){
   speciesRecord.extinct=step;
   history.push({step,type:'extinction',actor:a.id,id:speciesRecord.id,
    text:'Biologisk släktlinje #'+speciesRecord.id+' saknar nu levande individer.'});
   if(history.length>300)history.shift();
   return true;
  }
  return false;
 }
 function selectGoal(a,w){
  const c=a.cognition;if(!c)return;
  const g=a.g,j=w.pos(a.x,a.y),food=w.nutrition[j],city=w.cityNear(a);
  const anxiety=clamp((.52-a.energy)*1.8,0,1);
  const previous=c.goal;
  const scores=[
   {name:'forage',value:.2+anxiety*1.4+(1-food)*.3+c.values[0]*.32},
   {name:'explore',value:g.curiosity*.65+c.novelty*.35+c.values[1]*.3},
   {name:'observe',value:g.inventiveness*.52+(g.brain.length/30)*.21+c.values[2]*.3},
   {name:'socialize',value:g.empathy*.65+(city?.level||0)*.015+c.values[3]*.25},
   {name:'construct',value:(city?.projects||[]).some(p=>p.status==='active')?.68:0.05}
  ];
  scores[4].value+=g.inventiveness*.23+c.values[4]*.22;
  const temp=g.bio?.regulators?.[0]||.4;
  for(const item of scores)item.value+=R()*(.16+temp*.08);
  scores.sort((x,y)=>y.value-x.value);
  c.goal=scores[0].name;c.plans++;
  if(c.goal!==previous&&c.plans%7===0)remember(a,'goal',{from:previous,to:c.goal},w.step);
  if(c.goal==='explore'){
   const spread=5+g.curiosity*14;
   c.target={x:clamp(a.x+(R()-.5)*spread,0,w.W-1),
    y:clamp(a.y+(R()-.5)*spread,0,w.H-1)};
  }else if(c.goal==='construct'&&city){
   c.target={x:city.x,y:city.y};
  }else if(c.goal==='socialize'&&city){
   c.target={x:city.x+(R()-.5)*5,y:city.y+(R()-.5)*5};
  }else if(c.goal==='forage'&&a.episodes?.length){
   const known=a.episodes.filter(e=>e.kind==='rich-food');
   if(known.length){const best=known[known.length-1];c.target={x:best.x,y:best.y};}
  }else c.target=null;
 }
 function steering(a,target,amount){
  const dx=target.x-a.x,dy=target.y-a.y,need=Math.atan2(dy,dx);
  const delta=Math.atan2(Math.sin(need-a.angle),Math.cos(need-a.angle));
  a.angle+=delta*amount;
  return Math.hypot(dx,dy);
 }
 function cityNear(a,w){
  const c=w.clans[a.clan];if(!c||!c.cities.length)return null;
  if(a.homeCityId){const s=w.cities[a.homeCityId-1];if(s&&s.clan===a.clan)return s;}
  let near=null,d=Infinity;
  for(const id of c.cities){
   const city=w.cities[id-1];if(!city)continue;
   const value=distance(a,city);
   if(value<d){d=value;near=city;}
  }
  if(near)a.homeCityId=near.id;
  return near;
 }
 function courierMove(a,w){
  if(!a.deliveryId)return false;
  const job=shipments.find(s=>s.id===a.deliveryId&&s.status==='transit');
  if(!job){a.deliveryId=0;return false;}
  const destination=w.cities[job.to-1];
  if(!destination){job.status='failed';a.deliveryId=0;return false;}
  job.x=a.x;job.y=a.y;
  a.navTarget={x:destination.x,y:destination.y};
  if(steering(a,destination,.55)<1.6){
   if(!destination.stock)destination.stock={material:0,food:0};
   destination.stock[job.kind]=(destination.stock[job.kind]||0)+job.amount;
   job.status='delivered';job.finished=w.step;delivered++;totalCargo+=job.amount;
   remember(a,'delivery',{city:job.to,amount:job.amount,kind:job.kind},w.step);
   a.deliveryId=0;
   history.push({step:w.step,type:'delivery',actor:a.id,city:job.to,
    text:'Individ '+a.id+' levererade '+job.amount.toFixed(1)+' material till '+destination.name});
   if(history.length>300)history.shift();
  }
  return true;
 }
 function agentTick(a,w){
  if(!a.cognition)a.cognition={goal:'forage',target:null,reward:0,values:[.3,.3,.3,.3,.3],novelty:.5,plans:0,visits:0,successes:0};
  if(a.deliveryId){courierMove(a,w);return;}
  const c=a.cognition;
  if((a.age+a.id)%35===0)selectGoal(a,w);
  if(c.target){
   const dist=steering(a,c.target,.12+.08*a.g.curiosity);
   if(dist<1.4){c.target=null;c.visits++;c.novelty=clamp(c.novelty+.07,0,1);}
  }
  if(a.age%43===0){
   const food=w.nutrition[w.pos(a.x,a.y)];
   if(food>.45)remember(a,'rich-food',{x:a.x,y:a.y,quality:food},w.step);
   const benefit=clamp((a.learning?.success||0)*2,0,1);
   const k=['forage','explore','observe','socialize','construct'].indexOf(c.goal);
   if(k>=0)c.values[k]=clamp(c.values[k]*.92+benefit*.08,0,1);
   c.novelty=clamp(c.novelty*.985,0,1);
  }
  decisions++;
 }
 // Terrain-aware A* over the actual 180 x 112 simulated landscape.
 // A constructed road is an authentic object; the path has a real length
 // and real travel-speed effect. No synthetic straight connection lines.
 function routeBetween(from,to,w){
  const W=w.W,H=w.H;
  const sx=clamp(Math.round(from.x),0,W-1),sy=clamp(Math.round(from.y),0,H-1);
  const gx=clamp(Math.round(to.x),0,W-1),gy=clamp(Math.round(to.y),0,H-1);
  const n=W*H,start=sx+sy*W,goal=gx+gy*W;
  const cost=new Float32Array(n),parent=new Int32Array(n),visited=new Uint8Array(n);
  cost.fill(Infinity);parent.fill(-1);cost[start]=0;
  let heap=[],order=0;
  const push=(id,f)=>{
   let i=heap.length;heap.push({id,f,tie:order++});
   while(i>0){const p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p;}
   heap[i]={id,f,tie:order++};
  };
  const pop=()=>{
   if(!heap.length)return null;
   const top=heap[0],last=heap.pop();if(!heap.length)return top;
   let i=0;
   while(true){
    let c=2*i+1;if(c>=heap.length)break;
    if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;
    if(last.f<=heap[c].f)break;
    heap[i]=heap[c];i=c;
   }
   heap[i]=last;return top;
  };
  const heuristic=(x,y)=>Math.hypot(gx-x,gy-y);
  push(start,heuristic(sx,sy));
  const neighbors=[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],
   [-1,-1,1.414],[1,-1,1.414],[-1,1,1.414],[1,1,1.414]];
  let expanded=0;
  while(heap.length&&expanded<13000){
   const current=pop(),i=current.id;if(visited[i])continue;
   visited[i]=1;expanded++;if(i===goal)break;
   const x=i%W,y=(i/W)|0;
   for(const [dx,dy,mult] of neighbors){
    const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;
    const j=nx+ny*W;if(visited[j])continue;
    const kind=w.terrain[j],wet=w.water[j];
    if(kind===0)continue;
    if(dx&&dy&&(w.terrain[x+dx+y*W]===0||w.terrain[x+(y+dy)*W]===0))continue;
    const crossing=kind===0?8.2:kind===3?2.45:kind===2?1.5:1;
    const slope=kind===3?1.18:1;
    const weight=mult*(crossing+slope*.12+(wet>.88?1.4:0));
    const proposed=cost[i]+weight;
    if(proposed>=cost[j])continue;
    parent[j]=i;cost[j]=proposed;push(j,proposed+heuristic(nx,ny));
   }
  }
  if(!visited[goal])return null;
  const reverse=[],seen=new Set();let cur=goal;
  while(cur!==-1&&!seen.has(cur)&&reverse.length<25000){
   seen.add(cur);reverse.push([cur%W,(cur/W)|0]);
   if(cur===start)break;cur=parent[cur];
  }
  reverse.reverse();
  if(reverse.length<2)return null;
  const simplified=[[from.x,from.y]];
  let lastDir=null;
  for(let i=1;i<reverse.length-1;i++){
   const prev=reverse[i-1],next=reverse[i],dir=[
     Math.sign(next[0]-prev[0]),Math.sign(next[1]-prev[1])].join(':');
   if(lastDir!==null&&dir!==lastDir)simplified.push(prev);
   lastDir=dir;
  }
  simplified.push([to.x,to.y]);
  return simplified;
 }
 function roadLinks(){return roads;}
 function roadFor(city,w){
  if(!city)return null;
  const other=w.cities.filter(x=>x.id!==city.id&&x.clan===city.clan)
   .sort((a,b)=>distance(a,city)-distance(b,city))[0];
  let destination=null,quality=-Infinity;
  if(!other){
   for(let k=0;k<36;k++){
    const angle=k*Math.PI/18,r=6+(k%5)*1.5;
    const x=clamp(city.x+Math.cos(angle)*r,0,w.W-1);
    const y=clamp(city.y+Math.sin(angle)*r,0,w.H-1);
    const j=w.pos(x,y),q=(w.terrain[j]>=2?.8:.1)+(w.nutrition[j]||0)+(w.water[j]||0)*.2;
    if(q>quality){quality=q;destination={x,y,id:null};}
   }
  }
  const end=other||destination;
  if(!end)return null;
  if(other&&roads.some(x=>(x.from===city.id&&x.to===other.id)||(x.from===other.id&&x.to===city.id)))return null;
  const polyline=routeBetween(city,end,w);
  if(!polyline||polyline.length<2)return null;
  let length=0;for(let i=1;i<polyline.length;i++)
    length+=Math.hypot(polyline[i][0]-polyline[i-1][0],polyline[i][1]-polyline[i-1][1]);
  const road={id:++nextRoad,from:city.id,to:end.id||null,
   x1:city.x,y1:city.y,x2:end.x,y2:end.y,
   polyline,capacity:Math.max(1,city.level),length,built:w.step,usage:0};
  roads.push(road);if(roads.length>1600)roads=roads.slice(-1600);
  history.push({step:w.step,type:'road',city:city.id,id:road.id,
   text:'Terränganpassad transportförbindelse byggdes från '+city.name+' ('+Math.round(length)+' km modellavstånd)'});
  return road;
 }
 function buildLocalStreets(city,project,actor,w){
   if(!city.localRoads)city.localRoads=[];
   const assets=(city.assets||[]).filter(a=>a.x!==undefined&&a.y!==undefined);
   const transport=assets.filter(a=>a.kind==='transport').at(-1);
   if(!transport)return;
   const built=new Set(city.localRoads.map(r=>r.toAsset));
   const candidates=assets.filter(a=>a.id!==transport.id&&!built.has(a.id))
    .sort((a,b)=>Math.hypot(b.x-transport.x,b.y-transport.y)-
     Math.hypot(a.x-transport.x,a.y-transport.y));
   const count=Math.min(9,candidates.length);
   for(const site of candidates.slice(0,count)){
    city.localRoads.push({id:++nextRoad,fromAsset:transport.id,toAsset:site.id,
     x1:transport.x,y1:transport.y,x2:site.x,y2:site.y,
     capacity:Math.max(1,Math.floor((actor?.body?.manipulation||.5)*3)),
     built:w.step,workers:project.workers?.slice(0,8)||[],project:project.id,
     kind:site.zone==='agricultural'?'field-track':
      site.zone==='industrial'?'freight-lane':'settlement-street'});
   }
 }
 function complete(asset,project,city,clan,w,actor){
  const g=actor?.g?.bio,style=city.style||0;
  const modules=[];
  const roles={dwelling:['foundation','frame','shelter'],farm:['field','water','storage'],
   workshop:['foundation','tooling','storage'],transport:['route','bridge','waypoint'],
   academy:['platform','archive','assembly'],power:['converter','storage','conduit'],
   observatory:['frame','sensor','platform'],factory:['tooling','power','storage'],
   shipyard:['frame','propulsion','assembly']};
  const blueprint=roles[asset.kind]||['foundation','structure','utility'];
  for(let i=0;i<blueprint.length;i++){
   const variant=(style+i+(g?.development?.length||0))%7;
   modules.push({kind:blueprint[i],variant,scale:.7+R()*.65,
    angle:(i*2.399+style*.24)%(Math.PI*2)});
  }
  if(project.sourceIdea)modules.push({kind:'adaptation',variant:project.sourceIdea%7,scale:1,angle:.3});
  asset.modules=modules;asset.material='local mix';asset.capacity=1+modules.length*.22;
  // Builder anatomy alters architecture as a heritable affordance:
  // radial builders favor domes, aquatic builders favor membranes,
  // segmented builders favor stacked modular construction.
  asset.architecture={radial:!!g?.radial,aquatic:(actor?.body?.aquatic||0)>.55,
    segmented:(g?.development?.length||0)>14,
    hue:Number(g?.pigment||0),builderSpecies:actor?.speciesId||null,
    manipulators:actor?.body?.manipulation||0};
  if(asset.kind==='transport'){roadFor(city,w);buildLocalStreets(city,project,actor,w);}
  history.push({step:w.step,type:'construction',city:city.id,actor:project.founder,
   text:'Färdig byggnad: '+asset.title});
  if(history.length>300)history.shift();
 }
 function abort(a,w){
  if(!a?.deliveryId)return;
  const job=shipments.find(s=>s.id===a.deliveryId&&s.status==='transit');
  if(!job)return;
  job.status='lost';job.finished=w.step;
  history.push({step:w.step,type:'lost-cargo',actor:a.id,
   text:'Arbetare #'+a.id+' avled under leverans; reserverat material gick förlorat.'});
  a.deliveryId=null;
 }
 function dispatch(w){
  // Resources are reserved from the clan ledger at dispatch and become
  // buildable city inventory only upon a real courier's arrival.
  let launched=0;
  for(const city of w.cities){
   if(launched>=9||shipments.filter(s=>s.status==='transit').length>48)break;
   const active=(city.projects||[]).filter(p=>p.status==='active');
   if(!active.length)continue;
   if(!city.stock)city.stock={material:0,food:0};
   const needed=active.reduce((n,p)=>n+Math.max(0,p.materialCost-(p.spent||0)),0);
   const incoming=shipments.filter(s=>s.to===city.id&&s.status==='transit')
      .reduce((n,s)=>n+s.amount,0);
   if(needed-city.stock.material-incoming<1.2)continue;
   const clan=w.clans[city.clan];if(!clan||clan.resources.material<1.4)continue;
   const roster=clan.socialRoster||[];
   let carrier=null,score=Infinity;
   for(let k=0;k<32;k++){
    const candidate=w.agents[roster.length?roster[(R()*roster.length)|0]-1:(R()*w.agents.length)|0];
    if(!candidate||candidate.alive===false||(candidate.lifeKind&&candidate.lifeKind!=='human')||candidate.clan!==clan.id||candidate.deliveryId||candidate.tradeJobId||candidate.industryJobId||candidate.energy<.1)continue;
    const d=distance(candidate,city);
    if(d<score){carrier=candidate;score=d;}
   }
   if(!carrier||(w.navigation&&!w.navigation.route(carrier,city,'land',true)))continue;
   const amount=+Math.min(5,needed-city.stock.material-incoming,clan.resources.material-0.25).toFixed(3);
   if(amount<1)continue;
   clan.resources.material-=amount;
   const job={id:++nextShipment,fromX:carrier.x,fromY:carrier.y,to:city.id,
    courier:carrier.id,kind:'material',amount,status:'transit',
    x:carrier.x,y:carrier.y,created:w.step};
   carrier.deliveryId=job.id;shipments.push(job);launched++;
  }
  // Delivered jobs remain in recent history; workers inspect active routes.
  if(shipments.length>500)shipments=shipments.filter(s=>s.status==='transit').concat(
   shipments.filter(s=>s.status!=='transit').slice(-100));
 }
 // Only a genuinely constructed road makes travel faster.
 function roadEffect(a){
  if((!a.deliveryId&&!a.tradeJobId)||!roads.length)return 1;
  let factor=1;
  for(let i=roads.length-1;i>=0&&i>=roads.length-230;i--){
   const r=roads[i],segments=r.polyline||[[r.x1,r.y1],[r.x2,r.y2]];
   let onRoad=false;
   for(let k=1;k<segments.length;k++){
    const p=segments[k-1],q=segments[k],vx=q[0]-p[0],vy=q[1]-p[1];
    const t=clamp(((a.x-p[0])*vx+(a.y-p[1])*vy)/Math.max(.01,vx*vx+vy*vy),0,1);
    const dx=a.x-p[0]-t*vx,dy=a.y-p[1]-t*vy;
    if(dx*dx+dy*dy<3.2){onRoad=true;break;}
   }
   if(onRoad){r.usage++;factor=Math.min(1.45,1.17+r.capacity*.035);break;}
  }
  return factor;
 }
 function view(w){
  const active=shipments.filter(s=>s.status==='transit');
  return{species:species.length,taxonomy:T12.view(),roadCount:roads.length,
   roads:roads.slice(-220).map(r=>({...r})),
   carriers:active.slice(-80).map(s=>({id:s.id,actor:s.courier,
    x:w.agents[s.courier-1]?.x??s.x,y:w.agents[s.courier-1]?.y??s.y,
    destination:s.to,amount:s.amount,kind:s.kind})),
   cargoDelivered:delivered,materialsMoved:+totalCargo.toFixed(1),
   speciesPreview:species.slice(-18).map(s=>{
    const morph=G.phenotype(s.reference,1);
    return{id:s.id,parent:s.parent,created:s.created,
     founder:s.founder,kind:s.kind,count:s.size,
     trophic:morph.trophic,locomotion:morph.locomotion,
     anatomy:{id:s.founder,nodes:morph.nodes.slice(0,65),
      color:morph.color,segments:morph.segments,heading:0,maturity:1}};
   }),
   events:history.slice(-16)};
 }
 function inspectSpecies(id,w){
  const item=speciesByID(Number(id));if(!item)return null;
  const sample=w.agents.filter(a=>a.speciesId===item.id).slice(0,10);
  const historyIDs=[],seen=new Set();let current=item;
  while(current&&historyIDs.length<25&&!seen.has(current.id)){
   historyIDs.push(current.id);seen.add(current.id);
   current=current.parent?speciesByID(current.parent):null;
  }
  return {id:item.id,parent:item.parent,founder:item.founder,created:item.created,
   subspecies:T12.view().subspecies,taxonomy:T12.view(),
   count:item.size,descendants:item.descendants,originClan:item.originClan,
   ancestry:historyIDs.reverse(),genome:item.reference,
   phenotype:G.phenotype(item.reference,1),
   individuals:sample.map(a=>({id:a.id,x:a.x,y:a.y,gen:a.gen,
    energy:a.energy,clan:a.clan,goal:a.cognition?.goal||'forage'}))};
 }
 function inspect(a){
  return{speciesId:a.speciesId||0,taxonomicId:a.taxonomicId||0,
   lineage:T12.lineage(a.taxonomicId),species:speciesByID(a.speciesId),
   episodes:(a.episodes||[]).slice(-12),cognition:a.cognition||null,
   currentDelivery:a.deliveryId||null};
 }
 function snapshot(){return{species,roads,shipments,history,taxonomyState:T12.snapshot(),nextShipment,nextRoad,
  delivered,totalCargo,brokenProjects,decisions};}
 function restore(s,w){
  species=s?.species||[];roads=s?.roads||[];shipments=s?.shipments||[];
  T12.restore(s?.taxonomyState);
  history=s?.history||[];nextShipment=s?.nextShipment||0;nextRoad=s?.nextRoad||0;
  delivered=s?.delivered||0;totalCargo=s?.totalCargo||0;
  brokenProjects=s?.brokenProjects||0;decisions=s?.decisions||0;
  for(const a of w.agents||[]){
   if(!a.speciesId)register(a,a.parents?.[0]?w.agents[a.parents[0]-1]:null,w.step||0);
   else if(!a.taxonomicId)T12.assign(a,a.parents?.[0]?w.agents[a.parents[0]-1]:null,w.step||0,a.speciesId);
   if(!a.episodes)a.episodes=[];
   if(!a.cognition)a.cognition={goal:'forage',target:null,reward:0,values:[.3,.3,.3,.3,.3],novelty:.5,plans:0,visits:0,successes:0};
  }
 }
 function diagnostics(){const taxonomyView=T12.view();
  return{species:species.length,roads:roads.length,
   taxonomy:{observed:taxonomyView.observed,subspecies:taxonomyView.subspecies,
    maxDepth:taxonomyView.maxDepth,roots:taxonomyView.roots},
   inTransit:shipments.filter(s=>s.status==='transit').length,delivered,
   materialsMoved:totalCargo,cognitiveDecisions:decisions};}
 return{register,death,abort,roadLinks,agentTick,dispatch,complete,roadEffect,cityNear,inspect,inspectSpecies,
  inspectTaxon:id=>T12.inspect(id),snapshot,restore,view,diagnostics};
}
root.V11Emergence={create};
})(typeof self!=='undefined'?self:globalThis);
