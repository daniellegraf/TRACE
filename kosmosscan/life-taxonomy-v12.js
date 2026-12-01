/* V12 — sparse, unbounded-depth evolutionary lineage index.
  Stores only observed descendant branches; 50,000 x 10,000 is a
  REPRESENTABLE fan-out, not pre-instantiated biological diversity.
  Biological divergence must precede a branch; not an ID assignment timer.
*/
(function(root){
'use strict';
function create(genetics){
 const G=genetics;let nodes=[],created=0;
 let byId=new Map(),rootBySpecies=new Map();
 const copy=g=>({
  development:(g.development||[]).map(o=>({...o})),
  regulators:[...(g.regulators||[])],pigment:g.pigment,saturation:g.saturation,
  bilateral:g.bilateral,metabolicTradeoff:g.metabolicTradeoff,
  anatomy:{...(g.anatomy||{})}
 });
 function add(parent,a,step,speciesId){
  const id=nodes.length+1,depth=parent?parent.depth+1:0;
  const nth=parent?parent.children+1:1;
  if(parent)parent.children=nth;
  const node={id,parentId:parent?.id||0,speciesId,depth,ordinal:nth,
   path:parent?parent.path+'.'+nth:'S'+speciesId,
   founder:a.id,created:step,members:0,children:0,
   reference:copy(a.g.bio),ancestorSpecies:parent?.speciesId||null};
  nodes.push(node);byId.set(id,node);created++;
  if(!parent)rootBySpecies.set(speciesId,id);
  return node;
 }
 function assign(a,parent,step,speciesId){
  const same=parent&&parent.speciesId===speciesId;
  let lineage=same?byId.get(parent.taxonomicId):null;
  if(!lineage){
   const rootId=rootBySpecies.get(speciesId);
   lineage=rootId?byId.get(rootId):add(null,a,step,speciesId);
  }
  // Speciation itself is recorded separately as a new major lineage.
  // Stable subspecies arise only after substantial inherited divergence.
  if(same&&lineage&&a.gen>=3){
   const geneticDistance=G.distance(a.g.bio,lineage.reference);
   if(geneticDistance>.39){
    // Avoid a new subspecies for every point mutation by trying
    // existing sibling references first.
    let nearest=null,best=.29;
    const start=Math.max(0,nodes.length-240);
    for(let i=start;i<nodes.length;i++){
     const n=nodes[i];
     if(n.parentId!==lineage.id||n.speciesId!==speciesId)continue;
     const d=G.distance(a.g.bio,n.reference);
     if(d<best){best=d;nearest=n}
    }
    lineage=nearest||add(lineage,a,step,speciesId);
   }
  }
  lineage.members++;a.taxonomicId=lineage.id;
  return lineage;
 }
 function death(a){
  const node=byId.get(a?.taxonomicId);
  if(node)node.members=Math.max(0,(node.members||0)-1);
 }
 function lineage(id){
  const result=[];let node=byId.get(id),guard=0;
  while(node&&guard++<128){
   result.unshift({id:node.id,path:node.path,species:node.speciesId,
    founder:node.founder,created:node.created,members:node.members,
    children:node.children,depth:node.depth});
   node=node.parentId?byId.get(node.parentId):null;
  }
  return result;
 }
 function inspect(id){
  const node=byId.get(Number(id));if(!node)return null;
  const children=[];
  for(const n of nodes){if(n.parentId===node.id){children.push({
   id:n.id,path:n.path,members:n.members,created:n.created,children:n.children
  });if(children.length>=60)break;}}
  return{...node,reference:undefined,parents:lineage(node.id),childrenPreview:children,
   explicitNodes:nodes.length,possibleFirstLevel:50000,possibleSecondLevel:10000};
 }
 function view(){
  const branches=nodes.filter(n=>n.depth>0).length;
  return{observed:nodes.length,subspecies:branches,roots:rootBySpecies.size,
   maxDepth:nodes.reduce((m,n)=>Math.max(m,n.depth),0),
   theoreticalBranching:[50000,10000],recent:nodes.slice(-12).map(n=>({
    id:n.id,path:n.path,species:n.speciesId,depth:n.depth,members:n.members
   }))};
 }
 function snapshot(){return{nodes,created};}
 function restore(data){
  nodes=data?.nodes||[];created=data?.created||nodes.length;
  byId=new Map(nodes.map(n=>[n.id,n]));rootBySpecies=new Map();
  for(const node of nodes)if(!node.parentId)rootBySpecies.set(node.speciesId,node.id);
 }
 return{assign,death,inspect,lineage,view,snapshot,restore};
}
root.V12Taxonomy={create};
})(typeof self!=='undefined'?self:globalThis);