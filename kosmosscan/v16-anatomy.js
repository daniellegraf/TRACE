/* KOSMOSSCAN V16 · LIFE FORMS
 * Deterministic species-influenced anatomy, never random population props.
 * 2.5D silhouettes are visual interpretations of observed genotype/phenotype:
 * function, locomotion, symmetry, limbs, tissue and sensory morphology.
 * No claim that these organisms are literally Homo sapiens or Earth animals.
 * Stable cached sprites make anatomical detail affordable at high population.
 */
(function(root){
'use strict';
const TAU=Math.PI*2;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const hash=n=>{let h=n|0;h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return(h^(h>>>16))>>>0};
const rgb=(r,g,b)=>'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(b)+')';
const hs=(h,s,l,a=1)=>'hsla('+((h%360+360)%360)+','+s+'%,'+l+'%,'+a+')';
const choices={
 skin:['#d4a47f','#ae7d59','#edc8a9','#875e48','#c29176','#e0bfa1','#6b4d40'],
 fur:['#cbb08b','#967451','#5f6261','#c4c6b8','#a77b54','#775c48','#b8a69e'],
 feathers:['#d4bd86','#7c9a9d','#ac815e','#768873','#c5c7bf','#84745a'],
 scales:['#66ada5','#7296b2','#c9a76e','#75947a','#aba8c5','#a2c6bd']
};
function ellipse(ctx,x,y,rx,ry,fill,stroke,width=1){
 ctx.beginPath();ctx.ellipse(x,y,Math.max(.15,rx),Math.max(.15,ry),0,0,TAU);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function path(ctx,points,color,stroke='#263c3a',width=2){
 ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));
 ctx.closePath();ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()}
}
function bone(ctx,points,width,color,light){
 ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 ctx.moveTo(points[0][0],points[0][1]);
 for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
 ctx.strokeStyle='#263737';ctx.lineWidth=width+3;ctx.stroke();
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 if(light){ctx.strokeStyle=light;ctx.lineWidth=Math.max(.7,width*.23);ctx.stroke()}
}
function silk(ctx,x,y,rx,ry,color,shadow){
 const g=ctx.createRadialGradient(x-rx*.22,y-ry*.25,1,x,y,Math.max(rx,ry)*1.27);
 g.addColorStop(0,shadow||'#f1e2c6');g.addColorStop(.4,color);
 g.addColorStop(1,'#33413c');
 ellipse(ctx,x,y,rx,ry,g,'#263b3b',1.8);
}
function eye(ctx,x,y,size,iris='#2b564d'){
 ellipse(ctx,x,y,size,size*.84,'#f8f2e7','#374644',.9);
 ellipse(ctx,x+size*.22,y,size*.48,size*.65,iris);
 ellipse(ctx,x+size*.3,y-size*.19,size*.17,size*.22,'#ffffff');
}
function whiskers(ctx,x,y,orientation=1){
 ctx.strokeStyle='#ece3d1';ctx.lineWidth=1.1;
 for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x,y);
 ctx.quadraticCurveTo(x+28*orientation,y+(i-1)*15,x+45*orientation,y+(i-1)*22);ctx.stroke()}
}
function foliage(ctx,stemX,stemY,length,h,color,n){
 bone(ctx,[[stemX,stemY],[stemX,stemY-length]],h,'#57764a','#9ebc79');
 for(let i=0;i<n;i++){
  const y=stemY-length*(.14+i/Math.max(1,n)*.80),d=i%2?1:-1;
  path(ctx,[[stemX,y],[stemX+30*d,y-18],[stemX+52*d,y-29],[stemX+24*d,y+2]],
   color,'#34564c',1.3);
  bone(ctx,[[stemX,y],[stemX+32*d,y-12]],1.3,'#d1d39b');
 }
}
function form(data){
 if(data.lifeKind==='human')return 'biped';
 if(data.lifeKind==='cow')return 'herbivore';
 if(data.lifeKind==='fish')return 'fish';
 if(data.lifeKind==='bird')return 'bird';
 if(data.lifeKind==='plant')return 'flora';
 if(data.bodyPlan&&['hunter','herbivore','armored','arthropod','bird','bat',
  'fish','cephalopod','flora','lifeform'].includes(data.bodyPlan))return data.bodyPlan;
 const m=data.morphology||data.body?.functions||{};
 const kind=data.locomotion||data.body?.locomotion||'walker';
 const limbs=Number(data.limbs||data.appendages||data.body?.appendages||0);
 const segments=Number(data.segments||data.body?.segments||1);
 const trophic=data.trophic||data.body?.trophic||'grazer';
 if(kind==='sessile' || (m.photosynthesis||0)>.40&&(m.motor||0)<.58)return'flora';
 if(kind==='swimmer'){
  if((m.manipulation||0)>.60&&limbs>=6)return'cephalopod';
  return'fish';
 }
 if(kind==='glider'||(m.gliding||0)>.46||
   (m.feathers||0)>.83&&(m.limbPairs||2)<=2){
  return (m.predation||0)>.68?'bat':'bird';
 }
 // Human-like bipedal appearance requires real inherited upright posture,
 // at least two functional limb pairs and sufficient sensing/manipulation.
 const posture=m.posture??.5,limbPairs=m.limbPairs??2;
 if((m.symmetry||data.symmetry)&&limbs>=2&&limbPairs<=2&&
  (m.manipulation||0)>.40&&(m.motor||0)>.57&&
  (m.sensing||0)>.26&&posture>.63){
  return'biped';
 }
 if(limbPairs>=3&&(m.motor||0)>.37||limbs>=9&&posture<.65||
   (segments>30&&(m.armor||0)>.52))return'arthropod';
 if((m.armor||0)>1.1&&(m.motor||0)<1.9)return'armored';
 if(limbs>=3||kind==='walker'||kind==='crawler'){
  return (m.predation||0)>.43||trophic==='predator'?'hunter':'herbivore';
 }
 return'lifeform';
}
function traits(data){
 const m=data.morphology||data.body?.functions||{};
 const h=hash(Math.imul(data.id||1,1933)^Math.imul(data.speciesId||1,8917));
 return{type:form(data),isHuman:data.lifeKind==='human',sex:data.sex||null,
  bodyPlan:data.bodyPlan||null,key:h,skin:choices.skin[h%choices.skin.length],
  fur:choices.fur[(h>>>3)%choices.fur.length],
  feather:choices.feathers[(h>>>8)%choices.feathers.length],
  scale:choices.scales[(h>>>13)%choices.scales.length],
  pigment:Number(data.color||160),m,limbs:Number(data.limbs||0),
  nodes:data.nodes||[],segments:data.segments||1};
}
function organicPattern(ctx,t,shade){
 const nodeCount=Math.min(42,t.nodes.length),h=t.key;
 for(let i=0;i<nodeCount;i++){
  const n=t.nodes[i],kind=n.type||'';
  const theta=((i*2.3999632)+(h%21)*.21),rr=(i%5)*3+4;
  if(['spine','horn','stinger','mandible'].includes(kind)){
   const x=165+Math.sin(theta)*rr*2.1,y=124+Math.cos(theta)*rr*.63;
   path(ctx,[[x-5,y+4],[x,y-9-rr*.4],[x+5,y+4]],shade,'#364345',.8);
  }
  if(['scale','plate','shell','muscle','axis','vascular'].includes(kind)&&i%3===0){
   const x=127+Math.sin(theta)*34,y=137+Math.cos(theta)*18;
   ellipse(ctx,x,y,2.4,1.5,hs(t.pigment,33,77,.27));
  }
 }
}
function drawBiped(ctx,t){
 const x=128,skin=t.skin,shade='#4b4d42',hair=t.fur;
 const feminine=t.isHuman&&t.sex==='female';
 // Anatomically coherent head, shoulders, torso, arms, hips, knees, feet.
 // The species can have different colors, horn/hair and proportions by genes.
 const stance=(t.key%5-2)*1.8,armW=13+(t.m.manipulation||0)*2;
 bone(ctx,[[110,174],[104,207],[98,243]],17,skin,'#f1dcc7');
 bone(ctx,[[144,174],[154,207],[163,243]],17,skin,'#f1dcc7');
 ellipse(ctx,98,244,16,6,hair,'#303a39',1.3);
 ellipse(ctx,167,244,16,6,hair,'#303a39',1.3);
 silk(ctx,x,144,feminine?32:36,47,skin,'#f1ddc2');
 silk(ctx,x,183,27,17,skin,'#ebc8aa');
 if(t.isHuman){
  // Readable everyday clothing: shoes, trousers, tunic and short sleeves.
  const jacket=hs(t.pigment+(t.key%5)*7,34+(t.key%16),36+(t.key%11)),fabric=hs(t.pigment+25,20+(t.key%18),27);
  bone(ctx,[[110,174],[104,207],[98,236]],14,fabric);
  bone(ctx,[[144,174],[154,207],[163,236]],14,fabric);
  path(ctx,[[104,110],[126,119],[151,110],[156,160],[143,177],
   [111,177],[99,157]],jacket,'#354644',2);
  path(ctx,[[110,110],[99,115],[86,150],[99,159],[113,129]],
   jacket,'#354644',1.7);
  path(ctx,[[148,111],[158,116],[170,149],[158,158],[146,129]],
   jacket,'#354644',1.7);
  path(ctx,[[111,177],[145,177],[147,192],[130,194],[110,192]],
   fabric,'#354644',1.1);
  if(feminine){
   if((t.key>>>5)%2)
    path(ctx,[[111,174],[145,174],[153,209],[105,209]],jacket,'#354644',1.5);
   else{
    path(ctx,[[110,177],[126,184],[127,226],[108,232]],fabric,'#354644',1.2);
    path(ctx,[[129,184],[146,177],[152,232],[131,226]],fabric,'#354644',1.2);
   }
  }
 }
 bone(ctx,[[105,120],[87,151],[80+stance,184]],armW,skin,'#f1ddc6');
 bone(ctx,[[150,120],[171,154],[179-stance,183]],armW,skin,'#f1ddc6');
 for(const xx of [79+stance,179-stance]){
  ellipse(ctx,xx,190,8,11,skin,'#544f43',1);
  for(let k=0;k<4;k++)
   bone(ctx,[[xx-5+k*3,194],[xx-5+k*3,205]],2.2,skin);
 }
 bone(ctx,[[128,105],[128,112]],20,skin,'#e1ba95');
 silk(ctx,128,80,feminine?27:29,34,skin,'#ebd4bd');
 // Ears, eyebrow and nose give a visible facial plane.
 ellipse(ctx,100,81,5,10,skin,'#684a3d',.7);
 ellipse(ctx,156,81,5,10,skin,'#684a3d',.7);
 const hairLength=12+(t.key%13)+(feminine?24:0);
 path(ctx,[[101,73],[107,51],[128,40],[153,55],[156,72],
  [144,60],[131,64],[112,61]],hair,'#3b3e39',1);
 if((t.m.armor||0)>.7){
  path(ctx,[[103,110],[128,97],[152,110],[153,151],[128,167],[102,153]],
  hs(t.pigment,31,53,.77),'#67736c',1.2);
 }
 eye(ctx,117,78,4.2);eye(ctx,139,78,4.2);
 bone(ctx,[[127,84],[126,98],[132,99]],1.8,'#895d4b');
 ctx.strokeStyle='#704c45';ctx.lineWidth=1.8;ctx.beginPath();
 ctx.moveTo(117,106);ctx.quadraticCurveTo(129,113,139,104);ctx.stroke();
 if(hairLength>17){
  bone(ctx,[[107,56],[98,89]],feminine?9:5,hair);
  bone(ctx,[[148,55],[158,91]],feminine?9:5,hair);
 }
 if(feminine){
  const long=(t.key>>>8)%3!==0;
  if(long){
   path(ctx,[[102,59],[94,72],[91,113],[103,137],[109,115],[107,67]],hair,'#484638',1.4);
   path(ctx,[[150,56],[163,75],[164,120],[153,140],[148,112],[151,68]],hair,'#484638',1.4);
  }
 }else if(t.isHuman&&(t.key>>>7)%5===0){
  path(ctx,[[111,108],[128,113],[145,106],[135,122],[120,122]],hair,'#564e43',.8);
 }
 // Genetic ornamental sensory structures may be present without clothing.
 if(t.nodes.some(n=>n.type==='horn'||n.type==='antenna'))
  for(const s of [-1,1])path(ctx,[[128+s*16,51],[128+s*24,26],[128+s*25,56]],
   '#aa9475','#564c3b',1.2);
}
function drawQuadruped(ctx,t,hunter){
 const coat=t.fur,head=hunter?'#aa9172':coat,h=t.key;
 const longEar=!hunter&&h%3===0;
 // Four limb pairs, paws/hooves, tail, barrel chest, neck and head.
 bone(ctx,[[93,153],[90,194],[83,224]],13,coat,'#e2cfad');
 bone(ctx,[[166,155],[176,194],[173,223]],13,coat,'#d8c6a9');
 silk(ctx,129,139,hunter?63:68,hunter?35:39,coat,'#e2d2b7');
 bone(ctx,[[105,163],[106,194],[110,225]],15,coat,'#e4d3b7');
 bone(ctx,[[161,168],[159,195],[154,225]],15,coat,'#dfcdb4');
 for(const x of [83,110,154,173])ellipse(ctx,x,226,11,6,
  hunter?'#4b4d48':'#80755d','#354640',1.4);
 // Curved tail: species-derived length, curling and ornament.
 const tipY=84+(h%41);
 bone(ctx,[[71,136],[47,117],[27,tipY]],10,coat,'#ddc9ae');
 if(hunter&&h%2===0)ellipse(ctx,26,tipY,17,12,coat);
 bone(ctx,[[171,122],[184,111],[195,115]],25,coat,'#e3cfb2');
 silk(ctx,204,107,hunter?28:25,hunter?27:30,head,'#ead2ba');
 const earY=longEar?49:71;
 path(ctx,[[189,89],[186,earY],[204,84]],coat,'#594e43',1.8);
 path(ctx,[[214,88],[230,earY+4],[223,103]],coat,'#594e43',1.8);
 ellipse(ctx,222,127,23,hunter?12:15,coat,'#394c46',1);
 ellipse(ctx,239,125,7,5,'#39413c');
 eye(ctx,207,101,5.1,hunter?'#b18d44':'#3e6659');
 ctx.strokeStyle='#695443';ctx.lineWidth=1.8;ctx.beginPath();
 ctx.moveTo(229,135);ctx.lineTo(213,141);ctx.stroke();
 if(hunter){whiskers(ctx,224,132,1);
  for(let i=0;i<3;i++)path(ctx,[[209+i*7,138],[213+i*7,148],[216+i*7,139]],'#ece2c6',null);}
 else if(h%2===0)for(let i=0;i<4;i++)ellipse(ctx,97+i*17,131,5,4,'#e9dbbd');
 organicPattern(ctx,t,'#cdbd9a');
}
function drawBird(ctx,t,bat=false){
 const h=t.key,color=t.feather,accent=hs(t.pigment,46,54);
 bone(ctx,[[114,171],[107,206],[101,223]],7,bat?'#796861':color);
 bone(ctx,[[148,171],[158,208],[160,222]],7,bat?'#796861':color);
 for(let i=0;i<3;i++){
  bone(ctx,[[101,223],[91+i*7,235]],2.4,'#a88a64');
  bone(ctx,[[160,223],[150+i*7,235]],2.4,'#a88a64');
 }
 path(ctx,[[91,166],[52,205],[75,158]],color,'#4e625e',1.4);
 silk(ctx,133,141,42,46,color,'#d1c5a5');
 const wingSpan=bat?80:60;
 for(const side of [-1,1]){
  const sx=130+side*23;
  path(ctx,[[sx,121],[sx+side*wingSpan,92],[sx+side*(wingSpan+20),146],
    [sx+side*39,174]],bat?'#736b66':accent,'#4b5c5b',2);
  for(let k=0;k<5;k++)bone(ctx,[[sx+side*9,128],
   [sx+side*(wingSpan*.7+k*4),112+k*7]],bat?1.4:3,
   hs(t.pigment+k*9,36,57),null);
 }
 bone(ctx,[[135,115],[148,100]],12,color,'#dcd3b1');
 silk(ctx,153,84,22,22,color,'#e8dfc7');
 path(ctx,[[168,81],[194,90],[169,101]],'#d6a168','#715740',1.6);
 eye(ctx,159,79,4.3);
 if(h%3===0)for(let i=0;i<3;i++)bone(ctx,[[141,68],[137+i*8,49]],3.8,accent);
}
function drawFish(ctx,t,cephalopod=false){
 const color=t.scale,accent=hs(t.pigment,50,59),h=t.key;
 if(cephalopod){
  for(let i=0;i<8;i++){
   const shift=(i-3.5)*12;
   ctx.strokeStyle=color;ctx.lineWidth=11;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(128+shift*.2,169);
   ctx.bezierCurveTo(125+shift,196,126+shift*1.3,207,127+shift*1.5,232);
   ctx.stroke();
   for(let j=0;j<3;j++)ellipse(ctx,128+shift*.2+shift*j*.43,
    178+j*15,2.8,2,'#d6ddd1');
  }
  silk(ctx,128,127,52,61,color,'#cae0c9');
  for(const xx of [107,149])eye(ctx,xx,117,8,'#455c75');
  path(ctx,[[95,159],[76,137],[95,107]],color,'#3e6570');
  path(ctx,[[161,159],[180,137],[162,107]],color,'#3e6570');
  return;
 }
 // Torpedo body with continuous tail, fins, gills, eyes and overlapping
 // scale rows — functionally fish-like morphology selected by aquatic genome.
 path(ctx,[[80,139],[33,99],[39,180]],color,'#446676',1.8);
 path(ctx,[[99,127],[128,77],[152,135]],accent,'#446b71',1.8);
 path(ctx,[[118,161],[147,209],[169,158]],accent,'#446b71',1.8);
 silk(ctx,152,139,89,43,color,'#b8e4de');
 path(ctx,[[135,126],[156,142],[135,160]],accent,'#3b6874',1.1);
 for(let i=0;i<8;i++)for(let j=0;j<3;j++){
  const x=95+i*15,y=118+j*16;
  if(Math.abs(x-152)/89> .85)continue;
  ctx.strokeStyle=hs(t.pigment+25,32,82,.48);ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(x,y,6,-Math.PI*.65,Math.PI*.52);ctx.stroke();
 }
 for(let i=0;i<4;i++)bone(ctx,[[197+i*3,122],[193+i*3,157]],.8,'#d0e0d7');
 eye(ctx,211,124,7.5,'#374f5d');
 path(ctx,[[228,147],[236,153],[223,154]],'#395c62',null);
 if(h%3===0)for(let i=0;i<3;i++)bone(ctx,
  [[131+i*9,153],[109+i*9,189]],3,accent);
}
function drawArthropod(ctx,t){
 const shell=t.scale,accent=hs(t.pigment,34,53);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=95+i*32;
  bone(ctx,[[x,139],[x+side*(25+i*2),156+i*6],
   [x+side*(48-i*5),207+i*4]],6,shell,accent);
 }
 for(let i=0;i<4;i++){
  const x=93+i*28;
  silk(ctx,x,142,24-i*2.5,29-i,shell,'#dbe6ca');
  ellipse(ctx,x-7,133,8,7,accent);
 }
 silk(ctx,171,134,30,31,shell,'#e5e3c9');
 eye(ctx,179,128,8);
 for(const side of [-1,1]){
  bone(ctx,[[174,111],[174+side*27,87],[173+side*38,66]],3.2,accent);
  for(let k=0;k<4;k++)ellipse(ctx,169+side*k*8,87-k*6,2.1,2.1,'#b8dba9');
 }
}
function drawFlora(ctx,t){
 const tone=hs(t.pigment,40,47),dark=hs(t.pigment+35,51,30);
 for(let side of [-1,1].values())for(let i=0;i<3;i++)
  bone(ctx,[[128,215],[128+side*(18+i*5),238],
   [128+side*(25+i*8),248]],6,'#866e52');
 foliage(ctx,128,220,125,10,tone,7);
 foliage(ctx,118,180,69,6,dark,5);
 foliage(ctx,144,189,78,6,hs(t.pigment+30,46,53),4);
 if((t.m.photosynthesis||0)>.5)
  for(let i=0;i<5;i++)ellipse(ctx,109+(i%3)*20,62+(i%2)*18,
   12,7,'#b8c676');
}
function drawArmored(ctx,t){
 drawQuadruped(ctx,t,false);
 const shell=t.scale;
 for(let i=0;i<5;i++){
  const x=86+i*20,y=132+Math.sin(i*1.3)*9;
  path(ctx,[[x-14,y],[x,y-20],[x+16,y-4],[x+5,y+15]],
   shell,'#53605e',2);
 }
}
function drawAbstract(ctx,t){
 silk(ctx,128,135,52,48,t.scale,'#e9dec6');
 for(const [i,n] of t.nodes.entries()){
  if(i>=32)break;
  const px=128+clamp(n.x||0,-5,5)*11,py=137+clamp(n.y||0,-5,5)*11;
  const radius=clamp((n.r||.14)*14,2,10);
  if(['eye','sensor','receptor'].includes(n.type))eye(ctx,px,py,radius*.7);
  else{
   bone(ctx,[[128,135],[px,py]],radius*1.25,hs(n.hue??t.pigment,48,57));
   ellipse(ctx,px,py,radius,radius*.75,hs(n.hue??t.pigment,50,62));
  }
 }
}
const cache=new Map(),MAX=340;
function sprite(data){
 const t=traits(data),stage=clamp(data.maturity??1,.15,1);
 const key=[data.id,data.speciesId||0,t.type,t.sex||'',data.bodyPlan||'',Math.round(stage*6),
  data.segments,t.key,data.color].join(':');
 if(cache.has(key))return{image:cache.get(key),type:t.type};
 const cv=document.createElement('canvas');cv.width=256;cv.height=288;
 const ctx=cv.getContext('2d');
 ctx.save();ctx.translate(0,7);
 // A genome's maturity determines body growth. Infants share recognizable
 // parental morphology, not a random new unrelated shape.
 const growth=.45+stage*.55;
 ctx.translate(128,140);ctx.scale(growth,growth);ctx.translate(-128,-140);
 switch(t.type){
  case'biped':drawBiped(ctx,t);break;
  case'herbivore':drawQuadruped(ctx,t,false);break;
  case'hunter':drawQuadruped(ctx,t,true);break;
  case'armored':drawArmored(ctx,t);break;
  case'bird':drawBird(ctx,t);break;
  case'bat':drawBird(ctx,t,true);break;
  case'fish':drawFish(ctx,t);break;
  case'cephalopod':drawFish(ctx,t,true);break;
  case'arthropod':drawArthropod(ctx,t);break;
  case'flora':drawFlora(ctx,t);break;
  default:drawAbstract(ctx,t);
 }
 ctx.restore();
 cache.set(key,cv);
 if(cache.size>MAX){
  for(const key of cache.keys()){cache.delete(key);if(cache.size<=MAX-65)break}
 }
 return{image:cv,type:t.type};
}
function organism(ctx,data,p,pxSize,now=0,selected=false){
 if(!data)return;
 const {image,type}=sprite(data),size=clamp(pxSize,5,140);
 const tall=type==='biped'||type==='flora'||type==='bird';
 const aspect=tall?1.22:type==='fish'||type==='herbivore'||type==='hunter'?1.0:1.10;
 const phase=(now*.0024+(data.id||0)*.62),mode=data.locomotion||'walker';
 const float=mode==='swimmer'?Math.sin(phase*1.8)*size*.055:
  Math.sin(phase)*size*.025;
 const turn=Math.sin(phase*.75)*(mode==='sessile'?.025:.065);
 ctx.save();ctx.translate(p.x,p.y+float);ctx.rotate(turn+(data.heading||0)*.13);
 ellipse(ctx,size*.11,size*.47,size*.44,size*.10,'rgba(9,24,24,.34)');
 if(selected){
  ctx.strokeStyle='#ffdc8c';ctx.lineWidth=clamp(size*.045,1.8,3);
  ctx.setLineDash([6,3]);
  ctx.beginPath();ctx.arc(0,0,size*.58+4,0,TAU);ctx.stroke();ctx.setLineDash([]);
 }
 const w=size,h=size*aspect;
 ctx.drawImage(image,-w*.5,-h*.5,w,h);
 ctx.restore();
}
function portrait(ctx,data,w=320,h=310){
 const {image,type}=sprite(data);ctx.clearRect(0,0,w,h);
 const size=Math.min(w*.79,h*.90);
 ctx.save();ctx.translate(w*.5,h*.52);
 const s=type==='fish'||type==='herbivore'||type==='hunter'?1.09:1;
 ctx.drawImage(image,-size*s*.5,-size*.53,size*s,size*1.07);
 ctx.restore();
 return type;
}
function clear(){cache.clear()}
root.KosmosAnatomyV16={organism,portrait,classify:form,traits,clear};
})(typeof window!=='undefined'?window:globalThis);
