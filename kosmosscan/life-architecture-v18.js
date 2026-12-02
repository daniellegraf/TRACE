/* KOSMOSSCAN V18 — BUILDING TYPOLOGY LIBRARY
 * Variants are attached only to real projects and persistent completed assets.
 * This module does not fabricate construction, citizens, labor or resource stock.
 */
(function(root){
'use strict';
const RAW={"dwelling":[["Timrad stuga","gable",0.84,0.85],["Stenhus","gable",0.93,1],["Radhus","terrace",1.24,1.1],["Innergårdshus","courtyard",1.35,1.06],["Långhus","gable",1.53,0.76],["Pålhus","stilt",0.92,1.18],["Trädgårdsvilla","hip",1.14,1.13],["Terrasshus","terrace",1.3,1.27],["Kupolbostad","dome",1.14,1.02],["Småhus med veranda","gable",1.2,0.88]],"midrise":[["Tegelhyreshus","gable",1.1,1.13],["Kvartersbostäder","courtyard",1.42,1.07],["Lamellhus","flat",1.6,0.91],["Terrasslägenheter","terrace",1.28,1.1],["Bostadsblock","flat",1.38,1.25],["Flerfamiljshus med takträdgård","green",1.37,1.14]],"highrise":[["Bostadstorn","flat",0.9,1.32],["Trappat höghus","terrace",1.15,1.1],["Tvillingtorn","twin",1.35,1.22],["Grönt höghus","green",1.14,1.21],["Smalt stadstorn","flat",0.72,1.51],["Blandstadstorn","courtyard",1.24,1.18]],"shop":[["Kvartersbutik","gable",0.94,0.97],["Matmarknad","canopy",1.47,0.9],["Livsmedelshall","arcade",1.6,1.1],["Gatubutik","flat",1.17,1.14],["Saluhall","courtyard",1.44,0.95]],"mall":[["Handelsgalleria","arcade",1.52,1.12],["Glashall","glass",1.65,1.02],["Köpcentrum med innergård","courtyard",1.7,0.96],["Terrasserat handelscentrum","terrace",1.5,1.13]],"farm":[["Åkerfält","field",1.05,0.8],["Fruktodling","field",1.25,0.78],["Växthus","glass",1.14,1.2],["Terrassodling","terrace",1.2,0.9],["Gemensamt odlingskvarter","field",1.4,0.75],["Bevattnad odling","field",1.2,0.9]],"commons":[["Parkträdgård","field",1.1,0.78],["Allmänning","field",1.35,0.67],["Botanisk odling","glass",1.2,0.99],["Lund","field",1.17,0.81]],"workshop":[["Sågverk","sawtooth",1.27,0.99],["Träverkstad","gable",1.12,1.01],["Snickerihall","flat",1.41,0.84],["Virkelager och såghall","sawtooth",1.5,0.95],["Hantverksgård","courtyard",1.25,0.9]],"factory":[["Elementfabrik","sawtooth",1.65,1.03],["Prefabriceringsverk","flat",1.8,0.92],["Industrihall","sawtooth",1.5,1.11],["Modulfabrik","terrace",1.5,1.09]],"academy":[["Byakademi","gable",1.04,1],["Lärdomstempel","dome",1.22,1.13],["Forskarskola","flat",1.44,1.18],["Föreläsningshus","arcade",1.38,1.08],["Campusbyggnad","courtyard",1.52,1.03]],"power":[["Solenergipark","solar",1.42,0.78],["Energicentral","flat",1.13,1.22],["Soltakstation","solar",1.26,1.1],["Heliostatverk","solar",1.38,1],["Mikronätscentral","terrace",1.22,1.03]],"observatory":[["Stjärntorn","dome",0.95,1.28],["Kupolobservatorium","dome",1.3,1.1],["Teleskopplattform","flat",1.25,0.96],["Observationsstation","glass",1.35,1.04]],"exchange":[["Marknadstorg","canopy",1.25,0.75],["Handelspaviljong","arcade",1.35,0.94],["Täckt basar","canopy",1.55,1.03],["Marknadsgård","courtyard",1.45,0.9]],"archive":[["Minnesarkiv","gable",1.15,0.99],["Dokumenthall","flat",1.38,0.98],["Historiehus","dome",1.13,1.15],["Gemensam samlingssal","arcade",1.36,1.01]],"clinic":[["Närvårdshus","gable",1.23,0.89],["Omsorgspaviljong","glass",1.38,0.93],["Vårdcentral","flat",1.5,1.1],["Hälsogård","courtyard",1.45,0.99]],"council":[["Rådshall","dome",1.31,1.08],["Stadshus","gable",1.25,1.18],["Samlingshus","arcade",1.42,0.95],["Församlingshall","terrace",1.32,1.09]],"transport":[["Stadsväg och knutpunkt","flat",1.1,0.7],["Transportterminal","canopy",1.42,0.85],["Vägstation","arcade",1.26,0.83],["Gatukorsning","flat",1.12,0.73]],"shipyard":[["Båtvarv","flat",1.45,0.98],["Farkosthall","sawtooth",1.64,1],["Dockstation","canopy",1.4,0.95],["Varvskvarter","terrace",1.5,1.15]],"communication":[["Signaltorn","spire",0.9,1.5],["Radiomast","spire",0.75,1.69],["Kommunikationsstation","flat",1.15,1.22],["Signalobservatorium","dome",1.18,1.16]]};
const ROOFS={gable:0,dome:1,terrace:2,canopy:3,flat:4,hip:0,courtyard:2,
 stilt:3,twin:4,green:2,arcade:3,glass:1,sawtooth:4,field:4,solar:4,spire:1};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Three physically distinct facades for every base typology: surface grid,
// exposed structural ribs, and deep recessed window bays. A palette changes
// render geometry, not the amount of construction resources available.
const FACADES=[
 {name:'murad',id:'masonry',tint:10,spacing:1,depth:1.04},
 {name:'panelklädd',id:'timber',tint:-14,spacing:2,depth:.96},
 {name:'glasfasad',id:'glazed',tint:22,spacing:3,depth:1.08}
];
const entries=Object.fromEntries(Object.entries(RAW).map(([kind,variants])=>[
 kind,variants.flatMap(([label,form,width,height],i)=>FACADES.map((facade,j)=>Object.freeze({
  id:kind+'-'+(i+1)+'-'+facade.id,
  label:label+' · '+facade.name,
  baseLabel:label,form,width:width*(1+(j-1)*.075),
  height:height*(1+(j-1)*.055),
  depth:facade.depth,roof:ROOFS[form]??4,
  material:facade.id,facadeSpacing:facade.spacing,tint:facade.tint
 })))
]));
function select(kind,city,project,random){
 const variants=entries[kind]||entries.dwelling;
 // The project identity, settlement heritage and seeded simulation random
 // combine to vary neighborhoods without non-deterministic render-time changes.
 const k=Math.floor((random?.()??.5)*variants.length);
 const index=(k+Math.abs((city?.style||0)*3+(project?.id||0)))%variants.length;
 const v=variants[index];
 return{
  archetype:v.label,archetypeId:v.id,
  design:{form:v.form,roofStyle:v.roof,facadeMaterial:v.material,
   facadeSpacing:v.facadeSpacing,facadeTint:v.tint,
   widthMultiplier:clamp(v.width,.55,2),heightMultiplier:clamp(v.height,.65,1.8),
   depthMultiplier:clamp(v.depth*(1+(v.width-1)*.28),.75,1.5),
   facadeVariant:(index+(project?.id||0)+(city?.style||0))%7,
   accentHue:(index*13+(city?.style||0)*7)%36}
 };
}
function count(){return Object.values(entries).reduce((n,a)=>n+a.length,0);}
root.V18Architecture=Object.freeze({
 select,count,baseCount:()=>Object.values(RAW).reduce((n,a)=>n+a.length,0),
 variants:kind=>(entries[kind]||[]).map(v=>({...v}))
});
})(typeof self!=='undefined'?self:globalThis);
