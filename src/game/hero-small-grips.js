// The last shoulder and garment corrections can force a hand off its
// wrist stop. Give that displacement back to the elbow with the centre
// of the grip fixed. The props are placed after this pass.
import {Vector3,Quaternion} from 'three';
import {pinched} from './hero-props.js';
import {smooth} from './hero-gait.js';
const at=new Vector3(),goal=new Vector3(),hold=new Vector3(),pole=new Vector3(),q=new Quaternion();
const dir=new Vector3(),thumb=new Vector3();
const sides=[['L',1],['R',-1]];
const moves=new Set(['drink','take','pickup','fetch','push','knock','pay']);
export function smallGrips(h){
  const g=h.gesture;
  if(!h.embodied||!moves.has(g?.name)||h.vault||h.held||h.doorReach||h.swim.on)return;
  const p=h.motion.pose,t=g.t;
  const cup=g.name==='drink'?smooth(t,.46,.88)*(1-smooth(t,3.04,3.34)):0;
  for(const [side,sign] of sides){
    const wrist=side+'_Hand',fore=side+'_Forearm',arm=side+'_UpperArm';
    const load=g.name==='push'?.16:.65-.31*cup;
    p.hold(side,at);
    if(cup){
      const lift=smooth(t,1.28,2.10);
      // Lift the heels of the palms together. The fingers point along
      // the flow, the thumbs lie outside the hollow of the bowl.
      const tilt=-.28+.83*lift+.26*smooth(t,2.22,2.92);
      at.x+=sign*.001*cup;
      dir.set(sign*.043,Math.sin(tilt),Math.cos(tilt));
      const roll=.52-.15*lift-.038*smooth(t,1.54,1.73)*(1-smooth(t,1.81,2.07));thumb.set(sign,roll*Math.cos(tilt),-roll*Math.sin(tilt));
      pole.set(sign*.13,-.86,-.62);
      p.reach(side,at,{elbow:pole,fingers:dir,thumb,turn:cup,brace:.37*cup,seedGrip:true});
      const hand=p[side+'hand'];
      for(let j=0;j<4;j++){
        const i=j*4;
        hand.want[i]+=(-9+5.6*j-hand.want[i])*cup;
        hand.want[i+1]+=(7-.9*j)*cup;
        hand.want[i+2]+=3*cup;
      }
    }
    pole.subVectors(p.P(fore),p.P(arm));
    for(let i=0;i<3;i++){
      p.spare(side,load*g.w);
      goal.copy(p.P(wrist)).add(at).sub(p.hold(side,hold));
      if(goal.distanceToSquared(p.P(wrist))<1e-9)break;
      q.copy(p.Q(wrist));
      p.limb(arm,fore,wrist,goal,pole);
      p.setQ(wrist,q);
    }
    p.spare(side,load*g.w);p.share(side);
  }
  if((g.name==='take'||g.name==='pickup')&&!h.motion.goal&&(!h.motion.what||h.motion.what==='bit')){
    scoop(p,t);
    if(g.piece&&t>1.94&&t<3.56)stow(h,p,t);
  }
}

// Meet along the whole little finger, not just at the very tips.
// Measure the actual settled knuckles and pad in the current hand frame.
const base=new Vector3(),edge=new Vector3(),aim=new Vector3(),mid=new Vector3();
const frame=new Quaternion(),turn=new Quaternion();
export function cupEdges(h){
  const g=h.gesture;
  if(g?.name!=='drink'||!h.embodied||h.held||h.vault||h.swim.on)return;
  const k=smooth(g.t,.42,.82)*(1-smooth(g.t,3,3.27));
  if(!k)return;
  const p=h.motion.pose;
  mid.copy(p.hold('L',at)).lerp(p.hold('R',goal),.5);
  for(const [side,sign] of sides){
    const wrist=side+'_Hand',fore=side+'_Forearm',arm=side+'_UpperArm';
    const hand=p.list[p.at[wrist]],pts=p[side+'hand'].places;
    frame.copy(hand.Q0).invert().premultiply(hand.Q);
    base.fromArray(pts,36).applyQuaternion(frame);
    edge.fromArray(pts,57).applyQuaternion(frame).sub(base);
    aim.copy(edge);aim.x=-sign*.0031;
    turn.setFromUnitVectors(edge.normalize(),aim.normalize());
    turn.slerp(identity,1-k);
    q.copy(hand.Q).premultiply(turn);
    base.applyQuaternion(turn);
    goal.copy(hand.P);
    goal.x+=(mid.x+sign*.00765-base.x-goal.x)*k;
    pole.subVectors(p.P(fore),p.P(arm));
    p.limb(arm,fore,wrist,goal,pole);
    p.setQ(wrist,q);p.share(side);
  }
}
const identity=new Quaternion();

// Pick up a loose knucklebone. Fold the three free fingers before the
// pinch descends. Roll onto the side of the index so both pads arrive
// together instead of letting the ring finger take the weight.
const lateral=new Vector3(1,0,0);
function scoop(p,t){
  const u=smooth(t,.34,.89)*(1-smooth(t,1.20,1.84));
  const fingers=p.Rhand.want;
  for(let j=1;j<4;j++){
    const i=4*j;
    const c=smooth(t,.42,.83)*(1-smooth(t,1.24,1.75));
    fingers[i+1]+=(66+2*j-fingers[i+1])*c;
    fingers[i+2]+=(79+3*j-fingers[i+2])*c;
    fingers[i+3]+=(42+4*j-fingers[i+3])*c;
  }
  if(u<=0)return;
  const wrist=p.P('R_Hand');
  p.hold('R',at);
  pole.subVectors(p.P('R_Forearm'),p.P('R_UpperArm'));
  p.bend('R_Hand',lateral,.57*u);
  q.copy(p.Q('R_Hand'));
  goal.copy(wrist).add(at).sub(p.hold('R',hold));
  goal.y+=.018*u-.031*smooth(t,.87,1.04)*(1-smooth(t,1.19,1.47));
  p.limb('R_UpperArm','R_Forearm','R_Hand',goal,pole);
  p.setQ('R_Hand',q);p.spare('R',.35);p.share('R');
}


// The mouth moves with the strap. Keep the actual piece above it
// while the left hand steadies the bag, then clear the flap on exit.
function stow(h,p,t){
  const bag=h.body.root.getObjectByName('hero-bag');
  if(!bag?.visible)return;
  const tab=bag.userData.coverTab;
  if(tab){
    const grip=smooth(t,1.94,2.22)*(1-smooth(t,3.29,3.55));
    at.copy(tab).applyQuaternion(bag.quaternion).add(bag.position);
    at.x+=.024;at.z+=.005;
    at.lerp(p.hold('L',hold),1-grip);
    pole.set(.94,-.48,-.32);
    dir.set(-.46,.05,.89);thumb.set(.68,.66,.28);
    p.reach('L',at,{elbow:pole,fingers:dir,thumb,turn:grip,brace:.43*grip,seedGrip:true});
    const close=smooth(t,2.09,2.30)*(1-smooth(t,3.29,3.46));
    for(let j=0;j<4;j++){
      const i=j*4;
      const a=p.Lhand.want;
      a[i+1]+=(48-a[i+1])*close;
      a[i+2]+=(66-a[i+2])*close;
      a[i+3]+=(31-a[i+3])*close;
    }
    p.share('L');
  }
  if(t<=2.08||t>=3.19)return;
  const k=smooth(t,2.08,2.58)*(1-smooth(t,2.96,3.19));
  const down=smooth(t,2.52,2.84)*(1-smooth(t,2.88,3.14));
  const wrist=p.P('R_Hand');
  pole.subVectors(p.P('R_Forearm'),p.P('R_UpperArm'));
  at.copy(bag.position);
  at.y+=.148-.092*down;
  at.z+=.111-.029*down;
  at.x-=.015;
  at.lerp(pinched(p,'R','bit',hold),1-k);
  for(let i=0;i<3;i++){
    goal.copy(at).sub(pinched(p,'R','bit',hold)).add(wrist);
    q.copy(p.Q('R_Hand'));
    p.limb('R_UpperArm','R_Forearm','R_Hand',goal,pole);
    p.setQ('R_Hand',q);p.spare('R',.42);
  }
  p.share('R');
}
