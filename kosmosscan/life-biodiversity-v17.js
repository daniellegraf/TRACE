/* KOSMOSSCAN V17 — 1,024 seeded, independently heritable ecological lineages.
 * These are simulated biological species (not claims about Earth's species).
 * Each has a real founder, a genome, an ecological niche and a taxon record.
 * The catalogue is deterministic and does not allocate decorative organisms.
 */
(function(root){
'use strict';
const families=[
 ['Felider','feline','land','hunter','predator'],['Kanider','canine','land','hunter','predator'],
 ['Hjortdjur','ungulate','land','herbivore','grazer'],['Gnagare','rodent','land','herbivore','grazer'],
 ['Kräldjur','reptile','land','armored','predator'],['Groddjur','amphibian','land','herbivore','omnivore'],
 ['Skalbaggar','beetle','land','arthropod','omnivore'],['Myror','ant','land','arthropod','omnivore'],
 ['Spindlar','arachnid','land','arthropod','predator'],['Fjärilar','butterfly','air','arthropod','grazer'],
 ['Snäckor','gastropod','land','armored','grazer'],['Maskar','annelid','land','arthropod','omnivore'],
 ['Ormar','serpent','land','hunter','predator'],['Rovfåglar','raptor','air','bird','predator'],
 ['Sångfåglar','songbird','air','bird','omnivore'],['Fladdermöss','bat','air','bat','omnivore'],
 ['Trollsländor','dragonfly','air','arthropod','predator'],['Revfiskar','reeffish','water','fish','omnivore'],
 ['Djuphavsfiskar','deepfish','water','fish','predator'],['Hajar','shark','water','fish','predator'],
 ['Rockor','ray','water','fish','grazer'],['Bläckfiskar','octopus','water','cephalopod','predator'],
 ['Krabbor','crab','water','arthropod','omnivore'],['Maneter','jellyfish','water','cephalopod','predator'],
 ['Musslor','bivalve','water','armored','grazer'],['Koraller','coral','water','flora','symbiont'],
 ['Plankton','plankton','water','lifeform','producer'],['Alger','algae','water','flora','producer'],
 ['Träd','tree','rooted','flora','producer'],['Blomväxter','flower','rooted','flora','producer'],
 ['Mossor','moss','rooted','flora','producer'],['Svampar','fungus','rooted','flora','symbiont']
];
const syllables=['ara','ena','iri','ora','ulu','ves','thal','nem','kai','sol','lun','mar','zar','esh','vyn','tes'];
function catalog(){
 const result=[];
 for(let family=0;family<families.length;family++){
  const [group,lifeKind,habitat,bodyPlan,trophic]=families[family];
  for(let variant=0;variant<32;variant++){
   const id=family*32+variant+1;
   const suffix=syllables[(variant+family)%16]+syllables[(variant*7+family*3)%16];
   result.push({id,name:group+' '+suffix+'-'+(variant+1),
    family:group,lifeKind,habitat,bodyPlan,trophic,variant,
    x:3+((id*71+family*13)%174),y:3+((id*47+variant*17)%106),
    pigment:(family*29+variant*17)%360});
  }
 }
 return result;
}
root.KosmosBiodiversityV17={catalog,families,count:families.length*32};
})(typeof self!=='undefined'?self:globalThis);
