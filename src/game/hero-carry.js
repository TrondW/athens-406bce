// What he carries in both hands before him: a pot of live coals, a lump of clay, a
// jar of oil.
// It is drawn over whatever his legs are doing. `carry` (hero.bending) bends him
// round it: turn -1 to 1, his back to his right or left; bow 0 to 1, his face
// down to it.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
const {X,Y}=axes,_i=new Quaternion(),_q=new Quaternion(),_g=new Vector3(),_f=new Vector3(),_t=new Vector3(),_e=new Vector3(),BACK=['Spine','Spine1','Spine2'];
/** Half the width between the palms, how high and how far before the breast. */
export const bothHands={coals:{wide:.112,up:-.17,out:.34},lump:{wide:.088,up:-.26,out:.25},oil:{wide:.140,up:-.21,out:.29}};
export function carryBoth(pose,mesh,carry){
  const k=bothHands[mesh.userData.load]??bothHands.coals,turn=carry?.turn??0,bow=carry?.bow??0;
  // His shoulders go round, his eyes stay more or less on the way.
  if(turn){for(const n of BACK)pose.bend(n,Y,-.30*turn);pose.bend('Neck',Y,.24*turn);pose.bend('Head',Y,.34*turn)}
  if(bow){for(const n of BACK)pose.bend(n,X,.11*bow);pose.bend('Neck',X,.16*bow);pose.bend('Head',X,.20*bow)}
  const b=pose.list[pose.at.Spine2];_q.copy(pose.Q('Spine2')).multiply(_i.copy(b.Q0).invert());const at=pose.P('Spine2');
  for(const [side,s] of SIDES){
    _g.set(s*k.wide,k.up+.05*bow,k.out-.05*Math.abs(turn)).applyQuaternion(_q).add(at);
    pose.reach(side,_g,{elbow:_e.set(s*.55,-.85,-.25).applyQuaternion(_q),fingers:_f.set(-s*.18,-.28,1).applyQuaternion(_q),thumb:_t.set(s*.05,1,.25).applyQuaternion(_q)});pose.grip(side,.26);
  }
  // It hangs level between the hands, however he bends.
  pose.hold('L',_g);pose.hold('R',_f);mesh.position.copy(_g).add(_f).multiplyScalar(.5);_g.sub(_f);
  mesh.quaternion.setFromAxisAngle(Y,Math.atan2(-_g.z,_g.x));
}
const SIDES=[['L',1],['R',-1]];
