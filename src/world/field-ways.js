// Every way that feet, hoofs and wheels need on the tended plots: lanes, foot
// paths and gateways, read from the plans that draw them. One rule for all
// planting: no shrub stands on them, nor hangs over them.
import {distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {pointOf,orchard as grove,vineyard} from '../data/farm-plots.js';
import {alley,extent as groveEnd,lane as groveLane,wayIn} from './great-grove-plan.js';
import {extent as vineEnd,lane as vineLane,path as vinePath} from './vintage-plan.js';
import {lane as fruitLane,orchard as fruit} from './fruit-plan.js';
import {gardenPoint,gardens} from './garden-plan.js';
import {fold,tracks} from './pasture-plan.js';
import {fields,fieldPoint} from './wayside-plan.js';
import {farmTracks} from './farmstead-plan.js';

const on=(plot,pts)=>pts.map(p=>pointOf(plot,...p));
/** {id, pts on the map, half width}. A gateway runs on a few metres outside. */
export const fieldWays=[
  {id:'grove-way-in',half:grove.half,pts:on(grove,wayIn)},
  {id:'grove-lane',half:1.5,pts:on(grove,[[groveLane,-1],[groveLane,groveEnd.v[1]+4]])},
  {id:'grove-alley',half:1.3,pts:on(grove,[[2,alley],[groveEnd.u[1]-4,alley]])},
  {id:'vineyard-lane',half:vineyard.half,pts:on(vineyard,[[vineLane,-4],[vineLane,vineEnd.v[1]+4]])},
  {id:'vineyard-path',half:1,pts:on(vineyard,[[1,vinePath],[199,vinePath]])},
  // From inside the hurdle gap out to the end of the footpath.
  {id:'fruit-lane',half:.8,pts:[[fruit.at[0]+fruit.w/2-4,fruit.at[1]+fruit.gate],...fruitLane]},
  ...gardens.map(g=>({id:'garden-gate-'+g.id,half:1.25,pts:[-3,4.5].map(d=>gardenPoint(g,g.gate[0],g.gate[1]*(g.d/2+d)))})),
  {id:'fold-gate',half:1.3,pts:[fold.at,tracks[0].pts.at(-1)]},
  ...tracks.map((t,i)=>({id:'pasture-track-'+i,half:t.w/2,pts:t.pts})),
  ...fields.map(f=>({id:'wayside-path-'+f.id,half:.55,pts:f.path.map(([u,v])=>fieldPoint(f,u,v))})),
  ...farmTracks.map((t,i)=>({id:'farm-track-'+i,half:t.w/2,pts:t.pts})),
];
for(const w of fieldWays){const x=w.pts.map(p=>p[0]),z=w.pts.map(p=>p[1]);w.box=[Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]}

/** The way whose edge is nearer than `pad` to this point, if any. */
export const onFieldWay=(x,z,pad=0)=>fieldWays.find(({pts,half,box:[a,b,c,d]})=>{
  const r=half+pad;return x>a-r&&x<b+r&&z>c-r&&z<d+r&&distToPolylineWithTangent(x,z,pts).dist<r;
});
/** Takes shrubs off the ways, in place. `reach` is how far one of size 1 spreads. */
export function clearFieldWays(spots,reach=.6){
  let n=0;
  for(const t of spots)if(!onFieldWay(t.x,t.z,reach*Math.max(t.sx??t.size??t.scale??1,.5)))spots[n++]=t;
  const gone=spots.length-n;spots.length=n;return gone;
}
