/* KOSMOSSCAN V12 — a single continuous, geographically grounded observer.
   Uses real worker world/terrain, sites/assets/works, roads, couriers and organisms.
   No exoplanet search, fake traffic particles or full-screen glow overlay. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('worldCanvas'),stage=$('stage'),ctx=canvas.getContext('2d',{alpha:false});
const W=180,H=112,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),fmt=n=>Math.round(Number(n)||0).toLocaleString('sv-SE');
const palette={dwelling:'#d6bb93',midrise:'#9abfc2',highrise:'#a4c9d1',
 shop:'#e0bd88',mall:'#d9c293',farm:'#90a66b',workshop:'#c6a37a',academy:'#b7d2be',power:'#caaf87',observatory:'#afc8c0',exchange:'#e3c18d',archive:'#a3c0ae',clinic:'#b8d1b3',council:'#c9b39a',transport:'#b9ab91',factory:'#c9a58c',shipyard:'#c4b197',commons:'#9cba86',communication:'#bac1ab'};
const colors=['#325b53','#577c5c','#9c9b69','#746e52','#8a987e','#688f94'];
let worker=null,frame=null,geography=null,terrainCanvas=null,terrainLOD=null,paused=false,timeScale=1,seed=119073,active=false;
let selectedCity=null,selectedAgent=null,followAgentId=0,detail=null,worldZoom=1;
let activePane='overview';
let view={x:90,y:56,zoom:1},target={x:90,y:56,zoom:1};
let dragging=false,moved=false,down=null,dragStart=null,cameraOverride=false,follow=true;
let show={buildings:true,roads:true,life:true,traffic:true,labels:true};
let sampleMap=new Map(),sampleAt=0,lastPaint=0,lastMetrics=0,lastDetails=0;
const deferredCityLabels=[];
let size={w:1,h:1,dpr:1},toastTimer=null,centered=false,overviewUpdate=0;
let lastCameraTransmission=0,lastPanelRefresh=0,renderErrors=0;
const hash=n=>{let v=(n|0)>>>0;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0};
const textSafe=x=>String(x??'');
// Persist typed arrays, Sets and Maps with their original types. Bare
// JSON.stringify silently destroyed V9/V11 saves containing these objects.
function pack(_key,value){
 if(value instanceof Map)return{__kosType:'Map',entries:[...value]};
 if(value instanceof Set)return{__kosType:'Set',entries:[...value]};
 if(ArrayBuffer.isView(value))return{__kosType:value.constructor.name,data:Array.from(value)};
 return value;
}
function unpack(_key,value){
 if(!value||typeof value!=='object'||!value.__kosType)return value;
 if(value.__kosType==='Map')return new Map(value.entries);
 if(value.__kosType==='Set')return new Set(value.entries);
 const ctor={Float32Array,Float64Array,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Int32Array}[value.__kosType];
 return ctor?new ctor(value.data):value;
}
function announce(message){
 const t=$('toast');t.textContent=message;t.classList.remove('hidden');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),3600);
}
function send(m){worker?.postMessage(m)}
function resize(){
 const rect=stage.getBoundingClientRect();size.w=Math.max(1,rect.width);size.h=Math.max(1,rect.height);
 size.dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(size.w*size.dpr);canvas.height=Math.round(size.h*size.dpr);
}
window.addEventListener('resize',resize,{passive:true});
function viewRect(){
 // COVER, never CONTAIN: a portrait screen sees one cropped but seamless
 // part of the actual simulation, rather than three identical continents.
 // Both axes use the SAME world-to-screen scale; never stretch terrain.
 const aspect=Math.max(.1,size.w/Math.max(1,size.h));
 const baseW=Math.min(W,H*aspect);
 return{w:baseW/view.zoom,h:baseW/aspect/view.zoom};
}
function coord(x,y){
 const v=viewRect();
 return{x:size.w*.5+(x-view.x)*size.w/v.w,y:size.h*.5+(y-view.y)*size.h/v.h};
}
function unproject(px,py){
 const v=viewRect();return{x:view.x+(px/size.w-.5)*v.w,y:view.y+(py/size.h-.5)*v.h};
}
function clampCamera(obj){
 obj.zoom=clamp(obj.zoom,1,18);
 const aspect=Math.max(.1,size.w/Math.max(1,size.h));
 const vw=Math.min(W,H*aspect)/obj.zoom;
 const vh=vw/aspect;
 // Clamping to real terrain bounds ensures even animated camera positions
 // cannot expose undefined geography around the single actual world tile.
 obj.x=vw>=W?W/2:clamp(obj.x,vw/2,W-vw/2);
 obj.y=vh>=H?H/2:clamp(obj.y,vh/2,H-vh/2);
 return obj;
}
function cameraChanged(force=false){
 clampCamera(target);
 const now=performance.now();
 if(force||now-lastCameraTransmission>300){
  lastCameraTransmission=now;
  send({type:'camera',view:{x:target.x,y:target.y,zoom:target.zoom}});
 }
 $('zoomReadout').textContent='×'+target.zoom.toFixed(1);
}
function stopFollowingIndividual(){
 if(followAgentId){followAgentId=0;send({type:'followOrganism',id:0});}
}
function followIndividual(id,x,y){
 const agentId=Number(id)||0;
 if(!agentId)return;
 followAgentId=agentId;follow=false;cameraOverride=true;
 if(Number.isFinite(x))target.x=x;
 if(Number.isFinite(y))target.y=y;
 target.zoom=Math.max(13,Math.min(18,target.zoom));
 cameraChanged(true);
 send({type:'followOrganism',id:agentId});
 send({type:'inspectOrganism',id:agentId});
 $('inspector').classList.remove('hidden');
 announce('Följer organism #'+agentId+' · klicka CENTRERA för att avsluta');
}
function centerOnLife(){
 stopFollowingIndividual();
 const sites=frame?.sites||[],dens=frame?.density;
 let x=0,y=0,total=0;
 if(sites.length){
  // Use the dominant settlement as a robust center. Outlying villages
  // must not pull the camera into empty land.
  const largest=sites.slice().sort((a,b)=>(b.assetCount||0)-(a.assetCount||0))[0];
  const anchor=largest||sites[0];
  for(const s of sites){
   const d=Math.hypot(s.x-anchor.x,s.y-anchor.y);
   if(d>43)continue;
   const weight=1+Math.sqrt(1+(s.assetCount||0))*2;
   x+=s.x*weight;y+=s.y*weight;total+=weight;
  }
 }
 if(!total&&dens){
  for(let i=0;i<dens.length;i++){
   const n=dens[i];if(!n)continue;
   x+=((i%36+.5)*W/36)*n;y+=(Math.floor(i/36)+.5)*H/24*n;total+=n;
  }
 }
 if(!total){x=90;y=56;total=1;}
 target.x=x/total;target.y=y/total;
 if(sites.length){
  const local=sites.filter(s=>Math.hypot(s.x-target.x,s.y-target.y)<38);
  const spread=local.reduce((m,s)=>Math.max(m,Math.abs(s.x-target.x),Math.abs(s.y-target.y)),8);
  target.zoom=clamp(180/(spread*3.1),1.25,5.6);
 }else target.zoom=clamp(target.zoom,1.3,3.2);
 clampCamera(target);cameraChanged();cameraOverride=false;centered=true;
}
function zoomAt(multiplier,px=size.w/2,py=size.h/2){
 const point=unproject(px,py),next=clamp(target.zoom*multiplier,1,18);
 const factor=target.zoom/next;
 target.x=point.x+(target.x-point.x)*factor;
 target.y=point.y+(target.y-point.y)*factor;
 target.zoom=next;cameraOverride=true;if(!followAgentId)follow=false;cameraChanged(true);
}
const earthColor=(type,wet,temp,n,xx,yy)=>{
 const cool=clamp(.88+(temp-.5)*.27,.70,1.08);
 const k=(hash((xx+yy*W)^seed)&255)/255;
 const lift=(k-.5)*9;
 let color;
 if(type===0)color=[31,77,102]; // Deep water and wet basins
 else if(type===1)color=[58,109,75]; // Forest and fertile lowlands
 else if(type===2)color=[145,142,88]; // Prairies, savanna and fields
 else color=[162,128,93]; // Highland stone, mineral surfaces
 const wetness=wet>0.71?[-8,9,10]:wet<.3?[12,-8,-10]:[0,0,0];
 return [0,1,2].map((j)=>Math.round(clamp(color[j]*cool+lift+wetness[j],0,255)));
};
function generateTerrain(){
 if(!geography)return;
 if(window.KosmosTerrainV15){
  // Never run the old ~730k-pixel CPU-generated overview synchronously
  // on Safari's UI thread. A 20k-cell atlas is used momentarily while the
  // dedicated graphics worker constructs the detailed multiscale terrain.
  const coarse=document.createElement('canvas');coarse.width=W;coarse.height=H;
  const coarseCtx=coarse.getContext('2d',{alpha:false});
  const image=coarseCtx.createImageData(W,H);
  for(let i=0;i<W*H;i++){
   const x=i%W,y=(i/W)|0;
   const col=earthColor(geography.terrain[i],
    geography.water[i],geography.temperature[i],i,x,y);
   const p=i*4;
   image.data[p]=col[0];image.data[p+1]=col[1];
   image.data[p+2]=col[2];image.data[p+3]=255;
  }
  coarseCtx.putImageData(image,0,0);
  terrainCanvas=coarse;
  terrainLOD?.dispose();
  terrainLOD=window.KosmosTerrainV15.create(geography,seed);
  return;
 }
 const off=document.createElement('canvas');off.width=W*6;off.height=H*6;
 const out=off.getContext('2d',{alpha:false});
 const pixel=out.createImageData(W*6,H*6);
 const terrain=geography.terrain,water=geography.water,temp=geography.temperature;
 // V14: interpolate the REAL four neighboring habitat cells so the
 // previously rectangular biome borders flow as continuous coastlines and
 // forests. No fictitious climate layers or simulated resources are added.
 const base=new Uint8Array(W*H*3);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const j=x+y*W,col=earthColor(terrain[j],water[j],temp[j],j,x,y);
  base[j*3]=col[0];base[j*3+1]=col[1];base[j*3+2]=col[2];
 }
 const blend=t=>t*t*(3-2*t);
 for(let y=0;y<H*6;y++)for(let x=0;x<W*6;x++){
  const wx=(x+.5)/6-.5,wy=(y+.5)/6-.5;
  const gx=Math.floor(wx),gy=Math.floor(wy);
  const fx=blend(wx-gx),fy=blend(wy-gy);
  const x0=((gx%W)+W)%W,x1=(x0+1)%W;
  const y0=((gy%H)+H)%H,y1=(y0+1)%H;
  const p00=(x0+y0*W)*3,p10=(x1+y0*W)*3;
  const p01=(x0+y1*W)*3,p11=(x1+y1*W)*3;
  const noise=(hash(x*1147+y*3307+seed)&255)/255;
  const filmGrain=(noise-.5)*6.5;
  const k=4*(x+y*W*6);
  for(let z=0;z<3;z++){
   const north=base[p00+z]*(1-fx)+base[p10+z]*fx;
   const south=base[p01+z]*(1-fx)+base[p11+z]*fx;
   pixel.data[k+z]=clamp(north*(1-fy)+south*fy+filmGrain,0,255);
  }
  pixel.data[k+3]=255;
 }
 out.putImageData(pixel,0,0);
 // Coastlines and tectonic / biome seams provide geographical relief.
 out.save();out.scale(6,6);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const j=x+y*W,t=terrain[j],t1=terrain[j+1],t2=terrain[j+W];
  if(t===0&&t1!==0||t!==0&&t1===0){out.strokeStyle='#c2b79088';out.lineWidth=.2;out.beginPath();out.moveTo(x+1,y);out.lineTo(x+1,y+1);out.stroke();}
  if(t===0&&t2!==0||t!==0&&t2===0){out.strokeStyle='#c2b79066';out.lineWidth=.2;out.beginPath();out.moveTo(x,y+1);out.lineTo(x+1,y+1);out.stroke();}
  if(t===3&&hash(j)%17===0){out.strokeStyle='#554f4188';out.lineWidth=.35;out.beginPath();out.moveTo(x-.45,y+.6);out.lineTo(x+.3,y-.5);out.lineTo(x+.65,y+.3);out.stroke();}
  if(t===1&&hash(j)%7===0){
   // Deterministic forest canopy tied to the actual woodland habitat.
   // These are map texture, not invented agent-based tree organisms.
   const size=.32+(hash(j+29)%45)/110;
   out.fillStyle='#294c338b';out.beginPath();
   out.moveTo(x,y-size*.7);out.lineTo(x-size*.65,y+size*.5);
   out.lineTo(x+size*.65,y+size*.5);out.closePath();out.fill();
   out.strokeStyle='#a1b37d77';out.lineWidth=.11;out.stroke();
  }
  if(t===0&&hash(j)%27===0){
   out.strokeStyle='#c2d9d33c';out.lineWidth=.13;
   out.beginPath();out.moveTo(x-.36,y);out.lineTo(x+.34,y-.08);out.stroke();
  }
 }
 out.restore();terrainCanvas=off;
 // Overview is upgraded asynchronously from exactly the same worker-sent
 // ecological fields, while close zooms request independent fine-scale tiles.
 // The preexisting V14 map stays visible during tile generation.
 terrainLOD?.dispose();
 terrainLOD=window.KosmosTerrainV15
  ?window.KosmosTerrainV15.create(geography,seed):null;
}
function roundRect(x,y,w,h,r,fill,stroke){
 if(w<=0||h<=0)return;const rr=Math.min(r,w/2,h/2);
 ctx.beginPath();ctx.roundRect(x,y,w,h,rr);
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
}
function drawTerrain(){
 ctx.fillStyle='#284949';ctx.fillRect(0,0,size.w,size.h);
 const atlas=terrainLOD?.getOverview()||terrainCanvas;
 if(!atlas)return;
 const tl=coord(0,0),br=coord(W,H);
 ctx.imageSmoothingEnabled=true;
 // One physical world => one rendered atlas. Use viewport COVER projection
 // and camera panning, not periodic visual copies at x1.0.
 ctx.drawImage(atlas,tl.x,tl.y,br.x-tl.x,br.y-tl.y);
}
function inScreen(p,margin=60){return p.x>=-margin&&p.x<size.w+margin&&p.y>=-margin&&p.y<size.h+margin}
function lighten(hex,delta){
 const n=parseInt(hex.slice(1),16);const a=[n>>>16,(n>>>8)&255,n&255];
 return '#'+a.map(c=>clamp(c+delta,0,255).toString(16).padStart(2,'0')).join('');
}
function drawRoads(){
 if(!show.roads||!frame?.v11)return;
 for(const road of frame.v11.roads||[]){
  const points=road.polyline?.length?road.polyline:[[road.x1,road.y1],[road.x2,road.y2]];
  if(points.length<2)continue;
  const first=coord(points[0][0],points[0][1]),last=coord(points.at(-1)[0],points.at(-1)[1]);
  if(!inScreen(first,250)&&!inScreen(last,250))continue;
  const make=()=>{ctx.beginPath();points.forEach((v,i)=>{const p=coord(v[0],v[1]);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);})};
  const width=clamp(.9+view.zoom*.53+Math.log2(1+road.capacity)*.46,1.2,9);
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  make();ctx.lineWidth=width+2.6;ctx.strokeStyle='#23352d';ctx.stroke();
  make();ctx.lineWidth=width;ctx.strokeStyle='#d3b88a';ctx.stroke();
  if(view.zoom>4.5){ctx.setLineDash([6,8]);make();ctx.lineWidth=.8;ctx.strokeStyle='#f0dbc1b0';ctx.stroke();}
  ctx.restore();
 }
}
function drawCooperation(){
 if(!frame?.civic?.links||view.zoom>3.2)return;
 const places=new Map((frame.sites||[]).map(c=>[c.id,c]));
 ctx.save();
 for(const edge of frame.civic.links){
  const a=places.get(edge.from),b=places.get(edge.to);
  if(!a||!b||!edge.trades)continue;
  const p=coord(a.x,a.y),q=coord(b.x,b.y);
  if(!inScreen(p,90)&&!inScreen(q,90))continue;
  const strength=Math.min(1,Math.log2(1+edge.trades)/6);
  ctx.strokeStyle='rgba(153,232,189,'+(0.20+strength*.38)+')';
  ctx.lineWidth=1+strength*2;
  ctx.setLineDash([6,7]);
  ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
 }
 ctx.setLineDash([]);ctx.restore();
}
function buildingLocation(city,asset){
 const n=city.assetCount||city.assets?.length||1;
 const r=Math.min(13,2.4+Math.sqrt(n)*.39);
 return {x:city.x+(Number(asset.x)||0)*r,y:city.y+(Number(asset.y)||0)*r};
}
function buildingDraw(city,a,p,scale){
 if(window.KosmosArtV13){window.KosmosArtV13.building(ctx,city,a,p,scale);return;}
 const kind=a.kind||'dwelling';const base=palette[kind]||'#cbbea1';
 const h=hash((a.id||1)*13+(a.modules||0)*17+(city.style||0)*37);
 const tall=kind==='observatory'||kind==='communication'||kind==='power'||kind==='factory';
 const large=kind==='workshop'||kind==='academy'||kind==='council'||kind==='shipyard';
 const bw=clamp(2+scale*(large?1.12:.9),2.1,19)*(h%3===0?1.24:1);
 const bh=clamp(1.7+scale*(tall?1.3:.85),2,18);
 if(kind==='farm'||kind==='commons'){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate((h%7)*Math.PI/14);
  roundRect(-bw*.62,-bh*.75,bw*1.25,bh*1.5,2,'#67835b','#aec38c');
  ctx.strokeStyle='#bed39a';ctx.lineWidth=Math.max(.6,bw*.09);
  for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(-bw*.45,i*bh*.36);ctx.lineTo(bw*.45,i*bh*.36);ctx.stroke()}
  ctx.restore();return;
 }
 ctx.save();
 const sh=clamp(scale*.48,1,8);
 roundRect(p.x-bw*.5+sh,p.y-bh*.5+sh,bw,bh,1.4,'#1c3130b0');
 roundRect(p.x-bw*.5,p.y-bh*.5,bw,bh,1.5,base,lighten(base,21));
 ctx.fillStyle=lighten(base,30);ctx.beginPath();
 ctx.moveTo(p.x-bw*.55,p.y-bh*.5);ctx.lineTo(p.x,p.y-bh*.5-Math.min(11,scale*.54+1));
 ctx.lineTo(p.x+bw*.55,p.y-bh*.5);ctx.closePath();ctx.fill();
 if(tall){
  const towerW=bw*.26;ctx.fillStyle=lighten(base,15);
  ctx.fillRect(p.x+bw*.09,p.y-bh*.65-Math.min(15,scale*.8),towerW,Math.min(17,scale*.84));
 }
 if(view.zoom>3.5){
  const windowSize=clamp(scale*.15,1,2.3);
  ctx.fillStyle='#334a48';for(let i=-1;i<=1;i++)ctx.fillRect(p.x+bw*i*.27-windowSize/2,p.y-windowSize/2,windowSize,windowSize);
 }
 ctx.restore();
}
function drawCity(city){
 if(!show.buildings)return;
 if(view.zoom<=2.4&&window.KosmosPlanetV14){
  const center=coord(city.x,city.y);
  if(!inScreen(center,170))return;
  window.KosmosPlanetV14.stamp(ctx,city,center,view.zoom,
   performance.now(),show.labels);
  return;
 }
 const center=coord(city.x,city.y),assets=city.assets||[],works=city.works||[];
 const count=city.assetCount||assets.length,rad=Math.min(13,2.4+Math.sqrt(Math.max(1,count))*.39);
 const scale=size.w/viewRect().w,rr=rad*scale;
 if(!inScreen(center,rr+80))return;
 ctx.save();
 // Hard-edged actual built footprint: no translucent global population fog.
 if(count){
  ctx.fillStyle='#a89d7b29';ctx.strokeStyle='#c2af8d7a';
  ctx.lineWidth=clamp(.7+view.zoom*.17,.7,2.1);
  ctx.beginPath();ctx.ellipse(center.x,center.y,Math.max(3,rr),Math.max(2,rr*.77),(city.style||0)*.12,0,Math.PI*2);ctx.fill();ctx.stroke();
 }
 // These streets exist only after a real transport-construction project.
 for(const road of city.localRoads||[]){
  const a=coord(buildingLocation(city,{x:road.x1,y:road.y1}));
  const b=coord(buildingLocation(city,{x:road.x2,y:road.y2}));
  if(!inScreen(a,35)&&!inScreen(b,35))continue;
  const lw=clamp(1.0+view.zoom*.23+Math.log2(1+(road.capacity||1))*.35,1.3,5);
  ctx.strokeStyle='#34443a';ctx.lineWidth=lw+1.6;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  ctx.strokeStyle=road.kind==='freight-lane'?'#d8bf93':
   road.kind==='field-track'?'#bfb18c':'#d7cdb5';
  ctx.lineWidth=lw;ctx.stroke();
 }
 if(rr<10&&view.zoom<2.2){
  // World-scale city silhouettes are the actual built structures, not random squares.
  const bodyScale=clamp(2+view.zoom*.55,2,4.2);
  const showing=assets.slice(-Math.min(26,assets.length));
  for(const a of showing){
   const point=buildingLocation(city,a),p=coord(point.x,point.y);
   if(!inScreen(p,25))continue;
   buildingDraw(city,a,p,bodyScale);
  }
 }else{
  const bodyScale=clamp(1.1+view.zoom*1.0,2,20);
  for(const a of assets){
   const point=buildingLocation(city,a),p=coord(point.x,point.y);
   if(!inScreen(p,35))continue;
   buildingDraw(city,a,p,bodyScale);
  }
 }
 for(const item of works){
  if(!Number.isFinite(item.x)||!Number.isFinite(item.y))continue;
  const p=coord(buildingLocation(city,item).x,buildingLocation(city,item).y);
  if(!inScreen(p,40))continue;
  const k=clamp(5+view.zoom*1.2,5,13);
  ctx.save();ctx.strokeStyle='#edcf92';ctx.lineWidth=1.6;ctx.setLineDash([3,3]);
  ctx.strokeRect(p.x-k/2,p.y-k/2,k,k);ctx.setLineDash([]);
  const progress=clamp(item.progress||0,0,1);
   // Foundations, structural frames and installations are drawn ONLY from
   // the actual project labor progression; never as finished city assets.
   if(progress>=.18){
    ctx.fillStyle='#d2c19a55';ctx.fillRect(p.x-k*.43,p.y-k*.27,k*.86,k*.30);
   }
   if(progress>=.38){
    ctx.strokeStyle='#d6b77c';ctx.lineWidth=1.2;
    const rise=k*.60*clamp((progress-.32)/.43,0,1);
    for(const x of [p.x-k*.38,p.x,p.x+k*.38]){
     ctx.beginPath();ctx.moveTo(x,p.y+k*.18);
     ctx.lineTo(x,p.y+k*.18-rise);ctx.stroke();
    }
   }
   if(progress>=.76){
    ctx.strokeStyle='#d5dfbf';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(p.x-k*.38,p.y-k*.40);
    ctx.lineTo(p.x+k*.38,p.y-k*.40);ctx.stroke();
   }
   if(item.stallReason&&view.zoom>4.5){
    ctx.fillStyle='#d99b87';ctx.fillRect(p.x-k*.5,p.y-k*.55,k,2);
   }
   ctx.fillStyle='#c7b073';ctx.fillRect(p.x-k/2,p.y+k*.65,k*progress,2.5);
  ctx.restore();
 }
 if(show.labels&&count>0&&view.zoom>2.4)
  deferredCityLabels.push({name:city.name,center,rr,count});
 ctx.restore();
}
function updateSpecimens(f){
 const at=performance.now();const next=new Set();
 for(const a of f.creatures||[]){
  next.add(a.id);let old=sampleMap.get(a.id);
  if(old){old.tx=a.x;old.ty=a.y;old.data=a;old.live=true;}
  else sampleMap.set(a.id,{data:a,x:a.x,y:a.y,tx:a.x,ty:a.y,alpha:0,live:true});
 }
 for(const [id,p] of sampleMap)if(!next.has(id))p.live=false;
 sampleAt=at;
}
function drawCreatures(now){
 if(!show.life||!frame)return;
 for(const [id,a] of sampleMap){
  a.x+=(a.tx-a.x)*.18;a.y+=(a.ty-a.y)*.18;
  a.alpha=clamp(a.alpha+(a.live?.06:-.075),0,1);
  if(!a.live&&a.alpha<.02){sampleMap.delete(id);continue}
  const p=coord(a.x,a.y);
  if(!inScreen(p,30)||a.alpha<.03)continue;
  ctx.save();ctx.globalAlpha=a.alpha;
  const nodes=a.data.nodes||[],sz=clamp(7+Math.pow(view.zoom,1.35)*1.5,8,72),hue=a.data.color||185;
  if(window.KosmosAnatomyV16||window.KosmosArtV13){
   (window.KosmosAnatomyV16||window.KosmosArtV13).organism(ctx,a.data,p,sz,now,id===followAgentId);
   ctx.restore();continue;
  }
  ctx.translate(p.x,p.y);ctx.rotate(a.data.heading||0);
  if(view.zoom<4||nodes.length<2){
   const count=clamp(3+Math.floor((a.data.segments||1)/4),3,9);
   ctx.beginPath();
   for(let i=0;i<count*2;i++){
    const th=i*Math.PI/count;
    const r=sz*(i%2?.7:1.04);
    if(i===0)ctx.moveTo(Math.cos(th)*r,Math.sin(th)*r);
    else ctx.lineTo(Math.cos(th)*r,Math.sin(th)*r);
   }
   ctx.closePath();ctx.fillStyle='hsl('+hue+',56%,76%)';ctx.fill();
  }else{
   const max=Math.max(1,...nodes.map(n=>Math.hypot(n.x||0,n.y||0)+(n.r||0)));
   const fact=sz/max*1.9;
   ctx.lineCap='round';ctx.lineJoin='round';
   for(let i=1;i<nodes.length;i++){
    const n=nodes[i],parent=nodes[n.parent]||nodes[0];
    const flexible=['tentacle','fin','cilium','sail','joint','membrane'].includes(n.type);
    const sway=flexible?Math.sin(now*.004+a.data.id*.4+i)*.15:0;
    ctx.strokeStyle='hsl('+(n.hue??hue)+',63%,72%)';
    ctx.lineWidth=clamp((n.r||.1)*fact*1.4,.8,4);
    ctx.beginPath();ctx.moveTo((parent.x||0)*fact,(parent.y||0)*fact);
    ctx.lineTo(((n.x||0)+sway)*fact,(n.y||0)*fact);ctx.stroke();
   }
   for(const n of nodes){
    ctx.beginPath();ctx.arc((n.x||0)*fact,(n.y||0)*fact,clamp((n.r||.15)*fact,1,6),0,Math.PI*2);
    ctx.fillStyle='hsl('+(n.hue??hue)+',75%,69%)';ctx.fill();
   }
  }
  ctx.restore();
 }
}
function drawVehicleGlyph(mode,s){
 ctx.lineWidth=Math.max(.85,s*.10);ctx.strokeStyle='#1f3031';
 ctx.lineCap='round';ctx.lineJoin='round';
 if(mode==='boat'){
  ctx.fillStyle='#ddbf83';ctx.beginPath();
  ctx.moveTo(s*1.45,0);ctx.lineTo(s*.55,s*.68);ctx.lineTo(-s*1.1,s*.57);
  ctx.lineTo(-s*1.35,0);ctx.lineTo(-s*1.1,-s*.57);
  ctx.lineTo(s*.55,-s*.68);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#7faeba';ctx.fillRect(-s*.27,-s*.35,s*.65,s*.70);
  return;
 }
 if(mode==='aircraft'){
  ctx.fillStyle='#ece6d0';ctx.beginPath();ctx.moveTo(s*1.72,0);
  ctx.lineTo(s*.10,s*.22);ctx.lineTo(-s*.64,s*1.07);
  ctx.lineTo(-s*.95,s*.95);ctx.lineTo(-s*.54,s*.14);
  ctx.lineTo(-s*1.25,s*.37);ctx.lineTo(-s*1.30,-s*.37);
  ctx.lineTo(-s*.54,-s*.14);ctx.lineTo(-s*.95,-s*.95);
  ctx.lineTo(-s*.64,-s*1.07);ctx.lineTo(s*.10,-s*.22);
  ctx.closePath();ctx.fill();ctx.stroke();return;
 }
 if(mode==='train'){
  ctx.fillStyle='#c8c0ab';
  for(let i=0;i<3;i++){const x=s*.05-i*s*.85;
   ctx.fillRect(x,-s*.40,s*.67,s*.8);ctx.strokeRect(x,-s*.40,s*.67,s*.8);}
  ctx.fillStyle='#d5a26b';ctx.fillRect(s*.16,-s*.34,s*.62,s*.68);
  ctx.strokeRect(s*.16,-s*.34,s*.62,s*.68);return;
 }
 if(mode==='truck'||mode==='cart'||mode==='bicycle'){
  if(mode==='bicycle'){
   ctx.strokeStyle='#b4daca';ctx.beginPath();
   ctx.arc(-s*.6,s*.38,s*.34,0,Math.PI*2);
   ctx.moveTo(s*.62,s*.38);ctx.arc(s*.62,s*.38,s*.34,0,Math.PI*2);ctx.stroke();
   ctx.beginPath();ctx.moveTo(-s*.6,s*.38);ctx.lineTo(-s*.05,-s*.30);
   ctx.lineTo(s*.62,s*.38);ctx.lineTo(-s*.22,s*.38);ctx.lineTo(-s*.6,s*.38);ctx.stroke();
   return;
  }
  ctx.fillStyle=mode==='truck'?'#d9b685':'#abca9c';
  ctx.fillRect(-s*1.0,-s*.47,s*1.42,s*.94);
  ctx.strokeRect(-s*1.0,-s*.47,s*1.42,s*.94);
  ctx.fillStyle='#d5d9c4';ctx.fillRect(s*.44,-s*.43,s*.54,s*.86);
  ctx.strokeRect(s*.44,-s*.43,s*.54,s*.86);
  ctx.fillStyle='#273437';ctx.fillRect(-s*.69,s*.41,s*.35,s*.20);
  ctx.fillRect(s*.60,s*.41,s*.25,s*.20);
  return;
 }
 // Real courier without a manufactured vehicle.
 ctx.fillStyle='#e7c68b';ctx.beginPath();ctx.moveTo(s*1.1,0);
 ctx.lineTo(-s*.85,-s*.65);ctx.lineTo(-s*.48,0);
 ctx.lineTo(-s*.85,s*.65);ctx.closePath();ctx.fill();ctx.stroke();
}
function drawTraffic(){
 if(!show.traffic||!frame)return;
 const lookup=new Map((frame.sites||[]).map(s=>[s.id,s]));
 const rails=(frame.mobility?.links||[]).filter(l=>l.type==='rail');
 for(const line of rails){
  const road=(frame.v11?.roads||[]).find(r=>
   (r.from===line.from&&r.to===line.to)||(r.from===line.to&&r.to===line.from));
  if(!road)continue;
  const nodes=road.polyline||[[road.x1,road.y1],[road.x2,road.y2]];
  if(nodes.length<2)continue;
  ctx.save();ctx.strokeStyle='#e5c595';ctx.lineWidth=clamp(view.zoom*.40,1.3,4);
  ctx.setLineDash([6,3]);ctx.beginPath();
  for(let i=0;i<nodes.length;i++){
   const p=coord(nodes[i][0],nodes[i][1]);
   if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
  }
  ctx.stroke();ctx.restore();
 }
 for(const airport of (frame.mobility?.links||[]).filter(l=>l.type==='airfield')){
  const place=lookup.get(airport.from);if(!place)continue;
  const p=coord(place.x,place.y);if(!inScreen(p,20))continue;
  const k=clamp(3+view.zoom*.8,4,12);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.30);
  ctx.fillStyle='#2e4543';ctx.fillRect(-k*1.3,-k*.22,k*2.6,k*.44);
  ctx.strokeStyle='#e8dbbd';ctx.setLineDash([2.5,2]);
  ctx.beginPath();ctx.moveTo(-k,0);ctx.lineTo(k,0);ctx.stroke();ctx.restore();
 }
 const all=[...(frame.v11?.carriers||[]).map(o=>({...o,to:o.destination,mode:'walk',trade:false})),
  ...(frame.v12?.carriers||[]).map(o=>({...o,trade:true}))];
 for(const a of all){
  const p=coord(a.x,a.y);if(!inScreen(p,25))continue;
  const city=lookup.get(a.to),s=clamp(3+view.zoom*.82,4,17);
  const heading=city?Math.atan2(city.y-a.y,city.x-a.x):0;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(heading);
  // A boat is only drawn on actual sea; its crew walks to and from ports.
  const ix=Math.floor(a.x),iy=Math.floor(a.y);
  const onSea=geography?.terrain&&ix>=0&&ix<W&&iy>=0&&iy<H&&
   geography.terrain[ix+iy*W]===0;
  const mode=a.mode==='boat'&&!onSea?'walk':a.mode||'walk';
  drawVehicleGlyph(mode,s);ctx.restore();
 }
}
function drawDensity(){
 // Density is not rendered as cloudy light. Only very sparse, local,
 // non-glowing census boundaries indicate populations without visible bodies.
 if(!frame?.density||view.zoom>1.8)return;
 const dens=frame.density;
 for(let y=0;y<24;y++)for(let x=0;x<36;x++){
  const n=dens[x+y*36];if(n<4)continue;
  const p=coord((x+.5)*W/36,(y+.5)*H/24);
  if(!inScreen(p,20))continue;
  const r=clamp(Math.log2(n)*.9,1,6);
  ctx.fillStyle='rgba(236,226,173,.14)';
  ctx.fillRect(p.x-r/2,p.y-r/2,r,r);
 }
}
/* Mid-city zoom labels are separate from physical buildings, so a map
 * showing 150 settlements never prints 150 overlapping city nameplates.
 */
function drawCityNames(){
 if(!show.labels||!deferredCityLabels.length)return;
 const mobile=size.w<690,limit=mobile?(view.zoom<5?7:12):22;
 const occupied=[];
 const priorities=deferredCityLabels.slice().sort((a,b)=>b.count-a.count);
 ctx.save();
 for(const site of priorities){
  if(occupied.length>=limit)break;
  const font=clamp(10+view.zoom*.38,10,14);
  ctx.font='700 '+font+'px "DM Sans",sans-serif';
  const w=ctx.measureText(site.name).width+17,h=21;
  const px=site.center.x-w*.5,py=site.center.y-site.rr*.76-27;
  if(px<8||px+w>size.w-8||py<(mobile?104:54)||py+h>size.h-45)continue;
  const box={x:px,y:py,w,h};
  if(occupied.some(r=>box.x<r.x+r.w+9&&box.x+box.w+9>r.x&&
   box.y<r.y+r.h+6&&box.y+box.h+6>r.y))continue;
  occupied.push(box);
  roundRect(px,py,w,h,4,'#102828ed','#91b29d9c');
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f5ecd7';
  ctx.fillText(site.name,site.center.x,py+h*.52);
 }
 ctx.restore();
}
/* V14.1 PLANETARY LABEL LOD.
 * A settlement does not become a 200px text banner just because 90 others
 * exist nearby. Real sites stay in frame.sites and remain inspectable.
 */
function drawPlanetSettlements(visible,now){
 if(!visible.length||!show.buildings)return;
 const mobile=size.w<690,zoom=view.zoom;
 const maximum=zoom<1.6?(mobile?8:17):(mobile?13:26);
 const maxLabels=show.labels?(zoom<1.6?(mobile?4:10):(mobile?7:15)):0;
 const sorted=visible.slice().sort((a,b)=>
  (b.city.assetCount||0)-(a.city.assetCount||0)||a.city.id-b.city.id);
 const chosen=[],small=[];
 for(const point of sorted){
  const count=point.city.assetCount||point.city.assets?.length||0;
  if(count===0&&!point.city.works?.length){small.push(point);continue;}
  const spriteSize=20+Math.sqrt(Math.max(1,count))*5;
  let close=false;
  for(const previous of chosen){
   const spacing=clamp((spriteSize+previous.spriteSize)*.43,42,115);
   if(Math.hypot(previous.x-point.x,previous.y-point.y)<spacing){
    close=true;break;
   }
  }
  if(chosen.length<maximum&&!close)
   chosen.push({...point,spriteSize});
  else small.push(point);
 }
 // Background micro-settlements are map signs for real locations; the full
 // built footprint is retained in state and appears at closer zoom.
 ctx.save();
 for(const point of small.slice(0,800)){
  if(point.x<0||point.x>size.w||point.y<0||point.y>size.h)continue;
  const n=point.city.assetCount||0;
  const radius=clamp(1.6+Math.sqrt(n)*.24,2,4.7);
  ctx.beginPath();ctx.arc(point.x,point.y,radius,0,Math.PI*2);
  ctx.fillStyle=n?'#edd39c9b':'#9db5a777';ctx.fill();
  if(n>7){ctx.strokeStyle='#1b3d3abd';ctx.lineWidth=1;ctx.stroke();}
 }
 ctx.restore();
 // Only a few strongest settlements get the detailed built atlas at x1.
 // Nothing is removed from the simulated world or list of clickable cities.
 for(const city of chosen){
  window.KosmosPlanetV14.stamp(ctx,city.city,{x:city.x,y:city.y},
    zoom,now,false);
 }
 // Labels are independently allocated with actual 2D collision testing.
 // Sidebar, top toolbar and map-hint areas are reserved from consideration.
 let placed=0;
 const used=[];
 ctx.save();
 for(const city of chosen){
  if(placed>=maxLabels)break;
  const count=city.city.assetCount||0;
  if(count<1)continue;
  const label=city.city.name+' · '+count;
  ctx.font='700 '+(mobile?'10':'11')+'px "DM Sans",sans-serif';
  const w=Math.min(size.w-18,ctx.measureText(label).width+18),h=22;
  const px=clamp(city.x-w/2,9,size.w-w-9);
  const spriteHeight=city.spriteSize*Math.pow(zoom,.54)*.81;
  const py=city.y-spriteHeight*.52-h-7;
  const box={x:px,y:py,w,h};
  if(py< (mobile?103:60) || py>size.h-47)continue;
  if(mobile&&box.x<205&&py<128)continue;
  if(used.some(r=>box.x<r.x+r.w+8&&box.x+box.w+8>r.x&&
    box.y<r.y+r.h+8&&box.y+box.h+8>r.y))continue;
  used.push(box);placed++;
  roundRect(px,py,w,h,5,'#0d2525ed','#9ab99ca6');
  ctx.fillStyle='#f8efd9';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillText(label,px+w/2,py+h/2+.5);
 }
 ctx.restore();
}

function paint(now){
 // Never run an unbounded 60 FPS canvas loop when map labels and geometry
 // require tens of thousands of paths. Dynamic 22–40 FPS cap is deliberate.
 if(document.hidden){requestAnimationFrame(paint);return}
 const budget=(frame?.sites?.length||0)>35?42:30;
 if(now-lastPaint<budget){requestAnimationFrame(paint);return}
 lastPaint=now;
 try{
 view.x+=(target.x-view.x)*.22;view.y+=(target.y-view.y)*.22;
 view.zoom+=(target.zoom-view.zoom)*.24;clampCamera(view);
 ctx.setTransform(size.dpr,0,0,size.dpr,0,0);
 ctx.clearRect(0,0,size.w,size.h);
 drawTerrain();
 terrainLOD?.drawDetail(ctx,coord,unproject,size.w,size.h,view.zoom);
 drawDensity();
 const ordered=(frame?.sites||[]).slice().sort((a,b)=>
  (a.assetCount||0)-(b.assetCount||0));
 const isPlanet=view.zoom<=2.4&&!!window.KosmosPlanetV14;
 deferredCityLabels.length=0;
 const worldSites=[];
 // Roads, trade, buildings and agent markers share exactly one projection;
 // removing repeated cities is as important as removing repeated terrain.
 drawRoads();drawCooperation();
 if(isPlanet){
  for(const city of ordered){
   const p=coord(city.x,city.y);
   if(p.x < -100||p.x > size.w+100||p.y < -100||p.y > size.h+100)continue;
   worldSites.push({city,x:p.x,y:p.y});
  }
  drawPlanetSettlements(worldSites,now);
 }else{
  for(const city of ordered)drawCity(city);
  drawCityNames();
 }
 drawTraffic();
 drawCreatures(now);
 }catch(error){
  if(renderErrors++<4)console.error('KOSMOSSCAN map render:',error);
 }
 requestAnimationFrame(paint);
}
function openCity(city){
 if(!city)return;
 stopFollowingIndividual();
 selectedCity=city;selectedAgent=null;
 send({type:'watchCity',id:city.id});
 target.x=city.x;target.y=city.y;target.zoom=clamp(Math.max(4,10-(city.assets?.length||0)*.016),4,11);
 cameraOverride=true;follow=false;cameraChanged();
 $('inspector').classList.remove('hidden');
 renderCityDetails(city,null);
}
function detailValue(k,v){const r=document.createElement('div');r.className='inspector-value';const name=document.createElement('span'),val=document.createElement('b');name.textContent=k;val.textContent=textSafe(v);r.append(name,val);return r;}
function renderCityDetails(city,full){
 const place=$('inspectorBody');place.replaceChildren();
 const kicker=document.createElement('small');kicker.textContent='GEOGRAFISK BOSÄTTNING #'+city.id;place.append(kicker);
 const h=document.createElement('h2');h.textContent=city.name;place.append(h);
 const text=document.createElement('p');text.textContent=(city.assetCount||city.assets?.length||0)+' färdigställda byggnader, '+(city.works?.length||0)+' aktiva byggprojekt. Alla objekt tillhör simulationens världstillstånd.';place.append(text);
 const h3=document.createElement('h3');h3.textContent='STADENS FAKTISKA DATA';place.append(h3);
 [['Samhälle',city.clanName],['Registrerade invånare',fmt(city.registeredResidents||0)],
 ['Flerbostadshus',fmt(city.midrises||0)],['Höghus',fmt(city.highrises||0)],
 ['Butiker',fmt(city.shops||0)],['Handelscentrum',fmt(city.malls||0)],
 ['Regional populationsuppskattning',fmt(city.population)],['Stadsnivå',city.level],['Bostäder',city.homes],['Gårdar',city.farms],['Verkstäder',city.workshops],['Forskningshus',city.library],['Lokalt material',Number(city.inventory?.material||0).toFixed(1)],
 ['Lokal föda',Number(city.inventory?.food||0).toFixed(1)],
 ['Marknadsform',city.market?.regime||'gemensam'],['Lagerregel: föda',Number(city.market?.reserveFood||0).toFixed(1)],
 ['Bokfört bytesvärde',Number(city.market?.ledger||0).toFixed(2)],['Aktiva arbeten',city.jobs||0],['Grundare',city.founderId?'#'+city.founderId:'—'],
 ['Grundarens art',city.founderSpecies||'—'],
 ['Vattenanpassad stad',city.aquatic?'ja':'nej'],['Byggprojekt',city.works?.length||0]].forEach(([k,v])=>place.append(detailValue(k,v)));
 const construction=city.construction||{};
  if(construction.active!==undefined){
   const h3c=document.createElement('h3');h3c.textContent='V18 · BYGGANDE OCH BOSTADSBALANS';
   place.append(h3c);
   [['Samtidiga byggprojekt',construction.active],
    ['Byggprojekt med resursstopp',construction.stalled],
    ['Verkliga byggarbetare',construction.crewSize],
    ['Bostadskapacitet (personer)',construction.housingCapacity],
    ['Registrerade boende',construction.registeredResidents],
    ['Bostadsbrist (personer)',construction.housingShortage],
    ['Arkitektoniska varianter',construction.namedStyles]]
   .forEach(([key,value])=>place.append(detailValue(key,fmt(value||0))));
   for(const reason of construction.stalls||[])
    place.append(detailValue('Byggstopp #'+reason.id,reason.reason));
  }
  const zoning=document.createElement('h3');zoning.textContent='STADSDELAR OCH FUNKTION';place.append(zoning);
 for(const [zone,n] of Object.entries(city.zones||{}).sort((a,b)=>b[1]-a[1]))
  place.append(detailValue(zone,n+' byggda objekt'));
 const bykind={};for(const a of city.assets||[])bykind[a.kind]=(bykind[a.kind]||0)+1;
 const types=document.createElement('h3');types.textContent='BYGGNADER I STADEN';place.append(types);
 for(const [key,val] of Object.entries(bykind).sort((a,b)=>b[1]-a[1]))place.append(detailValue(key,val));
  const distinct=[...new Set((city.assets||[]).map(a=>a.archetype).filter(Boolean))];
  if(distinct.length){
   const h4=document.createElement('h3');h4.textContent='ARKITEKTUR — SYNBARA VARIANTER';
   place.append(h4);
   place.append(detailValue('Unika namn i laddade byggnader',distinct.length));
   for(const name of distinct.slice(-16))place.append(detailValue('Arkitektur',name));
  }
  const projects=full?.active||city.works||[];
  if(projects.length){
   const ph=document.createElement('h3');ph.textContent='PÅGÅENDE BYGGARBETSPLATSER';
   place.append(ph);
   for(const job of projects.slice(0,12)){
    const progress=Number.isFinite(job.progress)?job.progress:
     (job.work||0)/Math.max(1,job.required||1);
    const spent=Number(job.spent||0),budget=Number(job.materialCost||0);
    const suffix=budget?' · material '+spent.toFixed(1)+'/'+budget.toFixed(1):'';
    const reason=job.stallReason?' · STOPP: '+job.stallReason:'';
    const phase=job.stage?' · '+job.stage:'';
    place.append(detailValue(job.title||job.kind,
     Math.round(Math.max(0,Math.min(1,progress))*100)+' %'+
     ' · '+(Array.isArray(job.workers)?job.workers.length:job.workers||0)+' arbetare'+phase+reason+suffix));
   }
  }
 if(full?.citizens?.length){
  const workers=document.createElement('h3');workers.textContent='FAKTISKA INVÅNARE OCH YRKEN';
  place.append(workers);
  for(const person of full.citizens.slice(0,12)){
   const btn=document.createElement('button');btn.className='detail-button';
   btn.textContent='#'+person.id+' · '+person.name+' · '+
    (person.profession||'utforskare');
   btn.onclick=()=>followIndividual(person.id,
    sampleMap.get(person.id)?.x,sampleMap.get(person.id)?.y);
   place.append(btn);
  }
 }
 if(full?.recent?.length){
  const title=document.createElement('h3');title.textContent='VERKLIGA HÄNDELSER';place.append(title);
  for(const ev of full.recent.slice(0,9)){
   const p=document.createElement('p');p.textContent='T+'+ev.step+' · '+ev.text;place.append(p);
  }
 }
 if(full?.civic){
  const topic=document.createElement('h3');topic.textContent='VERKLIGA ORGANISATIONER OCH SAMARBETEN';
  place.append(topic);
  for(const org of full.civic.institutions||[])
   place.append(detailValue(org.type+' · #'+org.id,
    org.memberIds.length+' medlemmar · '+org.workCount+' arbetsmoment · '+(org.facilities?.length||1)+' byggnader'));
  for(const record of (full.civic.cases||[]).slice(-9))
   place.append(detailValue('Ärende #'+record.id,
    record.status+' · projekt #'+record.projectId+
    (record.mediator?' · medlare #'+record.mediator:'')));
  for(const edge of (full.civic.partnerships||[]).slice(-12))
   place.append(detailValue('Samarbete med stad #'+(edge.from===city.id?edge.to:edge.from),
    edge.trades+' genomförda leveranser'));
 }
 const btn=document.createElement('button');btn.className='detail-button';btn.textContent='◎ CENTRERA STADEN';btn.onclick=()=>{target.x=city.x;target.y=city.y;target.zoom=7;cameraChanged()};place.append(btn);
}
function inspectAt(px,py){
 const original=unproject(px,py);
 // The physics world wraps at its edges, including when a toroidal panorama
 // is displayed in a wide viewport.
 const world={x:((original.x%W)+W)%W,y:((original.y%H)+H)%H};
 const maxDist=clamp(10/view.zoom,1.0,7);
 const visualSize=clamp(7+Math.pow(view.zoom,1.35)*1.5,8,72);
 const hitRadius=clamp(visualSize*.56+8,11,52);
 // Select the organism the user can actually SEE, in screen coordinates,
 // rather than the nearest hidden world coordinate. In close-up a creature
 // wins over the entire city's surrounding footprint.
 const organismHit=[...sampleMap.values()]
  .filter(a=>a.live&&a.alpha>.12)
  .map(a=>{const p=coord(a.x,a.y);
   return{a,dist:Math.hypot(p.x-px,p.y-py)};})
  .filter(h=>h.dist<hitRadius)
  .sort((a,b)=>a.dist-b.dist)[0];
 const inspectLife=()=>{
  if(!organismHit)return false;
  const individual=organismHit.a;
  selectedAgent=individual.data.id;
  followIndividual(selectedAgent,individual.x,individual.y);
  $('inspector').classList.remove('hidden');return true;
 };
 if(view.zoom>=3.3&&inspectLife())return;
 const sites=frame?.sites||[];
 const found=sites.map(c=>({city:c,dist:Math.hypot(c.x-world.x,c.y-world.y)}))
  .filter(c=>c.dist<maxDist).sort((a,b)=>a.dist-b.dist)[0];
 if(found){openCity(found.city);return}
 inspectLife();
}
function drawPhenotype(body,identity=1,maturity=1,speciesId=null,identityTraits={}){
 const cvs=document.createElement('canvas');cvs.className='dna';
 cvs.width=360;cvs.height=320;
 if(window.KosmosAnatomyV16&&body?.nodes?.length){
  window.KosmosAnatomyV16.portrait(cvs.getContext('2d'),
   {id:identity,speciesId:speciesId||body.speciesId||identity,
    ...identityTraits,nodes:body.nodes,segments:body.segments,limbs:body.appendages,
    color:body.color,maturity,locomotion:body.locomotion,
    trophic:body.trophic,morphology:{...(body.functions||{}),
    symmetry:body.symmetry}},360,320);
  return cvs;
 }
 if(window.KosmosArtV13&&body?.nodes?.length){
  window.KosmosArtV13.organism(cvs.getContext('2d'),
    {id:identity,nodes:body.nodes,segments:body.segments,color:body.color,
     maturity:1,heading:0,locomotion:body.locomotion||'walker',trophic:body.trophic},
    {x:170,y:89},140,0,false);
  return cvs;
 }
 const c=cvs.getContext('2d'),nodes=body?.nodes||[];if(!nodes.length)return cvs;
 const max=Math.max(1,...nodes.map(n=>Math.hypot(n.x||0,n.y||0)+(n.r||0))),f=66/max;
 c.translate(cvs.width/2,cvs.height/2);c.strokeStyle='#b9d1c1';c.lineCap='round';
 for(let i=1;i<nodes.length;i++){
  const n=nodes[i],parent=nodes[n.parent]||nodes[0];c.lineWidth=Math.max(1,(n.r||.1)*f);
  c.beginPath();c.moveTo(parent.x*f,parent.y*f);c.lineTo(n.x*f,n.y*f);c.stroke();
 }
 for(const n of nodes){c.fillStyle='hsl('+(n.hue||body.color||160)+',64%,69%)';
  c.beginPath();c.arc(n.x*f,n.y*f,Math.max(1,(n.r||.1)*f),0,Math.PI*2);c.fill()}
 return cvs;
}
function showOrganism(agent){
 if(!agent)return;
 const out=$('inspectorBody');out.replaceChildren();
 const tag=document.createElement('small');tag.textContent='INDIVID · GEN '+agent.gen;out.append(tag);
 const h=document.createElement('h2');h.textContent=
  (agent.agency?.name?agent.agency.name+' · ':'')+'Organism #'+agent.id;out.append(h);
 out.append(drawPhenotype(agent.body,agent.id,agent.maturity??1,agent.speciesId,
  {sex:agent.sex,lifeKind:agent.lifeKind,bodyPlan:agent.bodyPlan}));
 const em=agent.emergence||{};
 const morphologyName=window.KosmosAnatomyV16?.classify({
  id:agent.id,segments:agent.body?.segments,limbs:agent.body?.appendages,
  lifeKind:agent.lifeKind,bodyPlan:agent.bodyPlan,
  locomotion:agent.body?.locomotion,trophic:agent.body?.trophic,
  morphology:{...(agent.body?.functions||{}),symmetry:agent.body?.symmetry}
 })||'okänd';
 const labelMorph={biped:'Tvåbent, människolik kroppsform',
  hunter:'Fyrbent rovdjurslik kroppsform',
  herbivore:'Fyrbent växtätarlik kroppsform',
  bird:'Fågellik kroppsform',bat:'Fladdermuslik kroppsform',
  fish:'Fisklik kroppsform',cephalopod:'Bläckfisklik kroppsform',
  arthropod:'Leddjurslik kroppsform',armored:'Pansrad djurform',
  flora:'Växtlik kroppsform',lifeform:'Unik organism'}[morphologyName]||'Unik organism';
 const rows=[['Kroppsplan',labelMorph],
 ['Artlinje',agent.speciesLabel||('Art #'+agent.speciesId)],
 ...(agent.sex?[['Biologiskt kön',agent.sex==='female'?(agent.lifeKind==='human'?'Kvinna':'Hona'):(agent.lifeKind==='human'?'Man':'Hane')]]:[]),
 ['Tillväxt / mognad',Math.round((agent.maturity??1)*100)+' %'],
 ...(agent.litterSize>1?[['Födelsekull',agent.litterOrder+' av '+agent.litterSize+' syskon']]:[]),
 ['Livsstatus',agent.alive===false?'Avliden':'Levande'],
 ['Biologisk ålder',agent.life?.state?.age||0],
 ['Artens förväntade livslängd (individmodell)',agent.lifeSpan||'—'],
 ...(agent.alive===false?[['Dödssteg',agent.diedTick],['Dokumenterad dödsorsak',agent.deathCause||'—']]:[]),
 ['Biologisk art',em.speciesId||'—'],
 ['Underartsgren',em.lineage?.at(-1)?.path||'—'],['Släktlinje',agent.lineage],['Genetiska moduler',agent.genome?.development?.length||0],['Segment',agent.body?.segments],['Sensorer',agent.body?.eyes],['Rörelseorgan',agent.body?.appendages],['Aktuellt mål',em.cognition?.goal||'—'],['Personlig egenskap',agent.agency?.role??'—'],
 ['Arbetsroll',agent.agency?.profession||'—'],['Arbetsplats',agent.agency?.workplace||'—'],['Ekologisk roll',agent.body?.trophic||'—'],
 ['Rörelseform',agent.body?.locomotion||'—'],
 ['Energiindex',Number(agent.fitness||0).toFixed(3)]];
 for(const [k,v] of rows)out.append(detailValue(k,v));
 const genome=agent.genome||{},body=agent.body?.functions||{};
 const dnaTitle=document.createElement('h3');dnaTitle.textContent='DNA & UTVECKLINGSREGLER';
 out.append(dnaTitle);
 for(const [k,v] of [
  ['Utvecklingsgener',genome.development?.length||0],
  ['Uttryckta gener',agent.body?.expressedGenes||0],
  ['Kromosomregioner',new Set(genome.chromosomes||[]).size],
  ['Regulatoriska system',genome.regulators?.length||0],
  ['Ärftliga locus',genome.loci?.length||0],
  ['Mutationer',genome.mutations||0],
  ['Temperaturpreferens',(genome.temperatureOpt??.5).toFixed(2)],
  ['Fuktighetsoptimum',(genome.moistureOpt??.5).toFixed(2)]
 ])out.append(detailValue(k,v));
 const forces=document.createElement('h3');forces.textContent='FUNKTIONELL ANATOMI';
 out.append(forces);
 for(const [k,label] of [
  ['motor','Rörelse'],['sensing','Perception'],
  ['manipulation','Gripförmåga'],['armor','Försvar'],
  ['predation','Predation'],['photosynthesis','Fotosyntes'],
  ['forage','Födosök'],['aquatic','Vattenanpassning'],
  ['symbiosis','Symbios'],['cost','Energikostnad']])
   out.append(detailValue(label,Number(body[k]||0).toFixed(2)));
 if(genome.mutationHistory?.length){
  const history=document.createElement('h3');history.textContent='NEDÄRVDA MUTATIONER';
  out.append(history);
  for(const mutation of genome.mutationHistory.slice(-8))
   out.append(detailValue('Mutation',mutation));
 }
 const btn=document.createElement('button');btn.className='detail-button';
 btn.textContent=agent.alive===false?'✦ HISTORISKT LIV — KAN INTE FÖLJAS':
  followAgentId===agent.id?'◎ SLUTA FÖLJA':'◎ FÖLJ DENNA INDIVID';
 btn.disabled=agent.alive===false;
 btn.onclick=()=>agent.alive===false?null:
  followAgentId===agent.id?(stopFollowingIndividual(),announce('Individföljning avslutad')):
   followIndividual(agent.id,sampleMap.get(agent.id)?.x,sampleMap.get(agent.id)?.y);
 out.append(btn);
 const life=agent.life;
 if(life){
  const identity=document.createElement('div');identity.className='life-identity';
  const heading=document.createElement('h3');heading.textContent='UNIQUE LIFE · VERIFIED BIOGRAPHY';
  const overview=document.createElement('p');overview.textContent=
   'Född steg '+fmt(life.born)+' i samhälle #'+life.originClan+
   '. Nuvarande yrke: '+life.profession+
   '. '+(life.workplace?'Arbetsplats: bosättning #'+life.workplace+'. ':'')+
   (life.householdId?'Släkthushåll #'+life.householdId+'. ':'')+
   'Biografin bygger på registrerade simuleringshändelser.';
  const goal=document.createElement('p');goal.textContent=
   'Aktuellt mål: '+life.goal+'. Orsak: '+life.reason+'.';
  identity.append(heading,overview,goal);out.append(identity);
  const counters=document.createElement('div');counters.className='life-stats';
  for(const [label,value] of [
   ['GENOMFÖRDA BYGGPROJEKT',life.built],
   ['HANDELSLEVERANSER',life.traded],
   ['AVKOMMOR',life.family?.offspringCount],
   ['SOCIALA SAMARBETEN',life.collaborations],
   ['UPPFINNINGAR',life.inventions],
   ['FÖRFLYTTNINGAR',life.migrations]
  ]){
   const el=document.createElement('article');
   const small=document.createElement('small');small.textContent=label;
   const number=document.createElement('strong');number.textContent=fmt(value||0);
   el.append(small,number);counters.append(el);
  }
  out.append(counters);
  const profession=document.createElement('h3');profession.textContent='YRKESKARRIÄR & ERFARENHETER';
  out.append(profession);
  if(!life.career?.length)out.append(detailValue('Karriär','Ingen dokumenterad yrkeskarriär'));
  for(const job of (life.career||[]).slice(-9).reverse())
   out.append(detailValue('Steg '+job.start,job.profession+' · '+(job.cityId?'stad #'+job.cityId:'utan stadsanknytning')));
  for(const [task,count] of Object.entries(life.tasks||{}).sort((a,b)=>b[1]-a[1]).slice(0,7))
   out.append(detailValue('Arbetsmoment · '+task,fmt(count)+' dokumenterade beslut'));
  const kin=document.createElement('h3');kin.textContent='FAKTISKT SLÄKTSKAP';
  out.append(kin);
  const group=document.createElement('div');group.className='life-kin';
  const relatives=[...(life.family?.parents||[]).map(r=>({...r,relationship:'förälder'})),
   ...(life.family?.recentOffspring||[]).map(r=>({...r,relationship:'avkomma'}))];
  for(const relative of relatives.filter(x=>x.exists).slice(0,24)){
   const b=document.createElement('button');
   b.textContent=relative.relationship.toUpperCase()+' #'+relative.id+(relative.alive?'':' †');
   b.onclick=()=>send({type:'inspectOrganism',id:relative.id});
   group.append(b);
  }
  if(group.children.length)out.append(group);
  else out.append(detailValue('Släktskap','Inga kända relationer i historiken'));
  const contacts=document.createElement('h3');contacts.textContent='SOCIALA RELATIONER';
  out.append(contacts);
  for(const rel of (life.relationships||[]).filter(r=>r.exists).slice(-10)){
   const b=document.createElement('button');b.className='detail-button';
   b.textContent=rel.type+' · #'+rel.id+' · '+rel.count+' möten';
   b.onclick=()=>send({type:'inspectOrganism',id:rel.id});
   out.append(b);
  }
  const lifeTitle=document.createElement('h3');lifeTitle.textContent='SPÅRBAR LIVSTIDSLINJE';
  out.append(lifeTitle);
  for(const event of life.timeline||[]){
   const el=document.createElement('div');el.className='life-event';
   const timestamp=document.createElement('time');timestamp.textContent='STEG '+fmt(event.tick)+' · '+event.kind;
   const content=document.createElement('p');content.textContent=event.description;
   el.append(timestamp,content);out.append(el);
  }
 }
 const title=document.createElement('h3');title.textContent='INDIVIDUELL HISTORIA';out.append(title);
 for(const entry of (em.episodes||[]).slice(-8).reverse()){
  const p=document.createElement('p');p.textContent='T+'+entry.step+' · '+entry.kind;out.append(p);
 }
}
function renderSpecies(item){
 if(!item)return;
 const out=$('inspectorBody');out.replaceChildren();
 const tag=document.createElement('small');tag.textContent='BIOLOGISKT SLÄKTTRÄD';out.append(tag);
 const h=document.createElement('h2');h.textContent='Art #'+item.id;out.append(h);
 out.append(drawPhenotype(item.phenotype,item.founder||item.id));
 [['Individer',fmt(item.count)],['Grundare','#'+item.founder],['Ursprung',item.created],['Föräldraart',item.parent||'—'],['Antal genetiska moduler',item.genome?.development?.length||0],['Släkthistoria',(item.ancestry||[]).join(' → ')]].forEach(([k,v])=>out.append(detailValue(k,v)));
 for(const a of item.individuals||[]){
  const btn=document.createElement('button');btn.className='detail-button';btn.textContent='FÖLJ INDIVID #'+a.id;
  btn.onclick=()=>followIndividual(a.id,a.x,a.y);
  out.append(btn);
 }
 $('inspector').classList.remove('hidden');
}
function showTaxon(item){
 if(!item)return;
 const out=$('inspectorBody');out.replaceChildren();
 const tag=document.createElement('small');tag.textContent='FAKTISKT UPPKOMMEN UNDERARTSGREN';out.append(tag);
 const h=document.createElement('h2');h.textContent=item.path;out.append(h);
 [['Huvudart',item.speciesId],['Grundare','#'+item.founder],['Generation av förgrening',item.depth],
 ['Uppkomststeg',item.created],['Registrerade individer',item.members],
 ['Direkta undergrenar',item.children],['Representationskapacitet, nivå 1','50 000+'],
 ['Representationskapacitet, nivå 2','10 000+']].forEach(([k,v])=>out.append(detailValue(k,v)));
 const title=document.createElement('h3');title.textContent='VERKLIG GENEALOGI';out.append(title);
 for(const a of item.parents||[])out.append(detailValue(a.path,'Grundare #'+a.founder));
 for(const branch of item.childrenPreview||[]){
  const btn=document.createElement('button');btn.className='detail-button';
  btn.textContent='UNDERSÖK '+branch.path;
  btn.onclick=()=>send({type:'inspectTaxon',id:branch.id});out.append(btn);
 }
 $('inspector').classList.remove('hidden');
}
function updatePanel(){
 if(!frame)return;
 const m=frame.metrics||{},e=m.emergence||{};
 const trade=frame.v12||{},industry=frame.v15||{},mobility=frame.mobility||{},ecology=frame.metrics?.ecology||{},pairs=[['mPopulation',m.count],['mHumans',ecology.habitats?.human||0],['mBirths',m.demography?.births||0],['mDeaths',m.demography?.deaths||0],['mHouseholds',frame.households?.households||0],['mFunerals',m.demography?.funerals||0],['mExtinctions',m.demography?.extinctions||0],['mCultures',frame.culture?.groups||0],['mVehicles',mobility.fleet||0],['mSpecies',e.species],
 ['mSubspecies',e.taxonomy?.subspecies||0],['mCities',m.cities],['mBuildings',m.social?.constructed??m.buildings],['mShipments',(e.delivered||0)+(trade.completed||0)],
 ['eTransit',(e.inTransit||0)+(trade.activeTrades||0)],
 ['eDeliveries',(e.delivered||0)+(trade.completed||0)],
 ['eMaterials',(e.materialsMoved||0)+(trade.goodsMoved||0)],['eRoads',e.roads],
 ['eCompanies',industry.companies||0],['eForest',industry.harvested||0],
 ['eLumber',industry.lumberProduced||0],['eFabricated',industry.fabricated||0],['eEnergy',industry.energyProduced||0]];
 for(const [k,v] of pairs)$(k).textContent=fmt(v);
 $('tickLabel').textContent='STEG '+fmt(m.ticks);
 if(m.timeScale!==undefined){
  const achieved=Number.isFinite(m.achievedScale)?m.achievedScale:0;
  const cycles=Number.isFinite(m.actualCycleRate)?m.actualCycleRate:0;
  $('effectiveSpeed').textContent=paused?'PAUSAD':
   'SIMTID ×'+achieved.toLocaleString('sv-SE',{maximumFractionDigits:1})+
   ' · '+cycles.toLocaleString('sv-SE',{maximumFractionDigits:0})+' CYKLER/S';
  $('effectiveSpeed').title='Begärd acceleration: ×'+m.timeScale+
   '. Uppmätt verklig simtid ×'+achieved+' och '+cycles+
   ' faktiskt genomförda biologiska cykler per sekund. Processorn kan begränsa hastigheten.';
 }
 $('runState').textContent=paused?'PAUSAD':'SIMULERAR';
 const sites=(frame.sites||[]).slice().sort((a,b)=>(b.assetCount||0)-(a.assetCount||0));
 const featured=sites[0],out=$('featuredCity');out.replaceChildren();
 if(featured){
  const title=document.createElement('h3');title.textContent=featured.name;out.append(title);
  const p=document.createElement('p');p.textContent=featured.clanName+' · '+fmt(featured.registeredResidents||0)+' registrerade invånare · '+(featured.assetCount||featured.assets?.length||0)+' färdiga byggnader · '+(featured.works?.length||0)+' pågående projekt';out.append(p);
  const b=document.createElement('button');b.textContent='UTFORSKA STADEN ↗';b.onclick=()=>openCity(featured);out.append(b);
  $('areaTitle').textContent=featured.name+' · en civilisation växer';
  $('areaSubtitle').textContent=featured.clanName+' · '+(featured.assetCount||featured.assets?.length||0)+' byggnader · verkliga transportflöden';
 }else{out.textContent='Världen håller på att utveckla sina första samhällen.';}
 function feedTo(root,entries){
  const box=$(root);box.replaceChildren();
  for(const e of entries){
   const div=document.createElement('div');div.className='feed-entry';
   const small=document.createElement('time');small.textContent='T+'+fmt(e.step??e.tick);
   div.append(small,document.createTextNode(e.text||e.description||e.type||'Världshändelse'));
   box.append(div);
  }
  if(!entries.length)box.textContent='Inga händelser ännu.';
 }
 const ev=(frame.v11?.events||[]).slice().reverse().concat((m.demography?.recent||[]),(mobility.events||[]),(frame.culture?.events||[]),(frame.households?.recent||[]));
 feedTo('overviewEvents',ev.concat((frame.v12?.events||[]).slice().reverse()).sort((a,b)=>b.step-a.step).slice(0,5));
 feedTo('historyFeed',ev.concat(frame.v12?.events||[],frame.events||[]).sort((a,b)=>(b.step??b.tick)-(a.step??a.tick)).slice(0,90));
 const list=$('cityList');list.replaceChildren();
 for(const s of (activePane==='cities'?sites.slice(0,90):[])){
  const c=document.createElement('article');c.className='object-card';
  const tag=document.createElement('div');tag.className='kicker';tag.textContent=s.clanName+' / NIVÅ '+s.level;
  const h=document.createElement('h3');h.textContent=s.name;const p=document.createElement('p');
   const unique=new Set((s.assets||[]).map(a=>a.archetype).filter(Boolean)).size;
   p.textContent=(s.assetCount||s.assets?.length||0)+' byggnader · '+
    (s.works?.length||0)+' aktiva projekt'+
    (unique?' · '+unique+' synliga byggstilar':'')+
    (s.construction?.housingShortage?' · '+s.construction.housingShortage+' saknar bostadskapacitet':'');
  const b=document.createElement('button');b.textContent='UTFORSKA ↗';b.onclick=()=>openCity(s);c.append(tag,h,p,b);list.append(c);
 }
 const ecosystem=$('ecologyCensus');ecosystem.replaceChildren();
 const roles=[['producer','PRODUCENTER'],['grazer','BETARE'],
  ['predator','ROVDJUR'],['omnivore','ALLÄTARE'],['symbiont','SYMBIONTER']];
 for(const [key,label] of roles){
  const block=document.createElement('article');
  const h=document.createElement('span');h.textContent=label;
  const number=document.createElement('strong');number.textContent=fmt(ecology.census?.[key]||0);
  const note=document.createElement('small');note.textContent='Existerande organismidentiteter';
  block.append(h,number,note);ecosystem.append(block);
 }
 const interactions=$('ecologyInteractions');interactions.replaceChildren();
 for(const [name,value] of [
  ['Rovdjursinteraktioner',ecology.predation||0],
  ['Symbiotiska utbyten',ecology.symbiosis||0],
  ['Reproduktiva urvalsjämförelser',ecology.viabilitySelections||0]
 ]){
  const line=document.createElement('div');line.className='inspector-value';
  const label=document.createElement('span');label.textContent=name;
  const num=document.createElement('b');num.textContent=fmt(value);
  line.append(label,num);interactions.append(line);
 }
 const speciesBox=$('speciesList');speciesBox.replaceChildren();
 const taxons=frame.v11?.taxonomy?.recent||[];
 for(const tx of (activePane==='species'?taxons.slice().reverse():[])){
  const c=document.createElement('article');c.className='object-card';
  const tag=document.createElement('div');tag.className='kicker';tag.textContent='FAKTISK UNDERARTSGREN · DJUP '+tx.depth;
  const h=document.createElement('h3');h.textContent=tx.path;
  const p=document.createElement('p');p.textContent='Art #'+tx.species+' · '+tx.members+' registrerade individer';
  const b=document.createElement('button');b.textContent='FÖLJ SLÄKTTRÄD ↗';b.onclick=()=>send({type:'inspectTaxon',id:tx.id});
  c.append(tag,h,p,b);speciesBox.append(c);
 }
 for(const sp of (activePane==='species'?(frame.v11?.speciesPreview||[]).slice().reverse():[])){
  const c=document.createElement('article');c.className='object-card';
  const tag=document.createElement('div');tag.className='kicker';tag.textContent='BIOLOGISK SLÄKTLINJE';
  const h=document.createElement('h3');h.textContent='Art #'+sp.id;
  const portrait=document.createElement('canvas');portrait.className='species-art';
  portrait.width=92;portrait.height=92;
  if(window.KosmosArtV13&&sp.anatomy?.nodes?.length){
   window.KosmosArtV13.organism(portrait.getContext('2d'),sp.anatomy,
    {x:46,y:46},78,0,false);
  }
  const p=document.createElement('p');p.textContent=fmt(sp.count)+
    ' organismer · '+(sp.trophic||'okänd nisch')+' · '+(sp.locomotion||'okänd rörelse');
  const b=document.createElement('button');b.textContent='UNDERSÖK DNA ↗';b.onclick=()=>send({type:'inspectSpecies',id:sp.id});
  c.append(tag,h,p,b);speciesBox.append(c);
 }
 const households=$('householdList');households.replaceChildren();
 if(activePane==='lives'){
  for(const household of (frame.households?.preview||[]).slice().reverse()){
   const article=document.createElement('article');article.className='object-card';
   const label=document.createElement('div');label.className='kicker';
   label.textContent='VERKLIGT SLÄKTHUSHÅLL #'+household.id;
   const h=document.createElement('h3');
   h.textContent='Föräldrar '+household.parents.map(id=>'#'+id).join(' + ');
   const p=document.createElement('p');
   p.textContent=household.children+' avkommor · '+household.living+
    ' levande medlemmar · '+(household.buildingId?
     'bostad #'+household.buildingId:'ingen registrerad byggd bostad')+
    ' · omsorgshändelser '+household.careEvents;
   const button=document.createElement('button');button.textContent='UTFORSKA EN FÖRÄLDER ↗';
   button.onclick=()=>send({type:'inspectOrganism',id:household.parents[0]});
   article.append(label,h,p,button);households.append(article);
  }
  if(!households.children.length)
   households.textContent='När verkliga föräldrar får avkommor kan släkthushåll bildas. De kan få bostäder och fördela faktisk mat.';
 }
 const lives=$('lifeHighlights');lives.replaceChildren();
 if(activePane==='lives'){
  const history=frame.lifeHistory||[];
  if(!history.length)lives.textContent='När individer har grundat samhällen, byggt, handlat eller gjort upptäckter visas deras verifierade livshändelser här.';
  for(const item of history.slice(0,36)){
   const box=document.createElement('div');box.className='feed-entry';
   const time=document.createElement('time');time.textContent='STEG '+fmt(item.tick)+' · ORGANISM #'+item.actor;
   const content=document.createElement('p');content.textContent=item.description;
   const button=document.createElement('button');button.className='detail-button';
   button.textContent='UTFORSKA LIVET ↗';button.onclick=()=>send({type:'inspectOrganism',id:item.actor});
   box.append(time,content,button);lives.append(box);
  }
 }
 const civic=frame.civic||{};
 $('civicInstitutions').textContent=fmt(civic.totalInstitutions||0);
 $('civicWork').textContent=fmt(civic.institutionalActions||0);
 $('civicLinks').textContent=fmt(civic.partnerships||0);
 $('civicTrades').textContent=fmt(civic.completedTrades||0);
 $('civicCases').textContent=fmt(civic.reportedDisputes||0);
 $('civicResolutions').textContent=fmt(civic.resolvedDisputes||0);
 const civicList=$('civicList');civicList.replaceChildren();
 const partnerships=$('partnershipList');partnerships.replaceChildren();
 const caseList=$('civicCasesList');caseList.replaceChildren();
 const cultures=$('cultureList');cultures.replaceChildren();
 if(activePane==='civilizations'){
  for(const group of (frame.culture?.cultures||[]).slice().reverse()){
   const article=document.createElement('article');article.className='object-card';
   const label=document.createElement('div');label.className='kicker';
   label.textContent='FAKTISK KULTUR #'+group.id+' · '+group.category;
   const h=document.createElement('h3');h.textContent=group.name;
   const p=document.createElement('p');
   p.textContent='Grundare #'+group.founder+' · stad #'+group.cityId+
    ' · byggnad #'+group.siteId+' · '+(group.memberCount||0)+
    ' verkliga medlemmar · '+(group.knowledgeTransferred||0)+
    ' undervisningar · '+(group.memorials||0)+' minnesceremonier';
   const founder=document.createElement('button');
   founder.textContent='UNDERSÖK GRUNDAREN ↗';
   founder.onclick=()=>send({type:'inspectOrganism',id:group.founder});
   article.append(label,h,p,founder);cultures.append(article);
  }
  if(!cultures.children.length)
   cultures.textContent='Ännu inga grundade traditioner. Namngivna individer behöver mötas, undervisa och diskutera vid faktiskt byggda samlingsplatser.';
 }
 if(activePane==='civilizations'){
  const byCity=new Map((frame.sites||[]).map(s=>[s.id,s]));
  for(const org of (civic.institutions||[]).slice().reverse()){
   const place=byCity.get(org.cityId);
   const item=document.createElement('article');item.className='object-card';
   const kind=document.createElement('div');kind.className='kicker';
   kind.textContent='VERKLIG INSTITUTION #'+org.id;
   const title=document.createElement('h3');title.textContent=org.type;
   const description=document.createElement('p');description.textContent=
    (place?.name||'Stad #'+org.cityId)+' · '+org.members+' medlemmar · '+
    org.workCount+' utförda arbetsuppgifter · '+(org.facilities||1)+' byggnader';
   const select=document.createElement('button');select.textContent='UTFORSKA ↗';
   select.onclick=()=>place&&openCity(place);
   item.append(kind,title,description,select);civicList.append(item);
  }
  for(const record of (civic.recentCases||[]).slice().reverse()){
   const entry=document.createElement('div');entry.className='feed-entry';
   const label=document.createElement('time');label.textContent='ÄRENDE #'+record.id+
    ' · STEG '+fmt(record.opened)+' · '+record.status.toUpperCase();
   const desc=document.createElement('p');desc.textContent='Stad #'+record.cityId+
    ' · byggprojekt #'+record.projectId+' · '+record.reason+
    (record.mediator?' · medlare #'+record.mediator:' · väntar på medling');
   entry.append(label,desc);caseList.append(entry);
  }
  for(const link of (civic.links||[]).slice().reverse()){
   const a=byCity.get(link.from),b=byCity.get(link.to);
   const row=document.createElement('div');row.className='feed-entry';
   const title=document.createElement('time');title.textContent=
    'VERKLIGT SAMARBETE · STEG '+fmt(link.first)+'–'+fmt(link.last);
   const desc=document.createElement('p');desc.textContent=
    (a?.name||'Stad #'+link.from)+' ↔ '+(b?.name||'Stad #'+link.to)+
    ' · '+link.trades+' slutförda leveranser · '+Number(link.cargo).toFixed(1)+' fraktade enheter';
   row.append(title,desc);partnerships.append(row);
  }
 }
 const firms=$('companyBody');firms.replaceChildren();
 const industryEvents=$('industryFeed');industryEvents.replaceChildren();
 if(activePane==='economy'){
  const kinds={sawmill:'SÅGVERK',fabrication:'INDUSTRI',agriculture:'JORDBRUK',market:'HANDEL',retail:'LIVSMEDELSBUTIK','retail-center':'HANDELSCENTRUM'};
  const cityNames=new Map((frame.sites||[]).map(x=>[x.id,x.name]));
  for(const firm of (industry.companyOverview||[]).slice(-20).reverse()){
   const article=document.createElement('article');article.className='object-card';
   const label=document.createElement('div');label.className='kicker';
   label.textContent=(kinds[firm.kind]||firm.kind)+' · FÖRETAG #'+firm.id;
   const h=document.createElement('h3');
   h.textContent=cityNames.get(firm.cityId)||'Bosättning #'+firm.cityId;
   const info=document.createElement('p');
   info.textContent='Grundare '+(firm.founder?'#'+firm.founder:'kollektiv verksamhet')+
    ' · byggnad #'+firm.assetId+
    ' · bearbetat '+Number(firm.manufactured||0).toFixed(2)+
    ' · sålt '+Number(firm.sold||0).toFixed(2)+
    ' · verkligt matlager '+Number(firm.inventory?.food||0).toFixed(2)+
    ' · kreditbalans '+Number(firm.cash||0).toFixed(2);
   article.append(label,h,info);firms.append(article);
  }
  if(!(industry.companyOverview||[]).length)
   firms.textContent='Inga verkliga företag ännu. De kan grundas när relevanta arbetsplatser har byggts.';
  for(const event of (industry.events||[]).slice().reverse()){
   const box=document.createElement('div');box.className='feed-entry';
   const small=document.createElement('time');small.textContent='STEG '+fmt(event.step);
   const p=document.createElement('p');p.textContent=event.text;
   box.append(small,p);industryEvents.append(box);
  }
  if(!(industry.events||[]).length)
   industryEvents.textContent='Ännu ingen registrerad skogs- eller industriproduktion.';
 }
 const vehicleBox=$('vehicleBody');vehicleBox.replaceChildren();
 if(activePane==='economy'){
  const modeNames={bicycle:'CYKEL',cart:'VAGN',truck:'LASTBIL',train:'TÅG',
   boat:'BÅT',aircraft:'FLYGPLAN'};
  for(const item of (mobility.latest||[]).slice().reverse()){
   const article=document.createElement('article');article.className='object-card';
   const kind=document.createElement('div');kind.className='kicker';
   kind.textContent=(modeNames[item.mode]||item.mode?.toUpperCase()||'TRANSPORT')+
    ' · FARKOST #'+item.id;
   const h=document.createElement('h3');
   h.textContent='Konstruerad i stad #'+item.owner+' · byggare #'+item.builder;
   const p=document.createElement('p');
   p.textContent='Faktiskt material '+Number(item.expendedMaterial||0).toFixed(2)+
    ' · lastkapacitet '+Number(item.capacity||0).toFixed(1)+
    ' · leveranser '+fmt(item.deliveries||0)+' · '+
    (item.status==='carrying'?'AKTIV TRANSPORT':'STÅR STILL');
   article.append(kind,h,p);vehicleBox.append(article);
  }
  for(const line of (mobility.links||[]).slice(-12)){
   const box=document.createElement('article');box.className='object-card';
   const tag=document.createElement('div');tag.className='kicker';
   tag.textContent=line.type==='rail'?'BYGGD JÄRNVÄG':'BYGGD FLYGPLATS';
   const h=document.createElement('h3');
   h.textContent=line.type==='rail'?'Stad #'+line.from+' ↔ '+line.to:
    'Stad #'+line.from;
   const p=document.createElement('p');p.textContent=
    'Verkligt byggprojekt #'+line.id+' · '+line.workers.length+
    ' deltagande arbetare · material '+Number(line.spent||0).toFixed(1);
   box.append(tag,h,p);vehicleBox.append(box);
  }
  if(!vehicleBox.children.length)
   vehicleBox.textContent='Ännu inga konstruerade farkoster eller transportterminaler. Första fordonet kräver verklig infrastruktur och material.';
 }
 const eco=$('economyBody');eco.replaceChildren();
 const tradeData=activePane==='economy'?(frame.v12||{}):{};
 for(const o of (tradeData.carriers||[]).slice(-25).reverse()){
  const source=(frame.sites||[]).find(x=>x.id===o.from);
  const target=(frame.sites||[]).find(x=>x.id===o.to);
  const div=document.createElement('div');div.className='feed-entry';
  div.textContent='HANDEL · Individ #'+o.actor+' transporterar '+Number(o.amount).toFixed(2)+
   ' '+o.kind+' från '+(source?.name||'#'+o.from)+' till '+(target?.name||'#'+o.to)+
   (o.vehicleId?' med '+o.mode+' #'+o.vehicleId:' till fots');
  eco.append(div);
 }
 for(const o of (tradeData.transactions||[]).slice().reverse()){
  const src=(frame.sites||[]).find(x=>x.id===o.from),dest=(frame.sites||[]).find(x=>x.id===o.to);
  const div=document.createElement('div');div.className='feed-entry';
  div.textContent='GENOMFÖRD AFFÄR · '+Number(o.quantity||0).toFixed(1)+' '+o.kind+
   ' · '+(src?.name||'#'+o.from)+' → '+(dest?.name||'#'+o.to)+
   ' · bytesvärde '+Number(o.price||0).toFixed(2);eco.append(div);
 }
 for(const rule of (tradeData.rules||[]).slice(-10).reverse()){
  const city=(frame.sites||[]).find(x=>x.id===rule.city);
  const div=document.createElement('div');div.className='feed-entry';
  div.textContent='SAMHÄLLSREGEL · '+(city?.name||'#'+rule.city)+' · '+
   (rule.type==='municipal_reserve'?'Reservkrav: föda '+Number(rule.foodMinimum||0).toFixed(1)+
    ', material '+Number(rule.materialMinimum||0).toFixed(1):'Marknadsstadga med verklig leveransplikt');
  eco.append(div);
 }
 for(const s of (activePane==='economy'?(frame.v11?.carriers||[]).slice(-15):[])){
  const c=(frame.sites||[]).find(x=>x.id===s.destination);
  const div=document.createElement('div');div.className='feed-entry';
  div.textContent='BYGGFRAKT · Individ #'+s.actor+' transporterar '+
   Number(s.amount||0).toFixed(1)+' material till '+(c?.name||'#'+s.destination);eco.append(div);
 }
 if(!eco.children.length)eco.textContent='Ännu inga marknader eller transporter har bildats.';

}
function openPanel(p){
 activePane=p;
 document.querySelectorAll('.viewtab').forEach(t=>t.classList.toggle('active',t.dataset.panel===p));
 document.querySelectorAll('.pane').forEach(t=>t.classList.toggle('active',t.dataset.pane===p));
 $('intel').scrollIntoView({behavior:'smooth',block:'nearest'});
 if(frame)updatePanel();
}
function initWorker(supplied,restore){
 worker?.terminate();worker=new Worker('./life-worker-v9.js?rev=18-1-architecture-city-growth');
 seed=Number(supplied)>>>0||119073;sampleMap.clear();window.KosmosAnatomyV16?.clear();window.KosmosArtV13?.clear();window.KosmosPlanetV14?.clear();terrainLOD?.dispose();terrainLOD=null;frame=null;geography=null;terrainCanvas=null;centered=false;
 selectedCity=null;selectedAgent=null;followAgentId=0;cameraOverride=false;follow=true;paused=false;
 timeScale=Number(restore?.timeScale)||1;
 $('timeScaleSelect').value=String(timeScale);
 $('speedBtn').textContent=timeScale>=100000?'▶ ×1':'⚡ ×100000';
 $('turboMapBtn').classList.toggle('is-turbo',timeScale>=100000);
 $('effectiveSpeed').textContent='MÄTER HASTIGHET';
 $('seedInput').value=seed;$('seedLabel').textContent='FRÖ '+seed;
 $('inspector').classList.add('hidden');
 worker.onerror=e=>{announce('Kunde inte starta simulationsmotorn.');$('runState').textContent='MOTORFEL';};
 worker.onmessage=e=>{
  const msg=e.data||{};
  if(msg.type==='ready'){
   $('runState').textContent='SIMULERAR';
   const received=Number(msg.timeScale)||1;
   timeScale=received;
   $('timeScaleSelect').value=String(received);
   $('speedBtn').textContent=received>=100000?'▶ ×1':'⚡ ×100000';
   $('turboMapBtn').classList.toggle('is-turbo',received>=100000);
  }
  else if(msg.type==='world'){
   geography=msg;generateTerrain();if(frame&&!centered)centerOnLife();
  }
  else if(msg.type==='frame'){
   frame=msg;updateSpecimens(msg);
   if(followAgentId&&msg.focus?.id===followAgentId){
    target.x=msg.focus.x;target.y=msg.focus.y;
    clampCamera(target);
    const now=performance.now();
    if(now-lastCameraTransmission>520)cameraChanged(true);
   }
   if(!centered&&geography){centerOnLife();}
   // Re-center after real settlements emerge, not forever on a founder's
   // earlier resource field. User pans automatically disable follow mode.
   if(follow&&!cameraOverride&&(frame.sites||[]).length){
    const top=(frame.sites||[]).slice().sort((a,b)=>(b.assetCount||0)-(a.assetCount||0))[0];
    const dx=Math.abs(target.x-top.x),dy=Math.abs(target.y-top.y);
    if(dx>23||dy>18)centerOnLife();
   }
   if(follow&&!followAgentId&&(frame.sites||[]).length){
    const focus=(frame.sites||[]).slice().sort((a,b)=>(b.assets?.length||0)-(a.assets?.length||0))[0];
    target.x=focus.x;target.y=focus.y;clampCamera(target);
   }
   const t=performance.now();if(t-lastMetrics>2600){lastMetrics=t;updatePanel();}
  }
  else if(msg.type==='societyDetail'&&selectedCity&&msg.data?.id===selectedCity.id){
   renderCityDetails(selectedCity,msg.data);
  }
  else if(msg.type==='speciesDetail'){renderSpecies(msg.data);}
  else if(msg.type==='taxonDetail'){showTaxon(msg.data);}
  else if(msg.type==='organismDetail'){showOrganism(msg.agent);$('inspector').classList.remove('hidden');}
  else if(msg.type==='foundHuman'){
   if(!msg.id){announce('Inga levande människor finns just nu.');return;}
   selectedAgent=msg.id;selectedCity=null;
   followIndividual(msg.id,msg.x,msg.y);
   announce('Följer människa #'+msg.id+' · '+msg.count+' levande människor.');
  }
  else if(msg.type==='randomLife'){
   if(!msg.id){announce('Inga organismer finns ännu.');return;}
   selectedCity=null;selectedAgent=msg.id;
   followIndividual(msg.id,msg.x,msg.y);
   announce((msg.mode==='interesting'?'Ett dokumenterat ovanligt liv':'Ett uniformt slumpvalt liv')+
    ': organism #'+msg.id+' av '+fmt(msg.population)+'.');
  }
  else if(msg.type==='checkpoint'){
   try{
    const blob=new Blob([JSON.stringify(msg.data,pack)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
    a.download='KOSMOSSCAN-V15-'+seed+'.json';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);announce('Världen har exporterats.');
   }catch(error){announce('Kunde inte exportera värld: '+error.message)}
  }
  else if(msg.type==='timeScale'){
   timeScale=Number(msg.value)||1;
   $('timeScaleSelect').value=String(timeScale);
   $('speedBtn').textContent=timeScale>=1000?'▶ ×1':'⚡ ×1000';
 $('turboMapBtn').classList.toggle('is-turbo',timeScale>=100000);
   $('effectiveSpeed').textContent='MÄTER HASTIGHET';
  }
  else if(msg.type==='paused'){$('runState').textContent='PAUSAD';}
  else if(msg.type==='error'){$('runState').textContent='MOTORFEL';announce('Motorn rapporterade fel: '+msg.message);console.error(msg.message);}
 };
 send(restore?{type:'restore',data:restore}:{type:'start',seed});
}
canvas.addEventListener('wheel',e=>{e.preventDefault();const rect=canvas.getBoundingClientRect();zoomAt(e.deltaY<0?1.22:.82,e.clientX-rect.left,e.clientY-rect.top)},{passive:false});
// Pointer-based pinch zoom in both Safari and Chromium. Touch-action:none
// prevents the browser from scrolling the entire page while observing.
const pointers=new Map();let pinch=null;
canvas.addEventListener('pointerdown',e=>{
 const id=e.pointerId??'mouse',r=canvas.getBoundingClientRect();
 const p={x:e.clientX-r.left,y:e.clientY-r.top};
 pointers.set(id,p);canvas.setPointerCapture(e.pointerId);
 if(pointers.size>=2){
  const pair=[...pointers.values()];
  const cx=(pair[0].x+pair[1].x)*.5,cy=(pair[0].y+pair[1].y)*.5;
  pinch={distance:Math.max(1,Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y)),
   zoom:target.zoom,anchor:unproject(cx,cy)};
  dragging=false;moved=true;follow=false;cameraOverride=true;
  stopFollowingIndividual();
 }else{
  dragging=true;moved=false;down={x:e.clientX,y:e.clientY};dragStart={...target};
 }
});
canvas.addEventListener('pointermove',e=>{
 const id=e.pointerId??'mouse',r=canvas.getBoundingClientRect();
 if(pointers.has(id))pointers.set(id,{x:e.clientX-r.left,y:e.clientY-r.top});
 if(pinch&&pointers.size>=2){
  const pair=[...pointers.values()];
  const midX=(pair[0].x+pair[1].x)*.5,midY=(pair[0].y+pair[1].y)*.5;
  const length=Math.max(1,Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y));
  const z=clamp(pinch.zoom*length/pinch.distance,1,18);
  const aspect=size.w/size.h,vw=Math.min(W,H*aspect)/z;
  target.zoom=z;
  target.x=pinch.anchor.x+(size.w*.5-midX)/size.w*vw;
  target.y=pinch.anchor.y+(size.h*.5-midY)/size.h*(vw/aspect);
  cameraChanged();moved=true;return;
 }
 if(!dragging||!down)return;
 const deltaX=e.clientX-down.x,deltaY=e.clientY-down.y;
 if(Math.abs(deltaX)+Math.abs(deltaY)>6)moved=true;
 const v=viewRect();
 target.x=dragStart.x-deltaX/size.w*v.w;
 target.y=dragStart.y-deltaY/size.h*v.h;
 cameraOverride=true;follow=false;stopFollowingIndividual();clampCamera(target);
});
canvas.addEventListener('pointerup',e=>{
 pointers.delete(e.pointerId??'mouse');
 if(pinch){
  if(pointers.size<2){pinch=null;dragging=false;cameraChanged(true);}
  return;
 }
 if(!dragging)return;dragging=false;
 if(!moved){const rect=canvas.getBoundingClientRect();inspectAt(e.clientX-rect.left,e.clientY-rect.top);}
 else cameraChanged();
});
canvas.addEventListener('pointercancel',e=>{
 pointers.delete(e.pointerId??'mouse');pinch=null;dragging=false;
});
$('zoomIn').onclick=()=>zoomAt(1.35);$('zoomOut').onclick=()=>zoomAt(.74);
 function discoverLife(mode){send({type:'randomLife',mode});}
 $('findHumanBtn').onclick=()=>send({type:'findHuman'});
$('surpriseBtn').onclick=()=>discoverLife('random');
 $('notableBtn').onclick=()=>discoverLife('interesting');
 $('randomLifePanel').onclick=()=>discoverLife('random');
 $('interestingLifePanel').onclick=()=>discoverLife('interesting');
$('centerBtn').onclick=()=>{follow=false;cameraOverride=false;centerOnLife()};
$('followBtn').onclick=()=>{stopFollowingIndividual();follow=!follow;cameraOverride=!follow;announce(follow?'Följer största aktiva bosättningen. Använd FÖLJ MÄNNISKA för individföljning.':'Fri kamerastyrning aktiverad.');if(follow)centerOnLife()};
$('layersBtn').onclick=()=>$('layersPanel').classList.toggle('hidden');
for(const [id,k] of [['layerBuildings','buildings'],['layerRoads','roads'],['layerLife','life'],['layerTraffic','traffic'],['layerLabels','labels']]){
 $(id).onchange=e=>show[k]=e.target.checked;
}
document.querySelectorAll('.viewtab').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
$('closeInspector').onclick=()=>$('inspector').classList.add('hidden');
$('pauseBtn').onclick=()=>{paused=!paused;send({type:paused?'pause':'resume'});$('pauseBtn').textContent=paused?'▶ FORTSÄTT':'Ⅱ PAUSA'};
function chooseTimeScale(value){
 const valueNum=Number(value)||1;
 const options=[1,10,100,1000,5000,10000,100000];
 const next=options.includes(valueNum)?valueNum:1;
 timeScale=next;
 $('timeScaleSelect').value=String(next);
 $('speedBtn').textContent=next>=100000?'▶ ×1':'⚡ ×100000';
 $('turboMapBtn').classList.toggle('is-turbo',next>=100000);
 $('effectiveSpeed').textContent='MÄTER HASTIGHET';
 send({type:'setTimeScale',value:next});
 announce(next===1?'Normal tidshastighet.':
  'Målhastighet ×'+next+' aktiverad. Faktisk acceleration beror på hur snabbt motorn hinner utföra riktiga simulationsteg.');
}
$('timeScaleSelect').onchange=e=>chooseTimeScale(e.target.value);
$('speedBtn').onclick=()=>chooseTimeScale(timeScale>=100000?1:100000);
$('turboMapBtn').onclick=()=>$('speedBtn').onclick();
$('newBtn').onclick=()=>{initWorker($('seedInput').value||Math.floor(Math.random()*4294967295));announce('Ett nytt universum har startats.')};
$('saveBtn').onclick=()=>send({type:'checkpoint'});
$('loadBtn').onclick=()=>$('loadFile').click();
$('loadFile').onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{const data=JSON.parse(await file.text(),unpack);initWorker(data.seed||119073,data);announce('Tidigare universum laddas.')}
 catch(error){announce('Sparfilen gick inte att läsa: '+error.message)}
 e.target.value='';
};
resize();requestAnimationFrame(paint);initWorker(Number($('seedInput').value)); 
})();