/* KOSMOSSCAN V14 · INSTITUTIONS AND INTERCITY COOPERATION
 * All institutions require a real completed building and named workers.
 * Partnerships only arise after real conserved intercity goods arrive.
 * Institutional output has a measurable effect on learning or logistics.
 */
(function(root){
'use strict';
function create(){
 let next=0,finished=0,partnerships=0,knowledgeTransferred=0;
 const organizations=[],links=new Map(),index=new Map();
 const purpose={academy:'education',archive:'education',
  clinic:'care',council:'governance',exchange:'trade',
  workshop:'production',factory:'production',
  observatory:'research',communication:'research',
  commons:'community',transport:'logistics'};
 const actions={education:['teach','study'],care:['teach','harvest'],
  governance:['debate','design'],trade:['harvest','explore'],
  production:['work','design'],research:['study','design'],
  community:['teach','debate'],logistics:['explore','harvest']};
 const sector={education:'undervisning',care:'omsorg',governance:'förvaltning',
  trade:'handel',production:'tillverkning',research:'forskning',
  community:'gemensam verksamhet',logistics:'transport'};
 function constructed(city,asset,project,founder,w){
  if(!city||!asset||!purpose[asset.kind])return null;
  let real=organizations.find(o=>o.cityId===city.id&&o.type===purpose[asset.kind]);
  // One functional organization may operate multiple actual buildings.
  // This prevents 400 independent "institutions" inside a town of 150 people.
  if(real){
   real.facilities??=[real.assetId];
   if(!real.facilities.includes(asset.id))real.facilities.push(asset.id);
   real.capacity+=Math.max(1,Math.floor(asset.capacity||1));
   return real;
  }
  const type=purpose[asset.kind],ids=[...new Set([
   founder?.id||0,...(asset.workforce||[]),project?.founder||0
  ])].filter(id=>id>0&&w.agents[id-1]).slice(0,12);
  const org={id:++next,cityId:city.id,assetId:asset.id,
   type,sourceKind:asset.kind,founder:project?.founder||founder?.id||null,
   founded:w.step,memberIds:ids,
   workByType:{},workCount:0,deliveries:0,knowledgeShared:0,
   state:'operating',facilities:[asset.id],capacity:Math.max(1,Math.floor(asset.capacity||1))};
  organizations.push(org);finished++;
  city.organizations??=[];city.organizations.push(org.id);
  index.set(city.id,organizations.filter(x=>x.cityId===city.id));
  // Institutional founding has actual builders, location and construction.
  if(founder&&w.life?.record)w.life.record(founder,'institution',w.step,
    'Established '+sector[type]+' at structure #'+asset.id,
    {organizationId:org.id,cityId:city.id},4);
  return org;
 }
 function work(actor,action,city,person,w){
  if(!city||!actor)return;
  const operating=index.get(city.id);if(!operating?.length)return;
  const candidate=operating.filter(o=>actions[o.type]?.includes(action));
  if(!candidate.length)return;
  const org=candidate[(actor.id+w.step)%candidate.length];
  if(!org.memberIds.includes(actor.id)){
   if(org.memberIds.length<Math.max(12,org.capacity*18))org.memberIds.push(actor.id);
   else return;
  }
  org.workCount++;org.workByType[action]=(org.workByType[action]||0)+1;
  if(person)person.organization=org.id;
  const life=w.life?.ensure(actor);
  if(life){life.organization=org.id;life.organizationalTasks??={};
   life.organizationalTasks[org.type]=(life.organizationalTasks[org.type]||0)+1;}
  // Concrete outcome of an education institution: when an actual study/
  // teach action takes place, experience is accumulated by that worker.
  if(org.type==='education'&&person?.skill?.length){
   const k=person.favored??0;
   person.skill[k]=Math.min(1,person.skill[k]+.0008);
   org.knowledgeShared++;
  }
  if(org.type==='logistics'&&actor.tradeJobId)org.deliveries++;
 }
 function traded(w,trade,actor){
  if(!trade||trade.from===trade.to)return;
  const a=w.cities[trade.from-1],b=w.cities[trade.to-1];
  if(!a||!b)return;
  const key=Math.min(a.id,b.id)+':'+Math.max(a.id,b.id);
  let link=links.get(key);
  if(!link){link={from:Math.min(a.id,b.id),to:Math.max(a.id,b.id),
   first:w.step,last:w.step,trades:0,cargo:0,goods:{},trust:0,
   knowledgeTransfers:0,participants:[]};links.set(key,link);partnerships++;}
  link.trades++;link.last=w.step;link.cargo+=trade.quantity||0;
  link.goods[trade.kind]=(link.goods[trade.kind]||0)+(trade.quantity||0);
  link.trust=Math.min(1,link.trust+.009);
  if(actor?.id&&!link.participants.includes(actor.id)){
   link.participants.push(actor.id);if(link.participants.length>14)link.participants.shift();
  }
  // An actual successful delivery can carry technical ideas when both
  // settlements possess built knowledge/communication institutions.
  const sourceOrg=(index.get(a.id)||[]).some(o=>['education','research'].includes(o.type));
  const destinationOrg=(index.get(b.id)||[]).some(o=>['education','research'].includes(o.type));
  if(sourceOrg&&destinationOrg){
   const ca=w.clans[a.clan],cb=w.clans[b.clan];
   if(ca&&cb&&ca!==cb){
    const opportunity=Array.from(ca.tech||[])
      .map((v,k)=>({k,d:v-(cb.tech[k]||0)}))
      .filter(x=>x.d>.06).sort((x,y)=>y.d-x.d)[0];
    if(opportunity){
     const transferred=Math.min(opportunity.d*.04,(trade.quantity||0)*.0015);
     cb.tech[opportunity.k]+=transferred;
     link.knowledgeTransfers+=transferred;knowledgeTransferred+=transferred;
    }
   }
  }
 }
 function overview(){
  const byKind={};for(const org of organizations)
   byKind[org.type]=(byKind[org.type]||0)+1;
  return{totalInstitutions:organizations.length,byKind,
   workers:organizations.reduce((n,o)=>n+o.memberIds.length,0),
   institutionalActions:organizations.reduce((n,o)=>n+o.workCount,0),
   partnerships,completedTrades:[...links.values()].reduce((n,l)=>n+l.trades,0),
   knowledgeTransferred,
   // Bounded (stable) snapshots; no giant organization archives in each frame.
   institutions:organizations.slice(-25).map(o=>({
    id:o.id,cityId:o.cityId,type:o.type,assetId:o.assetId,founder:o.founder,
    founded:o.founded,facilities:o.facilities?.length||1,
    members:o.memberIds.length,workCount:o.workCount,
    capacity:o.capacity,knowledgeShared:o.knowledgeShared})),
   links:[...links.values()].slice(-45).map(l=>({...l,goods:{...l.goods},
    participants:l.participants.slice(-5)}))};
 }
 function forCity(id){
  return{institutions:(index.get(id)||[]).map(o=>({...o,memberIds:o.memberIds.slice(-30)})),
   partnerships:[...links.values()].filter(l=>l.from===id||l.to===id)};
 }
 function snapshot(){return{version:1,next,finished,partnerships,knowledgeTransferred,
  organizations,links:[...links]};}
 function restore(s,cities){
  if(!s)return;
  next=s.next||0;finished=s.finished||0;partnerships=s.partnerships||0;
  knowledgeTransferred=s.knowledgeTransferred||0;
  organizations.length=0;organizations.push(...(s.organizations||[]));
  links.clear();for(const [k,v] of s.links||[])links.set(k,v);
  index.clear();
  for(const org of organizations){
   if(!index.has(org.cityId))index.set(org.cityId,[]);
   index.get(org.cityId).push(org);
  }
  for(const city of cities||[])city.organizations??=
   (index.get(city.id)||[]).map(o=>o.id);
 }
 return{constructed,work,traded,overview,forCity,snapshot,restore};
}
root.V14Civics={create};
})(typeof self!=='undefined'?self:globalThis);
