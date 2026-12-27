// What he carries in both hands before him: a pot of live coals, a lump of clay, a
// jar of oil.
// It is drawn over whatever his legs are doing. `carry` (hero.bending) bends him
// round it: turn -1 to 1, his back to his right or left; bow 0 to 1, his face
// down to it. The weight before him sends his shoulders back and pulls them down, and
// his arms take up the half of every step, so that what he carries rides more quietly than he does.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
const {X,Y,Z}=axes,_i=new Quaternion(),_q=new Quaternion(),_g=new Vector3(),_f=new Vector3(),_t=new Vector3(),_e=new Vector3(),_a=new Vector3(),_w=new Vector3(),_h=new Vector3(),BACK=['Spine','Spine1','Spine2'];
// Two-handed loads. The lower the grip and the wider the belly, the
// sooner it must clear the knees. Keep liquids close to the ribs and
// leave room in front of the tunic for the bowl of live coals.
export const loads={
  pot:{rise:1.55,clear:.069,absorb:.58,up:.024,inward:.012},
  oil:{rise:1.32,clear:.093,absorb:.72,up:.016,inward:.010},
  hydria:{rise:2.05,clear:.062,absorb:.76,up:.023,inward:0},
  lump:{rise:1.58,clear:.069,absorb:.55,up:.015,inward:.008},
  coals:{rise:1.55,clear:.080,absorb:.72,up:.018,inward:0},
};
/** Half the width between the palms, how high and how far before the breast. */
export const bothHands={coals:{wide:.112,up:-.17,out:.34,heavy:.35},lump:{wide:.088,up:-.26,out:.25,heavy:.6},oil:{wide:.140,up:-.21,out:.29,heavy:1}};
/**
 * rise: 0 it still stands at `from` (its middle, in the body's own space), 1 it is before the breast; arms: 0 they hang, 1 both palms are on it;
 * holds: false while it stands where it is and the hands are on their way to it or from it.
 */
export function carryBoth(pose,mesh,carry,{rise=1,arms=1,from=null,holds=true}={}){
  const k=bothHands[mesh.userData.load]??bothHands.coals,turn=carry?.turn??0,bow=carry?.bow??0;
  const back=k.heavy*(1-.7*bow)*rise;pose.bend('Spine',X,-.045*back);pose.bend('Spine1',X,-.060*back);pose.bend('Spine2',X,-.035*back);pose.bend('Neck',X,.075*back);pose.bend('Head',X,.05*back);pose.bend('L_Clavicle',Z,-.05*back);pose.bend('R_Clavicle',Z,.05*back);
  // His shoulders go round, his eyes stay more or less on the way.
  if(turn){for(const n of BACK)pose.bend(n,Y,-.30*turn);pose.bend('Neck',Y,.24*turn);pose.bend('Head',Y,.34*turn)}
  if(bow){for(const n of BACK)pose.bend(n,X,.11*bow);pose.bend('Neck',X,.16*bow);pose.bend('Head',X,.20*bow)}
  const b=pose.list[pose.at.Spine2];_q.copy(pose.Q('Spine2')).multiply(_i.copy(b.Q0).invert());const at=_a.copy(pose.P('Spine2')),low=b.P0.y-.012-at.y;at.y+=.5*rise*Math.max(-.035,Math.min(.035,low));
  for(const [side,s] of SIDES){
    _g.set(s*k.wide,k.up+.05*bow,k.out-.05*Math.abs(turn)).applyQuaternion(_q).add(at);
    _e.set(s*.55,-.85,-.25).applyQuaternion(_q);_f.set(-s*.18,-.28,1).applyQuaternion(_q);_t.set(s*.05,1,.25).applyQuaternion(_q);
    if(rise<1&&from){
      // Close past the knees and the belly, not through them.
      _w.set(s*k.wide,GRAB,0).add(from);_g.lerpVectors(_w,_g,rise);_g.z+=.10*Math.sin(Math.PI*Math.min(1,rise*1.15));
      const u=1-rise;_f.lerp(_w.set(-s*.12,-.75,.65),u*.8);_t.lerp(_w.set(s*.05,.75,.75),u*.8);_e.lerp(_w.set(s*.85,-.35,-.4),u*.7);
    }
    let own=1;
    if(arms<1){
      const S=pose.P(side+'_UpperArm');_w.copy(pose.P(side+'_Forearm')).sub(S).normalize();_h.copy(pose.P(side+'_Hand')).sub(S).normalize();_w.addScaledVector(_h,-_w.dot(_h));if(_w.lengthSq()<1e-6)_w.set(s*.6,-.4,-.6);_e.normalize();_e.lerpVectors(_w.normalize(),_e,arms);
      pose.hold(side,_w);_g.lerpVectors(_w,_g,arms);_g.x+=s*.07*Math.sin(Math.PI*arms);own=arms;if(arms<.004)continue;
    }
    pose.reach(side,_g,{elbow:_e,fingers:_f,thumb:_t,turn:own});if(arms>.4)pose.grip(side,arms<.97&&!holds?.10:.26);
  }
  if(!holds){mesh.position.copy(from);mesh.quaternion.identity();return}
  // It hangs level between the hands, however he bends.
  pose.hold('L',_g);pose.hold('R',_f);mesh.position.copy(_g).add(_f).multiplyScalar(.5);if(rise<1&&from){
    // Taken hold of a little above its middle; and where his arms were a finger too short, it does not leap up to them.
    _w.copy(mesh.position);_w.y-=GRAB;const u=Math.min(1,rise/.35);_w.lerpVectors(from,_w,u*u*(3-2*u));mesh.position.lerpVectors(_w,mesh.position,rise*rise*(3-2*rise))}
  _g.sub(_f);
  mesh.quaternion.setFromAxisAngle(Y,Math.atan2(-_g.z,_g.x));
}
const GRAB=.055,SIDES=[['L',1],['R',-1]];
