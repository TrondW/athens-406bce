// A visitor facing the outside of a double door can press its bronze
// ring. Positions come from the actual leaf and the bronze torus in it.
import {Quaternion,Vector3} from 'three';
import {SEAT} from './hero-grips.js';
import {smooth} from './hero-gait.js';
import {sampleHand,takes} from './hero-handcraft.js';

const world=new Vector3(),aim=new Vector3(),elbow=new Vector3(),along=new Vector3(),across=new Vector3();
const arrive=.275,lead=.39;

function locate(m,o){
  const {entry:e,leaf,ring}=o;
  world.copy(ring.at).applyQuaternion(leaf.quaternion).add(leaf.position);
  const a=e.spec.rotY,c=Math.cos(a),s=Math.sin(a),x=world.x,z=world.z;
  world.set(e.spec.x+x*c+z*s,e.floorY+world.y,e.spec.z+z*c-x*s);
  // Body root sits just above foot level.
  world.y-=.0095*m.scale;
  return m.toLocal(world,aim);
}
export function pushDoor(h,entry){
  if(h.doorReach||!h.embodied||h.held||h.locked||h.inspection||h.vault||h.bed||h.swim.on||
    h.practice?.weight||h.now>1.1||!h.walker._isGrounded||entry.doorOpenT>.035)return false;
  const m=h.motion,a=entry.spec.rotY;
  if(Math.cos(h.walker.yaw-a)<.78||Math.cos(m.yaw-a)>-.76)return false;
  let chosen=null,best=.64;
  for(const side of ['R','L']){
    const leaf=side==='R'?entry.shell.rightDoor:entry.shell.leftDoor;
    const ring=leaf?.userData?.outerRing;
    if(!ring)continue;
    const o={entry,side,leaf,ring,elapsed:0,angle:leaf.rotation.y,start:leaf.rotation.y,at:new Vector3()};
    const target=locate(m,o),d=m.pose.P(side+'_UpperArm').distanceTo(target);
    if(target.z<.19||d>=best)continue;
    o.at.copy(target);best=d;chosen=o;
  }
  if(!chosen)return false;
  h.doorReach=chosen;entry.handLead=lead;
  if(!entry.doorOpenT)entry.pushedLeaf=chosen.side==='L'?-1:1;
  return true;
}
export function pressRing(h,dt){
  const o=h.doorReach;if(!o)return;
  const {entry:e,side}=o,m=h.motion,p=m.pose;
  const t=o.elapsed+=dt;
  if(!h.embodied||h.held||h.vault||h.locked||h.swim.on||!e.forceOpen||t>.95){
    e.handLead=0;h.doorReach=null;return;
  }
  const target=locate(m,o),reach=target.distanceTo(p.P(side+'_UpperArm'));
  // This is a push, not a tow. Unload after the first three centimetres
  // of travel. Do not chase the ring when the elbow is already straight.
  const travel=Math.abs(o.leaf.rotation.y-o.start)*Math.hypot(o.ring.at.x,o.ring.at.z);
  if(!o.release&&(travel>=.03||reach>.651||t>lead+.135||h.now>1.1))o.release=t;
  if(o.release&&t-o.release>.395){h.doorReach=null;return}
  // Let the elbow absorb the first part of the return. The fingers
  // uncurl while the hand is still high, before the arm falls away.
  const away=t-(o.release??t);
  const k=smooth(t,0,arrive)*(1-smooth(away,0,.395));
  if(!o.release){o.at.copy(target);o.angle=o.leaf.rotation.y}
  const sign=side==='L'?1:-1;
  // Let go as the ring gathers speed, before it has left the fingertips.
  const opening=Math.max(smooth(e.doorOpenT,.01,.133),smooth(t-(o.release??t),0,.09));
  const amount=smooth(t,.105,arrive+.045)*(1-opening);
  const frame=takes.Loop.events;
  const hand=p[side+'hand'];
  const track=sampleHand('Loop',frame['Align with opening']+amount*(frame['Hook fingers']-frame['Align with opening']),hand.track??=new Float32Array(24));
  p.hold(side,aim);
  aim.lerp(o.at,k);aim.z-=.056*Math.sin(k*Math.PI);
  aim.y+=.038*Math.sin(Math.PI*away/.395);
  aim.x+=sign*.024*Math.sin(Math.PI*away/.395);
  elbow.set(sign*.52,-.84,-.31);
  along.set(-sign*.16,-.095,1);
  const angle=e.spec.rotY+o.angle-m.yaw;
  across.set(sign*Math.cos(angle),.12,-sign*Math.sin(angle));
  p.reach(side,aim,{elbow,fingers:along,thumb:across,turn:k,brace:.88*k,seedGrip:true});
  p.grip(side,.18);
  const fit=hand.fits[o.ring.wire];
  for(let i=0;i<21;i++){
    const curl=smooth(amount,.52+.04*(i>>2),1);
    hand.want[i]+=(track[i]-hand.want[i])*.58*k;
    if(fit)hand.want[i]+=(fit[i]-hand.want[i])*curl;
  }
  hand.contact=Math.max(smooth(amount,.8,1),opening*k*.72);
}
// Finger seating and the last wrist limit can move the palm after the
// arm solve. Feed the residual back to the elbow during contact only.
const orientation=new Quaternion();
function gripCentre(p,o){
  return p.hold(o.side,along,Math.max(.0135,o.ring.wire+SEAT-.0145));
}
export function seatRing(h){
  const o=h.doorReach;
  if(o.release||o.elapsed<.21)return;
  const p=h.motion.pose,side=o.side,hand=side+'_Hand',arm=side+'_UpperArm',fore=side+'_Forearm';
  const weight=smooth(o.elapsed,.21,arrive);
  aim.subVectors(o.at,gripCentre(p,o)).clampLength(0,.035).multiplyScalar(weight);
  if(aim.lengthSq()<1e-8)return;
  aim.add(p.P(hand));
  elbow.subVectors(p.P(fore),p.P(arm));
  orientation.copy(p.Q(hand));
  p.limb(arm,fore,hand,aim,elbow);
  p.setQ(hand,orientation);
  p.spare(side,.88*weight);
  p.share(side);
}
// Measure the final grip after the fitted fingers have seated the palm.
export function ringGap(h){
  const o=h.doorReach;
  o.gap=h.motion.scale*gripCentre(h.motion.pose,o).distanceTo(locate(h.motion,o));
}
