// What a surface is made of, said by whoever makes the material.
//
//   declareFinish(material,{kind:'wood',variant:'house'});   the maker
//   finishOf(material,mesh)                                 the renderer
//
// The declaration lives in userData.finish as plain data, so Material.clone
// keeps it. A material that declares nothing is judged by its name in
// src/core/name-fallback.js, until its maker is reached.
import {finishFromName} from '../core/name-fallback.js';

const kinds=(...list)=>v=>list.includes(v);
const yes=kinds(true),hex=v=>Number.isInteger(v)&&v>=0&&v<=0xffffff;
export const FINISH_FIELDS={
  kind:    [kinds('marble','polished','pigment','stone','rubble','wallStone','paving','roof','plaster','earth','road','street','wood','bronze','gold','ivory','cloth','pottery',
    'leaf','bark','ember','decal','bird','plume','smoke','recess','rain','wick','flame','dust','shadow','basic','mapped','plain'),'the substance; see profiles in gl-finish.js'],
  color:   [hex,'its own colour, where the builder kept it in a shader and left material.color white'],
  variant: [kinds('fresco','rawBrick','limewash','precinctFill','streetStone','lime','fieldstone','shoulder','festivalCourt','track','gravel','court','chamber','storageJar','fired','ashlar','hanging','house','altarCoals',
    'braziers','campFire','altarFire','chimneySmoke','incense','lampFire','roomFire','campTimber','campStone','awning'),'one particular make of that substance, with its own drawing'],
  vanes:   [v=>[v?.planes,v?.corners].every(n=>Number.isInteger(n)&&n>0)&&[v.rise,v.lift].every(Number.isFinite),
    'a flame: crossed planes to a fire, corners to a plane without index, then the height and seat of the drawn fire in heights of the plane'],
  dado:    [hex,'the painted band along the foot of a room wall'],
  wear:    [kinds('socle','mudbrick','gate','terracotta','verge','riverbank','court','loam','gilt','iron'),'how it has weathered; see styleFor in gl-finish-shader.js'],
  coursed: [yes,'plain walls of it are drawn in squared courses'],
  sculpted:[yes,'a carved piece: vertex colour holds hollows, not paint'],
  tinted:  [yes,'the colours of single copies are laid over its own colour'],
  dense:   [yes,'foliage that stays solid seen edge on'],
  silver:  [yes,'leaves pale beneath, as of the olive'],
  vine:    [yes,'a grape leaf'],
  walling: [yes,'stone laid as the wall of a house, not as a monument'],
  water:   [kinds('sea','river','drain','pool','clay','trough','jet','splash'),'a liquid'],
};
export function declareFinish(material,fields){
  for(const [key,value] of Object.entries(fields)){
    if(!FINISH_FIELDS[key])throw Error('Unknown finish field '+key+' on '+material.name);
    if(!FINISH_FIELDS[key][0](value))throw Error('Unknown finish '+key+' '+value+' on '+material.name);
  }
  // A kind begins a new declaration: a clone turned into something else keeps nothing of the old.
  material.userData.finish=fields.kind?{...fields}:{...material.userData.finish,...fields};
  return material;
}

// Forged iron is drawn as a metal like bronze, but it rusts: no green on it.
export const IRON=Object.freeze({kind:'bronze',color:0x403935,wear:'iron'});

// The house, port and yard builders sort their work into parts under these keys, one material a part.
export const WARES=Object.freeze({
  'ashlar-poros':{kind:'stone',walling:true},poros:{kind:'stone'},'poros-bedding':{kind:'stone'},pebble:{kind:'stone'},
  'stone:quay':{kind:'stone'},'stone:slip':{kind:'stone'},'stone:square':{kind:'stone'},'stone:stoa':{kind:'stone'},
  marble:{kind:'marble'},'flagstone-road-earth':{kind:'paving'},'trodden-road-earth':{kind:'street',variant:'gravel'},
  fieldstone:{kind:'rubble'},'fieldstone-steps':{kind:'rubble'},'wet-fieldstone':{kind:'rubble'},
  limestone:{kind:'rubble'},'blue-limestone':{kind:'rubble'},
  'mudbrick-plaster':{kind:'plaster'},'earth-plaster':{kind:'plaster'},'white-plaster':{kind:'plaster'},plaster:{kind:'plaster'},
  terracotta:{kind:'roof'},'terracotta-pans':{kind:'roof'},'terracotta-covers':{kind:'roof'},'terracotta-amphora':{kind:'roof'},
  timber:{kind:'wood'},'cedar-timber':{kind:'wood'},'timber-fittings':{kind:'wood'},'timber-ships':{kind:'wood'},
  earth:{kind:'earth'},'beaten-earth':{kind:'earth'},
  pottery:{kind:'pottery'},'pottery-body':{kind:'pottery'},
  linen:{kind:'cloth'},'linen-sails':{kind:'cloth'},'linen-gull':{kind:'cloth'},burlap:{kind:'cloth'},'textile-rope':{kind:'cloth'},
  'forged-iron':IRON,bronze:{kind:'bronze'},'bronze-gear':{kind:'bronze'},
  grass:{kind:'leaf'},'foliage-scrub':{kind:'leaf'},
});
// A part with no entry keeps its own colour or picture.
export const declareWare=(material,part)=>declareFinish(material,WARES[part]??{kind:'plain'});

// Plain untextured materials of one colour are pooled. Bronze must not end up in the wood.
export const finishKey=material=>material.userData.finish?'|'+material.userData.finish.kind:'';

export const finishOf=(material,mesh,context)=>material.userData?.finish??finishFromName(material,mesh,context);

const sorted=o=>JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]));
// For tools/render-roles.js: who settled each material, and where the name would say otherwise.
export function explainFinish(material,mesh,context){
  const said=material.userData?.finish,guess=finishFromName(material,mesh,context);
  // Nothing in the name was recognised: it keeps its own colour or picture.
  const named=Object.keys(guess).length>1||!['plain','basic','mapped'].includes(guess.kind);
  return {material:material.name,by:said?'maker':named?'name':'plain',named,finish:said??guess,
    ...(said&&sorted(said)!==sorted(guess)?{name:guess}:{})};
}
