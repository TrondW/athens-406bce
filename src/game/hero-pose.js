// A skeleton as plain numbers. Everything is worked out in the body's own
// space, feet at the origin and facing +z, and copied to the bones once.
import {Quaternion,Vector3} from 'three';
import {seatPads} from './hero-pad-contact.js';
import {SIZE,SHAPES,alive,bend as bendHand,curl,grasp,handOf,within} from '../living/hands.js';

const face=/Eye|Lip|lip|Canin|Mass|Nose|Jaw|Tongue|Cheek|Mouth|Brow|brow/,finger=/Finger/;
const q=new Quaternion(),r=new Quaternion(),v=new Vector3(),w=new Vector3(),X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
export const axes={X,Y,Z};

export class Pose{
  /** scene: the loaded body. Its own place in the world is ignored. */
  constructor(scene){
    this.list=[];this.at={};this.fingers=[];
    const add=(o,parent)=>{
      const name=o.name.replace(/^Bip01[_ ]?/,'').replaceAll(' ','_')||'Root',i=this.list.length;
      this.list.push({name,o,parent,s:o.scale.x,S:1,p:o.position.clone(),q:o.quaternion.clone(),P:new Vector3(),Q:new Quaternion(),end:i});
      if(o.isBone)this.at[name]=i;
      for(const c of o.children){
        if(c.isMesh)continue;
        const n=c.name;
        if(face.test(n))continue;
        if(finger.test(n)){this._finger(c);continue}
        if(c.isBone||c.children.length)add(c,i);
      }
      this.list[i].end=this.list.length;
    };
    add(scene,-1);this.list[0].p.set(0,0,0);this.list[0].q.identity();this.list[0].s=1;
    this.n=this.list.length;this.refresh();
    for(const b of this.list){b.p0=b.p.clone();b.q0=b.q.clone();b.P0=b.P.clone();b.Q0=b.Q.clone()}
    this._closing();
  }
  _finger(o){
    const m=/([LR])_?\s?Finger(\d)(\d?)/.exec(o.name.replaceAll(' ','_'));
    this.fingers.push({o,side:m[1],n:+m[2],joint:m[3]?+m[3]:0,q0:o.quaternion.clone()});
    for(const c of o.children)if(c.isBone)this._finger(c);
  }
  // Each hand as hands.js knows it: where the joints lie at rest, how it is held now and how it is asked to be held.
  _closing(){
    for(const f of this.fingers)f.o.updateWorldMatrix(true,false);
    const top=this.list[0].o,inv=top.matrixWorld.clone().invert(),at=o=>v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).clone();
    for(const side of ['L','R']){
      const hand=this.list[this.at[side+'_Hand']],own=this.fingers.filter(f=>f.side===side),base=n=>at(own.find(f=>f.n===n&&!f.joint).o);
      const along=base(2).sub(hand.P0).normalize(),across=base(1).sub(base(4)).normalize();
      const palm=along.clone().cross(across).normalize().multiplyScalar(side==='L'?1:-1),fore=hand.P0.clone().sub(this.list[this.at[side+'_Forearm']].P0).normalize();
      for(const f of own){f.o.getWorldQuaternion(q);top.getWorldQuaternion(r).invert();f.Q0=q.clone().premultiply(r);f.q=f.q0.clone();f.up=f.joint?own.find(g=>g.n===f.n&&g.joint===f.joint-1):null}
      const model=handOf(side,n=>{const m=/Finger(\d)(\d?)/.exec(n);return (m?at(own.find(f=>f.n===+m[1]&&f.joint===+m[2]).o):this.list[this.at[`${side}_${n}`]].P0).toArray()});
      // Last drawn finger offsets from the wrist, in metres along the resting
      // hand's axes. Three xyz joints per finger, thumb first, then five tips
      // at offset 45. hero-hand-contact.js turns them with the current wrist.
      const places=new Float64Array(60);bendHand(model,SHAPES.slack,W,places,true);
      this[side+'hand']={places,along,across,palm,fore,lies:['along','across','palm'].map(k=>new Vector3(...model[k])),knuckle:base(2).sub(hand.P0),model,own,now:Float32Array.from(SHAPES.slack),want:Float32Array.from(SHAPES.slack),asked:false,busy:0,fits:{},drawn:new Float32Array(SIZE),fresh:true};
    }
  }
  refresh(from=0,end=this.list[from].end){
    const l=this.list;
    for(let i=from;i<end;i++){
      const b=l[i],a=l[b.parent];
      if(!a){b.P.copy(b.p);b.Q.copy(b.q);b.S=b.s;continue}
      b.S=a.S*b.s;b.Q.multiplyQuaternions(a.Q,b.q);
      b.P.copy(b.p).multiplyScalar(a.S).applyQuaternion(a.Q).add(a.P);
    }
  }
  rest(){for(const b of this.list){b.p.copy(b.p0);b.q.copy(b.q0)}this.refresh()}
  P(n){return this.list[this.at[n]].P}
  Q(n){return this.list[this.at[n]].Q}
  /** As it lies in the resting body. */
  Q0(n){return this.list[this.at[n]].Q0}
  setQ(n,Q){
    const i=this.at[n],b=this.list[i];
    b.q.copy(this.list[b.parent].Q).invert().multiply(Q).normalize();this.refresh(i);
  }
  move(n,P){
    const i=this.at[n],b=this.list[i],a=this.list[b.parent];
    b.p.copy(P).sub(a.P).applyQuaternion(q.copy(a.Q).invert()).divideScalar(a.S);this.refresh(i);
  }
  turn(n,R){this.setQ(n,r.copy(R).multiply(this.Q(n)))}
  bend(n,axis,angle){if(angle)this.turn(n,_t.setFromAxisAngle(axis,angle))}
  swing(n,from,to){this.turn(n,_t.setFromUnitVectors(_a.copy(from).normalize(),_b.copy(to).normalize()))}
  /** Two bones reach for a point. The middle joint points towards pole. It folds no farther than flesh lets it: calf on thigh, forearm on upper arm; whoever wants more does not get there. */
  limb(a,b,c,goal,pole){
    const s=this.P(a),e=_e.copy(this.P(b)),h=_h.copy(this.P(c)),u=s.distanceTo(e),l=e.distanceTo(h);
    const d=_d.copy(goal).sub(s),n=Math.min(Math.max(d.length(),Math.sqrt(u*u+l*l-2*u*l*(a.endsWith('Arm')?FOLDS_ARM:FOLDS))),(u+l)*.9995);d.normalize();
    const x=(u*u-l*l+n*n)/(2*n),y=Math.sqrt(Math.max(0,u*u-x*x));
    const side=_s.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();
    const to=_k.copy(d).multiplyScalar(x).addScaledVector(side,y);
    this.swing(a,v.copy(e).sub(s),to);
    e.copy(this.P(b));h.copy(this.P(c));
    this.swing(b,v.copy(h).sub(e),w.copy(s).addScaledVector(d,n).sub(e));
  }
  /** Before limb(): a thigh goes up in front of him, however high. Without that the shortest way from hanging to pointing up is any way, and it would spin about itself. */
  raise(side,goal,to,k=1,shin=0){
    const T=this.P(side+'_Thigh'),K=this.P(side+'_Calf'),u=K.distanceTo(T),l=this.P(side+'_Foot').distanceTo(K),d=_d.copy(goal).sub(T),n=Math.max(Math.abs(u-l)+.02,Math.min(u+l-.002,d.length()));d.normalize();
    const x=(u*u-l*l+n*n)/(2*n),y=Math.sqrt(Math.max(0,u*u-x*x)),e=_e.copy(to).addScaledVector(d,-to.dot(d)).normalize().multiplyScalar(y).addScaledVector(d,x),a=Math.atan2(e.z,-e.y)-Math.atan2(K.z-T.z,T.y-K.y);
    this.bend(side+'_Thigh',X,-k*Math.atan2(Math.sin(a),Math.cos(a)));
    // And the shin back under it in the same plane.
    if(shin<=0)return;const sx=d.y*n-e.y,sz=d.z*n-e.z,F=this.P(side+'_Foot'),c=Math.atan2(sz,-sx)-Math.atan2(F.z-K.z,K.y-F.y);this.bend(side+'_Calf',X,-shin*Math.atan2(Math.sin(c),Math.cos(c)));
  }
  /** Where the middle of a closed hand is. */
  hold(side,out=new Vector3(),r=.0135){
    const h=this[side+'hand'],b=this.list[this.at[side+'_Hand']];
    _t.copy(b.Q).multiply(_u.copy(b.Q0).invert());
    return out.copy(h.knuckle).multiplyScalar(.86).addScaledVector(h.palm,.0145+r).applyQuaternion(_t).add(b.P);
  }
  /** Point the fingers along f and the thumb side towards k. */
  palm(side,f,k){
    const h=this[side+'hand'],b=this.list[this.at[side+'_Hand']];
    const now=basis(_m,h.along,h.across),then=basis(_n,f,k);
    this.setQ(side+'_Hand',then.multiply(now.invert()).multiply(b.Q0));
  }
  /** An arm that is only half way there has its elbow half way there too: round the line from the shoulder to the hand, on the outer side where both ways are as long. */
  _comes(side,goal,to,t){
    const S=this.P(side+'_UpperArm'),h=_c.copy(this.P(side+'_Hand')).sub(S).normalize(),own=_free3.copy(this.P(side+'_Forearm')).sub(S);own.addScaledVector(h,-own.dot(h));if(own.lengthSq()<1e-5)return to;own.normalize();
    const d=_d.copy(goal).sub(S).normalize(),a=own.applyQuaternion(q.setFromUnitVectors(h,d)),b=_e.copy(to).addScaledVector(d,-to.dot(d));if(a.lengthSq()<1e-4||b.lengthSq()<1e-6)return to;a.normalize();b.normalize();
    // Angles about that line from the inner side, where no elbow goes: the way from one to the other never leads through there.
    const i=_h.set(side==='L'?-1:1,.35,.3);i.addScaledVector(d,-i.dot(d));if(i.lengthSq()<1e-4)return to;i.normalize();const j=_k.crossVectors(d,i),full=x=>x<0?x+Math.PI*2:x,phi=full(Math.atan2(b.dot(j),b.dot(i)))-full(Math.atan2(a.dot(j),a.dot(i)));
    return a.applyAxisAngle(d,phi*Math.max(0,Math.min(1,t)));
  }
  /** turn: how far the hand has come round to that, from 0 to 1. */
  reach(side,goal,{elbow,fingers=null,thumb=null,turn=1,brace=0,seedGrip=false}={}){
    const target=_g.copy(goal),e=_pole.copy(elbow??_o.set(side==='L'?.5:-.5,-.7,-.5)),b=this.list[this.at[side+'_Hand']];_own.copy(b.q);
    if(turn<.85)e.copy(this._comes(side,goal,e,turn/.85));
    if(turn<1||seedGrip)target.add(b.P).sub(this.hold(side,_c));
    for(let i=0;i<3;i++){
      if(turn<1&&i){b.q.copy(_own);this.refresh(this.at[side+'_Hand'])}
      this.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',target,e);
      if(fingers&&turn>0){_free.copy(b.Q);this.palm(side,fingers,thumb);if(turn<1)this.setQ(side+'_Hand',_free.slerp(b.Q,turn));this.spare(side,brace)}
      target.add(goal).sub(this.hold(side,_c));
    }
    this.share(side);
  }
  /** How the wrist lies, in radians: bent towards the palm, out towards the little finger, and the turn of the hand about the forearm. */
  wrist(side,out=_lies){
    const h=this[side+'hand'],b=this.list[this.at[side+'_Hand']],f=this.list[this.at[side+'_Forearm']];
    _w.copy(b.P).sub(f.P).normalize();_t.copy(b.Q).multiply(_u.copy(b.Q0).invert());_X.copy(h.lies[0]).applyQuaternion(_t);_Z.copy(h.lies[2]).applyQuaternion(_t);_Y.copy(_Z).cross(_X);if(side==='R')_Y.negate(); // to the thumb, square to the other two
    out.bent=Math.atan2(-_w.dot(_Z),_w.dot(_X));out.out=Math.asin(clamp(_w.dot(_Y),-1,1));
    _t.copy(f.Q).multiply(_u.copy(f.Q0).invert());_c.copy(h.lies[1]).applyQuaternion(_t);_c.addScaledVector(_w,-_c.dot(_w));_d.copy(h.lies[2]).applyQuaternion(_t);_d.addScaledVector(_w,-_d.dot(_w));
    _a.copy(_Y).addScaledVector(_w,-_Y.dot(_w));_b.copy(_Z).addScaledVector(_w,-_Z.dot(_w));
    const c=_c.dot(_a)+_d.dot(_b),s=_w.dot(_c.cross(_a))+_w.dot(_d.cross(_b));out.turn=Math.atan2(s,c);return out;
  }
  /** As Rig.spare() in folk-clips.js: no wrist goes farther than wrists do. */
  spare(side,brace=0){
    let k=this.wrist(side);const t=clamp(k.turn,-TURN,TURN);if(t!==k.turn){this.bend(side+'_Hand',_w,t-k.turn);k=this.wrist(side)}
    // A loaded handle calls for a straighter wrist. Limit each
    // iteration so the next elbow solve can recover the grip centre.
    const bend=1.08-.69*brace;
    const a=clamp(k.bent,-bend,bend),o=clamp(k.out,-.35+.11*brace,.56-.35*brace);if(a===k.bent&&o===k.out)return;
    _c.copy(_X).multiplyScalar(Math.cos(a)*Math.cos(o)).addScaledVector(_Z,-Math.sin(a)*Math.cos(o)).addScaledVector(_Y,Math.sin(o)).normalize();this.turn(side+'_Hand',_t.setFromUnitVectors(_c,_w));
  }
  /** As Rig.share(): elbow and shoulder take over what a forearm cannot turn. */
  share(side){
    const {turn}=this.wrist(side),more=turn-clamp(turn,-1.01,1.01);if(!more)return;
    const elbow=clamp(more,-.80,.80),upper=more-elbow,F=side+'_Forearm',H=side+'_Hand';_Qf.copy(this.Q(F)).premultiply(_t.setFromAxisAngle(_w,more));_Qh.copy(this.Q(H));
    if(upper)this.bend(side+'_UpperArm',_c.copy(this.P(F)).sub(this.P(side+'_UpperArm')).normalize(),upper);
    this.setQ(F,_Qf);this.setQ(H,_Qh);
  }
  /** How a hand is to be held: 0 open, .3 slack, .9 closed, or the name of a shape in hands.js. It gets there in a tenth of a second. */
  grip(side,close){const h=this[side+'hand'];if(typeof close==='string')h.want.set(SHAPES[close]);else curl(close,h.want);h.asked=true}
  /** Round a shaft or a handle r thick from its middle. */
  clasp(side,r){const h=this[side+'hand'];h.want.set(h.fits[r]??=grasp(h.model,r));h.asked=true}
  /** The hands nobody has asked for anything hang, tighter the harder he works. */
  slack(tight=0){
    for(const s of SIDES){
      const h=this[s+'hand'];if(h.asked)continue;
      // A loose cup even at speed. The forefinger hangs longer than the
      // others so the thumb and finger do not pinch together on every stride.
      curl(.27+tight*.24+(s==='R'?.02:0),h.want);
      h.want[1]-=3;h.want[2]-=4;
    }
  }
  /** Bring the fingers on by dt seconds. t: his clock, step: his place in the stride or -1. */
  settle(dt,t=0,step=-1){
    for(let i=0;i<2;i++){
      const h=this[SIDES[i]+'hand'],e=h.fresh?1:1-(1-(h.contact??0))*Math.exp(-13*dt),{now,want,drawn,own}=h;h.fresh=false;h.contact=0;for(let j=0;j<SIZE;j++)now[j]+=(want[j]-now[j])*e;
      h.busy+=((h.asked?1:0)-h.busy)*e;h.asked=false;drawn.set(now);alive(drawn,LYKOS,i,t,step,1-.88*h.busy);if(h.load){
        const previous=h.padPose??=new Float32Array(SIZE);
        seatPads(this,SIDES[i],h,drawn);
        // A change of support should not flex one joint through the full
        // available range in one picture. Let extension clear the ledge first.
        if(h.bearing)for(let j=0;j<SIZE;j++)drawn[j]=clamp(drawn[j],previous[j]-800*dt,previous[j]+480*dt);
        // Resume the free motion from the shape that actually touched
        // the wall, not from a hidden fist under the pressure solve.
        previous.set(drawn);now.set(drawn);h.bearing=true;
      }else h.bearing=false;
      bendHand(h.model,within(drawn),W,h.places,true);
      const Q0=this.list[this.at[SIDES[i]+'_Hand']].Q0;
      for(const f of own){const o=12*f.n+4*f.joint;if(f.up)_t.set(W[o-4],W[o-3],W[o-2],W[o-1]).multiply(f.up.Q0);else _t.copy(Q0);f.q.copy(_t.invert()).multiply(_u.set(W[o],W[o+1],W[o+2],W[o+3]).multiply(f.Q0))}
    }
  }
  write(){
    for(const b of this.list){if(b.parent<0)continue;b.o.quaternion.copy(b.q);if(b.lies)b.o.quaternion.multiply(b.lies);b.o.position.copy(b.p)} // lies: toes on the sole of a shoe (hero-sandals.js)
    for(const f of this.fingers)f.o.quaternion.copy(f.q);
    // The skin of a forearm turns with the hand, half of it halfway: see forearms() in limbs.js.
    if(this.long)for(const {side,fore,hand,axis,bones} of this.long){
      const F=this.list[fore],H=this.list[hand];_t.copy(F.Q).multiply(_u.copy(F.Q0).invert()).invert().multiply(H.Q).multiply(_u.copy(H.Q0).invert());
      let a=2*Math.atan2(_t.x*axis.x+_t.y*axis.y+_t.z*axis.z,_t.w);if(a>Math.PI)a-=2*Math.PI;else if(a<-Math.PI)a+=2*Math.PI;void side;
      // axis is given in the resting body, the bone hangs from the forearm.
      for(let j=0;j<2;j++)bones[j].quaternion.setFromAxisAngle(_c.copy(axis).applyQuaternion(_u.copy(F.Q0).invert()),a*(j+1)/2);
    }
  }
}
// An arm folds a little closer than a leg: with 23 degrees his hand came up to 12 cm off the edge he pulls himself up on.
const TURN=2.23,FOLDS=Math.cos(23*Math.PI/180),FOLDS_ARM=Math.cos(18*Math.PI/180),LYKOS=406,SIDES=['L','R'],W=new Float64Array(60),clamp=(v,a,b)=>v<a?a:v>b?b:v,_lies={bent:0,out:0,turn:0};
const _w=new Vector3(),_X=new Vector3(),_Y=new Vector3(),_Z=new Vector3(),_own=new Quaternion(),_free=new Quaternion(),_Qf=new Quaternion(),_Qh=new Quaternion();
const _pole=new Vector3(),_free3=new Vector3(),_a=new Vector3(),_b=new Vector3(),_c=new Vector3(),_d=new Vector3(),_e=new Vector3(),_g=new Vector3(),_h=new Vector3(),_k=new Vector3(),_o=new Vector3(),_s=new Vector3(),
  _t=new Quaternion(),_u=new Quaternion(),_m=new Quaternion(),_n=new Quaternion(),bx=new Vector3(),by=new Vector3(),bz=new Vector3();
// The turn that carries +x to a and +y towards b.
function basis(out,a,b){
  bx.copy(a).normalize();bz.copy(bx).cross(b).normalize();by.copy(bz).cross(bx);
  const m00=bx.x,m10=bx.y,m20=bx.z,m01=by.x,m11=by.y,m21=by.z,m02=bz.x,m12=bz.y,m22=bz.z,t=m00+m11+m22;
  if(t>0){const s=.5/Math.sqrt(t+1);return out.set((m21-m12)*s,(m02-m20)*s,(m10-m01)*s,.25/s)}
  if(m00>m11&&m00>m22){const s=2*Math.sqrt(1+m00-m11-m22);return out.set(.25*s,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s)}
  if(m11>m22){const s=2*Math.sqrt(1+m11-m00-m22);return out.set((m01+m10)/s,.25*s,(m12+m21)/s,(m02-m20)/s)}
  const s=2*Math.sqrt(1+m22-m00-m11);return out.set((m02+m20)/s,(m12+m21)/s,.25*s,(m10-m01)/s);
}
