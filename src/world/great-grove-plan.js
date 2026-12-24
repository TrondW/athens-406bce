// The olive orchard beside the road to the Academy. This file says where
// everything stands; great-grove.js builds it.
//
// Known: Attic farmers kept private rows and sacred trees (moriai) on the same
// land, and the Areopagos inspected the sacred ones monthly and yearly
// (Lysias 7.2, 7.25, 7.29). Many plots, private and sacred, were cut down in
// the war (Lysias 7.6-7). The oil of the sacred trees went to the winners at
// the Panathenaia (Ath. Pol. 60). Sophocles sets olives by Kolonos, north of
// this road (OC 694-706). The spacing of nine feet between olives and a
// neighbour's land is Solon's law (Plutarch, Solon 23): the wall is the boundary.
// Conjectural: this plot, its walls, buildings and every single tree.
import {ANCIENT_STREAMS,LONG_WALLS,distToPolylineWithTangent,isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {nearFieldPath} from '../city/field-paths.js';
import {RNG} from '../core/rng.js';
import {orchard as plot,localOf,onPlot,pointOf} from '../data/farm-plots.js';

// u runs along the road to the Academy, v away from it toward the Kephisos.
export const grovePoint=(u,v)=>pointOf(plot,u,v);
export const groveLocal=(x,z)=>localOf(plot,x,z);
// Turn about y that lays a model's x axis along u and its z axis along v.
export const groveYaw=Math.atan2(-plot.u[1],plot.u[0]);
export const {extent,way:wayIn}=plot;
export const lane=96,alley=55.5;
export const press={u:80,v:55.5,w:9,d:6.4};
export const cistern={u:110.5,v:60.5};
export const hut={u:201,v:87};
export const sacred=[[14,3],[5,8],[19,5]];
// Alleys turned over by the ard this week, between two rows each.
export const ploughed=[{v:19.5,u:[4,90]},{v:73.5,u:[102,190]},{v:28.5,u:[102,206]}];

const inside=(u,v,p=0)=>u>extent.u[0]-p&&u<extent.u[1]+p&&v>extent.v[0]-p&&v<extent.v[1]+p;
const onLane=(u,v,p=0)=>Math.abs(u-lane)<1.5+p&&v>-1&&v<98||distToPolylineWithTangent(u,v,wayIn).dist<1.4+p||Math.abs(v-alley)<1.3+p&&u>2&&u<210||Math.abs(u-lane)<9+p&&Math.abs(v-alley)<8+p;
/** True on the orchard's land and on the lane that leads into it. */
export const inGreatGrove=(x,z,pad=0)=>onPlot(plot,x,z,pad);
/** 0 bare trodden earth, 1 short stubble. Undefined off the orchard. */
export function groveSward(x,z){
  if(!inGreatGrove(x,z,1))return;
  const [u,v]=groveLocal(x,z);
  // Grass creeps in from both sides of the trodden way.
  if(!onLane(u,v,-.45)&&onLane(u,v))return .34;
  if(onLane(u,v)||Math.abs(u-press.u)<press.w/2+.6&&Math.abs(v-press.v)<press.d/2+.6)return 0;
  for(const p of ploughed)if(Math.abs(v-p.v)<2.7&&u>p.u[0]&&u<p.u[1])return 0;
  const i=Math.round((u-1.5)/9),j=Math.round((v-6)/9),d=Math.hypot(u-1.5-9*i,v-6-9*j);
  return Math.min(1,Math.max(.12,(d-1)/2.6));
}

// Height by its own stream, so that no other draw changes.
const tall=(i,j)=>new RNG(`olive height/${i}/${j}`).range(.80,1.17);
let made;
/** Trees of the orchard and of the groves that go on toward the river. */
export function greatGrove(){
  if(made)return made;
  const trees=[],rng=new RNG('great olive grove');
  for(let i=0;i<24;i++)for(let j=0;j<11;j++){
    const u=1.5+9*i+rng.range(-.55,.55),v=6+9*j+rng.range(-.55,.55),old=sacred.some(([a,b])=>a===i&&b===j);
    const roll=rng.random(),scale=rng.range(.78,1.16),yaw=rng.range(0,6.283),tone=rng.range(.88,1.1),wide=rng.range(.92,1.1),lost=rng.random();
    const [x,z]=grovePoint(u,v);
    const yard=u>press.u-7&&u<116&&Math.abs(v-alley)<7&&!(i===12&&j===5);
    const tower=Math.hypot(u-hut.u,v-hut.v)<5;
    if(!old&&(yard||tower||lost<.035)||isCivicOrWaterExcluded(x,z,2))continue;
    // Old trees thicken toward the river end, replacements stand in gaps.
    const kind=old?'hollow':roll<.075?'hollow':roll<.15?'split':roll<.29?'mature':roll<.52?'bearing':roll<.70?'upright':roll<.86?'leaning':roll<.95?'young':'stump';
    trees.push({x,z,u,v,kind,tall:tall(i,j),yaw,scale:old?1.22:scale,wide:old?1.1:wide,tone,sacred:old,orchard:true});
  }
  // Private plots beyond, seen from the hills as one silver wood. Blocks of
  // rows with their own direction, broken by fallow and by cut-down plots.
  const far=[],streams=Object.values(ANCIENT_STREAMS),walls=Object.values(LONG_WALLS);
  const free=(x,z)=>!isInsideThemistocleanWall(x,z)&&queryNearestRoad(x,z).clearance>7&&!touchesBurialPlot(x,z,6)&&!isCivicOrWaterExcluded(x,z,5)&&!nearFieldPath(x,z,3)&&
    streams.every(s=>distToPolylineWithTangent(x,z,s.pts).dist>s.width/2+5)&&walls.every(w=>distToPolylineWithTangent(x,z,w).dist>14)&&!inGreatGrove(x,z,9);
  for(let a=0;a<11;a++)for(let b=0;b<10;b++){
    const plot=new RNG(`grove plot/${a}/${b}`),cx=-1040-a*128+plot.range(-12,12),cz=-760-b*128+plot.range(-12,12);
    if(plot.random()<.2)continue;
    const turn=.77+plot.range(-.3,.3),c=Math.cos(turn),s=Math.sin(turn),nu=plot.int(7,11),nv=plot.int(6,10),step=plot.range(9.5,12);
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const p=(i-(nu-1)/2)*step+plot.range(-1.1,1.1),q=(j-(nv-1)/2)*step+plot.range(-1.1,1.1),x=cx+c*p-s*q,z=cz+s*p+c*q;
      const kind=plot.pick(['bearing','leaning','upright','mature','bearing','split']),t={x,z,kind,tall:tall(a*31+i,b*17+j),yaw:plot.range(0,6.283),scale:plot.range(.78,1.08),wide:plot.range(.92,1.1),tone:plot.range(.86,1.1)};
      if(plot.random()<.1||!free(x,z))continue;
      far.push(t);
    }
  }
  return made={trees,far};
}

let index;
/** True within eight metres of any tree of these plots, or inside the walls. */
export function nearOrchard(x,z,r=8){
  if(x>-880||x<-2300||z>-600||z<-1900)return false;
  if(!index){index=new Map();const {trees,far}=greatGrove();for(const t of [...trees,...far]){const k=Math.floor(t.x/16)*4096+Math.floor(t.z/16);if(!index.has(k))index.set(k,[]);index.get(k).push(t)}}
  if(inGreatGrove(x,z,3))return true;
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++)for(const t of index.get(i*4096+j)??[])if(Math.hypot(t.x-x,t.z-z)<r)return true;
  return false;
}

/** Where the raiders, or time, have thrown the wall down: u, v of the breach. */
export const breaches=[[31,-1],[171,-1],[214,38],[150.5,24],[62,101],[-4,71]];

/** Dry-stone wall runs in orchard metres; gaps are left for the two gates. */
export const walls=(()=>{
  const [a,b]=extent.u,[c,d]=extent.v,g=1.7;
  return [[[a,c],[lane-g,c]],[[lane+g,c],[b,c]],[[b,c],[b,d]],[[b,d],[lane+g,d]],[[lane-g,d],[a,d]],[[a,d],[a,c]],
    // An old boundary between two holdings, broken where the alley passes.
    [[150.5,c],[150.5,alley-2]],[[150.5,alley+2],[150.5,d]]];
})();
