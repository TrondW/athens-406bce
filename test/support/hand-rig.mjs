// Hands read as a doctor would: how far each joint of a finger bends, how the
// wrist lies on the forearm and how far the forearm is turned. Degrees, metres.
// Measured from the joints as they are drawn, not from what hands.js was asked for.
import {T} from './hero-rig.mjs';
const deg=180/Math.PI,V=(...a)=>new T.Vector3(...a);
/** rest(name): the resting matrix of a joint. Everything below is measured against that hand. */
export function handRest(rest){
  const out={};
  for(const s of ['L','R']){
    const at=k=>V().setFromMatrixPosition(rest(s+k)),wrist=at('_Hand'),elbow=at('_Forearm'),k=[1,2,3,4].map(f=>at('_Finger'+f));
    const along=k[1].clone().sub(wrist).normalize().add(k[2].clone().sub(wrist).normalize()).normalize(),across=k[0].clone().sub(k[3]);across.addScaledVector(along,-across.dot(along)).normalize();
    const palm=along.clone().cross(across).multiplyScalar(s==='L'?1:-1).normalize(),fingers=[];
    for(let f=0;f<5;f++){const p=['','1','2'].map(e=>at(`_Finger${f}${e}`));// The skeleton has no finger tip. At rest a finger goes on bending as it began.
      const a=p[1].clone().sub(p[0]).normalize(),b=p[2].clone().sub(p[1]).normalize();if(f)b.addScaledVector(b.clone().sub(a),.8).normalize();p.push(p[2].clone().addScaledVector(b,p[2].distanceTo(p[1])*(f?.95:.9)));fingers.push(p)}
    out[s]={wrist,elbow,along,across,palm,fingers,fore:wrist.clone().sub(elbow).normalize()};
  }
  return out;
}
/** now(name): the matrix that carries the resting body to where this joint has it. fingers: knuckle, middle and end joint of thumb to little finger; joints in the body's space. */
export function readHand(side,H,now){
  const h=H[side],hand=now(side+'_Hand'),fore=now(side+'_Forearm'),turn=m=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m));
  const R=turn(hand),E=turn(fore),back=R.clone().invert();
  const fingers=h.fingers.map((p,f)=>{
    const m=['','1','2'].map(e=>now(`${side}_Finger${f}${e}`)),j=[0,1,2,3].map(i=>p[i].clone().applyMatrix4(m[Math.min(i,2)])),d=[1,2,3].map(i=>j[i].clone().sub(j[i-1]).normalize().applyQuaternion(back));
    if(!f)return {joints:j,off:Math.atan2(d[0].dot(h.across),d[0].dot(h.along))*deg,front:Math.asin(d[0].dot(h.palm))*deg,bends:[d[0].angleTo(d[1])*deg,d[1].angleTo(d[2])*deg],dirs:d};
    // The knuckle towards the palm; middle and end about the hinge that this finger has in the hand.
    const up=Math.asin(d[0].dot(h.palm))*deg,first=d[0].dot(h.along)<0?180-up:up,flat=p[1].clone().sub(p[0]);flat.addScaledVector(h.palm,-flat.dot(h.palm)).normalize();
    const hinge=flat.cross(h.palm),bow=(a,b)=>Math.sign(a.clone().cross(b).dot(hinge)||1)*a.angleTo(b)*deg;
    return {joints:j,bends:[first,bow(d[0],d[1]),bow(d[1],d[2])],spread:Math.atan2(d[0].dot(h.across),d[0].dot(h.along))*deg,dirs:d};
  });
  const q=E.clone().invert().multiply(R),x=h.fore,tw=2*Math.atan2(q.x*x.x+q.y*x.y+q.z*x.z,q.w)*deg,twist=((tw%360)+540)%360-180;
  const f=h.fore.clone().applyQuaternion(E).applyQuaternion(back); // the forearm as the hand sees it
  return {fingers,wrist:{bent:Math.atan2(-f.dot(h.palm),f.dot(h.along))*deg,out:Math.asin(Math.max(-1,Math.min(1,f.dot(h.across))))*deg,twist}};
}
/** The skin of a thigh, seen along its bone: how thick it is, by height and by side. points: resting skin, xyz in a row; A, B: hip and knee. */
export function thighOf(points,A,B){
  const d=B.clone().sub(A),L=d.length();d.normalize();const z=V(0,0,1).addScaledVector(d,-d.z).normalize(),x=d.clone().cross(z),far=Array.from({length:10},()=>new Float32Array(12)),v=V();
  const place=p=>{v.copy(p).sub(A);const t=v.dot(d)/L,a=v.dot(x),b=v.dot(z);return {t,r:Math.hypot(a,b),k:Math.floor((Math.atan2(b,a)/Math.PI/2+1)*12)%12}};
  for(let i=0;i<points.length;i+=3){const s=place(V(points[i],points[i+1],points[i+2]));if(s.t<.12||s.t>=1||s.r>.16)continue;const n=Math.floor(s.t*10);far[n][s.k]=Math.max(far[n][s.k],s.r)}
  /** How deep a point of the resting space lies in it, less than 0 outside. */
  return p=>{const s=place(p);return s.t<.15||s.t>=1?-1:far[Math.floor(s.t*10)][s.k]-s.r};
}
