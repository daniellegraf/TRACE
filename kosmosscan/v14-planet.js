/* KOSMOSSCAN V14 · THE PLANETARY CIVILIZATION RENDERER
 * Large-scale symbols are derived ONLY from actual built assets, streets,
 * construction work, settlement style and material inventory. City footprints
 * are cartographic generalizations, not artificially spawned structures.
 * Stable caches prevent hundreds of expensive vector constructions/frame.
 */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors={
 dwelling:['#d3c09d','#796c55'],midrise:['#9ab4b4','#4a666c'],
 highrise:['#a4c5c7','#41636d'],shop:['#dabb86','#84624c'],
 mall:['#dccaa1','#82735a'],farm:['#819a5b','#4a6747'],
 commons:['#91a982','#567451'],workshop:['#d7ad79','#685d54'],
 factory:['#d0ac83','#585d57'],power:['#d8b27f','#695d48'],
 academy:['#a4ced2','#547b7d'],archive:['#a5c5b6','#58776c'],
 observatory:['#a8cdda','#688489'],communication:['#9bbdc7','#597582'],
 transport:['#c9b797','#807657'],shipyard:['#89b2c1','#4f7580'],
 exchange:['#e4c28a','#846e50'],clinic:['#b8d2b4','#638063'],
 council:['#cbc3a1','#806e57']};
const shapes={dwelling:4,midrise:4,highrise:4,shop:3,mall:3,
 farm:1,commons:1,workshop:5,factory:5,
 power:7,academy:2,archive:2,observatory:7,communication:7,
 transport:6,shipyard:6,exchange:3,clinic:2,council:3};
const cache=new Map(),W=208,H=168,LIMIT=140;
function canvas(){
 const c=document.createElement('canvas');c.width=W;c.height=H;
 return c;
}
function patch(ctx,x,y,w,h,fill,stroke='#e6d6ad'){
 ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=.85;
 ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
}
function poly(ctx,points,color,line='#b6bea0'){
 ctx.beginPath();for(let i=0;i<points.length;i++){
  const p=points[i];if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
 }ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=1;ctx.stroke();
}
function build(city){
 const surface=canvas(),ctx=surface.getContext('2d');
 const assets=city.assets||[],works=city.works||[],count=Math.max(assets.length,city.assetCount||0);
 const cityStyle=city.style||0;
 ctx.clearRect(0,0,W,H);
 const cx=W*.5,cy=H*.54;
 // The actual number and distribution of constructed assets determine urban
 // footprint extent. A sprawling 200-asset city cannot appear 20px wide.
 const radius=clamp(21+Math.sqrt(count)*3.6,22,82);
 const axial=(cityStyle%3===0?1.12:cityStyle%3===1?.79:.96);
 const foot=[];
 for(const a of assets){
  const x=cx+clamp(Number(a.x)||0,-1.2,1.2)*radius*axial*.75;
  const y=cy+clamp(Number(a.y)||0,-1.2,1.2)*radius*.63;
  foot.push({a,x,y});
 }
 // Functional urban lots are drawn only for actually completed objects.
 // The lot fill is ground-use generalization, not a fictional building.
 for(const {a,x,y} of foot){
  const kind=a.kind||'dwelling',r=colors[kind]||colors.dwelling;
  const sx=kind==='farm'||kind==='commons'?12:kind==='mall'?17:
   kind==='highrise'?11:kind==='factory'?10:8;
  const sy=kind==='farm'?9:kind==='factory'?8:6;
  ctx.fillStyle=kind==='farm'?'#557e4e89':'#3e5a5288';
  ctx.fillRect(x-sx*.74,y-sy*.7,sx*1.6,sy*1.7);
 }
 // Real completed road-to-building links; never fabricated traffic or
 // unconstructed links between city neighborhoods.
 for(const street of city.localRoads||[]){
  const ax=cx+(Number(street.x1)||0)*radius*axial*.75;
  const ay=cy+(Number(street.y1)||0)*radius*.63;
  const bx=cx+(Number(street.x2)||0)*radius*axial*.75;
  const by=cy+(Number(street.y2)||0)*radius*.63;
  ctx.lineWidth=3.0;ctx.strokeStyle='#29352d';ctx.beginPath();
  ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  ctx.lineWidth=1.5;ctx.strokeStyle='#c8ba91';ctx.stroke();
 }
 foot.sort((l,r)=>l.y-r.y);
 for(const {a,x,y} of foot){
  const kind=a.kind||'dwelling',pair=colors[kind]||colors.dwelling,profile=a.architecture||{};
  const assetCount=Math.max(1,count),res=clamp(3.1+Math.log2(assetCount+1)*.52,3.8,9.5);
  const floors=clamp(a.floors||a.architecture?.floors||1,1,55);
  const height=res*(kind==='highrise'?Math.min(11,2+floors*.17):
   kind==='midrise'?Math.min(4.5,1.4+floors*.35):
   (kind==='communication'||kind==='observatory')?2.8:
    kind==='factory'||kind==='power'?1.9:kind==='academy'?1.7:1.0)*
    clamp(profile.heightMultiplier||1,.65,1.8);
  const w=((kind==='farm'||kind==='commons')?res*2.7:kind==='mall'?res*2.75:
   kind==='factory'?res*1.7:kind==='highrise'?res*1.5:res*1.14)*
    clamp(profile.widthMultiplier||1,.55,2);
  const d=(kind==='farm'||kind==='commons'?res*1.7:res*.83)*
    clamp(profile.depthMultiplier||1,.7,1.5);
  if(kind==='farm'||kind==='commons'){
   patch(ctx,x-w/2,y-d/2,w,d,pair[0],pair[1]);
   ctx.strokeStyle='#d9d28a';ctx.lineWidth=.95;
   for(let j=1;j<=4;j++){ctx.beginPath();
    ctx.moveTo(x-w/2+w*j/5,y-d/2);ctx.lineTo(x-w/2+w*j/5,y+d/2);ctx.stroke();}
   continue;
  }
  if(kind==='transport'){
   patch(ctx,x-w/2,y-d/2,w,d,pair[0],pair[1]);continue;
  }
  // Real asset gets an expressive isometric rooftop; not one generic dot.
  const variations=profile.form==='dome'||profile.form==='spire'?7:
    profile.form==='gable'||profile.form==='canopy'?3:
    profile.form==='sawtooth'?5:shapes[kind]||4;
  poly(ctx,[[x-w/2,y],[x,y+d*.55],[x+w/2,y],[x,y-d*.48]],
   '#6d6e5e','#f2d9a8');
  poly(ctx,[[x-w/2,y],[x,y+d*.55],[x,y+d*.55-height],[x-w/2,y-height]],pair[1],'#2d413e');
  poly(ctx,[[x,y+d*.55],[x+w/2,y],[x+w/2,y-height],[x,y+d*.55-height]],
   pair[1],'#e9d4b0');
  if(variations===7){
   poly(ctx,[[x-w/2,y-height],[x,y-d*.55-height-res*.60],
    [x+w/2,y-height],[x,y+d*.44-height]],pair[0],'#ecdebb');
   ctx.strokeStyle='#dbead8';ctx.lineWidth=.9;ctx.beginPath();
   ctx.moveTo(x,y-d*.4-height-res*.60);ctx.lineTo(x,y-d*.45-height-res);
   ctx.stroke();
  }else if(variations===3){
   poly(ctx,[[x-w/2,y-height],[x,y-d*.42-height-res*.65],
    [x+w/2,y-height],[x,y+d*.44-height]],pair[0],'#f0e2bd');
  }else{
   poly(ctx,[[x-w/2,y-height],[x,y-d*.55-height],[x+w/2,y-height],
    [x,y+d*.48-height]],pair[0],'#efe0b3');
  }
  // Urban skyline reflects actual persistent asset geometry.
  // Persistent facade materials are visible from planetary city LOD.
   if(profile.facadeMaterial==='glazed'){
    patch(ctx,x-w*.42,y-height*.75,w*.26,height*.25,'#8bbcc6','#c8e8e4');
    patch(ctx,x-w*.08,y-height*.75,w*.26,height*.25,'#b0d1d5','#e2f2ef');
   }else if(profile.facadeMaterial==='timber'){
    for(let j=0;j<3;j++){
     ctx.strokeStyle='#c19c79';ctx.lineWidth=.85;ctx.beginPath();
     ctx.moveTo(x-w*.45+j*w*.15,y-height*.9);
     ctx.lineTo(x-w*.45+j*w*.15,y-height*.2);ctx.stroke();
    }
   }else if(profile.facadeMaterial==='masonry'){
    for(let j=0;j<3;j++){
     ctx.strokeStyle='#dec2a1';ctx.lineWidth=.75;ctx.beginPath();
     ctx.moveTo(x-w*.45,y-height*(.2+j*.24));
     ctx.lineTo(x+w*.4,y-height*(.2+j*.24));ctx.stroke();
    }
   }
   if(profile.form==='solar'){
   for(let i=0;i<4;i++)patch(ctx,x-w*.37+i*w*.19,y-height-res*.22,
     w*.16,res*.17,'#3b697a','#b5dad5');
  }else if(profile.form==='green'){
   for(let i=0;i<4;i++)patch(ctx,x-w*.39+i*w*.22,y-height-res*.15,
     w*.13,res*.13,'#5d9162','#c5d6b3');
  }else if(profile.form==='twin'){
   patch(ctx,x-w*.33,y-height-res*.48,w*.22,res*.4,'#769a9d','#dce9de');
   patch(ctx,x+w*.15,y-height-res*.60,w*.22,res*.52,'#678e95','#dae8db');
  }else if(profile.form==='glass'){
   poly(ctx,[[x-w*.44,y-height],[x,y-height-res*.40],
    [x+w*.44,y-height],[x,y-height+res*.10]],'#b1d6ce','#e2f2e7');
  }
  if(kind==='highrise'||kind==='midrise'){
   // The visible storeys depend on built floors, not random skyline tokens.
   const rows=Math.min(34,Math.round(floors));
   for(let floor=1;floor<rows;floor++){
    const yy=y-height*floor/rows;
    ctx.strokeStyle='#405c65';ctx.lineWidth=.6;
    ctx.beginPath();ctx.moveTo(x-w*.48,yy);ctx.lineTo(x+w*.39,yy+d*.12);ctx.stroke();
    ctx.fillStyle=floor%4===0?'#ead9aa':'#9bc7c5';
    for(let j=0;j<3;j++)
     ctx.fillRect(x-w*.38+j*w*.20,yy-2.0,Math.max(1,w*.09),1.2);
   }
   if(kind==='highrise'){
    patch(ctx,x-w*.14,y-height-res*.48,w*.32,res*.17,'#719396','#dae4d5');
   }
  }
  if(kind==='shop'||kind==='mall'){
   const n=kind==='mall'?5:2;
   for(let j=0;j<n;j++){
    const sx=x-w*.37+j*w*.70/n;
    patch(ctx,sx,y-height*.28,w*.48/n,res*.23,j%2?'#d7b385':'#9b7958','#ead3b0');
   }
  }
  if(variations===5){
   patch(ctx,x+w*.20,y-height*1.55,res*.13,height*.55,'#8b9b8a','#dfc79c');
  }
  if(kind==='dwelling'||kind==='exchange'){
   patch(ctx,x-w*.20,y-height*.65,res*.15,res*.23,'#334e50','#c9ddc9');
  }
 }
 // The actual project location is marked at its true relative coordinates.
 for(const work of works){
  const x=cx+(Number(work.x)||0)*radius*axial*.75;
  const y=cy+(Number(work.y)||0)*radius*.63;
  const t=clamp(+work.progress||0,0,1);
  ctx.strokeStyle='#f0cb8b';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);
  ctx.strokeRect(x-5,y-5,10,10);ctx.setLineDash([]);
  ctx.fillStyle='#edb968';ctx.fillRect(x-5,y+7,10*t,2);
 }
 return surface;
}
function stamp(ctx,city,center,zoom,now,labels=true){
 const count=city.assetCount||city.assets?.length||0;
 if(!count&&!city.works?.length)return false;
 const workPhase=(city.works||[]).map(q=>(q.id||0)+':'+Math.floor((q.progress||0)*6)).join('|');
 const last=city.assets?.at(-1)?.id||0;
 const key=[count,last,city.localRoads?.length||0,workPhase,city.style||0].join(':');
 let cached=cache.get(city.id);
 if(!cached||cached.key!==key){
  cached={key,bitmap:build(city)};
  cache.delete(city.id);cache.set(city.id,cached);
  if(cache.size>LIMIT){
   for(const k of [...cache.keys()].slice(0,cache.size-LIMIT))cache.delete(k);
  }
 }
 const width=clamp((20+Math.sqrt(Math.max(1,count))*5.0)*Math.pow(zoom,.54),18,206);
 const height=width*.81;
 const x=center.x-width*.5,y=center.y-height*.51;
 ctx.drawImage(cached.bitmap,x,y,width,height);
 // Every visible completed-building count comes from the full state, even
 // when the worker sent only a small LOD subset of mesh detail.
 if(labels){
  const text=city.name+' · '+count;
  ctx.font='700 '+clamp(9+zoom*.8,10,13)+'px "DM Sans",sans-serif';
  const measure=ctx.measureText(text).width;
  const xx=center.x-measure/2-9,yy=y-24;
  ctx.fillStyle='#12292ced';ctx.fillRect(xx,yy,measure+18,20);
  ctx.strokeStyle='#96b6a5a9';ctx.lineWidth=1;ctx.strokeRect(xx,yy,measure+18,20);
  ctx.fillStyle='#f8eed5';ctx.textAlign='center';
  ctx.fillText(text,center.x,yy+14);
 }
 return true;
}
function clear(){cache.clear();}
root.KosmosPlanetV14={stamp,clear,get size(){return cache.size}};
})(typeof window!=='undefined'?window:globalThis);
