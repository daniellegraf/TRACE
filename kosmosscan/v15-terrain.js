/* KOSMOSSCAN / TERRAIN LOD 15
 * The native simulation uses 180x112 habitat cells; its geometry is coarse.
 * This module adds deterministic, camera-dependent CARTOGRAPHIC texture.
 * Underlying water, biome and temperature stay authoritative and unmodified.
 * No generated tree/rock/wave is a simulated biological or economic agent.
 */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(n,m)=>(n%m+m)%m;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const PALETTE=[
 [24,57,85],  // sea: distinctly blue, never confused with forest
 [39,88,59],  // forest: deep green canopy
 [144,155,96],// meadow: readable warm sunlit grass
 [142,128,107]// highlands: slate/ochre
];
function mix3(a,b,t){return[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]}
function h2(ix,iy,seed,px=0,py=0){
 if(px)ix=mod(ix,px);if(py)iy=mod(iy,py);
 let h=Math.imul(ix|0,0x1f123bb5)^Math.imul(iy|0,0x5f356495)^(seed|0);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return((h^(h>>>16))>>>0)/4294967295;
}
function noise(x,y,seed,px=0,py=0){
 const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);
 return mix(mix(h2(ix,iy,seed,px,py),h2(ix+1,iy,seed,px,py),fx),
  mix(h2(ix,iy+1,seed,px,py),h2(ix+1,iy+1,seed,px,py),fx),fy);
}
function weights(world,x,y){
 const W=world.width,H=world.height;
 const bx=Math.floor(x-.5),by=Math.floor(y-.5);
 const fx=smooth(x-.5-bx),fy=smooth(y-.5-by);
 const ix0=mod(bx,W),ix1=mod(bx+1,W),iy0=mod(by,H),iy1=mod(by+1,H);
 const ids=[ix0+iy0*W,ix1+iy0*W,ix0+iy1*W,ix1+iy1*W];
 const coeff=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];
 const biome=[0,0,0,0];let wet=0,temp=0;
 for(let i=0;i<4;i++){
  const id=ids[i],w=coeff[i];
  biome[Math.min(3,world.terrain[id]|0)]+=w;
  wet+=clamp(world.water[id]??.5,0,1)*w;
  temp+=clamp(world.temperature[id]??.5,0,1)*w;
 }
 return{biome,wet,temp};
}
function sample(world,seed,wx,wy,lod=6){
 const W=world.width,H=world.height;
 const x=mod(wx,W),y=mod(wy,H);
 const f=weights(world,x,y),b=f.biome;
 const macro=noise(x*.5,y*.5,seed+7,W/2,H/2);
 const erosion=noise(x*2,y*2,seed+29,W*2,H*2);
 const grain=noise(x*8,y*8,seed+43,W*8,H*8);
 const high=noise(x*19,y*19,seed+51,W*19,H*19);
 // Recede and erode the existing shorelines WITHOUT changing water cells.
 // Soft classification is based exclusively on real near-neighbor sea cells.
 const coastField=b[0]+(macro-.5)*.11+(erosion-.5)*.07;
 // A steep coastline is easier to distinguish at x1. The underlying cells
 // remain authoritative; this changes *only* visual anti-aliasing.
 const sea=smooth((coastField-.46)/.09);
 const landWeight=Math.max(.001,b[1]+b[2]+b[3]);
 const forest=b[1]/landWeight,grass=b[2]/landWeight,stone=b[3]/landWeight;
 const land=mix3(mix3(PALETTE[2],PALETTE[1],forest/(forest+grass+.001)),
   PALETTE[3],stone);
 const tShift=(f.temp-.5)*12,humid=(f.wet-.5)*20;
 let light=(macro-.5)*18+(erosion-.5)*13+(grain-.5)*11+
  (lod>=20?(high-.5)*6:0);
 const ridge=Math.abs(erosion-.5)*2;
 light+=stone*(ridge*15-8)+Math.max(0,f.temp-.69)*7;
 // Lower sea-cell density near coasts = shallower water. Deep ocean must
 // actually look darker, not brighter than coastal shallows.
 const waterShallow=1-smooth((coastField-.52)/.36);
 const oceanColor=[19+waterShallow*27,52+waterShallow*51,81+waterShallow*53];
 const ripple=(noise(x*8,y*8,seed+93,W*8,H*8)-.5)*7;
 let c=mix3(land,oceanColor,sea);
 let r=c[0]+light+tShift*.35+humid*.20;
 let g=c[1]+light+humid*.42-tShift*.25;
 let bl=c[2]+light*.65-humid*.13-tShift*.20;
 if(sea>.1){
  r+=ripple*sea;g+=(ripple+2)*sea;bl+=(ripple+3)*sea;
  // Water's real shallow-water edge is visible without a glowing overlay.
  const shore=Math.max(0,1-Math.abs(coastField-.5)/.045);
  // Thin wet-sand / surf boundary, not a wide foggy halo.
  r+=shore*(7+11*(1-sea));g+=shore*(12+6*(1-sea));bl+=shore*9;
 }
 if(lod>=18&&sea<.52&&stone>.31){
  const fracture=noise(x*13,y*7,seed+79,W*13,H*7);
  const ledge=clamp((fracture-.43)*2.1,0,1)*stone*(1-sea);
  r+=ledge*23;g+=ledge*19;bl+=ledge*14;
 }
 if(lod>=18&&sea>.45){
  // Close-up water detail: current-driven ripple pattern, NOT moving craft.
  const warp=(erosion-.5)*2.5;
  const crest=Math.sin(x*11.7+y*5.6+warp);
  const foam=Math.pow(Math.max(0,crest-.78),2)*28*sea;
  r+=foam*.55;g+=foam*.82;bl+=foam;
 }
 if(lod>=18&&sea<.25&&grass>.30){
  // Real meadow habitat at high zoom gets distinct individual grass tufts.
  // They are procedural visual texture, not invented plants in agent state.
  const gx=x*4.5,gy=y*4.5,ix=Math.floor(gx),iy=Math.floor(gy);
  const stemX=ix+.20+h2(ix,iy,seed+341,W*4.5,H*4.5)*.6;
  const stemY=iy+.18+h2(ix,iy,seed+342,W*4.5,H*4.5)*.58;
  const dx=gx-stemX,dy=gy-stemY,grassCoverage=grass*(1-sea);
  if(Math.abs(dy)<.50&&Math.abs(dx)<.32){
   const blade1=Math.abs(dx+.35*dy)<.052&&dy<.20&&dy>-.46;
   const blade2=Math.abs(dx-.26*dy)<.050&&dy<.26&&dy>-.45;
   const stem=Math.abs(dx)<.049&&dy<.15&&dy>-.37;
   if(blade1||blade2||stem){
    const shade=(h2(ix,iy,seed+343,W*4.5,H*4.5)-.5)*12;
    r+=grassCoverage*(-12+shade);
    g+=grassCoverage*(13+shade);
    bl+=grassCoverage*(-7+shade*.4);
   }
  }
 }
 if(lod>=18&&sea<.25&&forest>.32){
  // Procedural canopy is an annotation of existing forest habitat.
  // Local seed and lattice are periodic: no visual seams on torus edges.
  const tx=x*2.5,ty=y*2.5,ix=Math.floor(tx),iy=Math.floor(ty);
  const cx=ix+.22+h2(ix,iy,seed+201,W*2.5,H*2.5)*.52;
  const cy=iy+.22+h2(ix,iy,seed+202,W*2.5,H*2.5)*.52;
  const dx=tx-cx,dy=ty-cy;
  const rr=.25+h2(ix,iy,seed+203,W*2.5,H*2.5)*.17;
  const length=Math.hypot(dx,dy*1.12);
  const evergreen=forest*(1-sea);
  if(length<rr){
   const rim=(1-length/rr);
   const variation=(h2(ix,iy,seed+204,W*2.5,H*2.5)-.5)*17;
   r+=evergreen*(-11+rim*3+variation-dy*12);
   g+=evergreen*(-10+rim*12+variation-dy*17);
   bl+=evergreen*(-12+rim*2+variation-dy*9);
  }else if(dx>.07&&dy>.08&&length<rr*1.35){
   r-=evergreen*6;g-=evergreen*7;bl-=evergreen*5;
  }
 }
 return[clamp(Math.round(r),0,255),clamp(Math.round(g),0,255),
  clamp(Math.round(bl),0,255),255];
}
function renderPixels(world,seed,startX,startY,widthPx,heightPx,pxPerWorld){
 // Compute expensive ecological interpolation/FBM only at subpixel-stable
 // terrain control points. Bilinear vector upsampling reconstructs each
 // full-resolution tile. At 48 px/world a 3 px sampling lattice still
 // resolves the shapes of individual forest crowns and meadow tuft clusters.
 // A deterministic micrograin pass then restores fine display texture.
 const stride=pxPerWorld<=6?4:pxPerWorld<=20?2:3;
 const gridW=Math.ceil(widthPx/stride)+1,gridH=Math.ceil(heightPx/stride)+1;
 const grid=new Uint8Array(gridW*gridH*3);
 for(let gy=0;gy<gridH;gy++){
  const wy=startY+gy*stride/pxPerWorld;
  for(let gx=0;gx<gridW;gx++){
   const wx=startX+gx*stride/pxPerWorld;
   const rgb=sample(world,seed,wx,wy,pxPerWorld);
   const p=(gx+gy*gridW)*3;
   grid[p]=rgb[0];grid[p+1]=rgb[1];grid[p+2]=rgb[2];
  }
 }
 const pixels=new Uint8ClampedArray(widthPx*heightPx*4);
 const xGrid=new Int16Array(widthPx),xMix=new Float32Array(widthPx);
 for(let x=0;x<widthPx;x++){
  const v=(x+.5)/stride;xGrid[x]=Math.floor(v);xMix[x]=v-xGrid[x];
 }
 for(let y=0;y<heightPx;y++){
  const gy=(y+.5)/stride,row=Math.floor(gy),fy=gy-row;
  const upper=row*gridW*3,lower=(row+1)*gridW*3;
  const raster=y*widthPx*4;
  for(let x=0;x<widthPx;x++){
   const xx=xGrid[x],fx=xMix[x],a=upper+xx*3,b=lower+xx*3;
   const p=raster+x*4;
   // Small enough not to make farmland, beaches or forests artificially noisy.
   let h=Math.imul(x+(startX*pxPerWorld|0),0x51e9b81d)^
    Math.imul(y+(startY*pxPerWorld|0),0x26c1ef17)^(seed|0);
   h=Math.imul(h^(h>>>16),0x7feb352d);
   const micro=((h>>>26)-32)*(pxPerWorld>=18?.085:.045);
   for(let z=0;z<3;z++){
    const top=grid[a+z]*(1-fx)+grid[a+3+z]*fx;
    const bottom=grid[b+z]*(1-fx)+grid[b+3+z]*fx;
    pixels[p+z]=top*(1-fy)+bottom*fy+micro;
   }
   pixels[p+3]=255;
  }
 }
 return pixels;
}
const TILE=8,MAX_TILE_CACHE=54;
function create(world,seed,notify=()=>{}){
 let worker=null,cache=new Map(),pending=new Set(),overview=null,dead=false;
 const worldData={width:world.width||180,height:world.height||112,
  terrain:world.terrain,water:world.water,temperature:world.temperature};
 let serial=0,workToken=++serial,fallbackActive=false;
 function toCanvas(width,height,pixels){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const cc=c.getContext('2d',{alpha:false});
  const image=cc.createImageData(width,height);
  image.data.set(pixels);cc.putImageData(image,0,0);
  return c;
 }
 function keepTile(key,width,height,pixels){
  if(dead)return;
  const canvas=toCanvas(width,height,pixels);
  cache.delete(key);cache.set(key,canvas);
  while(cache.size>MAX_TILE_CACHE){
   const first=cache.keys().next().value;cache.delete(first);
  }
  pending.delete(key);notify();
 }
 function fallbackJob(job){
  setTimeout(()=>{
   if(dead)return;
   try{
    const pixels=renderPixels(worldData,seed,job.tx*TILE,job.ty*TILE,
      TILE*job.lod,TILE*job.lod,job.lod);
    keepTile(job.key,TILE*job.lod,TILE*job.lod,pixels);
   }catch(error){pending.delete(job.key);console.error('Terrain LOD fallback:',error);}
  },0);
 }
 try{
  // A separate graphics worker is important: 400px biome tiles must not
  // block scrolling or the biological worker. Synthetic UI tests have no
  // ImageData global and safely use their pre-existing terrain path.
  if(typeof Worker==='function'&&typeof ImageData!=='undefined'){
   worker=new Worker('./v15-terrain-worker.js?rev=14-1-visual');
   worker.onerror=()=>{worker?.terminate();worker=null;pending.clear();};
   worker.onmessage=event=>{
    if(dead||event.data?.token!==workToken)return;
    const m=event.data;
    if(m.type==='tile')keepTile(m.key,m.width,m.height,m.pixels);
    else if(m.type==='overview'){
     overview=toCanvas(m.width,m.height,m.pixels);notify();
    }
   };
   worker.postMessage({type:'init',token:workToken,world:worldData,seed});
  }
 }catch(e){worker=null;}
 // Overview is intentionally asynchronous. The V14 geographic canvas is
 // shown until the new detail atlas becomes available.
 if(!worker&&typeof setTimeout==='function'){
  setTimeout(()=>{
   if(dead)return;
   const px=6,ww=worldData.width*px,hh=worldData.height*px;
   overview=toCanvas(ww,hh,renderPixels(worldData,seed,0,0,ww,hh,px));
   notify();
  },0);
 }
 function enqueue(job){
  if(dead||pending.has(job.key)||cache.has(job.key))return;
  pending.add(job.key);
  if(worker)worker.postMessage({...job,type:'tile',token:workToken});
  else fallbackJob(job);
 }
 function drawDetail(ctx,project,unproject,sw,sh,zoom){
  if(dead||zoom<5.4)return;
  const lod=zoom>=10?48:20;
  const a=unproject(0,0),b=unproject(sw,sh);
  const x0=Math.floor(a.x/TILE),x1=Math.floor(b.x/TILE);
  const y0=Math.floor(a.y/TILE),y1=Math.floor(b.y/TILE);
  const jobs=[],cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
   const key=lod+':'+tx+':'+ty;
   const top=project(tx*TILE,ty*TILE);
   const lower=project((tx+1)*TILE,(ty+1)*TILE);
   const width=lower.x-top.x,height=lower.y-top.y;
   if(width<0||height<0)continue;
   const image=cache.get(key);
   if(image){
    // Touch cache in LRU order, important when observing a moving creature.
    cache.delete(key);cache.set(key,image);
    ctx.drawImage(image,top.x,top.y,width+.08,height+.08);
   }else if(jobs.length<96){
    jobs.push({tx,ty,lod,key,distance:(cx-(tx+.5)*TILE)**2+
     (cy-(ty+.5)*TILE)**2});
   }
  }
  jobs.sort((x,y)=>x.distance-y.distance);
  // Only a bounded number of outstanding tiles; camera can move freely.
  const remaining=Math.max(0,13-pending.size);
  for(const job of jobs.slice(0,remaining))enqueue(job);
 }
 function dispose(){
  dead=true;worker?.terminate();worker=null;pending.clear();cache.clear();overview=null;
 }
 return{
  getOverview:()=>overview,drawDetail,dispose,
  stats:()=>({ready:cache.size,pending:pending.size,worker:!!worker,
   hasOverview:!!overview})
 };
}
root.KosmosTerrainV15={create,sample,renderPixels,TILE};
})(typeof self!=='undefined'?self:globalThis);
