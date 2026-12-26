// How the left arm carries the mantle: upper arm down, forearm level before the waist, the hand closed over the edge
// (HERO10, movement plan A12). One function, so that the loom (pipeline/cloth/hero-poses.mjs) drapes the cloth over the
// same arm that the game holds.
import {Vector3} from 'three';
const goal=new Vector3(),elbow=new Vector3(),fingers=new Vector3(),thumb=new Vector3();
/** Where the hand is, in the frame of the waist: his left, up, forward; metres of the resting body. */
export const HOLD=[.185,.070,.305];
/** How the arm goes with each way of wearing the mantle (hero-mantle.js). */
export const ARMS={picture:{at:HOLD,grip:.55},gathered:{at:[.045,.235,.175],grip:.85}};
/** pose: hero-pose.js. k: 0 the arm goes as it did, 1 it carries. The hand keeps its place before the waist. shut: false while somebody else has the fingers. */
export function carryArm(pose,k,{at=HOLD,grip=.55}={},shut=true){
  if(k<=.001)return;const s=pose.list[pose.at.Spine],q=_q.copy(s.Q).multiply(_r.copy(s.Q0).invert()),arm=pose._arm??=['L_UpperArm','L_Forearm','L_Hand'].map(n=>({b:pose.list[pose.at[n]],q:new Quaternion()}));
  if(k<.995)for(const o of arm)o.q.copy(o.b.q);
  goal.set(...at).applyQuaternion(q).add(s.P);elbow.set(.45,-.85,-.55).applyQuaternion(q);
  fingers.set(-.62,.02,.78).applyQuaternion(q).normalize();thumb.set(.05,1,.12).applyQuaternion(q).normalize();
  pose.reach('L',goal,{elbow,fingers,thumb});if(k<.995){const e=k*k*(3-2*k);for(const o of arm)o.b.q.copy(o.q.slerp(o.b.q,e));pose.refresh(pose.at.L_UpperArm)}
  if(shut)pose.grip('L',grip*k+.3*(1-k));
}
/** The right hand draws the mantle off the left shoulder and down to the hip, or up again: k from 0, at the shoulder, to 1. */
export function helpArm(pose,k){
  const s=pose.list[pose.at.Spine],q=_q.copy(s.Q).multiply(_r.copy(s.Q0).invert()),w=Math.min(1,k*4,(1-k)*4),e=k*k*(3-2*k);
  goal.set(.115+.03*e,.33-.36*e,.165+.03*Math.sin(Math.PI*k)).applyQuaternion(q).add(s.P);elbow.set(-.8,-.55,.25).applyQuaternion(q);
  fingers.set(.86,.12-.4*e,.18).applyQuaternion(q).normalize();thumb.set(.05,1,.12).applyQuaternion(q).normalize();
  pose.reach('R',goal,{elbow,fingers,thumb,turn:w*w*(3-2*w)});pose.grip('R',.75*w+.3*(1-w));
}
/** Both hands before the belly, the right one drawing the cloth in: k from 0 to 1. */
export function gatherArm(pose,k){
  const s=pose.list[pose.at.Spine],q=_q.copy(s.Q).multiply(_r.copy(s.Q0).invert()),w=Math.min(1,k*5,(1-k)*5),e=w*w*(3-2*w),pull=.5+.5*Math.sin(k*17);
  goal.set(-.10-.05*pull,.02+.05*pull,.235).applyQuaternion(q).add(s.P);elbow.set(-.8,-.6,-.1).applyQuaternion(q);fingers.set(.78,-.1,.45).applyQuaternion(q).normalize();thumb.set(.05,1,.12).applyQuaternion(q).normalize();
  pose.reach('R',goal,{elbow,fingers,thumb,turn:e});pose.grip('R',.8*e+.3*(1-e));
  goal.set(.07+.05*pull,-.02,.245).applyQuaternion(q).add(s.P);elbow.set(.8,-.6,-.1).applyQuaternion(q);fingers.set(-.78,-.1,.45).applyQuaternion(q).normalize();
  pose.reach('L',goal,{elbow,fingers,thumb,turn:e});pose.grip('L',.7*e+.3*(1-e));
}
import {Quaternion} from 'three';
const _q=new Quaternion(),_r=new Quaternion();
