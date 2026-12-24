// Small things at the foot of others, in September: plane leaves under the
// planes, cyclamen at olive roots, mint where the ground stays wet, chicory on
// road edges. Theophrastus knows cyclamen and pennyroyal (Enquiry into Plants
// 7.9 and 9.16, Hort); every spot here is conjectural.
import {RNG} from '../core/rng.js';
import {fbmPatch} from '../plants/patches.js';
import {dampness,greenness} from './green-ground.js';
import {treeStands} from './grove-contact.js';
import {onTilledLand} from './tilled-land.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent,queryNearestRoad} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {nearFieldPath} from '../city/field-paths.js';

const BOX=16;
let grids=null,from=null;
/** Trunks by 16 m square, from the finished planting. */
function trunks(){
  const stands=treeStands();
  if(from===stands&&grids)return grids;
  from=stands;grids={plane:new Map(),olive:new Map()};
  for(const [spots,radius,,kind] of stands)if(grids[kind])for(const s of spots){
    const k=Math.floor(s.x/BOX)+','+Math.floor(s.z/BOX);
    if(!grids[kind].has(k))grids[kind].set(k,[]);
    grids[kind].get(k).push([s.x,s.z,radius*(s.sx??1)]);
  }
  return grids;
}
function nearest(kind,x,z){
  const g=trunks()[kind],i=Math.floor(x/BOX),j=Math.floor(z/BOX);let best=null;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [u,v,r] of g.get(a+','+b)??[]){const d=Math.hypot(u-x,v-z);if(!best||d<best.d)best={d,r}}
  return best;
}
/** True where planes stand within some sixty metres. */
export function nearPlanes(x,z){
  const g=trunks().plane,i=Math.floor(x/BOX),j=Math.floor(z/BOX);
  for(let a=i-4;a<=i+4;a++)for(let b=j-4;b<=j+4;b++)if(g.has(a+','+b))return true;
  return false;
}
const wet=(x,z)=>Object.values(ANCIENT_STREAMS).some(s=>distToPolylineWithTangent(x,z,s.pts).dist<s.width/2+.8);

export function planSmallTile(ix,iz,size){
  const out=[],rng=new RNG(`small herbs/${ix}/${iz}`),n=Math.round(size/.9);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=(ix+(i+rng.random())/n)*size,z=(iz+(j+rng.random())/n)*size,chance=rng.random(),plant={x,z,size:rng.range(.8,1.25),yaw:rng.range(0,6.283),tone:rng.range(.82,1.14)};
    const plane=nearest('plane',x,z);let kind=null;
    if(plane&&plane.d>.5&&plane.d<plane.r*1.2&&chance<.62*(1-plane.d/(plane.r*1.35))*(.5+fbmPatch(x*.5,z*.5)))kind='litter';
    else if(chance<.30){
      const olive=nearest('olive',x,z);
      if(olive&&olive.d>.45&&olive.d<1.9&&chance<.16)kind='cyclamen';
      else if(chance<.24&&fbmPatch(x*.19+7,z*.19-3)>.5&&dampness(x,z)>.62&&greenness(x,z)>.4)kind='mint';
      else if(chance<.10&&fbmPatch(x*.06-9,z*.06+17)>.5){const c=queryNearestRoad(x,z).clearance;if(c>.5&&c<2.4)kind='chicory'}
    }
    if(!kind||queryNearestRoad(x,z).clearance<.35)continue;
    if(onTilledLand(x,z,.4)||nearFieldPath(x,z,.5)||touchesBurialPlot(x,z,.3)||wet(x,z))continue;
    out.push({...plant,kind});
  }
  return out;
}
