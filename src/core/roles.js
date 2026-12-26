// What an object is, said by whoever makes it. The renderer asks here and
// nowhere else; it never reads a mesh's name.
//
//   declareRole(mesh,{part:'wall',cull:'house',shadow:'always'});   the maker
//   roleOf(mesh).shadow                                            the renderer
//
// The declaration lives in userData.role as plain data, so Mesh.clone and the
// builders that copy userData keep it. Whoever makes a new mesh out of old
// ones calls carryRole. A mesh that declares nothing is still judged by its
// name in name-fallback.js, until its maker is reached.
import {roleFromName} from './name-fallback.js';

// field: [allowed values, meaning]. An unknown field or value is an error, so
// a slip of the pen cannot quietly turn an object into something ordinary.
const kinds=(...list)=>v=>list.includes(v);
const length=v=>typeof v==='number'&&v>0;
export const ROLE_FIELDS={
  shadow:  [kinds('always','street'),'always: it throws one even where its maker switched it off. street: small solid street furniture, also when its model arrives late. Otherwise userData.castShadow decides'],
  ground:  [kinds('core','macro','outcrop','terrace'),'drawn with the landscape material. core and macro are the two terrain grids and throw no shadow'],
  moves:   [kinds('cart','doves','animal','portrait','walker','sitter','door'),'has a life of its own: the shadow map, or its own culling, follows it'],
  feet:    [kinds(true),'stands and walks on the ground: painted after whatever is swept, spilt or worn on it (gl-laid.js)'],
  round:   [kinds(true),'on a group: all in it is rounded and comes near to the eye, so lamps light it by its own normal and not by the flat facets of the depth (gl-own-normal.js). People and animals need not say so'],
  staff:   [kinds(true),'a figure leaning on a staff, wider than its body'],
  cull:    [kinds('standing','shaft','chamber','paving','furniture','counter','stock','roadside','brazier','placed'),'how a batch of copies is thinned out for the eye; see BATCH_RULES in gl-batches.js'],
  part:    [kinds('wall','roof','wood','shutters','socle','terrace'),'which part of a house or its foundation'],
  distant: [kinds('parthenon','hephaisteion','zeus','talus'),'which simpler shape stands in for it far away'],
  thin:    [length,'leaves and stems may be drawn single below this many pixels a metre'],
  runs:    [kinds('terrain','recess','verge','strip','fittings','precinct'),'one long mesh, drawn only where the eye can see it'],
  sparse:  [kinds(true),'also leave out hidden stretches in the middle of a run'],
  sector:  [length,'split into squares of this many metres when it enters the world'],
  contact: [kinds('agora'),'ground that takes the baked contact shade of the market'],
  occluder:[kinds('temple','solid','cityWall'),'takes part in deciding what hides what, whatever its size'],
  water:   [kinds('sea','river','drain','basin'),'a liquid surface; most water says so in its material'],
  whole:   [kinds(true),'never exchanged for a lighter form far away: people, thin turf, and goods whose contents change'],
  indoors: [length,'stands behind walls and a door: not drawn from further off than this many metres'],
  fires:   [kinds('apart'),'its flames, and those of everything inside it, are no part of the light of the streets at night: rooms with lamps of their own, carts'],
  front:   [kinds('opening','solid','none','own'),'to the dressing of house walls (house-fronts.js), where the material does not settle it. opening: a door, railing or shade to be kept clear. solid: in the way, but no wall. none: not there at all. own: dressed by its own builder, with everything inside it'],
  mirrored:[kinds(false),'too low and small to be drawn in the reflection on water'],
  look:    [kinds('prize','retaining','streetJar','vendorShade','vendorFrame','fieldTrack','orchestra','bowl','goat','hydria','garden','cuttings','bed','squares',
    'greatFire','altarFire','greatSmoke','ovenSmoke','altarSmoke','templeWick','lampWick','roomFire','camp','fireBasket'),'a finish that belongs to this object and not to its material'],
};

export function declareRole(mesh,fields){
  for(const [key,value] of Object.entries(fields)){
    if(!ROLE_FIELDS[key])throw Error('Unknown role field '+key+' on '+mesh.name);
    if(!ROLE_FIELDS[key][0](value))throw Error('Unknown role '+key+' '+value+' on '+mesh.name);
  }
  mesh.userData.role={...mesh.userData.role,...fields};
  return mesh;
}
// Some roles are given to a whole group: true if this object or one around it says so.
export function within(mesh,field,value){
  for(let q=mesh;q;q=q.parent)if(q.userData.role?.[field]===value)return true;
  return false;
}
const sorted=o=>JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]));
// A new mesh made out of an old one is still the same thing.
export function carryRole(from,to){
  if(from.userData.role)to.userData.role={...from.userData.role};
  return to;
}

// Two meshes may become one only if they are the same kind of thing.
export const roleKey=mesh=>sameRole(mesh.userData.role);
const sameRole=o=>o&&Object.keys(o).length?'|'+sorted(o):'';

const known=new WeakMap();
// Read once per object. The name and parent count only for undeclared ones.
export function roleOf(mesh){
  const role=mesh.userData?.role;
  if(role)return role;
  const old=known.get(mesh);
  const parent=mesh.parent?.name,source=mesh.material?.name;
  if(old&&old.name===mesh.name&&old.parent===parent&&old.source===source)return old.role;
  const guess=roleFromName(mesh);
  known.set(mesh,{name:mesh.name,parent,source,role:guess});
  return guess;
}

// For tools/render-roles.js and the test that lets the fallback only shrink.
export function explainRole(mesh){
  const said=mesh.userData.role,guess=roleFromName(mesh);
  const named=Object.keys(guess).length>0;
  return {by:said?'maker':named?'name':'plain',named,role:said??guess,
    ...(said&&sorted(said)!==sorted(guess)?{name:guess}:{})};
}
export function roleCounts(root){
  const n={meshes:0,maker:0,name:0,plain:0};
  root.traverse(o=>{if(o.isMesh){n.meshes++;n[explainRole(o).by]++}});
  return n;
}
