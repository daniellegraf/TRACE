/* KOSMOSSCAN V13 — procedural 2.5D depiction from real simulated state.
  Pure deterministic art: never touches a simulation PRNG.
  Offscreen anatomical sprites are cached per actual organism identity/body
  and evicted; no invented traffic, buildings, jobs or lifeforms.
*/
(function(root){
'use strict';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=n=>{let v=(n|0)>>>0;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
const hue=(h,s=36,l=51)=>'hsl('+Math.round(h)+','+s+'%,'+l+'%)';
const TYPES={
 dwelling:{h:32,s:29,l:59},midrise:{h:168,s:18,l:58},highrise:{h:192,s:20,l:57},
 shop:{h:41,s:43,l:66},mall:{h:43,s:32,l:59},
 farm:{h:91,s:37,l:49},workshop:{h:37,s:33,l:51},
 academy:{h:174,s:26,l:59},power:{h:33,s:52,l:56},observatory:{h:184,s:30,l:63},
 exchange:{h:39,s:46,l:64},archive:{h:175,s:19,l:55},clinic:{h:128,s:22,l:64},
 council:{h:35,s:32,l:61},transport:{h:42,s:19,l:45},factory:{h:27,s:36,l:44},
 shipyard:{h:196,s:24,l:57},commons:{h:98,s:36,l:46},communication:{h:200,s:20,l:62}
};
function poly(ctx,points,color,stroke){
 ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));
 ctx.closePath();ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.85;ctx.stroke();}
}
function line(ctx,x1,y1,x2,y2,color,width=1){
 ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function ellipse(ctx,x,y,rX,rY,color){
 ctx.beginPath();ctx.ellipse(x,y,Math.max(.15,rX),Math.max(.15,rY),0,0,Math.PI*2);
 ctx.fillStyle=color;ctx.fill();
}
function strokeRoof(ctx,w,d,h,style,baseHue){
 const rooftop=hue(baseHue,33,66),light=hue(baseHue,29,75),dark=hue(baseHue,28,44);
 // Different architectural lineages emerge from documented builder morphology.
 if(style===0){ // Gable pitched roof
  poly(ctx,[[-w*.57,-h],[-w*.12,-h-d*.69],[w*.48,-h-d*.32],[w*.58,-h]],rooftop,light);
  poly(ctx,[[-w*.57,-h],[-w*.12,-h-d*.69],[w*.10,-h-d*.02]],dark);
 }else if(style===1){ // Round roof, advantageous in radial builders
  ctx.beginPath();ctx.moveTo(-w*.54,-h);ctx.bezierCurveTo(-w*.45,-h-d*1.25,w*.42,-h-d*1.42,w*.55,-h);
  ctx.closePath();ctx.fillStyle=rooftop;ctx.fill();
  line(ctx,-w*.4,-h-d*.22,w*.4,-h-d*.23,light,.8);
 }else if(style===2){ // Tiered terrace
  poly(ctx,[[-w*.54,-h],[w*.58,-h],[w*.4,-h-d*.15],[-w*.4,-h-d*.15]],rooftop,light);
  poly(ctx,[[-w*.37,-h-d*.2],[w*.4,-h-d*.2],[w*.27,-h-d*.48],[-w*.27,-h-d*.48]],dark);
  poly(ctx,[[-w*.24,-h-d*.50],[w*.30,-h-d*.5],[w*.17,-h-d*.73],[-w*.13,-h-d*.73]],light);
 }else if(style===3){ // Membrane / lightweight pavilion
  const peak=-h-d*(.82+(baseHue%8)*.02);
  poly(ctx,[[-w*.58,-h],[0,peak],[w*.58,-h]],rooftop,light);
  for(const x of [-.35,.35])line(ctx,x*w,-h,0,peak,'#3b4e45',.9);
 }else{ // Flat load-bearing roof
  poly(ctx,[[-w*.56,-h],[w*.30,-h-d*.34],[w*.62,-h-d*.25],[-w*.12,-h+d*.04]],rooftop,light);
 }
}
function building(ctx,city,asset,p,scale){
 const kind=asset.kind||'dwelling',t=TYPES[kind]||TYPES.dwelling;
 const architecture=asset.architecture||{},base=hash((asset.id||1)*1327+(city.style||0)*8191);
 const r=clamp(scale,3,33),sizeVariant=.82+((base>>>7)%80)/170;
 let w=r*sizeVariant*(kind==='mall'?2.50:kind==='shop'?1.45:
  kind==='factory'||kind==='academy'?1.45:kind==='highrise'?1.38:1.04);
 let depth=r*(kind==='exchange'||kind==='shipyard'||kind==='mall'?1.18:.78);
 const floors=clamp(asset.floors||architecture.floors||1,1,55);
 const stories=kind==='highrise'?Math.min(11,2+floors*.18):
  kind==='midrise'?Math.min(4.5,1.3+floors*.36):
  kind==='mall'?1.55:
  kind==='shop'?1.15:
  kind==='observatory'||kind==='communication'?2.9:
  kind==='power'||kind==='factory'?1.85:kind==='council'||kind==='academy'?1.46:1.0;
 let h=r*stories*(.52+((base>>>15)%60)/190);
  // Every real asset now owns a persistent geometry profile.
  w*=clamp(architecture.widthMultiplier||1,.55,2);
  depth*=clamp(architecture.depthMultiplier||1,.7,1.5);
  h*=clamp(architecture.heightMultiplier||1,.65,1.8);
 const biologicalStyle=architecture.radial?1:architecture.aquatic?3:
  architecture.segmented?2:(city.style||0)%5;
 const mainHue=(t.h+(architecture.hue||0)*.09+(city.style||0)*2+
   (architecture.accentHue||0))%360;
 ctx.save();ctx.translate(p.x,p.y);
 // Footprint shadow is hard-edged for clarity; not an atmospheric blur.
 ellipse(ctx,w*.18,h*.16,w*.74,depth*.54,'#111d1c88');
 if(kind==='farm'||kind==='commons'){
  // Geometric cultivated plots from actual constructed agricultural assets.
  const beds=Math.max(3,Math.min(7,3+((base>>>14)%5)));
  poly(ctx,[[-w*.76,-depth*.6],[w*.65,-depth*.75],[w*.82,depth*.47],[-w*.59,depth*.64]],
   kind==='farm'?'#6c7544':'#527951','#b8ad7b');
  for(let i=0;i<beds;i++){
   const x=-w*.60+i*w*1.2/(beds-1);
   line(ctx,x,-depth*.48,x+w*.16,depth*.41,i%2?'#b9b66f':'#bdcb83',
    clamp(r*.085,.85,3.8));
   for(let j=0;j<4;j++){
    const yy=-depth*.34+j*depth*.23;
    ellipse(ctx,x+yy*.10,yy,clamp(r*.055,1,3),clamp(r*.038,.8,2),'#557b45');
   }
  }
  if(kind==='farm'){
   line(ctx,-w*.67,-depth*.47,w*.63,-depth*.59,'#81b0ab',clamp(r*.08,1.3,3));
   line(ctx,-w*.66,depth*.49,w*.72,depth*.4,'#a5aaa0',1);
  }else{
   for(let n=0;n<3;n++)ellipse(ctx,w*(n/3-.3),-depth*.24,1.8+r*.055,2+r*.05,'#b3c18d');
  }
  if(architecture.form==='glass'){
    // A greenhouse roof appears only for a completed greenhouse farm.
    poly(ctx,[[-w*.57,-depth*.48],[-w*.12,-depth*.79],[w*.54,-depth*.42],
      [w*.65,depth*.34],[0,depth*.06],[-w*.53,depth*.44]],
      '#b7d9c199','#d2ece0');
    for(let i=0;i<5;i++){
      const xx=-w*.45+i*w*.22;
      line(ctx,xx,-depth*.49,xx+w*.11,depth*.32,'#ecf6dd',.8);
    }
   }
   ctx.restore();return;
  }
  if(kind==='transport'){
  poly(ctx,[[-w*.85,depth*.27],[w*.7,-depth*.45],[w*.86,-depth*.25],[-w*.72,depth*.44]],
   '#b9aa8a','#e3cda9');
  for(let i=0;i<4;i++){const x=w*(-.58+i*.36);
   line(ctx,x,depth*.22,x+w*.12,depth*.05,'#5e5547',1.3);}
  ctx.restore();return;
 }
 // Constructed podium
 poly(ctx,[[-w*.69,depth*.4],[w*.18,depth*.83],[w*.82,depth*.36],[-w*.07,-depth*.10]],
  '#4e594d','#9c9b7d');
 // Isometric walls and real height: all structures visibly dimensional
 poly(ctx,[[-w*.51,0],[w*.07,depth*.38],[w*.07,depth*.38-h],[-w*.51,-h]],
  hue(mainHue,t.s,t.l-13),hue(mainHue,18,35));
 poly(ctx,[[w*.07,depth*.38],[w*.62,-depth*.02],[w*.62,-depth*.02-h],[w*.07,depth*.38-h]],
  hue(mainHue,t.s,t.l-23),hue(mainHue,18,33));
 poly(ctx,[[-w*.51,-h],[w*.07,depth*.38-h],[w*.62,-depth*.02-h],[w*.02,-depth*.4-h]],
  hue(mainHue,t.s,t.l+7),hue(mainHue,20,78));
 const roofStyle=Number.isInteger(architecture.roofStyle)?architecture.roofStyle:
   kind==='highrise'||kind==='midrise'||kind==='mall'?4:
  kind==='observatory'?1:kind==='factory'?4:
  kind==='exchange'?3:biologicalStyle;
 strokeRoof(ctx,w,depth*.92,h,roofStyle,mainHue);
  const form=architecture.form;
  if(form==='solar'){
    // Solar geometry belongs only to a real power installation.
    for(let i=0;i<4;i++){
      ctx.fillStyle=i%2?'#344c62':'#42657a';
      ctx.fillRect(-w*.38+i*w*.19,-h-depth*.38,w*.16,depth*.26);
      line(ctx,-w*.38+i*w*.19,-h-depth*.15,
       -w*.22+i*w*.19,-h-depth*.15,'#c6e7dc',.75);
    }
  }else if(form==='green'){
    for(let i=0;i<4;i++)
      ellipse(ctx,-w*.38+i*w*.24,-h-depth*.23,
       Math.max(1,w*.075),Math.max(1,depth*.06),'#659a65');
  }else if(form==='twin'){
    poly(ctx,[[w*.03,-h],[w*.41,-h],[w*.39,-h-r*.42],[w*.05,-h-r*.42]],
     '#648d94','#c8e3dd');
    poly(ctx,[[-w*.40,-h],[-w*.12,-h],[-w*.15,-h-r*.29],[-w*.39,-h-r*.29]],
     '#698b96','#c8e3dd');
  }else if(form==='sawtooth'){
    for(let i=0;i<4;i++){
     const x=-w*.40+i*w*.23;
     poly(ctx,[[x,-h-depth*.22],[x+w*.12,-h-depth*.48],
      [x+w*.24,-h-depth*.22]],'#c5c6b3','#e2dfbd');
    }
  }else if(form==='glass'||form==='arcade'){
    poly(ctx,[[-w*.42,-h-depth*.13],[0,-h-depth*.56],[w*.43,-h-depth*.12]],
     '#a4cacaa8','#e1efda');
  }else if(form==='courtyard'){
    ctx.strokeStyle='#e7e2bc';ctx.lineWidth=1.6;
    ctx.strokeRect(-w*.29,-h-depth*.26,w*.53,depth*.21);
  }
  if(form==='stilt'){
   for(const x of [-.35,-.1,.16,.41])
    line(ctx,w*x,depth*.30,w*x,depth*.30+r*.34,'#75664b',Math.max(1,r*.07));
  }
  // Material-specific facades have visibly different geometry without any
  // fabricated floors, residents or functional facilities.
  if(architecture.facadeMaterial==='masonry'){
   for(let j=0;j<4;j++){
    const yy=-h*(.20+j*.17);
    line(ctx,-w*.49,yy,w*.07,yy+depth*.18,'#e6d9bb',.7);
    for(let i=0;i<3;i++)line(ctx,-w*.40+i*w*.14,yy,
      -w*.40+i*w*.14,yy+h*.035,'#e6d9bb',.7);
   }
  }else if(architecture.facadeMaterial==='timber'){
   for(let i=0;i<7;i++){
    const x=-w*.49+i*w*.075;
    line(ctx,x,-h*.9,x,-h*.1,'#b88d65',Math.max(.7,r*.045));
   }
  }else if(architecture.facadeMaterial==='glazed'){
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=-w*.42+i*w*.11,y=-h*.85+j*h*.18;
    ctx.fillStyle=(i+j)%3?'#8cb8c0':'#bcdde0';
    ctx.fillRect(x,y,Math.max(1,w*.083),Math.max(1,h*.095));
   }
  }
  // Carved modules physically depend on the constructed blueprint.
 const n=asset.modules?.length||3,details=Math.max(2,Math.min(6,n));
 for(let k=0;k<details;k++){
  const xx=-w*.35+k*w*.52/details;
  if(kind==='exchange'){
   poly(ctx,[[xx,-h*.19],[xx+w*.25,-h*.19],[xx+w*.25,-h*.45],[xx,-h*.45]],
    k%2?'#dbba80':'#855d49','#d7c6a9');
  }else{
   ctx.fillStyle=kind==='power'?'#e1ba65':'#233c3c';
   ctx.fillRect(xx,-h*.46,w*.12,clamp(r*.20,1.3,6));
   line(ctx,xx,-h*.46,xx+w*.12,-h*.46,'#ebd9af',.65);
  }
 }
 if(kind==='highrise'||kind==='midrise'){
  // Actual floor count controls visible vertical subdivision. Every window
  // row represents a persistent constructed building level, not a population dot.
  const count=Math.max(2,Math.floor(floors));
  const shown=Math.min(34,count),dy=h/(shown+.45);
  for(let f=0;f<shown;f++){
   const yy=-dy*(f+.65);
   line(ctx,-w*.46,yy,w*.48,yy+depth*.15,'#2d4a50',clamp(r*.055,.65,1.8));
   for(let j=0;j<3;j++){
    const xx=-w*.36+j*w*.14,ww=Math.max(.85,w*.073);
    ctx.fillStyle=f%3===0?'#ead9aa':'#70999a';
    ctx.fillRect(xx,yy-dy*.54,ww,Math.max(.7,dy*.36));
   }
   for(let j=0;j<2;j++){
    ctx.fillStyle=(j+f)%3===0?'#e4d7a7':'#6f9597';
    ctx.fillRect(w*(.12+j*.18),yy+depth*.13-dy*.45,
     Math.max(.85,w*.093),Math.max(.7,dy*.33));
   }
  }
  ctx.strokeStyle='#c8e1d7';ctx.lineWidth=1;
  ctx.strokeRect(-w*.54,-h,w*.56,h);
  if(kind==='highrise'){
   ctx.fillStyle='#455f65';ctx.fillRect(-w*.11,-h-depth*.38,w*.31,depth*.23);
   ctx.strokeStyle='#d2e7db';ctx.strokeRect(-w*.11,-h-depth*.38,w*.31,depth*.23);
  }
 }
 if(kind==='shop'||kind==='mall'){
  // Retail frontage can only exist for a completed market business.
  const units=kind==='mall'?5:2;
  for(let k=0;k<units;k++){
   const sx=-w*.39+k*w*.76/units,sw=w*.63/units;
   ctx.fillStyle=k%2?'#9a654f':'#e2af77';
   ctx.fillRect(sx,-h*.54,sw,h*.15);
   ctx.fillStyle='#344d4a';
   ctx.fillRect(sx,-h*.39,sw,h*.31);
   ctx.fillStyle='#b9d1c2';
   ctx.fillRect(sx+sw*.12,-h*.35,sw*.48,h*.20);
  }
 }
 if(kind==='factory'||kind==='workshop'){
  // Production equipment: visible vents, tanks and power conduits
  const stack=h*(kind==='factory'?.95:.48),sx=w*.35;
  poly(ctx,[[sx,-h],[sx+w*.12,-h],[sx+w*.09,-h-stack],[sx,-h-stack]],
   '#5a6360','#a2b3a5');
  for(let i=0;i<3;i++){const xx=w*(-.3+i*.3);
   ellipse(ctx,xx,depth*.21,clamp(r*.10,1.5,4),clamp(r*.06,1.3,3),'#56696d');}
  line(ctx,-w*.47,depth*.06,w*.49,depth*.04,'#dec18a',clamp(r*.05,1,2.1));
 }
 if(kind==='communication'||kind==='observatory'||kind==='power'){
  // High towers, observation crown and signal antennae
  const stem=h*.64,top=-h-stem;
  poly(ctx,[[-w*.095,-h],[w*.11,-h],[w*.07,top],[-w*.07,top]],
   '#718b8a','#c9dfd0');
  if(kind==='observatory'){
   ellipse(ctx,0,top,w*.20,w*.20,'#9cc0bf');ellipse(ctx,0,top,w*.09,w*.09,'#e1ddc2');
   line(ctx,0,top,w*.25,top-w*.24,'#d7e4dc',2);
  }else{
   line(ctx,0,top,0,top-r*.45,'#e0cba6',1.5);
   ellipse(ctx,0,top-r*.45,clamp(r*.06,1,3),clamp(r*.06,1,3),'#f4ce79');
  }
 }
 if(kind==='shipyard'){
  // Actual dock asset; geometry scales with original shipyard module budget
  for(let i=0;i<3;i++)line(ctx,w*.1+i*r*.16,depth*.36,
   w*.1+i*r*.16,-h*.65,'#d2d2b6',1.5);
  poly(ctx,[[w*.12,depth*.47],[w*.62,depth*.52],[w*.52,depth*.76],[w*.20,depth*.70]],'#526e75');
 }
 if(kind==='clinic'||kind==='academy'||kind==='archive'){
  poly(ctx,[[-w*.30,-h*.90],[0,-h*1.08],[w*.31,-h*.9],[0,-h*.72]],
   hue(mainHue,35,78),'#ecdfb0');
 }
 if(kind==='dwelling'){
  // Inhabitable dwellings show doors, not anonymous 2-D blocks.
  poly(ctx,[[-w*.17,-h*.14],[-w*.05,-h*.19],[-w*.05,depth*.22],[-w*.17,depth*.13]],
   '#38534d','#b3ad8b');
 }
 ctx.restore();
}
const cache=new Map();
function makeOrganism(data){
 const c=document.createElement('canvas');c.width=192;c.height=192;
 const ctx=c.getContext('2d'),nodes=data.nodes||[],sz=176;
 if(!nodes.length)return c;
 let maxR=.8;
 for(const n of nodes)maxR=Math.max(maxR,Math.hypot(n.x||0,n.y||0)+(n.r||.14));
 const f=clamp(74/maxR,3,75);
 const color=data.color||173,bodyStyle=data.trophic||'grazer';
 ctx.translate(96,96);ctx.lineCap='round';ctx.lineJoin='round';
 // Transparent wings, fins and membranes, for specific *genomic* structures
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i],parent=nodes[n.parent]||nodes[0];
  const type=n.type||'axis';
  if(!['membrane','sail','fin','feather','float'].includes(type))continue;
  const x=(n.x||0)*f,y=(n.y||0)*f,px=(parent.x||0)*f,py=(parent.y||0)*f;
  poly(ctx,[[px,py],[x+f*.08,y-f*.20],[x-f*.13,y+f*.20]],
    'hsla('+((n.hue??color)+19)+',44%,52%,0.64)');
 }
 // Branches become continuous anatomical structures, not disconnected dots
 for(let i=1;i<nodes.length;i++){
  const n=nodes[i],parent=nodes[n.parent]||nodes[0];
  const x=(n.x||0)*f,y=(n.y||0)*f,px=(parent.x||0)*f,py=(parent.y||0)*f;
  const width=clamp((n.r||.15)*f*1.6,1.4,14);
  line(ctx,px+1,py+1,x+1,y+1,'#0e33384d',width+2.2);
  line(ctx,px,py,x,y,hue(n.hue??color,bodyStyle==='predator'?68:46,bodyStyle==='producer'?43:64),width);
  line(ctx,px-.8,py-.8,x-.8,y-.8,hue((n.hue??color)+5,48,78),width*.27);
 }
 // Scale-to-surface cues reveal sensory and manipulator functions
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i],x=(n.x||0)*f,y=(n.y||0)*f,rr=clamp((n.r||.13)*f,1.1,13);
  const type=n.type||'core',nodeHue=n.hue??color;
  if(type==='eye'||type==='sensor'||type==='receptor'){
   ellipse(ctx,x,y,rr*1.32,rr*1.22,'#dce7dc');
   ellipse(ctx,x+rr*.17,y,rr*.55,rr*.6,'#163d3d');
   ellipse(ctx,x+rr*.30,y-rr*.19,rr*.19,rr*.23,'#ffffff');
  }else if(type==='shell'||type==='plate'||type==='spine'){
   poly(ctx,[[x-rr,y+rr*.55],[x-rr*.75,y-rr*.6],[x+rr*.1,y-rr*1.35],
    [x+rr,y-rr*.42],[x+rr*.94,y+rr*.65]],hue(nodeHue,35,42),'#c4c7a6');
   line(ctx,x-rr*.45,y+rr*.22,x+rr*.5,y-rr*.64,'#c7c9a9',.9);
  }else if(type==='root'||type==='branch'){
   ellipse(ctx,x,y,rr*.85,rr*.48,hue(nodeHue+24,46,57));
   for(let k=-1;k<=1;k++)line(ctx,x,y,x+k*rr*.58,y-rr*.8,'#a4bf9e',.9);
  }else if(type==='stinger'||type==='mandible'||type==='grip'){
   poly(ctx,[[x-rr*.5,y+rr*.4],[x,y-rr*1.5],[x+rr*.5,y+rr*.4]],
    hue(nodeHue,60,67),'#4d564c');
  }else if(type==='gill'||type==='cilia-field'||type==='cilium'){
   for(let k=-2;k<=2;k++)line(ctx,x+k*rr*.26,y-rr*.45,
    x+k*rr*.22,y+rr*.8,hue(nodeHue+20,50,73),.9);
  }else{
   ellipse(ctx,x,y,rr,rr*.84,hue(nodeHue,50,60));
   ellipse(ctx,x-rr*.22,y-rr*.25,rr*.38,rr*.3,hue(nodeHue+8,45,75));
  }
 }
 // Faint persistent segment ridges rather than randomized patterns per redraw
 if(data.segments>7){
  ctx.strokeStyle='#c8e2c47a';ctx.lineWidth=.9;
  for(let i=0;i<Math.min(nodes.length,38);i+=4){
   const n=nodes[i],x=(n.x||0)*f,y=(n.y||0)*f;
   ctx.beginPath();ctx.moveTo(x-3,y-2);ctx.lineTo(x+2,y-2.8);ctx.stroke();
  }
 }
 return c;
}
function organism(ctx,data,p,pxSize,now,selected=false){
 if(!data?.nodes?.length)return;
 const key=data.id+':'+data.segments+':'+Math.floor((data.maturity||.5)*5);
 let cached=cache.get(key);
 if(!cached){
  cached=makeOrganism(data);cache.set(key,cached);
  if(cache.size>240){const keys=[...cache.keys()].slice(0,cache.size-190);
   for(const k of keys)cache.delete(k);}
 }
 const bodySize=clamp(pxSize,5,85);
 const style=data.locomotion||'walker';
 const idle=style==='sessile'?.04:style==='swimmer'?.17:.11;
 const sway=Math.sin(now*(style==='swimmer'?.0045:.0026)+(data.id||0)*.71)*idle;
 const bob=Math.cos(now*.0035+(data.id||0)*.43)*Math.max(.3,bodySize*.06);
 ctx.save();ctx.translate(p.x,p.y+bob);ctx.rotate((data.heading||0)*.36+sway);
 // Ground contact and shadows make movement spatially legible.
 ellipse(ctx,bodySize*.12,bodySize*.34,bodySize*.45,bodySize*.12,'#0d242459');
 if(selected){
  ctx.strokeStyle='#f6dc97';ctx.lineWidth=2;ctx.beginPath();
  ctx.arc(0,0,bodySize*.6+3,0,TAU);ctx.stroke();
 }
 ctx.drawImage(cached,-bodySize*.52,-bodySize*.52,bodySize*1.04,bodySize*1.04);
 ctx.restore();
}
function clear(){cache.clear();}
root.KosmosArtV13={building,organism,clear,get size(){return cache.size}};
})(typeof window!=='undefined'?window:globalThis);
