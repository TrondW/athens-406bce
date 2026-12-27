// Lykos on a wall: the keys of hero-climb.js put on his skeleton. His hands
// and the balls of his feet are held where the stone is; the rest follows.
import {Quaternion,Vector3} from 'three';
import {ledgeGrip} from './hero-handcraft.js';
import {axes} from './hero-pose.js';
import {clamp,mix,smooth,wrap,FOOT} from './hero-gait.js';
import {wayUp} from './hero-climb.js';

const {X,Y,Z}=axes,V=()=>new Vector3(),q=new Quaternion(),q2=new Quaternion(),v=V(),w=V(),goal=V(),pole=V(),to=V(),f3=V(),t3=V(),e3=V();
const ARM=.572; // from the shoulder to what the hand holds, nearly straight
const SPINE=['Spine','Spine1','Spine2'],TRUNK=['Pelvis',...SPINE,'Neck','Head'];
/** The ball of the foot seen from the ankle, the toes `p` further down than on the flat. */
const ankleFrom=(p,out)=>out.set(0,FOOT.ankle*Math.cos(p)+FOOT.ball*Math.sin(p),FOOT.ankle*Math.sin(p)-FOOT.ball*Math.cos(p));

/** Which way knee and elbow point goes over from picture to picture and never leaps. Where the limb points along `to` itself there is no telling which way that is: there it stays as it was. */
const n0=V(),n1=V(),d0=V(),TURNS=13,AHEAD=[0,0,0,0];
function plane(m,a,b,c,goal,to){
  const o=m.planes,{pose}=m;if(!o||o.time!==m.time)return to;const S=pose.P(a),d=d0.copy(goal).sub(S).normalize(),l=to.length();n1.copy(to).divideScalar(l);n1.addScaledVector(d,-n1.dot(d));const sure=n1.length();if(sure<1e-4&&!o[a])return to;
  const was=o[a]??=bend(pose,a,b,c,V());n0.copy(was).addScaledVector(d,-was.dot(d));if(n0.lengthSq()<1e-6)n0.copy(n1);n0.normalize();
  if(sure>1e-4){n1.divideScalar(sure);const phi=Math.atan2(v.crossVectors(n0,n1).dot(d),n0.dot(n1)),most=TURNS*o.dt*smooth(sure,.03,.40);n0.applyAxisAngle(d,clamp(phi*(1-Math.exp(-20*o.dt)),-most,most))}
  return to.copy(was.copy(n0));
}
/** Which way the middle joint of a limb points now. */
function bend(pose,a,b,c,out){const S=pose.P(a),d=v.copy(pose.P(c)).sub(S).normalize();out.copy(pose.P(b)).sub(S);out.addScaledVector(d,-out.dot(d));return out.lengthSq()>1e-8?out.normalize():out.set(0,0,a.endsWith('Arm')?-1:1)}

/** One foot on the skeleton. ball: the ball of the foot in his own space; p: toes down; psi: the way it points; out: knee aside. */
export function setFoot(m,side,sign,ball,p,psi,out=.25,up=0,flat=0,from=null){
  const {pose}=m;ankleFrom(p,v);const s=Math.sin(psi),c=Math.cos(psi);goal.set(ball.x+v.x*c+v.z*s,ball.y+v.y,ball.z+v.z*c-v.x*s);
  // from {Q, by, k}: it comes out of another turn than this one, k 1 … 0, about its ball.
  let turned=null;if(from?.Q&&from.k>0){v.set(Math.cos(sign*m.splay),0,-Math.sin(sign*m.splay));turned=new Quaternion().setFromAxisAngle(Y,psi-sign*m.splay).multiply(q2.setFromAxisAngle(v,p)).multiply(m.restFoot[side]);from.by??=from.Q.clone().multiply(q2.copy(turned).invert());
    const by=q.identity().slerp(from.by,from.k);goal.sub(ball).applyQuaternion(by).add(ball);turned.premultiply(by)}
  if(from)room(m,from,pose.P(side+'_Thigh'),goal);
  pole.set(s*.8+sign*out,up,c);plane(m,side+'_Thigh',side+'_Calf',side+'_Foot',goal,pole);if(m.planes?.time===m.time)pose.raise(side,goal,pole);pose.limb(side+'_Thigh',side+'_Calf',side+'_Foot',goal,pole);
  q.setFromAxisAngle(Y,psi-sign*m.splay);v.set(Math.cos(sign*m.splay),0,-Math.sin(sign*m.splay));q.multiply(q2.setFromAxisAngle(v,p)).multiply(m.restFoot[side]);pose.setQ(side+'_Foot',turned??q);
  // The toes stay flat on what bears them.
  if(flat>0&&p>0){v.set(Math.cos(psi),0,-Math.sin(psi));pose.turn(side+'_Toe0',q.setFromAxisAngle(v,-Math.min(p,.95)*flat))}
}
/** A folded leg is a hand longer than nothing: a foot on its way never goes through his hip, but round it, below and before; and it goes no faster than a leg
 *  swings. from: {dt, free: 0 it stands … 1 it is on its way, was: where it was, seen from the hip}. */
const FOLDED=.34,SWINGS=8;
function room(m,from,H,goal){
  goal.sub(H);const d=goal.length(),free=from.free??0;
  if(d<FOLDED&&free>0){const lack=(FOLDED-d)*free;goal.y-=1.3*lack;goal.z-=.6*lack;goal.setLength(mix(d,FOLDED,free))}
  if(from.was){n0.copy(goal).sub(from.was);const l=n0.length(),most=SWINGS*from.dt;if(l>most)goal.copy(from.was).addScaledVector(n0,most/l)}
  (from.was??=V()).copy(goal);goal.add(H);
}
/** One hand holds at P (his own space). k: 0 hangs by his side, 1 holds. press: 0 hanging, 1 the weight above it. */
export function setHand(m,side,sign,P,k,turn=0,press=0,back=.16,stone=false){
  if(k<.004)return;const {pose}=m,s=Math.sin(turn),c=Math.cos(turn);pose.hold(side,to);
  // Not straight past his own shoulder: before him in a bow, the arm folded on the way.
  {const S=pose.P(side+'_UpperArm'),l0=v.copy(to).sub(S).length(),u0=n0.copy(v).divideScalar(l0),l1=v.copy(P).sub(S).length(),u1=n1.copy(v).divideScalar(l1),far=(1-u0.dot(u1))/2,m1=2*k*(1-k)*.9*far;
    d0.copy(u0).multiplyScalar((1-k)*(1-k)+2*k*(1-k)*(1-k)*(1-far)).addScaledVector(u1,k*k+2*k*(1-k)*k*(1-far));d0.x+=sign*.35*m1;d0.z+=m1;to.copy(S).addScaledVector(d0.normalize(),mix(l0,l1,k)*(1-(.15+.30*far)*4*k*(1-k)))}
  if(stone&&k<1){
    // Bring the knuckles above the lip before reaching over it. With
    // a straight interpolation the first two fingers enter the riser.
    const arc=4*k*(1-k);
    const away=.152*arc;
    to.x-=away*s;to.z-=away*c;
    to.y+=arc*Math.min(.28,.075+.31*Math.max(0,P.y-to.y));
  }
  const fx=-sign*.22,fz=1,tx=-sign,tz=-.1;f3.set(fx*c+fz*s,stone?mix(-.045,-.12,press):mix(.25,-.12,press),fz*c-fx*s);t3.set(tx*c+tz*s,.1,tz*c-tx*s);
  e3.set(sign*mix(.45,.55,press),mix(-1,.5,press),mix(-.25,-.8,press));
  if(k<.6)f3.lerp(v.set(0,-1,.25),1-smooth(k,0,.6));
  const on=smooth(k,0,.35),A=side+'_UpperArm',F=side+'_Forearm',H=side+'_Hand';if(on<1)e3.normalize().lerp(bend(pose,A,F,H,n0),1-on);
  plane(m,A,F,H,to,e3);pose.reach(side,to,{elbow:e3,fingers:f3,thumb:t3,turn:on});
}

/** Where an arm is too short the trunk bends towards the hand that holds: softly, as a trunk moves. */
export function lend(m,side,P,k,B,dt){
  const {pose}=m,S=pose.P(side+'_UpperArm'),x=S.distanceTo(P)-ARM,far=k>0?(x+Math.sqrt(x*x+4e-4))/2:0;f3.set(0,0,0);
  if(far>1e-3){v.copy(S).sub(pose.P('Spine1'));e3.copy(P).sub(S).normalize();const l=v.length();f3.copy(v).cross(e3);const s=f3.length();f3.multiplyScalar(s>.05*l?Math.min(.62,1.25*far/l/Math.max(.35,s/l))*k/s:0)}
  const W=17,e=Math.exp(-W*dt);for(const c of ['x','y','z']){const d=B.x[c]-f3[c],u=B.v[c]+W*d;B.x[c]=f3[c]+(d+u*dt)*e;B.v[c]=(B.v[c]-W*u*dt)*e}
  const a=B.x.length();if(a<1e-3)return;q.setFromAxisAngle(v.copy(B.x).divideScalar(a),a/2);for(const n of ['Spine1','Spine2'])pose.turn(n,q); // the thighs hang on the lowest of the three
}
/** Where he is when it begins, seen from the wall. */
export function begins(m,l,speed,S){
  const fx=Math.sin(l.yaw),fz=Math.cos(l.yaw),lx=fz,lz=-fx,k=m.scale,y0=l.top-l.high,{pose}=m,at=(p)=>{const o=m.toWorld(p.x,p.z,{}),dx=o.x-l.edge.x,dz=o.z-l.edge.z;return [dx*lx+dz*lz,dx*fx+dz*fz,m.y+k*p.y-y0]};
  const feet=m.feet.map(f=>{ // where the ball of each foot is drawn now
    const A=pose.P(f.side+'_Foot'),B=pose.P(f.side+'_Toe0'),p=clamp(FOOT.pitch-Math.atan2(B.y-A.y,Math.hypot(B.x-A.x,B.z-A.z)),-1,1.2);ankleFrom(p,v);const psi=(f.yaw??m.yaw)-m.yaw,s=Math.sin(psi),c=Math.cos(psi);
    w.set(A.x-v.z*s,A.y-v.y,A.z-v.z*c);const [a,b,y]=at(w);return {a,b,y:Math.max(0,y),p,swing:f.mode==='swing',turn:wrap((f.yaw??m.yaw)-l.yaw)};
  });
  return {k,hip:at(pose.P('Pelvis')),speed:[speed[0]*lx+speed[1]*lz,speed[0]*fx+speed[1]*fz,0],S,feet,yaw:wrap(m.yaw-l.yaw),spin:m.spin??0};
}

/** What a wall, a tree and a ladder have in common: he hangs on something, and the capsule follows his hips. */
export class Held{
  constructor(m,l){
    this.l=l;this.y0=l.top-l.high;this.S=(m.hip?.y>.5?m.hip.y:m.pose.P0?.y??.92)*m.scale;this.fresh=true;
    m.planes={time:null,dt:0};for(const s of ['L','R'])m.planes[s+'_Thigh']=bend(m.pose,s+'_Thigh',s+'_Calf',s+'_Foot',V());
    this.fx=Math.sin(l.yaw);this.fz=Math.cos(l.yaw);this.lx=this.fz;this.lz=-this.fx;this.P=V();this.on=[0,0,0,0];this.grasp=[V(),V()];this.give=[0,1].map(()=>({x:V(),v:V()}));
  }
  place(a,b,y,out){const {edge}=this.l;return out.set(edge.x+this.lx*a+this.fx*b,this.y0+y,edge.z+this.lz*a+this.fz*b)}
  /** He stands idle at the hips h, turned by `turn` from the wall. What hangs on to something is put there afterwards. */
  _idle(m,dt,h,turn,also){
    const {pose,scale:k}=m,pel=this.place(h[0],h[1],h[2],this.P);
    m.time+=dt;if(m.planes){m.planes.time=m.time;m.planes.dt=dt}m.stand?.away();m.yaw=this.l.yaw+turn;m.x=pel.x;m.z=pel.z;m.y=pel.y-this.S;m.level=m.y;m.speed=0;m.moving=false;m.go=(m.go??0)*Math.exp(-12*dt);
    // It goes on from the joints as they were drawn, leaning trunk and all.
    if(this.fresh){pose.list.forEach((b,i)=>m.soft.old[i].copy(b.q));m.soft.start(15)}
    m.idle(m.time,m.a);m.hip.set(0,this.S/k,0);also?.();m.soft.apply(dt,m.a,m.hip);
    for(let i=1;i<m.a.length;i++)pose.list[i].q.copy(m.a[i]);
    const P=pose.list[pose.at.Pelvis];P.p.copy(P.p0);pose.refresh();pose.move('Pelvis',v.set(0,this.S/k,0));this.fresh=false;
  }
  /** He lets go and drops. */
  loose(m){
    m.pose.list.forEach((b,i)=>{m.soft.old[i].copy(b.q);m.soft.speed[i].set(0,0,0)});m.soft.known=true;this._calm(m);m.air=1;m.airTime=.06;m.level=null;for(const f of m.feet){f.mode='air';f.p0=2}m.soft.start(9);
  }
  _calm(m){
    m.spin=0;m.moving=false;m.move=m._move=null;m.squash=m.squashSpeed=0;m.drop=m.dropSpeed=0;m.cut=m.fast=0;m.pace=0;m.haste=0;
    for(const n of ['wayX','wayZ','pushX','pushZ','castX','castZ','weight','chestTurn','headTurn','restX','restZ'])m[n]?.set?.(0);m.lean=m.roll=0;m.vx=m.vz=0;m.rest.set(0,0,0);
    m.loose?.forget();m.slowed=0;m.slowing?.set(0);if(m.sways)for(const o of m.sways)o.x=o.v=0; // how his arms swung out when the wall stopped him is long over
  }
  /** Hands the body back to hero-motion.js, standing on both feet. foot(i): [a,b,y,toes down]. */
  _stand(m,ground,level,foot){
    m.air=0;m.airTime=0;m.level=level;
    // The line his hips had over the edge is the one from before he climbed: kept, it drew them down again by 30 cm as he stood up there.
    m.line=m.bore=m.lineX=undefined;m.downs?.set();m.sagged=m.fell=m.steps_=0;m.ramped=level;m.flight=m.coming=null;
    m.feet.forEach((f,i)=>{const o=foot(i),b=this.place(o[0],o[1],o[2],v);m.toLocal(b,w);f.yaw=m.yaw+f.sign*.14;m.toWorld(w.x-Math.sin(f.sign*.14)*FOOT.ball,w.z-Math.cos(.14)*FOOT.ball,f.P);f.P.y=ground(f.P.x,f.P.z);f.mode='lock';f.a=-o[3];f.h=f.need=f.far=0;f.p0=2;f.up=0;f.turn.set();f.clear.set()});
    // His legs stop here. With the swing they had in the climb the knees folded on to 178 degrees underneath, and the shins spun about themselves by up to 166 in one picture.
    for(const n of ['L_Thigh','L_Calf','L_Foot','R_Thigh','R_Calf','R_Foot'])m.soft.speed[m.pose.at[n]].set(0,0,0);
    m.soft.start(11);
  }
}

/** A climb under way. It says where he is and draws him. */
export class Climb extends Held{
  constructor(m,l,speed,at){
    super(m,l);this.t=0;this.soles=m.feet.map(f=>({Q:m.pose.Q(f.side+'_Foot').clone(),by:null}));
    this.way=wayUp(l,begins(m,l,speed,this.S));this.plain=Object.fromEntries(TRUNK.map(n=>[n,new Quaternion()]));
    const h=this.way.hips.at(0),p=this.place(h[0],h[1],h[2],V());this.off=[at.x-p.x,at.y-(p.y-this.S),at.z-p.z];this.root={x:at.x,y:at.y,z:at.z,vx:speed[0],vz:speed[1],vy:0};
  }
  get time(){return this.way.time}
  /** The wall for the camera, from the moment he sits on it. */
  get wall(){const {l}=this;return l.kind==='over'&&this.t>this.way.quit?this.crest??={x:l.edge.x+this.fx*l.depth,z:l.edge.z+this.fz*l.depth,fx:this.fx,fz:this.fz,top:l.top,y:l.y}:null}
  /** Up in a tree he stays until he wants down again. */
  get resting(){return this.l.kind==='tree'&&!this.back&&this.t>=this.way.time-1e-6}
  get done(){return this.back?this.t<=1e-6:this.l.kind!=='tree'&&this.t>=this.way.time-1e-6}
  /** Down the way he came: the way up from standing at the foot of it, played backwards. free(b): is there room to stand so far off? */
  descend(free){
    const g=this.way.g;let b=-.60;while(b>-1.15&&!free(b))b-=.04;this.back=true;this.t=0;for(const s of this.soles)s.Q=null;this.way=wayUp(this.l,{k:1,hip:[0,b,this.S],speed:[0,0,0],S:this.S,feet:[1,-1].map(s=>({a:s*.11,b:b+(s===g?.12:.06),y:0,p:0,swing:false})),yaw:0,spin:0});this.t=this.way.time;this.off=[0,0,0];
  }
  /** Where the capsule is after dt more seconds. */
  step(dt,hold=false){
    const stop=this.way.catchAt;
    const catchable=hold&&!this.back&&stop!=null&&this.t<=stop;
    this.hanging=catchable&&this.t+dt>=stop;
    const r=this.root,t=this.t=clamp(this.t+(this.back?-.92:1)*dt,0,catchable?stop:this.way.time),h=this.way.hips.at(t),p=this.place(h[0],h[1],h[2],v),k=1-smooth(t,0,.34),x=p.x+this.off[0]*k,feet=p.y-this.S+this.off[1]*k,y=this.l.kind==='over'&&t>this.way.quit?Math.max(feet,this.l.y):feet,z=p.z+this.off[2]*k;
    if(dt>1e-6){r.vx=(x-r.x)/dt;r.vy=(y-r.y)/dt;r.vz=(z-r.z)/dt}r.x=x;r.y=y;r.z=z;return r;
  }
  draw(m,dt){
    const {pose}=m,{way,t,l}=this,h=way.hips.at(t),r=way.turn.at(t);
    this._idle(m,dt,h,r[0],way.fall?()=>{ // falling and landing his arms go out for balance
      const w=smooth(t,way.fall.at-.10,way.fall.touch+.04)*(.35+.65*smooth(way.fall.drop,.1,.9));if(w>0)for(const i of m.arms)m.a[i].slerp(m.keys.fall[i],w)}:null);
    for(const n of TRUNK)this.plain[n].copy(pose.list[pose.at[n]].q);
    const bow=r[1],back=r[2],g=way.g;
    // One side first: the hip of the climbing leg comes up, the shoulder over the hand that bears.
    const rise=smooth(t,way.quit*.35,way.quit)*(1-smooth(t,way.time*.72,way.time*.95)),roll=g*.13*rise;
    pose.turn('Pelvis',q.setFromAxisAngle(X,bow).multiply(q2.setFromAxisAngle(Z,roll)).multiply(q2.setFromAxisAngle(Y,g*.12*rise)));
    for(const n of SPINE){pose.bend(n,X,back/3);pose.bend(n,Z,-roll*.30)}
    const reach=smooth(t,.05,way.hands[0].on)*(1-smooth(t,way.quit*.75,way.quit*1.15)),high=clamp((l.high-1.2)/.9),up=(bow+back)*.72+.30*reach*high-.20*rise;
    pose.bend('Neck',X,-up*.45);pose.bend('Head',X,-up*.55);
    if(reach>.01)for(const [s,x] of [['L',1],['R',-1]])pose.bend(s+'_Clavicle',Z,x*.34*reach*high);
    this._limbs(m,t,r,dt);
    // From here on the drawn body is what the next movement starts from.
    if(this.back||t>.3*way.time){pose.list.forEach((b,i)=>m.a[i].copy(b.q));if(way.fall&&t>way.fall.touch)for(const n of TRUNK)m.a[pose.at[n]].copy(this.plain[n]);m.soft.on=0;m.soft.apply(dt,m.a,m.hip)}
    m._gaze(dt,{vault:true});
  }
  _limbs(m,t,r,dt){
    const {way,l}=this,press=smooth(t,way.quit*.7,way.quit*1.1)*(1-smooth(t,way.limbs,way.limbs+.3)),square=1-smooth(t,way.quit,way.quit+.25);
    m.feet.forEach((f,i)=>{
      const o=way.feet[i].at(t),b=this.place(o[0],o[1],o[2],v);m.toLocal(b,to);const ball=w.copy(to);
      this.on[i]=o[2];const psi=-r[0]*square+f.sign*.14;
      // The foot behind a runner has its sole up, farther round than the way of a foot in a climb knows: it comes out of that, and is not there at once.
      const s=this.soles[i];s.k=1-smooth(t,0,.20);
      {const a0=o[0],b0=o[1],y0=o[2],n=way.feet[i].at(Math.min(way.time,t+.03),AHEAD);s.free=smooth(Math.hypot(n[0]-a0,n[1]-b0,n[2]-y0)/.03,.15,1.2);s.dt=dt||1/60}
      setFoot(m,f.side,f.sign,ball.clone(),o[3],psi,.22+.75*smooth(t,.2,.45)*(1-smooth(t,way.time*.78,way.time)),0,1,s);
      f.at??=V();f.at.set(o[0],o[1],o[2]);
    });
    way.hands.forEach((H,i)=>{const o=H.P.at(t);this.on[2+i]=smooth(t,H.on-H.rise,H.on)*(1-smooth(t,H.off,H.off+.25));this.place(o[0],o[1],o[2],v);m.toLocal(v,this.grasp[i]);lend(m,i?'R':'L',this.grasp[i],smooth(this.on[2+i],.55,1),this.give[i],dt)});
    way.hands.forEach((H,i)=>{
      const side=i?'R':'L',k=this.on[2+i];w.copy(this.grasp[i]);
      const stone=l.kind!=='tree';
      // The path tracks the centre of a closed hand. A flat hand bears
      // its weight nearer the wrist, the heel just above the edge.
      if(stone)w.y-=(.016+.029*smooth(l.high,1.08,1.38))*smooth(k,.35,.95);
      setHand(m,side,H.x,w.clone(),k,-r[0],press,.16,stone);if(l.kind==='tree')m.pose.grip(side,mix(.34,.42,k));
      else{
        ledgeGrip(m,side,l.top,k,t>H.off);
        const f=m.pose[side+'hand'];
        if(f&&way.catchAt!=null)f.catch=1-smooth(t,way.catchAt,way.catchAt+.13);
      }
    });
  }
  /** Hands the body back to hero-motion.js, standing on both feet. */
  leave(m,ground){
    const {way}=this,k=m.scale;this._calm(m);
    if(way.fall){m.squash=(this.S-this.way.hips.at(this.t)[2]-this.y0+this.l.y)/k;m.bounce=44}
    this._stand(m,ground,this.back?this.y0:this.l.y,i=>way.feet[i].at(this.t));
  }
}
