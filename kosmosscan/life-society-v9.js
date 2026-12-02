/* KOSMOSSCAN V9 — attributable agent-driven social simulation.
   The only path from intention to construction is work by named individuals.
   Projects consume communal inputs, require individual labor and change world state.
   This is an experimental artificial society, NOT a model of human civilization.
*/
(function(root){
'use strict';
function create(random){
 const R=random,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),choose=a=>a[Math.floor(R()*a.length)];
 const DOMAINS=['Signaler','Samarbete','Verktyg','Skydd','Odling','Symboler','Handel','Organisation','Material','Energi','Optik','Beräkning','Astronomi','Navigation','Automation','Framdrift'];
 const REQ=[[],[0],[0],[1,2],[2,3],[0,1],[1,3],[5,6],[2,3],[4,8],[8,9],[5,7,9],[10,11],[12,11],[11,13],[9,13,14]];
 const CONCEPTS=[
  {kind:'dwelling',label:'Bostad',needs:'shelter',tech:3,cost:2.8,labor:8,output:'homes'},
  {kind:'midrise',label:'Flerbostadshus',needs:'shelter',tech:8,cost:11.2,labor:37,output:'homes'},
  {kind:'highrise',label:'Höghus',needs:'shelter',tech:14,cost:33,labor:110,output:'homes'},
  {kind:'shop',label:'Livsmedelsbutik',needs:'trade',tech:6,cost:6.4,labor:19,output:'markets'},
  {kind:'mall',label:'Handelscentrum',needs:'trade',tech:14,cost:28,labor:87,output:'markets'},
  {kind:'farm',label:'Odlingsplats',needs:'food',tech:4,cost:3.4,labor:12,output:'farms'},
  {kind:'workshop',label:'Verkstad',needs:'material',tech:2,cost:4.7,labor:14,output:'workshops'},
  {kind:'academy',label:'Lärdomshus',needs:'knowledge',tech:5,cost:4.3,labor:17,output:'library'},
  {kind:'power',label:'Energianläggning',needs:'power',tech:9,cost:7.4,labor:24,output:'power'},
  {kind:'observatory',label:'Observatorium',needs:'discovery',tech:12,cost:7.9,labor:28,output:'observatories'},
  {kind:'exchange',label:'Marknadsplats',needs:'trade',tech:6,cost:4.4,labor:14,output:'markets'},
  {kind:'archive',label:'Gemensamt minne',needs:'culture',tech:5,cost:3.8,labor:17,output:'archives'},
  {kind:'clinic',label:'Omsorgscenter',needs:'wellbeing',tech:7,cost:5.9,labor:20,output:'clinics'},
  {kind:'council',label:'Rådssal',needs:'cooperation',tech:7,cost:5.3,labor:20,output:'councils'},
  {kind:'transport',label:'Transportsystem',needs:'connection',tech:13,cost:8.4,labor:30,output:'roads'},
  {kind:'factory',label:'Automatiserad fabrik',needs:'production',tech:14,cost:12,labor:36,output:'factories'},
  {kind:'shipyard',label:'Farkostverkstad',needs:'exploration',tech:15,cost:17,labor:50,output:'shipyards'},
  {kind:'commons',label:'Gemensam trädgård',needs:'nature',tech:1,cost:3,labor:11,output:'gardens'},
  {kind:'communication',label:'Signaltorn',needs:'contact',tech:0,cost:3.2,labor:11,output:'towers'}
 ];
 const EMO=['nyfiken','uthållig','försiktig','samarbetsvillig','självständig','uppfinningsrik','målmedveten'];
 const WORKS={harvest:'samlare',study:'forskare',work:'byggare',design:'arkitekt',
  explore:'utforskare',teach:'lärare',debate:'organisatör'};
 const ZONES={
  dwelling:'residential',midrise:'residential',highrise:'residential',farm:'agricultural',commons:'agricultural',
  workshop:'industrial',factory:'industrial',power:'industrial',shipyard:'industrial',
  exchange:'commercial',shop:'commercial',mall:'commercial',transport:'commercial',
  academy:'civic',archive:'civic',clinic:'civic',council:'civic',
  observatory:'research',communication:'research'};
 const ZONE_AXIS={residential:.4,agricultural:1.55,industrial:2.9,
  commercial:4.15,civic:5.15,research:5.75};
 const BUILD_STAGES=['planering','grundläggning','stomme','installationer','slutbesiktning'];
  const NAMES=['a','ri','so','tal','ma','esh','vek','nu','ki','loro','shi','pan','yor','evi','ru','tha'];
 let actions=0,records=[],discoveries=0,constructed=0,researchSuccesses=0,cooperations=0,disagreements=0,ideas=0;
 let decisions=0,personalKnowledge=0,lastActor=0,totalProjects=0;
 const skill=(a,k)=>a.skills?.[k]||0;
 function agent(a){
  if(a.agency)return a.agency;
  const g=a.g?.bio||{},hash=(a.id*2654435761)>>>0;
  const role=(hash%7);
  const ambition=clamp((g.brainGrowth||.4)*.55+((hash>>>4)%100)/200,.15,1);
  a.agency={
   name:NAMES[(hash>>>1)%NAMES.length]+NAMES[(hash>>>9)%NAMES.length]+(hash%10),
   temperament:EMO[role],role,drive:{
    research:clamp((g.plasticity||.4)*.6+((hash>>>11)%64)/140,.08,1),
    cooperation:clamp((a.g?.empathy||.4)*.7+((hash>>>5)%51)/180,.08,1),
    invention:clamp((a.g?.inventiveness||.3)*.7+((hash>>>17)%52)/150,.08,1),
    creation:ambition,
    exploration:clamp((a.g?.curiosity||.4)*.65+((hash>>>16)%35)/120,.08,1)
   },
   aptitude:Array.from({length:DOMAINS.length},(_,i)=>.05+(((hash>>>((i%4)*8))&255)/255)*.19),
   favored:role%DOMAINS.length,skill:new Float32Array(DOMAINS.length),
   social:new Map(),memory:[],contributions:0,discoveries:0,teaching:0,failures:0,
   projects:[],ownIdeas:[],homeCity:null,goal:'observera',experience:0,
   lastAct:-1,lastProject:null,followers:0,motivation:ambition,beliefs:((hash>>>12)%5),
   authored:0,profession:'utforskare',vocation:{harvest:0,study:0,work:0,
     design:0,explore:0,teach:0,debate:0},
   actionsPerformed:{harvest:0,study:0,work:0,design:0,
     explore:0,teach:0,debate:0},workplace:null};
  return a.agency;
 }
 function log(world,type,actor,city,description,context){
  const event={id:++actions,step:world.step,type,actor:actor?.id||null,
   actorName:actor?agent(actor).name:'',city:city?.id||null,
   cityName:city?.name||'',text:description,
   context:context||null};
  records.unshift(event);if(records.length>240)records.pop();
  if(city){
   if(!city.activity)city.activity=[];
   city.activity.unshift(event);if(city.activity.length>45)city.activity.pop();
  }
  if(actor){
   const p=agent(actor);p.memory.unshift({step:world.step,type,description});
   if(p.memory.length>8)p.memory.pop();p.lastAct=world.step;
  }
  return event;
 }
 function link(a,b,w){
  const p=agent(a),q=agent(b);
  const grow=(x,id)=>{x.social.set(id,Math.min(1,(x.social.get(id)||0)+.04));
   if(x.social.size>8)x.social.delete(x.social.keys().next().value)};
  grow(p,b.id);grow(q,a.id);cooperations++;
  w?.life?.relate(a,b,w.step,'teaching');
 }
 function countryBrain(c){
  let mean=0;for(const id of c.cities)mean+=0;return mean;
 }
 function findCity(a,w){
  const c=w.clans[a.clan];if(!c||!c.cities.length)return null;
  const p=agent(a);
  if(p.homeCity){
   const found=w.cities[p.homeCity-1];if(found&&found.clan===a.clan)return found;
  }
  let best=null,d=1e9;
  const sample=c.cities.length<15?c.cities:Array.from({length:15},()=>choose(c.cities));
  for(const id of sample){
   const city=w.cities[id-1];if(!city)continue;
   const score=Math.hypot(city.x-a.x,city.y-a.y)+R()*4;
   if(score<d){d=score;best=city}
  }
  if(best&&d<42){p.homeCity=best.id;return best}
  return best;
 }
 function available(c,k){
  if(c.tech[k]>=1)return false;
  return REQ[k].every(j=>c.tech[j]>=.16);
 }
 function study(a,c,city,w){
  const p=agent(a),paths=[];
  for(let k=0;k<DOMAINS.length;k++)if(available(c,k))paths.push(k);
  if(!paths.length)return;
  const base=paths[(a.id+p.role+w.step)%paths.length];
  const other=choose(paths);
  const k=R()<.65?base:other;
  const curiosity=p.drive.research,quality=(p.aptitude[k]+p.skill[k]+(a.g?.brain.length||3)*.009)*curiosity;
  // Constructed learning institutions measurably improve subsequent study.
  const education=1+Math.min(1.2,(city?.library||0)*.014+(city?.archives||0)*.008)+
   Math.min(.32,(p.vocation?.study||0)*.004);
  const observation=(k===12||k===10)?1+Math.min(1,(city?.observatories||0)*.03):1;
  const effort=(.0035+quality*.014)*education*observation;
  const before=c.tech[k];c.tech[k]=clamp(before+effort,0,1);
  p.skill[k]=clamp(p.skill[k]+.003+quality*.004,0,1);
  p.experience+=.02;personalKnowledge++;
  // Composite knowledge can continue beyond the fixed introductory subjects.
  // Each new idea carries inherited source domains and alters future output.
  if(city&&c.tech[k]>.28&&R()<.0045+p.drive.invention*.0035){
    if(!c.researchTree)c.researchTree=[];
    if(!c.researchKeys)c.researchKeys=new Set();
    const target=choose(DOMAINS.map((_,i)=>i).filter(i=>c.tech[i]>.16));
    const parent=c.researchTree.length&&R()<.65?choose(c.researchTree):null;
    const source=parent?parent.id:'grundforskning';
    const key=k+':'+target+':'+source;
    if(!c.researchKeys.has(key)){
     const knowledge={id:c.researchTree.length+1,step:w.step,author:a.id,
      authorName:p.name,key,parents:[k,target],parentIdea:parent?.id||null,
      name:DOMAINS[k].toLowerCase()+'-'+DOMAINS[target].toLowerCase()+' '+NAMES[(a.id+w.step)%NAMES.length],
      effect:choose(['information','produktion','samordning','energi','hållbarhet','transport','lärande']),
      strength:+(.08+R()*.15).toFixed(3)};
     c.researchTree.push(knowledge);c.researchKeys.add(key);
     c.resources.ideas+=knowledge.strength*1.3;
     if(knowledge.effect==='produktion')c.resources.material+=knowledge.strength;
     if(knowledge.effect==='lärande')c.research+=knowledge.strength;
     if(knowledge.effect==='energi')c.resources.power+=knowledge.strength;
     ideas++;p.discoveries++;
     log(w,'breakthrough',a,city,p.name+' kombinerade '+DOMAINS[k]+' och '+DOMAINS[target]+
       ' till '+knowledge.name+'.',{knowledge});
    }
   }
  if(before<.16&&c.tech[k]>=.16){
   researchSuccesses++;p.discoveries++;
   const knowledge=DOMAINS[k].toLowerCase();
   c.knowledge|=(1<<k);
   log(w,'discovery',a,city,p.name+' utvecklade kunskap om '+knowledge+'.',
    {domain:k,level:+c.tech[k].toFixed(3)});
   if(worldCanLog(w))w.addEvent('skill',p.name+' i '+c.name+' upptäckte '+knowledge,c.id);
   if(city&&R()<.15&&typeof w.invent==='function')w.invent(c,a);
  }else if(city&&c.tech[8]>.16&&R()<.012){
   if(typeof w.invent==='function')w.invent(c,a);
  }else if(R()<.004){
   log(w,'study',a,city,p.name+' undersöker '+DOMAINS[k].toLowerCase()+'.',{domain:k});
  }
 }
 function worldCanLog(w){return typeof w.addEvent==='function'}
 function deriveNeed(city,c){
  const count=Math.max(1,city.registeredPopulation||Math.floor(c.members/Math.max(1,c.cities.length)));
  // Housing demand is real capacity, not one generic house worth six residents.
  const assets=city.assets||[];
 const beds=assets.reduce((sum,a)=>sum+
  (['dwelling','midrise','highrise'].includes(a.kind)?
   Math.max(3,Math.round((a.capacity||1)*3)):0),0);
 // Count built residential capacity once, not beds multiplied by six.
 const homes=assets.length?beds:(city.homes||0)*3;
 const food=c.resources.food,mat=c.resources.material;
  return{
   shelter:clamp(.17+(count-homes)/Math.max(16,count*.92),.10,1.4),
   food:clamp((45-food)/40,.16,1.4),
   material:clamp((50-mat)/40,.16,1.4),
   knowledge:.48/(1+(city.library||0)*.2),
   power:.3/(1+(city.power||0)*.2),
   discovery:.22,trade:.25,culture:.3,wellbeing:.28,cooperation:.28,
   connection:.25,production:.3,exploration:.2,nature:.22,contact:.25};
 }
 function locateConstruction(city,kind,w){
  const zone=ZONES[kind]||'residential',origin=ZONE_AXIS[zone]??0;
  const plots=[...(city.assets||[]),...(city.projects||[]).filter(p=>p.status==='active')];
  let same=0;
  for(const a of plots)if((a.zone||ZONES[a.kind])===zone)same++;
  const aspect=2.4+Math.sqrt(1+plots.length)*.40;
   const occupied=plots.length,extent=clamp(.42+Math.sqrt(occupied+1)*.055,.45,.97);
  let best=null,quality=-Infinity;
  // Search actual geography for buildable plots, functional zoning and
  // separated footprints. No decorative houses are spawned here.
  for(let k=0;k<44;k++){
    const angle=origin+(city.style||0)*.11+
      Math.sin((k+1)*2.399963+same*.37)*.92;
    // Search near the whole populated wedge, not only the outermost ring:
    // buildings should fill interior plots before the city sprawls outward.
    const r=clamp((.14+Math.sqrt((k+.5)/44)*.81)*extent+
      (R()-.5)*.045,.10,.98);
   const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.86;
   const px=city.x+x*aspect,py=city.y+y*aspect;
   const cell=w.pos(px,py);
   const water=w.water[cell],nutr=w.nutrition[cell],ter=w.terrain[cell];
   let separation=Infinity;
   for(const a of plots)separation=Math.min(separation,Math.hypot(x-a.x,y-a.y));
   if(!Number.isFinite(separation))separation=1;
   // Real habitat and water-adaptation determine where work can be built.
   // Aquatic founders can support submerged or floating architecture.
   if(ter===0&&!city.aquatic)continue;
   let suitability=ter===0?(city.aquatic?.20:-.65):
    ter===3&&zone==='residential'?-.14:.05;
   if(zone==='agricultural')suitability+=water*.25+nutr*.39;
   if(zone==='industrial')suitability+=(ter>=2?.29:0)+(1-water)*.05;
   if(zone==='research')suitability+=ter>=2?.14:.03;
   if(zone==='commercial')suitability+=(1-r)*.18;
   if(zone==='residential')suitability+=(1-r)*.13;
   const score=clamp(separation,0,.24)*3.1+suitability-R()*.035;
   if(score>quality){quality=score;best={x,y,zone,terrain:ter,water,nutrition:nutr};}
  }
  return best; // No fallback site on terrain that cannot be built.
 }
 function brainstorm(a,c,city,w){
  const p=agent(a);if(!city)return;
  const needs=deriveNeed(city,c),options=[];
  for(const concept of CONCEPTS){
   const unlocked=c.tech[concept.tech]>=.16 ||
    concept.kind==='commons'&&c.tech[1]>=.13;
   if(!unlocked)continue;
   const residentDemand=Math.max(1,city.registeredPopulation||
    Math.floor(c.members/Math.max(1,c.cities.length)));
   const built=(kind)=>(city.assetCounts?.[kind]||0);
   if(concept.kind==='midrise'&&
     (residentDemand<45||built('dwelling')<2||c.tech[8]<.25))continue;
   if(concept.kind==='highrise'&&
     (residentDemand<160||built('midrise')<2||!built('factory')||
      !built('power')||!built('transport')||
      c.tech[14]<.42||c.tech[9]<.35))continue;
   if(concept.kind==='shop'&&
     (residentDemand<20||!built('exchange')||!built('farm')))continue;
   if(concept.kind==='mall'&&
     (residentDemand<115||built('shop')<2||
      !built('transport')||!built('power')||c.tech[14]<.45))continue;
   // Saturating infrastructure must not monopolize future construction.
   // An absent capability gets a strong priority, while additional copies
   // yield diminishing simulated benefit. This is local to each settlement.
   if(!city.assetCounts){
    city.assetCounts={};
    for(const asset of city.assets||[])city.assetCounts[asset.kind]=(city.assetCounts[asset.kind]||0)+1;
   }
   const existing=city.assetCounts[concept.kind]||0;
   const shortage=(needs[concept.needs]||.2);
   const novelty=1/(1+existing*.46);
   const readiness=.75+.2*Math.min(1,c.tech[concept.tech]);
   // Prioritize the first shelter, lumber production and food facility.
 const bootstrap=(concept.kind==='dwelling'&&!built('dwelling') ? .72:0)+
  (concept.kind==='workshop'&&!built('workshop') ? .85:0)+
  (concept.kind==='farm'&&!built('farm') ? .48:0);
 const score=(shortage*(.76+R()*.32)+p.drive.creation*.36+
  p.drive.invention*.18+(concept.tech===p.favored ? .18:0)+bootstrap)*novelty*readiness;
   options.push({concept,score});
  }
  if(!options.length)return;
  options.sort((a,b)=>b.score-a.score);
  const candidate=options.find(o=>!(city.projects||[]).some(q=>q.status==='active'&&q.kind===o.concept.kind));
  const concept=(candidate||options[0]).concept;
  if(!city.projects)city.projects=[];
  // Bound independent real projects by available worker and material capacity.
 if(city.projects.filter(q=>q.status==='active').length>=12)return;
  const current=city.projects.find(q=>q.status==='active'&&q.kind===concept.kind);
  if(current&&R()<.9)return;
  let costs=concept.cost*(.8+R()*.4);
   let effort=concept.labor*(.7+R()*.55);
   // Material savings are justified by unlocked technology and actual built
   // workshops and factories; no new resource stock is ever fabricated.
   const productionAssets=(city.assetCounts?.factory||0)+
      (city.assetCounts?.workshop||0);
   const materialSaving=clamp((c.tech[8]||0)*.23+
      Math.min(.18,productionAssets*.06),0,.41);
   const rawMaterialCost=costs;
   costs*=1-materialSaving;
   effort*=1-Math.min(.18,(c.tech[14]||0)*.13+
      Math.min(.06,productionAssets*.025));
  // A road over long geography requires more resources and labor.
  if(concept.kind==='transport'){
   const neighbours=w.cities.filter(x=>x.clan===city.clan&&x.id!==city.id);
   const actualNearest=neighbours.reduce((d,x)=>Math.min(d,Math.hypot(x.x-city.x,x.y-city.y)),Infinity);
   const nearest=Number.isFinite(actualNearest)?actualNearest:12;
   costs*=1+Math.min(2,nearest/24);
   effort*=1+Math.min(2,nearest/20);
  }
  const site=locateConstruction(city,concept.kind,w);
   if(!site)return;
   const novel=c.researchTree?.length&&R()<.26?choose(c.researchTree):null;
  const project={id:++totalProjects,city:city.id,kind:concept.kind,
   title:(novel?'Experiment '+novel.name:concept.label+' '+p.name.slice(0,4)+'-'+totalProjects),
   sourceIdea:novel?.id||null,sourceEffect:novel?.effect||null,
   founder:a.id,founderName:p.name,tech:concept.tech,
   need:concept.needs,created:w.step,
   // Actual land-use planning chooses terrain-suitable, separated plots.
   ...site,
   status:'active',work:0,spent:0,required:+effort.toFixed(2),
   materialCost:+costs.toFixed(2),
    standardCost:+rawMaterialCost.toFixed(2),materialSaving:+materialSaving.toFixed(3),
    workers:[],contributions:[],
    stages:BUILD_STAGES.slice(),stageIndex:0,stage:BUILD_STAGES[0],
    stageHistory:[{stage:BUILD_STAGES[0],step:w.step}],
    stallReason:null,lastProgressStep:null,outcome:null};
  const chosen=root.V18Architecture?.select(concept.kind,city,project,R);
 if(chosen){
  project.archetype=chosen.archetype;
  project.archetypeId=chosen.archetypeId;
  project.design=chosen.design;
  project.title=chosen.archetype+' · '+p.name.slice(0,4)+'-'+project.id;
 }
 city.projects.push(project);ideas++;p.ownIdeas.push(project.id);p.lastProject=project.id;
  log(w,'project',a,city,p.name+' föreslog '+concept.label.toLowerCase()+' för '+concept.needs+'.',
   {project:project.id,cost:costs,required:effort});
 }
 function labor(a,c,city,w){
  const p=agent(a),active=(city.projects||[]).filter(x=>x.status==='active');
  if(!active.length){brainstorm(a,c,city,w);return}
  active.sort((x,y)=>(x.work/x.required)-(y.work/y.required));
  const project=R()<.35?choose(active):active[active.length-1];
  if(!project)return;
  // A project's material must arrive physically in its local city's inventory.
  if(!city.stock)city.stock={material:0,food:0};
  const minMaterial=Math.max(.01,(project.materialCost-(project.spent||0))/Math.max(.001,project.required-project.work)*.3);
   if(city.stock.material<minMaterial){
    project.stallReason='Saknar lokalt byggmaterial';
    return;
   }
   project.stallReason=null;
  const perk=(p.drive.creation*.8+p.drive.cooperation*.25+p.skill[project.tech]*.7);
  // Real morphology changes what citizens can manipulate and build.
  // Better crews work faster but consume proportional local construction stock.
 const crewEfficiency=1.48+Math.min(.42,(p.vocation?.work||0)*.011);
 const invested=(.40+perk*.74+Math.min(1.2,a.g.brain.length*.025)+
  Math.min(.56,(p.vocation?.work||0)*.008)+
  Math.min(.75,(a.body?.manipulation||0)*.28))*crewEfficiency;
  const materialUse=Math.min(city.stock.material,
    project.materialCost*(Math.min(invested,project.required-project.work)/project.required));
  const fraction=materialUse/Math.max(.01,project.materialCost);
  city.stock.material-=materialUse;
  project.spent=(project.spent||0)+materialUse;
  const completedWork=Math.min(invested,project.required*fraction);
 project.work+=completedWork;
   if(completedWork>0){
    project.lastProgressStep=w.step;
    const newStage=Math.min(BUILD_STAGES.length-1,
     Math.floor((project.work/Math.max(.01,project.required))*BUILD_STAGES.length));
    if(newStage>(project.stageIndex||0)){
     project.stageHistory??=[];
     for(let stage=(project.stageIndex||0)+1;stage<=newStage;stage++)
      project.stageHistory.push({stage:BUILD_STAGES[stage],step:w.step});
     project.stageIndex=newStage;project.stage=BUILD_STAGES[newStage];
    }
   }
  a.energy=Math.max(.01,(a.energy||.8)-.0003*completedWork);
  p.skill[project.tech]=clamp(p.skill[project.tech]+.003,0,1);
  p.contributions++;p.experience+=.03;
  p.lastProject=project.id;
  if(!project.workers.includes(a.id)&&project.workers.length<40)project.workers.push(a.id);
  const found=project.contributions.find(x=>x.id===a.id);
  if(found)found.work+=completedWork;
 else if(project.contributions.length<48)project.contributions.push({id:a.id,name:p.name,work:completedWork});
  if(R()<.012)log(w,'work',a,city,p.name+' arbetar med '+project.title+'.',
   {project:project.id,progress:project.work/project.required});
  if(project.work>=project.required-.001){
   project.status='complete';project.finished=w.step;project.work=project.required;
   const concept=CONCEPTS.find(x=>x.kind===project.kind);
   const output=concept?.output||'structures';
   if(city[output]===undefined)city[output]=0;
   city[output]++;city.structures++;
   const assetIndex=(city.assets?.length||0),ang=assetIndex*2.39996;
   const radial=Math.min(.92,Math.sqrt(assetIndex+1)*.078);
   const asset={id:project.id,kind:project.kind,title:project.title,
   archetype:project.archetype||null,archetypeId:project.archetypeId||null,
   construction:{started:project.created,finished:w.step,
    spent:project.spent,stageHistory:(project.stageHistory||[]).slice(),
    actualWorkers:project.workers.slice(),founder:project.founder},
    x:Number.isFinite(project.x)?project.x:Math.cos(ang)*radial,
    y:Number.isFinite(project.y)?project.y:Math.sin(ang)*radial,
    author:project.founder,workers:project.workers.length,
    value:1+Math.log2(1+project.contributions.length),created:w.step,
    zone:project.zone||ZONES[project.kind],workforce:project.workers.slice(0,12),
    function:project.need};
   if(!city.assets)city.assets=[];
   city.assets.push(asset);
   if(!city.districtCounts)city.districtCounts={};
   city.districtCounts[asset.zone]=(city.districtCounts[asset.zone]||0)+1;
   // A documented construction establishes physical work opportunities.
   city.jobs=(city.jobs||0)+Math.max(1,Math.floor(asset.capacity||1));
   if(w.emergence)w.emergence.complete(asset,project,city,c,{...w,W:180,H:112},a);
 if(project.design)asset.architecture={...asset.architecture,...project.design};
   if(project.kind==='midrise'||project.kind==='highrise'){
    const population=Math.max(1,city.registeredPopulation||
      Math.floor(c.members/Math.max(1,c.cities.length)));
    const floors=project.kind==='highrise'?
     clamp(Math.round(15+Math.log2(1+population/50)*3+c.tech[14]*10),15,52):
     clamp(Math.round(3+Math.log2(1+population/35)*1.3),3,9);
    asset.floors=floors;
    asset.capacity=floors*(project.kind==='highrise'?4:2);
    asset.architecture={...asset.architecture,floors,verticalTransport:project.kind==='highrise',
     constructionAuthor:project.founder};
   }
   w.life?.built(a,city,asset,project,w.step,w.agents);
   w.civics?.constructed(city,asset,project,a,w);
   if(!city.assetCounts)city.assetCounts={};
   city.assetCounts[project.kind]=(city.assetCounts[project.kind]||0)+1;
   // Resource feedback depends on what was built, not on a random city timer.
   // Completed facilities create capabilities, never free material or food.
    if(project.kind==='workshop'||project.kind==='factory')city.industrialCapacity=(city.industrialCapacity||0)+1;
    if(project.kind==='farm'||project.kind==='commons')city.agriculturalCapacity=(city.agriculturalCapacity||0)+1;
    if(project.kind==='transport')city.transportCapacity=(city.transportCapacity||0)+1;
    if(['academy','archive','observatory'].includes(project.kind))city.knowledgeCapacity=(city.knowledgeCapacity||0)+1;
   // Derived inventions have repeatable effects, beyond a decorative name.
   if(project.sourceEffect==='lärande')c.research+=.7;
   if(project.sourceEffect==='produktion')city.industrialEfficiency=(city.industrialEfficiency||0)+.02;
    if(project.sourceEffect==='energi')city.energyEfficiency=(city.energyEfficiency||0)+.02;
    if(project.sourceEffect==='information')city.knowledgeEfficiency=(city.knowledgeEfficiency||0)+.02;
   if(project.sourceEffect==='hållbarhet')city.ecology=(city.ecology||0)+.15;
   if(project.sourceEffect==='samordning')c.social=clamp(c.social+.02,0,1);
   if(project.sourceEffect==='transport')city.roads=(city.roads||0)+1;
   const oldLevel=city.level;
   city.level=Math.max(1,1+Math.floor(Math.log2(1+city.assets.length/4)));
   if(city.level>oldLevel&&worldCanLog(w))w.addEvent('city',city.name+' har utvecklat nya funktioner: nivå '+city.level,c.id);
   constructed++;w.buildings();
    // Ledger survives pruning detailed project records; the completed asset
    // retains its exact workforce, materials and construction-phase history.
    city.constructionLedger??={completed:0,spent:0};
    city.constructionLedger.completed++;
    city.constructionLedger.spent+=project.spent;
   project.outcome=output;
   const contributors=project.contributions.sort((a,b)=>b.work-a.work).slice(0,4).map(q=>q.name).join(', ');
   log(w,'completed',a,city,project.title+' färdigställdes av '+project.workers.length+
     ' individer. Medverkande: '+contributors+'.',
     {project:project.id,output,contributors:project.contributions.slice(0,6)});
   if(worldCanLog(w))w.addEvent('construction',city.name+': '+project.title+' färdigställd av '+project.workers.length+' individer.',c.id);
   // Completed projects remain in individual contribution records and city history.
   if(city.projects.length>90)city.projects=city.projects.filter(x=>x.status==='active').concat(city.projects.filter(x=>x.status==='complete').slice(-55));
  }
 }
 function teach(a,c,city,w){
  const p=agent(a);if(!city)return;
  const roster=c.socialRoster||[];
  let other=null;
  for(let j=0;j<6;j++){
   const id=roster.length?choose(roster):0;
   const candidate=id?w.agents[id-1]:w.agents[Math.floor(R()*w.agents.length)];
   if(candidate&&candidate!==a&&candidate.clan===a.clan){other=candidate;break;}
  }
  if(!other)return;
  const q=agent(other);const skillIdx=p.skill.indexOf(Math.max(...p.skill));
  const source=p.skill[skillIdx],target=q.skill[skillIdx];
  if(source<=target+.03)return;
  const diff=source-target;
  q.skill[skillIdx]+=diff*.2*(1+Math.min(1,(city.archives||0)*.035));q.teaching++;p.teaching++;link(a,other,w);
  if(R()<.25){
   log(w,'teaching',a,city,p.name+' lärde '+q.name+' om '+DOMAINS[skillIdx].toLowerCase()+'.',
    {teacher:a.id,learner:other.id,domain:skillIdx});
  }
 }
 function harvesting(a,c,city,w){
  const p=agent(a),j=w.pos(a.x,a.y);
  const fertility=w.nutrition[j],moisture=w.water[j],stone=w.terrain[j]>=2;
  const efficiency=.35+p.drive.exploration*.7+p.skill[8]*.32+
   Math.min(.40,(p.vocation?.harvest||0)*.006)+
   (a.body?.processing||0)*.17+(a.body?.manipulation||0)*.12;
  const factories=Math.min(1.6,(city?.factories||0)*.06+(city?.workshops||0)*.018);
  const farms=Math.min(1.8,(city?.farms||0)*.037+(city?.gardens||0)*.021);
  const collected=(stone?.57:.31)*efficiency*(.8+moisture*.35)*(1+factories);
  const food= Math.max(0,fertility*.18*efficiency*(1+farms));
  c.resources.material+=collected;
  c.resources.food+=food;
  w.nutrition[j]=clamp(fertility-food*.018,0,1);
  p.contributions++;p.experience+=.01;
  if(R()<.007)log(w,'harvest',a,city,p.name+' samlade '+(stone?'mineraler':'växtfibrer')+' till samhällets förråd.',
    {material:+collected.toFixed(3),food:+food.toFixed(3)});
}
function exploration(a,c,city,w){
  const p=agent(a),j=w.pos(a.x,a.y);
  const quality=(p.drive.exploration+p.drive.research)*.5;
  const reward=w.nutrition[j]*quality;
  c.resources.food+=reward*.25;c.resources.material+=reward*.21;
  if(city?.observatories&&R()<.05)c.resources.ideas+=Math.min(1,city.observatories*.018);
  if(reward>.055&&R()<.085*quality){p.discoveries++;discoveries++;
   const insight=['näringsmönster','vattenflöde','mineralstruktur','rytmiska signaler','temperaturvariation',
   'optisk variation','ekologisk kretsgång'];
   const label=choose(insight);
   c.research+=.4;c.resources.ideas+=.08;
   log(w,'insight',a,city,p.name+' dokumenterade '+label+'.',
    {field:label,resource:reward});
  }
 }
 function disagreement(a,c,city,w){
  const p=agent(a);
  if(!city||!city.projects?.length)return;
  const ongoing=city.projects.filter(x=>x.status==='active');
  if(!ongoing.length)return;
  const concern=choose(ongoing);
  if(R()<.62*p.drive.creation){
   concern.work+=.12;cooperations++;c.dissent=Math.max(0,(c.dissent||0)-.12);
   log(w,'agreement',a,city,p.name+' samordnade två grupper kring '+concern.title+'.');
  }else{
   disagreements++;p.failures++;c.dissent=(c.dissent||0)+1;
   if(c.dissent>9&&c.members>90&&typeof w.fission==='function'&&R()<.13){
    if(w.fission(c,a))c.dissent=0;
   }
   const reason=choose(['resursbrist','miljöpåverkan','alternativ forskning','social konflikt']);
   log(w,'disagreement',a,city,p.name+' motsatte sig prioriteringen av '+concern.title+'.',
    {project:concern.id,reason});
   // Only an already built council can open a formal case. Without one,
   // this remains an ordinary informal disagreement.
   w.civics?.dispute(w,a,city,concern,reason);
  }
 }
 function maybeFound(a,c,w){
  if(c.bioReadiness<4||c.tech[1]<.16||c.tech[3]<.16)return null;
  if(c.resources.material<6)return null;
  const pressure=c.members/Math.max(1,c.cities.length);
  const expansion=c.cities.length>0;
  if(expansion&&pressure<110)return null;
  if(R()<(expansion?.008:.17)){
   const city=w.foundCity(c,a);
   if(city){const v=city===true?w.cities.at(-1):city;const p=agent(a);
    p.homeCity=v.id;log(w,'founding',a,v,p.name+' organiserade grundandet av '+v.name+'.');
    return v}
  }
  return null;
 }
 function chooseAction(a,c,city){
  const p=agent(a),resources=c.resources,energy=a.energy||.6;
  const scores=[
   {name:'study',score:p.drive.research*.8+(city?.library||0)*.008+.17+
       (c.tech.filter(v=>v>=.16).length<12?.35:.08)},
   {name:'explore',score:p.drive.exploration*.8+Math.max(0,.5-energy)*.4+.2},
   {name:'harvest',score:.42+Math.max(0,25-resources.material)*.085+
     p.drive.exploration*.2+((city?.stock?.material||0)<1&&
     city?.projects?.some(z=>z.status==='active')?.72:0)},
   {name:'design',score:p.drive.invention*.65+p.drive.creation*.2+.12+
    ((city?.projects||[]).filter(x=>x.status==='active').length<3 ? .56:
     ((city?.projects||[]).filter(x=>x.status==='active').length>=12?-2:-.20))},
 {name:'work',score:p.drive.creation*.8+p.drive.cooperation*.15+
   ((city?.projects||[]).some(x=>x.status==='active')?
       (Number(city?.stock?.material||0)>.08?1.18:-.45):0)+
    Math.min(.35,Math.max(0,(city?.stock?.material||0))*.045)},
   {name:'teach',score:p.drive.cooperation*.85+.1},
   {name:'debate',score:p.drive.cooperation*.22+p.drive.invention*.15+
      ((city?.projects||[]).some(z=>z.status==='active')?.27:0)+
      (resources.material<8?.35:0)+(p.beliefs===1?.1:0)}
  ];
  // Work is not automatic: tradeoffs, temperament, accumulated experience and
  // ecology determine the action selected by a specific individual.
  for(const x of scores){
    x.score+=R()*.43;
    if(x.name===p.lastChoice)x.score+=.16; // ongoing plans persist
    if(x.name==='teach'&&p.social.size>1)x.score+=.12;
    if(x.name==='work'&&p.lastProject&&city?.projects?.some(q=>q.id===p.lastProject&&q.status==='active'))x.score+=.25;
    if(x.name==='study'&&p.memory.some(e=>e.type==='breakthrough'))x.score+=.12;
  }
  for(const x of scores){
   x.score+=Math.min(.34,(p.vocation?.[x.name]||0)*.008);
   if(x.name==='work'&&(city?.jobs||0)>0)x.score+=.12;
 }
 if(!city){for(const x of scores)if(x.name==='work'||x.name==='design')x.score=0;}
  scores.sort((a,b)=>b.score-a.score);
  return scores[0].name;
 }
 function step(w,iterations=30){
  const n=w.agents.length;
  if(!n)return;
  for(let i=0;i<iterations;i++){
   const pool=Array.isArray(w.citizenIds)?w.citizenIds:w.livingIds;
   if(Array.isArray(w.citizenIds)&&!pool.length)return;
   const id=pool?.length?pool[Math.floor(R()*pool.length)]:1+Math.floor(R()*n);
   const a=w.agents[id-1];
   if(!a||a.alive===false||(a.lifeKind&&a.lifeKind!=='human')||a.age<14||a.deliveryId||a.industryJobId||a.tradeJobId)continue;
   const c=w.clans[a.clan];if(!c)continue;
   const p=agent(a);
   if(!c.socialRoster)c.socialRoster=[];
   if(!c.socialRoster.includes(a.id)){c.socialRoster.push(a.id);if(c.socialRoster.length>80)c.socialRoster.shift();}
   let city=findCity(a,w);
   if(!city)city=maybeFound(a,c,w);
   else if(p.drive.exploration>.58&&R()<.028)city=maybeFound(a,c,w)||city;
   const action=chooseAction(a,c,city);p.goal=action;p.lastChoice=action;decisions++;
   p.actionsPerformed??={};p.vocation??={};
   p.actionsPerformed[action]=(p.actionsPerformed[action]||0)+1;
   p.vocation[action]=Math.min(200,(p.vocation[action]||0)+.025);
   const most=Object.entries(p.actionsPerformed).sort((a,b)=>b[1]-a[1])[0];
   if(most&&most[1]>=6)p.profession=WORKS[most[0]]||p.profession;
   p.workplace=city?.id||null;
   w.life?.work(a,action,p,city,w.step,w);
   w.culture?.recordAction(a,action,city,w);
   w.civics?.work(a,action,city,p,w);
   switch(action){
    case 'study':study(a,c,city,w);break;
    case 'explore':exploration(a,c,city,w);break;
    case 'harvest':harvesting(a,c,city,w);break;
    case 'design':brainstorm(a,c,city,w);break;
    case 'work':if(city)labor(a,c,city,w);break;
    case 'teach':teach(a,c,city,w);break;
    case 'debate':if(R()<.28)disagreement(a,c,city,w);break;
   }
   if(c.tech[0]>=.16&&R()<.002&&city)log(w,'communication',a,city,p.name+' föreslog en ny signal för lokal samordning.');
  }
 }
 function citizen(a){const p=agent(a);return{id:a.id,name:p.name,role:p.temperament,
  profession:p.profession||'ospecialiserad',workplace:p.workplace||null,
  experienceByTask:{...(p.vocation||{})},
  aspiration:p.goal,clan:a.clan,gen:a.gen,energy:+(a.energy||0).toFixed(2),
  interests:Object.entries(p.drive).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]),
  skill:Array.from(p.skill).map(x=>+x.toFixed(2)),knowledge:p.discoveries,
  experience:+p.experience.toFixed(2),built:p.contributions,teaching:p.teaching,
  memory:p.memory,relationships:[...p.social].slice(-5)};
 }
 function view(city,w){
  if(!city)return null;
  const c=w.clans[city.clan];
  const agents=[];
  if(city.activity){
   const ids=[...new Set(city.activity.map(x=>x.actor).filter(Boolean))].slice(0,25);
   for(const id of ids){const a=w.agents[id-1];if(a&&a.alive!==false&&a.clan===c.id)agents.push(citizen(a));}
  }
  const active=(city.projects||[]).filter(p=>p.status==='active');
  // This is a descriptive classification based on existing capabilities,
  // not a hidden unlock or automatic progression timer.
  let era='Tidigt samhälle';
  if((city.councils||0)>0&&(city.exchange||city.markets||0)>0)era='Organiserad handelsstad';
  if((city.library||0)>0&&(city.observatories||0)>0)era='Vetenskapligt samhälle';
  if((city.factories||0)>0&&(city.power||0)>0)era='Industriell kultur';
  if((city.shipyards||0)>0&&c.tech[15]>.3)era='Experimentell farkostkultur';
  return{id:city.id,name:city.name,level:city.level,era,clan:city.clan,
   x:city.x,y:city.y,hue:c.hue,clanName:c.name,people:c.members,
   resources:{...c.resources},inventory:{...(city.stock||{material:0,food:0})},
   tech:Array.from(c.tech).map(v=>+v.toFixed(3)),
   assets:(city.assets||[]).slice(-320),assetsTotal:(city.assets||[]).length,
   active:active.slice(0,12).map(p=>({...p,
     progress:clamp((p.work||0)/Math.max(.01,p.required||1),0,1),
     stage:p.stage||BUILD_STAGES[Math.min(BUILD_STAGES.length-1,
      Math.floor((p.work||0)/Math.max(.01,p.required||1)*BUILD_STAGES.length))]})),
    recent:(city.activity||[]).slice(0,24),
   citizens:agents,zones:{...(city.districtCounts||{})},jobs:city.jobs||0,
   streets:(city.localRoads||[]).slice(-80),homes:city.homes||0,farms:city.farms||0,
   workshops:city.workshops||0,library:city.library||0,power:city.power||0,
   observatories:city.observatories||0,artifacts:c.inventions.length,researchIdeas:(c.researchTree||[]).slice(-12).reverse()};
 }
 function summary(){
  return{actions,discoveries,constructed,researchSuccesses,cooperations,
   disagreements,ideas,decisions,personalKnowledge,totalProjects,
   recent:records.slice(0,24)};
 }
 function snapshot(){return{actions,records,discoveries,constructed,researchSuccesses,
  cooperations,disagreements,ideas,decisions,personalKnowledge,totalProjects};}
 function restore(s){
  if(!s)return;
  actions=s.actions||0;records=s.records||[];discoveries=s.discoveries||0;
  constructed=s.constructed||0;researchSuccesses=s.researchSuccesses||0;
  cooperations=s.cooperations||0;disagreements=s.disagreements||0;
  ideas=s.ideas||0;decisions=s.decisions||0;
  personalKnowledge=s.personalKnowledge||0;totalProjects=s.totalProjects||0;
 }
 function reset(){restore({});}
 return{step,view,summary,agent,citizen,snapshot,restore,reset};
}
root.V9Society={create};
})(typeof self!=='undefined'?self:globalThis);