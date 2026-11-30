#!/usr/bin/env node
'use strict';
/* Regression: a single actual world surface on portrait/landscape;
   no repeating the same continents three times on iPhone.
   Test: node kosmosscan/tests/v15-camera.cjs
*/
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const script=fs.readFileSync(path.resolve(__dirname,'../v12-world.js'),'utf8');
const cameraCode=script.slice(script.indexOf('function viewRect(){'),
 script.indexOf('function cameraChanged('));
const terrainCode=script.slice(script.indexOf('function drawTerrain(){'),
 script.indexOf('function inScreen('));
assert(cameraCode.startsWith('function viewRect(){'));
assert(terrainCode.startsWith('function drawTerrain(){'));
const tests=[
 {label:'iPhone narrow portrait',w:390,h:700},
 {label:'iPhone rotated landscape',w:700,h:390},
 {label:'desktop ultra-wide',w:1920,h:700},
 {label:'desktop portrait',w:880,h:1280},
 {label:'tablet square',w:900,h:900}
];
for(const test of tests){
 const size={w:test.w,h:test.h},view={x:90,y:56,zoom:1};
 const {viewRect,coord,unproject,clampCamera}=new Function(
  'size','view','W','H','clamp',
  cameraCode+'return {viewRect,coord,unproject,clampCamera};'
 )(size,view,180,112,(n,a,b)=>Math.max(a,Math.min(b,n)));
 clampCamera(view);
 const viewport=viewRect(),tl=coord(0,0),br=coord(180,112);
 assert(Math.abs(viewport.w/viewport.h-test.w/test.h)<1e-10,
   test.label+': physical aspect ratio unchanged');
 assert(tl.x<=0.0001&&tl.y<=0.0001&&
   br.x>=size.w-.0001&&br.y>=size.h-.0001,
   test.label+': actual world must fill canvas with no empty bands');
 assert(Math.abs((br.x-tl.x)/(br.y-tl.y)-180/112)<1e-10,
   test.label+': same-scale rendering, no stretched geography');
 let calls=[],ctx={
  fillRect(...p){calls.push({type:'fill',p})},
  drawImage(...p){calls.push({type:'image',p})}
 };
 // Inject exactly one fallback terrain atlas in the same camera context.
 new Function('ctx','size','coord','W','H','terrainLOD','terrainCanvas',terrainCode+
   'return drawTerrain;')(ctx,size,coord,180,112,null,{} )();
 const images=calls.filter(x=>x.type==='image');
 assert.equal(images.length,1,test.label+': never duplicate terrain tiles');
 assert(Math.abs(images[0].p[1]-tl.x)<.001&&
  Math.abs(images[0].p[2]-tl.y)<.001,
  test.label+': terrain atlas positioned consistently with roads/cities');
 for(const zoom of [1.01,2.1,6,14.9,18]){
  view.zoom=zoom;
  view.x=500;view.y=-500;
  clampCamera(view);
  const a=coord(0,0),b=coord(180,112);
  assert(a.x<=.001&&a.y<=.001&&
   b.x>=size.w-.001&&b.y>=size.h-.001,
   test.label+' x'+zoom+': panning never reveals empty outside');
  const point=unproject(size.w*.32,size.h*.67),back=coord(point.x,point.y);
  assert(Math.abs(back.x-size.w*.32)<.001&&
   Math.abs(back.y-size.h*.67)<.001,
   test.label+': canvas picking matches visible organisms');
 }
}
assert(!script.includes('minTile=view.zoom')&&
 !script.includes('for(let tx=minX;tx<maxX;tx++)for(let ty=minY;ty<maxY;ty++)'),
 'No repeated city or terrain loops remain in world renderer');
console.log(JSON.stringify({result:'PASS',viewports:tests.map(t=>t.label),
 singleTerrainTile:true,allZoomsCoverScreen:true,
 worldAspectPreserved:true,pickingAligned:true,noDuplicateCities:true},null,2));
