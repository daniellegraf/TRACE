/* KOSMOSSCAN V15: persistent real kin households and material-backed care.
 * Households are created by actual parent/child links, not by city population.
 * A home is occupied only if a real dwelling has been constructed; food
 * cannot be distributed to dependents without reducing city inventory.
 */
(function(root){
'use strict';
function create(){
 let families=[],next=0,careActions=0,foodDistributed=0,events=[],last=-1;
 const byParent=new Map(),homeOccupancy=new Map(),byMember=new Map();
 const attach=(id,familyId)=>{
  const memberships=byMember.get(id)||[];
  if(!memberships.includes(familyId))memberships.push(familyId);
  byMember.set(id,memberships);
 };
 function addEvent(event){
  events.push(event);if(events.length>150)events.shift();
 }
 const keyOf=parents=>parents.filter(p=>Number.isSafeInteger(p)&&p>0)
  .sort((a,b)=>a-b).join(':');
 function born(a,parent,mate,w){
  if(!a||!parent)return;
  const parents=[parent.id,...(mate&&mate.id!==parent.id?[mate.id]:[])];
  const key=keyOf(parents);
  let group=byParent.get(key);
  if(!group){
   group={id:++next,parents:parents.slice(),children:[],members:parents.slice(),
    founded:w.step,originClan:a.clan,cityId:parent.life?.homeCity||null,
    buildingId:null,foodConsumed:0,careEvents:0,history:[]};
   families.push(group);byParent.set(key,group);
   for(const id of parents)attach(id,group.id);
   addEvent({step:w.step,type:'household-founded',household:group.id,
    actor:parent.id,text:'Släkthushåll #'+group.id+' uppstod ur faktisk reproduktion.'});
   w.life?.record(parent,'household',w.step,
    'Formed household #'+group.id+' with offspring #'+a.id,
    {householdId:group.id,childId:a.id,parentIds:parents},3);
  }
  group.children.push(a.id);group.members.push(a.id);attach(a.id,group.id);
  if(a.life)a.life.householdId=group.id;
  for(const p of [parent,mate])if(p?.life)p.life.householdId=group.id;
  if(group.children.length<=3||group.children.length%6===0){
   const event={step:w.step,type:'birth',childId:a.id,
    parentIds:parents.slice()};
   group.history.push(event);
   if(group.history.length>36)group.history.shift();
  }
 }
 function occupy(w,group){
  if(group.buildingId||!group.parents.length)return;
  const p=w.agents[group.parents[0]-1];
  if(p?.alive===false)return;
  const cityId=p?.life?.homeCity||group.cityId;
  const city=cityId?w.cities[cityId-1]:null;if(!city)return;
  group.cityId=cityId;
  for(const house of city.assets||[]){
   if(!['dwelling','midrise','highrise'].includes(house.kind))continue;
   if(house.kind==='highrise'&&(city.stock?.energy||0)<.05)continue;
   const key=city.id+':'+house.id;
   const occupied=homeOccupancy.get(key)||0;
   const maximum=Math.max(1,Math.floor(house.capacity||1));
   if(occupied>=maximum)continue;
   homeOccupancy.set(key,occupied+1);group.buildingId=house.id;
   addEvent({step:w.step,type:'housing',household:group.id,
    city:city.id,building:house.id,actor:p.id,
    text:'Hushåll #'+group.id+' fick bostad i färdig byggnad #'+house.id+'.'});
   w.life?.record(p,'residence',w.step,
    'Household #'+group.id+' settled in dwelling #'+house.id,
    {householdId:group.id,cityId:city.id,buildingId:house.id},2);
   break;
  }
 }
 function actualCare(w,group){
  const city=w.cities[group.cityId-1];if(!city||!group.buildingId)return;
  const home=(city.assets||[]).find(a=>a.id===group.buildingId);
  if(home?.kind==='highrise'&&(city.stock?.energy||0)<.015)return;
  const caregiver=group.parents.map(id=>w.agents[id-1]).find(p=>p&&
   p.alive!==false&&Math.hypot(p.x-city.x,p.y-city.y)<34);
  if(!caregiver)return;
  const dependent=group.children.map(id=>w.agents[id-1]).find(p=>p&&
   p.alive!==false&&p.energy<.8&&p.age<(p.lifeSpan||800)*.28);
  if(!dependent)return;
  // Prefer an actual consumer purchase from an actual stocked shop when
  // a working parent can afford it. Otherwise physical common stock feeds
  // the dependent; no food is generated from a made-up story.
  const marketPurchase=w.industry?.purchaseFood(group,city,caregiver,
   dependent,.09,w)||null;
  const portion=marketPurchase?.quantity||
   Math.min(.09,Math.max(0,(city.stock?.food||0)-.04));
  if(portion<=0)return;
  if(!marketPurchase)city.stock.food-=portion;
  if(home?.kind==='highrise')city.stock.energy-=.015;
  dependent.energy=Math.min(2.7,dependent.energy+portion*.80);
  group.foodConsumed+=portion;group.careEvents++;careActions++;foodDistributed+=portion;
  if(group.careEvents<=3||group.careEvents%12===0){
   const event={step:w.step,type:'care',caregiver:caregiver.id,
    childId:dependent.id,cityId:city.id,food:portion,
    retailFirm:marketPurchase?.company??null};
   group.history.push(event);
   if(group.history.length>36)group.history.shift();
   w.life?.record(caregiver,'care',w.step,
    'Provided '+portion.toFixed(2)+' real food to child #'+dependent.id,
    {householdId:group.id,childId:dependent.id,cityId:city.id,quantity:portion},2);
   w.life?.record(dependent,'received_care',w.step,
    'Received food from parent #'+caregiver.id,
    {householdId:group.id,parentId:caregiver.id,quantity:portion},2);
  }
 }
 function step(w){
  if(last===w.step)return;last=w.step;
  if(!families.length)return;
  // Bounded household rotation retains proportional life histories without
  // a complete 100k-individual household sweep on every tick.
  const cursor=w.step%families.length;
  for(let i=0;i<Math.min(50,families.length);i++){
   const group=families[(cursor+i)%families.length];
   if(!group.buildingId)occupy(w,group);
   if(w.step%4===0)actualCare(w,group);
  }
 }
 function death(a,w){
  if(!a)return;
  const memberships=(byMember.get(a.id)||[]).map(id=>families[id-1]).filter(Boolean);
  for(const group of memberships.slice(0,8)){
   const event={step:w.step,type:'loss',actor:a.id,cause:a.deathCause};
   group.history.push(event);
   if(group.history.length>36)group.history.shift();
  }
 }
 function inspect(id,w){
  const group=families.find(g=>g.id===id);if(!group)return null;
  return{...group,
   members:group.members.map(id=>({id,alive:w.agents[id-1]?.alive!==false})),
   children:group.children.map(id=>({id,alive:w.agents[id-1]?.alive!==false})),
   history:group.history.slice()};
 }
 function view(w){
  const preview=families.slice(-40).map(g=>({id:g.id,
   parents:g.parents.slice(),children:g.children.length,members:g.members.length,
   cityId:g.cityId,buildingId:g.buildingId,
   living:g.members.filter(id=>w.agents[id-1]?.alive!==false).length,
   careEvents:g.careEvents,foodConsumed:+g.foodConsumed.toFixed(2)}));
  return{households:families.length,housed:families.filter(g=>g.buildingId).length,
   careActions,foodDistributed:+foodDistributed.toFixed(2),
   recent:events.slice(-12).reverse(),preview};
 }
 function snapshot(){return{version:1,next,families,careActions,
  foodDistributed,events,last};}
 function restore(data,w){
  if(!data){
   families=[];next=0;careActions=0;foodDistributed=0;events=[];last=-1;
  }else{
   next=data.next||0;families=data.families||[];
   careActions=data.careActions||0;foodDistributed=data.foodDistributed||0;
   events=data.events||[];last=-1;
  }
  byParent.clear();homeOccupancy.clear();byMember.clear();
  for(const family of families){
   byParent.set(keyOf(family.parents),family);
   for(const id of family.members)attach(id,family.id);
   if(family.cityId&&family.buildingId){
    const key=family.cityId+':'+family.buildingId;
    homeOccupancy.set(key,(homeOccupancy.get(key)||0)+1);
   }
  }
 }
 return{born,step,death,inspect,view,snapshot,restore};
}
root.V15Households={create};
})(typeof self!=='undefined'?self:globalThis);
