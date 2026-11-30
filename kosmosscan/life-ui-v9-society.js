/* V9 civilization theater: all graphics, event text and citizen profiles are
   drawn strictly from real worker state (schematic locations, not GPS).
*/
(function(){
'use strict';
const $=id=>document.getElementById(id),canvas=$('v9-scene-canvas');
if(!canvas)return;
const ctx=canvas.getContext('2d');
const DOMAIN=['Signaler','Samarbete','Verktyg','Skydd','Odling','Symboler','Handel','Organisation','Material','Energi','Optik','Beräkning','Astronomi','Navigation','Automation','Framdrift'];
const $text=(id,t)=>{const el=$(id);if(el)el.textContent=String(t);};
const human=n=>Math.round(Number(n)||0).toLocaleString('sv-SE');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const send=m=>window.KosmosV7Bridge?.send?.(m);
let state=null,frame=null,watchCity=0,drawn=[],selectedPerson=0,lastData=0,lastCityOpts='',lastFrameTime=0;
let sceneZoom=1,sceneDX=0,sceneDY=0,sceneDrag=null;
const palette={dwelling:'#e7cba3',farm:'#85d6a0',workshop:'#b7b7ba',academy:'#a2e4e1',
 power:'#f7d89e',observatory:'#b5bfff',exchange:'#f4bc9c',archive:'#b9f5dc',
 clinic:'#faf2dc',council:'#c0e5ef',transport:'#9ad8c4',factory:'#edbba8',
 shipyard:'#f7dcaa',commons:'#82e8c1',communication:'#9bc9f1'};
function el(type,cls,content){
 const a=document.createElement(type);if(cls)a.className=cls;
 if(content!==undefined)a.textContent=String(content);
 return a;
}
function clear(root){while(root.firstChild)root.removeChild(root.firstChild);}
function box(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function line(x,y,xx,yy,stroke,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function circle(x,y,r,fill,stroke){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
 if(fill){ctx.fillStyle=fill;ctx.fill();}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.2;ctx.stroke();}
}
function polygon(points,fill){
 ctx.beginPath();for(let i=0;i<points.length;i++){
  if(!i)ctx.moveTo(points[i][0],points[i][1]);else ctx.lineTo(points[i][0],points[i][1]);
 }ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function label(t,x,y,fill='#caefdb',font='10px system-ui'){
 ctx.font=font;ctx.textAlign='center';ctx.fillStyle=fill;
 ctx.fillText(String(t),x,y);
}
function geometry(){
 const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),
  ratio=Math.min(1.7,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 }
 ctx.setTransform(ratio,0,0,ratio,0,0);return{w,h};
}
function assetPoint(asset,w,h){
 return{x:w*.5+(asset.x||0)*w*.40*sceneZoom+sceneDX,
  y:h*.45+(asset.y||0)*h*.33*sceneZoom+sceneDY};
}
function drawBuilding(asset,p,size){
 const {x,y}=p,w=size*clamp(1+(asset.workers||1)*.004,.9,1.24),h=w*.79;
 if(x< -60||x>canvas.clientWidth+60||y< -60||y>canvas.clientHeight+60)return;
 const kind=asset.kind||'dwelling',color=palette[kind]||'#a8d6cc';
 const variant=asset.id%7,lit=(state?.power||0)>0;
 ctx.save();
 // Each architecturally different object represents one completed real
 // construction. Roads and natural terrain below are schematic illustration.
 ctx.fillStyle='rgba(0,5,13,.34)';ctx.beginPath();
 ctx.ellipse(x+3,y+h*.58,w*.95,h*.36,-.12,0,Math.PI*2);ctx.fill();
 ctx.shadowColor='rgba(0,0,0,.39)';ctx.shadowBlur=7;ctx.shadowOffsetY=3;
 if(kind==='farm'||kind==='commons'){
  polygon([[x-w*.86,y-h*.26],[x+w*.65,y-h*.45],[x+w*.97,y+h*.48],[x-w*.62,y+h*.62]],'#224e42');
  ctx.shadowBlur=0;
  for(let i=0;i<6;i++){
   const sx=x-w*.59+i*w*.23;
   line(sx,y-h*.18,sx+w*.17,y+h*.38,i%2?'#77b991':'#a0d88e',Math.max(1,w*.085));
  }
  for(let i=0;i<3;i++)circle(x-w*.44+i*w*.43,y-h*.40-h*.08*((variant+i)%3),w*.16,'#5caa7e');
  circle(x,y-h*.54,w*.14,'#a2e4b0');
 }else if(kind==='observatory'){
  box(x-w*.57,y-h*.13,w*1.14,h*.72,'#8294b6');
  polygon([[x-w*.57,y+h*.59],[x+w*.57,y+h*.59],[x+w*.70,y+h*.37],[x-w*.70,y+h*.37]],'#405f79');
  circle(x,y-h*.18,w*.49,'#aabcf4');
  ctx.shadowBlur=0;
  line(x-w*.45,y-h*.18,x+w*.44,y-h*.18,'#557e9c',2.2);
  line(x,y-h*.65,x+w*.35,y-h*.86,'#c9e9fa',2);
  circle(x+w*.37,y-h*.85,w*.1,'#d6edff');
 }else if(kind==='power'||kind==='communication'){
  polygon([[x-w*.64,y+h*.44],[x,y-h*1.75],[x+w*.64,y+h*.44]],'#829bb0');
  ctx.shadowBlur=0;
  for(let i=0;i<4;i++){
   const yy=y+h*.30-i*h*.41;
   line(x-w*.42+i*w*.1,yy,x+w*.42-i*w*.1,yy,'#1c4c59',1.7);
  }
  line(x,y-h*1.77,x,y-h*2,'#c1eade',1.2);
  circle(x,y-h*2,w*.13,lit?'#fff2b1':'#8de9ce');
  if(lit){ctx.shadowColor='#b5ffda';ctx.shadowBlur=9;
   circle(x,y-h*2,w*.07,'#ffffff');ctx.shadowBlur=0;}
 }else if(kind==='transport'){
  polygon([[x-w*1.23,y+h*.36],[x+w*.50,y-h*.68],[x+w*1.26,y-h*.38],[x-w*.51,y+h*.65]],'#6b888f');
  ctx.shadowBlur=0;
  line(x-w*.86,y+h*.34,x+w*.89,y-h*.47,'#d8e9d5',1.2);
  line(x-w*.62,y+h*.47,x+w*1.05,y-h*.31,'#d8e9d5',1.2);
  for(let i=0;i<4;i++){
   const tx=x-w*.65+i*w*.43,ty=y+h*.31-i*h*.18;
   line(tx,ty,tx+w*.18,ty+h*.13,'#234552',1);
  }
 }else if(kind==='shipyard'){
  box(x-w*.67,y-h*.19,w*1.34,h*.82,'#668b9a');
  polygon([[x-w*.73,y-h*.25],[x-w*.4,y-h*.68],[x+w*.71,y-h*.45],[x+w*.71,y-h*.25]],'#b5b9a8');
  ctx.shadowBlur=0;
  polygon([[x-w*.15,y-h*.23],[x+w*.04,y-h*1.75],[x+w*.25,y-h*.23]],'#e8dbc1');
  polygon([[x-w*.15,y-h*.23],[x-w*.35,y+h*.17],[x-w*.06,y+h*.05]],'#a2d3ca');
  circle(x+w*.04,y-h*.95,w*.1,'#1d5c74');
  line(x-w*.56,y+h*.35,x+w*.6,y+h*.35,'#dcf7e0',1.5);
 }else{
  // Extruded walls + distinct roof silhouettes: dwellings, factories,
  // libraries, clinics, markets and other actually constructed project kinds.
  const tall=kind==='factory'||kind==='academy'||kind==='archive'||kind==='council';
  const height=h*(tall?1.2:.86),roofY=y-height*.57;
  polygon([[x-w*.59,y-height*.35],[x+w*.36,y-height*.35],
   [x+w*.61,y-height*.14],[x-w*.35,y-height*.12]],'#345469');
  box(x-w*.59,y-height*.38,w*.95,height*.84,color);
  polygon([[x+w*.36,y-height*.38],[x+w*.59,y-height*.59],
   [x+w*.59,y+height*.24],[x+w*.36,y+height*.47]],'#52717a');
  polygon([[x-w*.68,roofY],[x-w*.10,roofY-height*.51],
   [x+w*.60,roofY-height*.18],[x+w*.36,roofY+.05*height]],tall?'#48768b':'#5e8a9a');
  ctx.shadowBlur=0;
  for(let row=0;row<(tall?3:2);row++){
   for(let col=0;col<3;col++){
    const px=x-w*.45+col*w*.27,py=y-height*.23+row*height*.23;
    box(px,py,w*.12,height*.13,lit?'#ffe2a3':'#1a5060');
    box(px+w*.02,py,w*.018,height*.13,'#315869');
   }
  }
  if(kind==='factory'||kind==='workshop'){
   box(x+w*.22,roofY-height*.57,w*.16,height*.56,'#9ea8a3');
   box(x+w*.19,roofY-height*.6,w*.23,height*.1,'#d0dfcf');
  }else if(kind==='exchange'){
   polygon([[x-w*.72,y+height*.1],[x+w*.64,y+height*.1],
    [x+w*.57,y+height*.44],[x-w*.64,y+height*.44]],'#f2b98c');
  }else if(kind==='clinic'){
   box(x-w*.18,y-height*.19,w*.27,height*.08,'#fff3e7');
   box(x-w*.1,y-height*.28,w*.09,height*.27,'#fff3e7');
  }else if(kind==='academy'||kind==='archive'||kind==='council'){
   for(let i=0;i<3;i++)line(x-w*.36+i*w*.31,y+height*.2,
    x-w*.36+i*w*.31,y-height*.27,'#f1f2dd',Math.max(1,w*.12));
  }
  if(kind==='dwelling'){
   box(x-w*.12,y+height*.16,w*.22,height*.27,'#26516a');
  }
 }
 ctx.restore();
}
function drawIndividual(p,x,y,scale){
 const nodes=p.anatomy||[],hue=p.color||160;
 const maxR=Math.max(1,...nodes.map(n=>Math.hypot(n.x||0,n.y||0)+(n.r||0)));
 const s=scale/maxR;
 ctx.save();ctx.translate(x,y);
 ctx.shadowBlur=7;ctx.shadowColor='hsla('+hue+',90%,70%,.65)';
 if(!nodes.length)circle(0,0,3,'#9ef2d4');
 for(let i=1;i<nodes.length;i++){
  const node=nodes[i],parent=nodes[node.parent]||nodes[0];
  line((parent.x||0)*s,(parent.y||0)*s,(node.x||0)*s,(node.y||0)*s,
   'hsla('+hue+',77%,74%,.9)',Math.max(1,(node.r||.15)*s*.42));
 }
 for(const node of nodes){
  const x=(node.x||0)*s,y=(node.y||0)*s,r=Math.max(1.7,(node.r||.24)*s);
  circle(x,y,r,'hsl('+(node.hue||hue)+',72%,'+(node.type==='sensor'?82:63)+'%)');
  if(node.type==='sensor'){
   circle(x,y,Math.max(1,r*.36),'#092f36');
  }
 }
 ctx.restore();
}
function worldScene(){
 if(!ctx)return;
 const {w,h}=geometry();drawn=[];
 box(0,0,w,h,'#071c28');
 // Spatially schematic district, not invented physical geography.
 for(let gy=0;gy<h;gy+=25){
  line(0,gy,w,gy,'rgba(53,114,107,.14)',.6);
 }
 for(let gx=0;gx<w;gx+=34)line(gx,0,gx,h,'rgba(53,114,107,.11)',.55);
 const city=state;
 if(!city){
  const organisms=(frame?.creatures||[]).slice(0,30);
  label('LIVET FÖRE DE FÖRSTA SAMHÄLLENA',w*.5,h*.14,'#b4e3d6','bold 13px system-ui');
  label('Dessa kroppar och nervsystem kommer från simulerade individer.',w*.5,h*.20,'#88b9b4','11px system-ui');
  for(let i=0;i<organisms.length;i++){
   const a=organisms[i],col=i%10,row=(i/10)|0;
   const px=w*(.09+col*.092),py=h*(.35+row*.18);
   drawIndividual({anatomy:a.nodes,color:a.color},px,py,clamp(w/85,4.5,9));
   if(col%2===0||w>650)label('#'+a.id+' · g'+a.gen,px,py+17,'#9bd4c8','9px ui-monospace,monospace');
   drawn.push({kind:'person',data:a,x:px,y:py});
  }
  const readiness=Math.round(clamp((frame?.metrics?.biologicalCultureReadiness||0)*100,0,100));
  label('Biologiska förutsättningar för samarbete: '+readiness+'%',w*.5,h*.93,'#b6ffda','11px ui-monospace,monospace');
  return;
 }
 const cx=w*.5+sceneDX,cy=h*.43+sceneDY;
  // Terrain and contour lines are an illustrative ground plane.
  // Buildings and transport symbols derive solely from completed projects.
  const land=ctx.createRadialGradient(cx,cy,10,cx,cy,Math.max(w,h)*.72);
  land.addColorStop(0,'rgba(37,86,76,.43)');
  land.addColorStop(.55,'rgba(22,57,61,.25)');
  land.addColorStop(1,'rgba(2,16,32,.08)');
  ctx.fillStyle=land;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.strokeStyle='rgba(107,164,151,.07)';ctx.lineWidth=.8;
  for(let k=0;k<11;k++){ctx.beginPath();
    ctx.ellipse(cx,cy,18+k*22*sceneZoom,12+k*14*sceneZoom,-.12,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
  ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='left';ctx.fillStyle='#c0f7e1';
  ctx.fillText('◈ '+(city.era||'TIDIG KULTUR').toUpperCase()+' · '+(city.assetsTotal||0)+' BYGGNADER',15,23);
  ctx.font='10px ui-monospace,monospace';ctx.fillStyle='#82bcaf';
  ctx.fillText('Byggnader = slutförda projekt · varelser = riktiga koordinater',15,39);
 circle(cx,cy,Math.min(w,h)*.38,'rgba(49,102,84,.12)','rgba(82,157,123,.18)');
 // Cultural center; arcs evoke connected infrastructure without fake extra buildings.
 ctx.lineWidth=1.2;
 for(let k=0;k<5;k++){
  const a=k*Math.PI*2/5;
  line(cx,cy,cx+Math.cos(a)*w*.44,cy+Math.sin(a)*h*.31,'rgba(165,215,188,.2)',2);
 }
 const assets=city.assets||[];
 const prepared=assets.map(asset=>({asset,p:assetPoint(asset,w,h)})).sort((a,b)=>a.p.y-b.p.y);
 for(const {asset,p} of prepared){
  const dx=p.x-cx,dy=p.y-cy;
  if(prepared.length<75||asset.kind==='transport'||asset.id%5===0)
    line(cx,cy,p.x,p.y,asset.kind==='transport'?'rgba(136,220,191,.32)':'rgba(136,197,177,.10)',asset.kind==='transport'?2.4:1);
 }
 for(const {asset,p} of prepared){
  const s=clamp(Math.min(w/43,18)*Math.pow(sceneZoom,.75),6.5,32);
  drawBuilding(asset,p,s);
  drawn.push({kind:'asset',data:asset,x:p.x,y:p.y});
 }
 // V11: a project is visible where its foundation was planned.
 for(const project of (city.active||[]).slice(0,10)){
  const p=assetPoint(project,w,h);
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  const progress=clamp(project.work/Math.max(1,project.required),0,1);
  const s=clamp(9*Math.pow(sceneZoom,.7),7,25);
  ctx.save();ctx.setLineDash([3,3]);ctx.lineWidth=1.1;
  ctx.strokeStyle='rgba(255,208,142,.92)';
  ctx.strokeRect(p.x-s,p.y-s*.8,s*2,s*1.6);
  ctx.setLineDash([]);
  line(p.x-s,p.y+s*.95,p.x+s,p.y+s*.95,'#24555a',3);
  line(p.x-s,p.y+s*.95,p.x-s+2*s*progress,p.y+s*.95,'#e9c47a',3);
  circle(p.x,p.y,3,'#ffdca2');
  ctx.restore();
  if(w>470)label((project.title||'BYGGE').slice(0,14)+' '+Math.floor(progress*100)+'%',
    p.x,p.y-s-7,'#ffdda7','9px system-ui');
 }
 // V11: individuals occupy their real simulated world coordinates.
 // The previous roster in neat rows created the illusion of citizens who
 // never actually moved through the city; no fabricated positions remain.
 const citizens=(city.citizens||[]).slice(0,25);
 const span=20/Math.sqrt(sceneZoom),pxPerWorld=Math.min(w,h)*.33*sceneZoom/17;
 const wrap=(v,period)=>((v+period/2)%period+period)%period-period/2;
 for(const p of citizens){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  const dx=wrap(p.x-city.x,180),dy=wrap(p.y-city.y,112);
  if(Math.abs(dx)>span||Math.abs(dy)>span)continue;
  const px=cx+dx*pxPerWorld,py=cy+dy*pxPerWorld;
  if(px<12||py<50||px>w-12||py>h-25)continue;
  drawIndividual(p,px,py,clamp(w/105,3.4,7));
  if(w>520)label(p.name,px,py+15,'#b6e4d1','9px ui-monospace,monospace');
  drawn.push({kind:'person',data:p,x:px,y:py});
 }
 // A drawn courier is a known organism with reserved material cargo.
 for(const carrier of frame?.v11?.carriers||[]){
  if(carrier.destination!==city.id)continue;
  const dx=wrap(carrier.x-city.x,180),dy=wrap(carrier.y-city.y,112);
  if(Math.abs(dx)>span||Math.abs(dy)>span)continue;
  const px=cx+dx*pxPerWorld,py=cy+dy*pxPerWorld;
  if(px<10||px>w-10||py<48||py>h-28)continue;
  circle(px,py,5,'#ffc886','#fff0c9');
  ctx.strokeStyle='rgba(255,197,109,.8)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(px-8,py);ctx.lineTo(px-13,py);ctx.stroke();
  if(w>460)label('FRISKT MATERIAL '+carrier.amount.toFixed(1),px+5,py-12,'#ffdfb0','9px system-ui');
 }
 ctx.strokeStyle='rgba(162,255,209,.28)';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(12,h*.67);ctx.lineTo(w-12,h*.67);ctx.stroke();
 box(9,h-19,w-18,14,'rgba(3,27,35,.85)');
 ctx.font='10px ui-monospace,monospace';ctx.fillStyle='#bde5d5';ctx.textAlign='left';
 ctx.fillText((city.assetsTotal||0)+' KONSTRUKTIONER · '+human(city.people)+' INVÅNARE · '+
  (city.active||[]).length+' PÅGÅENDE PROJEKT',14,h-9);
}
function actions(){
 const c=state,m=frame?.metrics,tot=m?.social||{};
 $text('v9-city-name',c?.name||'Inget samhälle ännu');
 $text('v9-city-age',c?(c.era||'SAMHÄLLE')+' · NIVÅ '+c.level:'BIOLOGISK UTVECKLING');
 $text('v9-society-status',c?'UTVECKLING I REALTID':'BIOLOGI '+Math.round((m?.biologicalCultureReadiness||0)*100)+'%');
 $text('v9-citizens',human(c?.people||0));
 $text('v9-built',human(c?.assetsTotal||0));
 $text('v9-active-projects',human(c?.active?.length||0));
 $text('v9-decisions',human(tot.decisions||0));
 $text('v9-knowledge',human(tot.researchSuccesses||0));
}
function projectPanel(){
 const root=$('v9-project-feed');clear(root);
 if(!state?.active?.length){root.append(el('p','v9-muted','Ingen aktiv konstruktion. Individer studerar, samlar resurser eller formulerar nya idéer.'));return;}
 for(const project of state.active.slice(0,6)){
  const e=el('div','v9-project'),b=el('b','',project.title),
   who=el('small','',project.founderName+' · '+project.workers.length+' deltagare · '+project.need);
  const prog=el('div','v9-progress'),fill=el('i','');
  fill.style.width=(clamp(project.work/project.required,0,1)*100).toFixed(1)+'%';
  prog.append(fill);e.append(b,who,prog);root.append(e);
 }
}
function citizenPanel(){
 const root=$('v9-citizen-list');clear(root);
 if(!state?.citizens?.length){root.append(el('span','v9-muted','Inga individuella samhällshandlingar registrerade ännu.'));return;}
 for(const citizen of state.citizens.slice(0,22)){
  const button=el('button',selectedPerson===citizen.id?'active':'',citizen.name+' · '+citizen.aspiration);
  button.type='button';
  button.addEventListener('click',()=>selectPerson(citizen.id));
  root.append(button);
 }
}
function selectPerson(id){selectedPerson=id;send({type:'inspectCitizen',id});
 $text('v9-person-profile','Hämtar individuell historik för organism #'+id+'…');
 citizenPanel();
}
function profile(p){
 if(!p){$text('v9-person-profile','Individen kunde inte hittas i den här världen.');return;}
 const top=p.skill.map((v,i)=>({v,name:DOMAIN[i]})).sort((a,b)=>b.v-a.v).slice(0,4);
 const mem=p.memory||[],link=p.relationships||[];
 const lines=[
  p.name.toUpperCase()+' · ORGANISM #'+p.id,
  'Temperament: '+p.role+' · Generation '+p.gen,
  'Aktuellt mål: '+p.aspiration,
  'Individuellt bidrag: '+human(p.built)+' arbetsinsatser',
  'Egna upptäckter: '+human(p.knowledge)+' · Undervisning: '+human(p.teaching),
  'Arvsmassa: '+human(p.genomeGenes||0)+' utvecklingsgener · Nervceller: '+human(p.brainSize||0),
  'Starkaste kunskaper: '+top.map(s=>s.name+' '+Math.round(s.v*100)+'%').join(', '),
  'Registrerade relationer: '+link.map(x=>'#'+x[0]).join(', '),
  '',
  'SENASTE HANDLINGAR',
  ...(mem.slice(0,6).map(x=>'T+'+x.step+' · '+x.description))
 ];
 $text('v9-person-profile',lines.join('\n'));
}
function historyPanel(){
 const root=$('v9-event-feed');clear(root);
 const entries=state?.recent?.length?state.recent:(frame?.metrics?.social?.recent||[]);
 const meaningful=entries.filter(e=>['completed','project','breakthrough','discovery','teaching','disagreement','founding','agreement'].includes(e.type));
 const selected=meaningful.length?meaningful:entries;
 if(!selected.length){root.append(el('p','v9-muted','Livet måste utveckla kunskap och förutsättningar för samarbete först.'));return;}
 for(const event of selected.slice(0,13)){
  const line=el('div','v9-event');
  const time=el('small','','T+'+human(event.step));
  const body=el('span','',event.text);
  line.append(time,body);root.append(line);
 }
}
function researchPanel(){
 const root=$('v9-research-feed');clear(root);
 if(!state){root.append(el('p','v9-muted','Väntar på språk och forskning.'));return;}
 const entries=(state.researchIdeas||[]).slice(0,10);
 if(!entries.length){
  const known=(state.tech||[]).map((v,i)=>({v,name:DOMAIN[i]})).filter(x=>x.v>=.16).sort((a,b)=>b.v-a.v);
  if(!known.length)root.append(el('p','v9-muted','Ännu inga gemensamma kunskapsområden. Individuella studier pågår.'));
  else for(const knownItem of known.slice(0,12)){
   const item=el('div','v9-event');
   item.append(el('small','',Math.round(knownItem.v*100)+'%'),el('span','',knownItem.name));root.append(item);
  }
  return;
 }
 for(const idea of entries){
  const item=el('div','v9-event');
  item.append(el('small','', 'T+'+human(idea.step)),el('span','',idea.authorName+' kombinerade '+idea.name+' → '+idea.effect));
  root.append(item);
 }
}
function updateSelect(){
 const select=$('v9-society-select'),sites=frame?.sites||[];
 const identity=sites.length+'-'+(sites.at(-1)?.id||0);
 if(identity===lastCityOpts)return;lastCityOpts=identity;
 const old=select.value;while(select.options.length>1)select.remove(1);
 for(const city of [...sites].sort((a,b)=>b.level-a.level||b.homes-a.homes).slice(0,450)){
  const option=document.createElement('option');
  option.value=String(city.id);option.textContent=city.name+' · nivå '+city.level+' · '+(city.homes||0)+' hem';
  select.append(option);
 }
 select.value=watchCity?String(watchCity):'';
}
function onFrame(msg){
 frame=msg;
 if(msg.spotlight&&(!watchCity||msg.spotlight.id===watchCity))state=msg.spotlight;
 else if(!msg.spotlight&& !watchCity)state=null;
 actions();worldScene();
 if(Date.now()-lastData>950){
  lastData=Date.now();updateSelect();projectPanel();citizenPanel();historyPanel();researchPanel();
 }
}
$('v9-society-select').addEventListener('change',e=>{
 watchCity=+(e.target.value||0);selectedPerson=0;send({type:'watchCity',id:watchCity});state=null;
});
$('v9-society-follow').addEventListener('click',()=>{
 watchCity=0;selectedPerson=0;$('v9-society-select').value='';
 send({type:'watchCity',id:0});
});
$('v9-society-next').addEventListener('click',()=>{
 const sites=frame?.sites||[];if(!sites.length)return;
 const ordered=[...sites].sort((a,b)=>b.level-a.level||b.homes-a.homes);
 let index=ordered.findIndex(x=>x.id===watchCity);index=(index+1)%ordered.length;
 watchCity=ordered[index].id;selectedPerson=0;
 $('v9-society-select').value=String(watchCity);send({type:'watchCity',id:watchCity});
});
canvas.style.touchAction='none';
canvas.addEventListener('pointerdown',event=>{
 sceneDrag={x:event.clientX,y:event.clientY,baseX:sceneDX,baseY:sceneDY,moved:false};
 try{canvas.setPointerCapture(event.pointerId);}catch(_error){}
});
canvas.addEventListener('pointermove',event=>{
 if(!sceneDrag)return;
 const dx=event.clientX-sceneDrag.x,dy=event.clientY-sceneDrag.y;
 if(Math.abs(dx)+Math.abs(dy)>7)sceneDrag.moved=true;
 if(sceneDrag.moved){
  sceneDX=clamp(sceneDrag.baseX+dx,-canvas.clientWidth*sceneZoom*.8,canvas.clientWidth*sceneZoom*.8);
  sceneDY=clamp(sceneDrag.baseY+dy,-canvas.clientHeight*sceneZoom*.8,canvas.clientHeight*sceneZoom*.8);
  worldScene();
 }
});
canvas.addEventListener('pointerup',event=>{
 const moved=sceneDrag?.moved;sceneDrag=null;if(moved)return;
 const r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
 let found=null,best=850;
 for(const hit of drawn){
  const ds=(hit.x-x)**2+(hit.y-y)**2;
  if(ds<best){best=ds;found=hit;}
 }
 if(!found)return;
 if(found.kind==='person')selectPerson(found.data.id);
 else $text('v9-person-profile','KONSTRUKTION\n'+found.data.title+'\nFunktion: '+found.data.function+
   '\nGrundare: individ #'+found.data.author+
   '\nDeltagare: '+found.data.workers+
   '\nTillkom i steg '+found.data.created);
});
window.addEventListener('kosmosv9:selectcity',event=>{
 watchCity=+(event.detail?.id||0);selectedPerson=0;
 $('v9-society-select').value=String(watchCity);
});
window.addEventListener('kosmosv7:message',event=>{
 const msg=event.detail||{};
 if(msg.type==='frame')onFrame(msg);
 else if(msg.type==='ready'){
  if(!msg.restored){state=null;frame=null;watchCity=0;selectedPerson=0;lastCityOpts='';}
  $text('v9-society-status',msg.restored?'SPARAD VÄRLD ÅTERSTÄLLD':'BIOLOGI → KULTUR → SAMHÄLLEN');
 }
 else if(msg.type==='societyDetail'){
  if(msg.data){state=msg.data;actions();worldScene();projectPanel();citizenPanel();historyPanel();researchPanel();}
  else if(!watchCity)state=frame?.spotlight||null;
 }
 else if(msg.type==='citizenDetail')profile(msg.person);
});
const zoomIn=$('v10-city-zoom-in'),zoomOut=$('v10-city-zoom-out'),reset=$('v10-city-reset');
if(zoomIn)zoomIn.addEventListener('click',()=>{sceneZoom=clamp(sceneZoom*1.38,1,5);worldScene();});
if(zoomOut)zoomOut.addEventListener('click',()=>{sceneZoom=clamp(sceneZoom/1.38,1,5);worldScene();});
if(reset)reset.addEventListener('click',()=>{sceneZoom=1;sceneDX=0;sceneDY=0;worldScene();});
canvas.addEventListener('wheel',event=>{event.preventDefault();
 sceneZoom=clamp(sceneZoom*(event.deltaY<0?1.18:1/1.18),1,5);worldScene();
},{passive:false});
window.addEventListener('resize',worldScene,{passive:true});
worldScene();
})();