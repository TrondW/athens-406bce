// How a gesture is made, whatever it is for. The eyes are there first, then the head;
// the weight goes before the hand; the hand goes on an arc, the elbow leads it and the
// wrist comes last; what it holds it reaches; and it comes home slower than it went.
//
//   perform(seconds, act, {…}) → {time, draw(pose, u, w, motion)} for hero-gestures.js
//   act(c): c.p pose, c.m motion, c.t seconds since it began, c.w how much of it shows, c.goal a point he
//   was told of (motion.goal, see aimAt) in the body's own space, or null
//   look(c, on, yaw, pitch, tilt)   head and neck
//   trunk(c, {bow, turn, side})     bends from the breastbone down, without the legs
//   hand(c, 'R', keys)              the way of a hand, see below
//   thing(c, 'R', 'coin')          that lies in this hand in this picture (hero-props.js)
//   bag(c, on)                      the bag is drawn round from the hip to where both hands reach it (hero-jolt.js)
//   stoop(c, {down, fore, side, bow, turn, heel})   hips anywhere, the feet stay where they are
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {ankleAt,clamp} from './hero-gait.js';
import {reachClear} from './hero-clear.js';
import {GRIPS} from './hero-pinch.js';
import {SHAPES,mix as blend} from '../living/hands.js';
const {X,Y,Z}=axes,V=()=>new Vector3(),Q=()=>new Quaternion();
const q3=Q(),q4=Q(),_l=V(),_m=V(),_o=V();
const q=Q(),q2=Q(),_a=V(),_b=V(),_c=V(),_d=V(),_e=V(),_f=V(),_k=V(),_h=V(),_n=V(),_x=V(),_y=V(),_g=V();

/** From standing still to standing still, as hands and hips go. */
export const go=(t,a,b)=>{const x=b>a?clamp((t-a)/(b-a)):t>=b?1:0;return x*x*x*(x*(6*x-15)+10)};
/** There between a and b, back between c and d. */
export const hold=(t,a,b,c,d)=>go(t,a,b)*(1-go(t,c,d));
/** Up and down once between a and b. */
export const beat=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a))**2;

export function perform(time,act,more={}){
  const s={u:9,clock:0,m:null,arms:{}};
  return {time,act,...more,draw(p,u,w,m){
    if(u<s.u||s.m!==m){s.clock=u;s.m=m;s.cut=false;s.arms={}}
    // Called off: he stays as he was and lets it go, he does not run through the rest of it.
    else if((u-s.u)*time>.2)s.cut=true;
    s.u=u;if(!s.cut)s.clock=u;
    let goal=null;const g=m?.goal;if(g&&m.toLocal)goal=m.toLocal(g,_g);
    // down: the second where its hand begins to go away. Told to let go (m.letsGo, 0 to 1), the hand takes that way, from wherever it is.
    const t=s.clock*time,down=more.down;act({p,m,t,at:down&&m?.letsGo!=null&&t<time?Math.max(t,down+(time-down)*m.letsGo):t,w,T:time,goal,what:m?.thing??null,s});
  }};
}
/** Where a point of the resting body is now, if it belongs to this joint. */
export function on(p,joint,x,y,z,out){const b=p.list[p.at[joint]];return out.set(x,y,z).sub(b.P0).applyQuaternion(q.copy(b.Q).multiply(q2.copy(b.Q0).invert())).add(b.P)}
const turned=(p,joint,a,out)=>{const b=p.list[p.at[joint]];return out.set(a[0],a[1],a[2]).applyQuaternion(q.copy(b.Q).multiply(q2.copy(b.Q0).invert()))};

/** The same with the other hand: everything he does by it is seen in a mirror. */
export const mirrored=g=>({...g,...perform(g.time,c=>{c.flip=true;g.act(c)},{down:g.down})});
const other=s=>s==='L'?'R':s==='R'?'L':s,across=n=>n?.replace(/^([LR])_/,(_,s)=>other(s)+'_'),neg=a=>a&&[-a[0],a[1],a[2]];
const mirror=K=>{const f=v=>typeof v==='function'?(t,c)=>neg(v(t,c)):neg(v);return {...K,on:across(K.on),...(K.at&&{at:f(K.at)}),...(K.f&&{f:f(K.f)}),...(K.k&&{k:f(K.k)}),...(K.e&&{e:neg(K.e)}),...(K.arc&&{arc:neg(K.arc)})}};

export function look(c,yaw,pitch=0,tilt=0){
  const {p,w}=c;if(c.flip){yaw=-yaw;tilt=-tilt}if(yaw){p.bend('Neck',Y,yaw*.42*w);p.bend('Head',Y,yaw*.58*w)}if(pitch){p.bend('Neck',_x.copy(X).applyAxisAngle(Y,yaw),pitch*.42*w);p.bend('Head',_x,pitch*.58*w)}if(tilt)p.bend('Head',Z,tilt*w);
}
// However the trunk bends, his arms go on hanging from the shoulders; they do not stick out behind him or to the side.
const _arms=[Q(),Q()],HANGS=.88;
const hanging=p=>{_arms[0].copy(p.Q('L_UpperArm'));_arms[1].copy(p.Q('R_UpperArm'))};
const hangs=(p,turn=0)=>{q3.setFromAxisAngle(Y,turn);for(const [i,n] of [[0,'L_UpperArm'],[1,'R_UpperArm']]){q4.copy(_arms[i]).premultiply(q3);p.setQ(n,q2.copy(p.Q(n)).slerp(q4,HANGS))}};
export function trunk(c,{bow=0,turn=0,side=0}){
  const {p,w}=c;if(c.flip){turn=-turn;side=-side}hanging(p);for(const [n,k] of [['Spine1',.55],['Spine2',.45]]){if(bow)p.bend(n,X,bow*k*w);if(turn)p.bend(n,Y,turn*k*w);if(side)p.bend(n,Z,side*k*w)}
  hangs(p,turn*w);
}
/** side: L, R, or both. */
export function thing(c,side,name){if(c.flip)side=other(side);if(name&&c.w>.35)(c.p.things??={})[side]=name}
export function bag(c,on){const p=c.p;p.bag=Math.max(p.bag??0,on*c.w)}
export function shoulder(c,side,up){if(c.flip)side=other(side);c.p.bend(side+'_Clavicle',Z,(side==='L'?1:-1)*up*c.w)}
/**
 * keys: [{t, …}, …] in the order of time. A key without `at` is the hand as it hangs. Else
 *   at    [x,y,z] on the resting body, or (t, c) => [x,y,z]; on: the joint it belongs to ('Spine2'), or 'body' for the floor under him
 *   tip   the point is where the finger tips touch, not the middle of the palm
 *   pads  the name of a thing (hero-pinch.js): the point is where that lies between finger and thumb
 *   f, k  where the fingers point and where the thumb side lies, in the same axes
 *   g     how the hand is held: a number, a shape of hands.js, a thing of hero-pinch.js, 'cupped' or 'bowl'; e: where the elbow goes; arc: [x,y,z] how far the way there is bowed out
 */
export function hand(c,side,keys){
  if(c.flip){side=other(side);keys=keys.map(mirror)}
  const {p,w}=c,t=c.at??c.t,sign=side==='L'?1:-1;if(w<=.001||t<=keys[0].t&&!keys[0].at||t>=keys.at(-1).t&&!keys.at(-1).at)return;
  let i=0;while(i<keys.length-2&&t>=keys[i+1].t)i++;
  const A=keys[i],B=keys[i+1],s=go(t,A.t,B.t),late=go(t,A.t+.10*(B.t-A.t),B.t+(B.at?0:0)),home=p.hold(side,_h);
  const where=(K,out)=>{
    if(!K.at)return out.copy(home);const a=typeof K.at==='function'?K.at(t,c):K.at,j=K.on??'Spine2';
    if(j==='body')out.set(a[0],a[1],a[2]);else on(p,j,a[0],a[1],a[2],out);
    if(K.tip&&K.f){dir(K,'f',_x);dir(K,'k',_y);_n.copy(_x).cross(_y).normalize().multiplyScalar(sign);out.addScaledVector(_x.normalize(),-.086).addScaledVector(_n,-.012)}
    if(K.pads){const [a,b,d]=GRIPS[K.pads].at;dir(K,'f',_x);_x.normalize();dir(K,'k',_y);_y.addScaledVector(_x,-_y.dot(_x)).normalize();_n.copy(_x).cross(_y).multiplyScalar(sign);out.addScaledVector(_y,-a).addScaledVector(_n,-b).addScaledVector(_x,-d)}
    return out;
  };
  const dir=(K,n,out)=>{const j=K.on??'Spine2',a=typeof K[n]==='function'?K[n](t,c):K[n];return j==='body'?out.set(...a):turned(p,j,a,out)};
  where(A,_a);where(B,_b);_a.lerp(_b,s);
  const arc=B.arc??(A.at&&B.at?null:[sign*.05,0,.05]);if(arc)turned(p,'Spine2',arc,_b),_a.addScaledVector(_b,Math.sin(Math.PI*s));
  _a.sub(home).multiplyScalar(w).add(home);
  // What stands on the ground does not come to him: where the arm is too short he leans over, turns the shoulder in and gives in the knees.
  const far=(A.on==='body'?1-s:0)+(B.on==='body'?s:0);if(far>.01)lean(c,side,_a,far);
  const face=((A.on==='Head'?1-s:0)+(B.on==='Head'?s:0))*w;if(face>(p.toFace??0))p.toFace=face;
  const share=((A.at?1-s:0)+(B.at?s:0))*w,F=A.f?A:B,G=B.f?B:A;
  // Whose movements the hand goes with afterwards: the ground's, his own breast's or his head's (hero-clear.js, handsStay).
  {const of=j=>((A.at?(A.on??'Spine2')===j?1-s:0:0)+(B.at?(B.on??'Spine2')===j?s:0:0)),h=p[side+'hand'],still=of('body');h.faces=of('Head');h.rides=Math.max(0,1-still-h.faces)}
  // The elbow leaves from where it is, or the arm would jump at the first picture.
  const S=p.P(side+'_UpperArm'),elbow=_e.copy(p.P(side+'_Forearm')).sub(S);_d.copy(p.P(side+'_Hand')).sub(S).normalize();elbow.addScaledVector(_d,-elbow.dot(_d));if(elbow.lengthSq()<1e-6)elbow.set(sign*.6,-.8,-.3);elbow.normalize();
  let eA=null;for(let j=i;j>=0&&!eA;j--)eA=keys[j].e??null;const eB=B.e??eA??[sign*.57,-.77,-.29];eA??=eB;turned(p,'Spine2',eA,_c);turned(p,'Spine2',eB,_d);_c.lerp(_d,s);elbow.lerp(_c,share);
  if(F.f){
    dir(F,'f',_f);dir(G,'f',_x);_f.normalize().lerp(_x.normalize(),late);dir(F,'k',_k);dir(G,'k',_x);_k.normalize().lerp(_x.normalize(),late);
    const turn=((A.at?1-late:0)+(B.at?late:0))*w;reachClear(p,side,_a,{elbow,fingers:_f,thumb:_k,turn},c.s?.arms,c.t);
  }else reachClear(p,side,_a,{elbow,turn:share},c.s?.arms,c.t);
  const pick=g=>typeof g==='function'?g(t):g,grip=pick(s>.62?B.g??(B.at?A.g:null):A.g??(s>.25?B.g:null));if(grip!==null&&grip!==undefined&&w>.3)held(p,side,grip);
  // A hand that is led somewhere is not free, whether it holds anything or not (hero-gear.js swings a free one round the bag).
  else if(share>.05&&!p[side+'hand'].asked)p.grip(side,.30);
}
const OWN={cupped:blend(SHAPES.slack,SHAPES.hollow,.30),bowl:Float32Array.from([1,24,26,14,0,25,27,14,-1,26,28,14,-2,28,28,14,20,22,20,12,14])};OWN.cupped.set([1,0,-2,-5].flatMap((a,i)=>[a,...OWN.cupped.slice(4*i+1,4*i+4)]));
function held(p,side,g){const own=GRIPS[g]?.s??OWN[g];if(own){const h=p[side+'hand'];h.want.set(own);h.asked=true}else if(typeof g==='object')p.clasp(side,g.r);else p.grip(side,g)}
const ARM=.575; // m from the shoulder to the middle of the hand, nearly straight
function lean(c,side,P,k){
  const {p,w}=c,S=_l.copy(p.P(side+'_UpperArm')),x=S.distanceTo(P)-ARM;if(x<-.05)return;
  const over=Math.min(.24,(x+Math.sqrt(x*x+3e-4))/2)*k;if(over<5e-4)return;
  const B=p.P('Spine1'),u=_m.copy(S).sub(B),n=_n.copy(u).cross(_o.copy(P).sub(S).normalize()),l=n.length();if(l<.04)return;
  // How much the shoulder gains by a small turn about this axis, seen along the arm.
  hanging(p);q3.setFromAxisAngle(n.divideScalar(l),Math.min(.55,over/l));p.turn('Spine1',q4.identity().slerp(q3,.6*Math.min(1,w*1.5)));p.turn('Spine2',q4.identity().slerp(q3,.5*Math.min(1,w*1.5)));hangs(p);
}
/**
 * The hips go down and about, the soles stay where they are: a heel comes up when the ankle can bend no
 * further, or when it is told to. bow: how far he leans over, from the hips.
 */
export function stoop(c,{down=0,fore=0,side=0,bow=0,turn=0,roll=0,heel=null}){
  const {p,m,w}=c;if(c.flip){side=-side;turn=-turn;roll=-roll;heel=heel&&{L:heel.R,R:heel.L}}if(w<.001||Math.abs(down)+Math.abs(fore)+Math.abs(side)+Math.abs(bow)+Math.abs(turn)+Math.abs(roll)<1e-4)return;
  const feet=['L','R'].map((s,i)=>{const f=m?.feet?.[i],o=_feet[i];o.P.copy(p.P(s+'_Foot'));o.Q.copy(p.Q(s+'_Foot'));o.psi=f?.psi??0;o.a=clamp(f?.pitch??0,-1.2,.3);return o});
  p.move('Pelvis',_a.copy(p.P('Pelvis')).add(_b.set(side*w,-down*w,fore*w)));
  hanging(p);if(turn)p.bend('Pelvis',Y,turn*.5*w);if(roll)p.bend('Pelvis',Z,roll*w);if(bow){p.bend('Pelvis',X,bow*.62*w);p.bend('Spine1',X,bow*.22*w);p.bend('Spine2',X,bow*.16*w)}if(turn){p.bend('Spine1',Y,turn*.25*w);p.bend('Spine2',Y,turn*.25*w)}
  hangs(p,turn*w);
  for(const [i,s] of [[0,'L'],[1,'R']]){
    const o=feet[i],sn=Math.sin(o.psi),cs=Math.cos(o.psi),sign=i?-1:1;let a=(heel?.[s]??0)*w;
    for(let n=0;n<3;n++){
      // About the ball of the foot: the ankle rises and comes forward.
      ankleAt(0,_at0,0);ankleAt(-a,_at1,0);_a.set(o.P.x+sn*(_at1[0]-_at0[0]),o.P.y+_at1[1]-_at0[1],o.P.z+cs*(_at1[0]-_at0[0]));
      p.limb(s+'_Thigh',s+'_Calf',s+'_Foot',_a,_x.set(sn*.8+sign*.16,0,cs).normalize());
      _b.copy(p.P(s+'_Calf')).sub(p.P(s+'_Foot'));const lean=Math.atan2(_b.x*sn+_b.z*cs,_b.y)-a,over=lean-.56;if(over<.01)break;a=Math.min(1.05,a+over*.75);
    }
    _x.set(cs,0,-sn);p.setQ(s+'_Foot',q.setFromAxisAngle(_x,a).multiply(o.Q));if(a>.01)p.bend(s+'_Toe0',_x,-a);
  }
}
const _feet=[0,1].map(()=>({P:V(),Q:Q(),psi:0,a:0})),_at0=[0,0],_at1=[0,0];
/**
 * Tells him what the next gesture is meant for: a point in the city. It is forgotten when the gesture is over.
 * what: a thing of hero-props.js that he then has in his hand; taken(): it has just left the place where it lay.
 */
export function aimAt(motion,point,{what=null,taken=null}={}){if(!motion)return;motion.goal=point?{x:point.x,y:point.y,z:point.z}:null;motion.thing=what;motion.taken=taken}
/** The hand has closed on it: whoever showed it lying there can put it out. */
export function took(c){const f=c.m?.taken;if(f&&c.w>.35){c.m.taken=null;f()}}
