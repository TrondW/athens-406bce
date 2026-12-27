// Each pass evaluates all four fingers together. Measure the resting-space
// joint offsets along world up in the current wrist frame, in metres.
import {Quaternion,Vector3} from 'three';
import {bend,within} from '../living/hands.js';
const up=new Vector3(),inverse=new Quaternion(),turns=new Float64Array(60);
const low=new Float32Array(4),high=new Float32Array(4),start=new Float32Array(21);
const point=new Vector3(),lever=new Vector3(),axis=new Vector3(),vertical=new Vector3(0,1,0);
export function seatPads(pose,side,h,s){
  const hand=pose.list[pose.at[side+'_Hand']];
  const load=h.load;h.load=0;
  if(!load)return;
  inverse.copy(hand.Q).invert().premultiply(hand.Q0);
  up.set(0,1,0).applyQuaternion(inverse);
  let delta=hand.P.y-h.seat;
  const X=h.places;
  const height=i=>delta+up.x*X[i]+up.y*X[i+1]+up.z*X[i+2];
  start.set(s);
  // At maximum wrist extension let the elbow yield instead of driving
  // the straightened fingers through the stone. Keep bone lengths fixed.
  for(let i=0;i<4;i++)s.set([-9,2,1],4*i+1);
  s[17]=Math.min(s[17],10);s[19]=Math.min(s[19],6);s[20]=Math.min(s[20],4);
  bend(h.model,s,turns,X,true);
  // At the catch the hand sometimes stops a little high. Measure with
  // slightly flexed fingers before lowering the forearm. Never chase a
  // rising hand through the transfer to the next hold.
  let allowance=.085;
  if(h.catch){
    const d=Math.min(height(48),height(51),height(54),height(57))-.009;
    if(d>.002){
      point.fromArray(X,51).applyQuaternion(inverse.invert()).add(hand.P);
      const joint=side+'_Forearm';
      lever.copy(point).sub(pose.P(joint));axis.crossVectors(lever,vertical);
      const arm=axis.length();
      if(arm>.025)pose.bend(joint,axis.normalize(),-Math.min(.071,d/arm)*load*h.catch);
      inverse.copy(hand.Q).invert().premultiply(hand.Q0);
      up.set(0,1,0).applyQuaternion(inverse);delta=hand.P.y-h.seat;
    }
  }
  for(let n=0;n<2;n++){
    let deepest=0,index=0;
    for(let i=0;i<60;i+=3){
      const d=height(i)-(i>=45?.006:.008);
      if(d<deepest){deepest=d;index=i}
    }
    if(deepest>-.001)break;
    point.fromArray(X,index).applyQuaternion(inverse.invert()).add(hand.P);
    const joint=side+'_Forearm';
    lever.copy(point).sub(pose.P(joint));axis.crossVectors(lever,vertical);
    const arm=axis.length();if(arm<.025)break;
    const correction=Math.min(allowance,-deepest/arm)*load;
    pose.bend(joint,axis.normalize(),correction);
    allowance-=correction;
    inverse.copy(hand.Q).invert().premultiply(hand.Q0);
    up.set(0,1,0).applyQuaternion(inverse);delta=hand.P.y-h.seat;
  }
  // This is a flat bearing surface. An unloaded finger cannot hook
  // down looking for stone when the heel of the palm is in the air.
  low.fill(-11);high.fill(16);
  for(let pass=0;pass<8;pass++){
    for(let i=0;i<4;i++){
      const k=i*4,angle=(low[i]+high[i])*.5;
      s[k+1]=angle;s[k+2]=Math.max(2,angle*.54);s[k+3]=Math.max(1,angle*.26);
    }
    bend(h.model,s,turns,X,true);
    for(let i=0;i<4;i++){
      const k=9*(i+1),gap=Math.min(height(k+3)-.008,height(k+6)-.007,height(48+i*3)-.006);
      if(gap>0)low[i]=s[i*4+1];else high[i]=s[i*4+1];
    }
  }
  for(let i=0;i<21;i++)s[i]=start[i]+(s[i]-start[i])*load;
  within(s);
}
