/* V11 viewer: all data is produced by the life worker, not fake events. */
(function(){
'use strict';
const bridge=window.KosmosV7Bridge,anchor=document.querySelector('.society-controls');
if(!bridge||!anchor)return;
const css=document.createElement('style');
css.textContent=[
'.v11-observer{margin:12px 22px 18px;border:1px solid #376d67;border-radius:17px;padding:16px 19px;background:#091e2a;color:#d9faed}',
'.v11-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
'.v11-head b{font:800 12px/1.3 ui-monospace,monospace;letter-spacing:.14em;color:#91ffcc}',
'.v11-head small{font:10px ui-monospace,monospace;color:#8dadb3}',
'.v11-kpis{margin:13px 0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}',
'.v11-kpis article{background:#0f303b;border:1px solid #315e62;border-radius:10px;padding:10px;min-width:0}',
'.v11-kpis strong{display:block;color:#d0ffde;font:850 clamp(17px,3vw,25px) ui-monospace,monospace}',
'.v11-kpis small{font:10px system-ui;color:#91c4be}',
'.v11-flex{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px}',
'.v11-flex h4{margin:7px 0 10px;color:#cae9e3;font-size:12px}',
'.v11-species{display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;max-height:175px;overflow:auto}',
'.v11-species button,.v11-citizens button{border:1px solid #48766d;background:#123c43;color:#d6fdeb;border-radius:7px;padding:7px 9px;font:11px ui-monospace,monospace;cursor:pointer}',
'.v11-species button:hover,.v11-citizens button:hover{background:#246357}',
'.v11-events{height:175px;overflow:auto;border-left:1px solid #254b50;padding-left:14px}',
'.v11-events p{font:11px/1.5 system-ui;margin:0;padding:6px 0;border-bottom:1px solid #254047;color:#c4dcd8}',
'.v11-events small{color:#76d4b4;margin-right:8px}',
'.v11-detail{margin-top:11px;display:none;grid-template-columns:180px minmax(0,1fr);gap:14px;padding:12px;border:1px solid #3e786e;border-radius:11px;background:#072b32}',
'.v11-detail.open{display:grid}',
'.v11-detail canvas{width:100%;height:160px;background:radial-gradient(circle,#0e4644,#041d27);border:1px solid #396766;border-radius:10px}',
'.v11-detail h4{margin:0 0 6px;font-size:14px;color:#b9ffda}',
'.v11-detail p{font:11px/1.55 system-ui;color:#bdd4d1;margin:5px 0}',
'.v11-citizens{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px}',
'@media(max-width:700px){.v11-observer{margin:12px 10px}.v11-flex{grid-template-columns:1fr}.v11-events{border-left:0;border-top:1px solid #254b50;padding:10px 0 0}.v11-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.v11-detail{grid-template-columns:1fr}.v11-detail canvas{max-width:230px}}'
].join('\n');
document.head.append(css);
const panel=document.createElement('section');panel.className='v11-observer';
panel.innerHTML='<div class="v11-head"><b>◈ V11 / LEVANDE EVOLUTION & LOGISTIK</b><small>Endast simulerade händelser</small></div>'+
'<div class="v11-kpis"><article><strong id="v11-species-count">0</strong><small>GENETISKA ARTER</small></article><article><strong id="v11-road-count">0</strong><small>BYGGDA VÄGFÖRBINDELSER</small></article><article><strong id="v11-cargo-count">0</strong><small>GENOMFÖRDA LEVERANSER</small></article><article><strong id="v11-work-count">0</strong><small>FÄRDIGA BYGGPROJEKT</small></article></div>'+
'<div class="v11-flex"><div><h4>Arter med genetiska ursprung · välj för att undersöka</h4><div class="v11-species" id="v11-species-list"></div></div><div><h4>Händelser från simuleringens tillstånd</h4><div class="v11-events" id="v11-event-list"></div></div></div>'+
'<div class="v11-detail" id="v11-species-detail"><canvas id="v11-body" width="240" height="200"></canvas><div><h4 id="v11-species-title"></h4><p id="v11-species-summary"></p><p id="v11-species-lineage"></p><div class="v11-citizens" id="v11-species-individuals"></div></div></div>';
anchor.insertAdjacentElement('afterend',panel);
const el=id=>document.getElementById(id),format=n=>Number(n||0).toLocaleString('sv-SE');
let last=0,lastSig='',lastEvents='';
function drawBody(item){
 const cvs=el('v11-body'),ctx=cvs.getContext('2d');if(!ctx)return;
 const w=cvs.width,h=cvs.height;ctx.clearRect(0,0,w,h);
 const form=item.phenotype||{},nodes=form.nodes||[],hue=form.color||170;
 if(!nodes.length)return;
 const extent=Math.max(1,...nodes.map(p=>Math.hypot(p.x||0,p.y||0)+(p.r||0)));
 const scale=Math.min(w,h)*.4/extent;
 ctx.save();ctx.translate(w/2,h/2);
 for(let i=1;i<nodes.length;i++){
  const n=nodes[i],parent=nodes[n.parent]||nodes[0];
  ctx.beginPath();ctx.moveTo(parent.x*scale,parent.y*scale);
  ctx.lineTo(n.x*scale,n.y*scale);
  ctx.strokeStyle='hsl('+hue+',65%,75%)';ctx.lineWidth=Math.max(1,n.r*scale*.7);ctx.stroke();
 }
 for(const n of nodes){
  const r=Math.max(1,n.r*scale);ctx.beginPath();ctx.arc(n.x*scale,n.y*scale,r,0,Math.PI*2);
  ctx.fillStyle='hsl('+(n.hue??hue)+',78%,68%)';ctx.fill();
  if(['eye','sensor','antenna'].includes(n.type)){
   ctx.beginPath();ctx.arc(n.x*scale,n.y*scale,r*.36,0,Math.PI*2);
   ctx.fillStyle='#061b2a';ctx.fill();
  }
 }
 ctx.restore();
}
function showSpecies(item){
 if(!item)return;
 el('v11-species-detail').classList.add('open');
 el('v11-species-title').textContent='ART #'+item.id+' · '+format(item.count)+' INDIVIDER';
 const form=item.phenotype||{};
 el('v11-species-summary').textContent='Ursprung: individ #'+item.founder+
  ' · Kroppssegment: '+(form.segments||0)+' · Sensorer: '+(form.eyes||0)+
  ' · Rörelseorgan: '+(form.appendages||0)+' · Genmoduler: '+(item.genome?.development?.length||0);
 el('v11-species-lineage').textContent='Genetisk släktlinje: '+(item.ancestry||[]).map(x=>'#'+x).join(' → ');
 const members=el('v11-species-individuals');members.replaceChildren();
 for(const p of item.individuals||[]){
  const btn=document.createElement('button');
  btn.textContent='Följ individ #'+p.id;btn.type='button';
  btn.addEventListener('click',()=>{
   window.KosmosV11Navigate?.(p.x,p.y,9);
   bridge.send({type:'inspectOrganism',id:p.id});
  });
  members.append(btn);
 }
 drawBody(item);
}
function renderFrame(frame){
 const v=frame.v11;if(!v)return;
 const m=frame.metrics||{};
 el('v11-species-count').textContent=format(v.species);
 el('v11-road-count').textContent=format(v.roadCount);
 el('v11-cargo-count').textContent=format(v.cargoDelivered);
 el('v11-work-count').textContent=format(m.social?.constructed||0);
 const sig=v.species+'_'+(v.speciesPreview?.at(-1)?.id||0);
 if(sig!==lastSig){
  lastSig=sig;
  const items=el('v11-species-list');items.replaceChildren();
  for(const s of (v.speciesPreview||[]).slice().reverse().slice(0,15)){
   const btn=document.createElement('button');btn.type='button';
   btn.textContent='#'+s.id+' · '+format(s.count)+' organismer';
   btn.title='Inspektera genetisk släktlinje';
   btn.addEventListener('click',()=>bridge.send({type:'inspectSpecies',id:s.id}));
   items.append(btn);
  }
 }
 const evsig=(v.events||[]).at(-1)?.step+'_'+(v.events||[]).length;
 if(evsig!==lastEvents){
  lastEvents=evsig;
  const events=el('v11-event-list');events.replaceChildren();
  for(const e of (v.events||[]).slice().reverse()){
   const row=document.createElement('p'),t=document.createElement('small');
   t.textContent='T+'+format(e.step);
   row.append(t,document.createTextNode(e.text||e.type));
   events.append(row);
  }
 }
}
window.addEventListener('kosmosv7:message',event=>{
 const msg=event.detail||{};
 if(msg.type==='ready'&&!msg.restored){
  el('v11-species-detail').classList.remove('open');
  lastSig='';lastEvents='';
 }else if(msg.type==='speciesDetail')showSpecies(msg.data);
 else if(msg.type==='frame'){
  const now=performance.now();
  if(now-last>360){last=now;renderFrame(msg);}
 }
});
})();