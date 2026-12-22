// The way across the summit and what must keep clear of it. All coordinates
// are metres from the Acropolis origin. The rock is bare: Stevens (1936)
// reports dressed rock, cuttings and grooves here, and no slab paving.
import {MONUMENTS_406BCE as monuments} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {brauronTerrace,gatePath,summitWay,terraceWall,westCourt} from '../data/summit-survey.js';
import {distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {summitLocal,westBay} from './parthenon-axis.js';

export const votivePlatforms=[
  {x:-40,z:-41,w:4,d:2.8,yaw:-.04},
  {x:10,z:-41.5,w:4.4,d:3,yaw:-.10},
];
export const spine=summitWay;
export const distanceToWay=(x,z)=>Math.min(...[summitWay,gatePath].map(l=>distToPolylineWithTangent(x,z,l).dist));
export const [promX,promZ]=monuments.athena_promachos.enu;
export const promYaw=bearingToRotY(monuments.athena_promachos.bearingDeg);
// Three posts for captured arms stood in line before the Promachos, in square
// sockets 0.46 m wide (Stevens p. 508). His fig. 42 (p. 492) scales to about
// five metres between them, eleven from the middle of her base.
export const trophyPosts=[-5.1,0,5.1].map(u=>[
  promX+Math.cos(promYaw)*u+Math.sin(promYaw)*11,promZ-Math.sin(promYaw)*u+Math.cos(promYaw)*11]);

// Distance from the nearest wall or flight of the entrance court.
const works=[terraceWall.line,brauronTerrace.line,westCourt.foot,westCourt.head];
export const distanceToWorks=(x,z)=>Math.min(...works.map(l=>distToPolylineWithTangent(x,z,l).dist));

// Plants may stand on the summit only where nobody walks.
export function courtGrowth(seeds,blocked){
  return seeds.filter(({x,z})=>distanceToWay(x,z)>4.2&&distanceToWorks(x,z)>4.4&&
    Math.hypot(x-promX,z-promZ)>9&&Math.abs(summitLocal(x,z)[0]-westBay)>2.8&&!blocked(x,z));
}
