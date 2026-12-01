/* KOSMOSSCAN V13 — heritable developmental genome with interacting loci.
 * Deterministic under the caller RNG. Does not claim terrestrial molecular
 * biology. Every expressible body structure has resource/locomotion cost.
 * Compatible with V7–V12 snapshots: missing loci are replaced with defaults
 * during expression, not newly randomized on load.
 */
(function(root){
'use strict';
function create(random){
 const R=random,C=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
 const rand=(a,b)=>a+(b-a)*R(),pick=a=>a[(R()*a.length)|0],wrap=(n,m)=>(n%m+m)%m;
 const GENES=['axis','joint','fin','motor','root','gill','tentacle','grip','eye','antenna',
  'filter','storage','shell','plate','nerve','membrane','sail','cilium','mandible',
  'branch','sensor','stinger','photosynth','digest','spine','cilia-field','vascular',
  'float','receptor','gland','adhesion','muscle','feather','stomata'];
 const MOBILITY=new Set(['joint','fin','motor','tentacle','cilium','sail','cilia-field','muscle','float','feather']);
 const SENSE=new Set(['eye','antenna','sensor','nerve','receptor']);
 const DEFENSE=new Set(['shell','plate','spine','stinger']);
 const MANIPULATION=new Set(['grip','tentacle','mandible','joint','adhesion']);
 const PRODUCERS=new Set(['photosynth','root','stomata','filter']);
 const WATER=new Set(['gill','fin','membrane','cilia-field','float']);
 const PREDATION=new Set(['mandible','stinger','digest']);
 const SIGNAL=new Set(['gland','antenna','nerve','receptor','cilium']);
 const traitNames=['locomotion','acquisition','sensing','aggression','defense','social','development','homeostasis','reproduction','manipulation','symbiosis','photosynthesis'];
 const freshGene=kind=>({
  kind,angle:rand(-2.2,2.2),len:rand(.16,1.35),width:rand(.12,.85),
  sym:R()<.62,repeat:1+((R()*3)|0),on:rand(.12,.95),
  regulator:rand(-.8,.8),pigment:rand(-.8,.8),elastic:rand(.06,.98),
  phase:rand(0,1),promoter:rand(.1,1.25),repressor:rand(0,.8),
  enhancer:rand(-.25,.25),pattern:((R()*8)|0),
  branching:R(),orientation:rand(-1,1),tissue:((R()*5)|0),
  dominance:rand(.15,.95),clock:rand(.5,1.6)
 });
 const novelLoci=()=>traitNames.map(()=>rand(.1,.9));
 // Heritable body architecture is distinct from color and arbitrary segment
 // count: posture, limb-pair number, surface tissues, tail and head anatomy
 // are genuine genome traits, recombined and mutated across generations.
 const newAnatomy=()=>({
  posture:rand(.06,.98),limbPairs:1+((R()*4)|0),
  length:rand(.55,1.42),head:rand(.42,1.4),
  tail:rand(0,1),fur:rand(0,1),feathers:rand(0,1),
  scales:rand(0,1),digits:1+((R()*5)|0),
  boneDensity:rand(.2,.94),face:rand(.12,.95)
 });
 function inheritedAnatomy(a,b,rate){
  const first=a?.anatomy||{},second=b?.anatomy||first,result={};
  for(const [trait,low,high] of [
   ['posture',0,1],['length',.30,1.8],['head',.24,1.65],
   ['tail',0,1],['fur',0,1],['feathers',0,1],
   ['scales',0,1],['boneDensity',.08,1.1],['face',0,1]]){
   const value=R()<.5?(first[trait]??.5):(second[trait]??first[trait]??.5);
   result[trait]=C(value+(R()<rate*.88?rand(-.16,.16):0),low,high);
  }
  for(const [trait,max] of [['limbPairs',5],['digits',7]]){
   const v=R()<.5?(first[trait]||2):(second[trait]||first[trait]||2);
   result[trait]=C(v+(R()<rate*.33?(R()<.5?-1:1):0),1,max);
  }
  return result;
 }
 function founder(hue){
  const count=7+((R()*8)|0),development=[freshGene('axis')];
  for(let i=1;i<count;i++)development.push(freshGene(pick(GENES.slice(1))));
  const loci=novelLoci();
  return{development,regulators:[rand(.25,.9),rand(.25,.9),rand(.15,.85),rand(.2,.8)],
   loci,chromosomes:development.map((_,i)=>Math.floor(i/4)),
   pigment:wrap(hue+rand(-12,12),360),saturation:rand(.44,.95),
   bilateral:R()<.58,radial:R()<.17,
   anatomy:newAnatomy(),
   reproduction:R()<.47?'clonal':'facultative',mating:rand(.26,.86),
   latency:rand(11,38),plasticity:rand(.2,.83),brainGrowth:rand(.26,.82),
   sensoryBias:rand(-.8,.8),metabolicTradeoff:rand(.2,.82),
   temperatureOpt:rand(.2,.8),moistureOpt:rand(.24,.84),
   mutationRate:rand(.035,.18),mutations:0,mutationHistory:[],
   ecologyBias:rand(-.8,.8),trophicBias:rand(-.55,.55)};
 }
 function mutateGene(source,forceLarge=false){
  const gene={...source},properties=['angle','len','width','on','regulator',
   'pigment','elastic','phase','promoter','repressor','enhancer','branching','orientation',
   'dominance','clock'];
  const count=forceLarge?2+((R()*4)|0):1;
  for(let i=0;i<count;i++){
   const k=pick(properties),amplitude=(forceLarge?2.8:1)*(k==='angle'?.40:k==='clock'?.24:.19);
   const v=(Number(gene[k])||0)+rand(-amplitude,amplitude);
   gene[k]=C(v,k==='angle'?-Math.PI:k==='pigment'||k==='regulator'||
    k==='enhancer'||k==='orientation'?-1:0,
    k==='angle'?Math.PI:k==='pigment'||k==='regulator'||
    k==='enhancer'||k==='orientation'?1:2);
  }
  if(R()<(.09+(forceLarge?.17:0)))gene.kind=pick(GENES);
  if(R()<.12)gene.repeat=C((gene.repeat||1)+(R()<.5?-1:1),1,7);
  if(R()<.1)gene.sym=!gene.sym;
  if(R()<.08)gene.tissue=(gene.tissue+1+((R()*3)|0))%5;
  if(R()<.07)gene.pattern=(gene.pattern+1+((R()*6)|0))%12;
  return gene;
 }
 function child(x,y){
  if(!x)return founder(rand(0,360));
  const other=y||x,allele=()=>R()<.5?x:other;
  const max=Math.max(x.development.length,other.development.length);
  const rate=C(((x.mutationRate??.1)+(other.mutationRate??.1))*.5,.02,.28);
  let genes=[],changes=[];
  let cut=(R()*max)|0;
  for(let i=0;i<max;i++){
   const source=(i<cut?x:other).development[i]||x.development[i]||other.development[i];
   if(!source)continue;
   if(genes.length>2&&R()<rate*.25){changes.push('gene-deletion');continue;}
   const structural=R()<rate*.18;
   let gene=R()<rate*.95?mutateGene(source,structural):{...source};
   if(gene.kind!==source.kind)changes.push('functional-transition');
   else if(gene!==source)changes.push('point-regulatory');
   genes.push(gene);
   if(genes.length<82&&R()<rate*.8){
    genes.push(mutateGene(source,R()<.07));changes.push('gene-duplication');
   }
  }
  if(genes.length<80&&R()<rate*2.1){
   const at=(R()*(genes.length+1))|0;
   genes.splice(at,0,freshGene(pick(GENES)));changes.push('new-developmental-module');
  }
  if(genes.length>4&&R()<rate*.21){
   const at=(R()*(genes.length-2))|0;
   const shift=2+((R()*Math.min(7,genes.length-at))|0);
   genes.splice(at,shift,...genes.slice(at,at+shift).reverse());
   changes.push('segment-inversion');
  }
  if(genes.length>5&&R()<rate*.24){
   const i=(R()*genes.length)|0,j=(R()*genes.length)|0;
   [genes[i],genes[j]]=[genes[j],genes[i]];changes.push('regulatory-transposition');
  }
  if(!genes.some(g=>g.kind==='axis'))genes.unshift(freshGene('axis'));
  genes=genes.slice(0,84);
  const loci=traitNames.map((_,i)=>{
   const a=x.loci?.[i]??.5,b=other.loci?.[i]??a;
   const inherited=R()<.5?a:b;
   return C(inherited+(R()<rate*1.1?rand(-.22,.22):0),0,1);
  });
  const regs=Array.from({length:4},(_,i)=>{
   const a=x.regulators?.[i%Math.max(1,x.regulators.length)]??.5;
   const b=other.regulators?.[i%Math.max(1,other.regulators.length)]??.5;
   return C((R()<.5?a:b)+(R()<rate*1.2?rand(-.24,.24):0),0,1.5);
  });
  const chooseTrait=(k,variance,lo,hi)=>C((allele()[k]??.5)+
   (R()<rate?rand(-variance,variance):0),lo,hi);
  const choice=allele();
  if(R()<rate*.13)changes.push('developmental-symmetry');
  const childGenome={
   development:genes,regulators:regs,loci,chromosomes:genes.map((_,i)=>Math.floor(i/4)),
   anatomy:inheritedAnatomy(x,other,rate),
   pigment:wrap((R()<.5?x.pigment:other.pigment)+(R()<rate*1.7?rand(-30,30):0),360),
   saturation:chooseTrait('saturation',.16,.2,1),
   bilateral:R()<rate*.13?!x.bilateral:x.bilateral,
   radial:R()<rate*.1?!x.radial:!!x.radial,
   reproduction:R()<rate*.11?(x.reproduction==='clonal'?'facultative':'clonal'):choice.reproduction,
   mating:chooseTrait('mating',.18,0,1),
   latency:chooseTrait('latency',5,4,90),
   plasticity:chooseTrait('plasticity',.14,0,1),
   brainGrowth:chooseTrait('brainGrowth',.15,0,1),
   sensoryBias:chooseTrait('sensoryBias',.3,-1.5,1.5),
   metabolicTradeoff:chooseTrait('metabolicTradeoff',.13,0,1),
   temperatureOpt:chooseTrait('temperatureOpt',.12,.03,.97),
   moistureOpt:chooseTrait('moistureOpt',.12,.03,.97),
   mutationRate:chooseTrait('mutationRate',.012,.015,.29),
   ecologyBias:chooseTrait('ecologyBias',.14,-1,1),
   trophicBias:chooseTrait('trophicBias',.12,-1,1),
   mutations:(x.mutations||0)+changes.length,
   mutationHistory:changes.slice(-8)
  };
  return childGenome;
 }
 function phenotype(genome,stage=1){
  const g=genome||{},genes=g.development||[],loci=g.loci||[];
  const maturity=C(stage,.17,1.35),pigment=Number(g.pigment)||160;
  const nodes=[{x:0,y:0,r:.34*maturity,type:'core',hue:pigment,parent:-1,tissue:0}];
  let tips=[{x:0,y:0,dir:0,parent:0}];
  let sensing=.22,motor=.28,armor=.04,storage=.12,communication=.06,cost=.11,forage=.13;
  let manipulation=0,aquatic=0,anchoring=0,gliding=0,processing=0;
  let predation=0,photosynthesis=0,symbiosis=0,immune=0;
  let eyeCount=0,appendages=0,activeGenes=0;
  const reg=g.regulators||[.5,.5],bodyScale=.55+(loci[6]??.5)*.8;
  const tissueCount=new Uint16Array(5);
  for(let i=0;i<genes.length&&nodes.length<140;i++){
   const gene=genes[i];if(!gene?.kind)continue;
   const a=(reg[i%reg.length]??.5);
   const b=(loci[(i+(gene.tissue||0))%Math.max(1,loci.length)]??.5);
   const epistasis=(loci[6]??.5)*(loci[7]??.5)-.25;
   const activation=(gene.promoter??.5)*.36+a*.38+b*.36+
    (gene.enhancer??0)*.20+epistasis*.16-(gene.repressor??0)*.20+
    (gene.regulator??0)*.10;
   if(activation<((gene.on??.5)*.59))continue;
   const expr=C(activation,.24,1.65),expressed=
    C((gene.repeat||1)+(activation>.9?1:0),1,5);
   const fork=(gene.sym&&g.bilateral?2:1)*(gene.kind==='branch'&&g.radial?2:1);
   const starting=tips[(i*7+Math.floor(expr*4))%tips.length]||tips[0];
   activeGenes++;
   for(let k=0;k<expressed&&nodes.length<140;k++)for(let side=0;side<fork&&nodes.length<140;side++){
    const radialSide=g.radial?(side/fork)*TAU:0;
    const spread=fork>1?(side%2===0?1:-1)*(.22+Math.abs(gene.angle||0)*.7):(gene.angle||0);
    const direction=starting.dir+spread+radialSide+
     (gene.orientation||0)*.18+k*.17+(gene.pattern||0)*.04;
    const length=(.18+(gene.len||.6)*.60)*maturity*bodyScale*expr;
    const xx=starting.x+Math.cos(direction)*length;
    const yy=starting.y+Math.sin(direction)*length;
    const idx=nodes.length,r=C((gene.width||.3)*.33*maturity*bodyScale*(.72+expr*.37),.055,.44);
    nodes.push({x:xx,y:yy,r,type:gene.kind,hue:wrap(pigment+(gene.pigment||0)*85,360),
     parent:starting.parent,tissue:gene.tissue||0,elastic:gene.elastic||.2,
     pattern:gene.pattern||0});
    tissueCount[(gene.tissue||0)%5]++;
    if((gene.kind==='axis'||gene.kind==='branch'||gene.kind==='joint'||
      gene.kind==='vascular'||gene.kind==='muscle')&&tips.length<48)
      tips.push({x:xx,y:yy,dir:direction,parent:idx});
    const gain=length*(.20+.12*expr);
    cost+=.028+gain*.047+r*.015;
    if(SENSE.has(gene.kind)){sensing+=gain*.45;eyeCount++;}
    if(MOBILITY.has(gene.kind)){motor+=gain*.29;appendages++;}
    if(MANIPULATION.has(gene.kind))manipulation+=gain*.35;
    if(WATER.has(gene.kind))aquatic+=gain*.29;
    if(gene.kind==='root'||gene.kind==='branch'||gene.kind==='adhesion')anchoring+=gain*.28;
    if(gene.kind==='sail'||gene.kind==='membrane'||gene.kind==='feather')gliding+=gain*.30;
    if(gene.kind==='mandible'||gene.kind==='filter'||gene.kind==='grip'||gene.kind==='digest')processing+=gain*.22;
    if(DEFENSE.has(gene.kind))armor+=gain*.35;
    if(gene.kind==='storage'||gene.kind==='vascular')storage+=gain*.26;
    if(PRODUCERS.has(gene.kind))forage+=gain*.27;
    if(SIGNAL.has(gene.kind))communication+=gain*.20;
    if(PREDATION.has(gene.kind))predation+=gain*.39;
    if(gene.kind==='photosynth'||gene.kind==='stomata')photosynthesis+=gain*.41;
    if(gene.kind==='adhesion'||gene.kind==='gland')symbiosis+=gain*.2;
    if(gene.kind==='gland'||gene.kind==='shell'||gene.kind==='plate')immune+=gain*.2;
   }
  }
  const phenotypeTraits={
   sensing:C(sensing*(.68+(loci[2]??.5)*.85),.1,5),
   motor:C(motor*(.58+(loci[0]??.5)*1.1),.08,5),
   armor:C(armor*(.5+(loci[4]??.5)),0,5),
   storage:C(storage*(.7+(loci[7]??.5)),.08,5),
   forage:C(forage*(.6+(loci[1]??.5)*1.1),.05,5),
   communication:C(communication*(.6+(loci[5]??.5)),0,4),
   manipulation:C(manipulation*(.5+(loci[9]??.5)*1.2),0,5),
   aquatic:C(aquatic*(.7+(g.moistureOpt??.5)),0,5),
   anchoring:C(anchoring,0,5),
   gliding:C(gliding,0,5),
   processing:C(processing,0,5),
   predation:C(predation*(.5+(loci[3]??.5)),0,4),
   photosynthesis:C(photosynthesis*(.4+(loci[11]??.5)*1.2),0,4),
   symbiosis:C(symbiosis*(.7+(loci[10]??.5)),0,4),
   immunity:C(immune,0,4),
   tempOpt:C(g.temperatureOpt??.5,.02,.98),
   moistureOpt:C(g.moistureOpt??.5,.02,.98),
   cost:0
  };
  const anatomy=g.anatomy||{};
  phenotypeTraits.posture=C(anatomy.posture??.5,0,1);
  phenotypeTraits.limbPairs=C(anatomy.limbPairs||2,1,5);
  phenotypeTraits.headRatio=C(anatomy.head??.7,.24,1.65);
  phenotypeTraits.bodyLength=C(anatomy.length??.85,.30,1.8);
  phenotypeTraits.tail=C(anatomy.tail??.4,0,1);
  phenotypeTraits.fur=C(anatomy.fur??.25,0,1);
  phenotypeTraits.feathers=C(anatomy.feathers??.2,0,1);
  phenotypeTraits.scales=C(anatomy.scales??.2,0,1);
  phenotypeTraits.digits=C(anatomy.digits||3,1,7);
  phenotypeTraits.boneDensity=C(anatomy.boneDensity??.5,.08,1.1);
  phenotypeTraits.face=C(anatomy.face??.5,0,1);
  // Morphology is functional: skeleton and covering change motor/handling
  // capacity and metabolic costs. A rendered body plan reflects the state.
  phenotypeTraits.motor*=.83+phenotypeTraits.limbPairs*.065+
   phenotypeTraits.boneDensity*.09;
  phenotypeTraits.manipulation*=.76+phenotypeTraits.posture*.30+
   phenotypeTraits.digits*.036;
  phenotypeTraits.sensing*=.92+phenotypeTraits.headRatio*.14;
  phenotypeTraits.armor+=phenotypeTraits.scales*.17;
  phenotypeTraits.gliding+=phenotypeTraits.feathers*.14;
  phenotypeTraits.cost=C(cost+nodes.length*.008+
   phenotypeTraits.sensing*.031+phenotypeTraits.manipulation*.034+
   phenotypeTraits.armor*.044+phenotypeTraits.motor*.055+
   phenotypeTraits.predation*.053+phenotypeTraits.photosynthesis*.020+
   phenotypeTraits.limbPairs*.013+phenotypeTraits.fur*.025+
   phenotypeTraits.feathers*.026+phenotypeTraits.boneDensity*.028,.08,9);
  let trophic='grazer';
  if(phenotypeTraits.photosynthesis>.29&&phenotypeTraits.predation<.25)trophic='producer';
  else if(phenotypeTraits.predation>.29&&phenotypeTraits.photosynthesis<.40)trophic='predator';
  else if(phenotypeTraits.predation>.22&&phenotypeTraits.photosynthesis>.16)trophic='omnivore';
  else if(phenotypeTraits.symbiosis>.2&&phenotypeTraits.predation<.2)trophic='symbiont';
  const locomotion=phenotypeTraits.motor<.55?'sessile':
   phenotypeTraits.aquatic>phenotypeTraits.motor*.7?'swimmer':
   phenotypeTraits.gliding>.4?'glider':
   phenotypeTraits.anchoring>.45?'crawler':'walker';
  return{
   nodes,functions:phenotypeTraits,segments:nodes.length,eyes:eyeCount,
   appendages,symmetry:!!g.bilateral,color:pigment,trophic,locomotion,
   score:nodes.length+eyeCount*2+appendages*3+activeGenes*2,
   geneticComplexity:genes.length,expressedGenes:activeGenes,
   tissueCount:Array.from(tissueCount)
  };
 }
 function distance(a,b){
  const p=a?.development||[],q=b?.development||[],m=Math.max(p.length,q.length),n=Math.min(p.length,q.length);
  let total=Math.abs(p.length-q.length)*1.5;
  for(let i=0;i<n;i++){
   if(p[i].kind!==q[i].kind)total+=1.3;
   total+=Math.abs((p[i].angle||0)-(q[i].angle||0))*.15+
    Math.abs((p[i].len||0)-(q[i].len||0))*.4+
    Math.abs((p[i].promoter??.5)-(q[i].promoter??.5))*.22+
    Math.abs((p[i].on||0)-(q[i].on||0))*.18;
  }
  const la=a?.loci||[],lb=b?.loci||[];
  for(let i=0;i<Math.min(la.length,lb.length);i++)total+=Math.abs(la[i]-lb[i])*.21;
  total+=Math.abs((a?.temperatureOpt??.5)-(b?.temperatureOpt??.5))*.8;
  total+=Math.abs((a?.moistureOpt??.5)-(b?.moistureOpt??.5))*.8;
  const aa=a?.anatomy||{},ba=b?.anatomy||{};
  total+=Math.abs((aa.posture??.5)-(ba.posture??.5))*.72+
   Math.abs((aa.limbPairs??2)-(ba.limbPairs??2))*.31+
   Math.abs((aa.bodyLength??aa.length??.85)-(ba.bodyLength??ba.length??.85))*.35+
   Math.abs((aa.tail??.4)-(ba.tail??.4))*.22+
   Math.abs((aa.fur??.25)-(ba.fur??.25))*.18;
  return total/Math.max(2,m);
 }
 function evaluateForage(adapt,seedValue){
  let state=(seedValue||1)|0;
  function r(){state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296;}
  const Q=[[0,0],[0,0]],rate=C(adapt,.05,.9);
  for(let t=0;t<160;t++){
   const target=r()<.5?0:1,sensed=r()<.78?target:1-target;
   const action=r()<.25?(r()<.5?0:1):(Q[sensed][1]>Q[sensed][0]?1:0);
   const reward=action===target?1:0;Q[sensed][action]+=rate*(reward-Q[sensed][action]);
  }
  let trained=0,control=0;
  for(let i=0;i<240;i++){
   const target=r()<.5?0:1,sensed=r()<.78?target:1-target;
   trained+=(Q[sensed][1]>Q[sensed][0]?1:0)===target?1:0;
   control+=(r()<.5?0:1)===target?1:0;
  }
  return{trained:+(trained/240).toFixed(3),control:+(control/240).toFixed(3),
   improvement:+((trained-control)/240).toFixed(3),seed:seedValue,
   task:'reward-driven cue classification',trials:240};
 }
 return{founder,child,phenotype,distance,evaluateForage};
}
root.V7Genetics={create};
})(typeof self!=='undefined'?self:globalThis);
