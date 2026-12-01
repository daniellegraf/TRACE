/* KOSMOSSCAN V15: causal communities of thought, language and tradition.
 * Cultures do not arise because a clock reaches a threshold. Named
 * organisms repeatedly teach, debate and observe at actual built places;
 * practices are transmitted through real contact and have resource costs.
 * "Belief" here means a computational rule and value system, NOT sentience.
 */
(function(root){
'use strict';
function create(random){
 const R=random||Math.random;
 let cultures=[],actions=new Map(),events=[],next=0,transmissions=0,
  collectiveAssemblies=0,aidEvents=0;
 const memo=(e)=>{events.push(e);if(events.length>150)events.shift();};
 function readiness(city){
  return(city?.assets||[]).some(a=>['commons','council','archive','academy'].includes(a.kind));
 }
 function key(city,clan){return city.id+':'+clan;}
 function observerToken(c,kind){
  const words=(c.language||[]).filter(Boolean);
  return words.length?words[Math.abs(kind)%words.length]:
   c.name.slice(0,8).toLowerCase();
 }
 function recordAction(a,action,city,w){
  if(!a||a.alive===false||!city||!readiness(city)||
   Math.hypot(a.x-city.x,a.y-city.y)>30)return;
  if(!['teach','debate','study','explore'].includes(action))return;
  const k=key(city,a.clan);
  const rec=actions.get(k)||{teach:0,debate:0,study:0,explore:0,agents:[]};
  rec[action]++;
  if(!rec.agents.includes(a.id)&&rec.agents.length<60)rec.agents.push(a.id);
  actions.set(k,rec);
  const total=rec.teach+rec.debate+rec.study+rec.explore;
  const existing=cultures.filter(g=>g.cityId===city.id&&g.clan===a.clan);
  if(total>=16*(existing.length+1)&&existing.length<3&&rec.agents.length>=2){
   const clan=w.clans[a.clan],dominant=Object.entries({
    teach:rec.teach,debate:rec.debate,study:rec.study,explore:rec.explore
   }).sort((x,y)=>y[1]-x[1])[0][0];
   const category=dominant==='debate'?'philosophy':
    dominant==='study'?'research-tradition':
    dominant==='teach'?'shared-memory':'exploration-belief';
   const language=observerToken(clan,rec.agents.length+total);
   const name=clan.name+' '+language+'-traditionen';
   const members=rec.agents.slice(0,18).filter(id=>w.agents[id-1]?.alive!==false);
   const founders=members.slice(0,5),site=(city.assets||[]).find(x=>
    ['commons','council','archive','academy'].includes(x.kind));
   const group={id:++next,name,category,founder:a.id,cityId:city.id,clan:a.clan,
    foundingStep:w.step,siteId:site.id,members,founders,language,
    principles:{cooperation:Math.round((clan.social||.3)*100)/100,
     innovation:Math.round((clan.research||0)*100)/100,
     memory:rec.teach/(total||1),dissent:rec.debate/(total||1)},
    publicMeetings:1,knowledgeTransferred:0,aidDistributed:0,
    historicalActions:total,memorials:0};
   cultures.push(group);collectiveAssemblies++;
   memo({type:'founding',step:w.step,city:city.id,actor:a.id,culture:group.id,
    text:'Individerna '+members.slice(0,3).map(id=>'#'+id).join(', ')+
     ' grundade '+category+' vid byggnad #'+site.id+' i '+city.name+'.'});
   for(const id of members){const member=w.agents[id-1];if(!member)continue;
    if(!Array.isArray(member.culturalAffiliations))member.culturalAffiliations=[];
    if(!member.culturalAffiliations.includes(group.id))member.culturalAffiliations.push(group.id);
    w.life?.record(member,'cultural_founding',w.step,
     'Helped found '+group.name+' at '+city.name,
     {cultureId:group.id,cityId:city.id,siteId:site.id,founder:a.id},3);
   }
  }
  // Existing organizations must keep functioning through actual group acts.
  if(rec.agents.length&&total%22===0){
   const organization=cultures.find(g=>g.cityId===city.id&&
    g.clan===a.clan&&g.members.includes(a.id));
   if(organization){
    organization.publicMeetings++;
    if(organization.category==='shared-memory'&&
      (city.stock?.food||0)>.08&&a.energy<.6){
     city.stock.food-=.08;a.energy+=.06;
     organization.aidDistributed+=.08;aidEvents++;
     w.life?.record(a,'communal_aid',w.step,
      'Received food at actual shared-memory meeting #'+organization.publicMeetings,
      {cultureId:organization.id,quantity:.08,cityId:city.id},2);
    }
   }
  }
 }
 function contact(a,b,w){
  if(!a||!b||a.alive===false||b.alive===false||a.clan!==b.clan)return;
  // Cultural transmission is conditional on actual encounter, communication,
  // and a real existing member. No global membership assignments.
  const source=(a.culturalAffiliations||[]).find(id=>
   cultures.some(c=>c.id===id));
  if(!source||b.culturalAffiliations?.includes(source)||R()>.04*(a.g?.speech||.4))return;
  const group=cultures.find(c=>c.id===source);
  if(!group||group.members.length>=5000)return;
  if(!Array.isArray(b.culturalAffiliations))b.culturalAffiliations=[];
  b.culturalAffiliations.push(source);group.members.push(b.id);
  group.knowledgeTransferred++;transmissions++;
  w.life?.record(b,'cultural_learning',w.step,
   'Learned cultural practice of '+group.name+' from organism #'+a.id,
   {cultureId:group.id,teacher:a.id,cityId:group.cityId},3);
  w.life?.record(a,'cultural_teaching',w.step,
   'Transmitted a cultural practice to #'+b.id,
   {cultureId:group.id,learner:b.id},2);
  if(transmissions<=8||transmissions%45===0)
   memo({type:'transmission',step:w.step,city:group.cityId,
    actor:a.id,culture:group.id,text:'Kulturell kunskap överfördes från #'+a.id+
     ' till #'+b.id+' i '+group.name+'.'});
 }
 function birth(a,parent){
  if(!a||!parent?.culturalAffiliations?.length)return;
  // Exposure is inherited socially, not genetically, and has no immediate
  // institution membership without a later learning event.
  a.culturalExposure=parent.culturalAffiliations.slice(0,6);
 }
 function memorial(deceased,ceremony){
  const group=cultures.find(c=>c.cityId===ceremony?.cityId&&
   (deceased.culturalAffiliations||[]).includes(c.id));
  if(!group)return null;
  ceremony.traditionId=group.id;
  group.publicMeetings++;group.memorials=(group.memorials||0)+1;
  if(group.memorials>=4&&group.category==='shared-memory')
   group.category='ritual-belief';
  memo({type:'remembrance',step:ceremony.step,city:ceremony.cityId,
   actor:deceased.id,culture:group.id,
   text:'Minneshögtiden för #'+deceased.id+' knöts till '+group.name+'.'});
  return group.id;
 }
 function view(){
  return{groups:cultures.length,transmissions,collectiveAssemblies,aidEvents,
   cultures:cultures.slice(-32).map(g=>({...g,members:g.members.slice(-20),
    memberCount:g.members.length})),events:events.slice(-12).reverse()};
 }
 function snapshot(){return{version:1,next,transmissions,collectiveAssemblies,
  aidEvents,cultures,actions:[...actions],events};}
 function restore(d){
  cultures=d?.cultures||[];actions=new Map(d?.actions||[]);
  next=d?.next||0;transmissions=d?.transmissions||0;
  collectiveAssemblies=d?.collectiveAssemblies||0;
  aidEvents=d?.aidEvents||0;events=d?.events||[];
 }
 return{recordAction,contact,birth,memorial,view,snapshot,restore};
}
root.V15Culture={create};
})(typeof self!=='undefined'?self:globalThis);
