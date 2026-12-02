/* KOSMOSSCAN LIFE ENGINE V6 — emergent societies experiment.
   One unique state per organism. No deaths/archives. Social systems on their
   own clock; reproduction low and resource-dependent; inventions and words
   generated from causal combinations. NOT a model of real biological history.
*/
'use strict';
importScripts('./life-architecture-v18.js','./life-genetics-v7.js','./life-technology-v7.js','./life-society-v9.js','./life-taxonomy-v12.js','./life-emergence-v11.js','./life-economy-v12.js','./life-economy-v15.js','./life-demography-v15.js','./life-mobility-v15.js','./life-culture-v15.js','./life-households-v15.js','./life-navigation-v16.js','./life-biodiversity-v17.js','./life-v14.js','./civics-v14.js');
const G7=V7Genetics.create(rand),T7=V7Technology.create(rand),S9=V9Society.create(rand),E11=V11Emergence.create(rand,G7,V12Taxonomy),E12=V12Economy.create(rand),E15=V15Economy.create(rand);
const V7_VERSION='18.0.0';
let L14=V14Lives.create(1),C14=V14Civics.create(),D15=V15Demography.create(1),M15=V15Mobility.create(rand),C15=V15Culture.create(rand),H15=V15Households.create();
let v11Context=null,NV16=null,humanFounderGenome=null,lastFoundHuman=0;
let rateFactor=1,biologyFactor=1,mutationEnabled=true,learningEnabled=true,cultureEnabled=true;
let biologicalCycles=0,sexualBirths=0,clonalBirths=0,lineageBranches=0,bodyComplexity=1;
let trophicInteractions=0,predationInteractions=0,mutualisticInteractions=0,viabilitySelections=0;
let maxGeneticParts=0,rewardImprovement=0,learningTrials=0,lastBenchmark=null,signalsShared=0,signalSuccess=0;
let ancestry=[],saves=0,environmentChanges=0,benchmarks={trained:0,control:0,improvement:0};
let failedPrototypes=0,failedExperiments=[];
let temperature,water,sunlight;
let dynamicCycle=0;
let camera={x:140,y:65,zoom:4},birthMarks=[],culturesFounded=0,architectureEvents=0,bodyEvents=0;
let selectedSociety=0;

const W=180,H=112,SIZE=W*H,TAU=Math.PI*2;
let followedOrganism=0;
temperature=new Float32Array(SIZE);water=new Float32Array(SIZE);sunlight=new Float32Array(SIZE);
const SYL=['ka','ri','ve','nu','sha','to','mi','la','zor','el','ai','um','ith','ra','vo','sen','ki','dra','no','ul','yx','en','ta','or'];
const WORDS=['vi','kunskap','föda','bygga','plats','samarbete','ljus','rörelse','energi','material','himmel','minne','tid','förändring','signal','handel','fara','verktyg','vatten','väg','forska','färdas','bevara','lära'];
const DOMAINS=['Signaler','Samarbete','Verktyg','Skydd','Odling','Symboler','Handel','Organisation','Material','Energi','Optik','Beräkning','Astronomi','Navigation','Automation','Framdrift'];
const COMPONENTS=['fibrer','sten','metall','ljus','värme','vind','vatten','rörelse','signal','minne','mönster','struktur','magnetism','tryck','cykel','kristall','våg','väv','stjärnor','ekon','friktion','fält'];
const EFFECTS=['lagring','mätning','överföring','styrning','förstärkning','omvandling','skydd','navigering','framdrift','produktion','samordning','observation','beräkning','balans'];
const seedClanNames=['Kairen','Oshari','Veyru','Nolai','Toshin','Evrana','Yxora','Miren','Ulven','Zurai','Kael'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let rng=1,seed=1,id=0,agents=[],clans=[],cities=[],messages=[],inventions=[],milestones=[],flights=[];
let nutrition=new Float32Array(SIZE),signal=new Float32Array(SIZE),terrain=new Uint8Array(SIZE),occupancy=new Int32Array(SIZE);
let nextAgent=new Int32Array(512);
let birthCredit=0,cycle=null,step=0,last=0,lastFrame=0,lastStats=0,clock=0,paused=true,live=false,rate=0,rateBorn=0,lastRateAt=0;
let teaching=0,skillsFound=0,transmissions=0,sentences=0,innovations=0,buildings=0,roadCount=0;
let maxCells=1,maxBrain=3,maxGen=0,underlyingTicks=0,individualUpdates=0,updateWindow=0,updatesPerSecond=0;
let socialSpeed=1,socialEffort=1,extraPlanetary=0;
// Time acceleration is a TARGET for actual biological and civic work.
// Worker slices stop at a measured CPU budget; unfulfilled work is never
// represented as performed. Rendering stays bound to real elapsed time.
let timeScale=1,virtualDebt=0,achievedScale=1,actualCycleRate=0;
let speedSampleClock=0,speedSampleCycles=0;
const SIM_QUANTUM=24,MAX_TURBO_TICKS=2048,TURBO_WORK_BUDGET=10;
function rand(){let x=rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;rng=x|0;return(x>>>0)/4294967296;}
function between(a,b){return a+(b-a)*rand();}
function pick(a){return a[(rand()*a.length)|0];}
function mod(n,m){return(n%m+m)%m;}
function pos(x,y){return mod(y|0,H)*W+mod(x|0,W);}
function bit(k){return 1<<k;}
function bits(mask){let n=0;while(mask){mask&=mask-1;n++;}return n;}
function lexeme(){return pick(SYL)+pick(SYL)+(rand()<.3?pick(SYL):'');}
function inheritBrain(source){const n=source||Array.from({length:3},()=>Array.from({length:6},()=>between(-1,1)));const b=n.map(row=>row.map(w=>clamp(w+(rand()<.14?between(-.16,.16):0),-3,3)));if(b.length<22&&rand()<.04)b.push(Array.from({length:6},()=>between(-1,1)));return b;}
function soil(x,y){const j=pos(x,y);return terrain[j]===0?.2:terrain[j]===1?.8:terrain[j]===2?.5:.6;}
function addEvent(kind,description,clan=-1){
 milestones.unshift({tick:step,kind,description,clan});if(milestones.length>40)milestones.length=40;
}
function createClan(i){
 const ang=i*TAU/11+.28,cx=W*.5+Math.cos(ang)*W*.34,cy=H*.5+Math.sin(ang)*H*.30;
 const lex=WORDS.map(()=>lexeme());const dialect=(rand()*6)|0;
 return{id:i,name:seedClanNames[i],x:cx,y:cy,hue:(i*360/11+between(-12,12)+360)%360,
 members:0,language:lex,dialect,grammar:0,knowledge:0,tech:new Float32Array(DOMAINS.length),
 inventions:[],cities:[],resources:{food:40,material:12,power:4,ideas:0},
 research:0,social:.2,trust:.2,languageAge:0,space:0,launches:0,discovery:0,lastMessage:0,
 innovationSeed:rand(),worldview:(rand()*4)|0,era:0,inventionKeys:new Set(),
 signals:new Map(),signalAttempts:0,signalRewards:0,culturalLearning:0,bioReadiness:0,educated:0,
 parentCulture:-1,architectureStyle:(rand()*8)|0};
}
function grammar(clan,words){
 const w=words.map(k=>clan.language[clamp(k|0,0,WORDS.length-1)]);
 if(clan.grammar===0)return w.join(' ');
 if(clan.grammar===1)return w.slice().reverse().join(' ');
 if(clan.grammar===2)return w.slice(1).concat(w[0]).join('-');
 if(clan.grammar===3)return w.map((x,i)=>i%2?x+'na':x).join(' ');
 if(clan.grammar===4)return w.map((x,i)=>i===1?'o'+x:x).join('.');
 return w.join(' • ');
}
function speech(clan,purpose,meaning,words,context={}){
 if(messages.length>=160)messages.pop();
 let said=grammar(clan,words);
 if(clan.languageAge>3&&rand()<.2){const p=(rand()*clan.language.length)|0;clan.language[p]=lexeme();}
 const m={id:++sentences,tick:step,clan:clan.id,clanName:clan.name,city:clan.cities[0]??null,
 text:said,meaning,purpose,...context};
 messages.unshift(m);
 clan.lastMessage=step;
 return m;
}
function organism(parent=null,clan=null,mate=null,seedRole=null){
 const c=parent?clans[parent.clan]:clan||pick(clans);
 const blueprint=seedRole&&typeof seedRole==='object'?seedRole:null;
 const lifeKind=parent?.lifeKind||blueprint?.lifeKind||seedRole||null;
 const g=parent?{...parent.g,brain:inheritBrain(parent.g.brain)}:
 {hue:mod(c.hue+between(-40,40),360),form:0,
 size:between(.4,1.2),limbs:rand(),cells:1,energyNeed:between(.002,.007),
 speed:between(.2,1),empathy:between(.3,.8),curiosity:between(.3,1),
 speech:between(.2,.75),inventiveness:between(.2,.8),brain:inheritBrain()};
 if(parent){
   if(mate){g.brain=g.brain.map((row,i)=>rand()<.5&&mate.g.brain[i]?
    mate.g.brain[i].map((v,j)=>clamp((v+row[j])*.5+between(-.08,.08),-3,3)):row);}
   for(const k of ['hue','size','limbs','empathy','curiosity','speech','inventiveness','speed']){
    if(mutationEnabled&&rand()<.26)g[k]=k==='hue'?mod(g[k]+between(-35,35),360):clamp(g[k]+between(-.19,.19),0,1.9);
   }
 }
 g.bio=parent?mutationEnabled?G7.child(parent.g.bio,mate?.g.bio):parent.g.bio:G7.founder(g.hue);
 if(!parent&&lifeKind==='human'&&humanFounderGenome){
  g.bio=JSON.parse(JSON.stringify(humanFounderGenome));
  g.bio.pigment=mod(g.bio.pigment+between(-24,24),360);
  g.bio.anatomy.face=clamp(g.bio.anatomy.face+between(-.12,.12),.2,1);
 }
 if(!parent&&lifeKind){
  // Explicit heritable seeded Earth-analogue ecology, not fabricated evolution.
  const genes={human:['motor','joint','grip','eye','nerve','muscle'],
   cow:['joint','muscle','digest','eye','storage','vascular'],
   fish:['fin','gill','fin','muscle','eye','float'],
   bird:['feather','sail','muscle','eye','nerve','joint'],
   plant:['root','photosynth','stomata','branch','vascular','filter']}[lifeKind]||
   (blueprint?.habitat==='rooted'?['root','photosynth','branch','vascular','filter','stomata']:
    blueprint?.habitat==='water'?['fin','gill','membrane','eye','filter','float']:
    blueprint?.habitat==='air'?['feather','muscle','sail','eye','nerve','joint']:
    ['joint','muscle','eye','digest','nerve','vascular']);
  for(let i=0;i<genes.length;i++){
   const gene=g.bio.development[(i+1)%g.bio.development.length];
   gene.kind=genes[i];gene.on=.96;gene.promoter=1.13;gene.repeat=2;
  }
  g.bio.bilateral=lifeKind!=='plant';g.bio.radial=lifeKind==='plant';
  const anatomy={human:{posture:.95,limbPairs:2,tail:0,digits:5,face:.91,head:.91},
   cow:{posture:.22,limbPairs:2,tail:.53,fur:.70,length:1.28},
   fish:{posture:.1,limbPairs:1,tail:.93,scales:.95,length:1.20},
   bird:{posture:.71,limbPairs:2,feathers:.98,tail:.72},
   plant:{posture:.1,limbPairs:1,tail:0}}[lifeKind]||{};
  g.bio.anatomy={...g.bio.anatomy,...anatomy};
  if(blueprint){
   const kind=blueprint.bodyPlan,variation=blueprint.variant||0;
   g.bio.pigment=blueprint.pigment;
   g.bio.anatomy={...g.bio.anatomy,
    posture:kind==='arthropod'?.12:kind==='bird'||kind==='bat'?.70:kind==='flora'?.06:kind==='hunter'?.24:.35,
    limbPairs:kind==='arthropod'?3+(variation%3):kind==='flora'?1:2,
    tail:kind==='fish'||kind==='hunter'?.8:.25,
    feathers:kind==='bird'||kind==='bat'?.91:.12,
    scales:kind==='fish'?.88:.21,
    fur:kind==='hunter'||kind==='herbivore'?.77:.18};
   g.bio.moistureOpt=blueprint.habitat==='water'?.82:blueprint.habitat==='rooted'?.62:.44;
   g.bio.temperatureOpt=clamp(.24+(variation%11)*.047,.18,.88);
   g.bio.reproduction=variation%3===0?'facultative':'clonal';g.bio.mating=.89;
  }
  if(lifeKind==='human'){
   g.bio.reproduction='facultative';g.bio.mating=.96;g.bio.latency=12;
   if(!humanFounderGenome)humanFounderGenome=JSON.parse(JSON.stringify(g.bio));
  }
 }
 const maturity=parent?.35:0.24;
 const dev=G7.phenotype(g.bio,maturity);
 if(lifeKind==='fish')dev.locomotion='swimmer';
 if(lifeKind==='bird')dev.locomotion='glider';
 if(lifeKind==='plant')dev.locomotion='sessile';
 if(lifeKind==='human'||lifeKind==='cow')dev.locomotion='walker';
 if(blueprint)dev.locomotion=blueprint.habitat==='water'?'swimmer':blueprint.habitat==='air'?'glider':
  blueprint.habitat==='rooted'?'sessile':'walker';
 g.hue=g.bio.pigment;g.cells=Math.min(256,dev.segments);g.form=dev.segments%6;
 g.limbs=dev.appendages;g.size=.45+dev.segments*.026;
 maxCells=Math.max(maxCells,g.cells);
 maxBrain=Math.max(maxBrain,g.brain.length);
 maxGeneticParts=Math.max(maxGeneticParts,g.bio.development.length);
 bodyComplexity=Math.max(bodyComplexity,dev.score);
 const originX=blueprint?.x??parent?.x??c.x,originY=blueprint?.y??parent?.y??c.y;
 const spread=blueprint?1.1:parent?1.8:lifeKind==='human'?8.5:5;
 const x=mod(originX+between(-spread,spread),W),y=mod(originY+between(-spread,spread),H);
 const nextID=id+1;
 const sex=parent?(rand()<.5?'female':'male'):(nextID%2?'female':'male');
 const root=parent?.lineage??nextID;
 let lineage=root;
 if(parent&&mutationEnabled&&G7.distance(parent.g.bio,g.bio)>.51){
  lineage=nextID;lineageBranches++;
  if(ancestry.length<10000)ancestry.push({id:nextID,parent:parent.id,step,gen:parent.gen+1,kind:'branch'});
 }
 const a={id:++id,clan:c.id,x,y,angle:between(0,TAU),g,maturity,body:dev.functions,
  lifeKind,sex,ecoHabitat:parent?.ecoHabitat||blueprint?.habitat||null,
  bodyPlan:parent?.bodyPlan||blueprint?.bodyPlan||null,
  catalogSpeciesId:parent?.catalogSpeciesId||blueprint?.id||null,
  speciesLabel:parent?.speciesLabel||blueprint?.name||null,
  homeX:x,homeY:y,activity:'habitat',
  trophic:dev.trophic,locomotion:dev.locomotion,
  bodyScore:dev.score,lineage,parents:parent?[parent.id,mate?.id||null]:[],root,
  gen:parent?parent.gen+1:0,age:0,energy:parent?.8:between(.6,1.2),xp:0,fitness:0,
  network:new Float32Array(g.brain.length),memory:new Float32Array(4),
  learning:{prediction:0,previous:0,success:0,actions:0,benchmark:0},
  known:parent?parent.known:0,role:(rand()*5)|0,
  attachments:0,production:0,language:0,intent:0,spoken:0};
 if(NV16){NV16.relocate(a);a.homeX=a.x;a.homeY=a.y;}
 agents.push(a);D15.register(a,step);c.members++;maxGen=Math.max(maxGen,a.gen);
 E11.register(a,parent,step);
 L14.birth(a,parent,mate,step,cities);
 C15.birth(a,parent);
 H15.born(a,parent,mate,{step,life:L14,cities,agents});
 if(parent){
  if(dev.geneticComplexity>(parent.g.bio?.development.length||0))bodyEvents++;
  birthMarks.push({x:a.x,y:a.y,at:clock,id:a.id});
  if(birthMarks.length>50)birthMarks.shift();
 }
 return a;
}
function setup(newSeed){
 rng=(newSeed||123456789)|0;seed=newSeed>>>0;id=0;step=0;clock=0;
 humanFounderGenome=null;lastFoundHuman=0;
 L14=V14Lives.create(seed);C14=V14Civics.create();D15=V15Demography.create(seed);D15.init(seed);M15=V15Mobility.create(rand);C15=V15Culture.create(rand);H15=V15Households.create();
 messages=[];inventions=[];milestones=[];flights=[];clans=[];cities=[];agents=[];socialSpeed=1;extraPlanetary=0;
 timeScale=1;virtualDebt=0;achievedScale=1;actualCycleRate=0;speedSampleClock=0;speedSampleCycles=0;
 sexualBirths=0;clonalBirths=0;lineageBranches=0;bodyComplexity=1;maxGeneticParts=0;
 rewardImprovement=0;learningTrials=0;lastBenchmark=null;signalsShared=0;signalSuccess=0;
 trophicInteractions=0;predationInteractions=0;mutualisticInteractions=0;viabilitySelections=0;
 ancestry=[];saves=0;environmentChanges=0;benchmarks={trained:0,control:0,improvement:0};biologicalCycles=0;dynamicCycle=0;
 failedPrototypes=0;failedExperiments=[];
 camera={x:140,y:65,zoom:4};followedOrganism=0;birthMarks=[];culturesFounded=0;architectureEvents=0;bodyEvents=0;
 selectedSociety=0;S9.reset();E11.restore(null,{agents:[],step:0});E12.restore(null);
 nextAgent=new Int32Array(512);occupancy.fill(-1);nutrition.fill(0);signal.fill(0);
 teaching=0;skillsFound=0;transmissions=0;sentences=0;innovations=0;buildings=0;roadCount=0;
 maxCells=1;maxBrain=3;maxGen=0;individualUpdates=0;updatesPerSecond=0;updateWindow=0;
 birthCredit=0;cycle=null;last=0;lastFrame=0;lastStats=0;lastRateAt=0;rate=0;rateBorn=0;
 rateFactor=1;biologyFactor=1;mutationEnabled=true;learningEnabled=true;cultureEnabled=true;
 for(let i=0;i<SIZE;i++){
   const x=i%W,y=(i/W)|0;
   const field=Math.sin(x*.069+seed*.00000007)*.39+Math.cos(y*.083)*.28+
    Math.sin((x+y)*.039)*.19+Math.sin(x*.15-y*.12)*.17;
   terrain[i]=field<-.38?0:field<.05?1:field<.35?2:3;
   nutrition[i]=between(.28,.58)*soil(x,y);
   temperature[i]=clamp(.5+.4*Math.sin((y/H)*Math.PI*2)+field*.1,.02,.98);
   water[i]=clamp(.5+field*.7+.2*Math.cos(x*.11),0,1);
   sunlight[i]=clamp(.5+.5*Math.cos(y/H*Math.PI*2),.08,1);
 }
 NV16=V16Movement.create({W,H,terrain,nutrition,cities,roads:()=>E11.roadLinks()});
 v11Context={W,H,pos,nutrition,terrain,water,clans,cities,agents,navigation:NV16,step:0,
  life:L14,civics:C14,livingIds:D15.activeIds(),cityNear:a=>E11.cityNear(a,v11Context)};
 E15.setup({terrain,water,temperature});
 for(let i=0;i<11;i++)clans.push(createClan(i));
 const ecotypes=['human','cow','fish','bird','plant'];
 for(let i=0;i<125;i++)organism(null,clans[i%11],null,ecotypes[i%ecotypes.length]);
 for(let i=0;i<140;i++)organism(null,clans[i%11],null,'human');
 for(const entry of KosmosBiodiversityV17.catalog())
  organism(null,clans[(entry.id*7)%clans.length],null,entry);
 addEvent('start','1 024 nya ärftliga simulerade arter från 32 biologiska familjer samt utspridda mänskliga samhällsgrundare.');
}
function eligibleParent(){
 let choice=null,score=-Infinity;
 for(let j=0;j<12;j++){
  const a=D15.pick(agents,rand);
  if(!a||a.age<a.g.bio.latency||a.age>=a.lifeSpan*.89||
   a.energy<.34||step<(a.nextBirthStep||0))continue;
  // Darwinian differential reproductive success while every agent persists.
  const j=pos(a.x,a.y),g=a.g.bio||{};
  const thermal=clamp(1-Math.abs(temperature[j]-(g.temperatureOpt??.5))*.95,.18,1);
  const hydration=clamp(1-Math.abs(water[j]-(g.moistureOpt??.5))*.65,.22,1);
  const viability=thermal*hydration*(1+(a.body?.photosynthesis||0)*sunlight[j]*.07);
  const val=a.energy*.8+clamp(a.fitness*130,0,1.1)*.39+a.xp*.12+
   viability*.66+(a.body.forage||.2)*.12+(a.body.armor||0)*.05-
   (a.body.cost||.2)*.12+(a.body.symbiosis||0)*.04+rand()*.10;
  if(val>score){score=val;choice=a;}
  viabilitySelections++;
 }
 return choice;
}
function pickMate(parent){
 if(parent.g.bio.reproduction==='clonal'||rand()>parent.g.bio.mating)return null;
 // Real geographic reproductive isolation: a distant creature cannot
 // participate in mating simply because it shares a genome. Dense habitats
 // create more encounters than sparsely colonized ones.
 const radius=clamp(3+(parent.body.sensing||0)*2,2.4,9);
 let chosen=null,best=-Infinity;
 for(let j=0;j<32;j++){
  const cx=parent.x+between(-radius,radius),cy=parent.y+between(-radius,radius);
  let idx=occupancy[pos(cx,cy)],local=0;
  while(idx>=0&&local++<4){
   const mate=agents[idx];idx=nextAgent[idx];
   if(!mate||mate.alive===false||mate===parent||
     (parent.sex&&mate.sex&&parent.sex===mate.sex)||
     (parent.speciesId&&mate.speciesId&&parent.speciesId!==mate.speciesId)||
     (parent.lifeKind&&mate.lifeKind!==parent.lifeKind)||
     mate.age<mate.g.bio.latency||mate.age>=mate.lifeSpan*.89||
     mate.energy<.33||step<(mate.nextBirthStep||0))continue;
   if(mate.g.bio.reproduction==='clonal')continue;
   const distance=Math.hypot(mate.x-parent.x,mate.y-parent.y);
   if(distance>radius*1.5)continue;
   const divergence=G7.distance(parent.g.bio,mate.g.bio);
   if(divergence>.76)continue;
   const fit=mate.energy*.4+mate.fitness*.25-divergence*.82-
     distance/(radius*4)+rand()*.07;
   if(fit>best){best=fit;chosen=mate;}
  }
 }
 return chosen;
}
function budgetBirths(dt){
 // Every mating creates a genuine litter of 4–5 genetically unique babies.
 // Asexual births create 1–3 offspring. All children join real generations.
 // Rate is target reproductive EVENTS/second, not fabricated population.
 const liveCount=D15.count();
 // Reproductive opportunities grow as settlements and family cohorts
 // become established. A density soft-limit prevents unbounded mobile
 // memory pressure without deleting any existing individual or inventing
 // deaths. More genuine births than deaths remains possible beyond 100k.
 const replacementMomentum=1+Math.min(1.05,
  Math.sqrt(Math.max(0,liveCount-500)/10000)*.36);
 const pressure=liveCount>115000?clamp(115000/liveCount,.40,1):1;
 birthCredit+=Math.min(dt,450)*10.5*rateFactor*
  pressure*replacementMomentum/1000;
 const attempts=Math.min(14,Math.floor(birthCredit));
 let attempted=0;
 for(let j=0;j<attempts;j++){
  attempted++;
  const parent=eligibleParent();
  if(!parent)continue;
  const mate=pickMate(parent);
  const litter=mate?4+((rand()*2)|0):1+((rand()*3)|0);
  const totalCost=.12+litter*(.046+(parent.body.cost||.1)*.004);
  if(parent.energy<totalCost+.14)continue;
  if(mate&&mate.energy<.20+litter*.015)continue;
  parent.energy=Math.max(.08,parent.energy-totalCost*.72);
  if(mate)mate.energy=Math.max(.08,mate.energy-totalCost*.43);
  const earliest=step+3+((rand()*6)|0);
  parent.nextBirthStep=earliest;
  if(mate)mate.nextBirthStep=earliest;
  for(let child=0;child<litter;child++){
   const newborn=organism(parent,null,mate);
   newborn.litterSize=litter;newborn.litterOrder=child+1;
   if(mate)sexualBirths++;else clonalBirths++;
   rateBorn++;
  }
 }
 birthCredit=Math.min(40,Math.max(0,birthCredit-attempted));
}
function buildSpatial(){
 if(nextAgent.length<agents.length)nextAgent=new Int32Array(Math.ceil(agents.length*1.3));
 occupancy.fill(-1);
 for(const id of D15.activeIds()){
  const i=id-1,a=agents[i],p=pos(a.x,a.y);
  nextAgent[i]=occupancy[p];occupancy[p]=i;
 }
}
function near(a){
 const j=pos(a.x+between(-3,3),a.y+between(-3,3));
 let idx=occupancy[j],tries=0;
 while(idx>=0&&tries++<5){const n=agents[idx];if(n!==a&&n?.alive!==false)return n;idx=nextAgent[idx]}
 return null;
}
function shapeThought(a,n,food){
 let out=0,last=0,thought=a.network,brain=a.g.brain;
 const stim=[food,(n?.g.empathy||0),signal[pos(a.x,a.y)],a.memory[0],a.energy,a.g.curiosity];
 for(let i=0;i<brain.length;i++){
  const node=brain[i];let v=node[0]*stim[0]+node[1]*stim[1]+node[2]*stim[2]+node[3]*stim[3]+node[4]*thought[i]+node[5]*last;
  const val=Math.tanh(v);thought[i]=thought[i]*.78+val*.22;last=thought[i];out+=i%2?thought[i]:-thought[i];
  if(learningEnabled&&(step+i)%4===0){
   const reward=clamp(food-a.memory[2],-.3,.3);
   node[0]=clamp(node[0]+.0015*a.g.bio.plasticity*reward*val,-2,2);
   node[4]=clamp(node[4]+.0006*a.g.bio.plasticity*reward*thought[i],-2,2);
  }
 }
 a.memory[2]=food;
 return Math.tanh(out/(1+brain.length*.4));
}
function cycleStart(){
 buildSpatial();const ids=D15.activeIds().slice();cycle={index:0,total:ids.length,ids};
 // V16 solar-driven primary production grows with a living food-web demand.
 // Every cell has a climate-defined finite biomass carrying capacity; rates
 // increase through active plant/soil regeneration, never fake energy ledgers.
 const biomassRecovery=clamp(.021+Math.sqrt(D15.count()/25000)*.030,.021,.090);
 // V13 resource-recovery fix: the old modulo condition regenerated
 // only 25% of world cells, silently starving all other ecological regions.
 // Every cell now recovers according to its real sunlight/water/soil niche.
 for(let i=0;i<SIZE;i++){
  const base=soil(i%W,(i/W)|0);
  const primary=clamp(base*(.55+sunlight[i]*.32+water[i]*.26),.05,1);
  const recovery=biomassRecovery*(.43+.57*sunlight[i])*(.55+.45*water[i]);
  nutrition[i]=clamp(nutrition[i]+recovery*(primary-nutrition[i]),0,1);
  signal[i]*=.955;
 }
}
function individualTick(a){
 const j=pos(a.x,a.y),food=nutrition[j],n=near(a);
 const thought=shapeThought(a,n,food);
 a.navTarget=null;a.navRoute=null;a.navTravelMode=null;
 if(v11Context){v11Context.step=step;E11.agentTick(a,v11Context);E12.agentTick(a,v11Context);E15.agentTick(a,v11Context);}
 const envTemp=temperature[j],envWater=water[j];
 const tempOpt=a.body.tempOpt??(.3+(a.g.bio.regulators[0]||.5)*.45);
 const wetOpt=a.body.moistureOpt??.5;
 const niche=clamp(1-Math.abs(envTemp-tempOpt)*.95-
   Math.abs(envWater-wetOpt)*.59+(envWater-.5)*a.body.aquatic*.12,.12,1.5);
 const sensorReach=2.2+a.body.sensing*2.2;
 const angleR=a.angle+.65,angleL=a.angle-.65;
 const l=nutrition[pos(a.x+Math.cos(angleL)*sensorReach,a.y+Math.sin(angleL)*sensorReach)];
 const r=nutrition[pos(a.x+Math.cos(angleR)*sensorReach,a.y+Math.sin(angleR)*sensorReach)];
 a.angle+=(r-l)*.44+thought*.22+between(-.13,.13);
 // Received location information influences real navigation. A signal's
 // usefulness is measured by later resource collection, not by its text.
 if(cultureEnabled&&a.intent&&step-a.spoken<10){
  const tx=a.intent%W,ty=(a.intent/W)|0;
  const dx=tx-a.x,dy=ty-a.y;
  const desired=Math.atan2(dy,dx);
  const difference=Math.atan2(Math.sin(desired-a.angle),Math.cos(desired-a.angle));
  a.angle+=difference*.36*a.g.speech;
 }
 // Anatomy shapes actual movement: aquatic appendages favor wet habitat;
 // rooted and plated organisms trade speed for harvesting or protection.
 const terrainMotion=clamp(1+(a.body.aquatic||0)*(envWater-.4)*.38-
   (a.body.anchoring||0)*.12+(a.body.gliding||0)*(.18-sunlight[j]*.08),.42,1.7);
 const mv=(.26+a.g.speed*.58)*clamp(a.body.motor,.25,1.8)*terrainMotion*
  E11.roadEffect(a)*M15.speedFactor(a)/(1+a.body.armor*.11);
 const actualMotion=NV16?NV16.move(a,{step,clans,cities},mv,n):0;
 const k=pos(a.x,a.y),take=Math.min(nutrition[k],(.0045+a.body.forage*.002)*niche);
 nutrition[k]-=take;
 const cost=a.g.energyNeed+a.body.cost*.0003+a.g.brain.length*.000025+actualMotion*.00004;
 // Light collection is an ecological niche with an energetic cost tradeoff.
 // Bodies with filtering structures can harvest a small amount of local sunlight.
 const filtered=Math.max(0,(a.body.forage||0)-.2);
 const photoGain=sunlight[j]*(filtered*.00065+
  (a.body.photosynthesis||0)*.0031)*Math.max(.15,niche);
 const adapted=take*niche*(.66+a.body.storage*.08)+photoGain;
 let socialGain=0;
 // Persistent food-chain: predator, prey armor, and symbiotic producers.
 if(n&&n!==a){
  const attack=(a.body.predation||0)*(.55+(a.g.bio.loci?.[3]??.5))+
   (a.body.processing||0)*.10;
  const defense=(n.body.armor||0)*.57+(n.body.motor||0)*.12;
  if(attack>.28&&a.energy<n.energy+.85&&rand()<clamp(.035+(attack-defense)*.07,0,.24)){
   const transfer=Math.min(n.energy-.02,clamp((attack-defense)*.0024,0,.008));
   if(transfer>0){n.energy=Math.max(.02,n.energy-transfer);
    socialGain+=transfer*.73;predationInteractions++;trophicInteractions++;}
  }else if((a.body.symbiosis||0)>.16&&
   (n.body.photosynthesis||0)>.15&&a.energy<n.energy&&rand()<.14){
   const transfer=Math.min(.0027,Math.max(0,n.energy-.18));
   n.energy-=transfer;socialGain+=transfer*.92;
   mutualisticInteractions++;trophicInteractions++;
  }
 }
 a.energy=clamp(a.energy+adapted-cost+.0019+socialGain,.01,2.7);
 const netBenefit=adapted+socialGain-cost;
 a.fitness=a.fitness*.988+Math.max(0,netBenefit)*.012;
 const outcome=clamp((adapted-cost)*85,-1,1);
 a.learning.actions++;
 a.learning.success=a.learning.success*.975+Math.max(0,outcome)*.025;
 a.learning.prediction=a.learning.prediction*.97+outcome*.03;
 rewardImprovement+=outcome;learningTrials++;
 a.age++;a.xp+=take*.4;
 a.memory[0]=a.memory[0]*.9+(r-l)*.1;
 a.memory[1]=a.memory[1]*.9+thought*.1;
 if(cultureEnabled&&n&&n.clan===a.clan){
  const c=clans[a.clan];
  if(rand()<.05*a.g.empathy){a.attachments++;c.social=clamp(c.social+.0002,0,1);
   if(rand()<.20){L14.relate(a,n,step,'neighbor-cooperation');C15.contact(a,n,{step,life:L14});}}
  if(rand()<.02*a.g.speech&&c.knowledge&&((c.knowledge&~a.known)!==0)){
   const dif=c.knowledge&~a.known;a.known|=(dif&-dif);teaching++;a.language++;a.xp+=.02;
  }
  if(rand()<.01&&n.known&&!a.known){a.known=n.known;teaching++;}
 }
 const c=clans[a.clan];
 // Civilization's prerequisite is developed organism capabilities, never only elapsed time.
 if(a.age%12===0&&a.g.cells>=2&&a.g.brain.length>=3&&
  (a.lifeKind==='human'||!a.lifeKind)&&a.learning.actions>=12){
  // Human learning and actual lived experience unlock civic coordination.
  c.bioReadiness=Math.min(40,c.bioReadiness+.082*(.65+a.g.curiosity)*
   (Math.min(8,a.g.cells)/3));
  c.educated++;
 }
 if(cultureEnabled&&n&&n.clan===a.clan&&rand()<.021*a.g.speech){
  // A word for a location is useful only if the recipient subsequently finds food.
  const cell=pos(a.x,a.y),key=(cell%17);
  const token=c.language[key]||'';
  const high=nutrition[cell]>.3;
  if(high){
   n.intent=cell;n.spoken=step;signalsShared++;c.signalAttempts++;
   if(signalsShared<20||signalsShared%100===0){
    speech(c,'resursignal','En individ skickade en resursposition som påverkar en annan organisms navigering.',
      [0,2,3,14,5],{speaker:a.id,listener:n.id,position:cell});
   }
   c.signals.set(token,(c.signals.get(token)||0)+1);
  }
 }
 if(a.intent&&step-a.spoken<10&&Math.abs((a.intent%W)-a.x)<2&&Math.abs(((a.intent/W)|0)-a.y)<2&&take>.0015){
  signalSuccess++;c.signalRewards++;a.intent=0;a.xp+=.16;
 }
 if(a.role===0)c.resources.food+=take*.22;
 if(a.role===1)c.resources.material+=take*.17;
 if(a.role===2)c.resources.ideas+=a.g.inventiveness*.0007;
 if(a.role===3)c.resources.power+=take*.008;
 // Somatic growth follows inherited body plan. No genetically uncaused new cells.
 if(a.age%30===0&&a.maturity<1){
  a.maturity=Math.min(1,a.maturity+.085);
  const grown=G7.phenotype(a.g.bio,a.maturity);
  a.body=grown.functions;a.bodyScore=grown.score;a.g.cells=grown.segments;
  a.trophic=grown.trophic;a.locomotion=grown.locomotion;
  // Maturing bodies retain the locomotion of their inherited life form.
  if(a.lifeKind==='fish')a.locomotion='swimmer';
  else if(a.lifeKind==='bird')a.locomotion='glider';
  else if(a.lifeKind==='plant')a.locomotion='sessile';
  else if(a.lifeKind==='human'||a.lifeKind==='cow')a.locomotion='walker';
  maxCells=Math.max(maxCells,grown.segments);
 }
 if(a.age%85===0&&a.g.brain.length<28&&mutationEnabled&&rand()<(.03+.04*a.g.bio.brainGrowth)*a.g.curiosity){
  a.g.brain.push(Array.from({length:6},()=>between(-1,1)));
  const states=new Float32Array(a.g.brain.length);states.set(a.network);a.network=states;
  maxBrain=Math.max(maxBrain,a.g.brain.length);
 }
 if(a.age%70===0&&rand()<.11){a.role=(a.role+1+((rand()*4)|0))%5;}
 D15.tick(a,{agents,clans,cities,step,life:L14,emergence:E11,trade:E12,industry:E15,mobility:M15,culture:C15,households:H15});
}
function stepIndividuals(){
 if(!cycle)cycleStart();
 const start=performance.now();
 let done=0;
 while(cycle.index<cycle.total){
  const actor=agents[cycle.ids[cycle.index++]-1];
  if(actor?.alive!==false){individualTick(actor);done++;individualUpdates++;updateWindow++;}
  if((done&63)===0&&performance.now()-start>7)break;
 }
 if(cycle.index>=cycle.total){
  cycle=null;step++;biologicalCycles++;
  if(step%150===0){
   dynamicCycle++;
   const x=(dynamicCycle*29+seed%W)%W,y=(dynamicCycle*17+seed%H)%H;
   const cell=pos(x,y);
   temperature[cell]=clamp(temperature[cell]+between(-.2,.2),0,1);
   water[cell]=clamp(water[cell]+between(-.22,.22),0,1);
   nutrition[cell]=clamp(nutrition[cell]+.32,0,1);
   environmentChanges++;
  }
  if(step%180===0){
   lastBenchmark=G7.evaluateForage(.25+Math.min(.65,(agents.at(-1)?.g.bio.plasticity||.4)),seed^step);
   benchmarks=lastBenchmark;
  }
 }
}
function gainSkill(c,k){
 const t=c.tech,threshold=k<5?0.18:k<9?0.33:k<13?0.50:0.68;
 if(t[k]>=threshold)return false;
 // Actual prerequisite dependencies, not a preprogrammed era triggered by timer.
 const req=[
 [],[0],[0],[1,2],[2,3],[0,1],[1,3],[5,6],[2,3],[4,8],
 [8,9],[5,7,9],[10,11],[12,11],[11,13],[9,13,14]
 ];
 if(req[k].some(j=>t[j]<.16))return false;
 t[k]=Math.min(1,t[k]+.06+rand()*.06);
 if(t[k]>=threshold){
  c.knowledge|=bit(k);skillsFound++;c.discovery++;
  const conceptToken=(k+2)%WORDS.length;
  speech(c,'upptäckt',c.name+' utvecklade '+DOMAINS[k].toLowerCase()+' genom arbete och delning av idéer.',[0,20,conceptToken,1],{tech:k});
  addEvent('skill',c.name+' utvecklade kunskap inom '+DOMAINS[k]+'.',c.id);
 }
 return true;
}
function cityName(c){return c.name+'-'+pick(['ara','os','en','kal','ima','tor','esh']);}
function foundingSite(c,founder=null){
 for(let j=0;j<32;j++){
  const anchor=founder||(c.cities.length?cities[pick(c.cities)-1]:null);
  const span=founder?12:29;
  const x=mod((anchor?.x??c.x)+between(-span,span),W);
  const y=mod((anchor?.y??c.y)+between(-span*.85,span*.85),H);
  if(founder&&NV16&&!NV16.route(founder,{x,y},'land',false))continue;
  if(terrain[pos(x,y)]===0||nutrition[pos(x,y)]+.3*water[pos(x,y)]<.23)continue;
  if(cities.some(t=>Math.hypot(t.x-x,t.y-y)<7.2))continue;
  return{x,y};
 }
 return null;
}
function foundCity(c,founder=null){
 if(c.tech[1]<.16||c.tech[3]<.16||c.resources.material<6)return false;
 const location=foundingSite(c,founder);if(!location)return false;
 const city={id:cities.length+1,clan:c.id,name:cityName(c),x:location.x,y:location.y,
  level:1,structures:0,homes:0,farms:0,observatories:0,shipyards:0,library:0,
  workshops:0,power:0,roads:0,wealth:2,stored:0,land:1,style:c.architectureStyle,
  projects:[],project:0,inventions:[],messages:[],population:0,founded:step,sky:0,
  founderId:founder?.id||null,founderSpecies:founder?.speciesId||null,
  aquatic:(founder?.body?.aquatic||0)>.6,
  foundingHabitat:terrain[pos(location.x,location.y)],
  districtCounts:{},localRoads:[],jobs:0,registeredPopulation:0,
  assets:[],assetCounts:{},stock:{material:5,food:0}};
 // The founding organism transports five units from the clan's accumulated
  // material inventory to the local city stock. Both ledgers balance.
  c.cities.push(city.id);cities.push(city);c.resources.material-=5;
 if(founder)L14.founded(founder,city,step);
 architectureEvents++;
 speech(c,'grundande',c.name+' grundade bosättningen '+city.name+'. Byggnaderna kräver arbetsinsatser och leveranser.',[0,3,4,5],{city:city.id});
 addEvent('city','NY BOSÄTTNING: '+city.name+' grundades; byggandet återstår.',c.id);
 return true;
}
function expandCity(c){
 if(!c.cities.length){foundCity(c);return;}
 const city=cities[pick(c.cities)-1];
 if(!city||c.resources.material<1.4)return;
 c.resources.material-=1.4;
 let x=rand();
 if(x<.30){city.homes+=1+((rand()*3)|0);city.structures++;city.land+=.035;}
 else if(x<.49){city.workshops++;c.resources.material+=.8;}
 else if(x<.64){city.farms++;c.resources.food+=1.5;nutrition[pos(city.x,city.y)]=clamp(nutrition[pos(city.x,city.y)]+.06,0,1);}
 else if(x<.78){city.library++;c.research+=.4;}
 else if(x<.90){city.power++;c.resources.power+=.9;}
 else if(x<.96){city.observatories++;c.research+=.65;}
 else{
  city.shipyards++;
  const base=c.inventions.length?inventions[pick(c.inventions)-1]:null;
  city.projects.push({id:city.projects.length+1,
    name:'Experiment '+lexeme()+' '+(base?.effect||'nyskaping'),origin:base?.id||null,step});
  city.project++;
 }
 buildings++;architectureEvents++;
 const size=(city.homes||0)+city.structures+city.workshops+city.library+
  city.power+city.farms+city.observatories+city.shipyards+city.project;
 const level=Math.max(1,1+Math.floor(Math.log2(1+size/3)));
 if(level>city.level){city.level=level;
  if(level%2===0)addEvent('city',city.name+' växte till stadsnivå '+level+'.',c.id);}
 if(city.farms&&rand()<.16){
  const p=pos(city.x+between(-2,2),city.y+between(-2,2));
  nutrition[p]=clamp(nutrition[p]+.12,0,1);
 }
 city.wealth+=.3;city.population=Math.floor(c.members/c.cities.length);
}
function developCity(c){expandCity(c);}
function compoundName(c,k1,k2,effect){
 const a=COMPONENTS[k1],b=COMPONENTS[k2],e=EFFECTS[effect];
 return (a.slice(0,Math.min(4,a.length))+b.slice(0,Math.min(5,b.length))+'-'+e).toLowerCase();
}
function invent(c,actor=null){
 if(!c.cities.length||c.resources.material<2.8||c.resources.power<1.0)return;
 const known=[];
 // Technical building blocks arise from both material knowledge and cultural techniques.
 for(let i=0;i<COMPONENTS.length;i++){
  const mapped=[8,8,8,10,9,9,4,15,0,11,11,7,9,9,11,8,10,2,12,0,8,13][i];
  if(c.tech[mapped]>.18)known.push(i);
 }
 if(known.length<2)return;
 let a=pick(known),b=pick(known),effect=(rand()*EFFECTS.length)|0;
 if(a===b)b=known[(known.indexOf(b)+1)%known.length];
 // Complex effects have hard knowledge prerequisites; they are not conjured by random names.
 if(effect===8&&c.tech[15]<.22)return;
 if(effect===12&&c.tech[11]<.20)return;
 if(effect===11&&c.tech[10]<.20)return;
 if(effect===7&&c.tech[13]<.2)return;
 const parents=c.inventions.length>2&&rand()<.62?
   [pick(c.inventions),pick(c.inventions)]:[];
 // Distinct lineages create genuinely new synthesis candidates even after
 // every basic two-part combination has been tried. Hash lookups stay O(1).
 const depth=Math.floor(Math.log2(c.inventions.length+2));
 const fingerprint=[Math.min(a,b),Math.max(a,b),effect,depth,...parents].join(':');
 if(c.inventionKeys.has(fingerprint))return;
 const complexity=1+Math.floor(Math.log2(c.inventions.length+1))+(parents.length?1:0);
 const experimentCost=1.1+complexity*.18;
 if(c.resources.material<experimentCost||c.resources.power<.7+complexity*.08)return;
 // Spend prototype resources before measuring function. Failures do NOT become
 // successful inventions, but the scientific record preserves them.
 const scored=T7.prototype(a,b,effect,
   (c.tech[8]+c.tech[9]+c.tech[11]+c.tech[15])/4,complexity,parents);
 c.resources.material-=experimentCost;
 c.resources.power-=.7+complexity*.08;
 if(!scored.success){
  failedPrototypes++;
  c.research+=.18+scored.score*.3;
  failedExperiments.unshift({tick:step,clan:c.id,parts:[COMPONENTS[a],COMPONENTS[b]],
   effect:EFFECTS[effect],complexity,result:scored});
  if(failedExperiments.length>180)failedExperiments.pop();
  return;
 }
 const inv={id:inventions.length+1,key:fingerprint,clan:c.id,tick:step,test:scored,
  name:compoundName(c,a,b,effect)+(parents.length?' · '+lexeme():''),parts:[COMPONENTS[a],COMPONENTS[b]],effect:EFFECTS[effect],
  inventor:actor?.id||null,inventorName:actor?S9.agent(actor).name:null,
  complexity,parents,uses:0,detail:'Kombination av '+COMPONENTS[a]+' och '+COMPONENTS[b]+' för '+EFFECTS[effect]+'.',
  type:effect===8?'framdrift':effect===10?'koordination':'uppfinning'};
 inventions.push(inv);c.inventions.push(inv.id);c.inventionKeys.add(fingerprint);innovations++;
 if(actor)L14.invented(actor,inv,step);
 const location=cities.find(city=>city.clan===c.id);
 if(location){location.inventions.push(inv.id);if(location.inventions.length>36)location.inventions.shift();}
 speech(c,'uppfinning',c.name+' skapade '+inv.name+' genom att kombinera '+inv.parts.join(' och ')+'.',
  [0,20,2,9,11],{invention:inv.id,city:location?.id||null});
 addEvent('invention',c.name+' skapade '+inv.name+'.',c.id);
 // Each invention contributes a domain-specific, measurable in-simulation benefit.
 if(effect===3||effect===10)c.research+=1+complexity*.18; // control / coordination
 if(effect===9)c.resources.material+=2.8+complexity*.45; // production infrastructure pays back
 if(effect===4||effect===5)c.resources.power+=1.4+complexity*.2;
 if(effect===0)c.resources.food+=2.4;
 if(effect===1||effect===11||effect===12)c.resources.ideas+=.5+complexity*.25;
 inv.uses++;
}
function attemptSpace(c){
 if(c.space>0){
  if(c.space>=1&&c.resources.power>=16&&c.resources.material>=14&&rand()<.015&&flights.length<25){
   // A mature culture may construct more vehicles instead of stopping at one.
   c.space=0;
  }else return;
 }
 const needed=[8,9,11,12,13,14,15]; // metallurgy, energy, computation, astronomy, navigation, autonomy, propulsion
 if(needed.some(k=>c.tech[k]<.30))return;
 if(c.inventions.length<14||!c.cities.some(id=>cities[id-1]?.level>=3))return;
 if(c.resources.power<10||c.resources.material<10)return;
 const good=c.inventions.map(id=>inventions[id-1]).filter(x=>x?.complexity>=3&&x.type==='framdrift');
 if(good.length<1)return;
 c.space=1;c.resources.power-=10;c.resources.material-=10;
 const city=cities[c.cities[0]-1],flight={id:flights.length+1,clan:c.id,name:c.name+'-farkost '+(c.launches+1),
  x:city?.x??c.x,y:city?.y??c.y,progress:0,angle:rand()*TAU,created:step};
 flights.push(flight);c.launches++;
 speech(c,'rymdfart',c.name+' konstruerade '+flight.name+' av framdrift, energi, navigation och automatisering.',
  [0,3,21,10,15],{flight:flight.id,city:city?.id});
 addEvent('space',c.name+' byggde en experimentell rymdfarkost!',c.id);
}
function advanceFlight(){
 for(const f of flights){
  if(f.progress>=1){if(!f.arrived){f.arrived=true;extraPlanetary++;
    const c=clans[f.clan];
    speech(c,'rymdfart',f.name+' nådde sin simulerade utforskningsgräns och skickade tillbaka data.',[0,21,10,14,11],{flight:f.id});
    addEvent('space',f.name+' nådde fram och rapporterade upptäckter.',f.clan);
   }continue;}
  f.progress=Math.min(1,f.progress+.0007);
  f.x=mod(f.x+Math.cos(f.angle)*.28,W);
  f.y=mod(f.y+Math.sin(f.angle)*.28,H);
 }
}
function culturalFission(preferred=null,leader=null){
 // A new identity can form from an existing community. Individuals remain alive.
 const candidates=clans.filter(c=>c.members>=55&&c.cities.length>=1&&c.bioReadiness>4);
 if(!candidates.length)return false;
 const parent=preferred&&candidates.some(c=>c.id===preferred.id)?preferred:pick(candidates),index=clans.length;
 const group=createClan(index);group.parentCulture=parent.id;
 group.name=lexeme().slice(0,1).toUpperCase()+lexeme()+'-'+index;
 group.hue=mod(parent.hue+between(22,110),360);
 group.x=mod(parent.x+between(-24,24),W);group.y=mod(parent.y+between(-20,20),H);
 group.language=parent.language.map(word=>rand()<.3?lexeme():word);
 group.grammar=(parent.grammar+1+((rand()*5)|0))%6;
 group.tech=new Float32Array(parent.tech);
 group.knowledge=parent.knowledge;group.bioReadiness=parent.bioReadiness*.78;
 group.social=parent.social*.8;
 group.resources={food:Math.max(4,parent.resources.food*.09),
  material:Math.max(5,parent.resources.material*.12),
  power:Math.max(2,parent.resources.power*.09),
  ideas:parent.resources.ideas*.1};
 const desired=Math.min(65,Math.max(15,Math.floor(parent.members*.1)));
 let migrated=0;const moved=[];
 if(leader&&leader.clan===parent.id){moved.push(leader);leader.clan=index;migrated++;}
 const start=(index*137)%agents.length;
 for(let k=0;k<agents.length&&migrated<desired;k++){
  const a=agents[(start+k)%agents.length];
  if(a.clan!==parent.id)continue;
  moved.push(a);a.clan=index;migrated++;
 }
 if(migrated<7){
  // An aborted split must NOT leave organisms pointing to a nonexistent clan.
  for(const a of moved)a.clan=parent.id;
  return false;
 }
 for(const a of moved){
  // A change of cultural affiliation is not physical teleportation.
  L14.migrate(a,parent.id,index,step,cities);
 }
 group.members=migrated;parent.members-=migrated;clans.push(group);
 parent.resources.material=Math.max(0,parent.resources.material-group.resources.material);
 parent.resources.food=Math.max(0,parent.resources.food-group.resources.food);
 culturesFounded++;
 addEvent('culture',(leader?S9.agent(leader).name+' ledde ett nytt samhälle: ':'Ny kultur: ')+
 group.name+' bröt sig ut ur '+parent.name+' med '+migrated+' individer.',group.id);
 return true;
}
function liveSociety(city){
 const data=S9.view(city,societyWorld());if(!data)return null;
 data.civic=C14.forCity(city.id);
 data.citizens=data.citizens.slice(0,22).map(person=>{
  const organism=agents[person.id-1];
  if(!organism)return person;
  const morph=G7.phenotype(organism.g.bio,organism.maturity);
  return{...person,anatomy:morph.nodes.slice(0,24),color:morph.color,
    x:organism.x,y:organism.y,eyes:morph.eyes,segments:morph.segments,
    memory:person.memory.slice(0,5),speciesId:organism.speciesId,
   episodes:(organism.episodes||[]).slice(-4)};
 });
 return data;
}
function societyWorld(){
 return{agents,clans,cities,step,seed,nutrition,water,terrain,W,H,navigation:NV16,
  citizenIds:D15.activeIds().filter(id=>agents[id-1]?.lifeKind==='human'),
  pos,foundCity,invent,addEvent,emergence:E11,life:L14,civics:C14,industry:E15,mobility:M15,culture:C15,households:H15,sunlight,
  livingIds:D15.activeIds(),
  fission:(c,leader)=>culturalFission(c,leader),
  buildings:()=>{buildings++;architectureEvents++;}};
}
function societalAction(){
 // No passive house spawning. Only named citizens can propose, fund and
 // complete buildings and culture/technology projects.
 const w=societyWorld();
 // Work capacity grows with *active individuals*, rather than a hidden
 // village-sized global action bottleneck. A bounded worker budget retains
 // responsive UI without imposing a fixed ceiling on social opportunities.
 const workforce=Math.min(220,28+Math.floor((w.citizenIds?.length||0)*.88));
 S9.step(w,workforce);
 E11.dispatch({...w,W,H});
 E12.step(w);
 E15.step({...w,step,temperature,sunlight});
 M15.step(w);
 H15.step(w);
 // Experimental interstellar construction still requires independently
 // developed components, energy, navigation and a functioning shipyard.
 for(const c of clans){
  if(c.cities.some(i=>(cities[i-1]?.shipyards||0)>0)&&c.tech[15]>=.31&&rand()<.016)attemptSpace(c);
 }
}
function metrics(){
 return{count:D15.count(),historicalAgents:agents.length,demography:D15.view(),rate,gen:maxGen,brain:maxBrain,cells:maxCells,ticks:step,
  updates:updatesPerSecond,progress:cycle?cycle.index:D15.count(),progressTotal:cycle?cycle.total:D15.count(),
  cities:cities.length,buildings,inventions:inventions.length,messages:sentences,teaching,transmissions,socialSpeed,socialEffort,spaceDiscoveries:extraPlanetary,
  timeScale,achievedScale,actualCycleRate,virtualTime:Math.round(clock),turboPendingMs:Math.round(virtualDebt),
  launchCount:flights.length,achievements:skillsFound,cultures:clans.filter(c=>c.knowledge).length,
 totalClans:clans.length,culturesFounded,architectureEvents,bodyEvents,
 totalHomes:cities.reduce((x,c)=>x+(c.homes||0),0),
 social:S9.summary(),
 biologicalCultureReadiness:clans.reduce((sum,c)=>sum+clamp(c.bioReadiness/14,0,1),0)/clans.length,
 reproductionTarget:18*rateFactor,sexualBirths,clonalBirths,lineageBranches,
 geneticParts:maxGeneticParts,bodyComplexity,environmentChanges,signalsShared,signalSuccess,failedPrototypes,
 emergence:E11.diagnostics(),economy:E12.view({agents,cities}),
 industry:E15.view({agents,cities}),mobility:M15.view({agents,cities}),culture:C15.view(),households:H15.view({agents,cities}),
 personalHistories:L14.diagnostics(),civilizations:C14.overview(),
 biologyFactor,rateFactor,cultureEnabled,learningEnabled,mutationEnabled,
 benchmark:benchmarks,biologicalCycles};
}
function siteSummary(city){
 const c=clans[city.clan];
 const assets=city.assets||[],active=(city.projects||[]).filter(p=>p.status==='active');
 const capacity=assets.reduce((n,a)=>n+
   (['dwelling','midrise','highrise'].includes(a.kind)?
    Math.max(3,Math.round((a.capacity||1)*3)):0),0);
 const inhabitants=Math.max(0,city.registeredPopulation||0);
 const activeBuilders=new Set(active.flatMap(p=>p.workers||[]));
 const styles=new Set(assets.map(a=>a.archetypeId).filter(Boolean));
 const stalled=active.filter(p=>p.stallReason);
 return{id:city.id,name:city.name,clan:city.clan,clanName:c.name,x:city.x,y:city.y,hue:c.hue,
 homes:city.homes||0,farms:city.farms||0,observatories:city.observatories||0,
 shipyards:city.shipyards||0,projects:(city.projects||[]).filter(p=>p.status==='complete').length,style:city.style||0,
  level:city.level,structures:city.structures,library:city.library,workshops:city.workshops,
  power:city.power,wealth:city.wealth,people:c.members,
  jobs:city.jobs||0,zones:{...(city.districtCounts||{})},
  registeredResidents:city.registeredPopulation||0,
  founderId:city.founderId||null,founderSpecies:city.founderSpecies||null,
  foundingHabitat:city.foundingHabitat??null,aquatic:!!city.aquatic,
   construction:{active:active.length,stalled:stalled.length,
    stalls:stalled.slice(0,5).map(p=>({id:p.id,reason:p.stallReason})),
    crewSize:activeBuilders.size,housingCapacity:capacity,
    registeredResidents:inhabitants,housingShortage:Math.max(0,inhabitants-capacity),
    namedStyles:styles.size,completed:assets.length,
    localMaterial:+(city.stock?.material||0).toFixed(2)},
  tech:Array.from(c.tech,x=>Math.round(x*100)/100),knowledge:c.knowledge,
  population:Math.floor(c.members/Math.max(1,c.cities.length)),bioReadiness:c.bioReadiness,
  inventory:{...(city.stock||{material:0,food:0})},
  institutionCount:city.organizations?.length||0,
  market:{...(city.economy||{})},
  industries:E15.forCity(city.id).length,midrises:(city.assetCounts?.midrise||0),
  highrises:(city.assetCounts?.highrise||0),shops:(city.assetCounts?.shop||0),
  malls:(city.assetCounts?.mall||0),
  discoveries:c.inventions.length,language:c.languageAge,grammar:c.grammar,flights:c.launches};
}
function details(id){
 const city=cities.find(x=>x.id===id);if(!city)return null;
 const c=clans[city.clan];
 return{...siteSummary(city),recentInventions:c.inventions.slice(-14).reverse().map(i=>inventions[i-1]),
  messages:messages.filter(m=>m.clan===city.clan).slice(0,16),
  resources:{...c.resources},languageWords:c.language.slice(0,15),
  history:milestones.filter(m=>m.clan===c.id).slice(0,12),
 organizations:C14.forCity(city.id),society:liveSociety(city)};
}
function render(){
 // Every organism remains simulated. Sampling must be stable and must
 // NEVER consume evolutionary RNG (the former random reservoir caused popping).
 const densityX=36,densityY=24,density=new Uint32Array(densityX*densityY);
 const viewW=W/camera.zoom,viewH=H/camera.zoom;
 const left=camera.x-viewW*.5,right=camera.x+viewW*.5;
 const top=camera.y-viewH*.5,bottom=camera.y+viewH*.5;
 const cap=camera.zoom<1.45
  ?(D15.count()<900?90:Math.max(20,Math.round(70*(1-(D15.count()-900)/12500))))
  :camera.zoom<2.5?85:camera.zoom<5?120:camera.zoom<9?155:190;
 let inView=0;
 const trophicCensus={producer:0,grazer:0,predator:0,omnivore:0,symbiont:0,unclassified:0},habitatCensus={human:0,cow:0,fish:0,bird:0,plant:0,animal:0};
 const heap=[];
 const rank=id=>{let h=id>>>0;h=Math.imul(h^(h>>>16),0x7feb352d);
   h=Math.imul(h^(h>>>15),0x846ca68b);return(h^(h>>>16))>>>0;};
 const keep=(a,score)=>{
  if(!cap)return;
  if(heap.length<cap){
   let i=heap.length;heap.push({a,score});
   while(i>0){const parent=(i-1)>>1;if(heap[parent].score>=score)break;
    heap[i]=heap[parent];i=parent;}
   heap[i]={a,score};return;
  }
  if(score>=heap[0].score)return;
  heap[0]={a,score};let i=0;
  while(true){
   let child=i*2+1;if(child>=heap.length)break;
   if(child+1<heap.length&&heap[child+1].score>heap[child].score)child++;
   if(heap[child].score<=score)break;
   heap[i]=heap[child];i=child;
  }
  heap[i]={a,score};
 };
 for(const id of D15.activeIds()){
  const a=agents[id-1],gx=clamp(Math.floor(a.x/W*densityX),0,densityX-1);
  const gy=clamp(Math.floor(a.y/H*densityY),0,densityY-1);
  density[gx+gy*densityX]++;
  const role=a.trophic||'unclassified';
  trophicCensus[role]=(trophicCensus[role]||0)+1;
  const habitat=NV16?.habitat(a)||'animal';habitatCensus[habitat]=(habitatCensus[habitat]||0)+1;
  if(a.x<left||a.x>right||a.y<top||a.y>bottom)continue;
  inView++;keep(a,rank(a.id)*(a.lifeKind==='human'?.035:1));
 }
 const visible=heap.map(o=>o.a).sort((a,b)=>a.id-b.id);
 const focusAgent=followedOrganism&&agents[followedOrganism-1]?.alive!==false?agents[followedOrganism-1]:null;
 if(focusAgent&&!visible.some(a=>a.id===focusAgent.id))visible.push(focusAgent);
 const creatures=visible.map(a=>{
  const morph=G7.phenotype(a.g.bio,a.maturity),personality=S9.agent(a);
  return{id:a.id,x:a.x,y:a.y,heading:a.angle,gen:a.gen,clan:a.clan,
   sex:a.sex,ecoHabitat:a.ecoHabitat,bodyPlan:a.bodyPlan,speciesLabel:a.speciesLabel,
   name:personality.name,goal:personality.goal,temperament:personality.temperament,
   color:morph.color,segments:morph.segments,eyes:morph.eyes,
   limbs:morph.appendages,energy:a.energy,geneticParts:morph.geneticComplexity,
   maturity:a.maturity,trophic:a.trophic,locomotion:a.locomotion,lifeKind:a.lifeKind,activity:a.activity,travelMode:a.navTravelMode,
   morphology:{...morph.functions,symmetry:morph.symmetry},
   speciesId:a.speciesId,litterSize:a.litterSize||1,
   nodes:morph.nodes.slice(0,camera.zoom<2?26:camera.zoom<6?58:115)};
 });
 const livingIds=D15.activeIds(),sampleCount=Math.min(livingIds.length,640),sample=new Uint8Array(sampleCount*4);
 for(let k=0;k<sampleCount;k++){
  const index=Math.min(livingIds.length-1,Math.floor((k+.5)*livingIds.length/sampleCount));
  const a=agents[livingIds[index]-1],o=k*4;
  sample[o]=clamp((a.x/W*255)|0,0,255);
  sample[o+1]=clamp((a.y/H*255)|0,0,255);
  sample[o+2]=a.clan%255;sample[o+3]=a.g.form||0;
 }
 // Every village contributes to territory statistics, even when thousands
 // exist. The list of clickable markers remains bounded for responsive maps.
 const districts=Array.from({length:96},(_,i)=>({x:i%12,y:Math.floor(i/12),
  cities:0,homes:0,level:0,hue:0}));
 for(const city of cities){
  const cx=Math.max(0,Math.min(11,Math.floor(city.x/W*12)));
  const cy=Math.max(0,Math.min(7,Math.floor(city.y/H*8)));
  const district=districts[cx+cy*12];
  district.cities++;district.homes+=city.homes||0;
  district.level=Math.max(district.level,city.level);
  district.hue+=clans[city.clan]?.hue||170;
 }
 for(const d of districts)if(d.cities)d.hue/=d.cities;
 let visibleCities=cities;
 if(cities.length>600){
  const landmarks=new Map(),stride=Math.ceil(cities.length/470);
  for(let i=0;i<cities.length;i+=stride)landmarks.set(cities[i].id,cities[i]);
  for(const city of cities.slice(-110))landmarks.set(city.id,city);
  visibleCities=[...landmarks.values()];
 }
 const summaries=visibleCities.map(c=>{
  const summary=siteSummary(c);
  summary.assetCount=(c.assets||[]).length;
  // Send only visible detailed geometry. Global statistics remain derived
  // from every real asset, avoiding huge workers messages at 100+ cities.
  const vw=W/camera.zoom,vh=H/camera.zoom;
  const nearby=Math.abs(c.x-camera.x)<vw*.65+16&&Math.abs(c.y-camera.y)<vh*.65+12;
  const limit=camera.zoom<1.6?92:camera.zoom<3?155:nearby?320:18;
  summary.assets=(c.assets||[]).slice(-limit).map(a=>({
   id:a.id,kind:a.kind,x:a.x,y:a.y,modules:a.modules?.map(m=>[m.kind,m.variant,m.scale,m.angle])||[],
   architecture:a.architecture||null,capacity:a.capacity||1,floors:a.floors||1,
   author:a.author||null,title:a.title||'',archetype:a.archetype||null,
    construction:a.construction?{finished:a.construction.finished,
     spent:a.construction.spent,workers:a.construction.actualWorkers?.length||0}:null
  }));
  summary.works=(c.projects||[]).filter(p=>p.status==='active').slice(-14).map(p=>({
   id:p.id,kind:p.kind,title:p.title,x:p.x,y:p.y,
   progress:Math.max(0,Math.min(1,(p.work||0)/Math.max(1,p.required||1))),
    stage:p.stage||'planering',stallReason:p.stallReason||null,
    workers:p.workers?.length||0,required:p.required,spent:p.spent,materialCost:p.materialCost
  }));
  summary.radius=Math.min(13,2.1+Math.sqrt(Math.max(1,summary.assetCount))*0.37);
  summary.localRoads=(c.localRoads||[]).slice(-130);
  return summary;
 });
 const v11=E11.view({agents});
 const v12=E12.view({agents,cities}),v15=E15.view({agents,cities}),mobility=M15.view({agents,cities}),culture=C15.view(),households=H15.view({agents,cities});
 const paths=v11.roads.filter(r=>r.from&&r.to).map(r=>[r.from,r.to]);
 const craft=flights.slice(-24).map(f=>({x:f.x,y:f.y,id:f.id,
  name:f.name,progress:f.progress,clan:f.clan}));
 const newest=livingIds.length?agents[livingIds[livingIds.length-1]-1]:null,chain=[];
 let cursor=newest,guard=0;
 while(cursor&&guard++<512){chain.push(cursor);cursor=cursor.parents?.[0]?agents[cursor.parents[0]-1]:null;}
 chain.reverse();
 const pickIDs=[0,Math.floor((chain.length-1)/3),Math.floor((chain.length-1)*2/3),chain.length-1];
 const seen=new Set();
 const picks=pickIDs.map(i=>chain[i]).filter(a=>a&&!seen.has(a.id)&&seen.add(a.id));
 const specimens=picks.map((a,index)=>{
  const morph=G7.phenotype(a.g.bio,a.maturity);
  return{id:a.id,gen:a.gen,clan:a.clan,parents:a.parents,lineage:a.lineage,
   role:index===0?'URSPRUNG':index===picks.length-1?'NUVARANDE':index===1?'FÖRFADER':'MELLANLED',
   eyes:morph.eyes,appendages:morph.appendages,segments:morph.segments,
   nodes:morph.nodes.slice(0,85),body:morph.functions,color:morph.color,
   genes:a.g.bio.development.length,brain:a.g.brain.length,
   learning:+a.learning.success.toFixed(3)};
 });
 // Small birth history, no need to transmit or paint the full individual list.
 birthMarks=birthMarks.filter(b=>clock-b.at<4200);
 postMessage({type:'frame',metrics:{...metrics(),inView,displayed:creatures.length,
   births:sexualBirths+clonalBirths,
   ecology:{census:trophicCensus,habitats:habitatCensus,interactions:trophicInteractions,
    predation:predationInteractions,symbiosis:mutualisticInteractions,
    viabilitySelections}},camera:{...camera},
  focus:focusAgent?{id:focusAgent.id,x:focusAgent.x,y:focusAgent.y,
   heading:focusAgent.angle,energy:focusAgent.energy,goal:focusAgent.cognition?.goal}:null,
  creatures,births:birthMarks.slice(-25),density,densitySize:[densityX,densityY],sample,sites:summaries,districts,paths,craft,v11,v12,v15,mobility,culture,households,
  spotlight:liveSociety(selectedSociety?cities[selectedSociety-1]:
   (cities.length?cities.reduce((best,c)=>((c.assets?.length||0)>(best.assets?.length||0)?c:best)):null)),
  messages:messages.slice(0,35),discoveries:inventions.slice(-28).reverse(),specimens,
  civic:C14.overview(),lifeHistory:L14.diagnostics().recent,
  events:milestones.slice(0,14),clans:clans.map(c=>({id:c.id,name:c.name,hue:c.hue,
   people:c.members,knowledge:bits(c.knowledge),inventions:c.inventions.length,
   cities:c.cities.length,languageAge:c.languageAge,parentCulture:c.parentCulture}))},
  [sample.buffer,density.buffer]);
}
function saveSnapshot(){
 return {
  version:V7_VERSION,seed,rng,id,step,clock,
  agents,clans,cities,messages,inventions,milestones,flights,ancestry,
  nutrition,signal,terrain,temperature,water,sunlight,occupancy,nextAgent,cycle,
  birthCredit,rate,rateBorn,rateFactor,biologyFactor,socialSpeed,
  timeScale,virtualDebt,
  cultureEnabled,mutationEnabled,learningEnabled,
  teaching,skillsFound,transmissions,sentences,innovations,buildings,roadCount,
  maxCells,maxBrain,maxGen,maxGeneticParts,bodyComplexity,
  sexualBirths,clonalBirths,lineageBranches,signalsShared,signalSuccess,
  rewardImprovement,learningTrials,lastBenchmark,benchmarks,environmentChanges,
  extraPlanetary,biologicalCycles,saves,failedPrototypes,failedExperiments,
 camera,birthMarks,culturesFounded,architectureEvents,bodyEvents,
 trophicInteractions,predationInteractions,mutualisticInteractions,viabilitySelections,
 societyState:S9.snapshot(),emergenceState:E11.snapshot(),economyState:E12.snapshot(),industryState:E15.snapshot(),mobilityState:M15.snapshot(),cultureState:C15.snapshot(),householdState:H15.snapshot(),
  lifeState:L14.snapshot(),civicState:C14.snapshot(),demographyState:D15.snapshot(),selectedSociety
 };
}
function restoreSnapshot(s){
 if(!s||(s.version!==V7_VERSION&&s.version!=='17.0.0'&&s.version!=='16.0.0'&&s.version!=='15.0.0'&&s.version!=='14.0.0'&&s.version!=='13.0.0'&&s.version!=='12.0.0'&&s.version!=='11.0.0'&&s.version!=='9.0.0'&&s.version!=='8.0.0'&&s.version!=='7.0.0')||!Array.isArray(s.agents)||!Array.isArray(s.clans))
  throw Error('Ogiltig sparfil eller fel version av livsmotorn.');
 const names=['seed','rng','id','step','clock','agents','clans','cities','messages','inventions',
  'milestones','flights','ancestry','nutrition','signal','terrain','temperature','water',
  'sunlight','occupancy','nextAgent','cycle','birthCredit','rate','rateBorn','rateFactor',
  'biologyFactor','socialSpeed','cultureEnabled','mutationEnabled','learningEnabled',
  'teaching','skillsFound','transmissions','sentences','innovations','buildings','roadCount',
  'maxCells','maxBrain','maxGen','maxGeneticParts','bodyComplexity','sexualBirths',
  'clonalBirths','lineageBranches','signalsShared','signalSuccess','rewardImprovement',
  'learningTrials','lastBenchmark','benchmarks','environmentChanges','extraPlanetary',
  'biologicalCycles','saves'];
 // Restore by explicit assignments (no eval or dynamic global writes).
 seed=s.seed;rng=s.rng;id=s.id;step=s.step;clock=s.clock;
 agents=s.agents;clans=s.clans;cities=s.cities;messages=s.messages;
 inventions=s.inventions;milestones=s.milestones;flights=s.flights;ancestry=s.ancestry;
 nutrition=s.nutrition;signal=s.signal;terrain=s.terrain;
 temperature=s.temperature;water=s.water;sunlight=s.sunlight;
 occupancy=s.occupancy;nextAgent=s.nextAgent;cycle=s.cycle?.ids?s.cycle:null;
 birthCredit=s.birthCredit;rate=s.rate;rateBorn=s.rateBorn;
 rateFactor=s.rateFactor;biologyFactor=s.biologyFactor;socialSpeed=s.socialSpeed;
 cultureEnabled=s.cultureEnabled;mutationEnabled=s.mutationEnabled;
 learningEnabled=s.learningEnabled;teaching=s.teaching;skillsFound=s.skillsFound;
 transmissions=s.transmissions;sentences=s.sentences;innovations=s.innovations;
 buildings=s.buildings;roadCount=s.roadCount;maxCells=s.maxCells;maxBrain=s.maxBrain;
 maxGen=s.maxGen;maxGeneticParts=s.maxGeneticParts;bodyComplexity=s.bodyComplexity;
 sexualBirths=s.sexualBirths;clonalBirths=s.clonalBirths;lineageBranches=s.lineageBranches;
 signalsShared=s.signalsShared;signalSuccess=s.signalSuccess;
 rewardImprovement=s.rewardImprovement;learningTrials=s.learningTrials;
 lastBenchmark=s.lastBenchmark;benchmarks=s.benchmarks;
 environmentChanges=s.environmentChanges;extraPlanetary=s.extraPlanetary;
 biologicalCycles=s.biologicalCycles;saves=s.saves;
 selectedSociety=s.selectedSociety||0;S9.restore(s.societyState);
 camera=s.camera||{x:140,y:65,zoom:4};followedOrganism=0;birthMarks=s.birthMarks||[];
 culturesFounded=s.culturesFounded||0;architectureEvents=s.architectureEvents||0;bodyEvents=s.bodyEvents||0;
 failedPrototypes=s.failedPrototypes||0;failedExperiments=s.failedExperiments||[];
 trophicInteractions=s.trophicInteractions||0;predationInteractions=s.predationInteractions||0;
 mutualisticInteractions=s.mutualisticInteractions||0;viabilitySelections=s.viabilitySelections||0;
 last=0;lastFrame=0;lastStats=clock;lastRateAt=0;updateWindow=0;
 timeScale=Number.isFinite(s.timeScale)?clamp(s.timeScale,1,100000):1;
 virtualDebt=Number.isFinite(s.virtualDebt)?clamp(s.virtualDebt,0,60000):0;
 achievedScale=1;actualCycleRate=0;speedSampleClock=clock;speedSampleCycles=biologicalCycles;
 if(!nextAgent||nextAgent.length<agents.length)nextAgent=new Int32Array(Math.max(512,agents.length));
 if(!(temperature instanceof Float32Array))temperature=new Float32Array(temperature);
 if(!(water instanceof Float32Array))water=new Float32Array(water);
 if(!(sunlight instanceof Float32Array))sunlight=new Float32Array(sunlight);
 if(!(occupancy instanceof Int32Array))occupancy=new Int32Array(occupancy);
 if(!(nextAgent instanceof Int32Array))nextAgent=new Int32Array(nextAgent);
 if(!(nutrition instanceof Float32Array))nutrition=new Float32Array(nutrition);
 if(!(signal instanceof Float32Array))signal=new Float32Array(signal);
 for(const a of agents){
  if(!(a.network instanceof Float32Array))a.network=new Float32Array(a.network);
  if(!(a.memory instanceof Float32Array))a.memory=new Float32Array(a.memory);
 }
 // V18 restores older worlds without losing their IDs, real assets, jobs or
  // inventories. Only an unbuilt settlement can receive a once-only
  // founding-material allocation from its OWN clan's existing ledger.
  if(s.version!=='18.0.0'){
   for(const city of cities){
    city.stock??={material:0,food:0};
    city.assetCounts??={};
    if((city.assets||[]).length||city.foundingStockInitialized)continue;
    const c=clans[city.clan];
    if(!c||!Number.isFinite(c.resources?.material))continue;
    const transfer=Math.min(3,Math.max(0,c.resources.material-1));
    city.stock.material=(city.stock.material||0)+transfer;
    c.resources.material-=transfer;
    city.foundingStockInitialized=true;
   }
  }
  E11.restore(s.emergenceState,{agents,step});E12.restore(s.economyState);
 E15.restore(s.industryState,{terrain,water,temperature});
 M15=V15Mobility.create(rand);M15.restore(s.mobilityState);
 C15=V15Culture.create(rand);C15.restore(s.cultureState);
 H15=V15Households.create();H15.restore(s.householdState,{agents,cities});
 L14=V14Lives.create(seed);L14.restore(s.lifeState);
 C14=V14Civics.create();C14.restore(s.civicState,cities);
 D15=V15Demography.create(seed);D15.restore(s.demographyState,
  {seed,step,agents,clans,cities},{legacy:!s.demographyState});
 NV16=V16Movement.create({W,H,terrain,nutrition,cities,roads:()=>E11.roadLinks()});
 humanFounderGenome=null;lastFoundHuman=0;
 for(const a of agents){
  if(!Number.isFinite(a.homeX))a.homeX=a.x;
  if(!Number.isFinite(a.homeY))a.homeY=a.y;
  if(!a.sex)a.sex=a.id%2?'female':'male';
  if(a.lifeKind==='human'&&!humanFounderGenome)humanFounderGenome=JSON.parse(JSON.stringify(a.g.bio));
 }
 v11Context={W,H,pos,nutrition,terrain,water,clans,cities,agents,navigation:NV16,step,
  life:L14,civics:C14,cityNear:a=>E11.cityNear(a,v11Context)};
}
function integrity(){
 let uniq=true,hasBio=true,validLinks=true,distinctBrains=true;
 for(let j=0;j<agents.length;j++){
  const a=agents[j];
  if(a.id!==j+1)uniq=false;
  if(!a.g.bio||!a.body)hasBio=false;
  if(a.parents.some(p=>p!==null&&(p<1||p>=a.id)))validLinks=false;
  if(j&&a.network===agents[j-1].network)distinctBrains=false;
 }
 return{count:agents.length,uniqueSequentialIDs:uniq,genomesPresent:hasBio,
  validParentLinks:validLinks,individualNeuralArrays:distinctBrains,
  archivedIdentities:agents.length-D15.count(),living:D15.count(),demography:D15.view(),mutatedLineages:lineageBranches};
}
let timer=null;
function culturePulse(){
 // Only actual agent actions cause science, construction, transport or law.
 socialEffort=cultureEnabled?Math.min(8,
   socialSpeed*Math.min(4,1+Math.floor(D15.count()/420))):0;
 for(let i=0;i<socialEffort;i++)societalAction();
}
function advanceSimulation(simMs){
 clock+=simMs;
 budgetBirths(simMs);
 for(let i=0;i<biologyFactor;i++)stepIndividuals();
 if(clock-lastStats>=190){
  culturePulse();
  lastStats=clock;
 }
}
function heartbeat(){
 if(!live||paused)return;
 const now=performance.now();
 // Legacy 1× ecology/reproduction uses actual elapsed time (up to 600ms).
 // Turbo caps just the virtual-time input to avoid giant catch-up spikes.
 const dt=last?clamp(now-last,0,timeScale===1?600:150):24;
 last=now;
 try{
  if(timeScale===1){
   // Preserve the established 1× behavior and the same workload/profile.
   advanceSimulation(dt);
  }else{
   // Every simulated quantum runs births, individual agency and civic
   // decisions. Multiplying clock alone would falsify progress.
   // Keep the worker responsive: 10ms CPU slices, no huge render queues.
   virtualDebt=Math.min(60000,virtualDebt+dt*timeScale);
   const started=performance.now();
   let done=0;
   while(virtualDebt>=SIM_QUANTUM&&done<MAX_TURBO_TICKS){
    advanceSimulation(SIM_QUANTUM);
    virtualDebt-=SIM_QUANTUM;
    done++;
    if(performance.now()-started>=TURBO_WORK_BUDGET)break;
   }
  }
  const realNow=performance.now();
  // Rendering and metrics use WALL TIME, not accelerated simulation time.
  // This prevents 1000× simulation from sending thousands of UI frames/s.
  if(realNow-lastFrame>300){render();lastFrame=realNow;}
  if(!lastRateAt){
   lastRateAt=realNow;
   speedSampleClock=clock;
   speedSampleCycles=biologicalCycles;
  }
  const wallSample=realNow-lastRateAt;
  if(wallSample>=900){
   const wallSeconds=wallSample/1000;
   rate=+(rateBorn/wallSeconds).toFixed(1);
   updatesPerSecond=Math.round(updateWindow/wallSeconds);
   achievedScale=+Math.max(0,(clock-speedSampleClock)/wallSample).toFixed(1);
   actualCycleRate=+Math.max(0,(biologicalCycles-speedSampleCycles)/wallSeconds).toFixed(1);
   speedSampleClock=clock;
   speedSampleCycles=biologicalCycles;
   rateBorn=0;updateWindow=0;lastRateAt=realNow;
  }
 }catch(e){
  paused=true;
  postMessage({type:'error',message:e.message});
  return;
 }
 // Yield to checkpoint, pause, touch, and camera messages between turbo
 // slices. Fast mode is CPU-budgeted, never an uninterruptible tight loop.
 timer=setTimeout(heartbeat,timeScale>1?0:22);
}
onmessage=event=>{
 const m=event.data||{};
 if(m.type==='start'){
  if(timer!==null)clearTimeout(timer);const supplied=m.seed||((Math.random()*4294967295)>>>0);
  setup(supplied);live=true;paused=false;last=0;clock=0;
  postMessage({type:'ready',seed,baseline:id,timeScale});
  postMessage({type:'world',width:W,height:H,
   terrain:terrain.slice(),water:water.slice(),temperature:temperature.slice()});
  render();heartbeat();
 }else if(m.type==='pause'){
  paused=true;if(timer!==null){clearTimeout(timer);timer=null;}postMessage({type:'paused'});
 }else if(m.type==='resume'){
  if(!live)return;if(timer!==null)clearTimeout(timer);last=0;paused=false;heartbeat();
 }else if(m.type==='setTimeScale'){
  const requested=Number(m.value);
  const supported=[1,10,100,1000,5000,10000,100000];
  // Never accept arbitrary enormous multipliers as a way to fake speed.
  timeScale=supported.includes(requested)?requested:1;
  virtualDebt=0;
  last=0;
  lastRateAt=0;
  speedSampleClock=clock;
  speedSampleCycles=biologicalCycles;
  achievedScale=0;
  actualCycleRate=0;
  postMessage({type:'timeScale',value:timeScale,paused});
 }else if(m.type==='setRate'){
  rateFactor=clamp(+m.value||1,.25,2);
  postMessage({type:'settings',rateFactor,biologyFactor});
 }else if(m.type==='setBiology'){
  biologyFactor=clamp(+m.value||1,1,3);
  postMessage({type:'settings',rateFactor,biologyFactor});
 }else if(m.type==='ablation'){
  const key=m.key;
  if(key==='learning')learningEnabled=!!m.enabled;
  if(key==='mutation')mutationEnabled=!!m.enabled;
  if(key==='culture')cultureEnabled=!!m.enabled;
  postMessage({type:'ablation',learningEnabled,mutationEnabled,cultureEnabled});
 }else if(m.type==='checkpoint'){
  try{saves++;postMessage({type:'checkpoint',data:saveSnapshot()});}
  catch(e){postMessage({type:'error',message:'Sparningen misslyckades: '+e.message});}
 }else if(m.type==='restore'){
  try{
   if(timer!==null)clearTimeout(timer);
   restoreSnapshot(m.data);
   live=true;paused=false;last=0;
   postMessage({type:'ready',seed,baseline:agents.length,restored:true,timeScale});
   postMessage({type:'world',width:W,height:H,
    terrain:terrain.slice(),water:water.slice(),temperature:temperature.slice()});
   render();heartbeat();
  }catch(e){postMessage({type:'error',message:'Återställning misslyckades: '+e.message});}
 }else if(m.type==='integrity'){
  postMessage({type:'integrity',result:integrity()});
 }else if(m.type==='followOrganism'){
  const requested=(+m.id)||0;
  followedOrganism=requested>0&&requested<=agents.length&&agents[requested-1]?.alive!==false?requested:0;
  postMessage({type:'following',id:followedOrganism});
 }else if(m.type==='camera'){
  const v=m.view||{};
  camera={x:clamp(+v.x||0,0,W),y:clamp(+v.y||0,0,H),zoom:clamp(+v.zoom||4,1,18)};
  // Do not block on a synchronous full worker render for every camera event.
 }else if(m.type==='watchCity'){
  selectedSociety=+m.id||0;
  const data=selectedSociety?liveSociety(cities[selectedSociety-1]):null;
  postMessage({type:'societyDetail',data});
 }else if(m.type==='inspectSpecies'){
  postMessage({type:'speciesDetail',data:E11.inspectSpecies(m.id,{agents})});
 }else if(m.type==='inspectTaxon'){
  postMessage({type:'taxonDetail',data:E11.inspectTaxon(m.id)});
 }else if(m.type==='findHuman'){
  const humans=[];
  for(const aid of D15.activeIds()){const candidate=agents[aid-1];if(candidate?.lifeKind==='human')humans.push(candidate);}
  const a=humans.length?(humans.find(h=>h.id>lastFoundHuman)||humans[0]):null;
  lastFoundHuman=a?.id||0;
  postMessage({type:'foundHuman',id:a?.id||null,x:a?.x??null,y:a?.y??null,count:humans.length});
 }else if(m.type==='randomLife'){
  const alive=D15.activeIds().map(id=>agents[id-1]);
  const a=L14.randomLife(alive,m.mode==='interesting');
  postMessage({type:'randomLife',mode:m.mode==='interesting'?'interesting':'random',
   id:a?.id||null,x:a?.x??null,y:a?.y??null,population:D15.count()});
 }else if(m.type==='inspectCitizen'){
  const a=agents[(+m.id||1)-1];
  postMessage({type:'citizenDetail',person:a?{
   ...S9.citizen(a),
   parents:a.parents,genomeGenes:a.g.bio?.development?.length||0,
   brainSize:a.g.brain.length,fitness:a.fitness,
   body:G7.phenotype(a.g.bio,a.maturity).functions
  }:null});
 }else if(m.type==='inspectOrganism'){
  const a=agents[(+m.id||1)-1];
  postMessage({type:'organismDetail',id:m.id,agent:a?
    {id:a.id,gen:a.gen,clan:a.clan,parents:a.parents,lineage:a.lineage,
     alive:a.alive!==false,diedTick:a.diedTick??null,deathCause:a.deathCause??null,lifeSpan:a.lifeSpan,
     maturity:a.maturity,age:a.age,speciesId:a.speciesId,
     sex:a.sex,lifeKind:a.lifeKind,bodyPlan:a.bodyPlan,speciesLabel:a.speciesLabel,
     litterSize:a.litterSize||1,litterOrder:a.litterOrder||1,
     genome:a.g.bio,body:G7.phenotype(a.g.bio,a.maturity),memory:Array.from(a.memory),
     life:L14.inspect(a,agents,cities),
     brain:a.g.brain,fitness:a.fitness,learning:a.learning,agency:S9.citizen(a),
     emergence:E11.inspect(a),
     lineagePath:(function(){const path=[];let current=a,safety=0;
      while(current&&safety++<128){
       path.push({id:current.id,gen:current.gen,genes:current.g.bio.development.length});
       current=current.parents[0]?agents[current.parents[0]-1]:null;
      }
      return path.reverse();
     })()}:null});
 }else if(m.type==='setSpeed'){
  socialSpeed=m.fast?4:1;
  postMessage({type:'speed',value:socialSpeed});
 }else if(m.type==='export'){
  // Export research evidence and causal parent IDs, not the entire unlimited agent heap.
  const journal={format:'KOSMOSSCAN-LIFE-V7-RESEARCH-JOURNAL',seed,generatedAt:new Date().toISOString(),
   interpretation:'A rule-based artificial-life simulation, not an observation of real extraterrestrial intelligence.',
   metrics:metrics(),lineages:ancestry,benchmark:benchmarks,
   clans:clans.map(c=>({id:c.id,name:c.name,population:c.members,
    words:c.language,grammar:c.grammar,tech:Array.from(c.tech),resources:{...c.resources},
    inventions:c.inventions,settlements:c.cities,launches:c.launches})),
   cities:cities.map(siteSummary),inventions:inventions.slice(-4500),
   socialHistory:S9.summary(),socialRecord:S9.snapshot(),
   messages:messages.slice(),history:milestones.slice(),spacecraft:flights.slice(),failedExperiments:failedExperiments.slice()};
  postMessage({type:'journal',data:journal});
 }else if(m.type==='inspect'){
  postMessage({type:'detail',request:m.request,city:details(+m.id)});
 }else if(m.type==='addFood'){
  const x=clamp(+m.x||0,0,W-1),y=clamp(+m.y||0,0,H-1);
  for(let oy=-5;oy<=5;oy++)for(let ox=-5;ox<=5;ox++){
   if(ox*ox+oy*oy<=25){const p=pos(x+ox,y+oy);nutrition[p]=clamp(nutrition[p]+.35,0,1)}
  }
 }
};
