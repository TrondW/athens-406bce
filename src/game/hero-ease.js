// From one thing he does to the next, whole: hips, legs, trunk and arms. A gesture may end at any
// moment, down at the ground or with a hand at the back of the neck; the next picture then belongs
// to another movement. What was left of the old attitude is kept, with the speed it had, and goes like a spring that
// never swings over: the way games of today do it (inertialisation), but the feet stay where they stand
// and the legs are worked out anew under the hips.
//
//   new Ease(pose); after everything else is drawn: ease.on(dt, begins) → how far his hips are still below where they belong, m
import {Quaternion,Vector3} from 'three';
import {clamp} from './hero-gait.js';
const V=()=>new Vector3(),Q=()=>new Quaternion(),q=Q(),q2=Q(),v=V(),w=V(),pole=V();
const TRUNK=['Spine','Spine1','Spine2','Neck','Head'],ARM=['Clavicle','UpperArm','Forearm','Hand'],SIDES=['L','R'];
/** The most the head and a hand may be hurried by it, m/s. */
const HEAD=1.6,HAND=2.85,LEVER=[.62,.55,.27,.05];
/** So fast nobody turns his arm on purpose, rad/s. */
const LEAPS=15;
const turnOf=(q,out)=>{const s=q.w<0?-1:1,n=Math.hypot(q.x,q.y,q.z);if(n<1e-7)return out.set(0,0,0);return out.set(q.x,q.y,q.z).multiplyScalar(s*2*Math.atan2(n,s*q.w)/n)};
const about=(x,out)=>{const n=x.length();return n<1e-6?out.identity():out.setFromAxisAngle(w.copy(x).divideScalar(n),n)};

/** A turn, or a place, that is left over. x: how much, v: how fast it goes, was: as it was drawn, s: its speed. */
class Left{
  constructor(turns){this.turns=turns;this.x=V();this.v=V();this.s=V();this.was=turns?Q():V()}
  begin(now,h){
    if(this.turns)turnOf(q.copy(this.was).multiply(q2.copy(now).invert()),this.x);else this.x.copy(this.was).sub(now);
    this.x.addScaledVector(this.s,h);this.v.copy(this.s);
  }
  go(W,dt){const {x,v:u}=this,e=Math.exp(-W*dt);v.copy(u).addScaledVector(x,W);x.addScaledVector(v,dt).multiplyScalar(e);u.addScaledVector(v,-W*dt).multiplyScalar(e)}
  /** now is what was drawn in the end. */
  keep(now,h,known,most){
    if(known){if(this.turns)turnOf(q.copy(now).multiply(q2.copy(this.was).invert()),this.s);else this.s.copy(now).sub(this.was);this.s.divideScalar(h);if(this.s.length()>most)this.s.setLength(most)}else this.s.set(0,0,0);
    this.was.copy(now);
  }
}
export class Ease{
  constructor(pose){
    this.pose=pose;const at=n=>pose.at[n];this.trunk=TRUNK.map(n=>[at(n),new Left(true)]);this.arms=SIDES.map(s=>ARM.map(n=>[at(s+'_'+n),new Left(true)]));
    this.hipP=new Left(false);this.hipQ=new Left(true);this.legs=SIDES.map(s=>({s,P:new Left(false),Q:new Left(true),toe:at(s+'_Toe0'),T:new Left(true),goal:V(),flat:Q(),bent:Q(),pole:V()}));
    this.head=V();this.hands=[V(),V()];this.W={body:9,arm:[11,11]};this.known=false;this.step=0;
  }
  forget(){this.known=false;this.step=0}
  _all(f){f(this.hipP,0);f(this.hipQ,0);for(const [,l] of this.trunk)f(l,0);for(const l of this.legs){f(l.P,0);f(l.Q,0);f(l.T,0)}this.arms.forEach((a,i)=>{for(const [,l] of a)f(l,1+i)})}
  /** begins: something else is drawn from this picture on. */
  on(dt,begins){
    const {pose}=this,{list}=pose,h=Math.max(dt,1e-3),pelvis=list[pose.at.Pelvis];if(begins&&this.known)this.step=1;
    if(this.step){
      for(const l of this.legs){l.goal.copy(pose.P(l.s+'_Foot'));l.flat.copy(pose.Q(l.s+'_Foot'));l.bent.copy(list[l.toe].q);const A=pose.P(l.s+'_Thigh');l.pole.copy(pose.P(l.s+'_Calf')).sub(A);v.copy(l.goal).sub(A).normalize();l.pole.addScaledVector(v,-l.pole.dot(v)).normalize()}
      if(this.step===1){
        // The further head and hands are from where they belong, the more time they get.
        const far=this.head.distanceTo(pose.P('Head'));this.W.body=clamp(Math.E*HEAD/Math.max(far,.01),4.6,11);
        this.hipP.begin(pelvis.P,h);this.hipQ.begin(pelvis.Q,h);for(const [i,l] of this.trunk)l.begin(list[i].q,h);for(const a of this.arms)for(const [i,l] of a)l.begin(list[i].q,h);
        // A hand comes from the back of the neck by a longer way than the straight one. From high overhead upper arm and forearm fall together: slower.
        SIDES.forEach((s,i)=>{v.copy(this.hands[i]).sub(this.head).sub(w.copy(pose.P(s+'_Hand')).sub(pose.P('Head')));let far=v.length(),round=0;this.arms[i].forEach(([,l],j)=>{round+=l.x.length()*LEVER[j]});far=Math.max(far,.72*round);this.W.arm[i]=clamp(Math.E*HAND/Math.max(far,.01)*(1-.45*clamp((far-.8)/.35)),3.4,13)});
        for(const l of this.legs){l.P.begin(l.goal,h);l.Q.begin(l.flat,h);l.T.begin(l.bent,h)}
      }else{
        this._all((l,k)=>l.go(k?this.W.arm[k-1]:this.W.body,dt));
        // Where he is going has leapt itself, an arm turned over about its own length: that goes into what is left over, and not into his hand.
        for(const a of this.arms)if(a.some(([i,l])=>l.base&&2*Math.acos(Math.min(1,Math.abs(list[i].q.dot(l.base))))>LEAPS*h))for(const [i,l] of a)l.begin(list[i].q,h);
      }
      for(const a of this.arms)for(const [i,l] of a)(l.base??=Q()).copy(list[i].q);
      // ---- hips, then the legs under them, then what is above ----
      const P=v.copy(pelvis.P).add(this.hipP.x).clone();pelvis.q.copy(list[pelvis.parent].Q).invert().multiply(about(this.hipQ.x,q).multiply(pelvis.Q)).normalize();
      const put=(i,l)=>{if(l.x.lengthSq()>1e-10)list[i].q.premultiply(about(l.x,q))};for(const [i,l] of this.trunk)put(i,l);for(const a of this.arms)for(const [i,l] of a)put(i,l);
      pose.refresh(pose.at.Pelvis);pose.move('Pelvis',P);
      for(const l of this.legs){
        pose.limb(l.s+'_Thigh',l.s+'_Calf',l.s+'_Foot',l.goal.add(l.P.x),pole.copy(l.pole));
        pose.setQ(l.s+'_Foot',about(l.Q.x,q2).multiply(l.flat).clone());list[l.toe].q.copy(l.bent).premultiply(about(l.T.x,q));pose.refresh(l.toe);
      }
      let left=0;this._all(l=>{left=Math.max(left,l.x.lengthSq())});this.step=left<4e-6&&this.step>2?0:this.step+1;
    }
    const k=this.known;this.hipP.keep(pelvis.P,h,k,3);this.hipQ.keep(pelvis.Q,h,k,7);for(const [i,l] of this.trunk)l.keep(list[i].q,h,k,7);for(const a of this.arms)for(const [i,l] of a)l.keep(list[i].q,h,k,9);
    for(const l of this.legs){l.P.keep(pose.P(l.s+'_Foot'),h,k,3);l.Q.keep(pose.Q(l.s+'_Foot'),h,k,9);l.T.keep(list[l.toe].q,h,k,9)}
    this.head.copy(pose.P('Head'));SIDES.forEach((s,i)=>this.hands[i].copy(pose.P(s+'_Hand')));this.known=true;
    return this.step?Math.max(0,-this.hipP.x.y):0;
  }
}
