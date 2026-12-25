// What lies on the ground and lets it show through: earth swept over the edge of a road, trodden paths, wet places, soot.
// See-through things are painted last, so a layer that hangs a few centimetres over the walking ground was painted over
// the feet of whoever stood in it, and they shimmered as he walked. These layers belong to the ground. They are painted
// right after it (the renderer knows them by `material.laid`, tools/three-in-steps.mjs), and people and animals after them.
import {NormalBlending} from 'three';
import {roleOf} from './roles.js';

const LAID=8,FEET=14;    // the landscape itself is drawn at 4 to 6

/** Is this material a layer upon a surface, and not glass, water, fire or a leaf? Its maker shifts it off the surface. */
export const lies=m=>m.transparent===true&&m.polygonOffset===true&&m.blending===NormalBlending&&!m.transmission;

/** Give a mesh its turn. Called whenever it gets its material. */
export function inTurn(mesh){
  const list=[mesh.material].flat();
  if(list.length&&list.every(lies)){
    for(const m of list)m.laid=true;
    if(mesh.renderOrder<LAID)mesh.renderOrder=LAID+Math.min(4,Math.max(0,mesh.renderOrder));
  }else if(!mesh.renderOrder&&!list.some(m=>m.transparent)){
    const {feet,moves}=roleOf(mesh);
    if(mesh.isSkinnedMesh||feet||moves&&moves!=='door')mesh.renderOrder=FEET;
  }
}
