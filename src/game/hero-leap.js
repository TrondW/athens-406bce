// A jump from where he stands. The key is answered in the same picture, by the walker, who is off at once; a body cannot be: it sinks
// into its knees first while the arms go back, pushes off from the toes and has caught up with the walker before it is at the top.
//   At once: hips down a hand's breadth, arms back. Then the hips go up, heels last; the arms swing forward and up to the ribs, hands loose.
//   In the air the legs hang under him, a little drawn up; before the ground is there they reach for it. Down he goes into his knees
//   again, over his feet, the arms sink, and he is up a third of a second later.
//   The staff in his left hand stays upright: he pushes himself off on it and it comes along under his hand.
// From the stride the leap is one long step. The leg whose turn it is drives its knee forward, the other pushes off from the ball of the
// foot, stays open behind him, and comes through under him when the ground is near; the front foot reaches for the ground and he runs on from
// it. His stride goes on in the air (motion.phase) and is where that foot comes down in the picture in which it does. The arms go against the legs.
import {Vector3,Quaternion,Matrix4} from 'three';
import {axes} from './hero-pose.js';
import {clamp,mix,smooth,FOOT} from './hero-gait.js';
import {go,stoop} from './hero-perform.js';
import {sacred} from './hero-ledges.js';
const {X,Y,Z}=axes,_q=new Quaternion(),_y=new Quaternion(),_u=new Quaternion(),_r=new Quaternion(),_m=new Matrix4(),_d=new Vector3(),_n=new Vector3(),_h=new Vector3(),_c=new Vector3(),V=()=>new Vector3(),_a=V(),_b=V(),_e=V(),_f=V(),_t=V(),_x=V(),q=new Quaternion(),SIDES=[['L',1],['R',-1]];
const LEGS=['L','R'].flatMap(s=>['_Thigh','_Calf','_Foot','_Toe0'].map(n=>s+n));
/** seconds: into the knees, with the walker again; m: how deep before and after. */
/** How long his arms take into the leap, s: from standing, from the stride. */
const COMES=[.11,.20];
export const LEAP={dip:.085,with:.30,down:.115,lands:.165,up:.42};
/**
 * The foot from the hip, m, up and forward, at the full run: [part of the flight, y, z]. LEADS: the knee high, the shin swings out, the foot reaches
 * down before him. PUSHES: thrown up behind him, held open, drawn in under him. BEHIND: so much later than the walker is his body off the ground, m.
 */
const LEADS=[[.24,-.585,.255],[.56,-.640,.395],[1,-.800,.270]],PUSHES=[[.24,-.700,-.450],[.56,-.580,-.450],[1,-.500,-.285]],BEHIND=.070,LEG=.862,TURNS=.078;
/** Does the block c bear somebody at this place? As the walker has it. */
const bears=(c,x,z)=>{const dx=x-c.cx,dz=z-c.cz,e=.06;return c.kind==='cyl'?dx*dx+dz*dz<=(c.radius+e)**2:Math.abs(dx*c.cosR-dz*c.sinR)<=c.halfW+e&&Math.abs(dx*c.sinR+dz*c.cosR)<=c.halfD+e};
/** The place on a block that is nearest to p, e from its edge. */
const within=(c,p,e)=>{
  const dx=p.x-c.cx,dz=p.z-c.cz;if(c.kind==='cyl'){const l=Math.hypot(dx,dz),by=Math.min(1,Math.max(0,c.radius-e)/Math.max(l,1e-6));return {x:c.cx+dx*by,y:0,z:c.cz+dz*by}}
  const W=Math.max(0,c.halfW-e),D=Math.max(0,c.halfD-e),a=clamp(dx*c.cosR-dz*c.sinR,-W,W),b=clamp(dx*c.sinR+dz*c.cosR,-D,D);return {x:c.cx+a*c.cosR+b*c.sinR,y:0,z:c.cz-a*c.sinR+b*c.cosR};
};
/** How fast he goes the way he faces, m/s. */
const vz0=(m,x,z)=>x*Math.sin(m.yaw)+z*Math.cos(m.yaw);
/** A smooth way through points in time: from p0 with speed v0 through the keys, at s. */
function way(s,p0,v0,keys,i,k){
  let t0=0,a=p0,m0=v0;for(let n=0;n<keys.length;n++){
    const [t1]=keys[n],b=keys[n][i]*k,next=keys[n+1],m1=next?(next[i]*k-a)/(next[0]-t0):(b-a)/(t1-t0)*.35;
    if(s<=t1||!next){const h=t1-t0,u=clamp((s-t0)/h),u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a+(u3-2*u2+u)*h*m0+(3*u2-2*u3)*b+(u3-u2)*h*m1}
    t0=t1;a=b;m0=m1;
  }
}
export class Leap{
  constructor(hero){
    this.hero=hero;this.on=null;this.since=9;this.soft=0;this.was=null;this.u=0;this.wants=false;const m=hero.motion;if(!m?.land)return;
    const land=m.land.bind(m);m.land=height=>{
      land(height);const o=this.on;if(!o||hero.vault)return;this.soft=o.still;this.since=0;
      // Down from no higher than he jumped: deep and slow, a spring that does not swing over. Higher than that hero-drop.js has him.
      if(o.still>.4&&height<1.0){const B=92;m.bounce=B;m.squashSpeed=mix(m.squashSpeed,LEAP.lands*Math.E*Math.sqrt(B),o.still)}
    };
  }
  draw(pose,dt,m){
    const h=this.hero,w=h.walker,k=m.scale||1;if(!(dt>0)||!w._groundYAt)return;const busy=h.vault||h.swim?.on||h.horse?.ridden||h.leads===false,up=!w._isGrounded;this.since+=dt;
    if(!this.on&&up&&!busy&&w._velY>1.2&&this.was&&this.since>.02)this.on={t:0,y:this.was.y,feet:this.was.feet,still:1-smooth(Math.hypot(w.velocity.x,w.velocity.z)/k,.7,1.7),off:0,...this._turn(m,Math.hypot(w.velocity.x,w.velocity.z)/k)},this.u=0;
    const o=this.on;
    if(o){
      o.t+=dt;o.dt=dt;const H=Math.max(0,w._feetY-o.y)/k;
      // Drawn, his hips are not yet as high as he is counted: first they sink, then they come after.
      const way=o.t<LEAP.with&&up&&!busy?mix(-LEAP.down*go(o.t,0,LEAP.dip),H,smooth(o.t,LEAP.dip*.8,LEAP.with)):H;
      o.off=up&&!busy?(way-H)*o.still-BEHIND*(1-o.still)*go(o.t,0,.03)*(1-go(o.t,.05,.24)):0;if(busy||!up&&this.since>.02)this.on=null;
      if(up&&!busy){this._body(pose,o,m,w,k,H);if(o.still<.98)this._stride(pose,o,m,w,k,H)}
    }m.strides=!!(o&&!busy&&o.still<.5);
    // Where his knees point as he is drawn: from there the walk goes on when he is down. Under a leg that is all but straight it had them point anywhere.
    if(o&&up&&!busy)SIDES.forEach(([s],i)=>{const f=m.feet?.[i];if(!f?.knee)return;const T=pose.P(s+'_Thigh');_d.copy(pose.P(s+'_Foot')).sub(T).normalize();_h.copy(pose.P(s+'_Calf')).sub(T).addScaledVector(_x.set(0,0,1),.03);f.knee.crossVectors(_d,_h).normalize()});
    if(!up&&!busy){const at=this.was??={y:0,feet:[0,1].map(()=>({P:{x:0,y:0,z:0},Q:new Quaternion(),yaw:0}))};if(!this.on){at.y=w._feetY;SIDES.forEach(([s],i)=>{const f=at.feet[i],p=pose.P(s+'_Foot');m.toWorld(p.x,p.z,f.P);f.x=p.x;f.y=p.y;f.z=p.z;f.Q.copy(pose.Q(s+'_Foot'));f.yaw=m.yaw;this._stands(f,s,i,pose,m,dt)})}}else if(busy)this.was=null;
    // Down again: over his feet, eyes ahead, out of the knees.
    const d=this.since<LEAP.up?this.soft*go(this.since,0,.12)*(1-go(this.since,.12,LEAP.up)):0;
    if(d>.01&&!busy&&!m.moving&&!h.gesture)stoop({p:pose,m,w:1,t:0},{down:.02*d,fore:-.055*d,bow:.30*d});
    this._staff(h,o,busy);this._arms(pose,dt,m,h,o,d,busy);this._up(pose,dt,h);
  }
  /** Up onto a ledge without a climb (from a sprint): his legs go over into it out of the stride they were in. They used to be there in the next picture, 75 degrees away. */
  _up(pose,dt,h){
    const v=h.vault,plain=v&&!v.climb&&!v.ladder&&!v.move,L=this.legs??=LEGS.map(n=>({n,q:new Quaternion()}));this.ups=plain?(this.ups??0)+dt:0;
    if(plain){const by=1-go(this.ups,0,.22);if(by>.001)for(const l of L)pose.setQ(l.n,q.copy(pose.Q(l.n)).slerp(l.q,by))}else for(const l of L)l.q.copy(pose.Q(l.n));
  }
  _body(pose,o,m,w,k,H){
    const {still}=o,t=o.t,dip=go(t,0,LEAP.dip)*(1-go(t,.10,.24))*still,P=pose.P('Pelvis'),legs=SIDES.map(([s])=>({P:pose.P(s+'_Foot').clone(),Q:pose.Q(s+'_Foot').clone()}));
    pose.move('Pelvis',_a.copy(P).add(_b.set(0,o.off,-.075*dip)));
    pose.bend('Pelvis',X,.30*dip);pose.bend('Spine1',X,.14*dip);pose.bend('Spine2',X,.10*dip);pose.bend('Neck',X,-.16*dip);pose.bend('Head',X,-.18*dip);
    // How long until the ground is there again.
    const {left,floor,on}=this._lands(w),top=go(t,.20,.34)*smooth(left,.08,.30);
    SIDES.forEach(([s,sg],i)=>{
      const f=o.feet[i],T=pose.P(s+'_Thigh'),A=m.toLocal({x:f.P.x,y:0,z:f.P.z},_a);
      // On the ground still: the heel goes up as far as the leg asks for it. ball: where the ball of the foot stays.
      const psi=f.yaw-m.yaw,floorY=f.y-H,flat=_b.set(A.x,floorY,A.z).distanceTo(T),heel=clamp((flat-.80)/.13,0,1)*.95,toes=FOOT.ball??.13;
      const x=A.x+Math.sin(psi)*toes*(1-Math.cos(heel)),y=floorY+toes*Math.sin(heel),z=A.z+Math.cos(psi)*toes*(1-Math.cos(heel)),far=Math.hypot(x-T.x,y-T.y,z-T.z);
      o['left'+s]??=null;if(o['left'+s]===null&&far>.862)o['left'+s]=t;const gone=o['left'+s]===null?0:go(t,o['left'+s],o['left'+s]+.13);
      // In the air: under him, knees a little bent, one foot before the other as nobody jumps like a plank.
      _f.set(T.x*1.12+sg*.012,T.y-mix(.855,.735,top),T.z+mix(-.075,.045,top)+(i?-.030:.045)*top);const l=Math.min(1,.862/Math.max(.01,far)),near=1-smooth(left,.02,.20);
      // The ground comes: they go to where they stood, soles level.
      if(near>0&&gone>0){_f.x=mix(_f.x,f.x*1.08,near);_f.z=mix(_f.z,f.z,near);_f.y=mix(_f.y,T.y-.845,near);
        // On the very edge of a block both feet come onto it, none beside it.
        if(on){const N=m.toLocal(within(on,m.toWorld(_f.x,_f.z,{}),.07*k),_t);_f.x=mix(_f.x,N.x,near);_f.z=mix(_f.z,N.z,near)}}_f.y=Math.max(_f.y,(floor-w._feetY)/k+f.y);
      _e.set(T.x+(x-T.x)*l,T.y+(y-T.y)*l,T.z+(z-T.z)*l).lerp(_f,gone).lerp(legs[i].P,1-still);
      pose.limb(s+'_Thigh',s+'_Calf',s+'_Foot',_e.clone(),_x.set(sg*.16,0,1).clone());
      const pitch=mix(heel,mix(.80,.42,top)*(1-near),gone);
      // Who leapt with one heel off the ground comes down on two flat soles.
      _q.setFromAxisAngle(Y,psi-sg*(m.splay??.248)).multiply(pose.list[pose.at[s+'_Foot']].Q0);_u.copy(f.Q).slerp(_q,gone);q.setFromAxisAngle(X,pitch).multiply(_u);pose.setQ(s+'_Foot',q.slerp(legs[i].Q,1-still));
      const bent=heel*(1-gone)*still;if(bent>.01)pose.bend(s+'_Toe0',X,-bent*.9);
    });
  }
  /** Which leg goes first: the one whose footfall comes next. */
  /** The bones of a leg as the knee bends, whatever stood there before: q for the bone from A to B, where the hinge of the knee points to n. */
  _bone(pose,name,A,B,n,out){
    const b=pose.list[pose.at[name]],c=pose.list[pose.at[name.replace(/Calf/,'Foot').replace(/Thigh/,'Calf')]],frame=(d,x,m)=>{_x.copy(x).addScaledVector(d,-x.dot(d)).normalize();_n.crossVectors(_x,d);return m.makeBasis(_x,d,_n)};
    out.setFromRotationMatrix(frame(_d.copy(B).sub(A).normalize(),n,_m));_r.setFromRotationMatrix(frame(_d.copy(c.P0).sub(b.P0).normalize(),X,_m)).invert();return out.multiply(_r).multiply(b.Q0);
  }
  /** Thigh and calf from hip, knee and foot; turned about themselves they stay as they were on the ground (f.roll) and lose it in the air. */
  _hinge(pose,s,f,by){
    const T=pose.P(s+'_Thigh').clone(),K=pose.P(s+'_Calf').clone(),F=pose.P(s+'_Foot').clone(),n=_h.copy(K).sub(T).cross(_c.copy(F).sub(K)).clone();n.x=Math.max(0,n.x)+.02;n.normalize(); // a straight leg has no plane of its own: then it is that of his walk
    [['_Thigh',T,K],['_Calf',K,F]].forEach(([p,a,b],i)=>{const r=(f.roll??=[new Quaternion(),new Quaternion()])[i];this._bone(pose,s+p,a,b,n,q);if(by===undefined)r.copy(q).invert().multiply(pose.Q(s+p));else pose.setQ(s+p,q.multiply(_u.identity().slerp(r,by)))});
  }
  _turn(m,v){
    const r=SIDES.map((_,i)=>1-((m.phase%1)+(m.feet?.[i]?.offset??i*.5))%1),lead=r[0]<=r[1]?0:1;
    return {v,lead,from:m.phase%1,far:r[lead],open:mix(.60,1,smooth(v,1.3,4.4)),leaves:null,E:new Vector3(),psi:0};
  }
  /** What the leap has to know of a foot on the ground: where it is from the hip and how fast it goes, and where the ball of it stands. */
  _stands(f,s,i,pose,m,dt){
    const T=pose.P(s+'_Thigh'),P=pose.P(s+'_Foot'),b=pose.list[pose.at[s+'_Foot']],toes=FOOT.ball??.13;f.rel??=new Vector3();f.fast??=new Vector3();f.ball??=new Vector3();
    _a.copy(P).sub(T);if(f.seen)f.fast.copy(_a).sub(f.rel).divideScalar(dt).clampLength(0,7);f.seen=true;f.rel.copy(_a);
    this._hinge(pose,s,f);q.copy(b.Q).multiply(b.Q0_??=b.Q0.clone().invert());f.psi=Math.asin(clamp(-_b.set(0,0,1).applyQuaternion(q).y,-1,1));_b.set(0,-FOOT.ankle,toes).applyQuaternion(q).add(P);m.toWorld(_b.x,_b.z,f.ball);f.low=_b.y;f.free=_b.y>.035||m.feet?.[i]?.mode==='swing';f.toe=m.feet?.[i]?.toe??0;f.way=m.feet?.[i]?.psi??0;
  }
  /** Where he will come down, the way he flies now: seconds until then, and how high it is there. A step or a kerb on the way is ground as soon as he is over it. */
  _lands(w){
    const p=w.worldPos,v=w.velocity,g=w.gravity,most=1.2,far=Math.hypot(v.x,v.z)*most+.9,list=this.blocks=w.collisionWorld?._collect?.(p.x-far,p.x+far,p.z-far,p.z+far).filter(c=>!c.isPassable?.()&&c.maxY<w._feetY+1.1&&c.maxY>w._feetY-3&&!sacred(c))??[];
    // At first picture by picture: before an edge one picture more or less is a step higher or lower. Onto the ground he comes on his way up as well, onto a block only from above.
    for(let t=0,last=w._feetY,d;t<most;t+=d){
      d=t<.19?1/60:1/30;const T=t+d,y=w._feetY+w._velY*T+g*T*(T+1/60)/2,floor=this._top(w,p.x+v.x*T,p.z+v.z*T,last);
      if(y<=floor&&(y<last||!this.top))return {left:t+(y<last?clamp((last-floor)/(last-y)):1)*d,floor,on:this.top};last=y;
    }
    const floor=this._top(w,p.x,p.z,w._feetY);return {left:(w._velY+Math.sqrt(Math.max(0,w._velY**2-2*g*Math.max(0,w._feetY-floor))))/-g,floor,on:this.top};
  }
  /** What a foot would stand on there, from the height y. */
  _top(w,x,z,y,up=.05,blocks=this.blocks){let t=w._groundYAt(x,z);this.top=null;for(const c of blocks)if(c.maxY>t-.002&&c.maxY<=y+up&&bears(c,x,z)){t=Math.max(t,c.maxY);this.top=c}return t} // the walker may count its top as ground already
  /** The leap from the stride, as long as he is in the air. */
  _stride(pose,o,m,w,k,H){
    const t=o.t,W=1-o.still,{left,floor,on}=this._lands(w),T=t+left,vx=w.velocity.x,vz=w.velocity.z,V=Math.hypot(vx,vz),s=clamp(t/T,o.s??0,(o.s??0)+4*(o.dt??1/60)),toes=FOOT.ball??.13;o.s=s;o.left=left;
    m.phase=(o.from+o.far*smooth(s,-.15,1))%1;
    SIDES.forEach(([n,sg],i)=>{
      const f=o.feet[i],H0=pose.P(n+'_Thigh'),leads=i===o.lead,O=o.open;let pitch=null,gone=1;
      const keys=leads?LEADS:PUSHES,y=way(s,f.rel.y,clamp(f.fast.y*T,-1.2,1.2),keys.map(([a,y,z])=>[a,mix(-.80,y,O),z*O]),1,1),z=way(s,f.rel.z,clamp(f.fast.z*T,-1.6,2.6),keys.map(([a,y,z])=>[a,y,z*O]),2,1);
      _f.set(H0.x+sg*.004+(f.rel.x-sg*.004)*(1-smooth(s,0,.5)),H0.y+y,H0.z+z);
      if(!leads){
        // The one that pushes stays on the ball of its foot until the leg is at its end.
        if(o.leaves===null){
          if(f.free)o.leaves=t-.12;else{
            const B=m.toLocal({x:f.ball.x,y:0,z:f.ball.z},_a),by=f.low-H;let psi=Math.max(o.psi,f.psi),on=false;
            for(;psi<1.25;psi+=.03){_e.set(B.x,by+FOOT.ankle*Math.cos(psi)+toes*Math.sin(psi),B.z-toes*Math.cos(psi)+FOOT.ankle*Math.sin(psi));if(_e.distanceTo(H0)<=LEG){on=true;break}}
            if(on&&t<.16){const most=Math.max(o.psi,f.psi)+25*(o.dt??1/60);if(psi>most){psi=most;_e.set(B.x,by+FOOT.ankle*Math.cos(psi)+toes*Math.sin(psi),B.z-toes*Math.cos(psi)+FOOT.ankle*Math.sin(psi)).sub(H0).clampLength(0,LEG).add(H0)}o.psi=psi;o.E.copy(_e).sub(H0);_f.copy(_e);pitch=psi;gone=0}else o.leaves=t;
          }
        }
        if(o.leaves!==null&&!f.free){gone=go(t,o.leaves,o.leaves+.15);_f.lerp(_b.copy(o.E).add(H0),1-gone);pitch=o.psi}
      }else{
        // The ground comes to the front foot.
        const near=1-smooth(left,0,.13),by=7*(o.dt??1/60),low=((o.floor=o.floor===undefined?floor:o.floor+clamp(floor-o.floor,-by,by))-w._feetY)/k+FOOT.ankle;_f.y=mix(_f.y,low,near);
        // It comes down on a step before him while he himself is still in front of it: in good time the knee goes up for that.
        // Asked at heel and ball, as the walk asks when it sets the foot down (_ground in hero-motion.js); one that would come down on the very edge goes a few centimetres on or back.
        const step=1-Math.exp(-18*(o.dt??1/60)),go_=vz0(m,vx,vz)*left,end=mix((_f.z-(o.shift??0))*k,keys.at(-1)[2]*O*k,smooth(left,.03,.15))+go_,sy=Math.sin(m.yaw),cy=Math.cos(m.yaw),own=on?[on]:[],tops=e=>Math.max(...[-.05,.12].map(d=>this._top(w,w.worldPos.x+sy*(e+d*k),w.worldPos.z+cy*(e+d*k),floor,.5,own)))-floor;
        const h=tops(end),high=h>.08*k;let by_=0;for(let n=0;n<5&&tops(end+by_*k+(high?-.03:.03)*k)>.08*k!==high;n++)by_+=high?.02:-.02;
        o.shift=(o.shift??0)+(by_-(o.shift??0))*step;_f.z+=o.shift;const up=clamp(h,0,.5)/k;o.up=(o.up??0)+(up-(o.up??0))*step;_f.y+=o.up*smooth(s,.2,.9);
      }
      // Over whatever lies under this foot or before it in the next tenth of a second.
      const own=on?[on]:[],near=1-smooth(left,.02,.12);let under=this._top(w,w.worldPos.x,w.worldPos.z,w._feetY);{const P=m.toWorld(_f.x,_f.z,_t),n=V>.2?1/V:0,over=blocks=>{let g=under;for(const d of [0,.06,.12,.20,.30])g=Math.max(g,this._top(w,P.x+vx*n*d,P.z+vz*n*d,w._feetY,.45,blocks)-d*d*5);return g};under=near<1?mix(over(this.blocks),over(own),near):over(own)}
      {const a=leads?0:clamp(o.a??0,0,1.3),L=(o.over??=[0,0]),more=Math.max(0,(under-w._feetY)/k+FOOT.ankle*Math.cos(a)+toes*Math.sin(a)+(leads||!gone?0:.06*gone*go(t,.1,.3))-_f.y),d=more-L[i];L[i]+=clamp(d*(1-Math.exp(-40*(o.dt??1/60))),-6*(o.dt??1/60),7*(o.dt??1/60));_f.y+=L[i]}
      const far=_f.distanceTo(H0);if(far>LEG)_f.sub(H0).multiplyScalar(LEG/far).add(H0);_f.lerp(pose.P(n+'_Foot'),1-W);
      _q.copy(pose.Q(n+'_Foot'));pose.limb(n+'_Thigh',n+'_Calf',n+'_Foot',_f.clone(),_x.set(sg*.13,0,1).clone());if(W>.98)this._hinge(pose,n,f,1-go(t,0,.22));
      // The foot hangs from the shin with its toes down; before the ground it comes level, the heel first.
      const K=pose.P(n+'_Calf'),A=pose.P(n+'_Foot'),shin=Math.atan2(K.z-A.z,K.y-A.y),hangs=leads?shin+.42:mix(shin+.55,Math.min(shin+.1,1.3),smooth(s,.45,.9));let a=leads?mix(hangs,-.03,1-smooth(left,.02,.20)):pitch===null?hangs:mix(pitch,hangs,gone);
      const first=leads||f.free?Math.max(go(t,0,.12),1-smooth(left,0,.09)):1;a=mix(f.psi,a,first);if(!leads)o.a=a;const b=pose.list[pose.at[n+'_Foot']];const splay=sg*(m.splay??.248),psi=mix(f.way,sg*TURNS,go(t,0,.2));
      q.setFromAxisAngle(Y,psi-splay).multiply(_y.setFromAxisAngle(_x.set(Math.cos(splay),0,-Math.sin(splay)),a)).multiply(b.Q0);pose.setQ(n+'_Foot',q.slerp(_q,1-W));
      // His toes lie flat as long as they bear him, and let go by and by.
      const to=!leads&&gone<1?mix(.25,clamp(a,0,1.1),1-gone):leads?.10*(1-smooth(left,0,.1)):.25,bent=(o.toes??=o.feet.map(f=>f.toe))[i]+=(to-o.toes[i])*(1-Math.exp(-(!leads&&gone<1?60:14)*(o.dt??1/60))),B=pose.list[pose.at[n+'_Toe0']];
      if(W>.5){pose.setQ(n+'_Toe0',q.copy(pose.Q(n+'_Foot')).multiply(B.q0));pose.turn(n+'_Toe0',q.setFromAxisAngle(_x.set(Math.cos(psi),0,-Math.sin(psi)),-bent));if(m.feet?.[i])m.feet[i].toe=bent}
    });
  }
  _arms(pose,dt,m,h,o,d,busy){
    const free=!h.held&&!m.gesture&&!h.gesture&&!busy,want=free&&(o||this.since<.26&&this.soft>.4)?1:0;this.u=clamp(this.u+(want?dt/mix(COMES[1],COMES[0],o?.still??this.soft):-dt/.30)); // from the stride his arms come over as his legs do
    // They set out from where they were drawn in the last picture on the ground, a moment after another leap too, and not from where somebody who is in the air has them.
    const arms=this.arms??=SIDES.map(([s])=>['_Clavicle','_UpperArm','_Forearm','_Hand'].map(n=>({b:pose.list[pose.at[s+n]],q:new Quaternion()})));
    const keep=()=>{if(!o)for(const a of arms)for(const l of a)l.q.copy(l.b.q)};
    if(o){this.lead=o.lead;this.fly=o.s===undefined?0:smooth(o.s,0,.42)*(1-smooth(o.s,.55,1))}
    if(this.u<.004)return keep();
    const t=o?o.t:9,air=o?.still??this.soft,e=smooth(this.u,0,1),back=go(t,0,LEAP.dip)*(1-go(t,.09,.27)),up=go(t,.09,.27)*(1-go(t,.36,.60)),over=go(t,.36,.60);
    for(const [s,sg] of SIDES){
      if(sg>0&&this.wants==='trail')continue; // the staff has it, and swings with it
      const H=pose[s+'hand'],w=H.asked||H.lent?0:e;if(w<.004&&!o)continue;if(o&&o.t<.5&&!H.asked&&!H.lent){for(const l of arms[sg>0?0:1])l.b.q.copy(q.copy(l.q).slerp(l.b.q,go(o.t,.10,.5)));pose.refresh(pose.at[s+'_Clavicle'])}const S=pose.P(s+'_UpperArm'),far=(sg>0?0:1)===(this.lead??0)?-1:1,fly=this.fly??0;
      // A nearly zero target weight still gives the IK solver a
      // different elbow plane. Fade its local rotations into the
      // running pose while the hand is leaving the landing.
      const release=h.embodied&&!o&&w<.38?arms[sg>0?0:1]:null;
      if(release)for(const joint of release)joint.q.copy(joint.b.q);
      // From standing: back, forward and up to the ribs, out and down again. On the run one arm goes before him, the other stays behind.
      _a.set(sg*(.10*back+.05*up+.17*over),-.50*back-.27*up-.40*over-.03*d,-.20*back+.36*up+.17*over+.05*d);if(far>0)_b.set(sg*mix(.05,.12,fly),mix(-.33,-.20,fly),mix(.25,.37,fly));else _b.set(sg*mix(.09,.17,fly),mix(-.43,-.40,fly),mix(-.13,-.25,fly));
      _f.copy(_b).lerp(_a,air).add(S);_b.copy(pose.hold(s)).lerp(_f,w);const lift=mix(.5,up,air);
      pose.reach(s,_b.clone(),{elbow:_e.set(sg*(.35+.35*over),-.55,-.75).clone(),fingers:_t.set(-sg*.10,mix(-.95,.15,lift),mix(.30,.95,lift)).normalize().clone(),thumb:_x.set(-sg*.35,mix(.10,.92,lift),mix(.92,-.10,lift)).normalize().clone(),turn:w});
      if(release){
        const weight=smooth(w,0,.38);
        for(const joint of release)joint.b.q.slerp(joint.q,1-weight);
        pose.refresh(pose.at[s+'_Clavicle']);
      }
      pose.grip(s,mix(.42,.30,over));
    }
    keep();
  }
  /** Upright it stays and comes along, and in the run it stays in his hand as he carries it; not one that hangs on his back. */
  _staff(h,o,busy){
    const S=h.gear?.staff??h.body?.part?.('gear')?.staff;if(!S||!('want' in S))return;
    if(o&&!busy&&!h.held&&S.want===null&&(S.mode==='walk'||S.mode==='trail'&&o.still<=.5)){S.want=this.wants=o.still>.5?'walk':'trail'}
    if(this.wants&&(busy||!o&&this.since>.3)){if(S.want===this.wants)S.want=null;this.wants=false}
  }
}
