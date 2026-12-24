// Where in the finished city Lykos finds something to climb that is no wall:
// the ladders left in the groves, and a few old olives whose two stems part
// low enough. athens_main.js calls placesIn once for each part that has grown.
import {addHold} from './hero-climb.js';
import {laddersIn} from './hero-ladder.js';
import {allPlacements} from '../world/tree-batches.js';

// The split olive of old-olives.js: between the stems, in its own metres. Cut
// through at every tenth of a metre, they are a hand's breadth apart from here up.
const FORK={x:.11,y:1.38,z:.09,front:.30,back:.24};
/** A tree is {kind,x,z,yaw,scale,wide,tall,sacred}. The sacred olives are left alone. */
export function forksIn(trees,ground){
  let n=0;
  for(const t of trees){
    if(t.kind!=='split'||t.sacred)continue;
    const s=t.scale*t.wide,base=ground(t.x,t.z),top=base-.05+FORK.y*t.scale*t.tall,c=Math.cos(t.yaw),d=Math.sin(t.yaw);if(top-base<1.12||top-base>1.85)continue;
    const x=t.x+s*(FORK.x*c+FORK.z*d),z=t.z+s*(FORK.z*c-FORK.x*d);
    // From either side between the stems.
    addHold({x,z,yaw:t.yaw+Math.PI,top,base,kind:'tree',radius:s*(FORK.front-FORK.z)});addHold({x,z,yaw:t.yaw,top,base,kind:'tree',radius:s*(FORK.back+FORK.z)});n++;
  }
  return n;
}
/** part: what a grower of the city gives back, {group, trees}. */
export function placesIn(part,ground){
  if(!part)return null;
  return {ladders:part.group?laddersIn(part.group,o=>allPlacements.get(o),ground):0,trees:part.trees?.some(t=>t.kind==='split')?forksIn(part.trees,ground):0};
}
