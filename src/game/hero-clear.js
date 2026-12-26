// Where his trunk and his skirt are, so that no arm goes through them. Both are slices of the
// tunic as he stands: half as wide, how deep before and behind, by height; each slice goes with the
// joint it hangs on. An arm is a thick line from the elbow to the wrist and on to the middle of the hand.
//
//   gap(pose, point, out) → metres to the cloth, below nought within it; out: the way straight out
//   inside(pose, side) → how deep forearm or hand are in him, m, and where: {deep, at, n}
//   clearArm(pose, side) → the same for an arm that only hangs there
//   handsStay(pose, turn) → turn() may bend his trunk as it likes, the hands that are led somewhere stay there
//   reachClear(pose, side, goal, how) → pose.reach(), and where the arm would go through him the elbow gives way, then the hand
import {Quaternion,Vector3} from 'three';
const V=()=>new Vector3(),q=new Quaternion(),q2=new Quaternion(),q3=new Quaternion(),l=V(),n=V(),a=V(),b=V(),c=V(),e=V();
//             height wide  fore  back
const SLICES=[[.64,.215,.186,.176],[.75,.213,.188,.163],[.90,.200,.187,.146],[1.00,.182,.178,.123],[1.05,.162,.170,.106],[1.10,.186,.190,.130],[1.15,.190,.184,.143],[1.20,.172,.174,.138],[1.30,.176,.156,.135],[1.40,.170,.136,.130],[1.46,.165,.104,.122],[1.52,.110,.060,.090]];
const slice=(y,k)=>{if(y<=SLICES[0][0])return SLICES[0][k];for(let i=1;i<SLICES.length;i++)if(y<SLICES[i][0]){const A=SLICES[i-1],B=SLICES[i];return A[k]+(B[k]-A[k])*(y-A[0])/(B[0]-A[0])}return SLICES.at(-1)[k]};
const JOINTS=[['Pelvis',.62,.985],['Spine',.985,1.165],['Spine1',1.165,1.30],['Spine2',1.30,1.52]];
const local=(pose,j,P,out)=>{const t=pose.list[pose.at[j]];return out.copy(P).sub(t.P).applyQuaternion(q.copy(t.Q).invert()).applyQuaternion(t.Q0).add(t.P0)};
export function gap(pose,P,out=null){
  let least=9;
  for(const [j,low,high] of JOINTS){
    local(pose,j,P,l);const y=l.y;if(y<low-.04||y>high+.04)continue;const h=Math.min(high,Math.max(low,y)),w=slice(h,1),d=slice(h,l.z>0?2:3),r=Math.hypot(l.x/w,l.z/d)||1e-4,R=Math.hypot(l.x,l.z);
    let g=(r-1)/r*R;const over=Math.max(low-y,y-high,0);if(g<0&&over>0)g=Math.max(g,g+over*3);if(g>=least)continue;least=g;
    if(out){n.set(l.x/(w*w),0,l.z/(d*d)).normalize();const t=pose.list[pose.at[j]];out.copy(n).applyQuaternion(q.copy(t.Q0).invert()).applyQuaternion(t.Q)}
  }
  return least;
}
/** Half as thick as the forearm at the elbow, at the wrist, and the hand. */
export const THICK=[.044,.028,.016];
const AT=[.12,.35,.6,.82,1,1.45,1.9];
export function inside(pose,side,out={deep:-9,at:0,n:V()}){
  out.deep=-9;const E=a.copy(pose.P(side+'_Forearm')),W=b.copy(pose.P(side+'_Hand')),H=pose.hold(side,c,-.0145);
  for(const t of AT){
    if(t<=1)e.copy(E).lerp(W,t);else e.copy(W).lerp(H,t-1);const thick=t<=1?THICK[0]+(THICK[1]-THICK[0])*t:THICK[2],d=thick-gap(pose,e,n2);if(d>out.deep){out.deep=d;out.at=t;out.n.copy(n2)}
  }
  return out;
}
// The elbow gives way so far, rad, and no further: it is not to fly up.
const first=V(),held=(p,o,most)=>{p.normalize();const a=Math.acos(Math.min(1,p.dot(o)));if(a>most)p.lerpVectors(o,p,Math.sin(most)/(Math.sin(a-most)+Math.sin(most))).normalize()};
const n2=V(),own=[new Quaternion(),new Quaternion(),new Quaternion()],pole=V(),to=V(),_r={deep:0,at:0,n:V()},ARM=['_UpperArm','_Forearm','_Hand'];
/**
 * The elbow on a spring. Where the arm swings past the line on which its elbow was to lie, that line turns over, and the
 * elbow would jump from one side to the other; here it comes round after it, and waits while the arm says nothing about where it belongs.
 * state: whatever lasts as long as the movement; clock: its seconds.
 */
export function eased(pose,side,goal,elbow,state,clock){
  const S=pose.P(side+'_UpperArm'),d=c.copy(goal).sub(S).normalize(),A=state[side]??={n:V(),w:0,t:-9,by:0,bw:0,go:V(),gw:V()},dt=clock-A.t;
  const flat=(v,out)=>{out.copy(v).addScaledVector(d,-v.dot(d));const k=out.length();if(k>1e-5)out.divideScalar(k);return k};
  if(!(dt>=0&&dt<.12)){e.copy(pose.P(side+'_Forearm')).sub(S);if(flat(e,A.n)<1e-4)flat(elbow,A.n);A.w=A.by=A.bw=0;A.go.set(0,0,0);A.gw.set(0,0,0);A.dt=0;A.fresh=true}else{flat(A.n,A.n);A.dt=dt;A.fresh=false}
  A.t=clock;const sure=flat(elbow,e)/(elbow.length()||1),off=Math.atan2(l.copy(A.n).cross(e).dot(d),A.n.dot(e)),K=20;
  for(let i=0,k=Math.max(1,Math.ceil(A.dt*120)),h=A.dt/k,o=off;i<k&&h>0;i++){A.w+=(K*K*o*Math.min(1,sure*2.2)-2*K*A.w)*h;A.w=Math.max(-7,Math.min(7,A.w));const s=A.w*h;o-=s;A.n.applyAxisAngle(d,s)}
  return A;
}
const spring=(A,k,v,want,dt,K)=>{for(let i=0,n=Math.max(1,Math.ceil(dt*120)),h=dt/n;i<n&&h>0;i++){A[v]+=(K*K*(want-A[k])-2*K*A[v])*h;A[k]+=A[v]*h}};
export function reachClear(pose,side,goal,how,state=null,clock=0){reached(pose,side,goal,how,state,clock);if(state)loosened(pose,side,state[side])}
function reached(pose,side,goal,how,state,clock){
  const A=state?eased(pose,side,goal,how.elbow,state,clock):null;if(A)how.elbow.copy(A.n);
  to.copy(goal);const near=gap(pose,to,n2),least=THICK[2]-.0145-.0135;if(near<least)to.addScaledVector(n2,least-near);
  ARM.forEach((j,i)=>own[i].copy(pose.list[pose.at[side+j]].q));const again=()=>{ARM.forEach((j,i)=>pose.list[pose.at[side+j]].q.copy(own[i]));pose.refresh(pose.at[side+'_UpperArm'])};
  pose.reach(side,to,how);let r=inside(pose,side,_r);first.copy(pole.copy(how.elbow).normalize());if(r.deep<.001&&!(A&&Math.abs(A.by)+Math.abs(A.bw)*.05+A.go.lengthSq()*1e3+A.gw.lengthSq()>1e-4))return;
  for(let i=0;i<7&&r.deep>=.001;i++){
    // The nearer to the elbow it is stuck, the more the elbow gives way; near the wrist the hand has to.
    const t=Math.min(1,r.at),S=pose.P(side+'_UpperArm'),x=e.copy(goal).sub(S),L=x.length(),free=Math.max(.05,Math.sqrt(Math.max(0,.29*.29-L*L/4)));
    pole.addScaledVector(r.n,Math.min(1.2,r.deep*1.25*(1.15-t)/free));held(pole,first,.9);to.addScaledVector(r.n,r.deep*(.10+.95*t*t));
    again();pose.reach(side,to,{...how,elbow:pole});r=inside(pose,side,_r);
  }
  if(!A||A.fresh)return;
  // What the guard adds comes and goes on a spring as well.
  const d=e.copy(goal).sub(pose.P(side+'_UpperArm')).normalize(),by=Math.atan2(l.copy(first).cross(pole).dot(d),first.dot(pole));to.sub(goal);
  spring(A,'by','bw',by,A.dt,34);for(const k of ['x','y','z']){tmp.k=A.go[k];tmp.v=A.gw[k];spring(tmp,'k','v',to[k],A.dt,34);A.go[k]=tmp.k;A.gw[k]=tmp.v}
  again();pole.copy(first).applyAxisAngle(e.copy(goal).sub(pose.P(side+'_UpperArm')).normalize(),A.by);to.copy(goal).add(A.go);pose.reach(side,to,{...how,elbow:pole});
}
const tmp={k:0,v:0};
/** An arm stretched to its end comes loose with a jerk: the elbow has to go far for the hand to come back a little. It bends on a spring until it is well bent. */
function loosened(pose,side,A){
  const S=pose.P(side+'_UpperArm'),E=pose.P(side+'_Forearm'),W=pose.P(side+'_Hand'),u=S.distanceTo(E),v=E.distanceTo(W),D=S.distanceTo(W),bend=Math.PI-Math.acos(Math.max(-1,Math.min(1,(u*u+v*v-D*D)/(2*u*v))));
  if(A.fresh||!(A.bend>=0)){A.bend=bend;A.bv=0;return}
  spring(A,'bend','bv',bend,A.dt,30);if(A.bend<.02){A.bend=.02;A.bv=Math.max(0,A.bv)}const k=Math.min(1,Math.max(0,(bend-.45)/.45)),b=A.bend+(bend-A.bend)*k*k*(3-2*k);if(Math.abs(b-bend)<.004)return;
  const far=Math.sqrt(u*u+v*v+2*u*v*Math.cos(b)),hand=q2.copy(pose.Q(side+'_Hand')),d=e.copy(W).sub(S).normalize();pole.copy(E).sub(S);pole.addScaledVector(d,-pole.dot(d));if(pole.lengthSq()<1e-7)pole.copy(first);
  pose.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',to.copy(S).addScaledVector(d,far),pole);pose.setQ(side+'_Hand',hand);
}
/**
 * Last of all, for an arm nobody led: where it hangs in him because the trunk has bent or turned under it, it gives way
 * the same way. The hand keeps the way it lies.
 */
export function clearArm(pose,side){
  let r=inside(pose,side,_r);if(r.deep<.003)return;const S=pose.P(side+'_UpperArm'),W=to.copy(pose.P(side+'_Hand')),x=e.copy(W).sub(S).normalize();pole.copy(pose.P(side+'_Forearm')).sub(S);pole.addScaledVector(x,-pole.dot(x));if(pole.lengthSq()<1e-6)pole.set(side==='L'?.6:-.6,-.2,-.6);first.copy(pole.normalize());
  const hand=q2.copy(pose.Q(side+'_Hand'));
  for(let i=0;i<6&&r.deep>=.003;i++){
    const t=Math.min(1,r.at),free=Math.max(.05,Math.sqrt(Math.max(0,.29*.29-e.copy(to).sub(S).lengthSq()/4)));pole.addScaledVector(r.n,Math.min(1.2,r.deep*1.25*(1.15-t)/free));held(pole,first,.75);to.addScaledVector(r.n,r.deep*(.15+.95*t*t));
    pose.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',to,pole);pose.setQ(side+'_Hand',hand);r=inside(pose,side,_r);
  }
}
/**
 * Whatever turns his trunk after his hands have been led somewhere (what goes on in his face does, hero-acting.js): a hand that is
 * at something outside him stays there and lies as it lay; one at his face goes with the head; one at his own clothes, like those
 * that hang, goes with the breast. Which it is hand() says (hero-perform.js: `rides`, `faces`, 0 to 1), and it is taken and let go softly (busy).
 */
const kept=[0,1].map(()=>({P:V(),E:V(),Q:new Quaternion(),by:0})),head={P:V(),Q:new Quaternion()};
export function handsStay(pose,turn){
  const H=pose.list[pose.at.Head];head.P.copy(H.P);head.Q.copy(H.Q);
  for(const [i,s] of [[0,'L'],[1,'R']]){const k=kept[i],h=pose[s+'hand'];k.by=h.asked?Math.min(h.busy,1-(h.rides??0)):0;k.face=h.faces??0;h.rides=h.faces=0;if(k.by>.004){k.P.copy(pose.P(s+'_Hand'));k.E.copy(pose.P(s+'_Forearm')).sub(pose.P(s+'_UpperArm'));k.Q.copy(pose.Q(s+'_Hand'))}}
  turn();
  for(const [i,s] of [[0,'L'],[1,'R']]){
    const k=kept[i],W=pose.P(s+'_Hand');if(!(k.by>.004))continue;
    if(k.face>.004){q2.copy(H.Q).multiply(q.copy(head.Q).invert());k.P.lerp(e.copy(k.P).sub(head.P).applyQuaternion(q2).add(H.P),k.face);k.Q.slerp(q2.multiply(k.Q),k.face)}
    if(W.distanceToSquared(k.P)<1e-8)continue;const S=pose.P(s+'_UpperArm');
    to.copy(W).lerp(k.P,k.by);e.copy(to).sub(S).normalize();pole.copy(pose.P(s+'_Forearm')).sub(S).lerp(k.E,k.by);pole.addScaledVector(e,-pole.dot(e));
    // An arm that was as good as straight says nothing about where its elbow goes when the shoulder comes nearer: out and back, as elbows do.
    const t=Math.max(0,1-pole.length()/.09),B=pose.list[pose.at.Spine2];pole.addScaledVector(n.set(s==='L'?.75:-.75,.05,-.60).applyQuaternion(q.copy(B.Q0).invert()).applyQuaternion(B.Q),.12*t*t*(3-2*t));
    k.Q.slerp(q3.copy(pose.Q(s+'_Hand')),1-k.by);pose.limb(s+'_UpperArm',s+'_Forearm',s+'_Hand',to,pole);pose.setQ(s+'_Hand',k.Q);
  }
}
