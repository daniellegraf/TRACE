/* KOSMOSSCAN V16 — habitat-locked, purposeful navigation.
 * A cell with terrain=0 is sea, all other cells are land.
 * Only swimmers/boats enter water. Birds and aircraft fly above it.
 * A terrestrial trip must have an actual traversable route; no teleportation.
 * Human paths prefer roads that were physically built in the simulation.
 */
(function(root){
'use strict';
function create(options){
 const W=options.W||180,H=options.H||112,terrain=options.terrain;
 const food=options.nutrition||new Float32Array(W*H);
 const cities=options.cities||[],getRoads=options.roads||(()=>[]);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const cell=(x,y)=>Math.floor(y)*W+Math.floor(x);
 const inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
 let roadMask=null,roadSignature='',routeSearches=0,blockedCrossings=0;
 function habitat(a){
  const k=a?.lifeKind;
  if(a?.ecoHabitat==='water')return 'fish';
  if(a?.ecoHabitat==='air')return 'bird';
  if(a?.ecoHabitat==='rooted')return 'plant';
  if(a?.ecoHabitat==='land')return 'animal';
  if(k==='human'||k==='cow'||k==='fish'||k==='bird'||k==='plant')return k;
  if(a?.locomotion==='swimmer')return 'fish';
  if(a?.locomotion==='glider')return 'bird';
  if(a?.locomotion==='sessile')return 'plant';
  return 'animal';
 }
 function travelMode(a){
  const vehicle=a?.navTravelMode;
  return vehicle==='boat'?'boat':vehicle==='aircraft'?'air':
   vehicle==='train'||vehicle==='truck'||vehicle==='cart'||vehicle==='bicycle'?'road':
   habitat(a)==='fish'?'water':habitat(a)==='bird'?'air':'land';
 }
 function pass(x,y,mode){
  if(!inside(x,y))return false;
  const sea=terrain[cell(x,y)]===0;
  if(mode==='air')return true;
  if(mode==='water'||mode==='boat')return sea;
  return !sea;
 }
 function nearest(x,y,mode){
  x=clamp(Math.floor(x),0,W-1);y=clamp(Math.floor(y),0,H-1);
  if(pass(x,y,mode))return{x:x+.5,y:y+.5};
  for(let r=1;r<Math.max(W,H);r++){
   let best=null,score=Infinity;
   for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
    const nx=x+dx,ny=y+dy;if(!pass(nx,ny,mode))continue;
    const s=dx*dx+dy*dy;
    if(s<score){score=s;best={x:nx+.5,y:ny+.5};}
   }
   if(best)return best;
  }
  return null;
 }
 function landRoads(){
  const roads=getRoads()||[];
  const signature=roads.length+':'+(roads[roads.length-1]?.id||0)+':'+
   cities.reduce((n,c)=>n+(c.localRoads?.length||0),0);
  if(roadMask&&signature===roadSignature)return roadMask;
  roadSignature=signature;roadMask=new Uint8Array(W*H);
  function paintLine(x1,y1,x2,y2){
   const parts=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)*3));
   for(let i=0;i<=parts;i++){
    const t=i/parts,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;
    if(pass(x,y,'land'))roadMask[cell(x,y)]=1;
   }
  }
  for(const road of roads){
   const line=road.polyline||[[road.x1,road.y1],[road.x2,road.y2]];
   for(let i=1;i<line.length;i++)paintLine(line[i-1][0],line[i-1][1],line[i][0],line[i][1]);
  }
  for(const city of cities)for(const r of city.localRoads||[])
   paintLine(r.x1,r.y1,r.x2,r.y2);
  return roadMask;
 }
 function route(from,to,mode='land',preferRoads=false){
  if(!from||!to||!Number.isFinite(from.x)||!Number.isFinite(to.x))return null;
  let sx=Math.floor(from.x),sy=Math.floor(from.y),gx=Math.floor(to.x),gy=Math.floor(to.y);
  if(!pass(sx,sy,mode)||!pass(gx,gy,mode))return null;
  if(mode==='air')return [[from.x,from.y],[to.x,to.y]];
  // A direct route that stays entirely within one traversable biome needs
  // no expensive graph search. Use A* for real road choices and obstacles.
  const realRoadNetwork=preferRoads&&(
   (getRoads()||[]).length||cities.some(c=>(c.localRoads||[]).length));
  if(!realRoadNetwork){
   const distance=Math.hypot(to.x-from.x,to.y-from.y);
   const count=Math.max(1,Math.ceil(distance*5));
   let clear=true;
   for(let j=0;j<=count;j++){
    const t=j/count;
    if(!pass(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,mode)){
     clear=false;break;
    }
   }
   if(clear)return[[from.x,from.y],[to.x,to.y]];
  }
  const start=cell(sx,sy),goal=cell(gx,gy);
  if(start===goal)return [[from.x,from.y],[to.x,to.y]];
  const roads=preferRoads?landRoads():null;
  const cost=new Float64Array(W*H);cost.fill(Infinity);
  const parent=new Int32Array(W*H);parent.fill(-1);
  const closed=new Uint8Array(W*H),heap=[];
  let serial=0;
  function push(index,priority){
   const entry={index,priority,serial:serial++};let k=heap.length;heap.push(entry);
   while(k){const p=(k-1)>>1;if(heap[p].priority<=priority)break;heap[k]=heap[p];k=p;}
   heap[k]=entry;
  }
  function pop(){
   const first=heap[0],last=heap.pop();if(!heap.length)return first;
   let k=0;
   while(true){
    let c=k*2+1;if(c>=heap.length)break;
    if(c+1<heap.length&&heap[c+1].priority<heap[c].priority)c++;
    if(last.priority<=heap[c].priority)break;
    heap[k]=heap[c];k=c;
   }
   heap[k]=last;return first;
  }
  cost[start]=0;push(start,0);routeSearches++;
  const dirs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
  let count=0;
  while(heap.length&&count<W*H){
   const node=pop(),i=node.index;if(closed[i])continue;
   closed[i]=1;count++;
   if(i===goal)break;
   const x=i%W,y=(i/W)|0;
   for(const [dx,dy] of dirs){
    const nx=x+dx,ny=y+dy;
    if(!pass(nx,ny,mode))continue;
    // Do not slip diagonally across a narrow sea/land corner.
    if(dx&&dy&&(!pass(x+dx,y,mode)||!pass(x,y+dy,mode)))continue;
    const j=cell(nx,ny);if(closed[j])continue;
    const roadCost=roads&&roads[j]?0.48:1;
    const slope=mode==='land'&&terrain[j]===3?1.50:1;
    const value=cost[i]+Math.hypot(dx,dy)*roadCost*slope;
    if(value>=cost[j])continue;
    cost[j]=value;parent[j]=i;
    const heuristic=Math.hypot(gx-nx,gy-ny)*(roads?0.48:1);
    push(j,value+heuristic);
   }
  }
  if(!closed[goal])return null;
  const reverse=[];let p=goal;
  for(let i=0;i<W*H&&p!==start;i++){reverse.push(p);p=parent[p];if(p<0)return null;}
  reverse.push(start);reverse.reverse();
  const result=[[from.x,from.y]];
  // Every cell is a waypoint to avoid crossing water when smoothing corners.
  for(let i=1;i<reverse.length-1;i++){
   const j=reverse[i];result.push([j%W+.5,((j/W)|0)+.5]);
  }
  result.push([to.x,to.y]);
  return result;
 }
 function relocate(a,preferred){
  const mode=habitat(a)==='fish'?'water':habitat(a)==='bird'?'air':'land';
  const found=nearest(preferred?.x??a.x,preferred?.y??a.y,mode);
  if(found){a.x=found.x;a.y=found.y;}
  return !!found;
 }
 function intended(a,w,neighbor){
  const kind=habitat(a),time=w.step||0;
  if(a.navTarget)return{x:a.navTarget.x,y:a.navTarget.y,reason:'delivery'};
  const home={x:a.homeX??a.x,y:a.homeY??a.y};
  if(kind==='plant')return{x:a.x,y:a.y,reason:'rooted'};
  const clan=w.clans?.[a.clan];
  if(kind==='human'&&clan?.cities?.length){
   const city=clan.cities.map(id=>w.cities[id-1]).filter(Boolean)
    .sort((a,b)=>Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y))[0];
   if(city){
    const buildings=(city.assets||[]).filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.y));
    const shift=Math.floor((time+a.id*97)/160)%4;
    const targets=buildings.filter(s=>shift===0?['dwelling','midrise','highrise'].includes(s.kind):
     shift===1?['farm','factory','workshop','power'].includes(s.kind):
     shift===2?['shop','mall','exchange'].includes(s.kind):
     ['transport','academy','commons','council','clinic'].includes(s.kind));
    const destination=targets[(a.id*37)%Math.max(1,targets.length)]||buildings[(a.id*13+shift*7)%Math.max(1,buildings.length)];
    // Architectural plots use coordinates local to the settlement. The map
    // renderer multiplies them by this very scale; navigation must do so too.
    const radius=Math.min(13,2.4+Math.sqrt(city.assets?.length||1)*.39);
    const spread=2+((a.id*17)%7)*.34,theta=a.id*2.399963;
    const offset=destination?.34+(a.id%9)*.082:0;
    const x=destination?city.x+destination.x*radius+Math.cos(theta)*offset:city.x+Math.cos(theta)*spread;
    const y=destination?city.y+destination.y*radius+Math.sin(theta)*offset:city.y+Math.sin(theta)*spread;
    const viable=pass(x,y,'land')?{x,y}:nearest(x,y,'land');
    return{...(viable||{x:city.x,y:city.y}),reason:shift===0?'home':shift===1?'work':shift===2?'shopping':'community'};
   }
  }
  if(kind==='human'&&clan){
   const anchor=nearest(clan.x,clan.y,'land');
   if(anchor&&Math.hypot(a.x-anchor.x,a.y-anchor.y)<26&&time%180>125){
    const angle=a.id*2.399963,reach=2.2+(a.id%9)*.58;
    const x=anchor.x+Math.cos(angle)*reach,y=anchor.y+Math.sin(angle)*reach;
    const point=pass(x,y,'land')?{x,y}:nearest(x,y,'land');
    if(point)return{...point,reason:'community'};
   }
  }
  if(a.cognition?.target&&kind!=='cow'&&kind!=='plant'){
   const point=a.cognition.target;
   const mode=kind==='fish'?'water':kind==='bird'?'air':'land';
   if(pass(point.x,point.y,mode))return{x:point.x,y:point.y,reason:a.cognition.goal||'explore'};
  }
  if(kind==='bird'&&time%140>98)return{...home,reason:'nest'};
  if(kind==='cow'&&Math.hypot(a.x-home.x,a.y-home.y)>13)return{...home,reason:'pasture'};
  if(kind==='animal'&&neighbor&&a.trophic==='predator'&&neighbor.alive!==false&&
     habitat(neighbor)!=='plant'&&Math.hypot(a.x-neighbor.x,a.y-neighbor.y)<8)
   return{x:neighbor.x,y:neighbor.y,reason:'hunt'};
  const mode=kind==='fish'?'water':kind==='bird'?'air':'land';
  const radius=kind==='cow'?7:kind==='human'?7:kind==='bird'?12:6;
  let best={x:a.x,y:a.y,reason:'feeding',score:-Infinity};
  for(let dy=-radius;dy<=radius;dy+=2)for(let dx=-radius;dx<=radius;dx+=2){
   const x=clamp(Math.floor(a.x+dx),0,W-1),y=clamp(Math.floor(a.y+dy),0,H-1);
   if(!pass(x,y,mode))continue;
   const j=cell(x,y),range=Math.hypot(x-home.x,y-home.y);
   const environment=terrain[j];
   let score=food[j]*2.2-Math.hypot(dx,dy)*.044-Math.max(0,range-(kind==='cow'?10:22))*.24;
   if(kind==='cow')score+=(environment===1?.7:environment===2?-.1:-.7);
   if(kind==='fish')score+=.1;
   if(kind==='bird')score+=.15;
   if(score>best.score){best={x:x+.5,y:y+.5,reason:kind==='cow'?'grazing':'feeding'};best.score=score;}
  }
  return best;
 }
 function move(a,w,baseSpeed,neighbor){
  const kind=habitat(a),mode=travelMode(a);
  if(!pass(a.x,a.y,mode==='boat'?'air':mode)){
   // Historical saves and new births are repaired once, never allowed to
   // continue walking or swimming through the wrong biome.
   relocate(a);
  }
  if(kind==='plant'&&!a.navTravelMode){a.activity='photosynthesis';return 0;}
  let target=intended(a,w,neighbor),path=null,key=null;
  if(a.navRoute?.length>1){
   const routeKey=(a.tradeJobId||a.deliveryId||a.id)+':'+a.navTravelMode;
   if(a.navRouteKey!==routeKey){a.navRouteKey=routeKey;a.navIndex=1;}
   path=a.navRoute;target={x:path[path.length-1][0],y:path[path.length-1][1],reason:a.navTravelMode};
  }else{
   a.navRouteKey=null;
   const dx=Math.abs(target.x-a.x),dy=Math.abs(target.y-a.y);
   const goalKey=Math.floor(target.x)+':'+Math.floor(target.y)+':'+mode;
   if(!a.navPath||a.navGoalKey!==goalKey||a.navIndex>=a.navPath.length){
    a.navPath=null;a.navIndex=1;a.navGoalKey=goalKey;
    if(dx+dy>2.8){
     const searchMode=mode==='road'?'land':mode==='boat'?'water':mode;
     a.navPath=route({x:a.x,y:a.y},target,searchMode,kind==='human'&&searchMode==='land');
    }else if(pass(target.x,target.y,mode==='road'?'land':mode))
     a.navPath=[[a.x,a.y],[target.x,target.y]];
   }
   path=a.navPath;
  }
  if(!path?.length){if(a.cognition&&target.reason===a.cognition.goal)a.cognition.target=null;
   a.activity='blocked: '+(target.reason||'destination');return 0;}
  a.activity=target.reason||'travel';
  let remaining=clamp(baseSpeed,0,mode==='air'?4:mode==='boat'?3.5:3);
  const beforeX=a.x,beforeY=a.y;
  let i=clamp(a.navIndex||1,1,path.length-1);
  for(let iterations=0;iterations<20&&remaining>.0001&&i<path.length;iterations++){
   const [tx,ty]=path[i],dist=Math.hypot(tx-a.x,ty-a.y);
   if(dist<.09){i++;continue;}
   const step=Math.min(remaining,dist,.70);
   const nx=a.x+(tx-a.x)/dist*step,ny=a.y+(ty-a.y)/dist*step;
   let travel=mode==='road'?'land':mode;
   if(mode==='boat'){
    const hereSea=pass(a.x,a.y,'water'),nextSea=pass(tx,ty,'water');
    if(hereSea===nextSea)travel=hereSea?'water':'land';
    else if(dist<=1.55)travel='coast'; // One adjacent shore cell to board/disembark.
    else{blockedCrossings++;a.navPath=null;a.navGoalKey=null;break;}
    a.activity=travel==='land'?'walking to harbor':
     travel==='water'?'sailing':'boarding or disembarking';
   }
   const allowed=travel==='coast'?
    inside(nx,ny)&&(pass(nx,ny,'land')||pass(nx,ny,'water')):
    pass(nx,ny,travel);
   if(!allowed){
    blockedCrossings++;a.navPath=null;a.navGoalKey=null;break;
   }
   a.angle=Math.atan2(ty-a.y,tx-a.x);
   a.x=nx;a.y=ny;remaining-=step;
   if(step>=dist-.001)i++;
  }
  a.navIndex=i;
  if(i>=path.length){a.navPath=null;a.navGoalKey=null;a.navIndex=1;}
  return Math.hypot(a.x-beforeX,a.y-beforeY);
 }
 function diagnostics(){return{routes:routeSearches,blockedCrossings};}
 return{habitat,pass,route,nearest,relocate,move,diagnostics};
}
root.V16Movement={create};
})(typeof self!=='undefined'?self:globalThis);
