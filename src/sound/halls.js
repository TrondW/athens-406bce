// The rooms of the great buildings, from the plans their builders use, so that
// a hall sounds like a hall however far apart its walls stand. Houses, lanes
// and courts are found by looking round (soundscape.js), these are not.
//
//   kind    the room in rooms.js      shut  walls all round: a visitor is indoors
//   box     x0, x1, z0, z1 in metres of the building's own frame
import {MONUMENTS_406BCE as sites} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {agoraStoa,royalPorch} from '../arch/agora-stoa.js';
import {southStoaPlan} from '../arch/south-stoa.js';
import {councilPlan} from '../arch/council.js';
import {hephaisteionPlan} from '../arch/hephaisteion.js';
import {erechtheionPlan} from '../arch/erechtheion-plan.js';
import {gatewayPlan} from '../arch/propylaea.js';
import {ilissosPlan} from '../arch/ilissos.js';
import {odeionPlan} from '../arch/odeion.js';
import {asclepieionPlan} from '../arch/asclepieion.js';
import {porosPlan} from '../arch/poros-building.js';

// Rooms of each building. The first that holds the visitor counts.
const plans={
  hephaisteion(){const p=hephaisteionPlan(),w=p.cw/2-p.t;
    return [['temple',true,-w,w,p.z0+p.t,p.z1-p.t],['stoa',false,-w,w,p.zPorchB,p.z0+p.t],['stoa',false,-w,w,p.z1-p.t,p.zPorchF]]},
  erechtheion(m){const {room:r,west:w,north:n}=erechtheionPlan(m);
    return [['temple',true,-r.half,r.half,r.back,r.front],['room',true,-w.half,w.half,w.back,w.front],['stoa',false,n.wall+.48,n.x+n.w/2,n.z-n.d/2,n.end]]},
  artemis_agrotera(m){const p=ilissosPlan(m),w=p.cw/2-p.t;return [['temple',true,-w,w,p.z0+p.t,p.z1-p.t]]},
  // The picture hall stands behind its own porch in the north-west wing.
  propylaea(){const p=gatewayPlan(),{pictures:q,porch}=wing(p.wing);
    return [['room',true,...q],['stoa',false,...porch],['stoa',false,-p.edge,p.edge,p.east,p.west]]},
  royal_stoa(m){const c=royalPorch.columns.map(q=>q[0]);return [...stoa(m),['stoa',false,Math.min(...c),Math.max(...c),m.D/2,6.55]]},
  stoa_zeus:stoa,stoa_poikile:stoa,
  south_stoa_i(m){const p=southStoaPlan(m),front=p.rooms[0].north+.41;
    return [...p.rooms.map(r=>['room',true,r.east,r.west,r.south,r.north]),['stoa',false,-m.W/2+.5,m.W/2-.5,front,m.D/2]]},
  new_bouleuterion:council,old_bouleuterion_metroon:council,
  // Round, with six posts: the box is trimmed by the radius of the wall.
  tholos(m){const r=m.radius-.75;return [['hall',true,-r,r,-r,r,r]]},
  odeion_pericles(m){const p=odeionPlan(m);return [['stoa',false,-5*p.bay,5*p.bay,p.back,m.L/2]]},
  asclepieion(){const p=asclepieionPlan(),w=p.W/2-.46;return [['room',true,-w,w,-p.D/2+.46,p.division],['stoa',false,-w,w,p.division,p.D/2]]},
  state_prison(m){const p=porosPlan(m);return [['room',true,-p.passage,p.passage,p.divider+.22,p.end-.5]]},
  brauroneion:porch,brauroneion_east:porch,
  se_fountain_house:m=>[['cistern',false,-m.W/2+.9,m.W/2-.9,-m.D/2+.9,m.D/2]],
};
function porch(m){return [['stoa',false,-m.W/2+.9,m.W/2-.9,-m.D/2+.9,m.D/2]]}
function stoa(m){
  const {wing:w}=agoraStoa(m),x=m.W/2-.6,out=[['stoa',false,-x,x,-m.D/2+.6,m.D/2]];
  if(w)for(const s of [-1,1])out.push(['stoa',false,...[s*x,s*(m.W/2-w.width)].sort((a,b)=>a-b),m.D/2,m.D/2+w.depth]);
  return out;
}
function council(m){const p=councilPlan(m),w=p.width/2-p.t;return [['hall',true,-w,w,p.old?p.lobby:-p.front+p.t,p.front-p.t]]}
/** The box between the walls of the north wing, and the porch before it. */
function wing({walls,partition,front,far}){
  const own=walls.filter(w=>w.x<-front),z=own.flatMap(w=>[w.z-w.d/2,w.z+w.d/2]),a=Math.min(...z)+.68,b=Math.max(...z)-.68;
  return {pictures:[-far+.68,-partition-.34,a,b],porch:[-partition+.34,-front,a,b]};
}

let halls;
/** Every such building: its place, its turn and its rooms. */
export function buildings(){
  return halls??=Object.entries(plans).filter(([id])=>sites[id]?.enu).map(([id,plan])=>{
    const m=sites[id],a=bearingToRotY(m.bearingDeg??0),rooms=plan(m).map(([kind,shut,x0,x1,z0,z1,round])=>({kind,shut,x0,x1,z0,z1,round}));
    // The healing hall stands apart from the point by which its sanctuary is known.
    const [x,z]=id==='asclepieion'?asclepieionPlan().enu:m.enu;
    return {id,x,z,cos:Math.cos(a),sin:Math.sin(a),rooms,far:Math.max(...rooms.map(r=>Math.hypot(Math.max(-r.x0,r.x1),Math.max(-r.z0,r.z1))))};
  });
}
/** The room of a great building at this place, or null: {id, kind, shut}. */
export function hallAt(x,z){
  for(const b of buildings()){
    const dx=x-b.x,dz=z-b.z;if(Math.abs(dx)>b.far||Math.abs(dz)>b.far)continue;
    const u=dx*b.cos-dz*b.sin,v=dx*b.sin+dz*b.cos;
    for(const r of b.rooms)if(u>=r.x0&&u<=r.x1&&v>=r.z0&&v<=r.z1&&!(r.round&&Math.hypot(u,v)>r.round))return {id:b.id,kind:r.kind,shut:r.shut};
  }
  return null;
}
