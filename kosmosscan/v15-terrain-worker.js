/* KOSMOSSCAN visual-only terrain worker. The artificial life engine never
 * imports this worker; no visual random source can mutate simulation RNG.
 */
'use strict';
importScripts('./v15-terrain.js?rev=14-1-visual');
let world=null,seed=1,token=0;
onmessage=e=>{
 const m=e.data||{};
 if(m.type==='init'){
  token=m.token;world=m.world;seed=m.seed|0;
  try{
   const ppw=6,width=world.width*ppw,height=world.height*ppw;
   const pixels=KosmosTerrainV15.renderPixels(world,seed,0,0,width,height,ppw);
   postMessage({type:'overview',token,width,height,pixels},[pixels.buffer]);
  }catch(error){postMessage({type:'error',token,message:String(error)});}
 }else if(m.type==='tile'&&world&&m.token===token){
  const px=m.lod*KosmosTerrainV15.TILE;
  try{
   const pixels=KosmosTerrainV15.renderPixels(world,seed,
    m.tx*KosmosTerrainV15.TILE,m.ty*KosmosTerrainV15.TILE,px,px,m.lod);
   postMessage({type:'tile',token,key:m.key,width:px,height:px,pixels},
    [pixels.buffer]);
  }catch(error){postMessage({type:'error',token,key:m.key,message:String(error)});}
 }
};
