// A skeleton as plain numbers. Everything is worked out in the body's own
// space, feet at the origin and facing +z, and copied to the bones once.
import {Quaternion,Vector3} from 'three';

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
  // The axis about which each finger closes, in its own space.
  _closing(){
    for(const f of this.fingers)f.o.updateWorldMatrix(true,false);
    const top=this.list[0].o,inv=top.matrixWorld.clone().invert(),at=o=>v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).clone();
    for(const side of ['L','R']){
      const hand=this.list[this.at[side+'_Hand']],own=this.fingers.filter(f=>f.side===side),base=n=>at(own.find(f=>f.n===n&&!f.joint).o);
      const along=base(2).sub(hand.P0).normalize(),across=base(1).sub(base(4)).normalize();
      const palm=along.clone().cross(across).normalize().multiplyScalar(side==='L'?1:-1),axis=along.clone().cross(palm).normalize();
      this[side+'hand']={along,across,palm,knuckle:base(2).sub(hand.P0)};
      for(const f of own){
        f.o.getWorldQuaternion(q);top.getWorldQuaternion(r).invert();q.premultiply(r);
        f.axis=axis.clone().applyQuaternion(q.clone().invert());f.q=new Quaternion();
      }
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
  /** Two bones reach for a point. The middle joint points towards pole. */
  limb(a,b,c,goal,pole){
    const s=this.P(a),e=_e.copy(this.P(b)),h=_h.copy(this.P(c)),u=s.distanceTo(e),l=e.distanceTo(h);
    const d=_d.copy(goal).sub(s),n=Math.min(Math.max(d.length(),Math.abs(u-l)+.02),(u+l)*.9995);d.normalize();
    const x=(u*u-l*l+n*n)/(2*n),y=Math.sqrt(Math.max(0,u*u-x*x));
    const side=_s.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();
    const to=_k.copy(d).multiplyScalar(x).addScaledVector(side,y);
    this.swing(a,v.copy(e).sub(s),to);
    e.copy(this.P(b));h.copy(this.P(c));
    this.swing(b,v.copy(h).sub(e),w.copy(s).addScaledVector(d,n).sub(e));
  }
  /** Where the middle of a closed hand is. */
  hold(side,out=new Vector3()){
    const h=this[side+'hand'],b=this.list[this.at[side+'_Hand']];
    _t.copy(b.Q).multiply(_u.copy(b.Q0).invert());
    return out.copy(h.knuckle).multiplyScalar(.86).addScaledVector(h.palm,.028).applyQuaternion(_t).add(b.P);
  }
  /** Point the fingers along f and the thumb side towards k. */
  palm(side,f,k){
    const h=this[side+'hand'],b=this.list[this.at[side+'_Hand']];
    const now=basis(_m,h.along,h.across),then=basis(_n,f,k);
    this.setQ(side+'_Hand',then.multiply(now.invert()).multiply(b.Q0));
  }
  reach(side,goal,{elbow,fingers=null,thumb=null}={}){
    const target=_g.copy(goal),e=elbow??_o.set(side==='L'?.5:-.5,-.7,-.5);
    for(let i=0;i<3;i++){
      this.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',target,e);
      if(fingers)this.palm(side,fingers,thumb);
      target.add(goal).sub(this.hold(side,_c));
    }
  }
  /** close: 0 open, 1 fist. */
  grip(side,close){
    for(const f of this.fingers)if(f.side===side){
      const k=f.n===0?(f.joint?.45:.1):f.joint?1.15:.95;
      f.q.copy(f.q0).multiply(_t.setFromAxisAngle(f.axis,close*k));
    }
  }
  write(){
    for(const b of this.list){if(b.parent<0)continue;b.o.quaternion.copy(b.q);b.o.position.copy(b.p)}
    for(const f of this.fingers)f.o.quaternion.copy(f.q);
  }
}
const _a=new Vector3(),_b=new Vector3(),_c=new Vector3(),_d=new Vector3(),_e=new Vector3(),_g=new Vector3(),_h=new Vector3(),_k=new Vector3(),_o=new Vector3(),_s=new Vector3(),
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
