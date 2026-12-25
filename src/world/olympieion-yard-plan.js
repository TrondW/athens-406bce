// The yard round the unfinished temple of Zeus: work stopped there when the tyrants
// fell in 510 (Aristotle, Politics 5.1313b), and nobody cleared it away. What lay about
// is not recorded. The drums and blocks left half in the ground, the chips, the paths,
// the olives, the plain altar and the people are conjectural.
import {yardRows} from '../data/olympieion-yard.js';

// From the gate to the broad east stair, along both long sides, and round the west end.
export const yardPaths=[
  [2.4,[[571,196],[581,204],[600,211],[622,215],[637,217],[643,226],[642,240]]],
  [2.0,[[641,244],[637,262],[622,271],[596,275],[566,274],[538,279],[519,277]]],
  [1.8,[[516,268],[517,250],[517,232],[523,216],[534,213],[556,212],[581,205]]],
  [1.5,[[596,275],[604,284],[612,291]]],
];
export const altar={x:646.5,z:234,yaw:Math.PI/2};
/** The room each needs, in metres from its middle. */
export const rooms={olive:2.6,stack:2.5,drums:2.9,drum:1.7,chips:2.2,block:1.3};
export const away=(x,z)=>{let best=1e9;for(const [w,pts] of yardPaths)for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i],l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));best=Math.min(best,Math.hypot(a+t*(c-a)-x,b+t*(d-b)-z)-w/2)}return best};
/** Kind, x, z, turn, size and number, as tools/olympieion-yard.mjs found room for them. */
const rows=yardRows.map(([kind,x,z,yaw,scale,i])=>({kind,x,z,yaw,scale,i,room:rooms[kind]}));
export const yardSites=()=>rows;
export const yardTrees=()=>yardSites().filter(o=>o.kind==='olive').map(o=>({x:o.x,z:o.z,kind:o.i%3?'oliveA':'oliveB',scale:.88+.14*(o.i%4)/3}));
/** On a path or at the altar. */
export const onYardPath=(x,z,pad=0)=>x>500&&x<655&&z>192&&z<295&&(away(x,z)<pad||Math.hypot(x-altar.x,z-altar.z)<2.6+pad);
/** Is this spot on a path, under a stone or at the altar? Nothing is planted there. */
export const inYard=(x,z,pad=0)=>x>500&&x<655&&z>192&&z<295&&(onYardPath(x,z,pad)||yardSites().some(o=>o.kind!=='olive'&&Math.hypot(o.x-x,o.z-z)<o.room*.72+pad));
