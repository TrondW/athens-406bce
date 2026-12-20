// Regression routes in the walking fit, not new archaeological lines.
// Only the start of each circuit spawns. All turns use the walker controls.
import {DIPYLON as d, SACRED_REACH, ANCIENT_STREAMS, distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {zApproaches,zPoint} from '../src/city/kerameikos-z.js';

const lane=side=>[-26,-18,-13,-4,0,8].map(v=>d.point(side*(v< -10?.8:d.lane),v));
const approach=x=>[x,-610+(x+580)*95/165];
const interior=x=>[x,-732+(x+725)*122/145];
const exterior=x=>[x,-732+(x+725)*103/235];
export function gateRoutes(short=false){
  return [
    ['Dipylon −',lane(-1)],
    ['Dipylon +',lane(1)],
    ['Sacred Way',[exterior(short?-736:-773),[-725,-732],interior(short?-702:-580)]],
    ['Inward bend',[interior(short?-590:-601),[-580,-610],approach(short?-569:-546)]],
    ['Upstream pinch',[approach(short?-486:-506),approach(short?-469:-462)]],
    ['Z2 court',[[...zApproaches[3].pts.at(-1)],...zApproaches[3].pts.slice(0,-1).reverse(),...zApproaches[2].pts.slice(1),zPoint(5.72,4.8)]],
    ['Channel probe',SACRED_REACH.slice(5,8).reverse()],
  ];
}

const distance=({x,z},[u,v])=>Math.hypot(x-u,z-v);
const heading=({x,z},[u,v])=>Math.atan2(x-u,z-v);
export function followGateRoute(walker,points,tolerance=.13){
  const [x,z]=points[0];
  walker.enterAt(x,z,heading({x,z},points[1]),-.1);
  const targets=points.slice(1).concat(points.slice(0,-1).reverse());
  const record={spawn:distance(walker.worldPos,points[0]),ticks:0,moved:0,step:0,air:0,margin:Infinity,contacts:{},turn:null};
  let lastX=walker.worldPos.x,lastZ=walker.worldPos.z,lastY=walker._feetY;
  function advance(){
    const {x,z}=walker.worldPos;
    record.ticks++;
    record.moved+=Math.hypot(lastX-x,lastZ-z);
    record.step=Math.max(record.step,Math.abs(lastY-walker._feetY));
    if(!walker._isGrounded)record.air++;
    const tag=walker.lastCollision.hitTag;
    if(tag){
      const contact=record.contacts[tag]??={x,z,hits:0};
      contact.hits++;
    }
    const margin=distToPolylineWithTangent(x,z,ANCIENT_STREAMS.eridanos.pts).dist-3.4;
    if(margin<record.margin)Object.assign(record,{margin,near:[x,z]});
    lastX=x;lastZ=z;lastY=walker._feetY;
    if(distance(walker.worldPos,targets[0])<tolerance){
      targets.shift();
      if(targets.length===points.length-1)record.turn=record.ticks;
    }
    if(!targets.length){
      walker.keys.delete('w');
      record.finish=distance(walker.worldPos,points[0]);
      return true;
    }
    walker.yaw=heading(walker.worldPos,targets[0]);
    walker.keys.add('w');
    return false;
  }
  walker.keys.add('w');
  return {record,targets,advance};
}
