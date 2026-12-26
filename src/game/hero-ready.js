// What he does about a wall before he is at it.
//   Jump pressed up to two and a half metres before an edge he can get up on: it is remembered. He takes the last
//   steps and goes up from there, where he used to hop on the spot.
//   Too high for him: he goes up to it, reaches up its face with both hands, looks at the edge, and comes down again.
//   Run into a wall: the hands meet it at the height of the breast, the elbows give, the feet come together under him.
import {Vector3} from 'three';
import {clamp,wrap} from './hero-gait.js';
import {findHold,TALL} from './hero-climb.js';
import {wallAhead} from './hero-walls.js';
import {guarded,sacred} from './hero-ledges.js';
import {aimAt} from './hero-gestures.js';
import {go,stoop} from './hero-perform.js';
const V=()=>new Vector3(),FAR=2.8,NEAR=1.7,UP=1.35, // m from his middle: on his way, standing, and to a wall that is too high
  STEP=.42; // m: what is lower he leaps onto or over (findLedge in hero.js begins there). Between the two he used to run up to it and stand there, his jump forgotten
export class Ready{
  constructor(hero){
    this.hero=hero;this.on=null;this.meets=null;this.fast=0;
    if(!hero.leap||!hero.steer||!hero.carry)return;
    const leap=hero.leap.bind(hero),steer=hero.steer.bind(hero),carry=hero.carry.bind(hero);if(hero.motion?.update)this._stands(hero.motion);
    hero.leap=()=>{
      if(!this._can())return leap();
      if(hero._reach(true)||hero._before())return leap();
      return this._ask()||leap();
    };
    hero.steer=(dt,want)=>{
      const o=this.on;if(!o)return steer(dt,want);
      hero.soon=.3;hero.go={x:o.x,z:o.z,amount:o.slow?.35:1,analog:!!o.slow};const out=steer(dt,want);if(!(hero.soon>0))this.on=null;return out;
    };
    hero.carry=dt=>{
      const o=this.on;if(o&&!hero.vault){
        o.t+=dt;if(!this._can()||o.t>2.6){this.on=null;hero.soon=0}
        else if(o.tall){if(this._gap(o.yaw)<.56){this.on=null;hero.soon=0;this._up(o.yaw)}}
        else{
          const l=hero.findLedge(o.yaw)??hero._hold(0,o.yaw);
          if(l&&!l.barred){this.on=null;hero.soon=0;if(l.kind)hero._climb(l);else{hero.heading=o.yaw;leap()}}
        }
      }
      return carry(dt);
    };
  }
  /**
   * Whoever is sent against a wall and does not get on stands: his feet come together, where they used to wait in the middle of a stride.
   * He still faces it, and the first step away is taken at once.
   */
  _stands(m){
    const update=m.update.bind(m),h=this.hero;let held=0;
    m.update=(dt,s)=>{
      let on=false;
      if(s.aim!=null&&s.grounded&&!m.move&&Math.hypot(s.vx,s.vz)<(held?.5:.30)&&!h.vault&&!h.held&&h.world){
        const a=wallAhead(h.world,s.x,s.z,h.walker._feetY,Math.sin(s.aim),Math.cos(s.aim),.55,.05);on=!!a&&a.high>.45&&-(a.nx*Math.sin(s.aim)+a.nz*Math.cos(s.aim))>.6;
      }
      held=on?held+dt:0;return update(dt,on&&held>.04?{...s,face:s.face??s.aim,aim:null}:s);
    };
  }
  _can(){const h=this.hero,w=h.walker;return !h.locked&&h.leads!==false&&!h.vault&&!h.held&&!!w._isGrounded&&!h.swim?.on&&!h.horse?.ridden&&!h.horse?.busy&&!(h.bed&&!h.bed.done)&&!!h.motion&&!!h.world}
  _gap(yaw,range=UP){const w=this.hero.walker,p=w.worldPos,a=wallAhead(this.hero.world,p.x,p.z,w._feetY,Math.sin(yaw),Math.cos(yaw),range,.02);return a?a.far+.02:9}
  /** Nothing within his reach: is there something a few steps on? */
  _ask(){
    const h=this.hero,w=h.walker,p=w.worldPos,v=h.speed;
    for(const yaw of h._ways()){
      if(v>.6&&Math.abs(wrap(yaw-h._way()))>.6)continue;
      const far=Math.max(v>.6?FAR:NEAR,v>1.2?.98+.53*v:0),l=findHold(w,h.world,yaw,v,far-.98-.13*Math.min(v,3.4),STEP);
      if(l&&!l.barred){this.on={t:0,yaw:l.yaw,x:0,z:0};
        // To the place at the edge where he goes up, not merely against the wall.
        const dx=l.edge.x-Math.sin(l.yaw)*.3-p.x,dz=l.edge.z-Math.cos(l.yaw)*.3-p.z,n=Math.hypot(dx,dz)||1;this.on.x=dx/n;this.on.z=dz/n;return true}
    }
    // Too high: only what he stands before, or walks up to.
    if(v<2.6)for(const yaw of h._ways()){
      const a=wallAhead(h.world,p.x,p.z,w._feetY,Math.sin(yaw),Math.cos(yaw),UP,.02);if(!a||a.high<=TALL+.003||-(a.nx*Math.sin(yaw)+a.nz*Math.cos(yaw))<.6)continue;
      const c=h.world._collect(p.x-2,p.x+2,p.z-2,p.z+2).find(c=>(c.tag??null)===a.tag&&Math.abs(c.maxY-w._feetY-a.high)<1e-3);if(c&&(sacred(c)||guarded(c))||/^(person|horse|animal|tree)/.test(a.tag??''))continue;
      const face=Math.atan2(-a.nx,-a.nz);if(a.far<.56)this._up(face);else this.on={t:0,tall:true,slow:true,yaw:face,x:-a.nx,z:-a.nz};return true;
    }
    return false;
  }
  /** Both hands up the face of it. */
  _up(yaw){
    const h=this.hero,m=h.motion,p=h.walker.worldPos,gap=this._gap(yaw)/(m.scale||1);if(!(gap<.75))return;
    h.face=yaw;m.jolt&&(m.jolt.turned=true);aimAt(m,{x:p.x+Math.sin(yaw)*gap*m.scale,y:m.y+1.3*m.scale,z:p.z+Math.cos(yaw)*gap*m.scale});h.play('tooHigh');
  }
  /** For every picture, before the arms are finished (hero-jolt.js). */
  draw(pose,dt,m){
    const h=this.hero,w=h.walker;if(!h.world||!(dt>0))return;const v=m.speed;this.fast=Math.max(v,this.fast-4*dt);
    let b=this.meets;
    if(!b&&(v>1.75||v>.35&&this.fast>2.6)&&!h.vault&&!h.held&&!h.swim?.on&&!h.horse?.ridden&&!(h.soon>0)&&!this.on&&w._isGrounded&&!(m.air>.05)){
      const yaw=Math.atan2(w.velocity.x,w.velocity.z),p=w.worldPos,sx=Math.sin(yaw),sz=Math.cos(yaw);
      // He sees it coming: the hands go up as long before it as they need to get there.
      const a=wallAhead(h.world,p.x,p.z,w._feetY,sx,sz,.45+.20*Math.min(Math.max(v,.75*this.fast),6),.02);
      if(a&&a.high>.98&&!/^(person|horse|animal)/.test(a.tag??'')&&-(a.nx*sx+a.nz*sz)>.72&&Math.abs(wrap(yaw-m.yaw))<.7){
        const hard=clamp((Math.max(v,this.fast)-1.6)/3.4);b=this.meets={t:0,hard,x:p.x+sx*(a.far+.02),z:p.z+sz*(a.far+.02),nx:a.nx,nz:a.nz,y:Math.min(1.24,a.high-.06),met:-1,give:0};
      }
    }
    if(!b)return;b.t+=dt;const k=m.scale||1,p=h.walker.worldPos,far=((p.x-b.x)*b.nx+(p.z-b.z)*b.nz)/k;
    if(b.met<0&&(far<.50||b.t>.17&&v<.8||b.t>.6)){b.met=b.t;if(far>.80)b.off=b.t}
    const since=b.met<0?-1:b.t-b.met,out=Math.max(b.off===undefined?0:go(b.t,b.off,b.off+.25),go(since,.42+.20*b.hard,.95+.25*b.hard));
    if(far<-.1)b.off??=b.t;if(out>=1||h.vault){this.meets=null;return}
    const held=go(b.t,0,.19)*(1-out),bows=go(b.t,.02,.40)*(1-out),give=since<0?0:Math.sin(Math.PI*clamp(since/(.42+.2*b.hard)))*(.35+.65*b.hard),short=clamp((far-.48)/.22);
    // The breast goes on towards it, the arms take it up; then they push him off again.
    if(short)stoop({p:pose,m,w:1,t:b.t},{fore:.10*short*bows});
    for(const [n,q] of [['Spine',.25],['Spine1',.4],['Spine2',.35]])pose.bend(n,_X,.24*give*q*held+.32*short*q*bows);pose.bend('Neck',_X,-(.10*give*held+.12*short*bows));pose.bend('Head',_X,-(.08*give*held+.10*short*bows));
    for(const [side,s] of [['L',1],['R',-1]]){
      // Where the palm lies on the wall, in the city, then in his own space.
      const lx=-b.nz*s,lz=b.nx*s;_w.set(b.x+lx*.19*k+b.nx*.018,m.y+(b.y-.03*(s>0?1:0))*k,b.z+lz*.19*k+b.nz*.018);m.toLocal(_w,_g);
      const S=pose.P(side+'_UpperArm');_n.copy(_g).sub(S);const L=_n.length();if(L>.56)_g.copy(S).addScaledVector(_n,.56/L);
      // Turned away from the wall he lets go of it: that hand goes home from where it was on him, before him and round to its own side, it is not home in the next picture.
      const K=(b.hands??={})[side]??={P:_g.clone(),f:V(),t:V(),w:1,off:false};K.off||=_g.z<.22||s*_g.x<-.04;if(K.off){K.w=Math.max(0,K.w-dt/.34);const u=1-K.w;_g.copy(K.P);_g.x+=s*Math.max(0,.34-s*_g.x)*Math.min(1,2.2*u);_g.z+=.10*Math.sin(Math.PI*u)}else K.P.copy(_g);const on=held*K.w;if(on<.002)continue;
      const c=Math.cos(m.yaw),d=Math.sin(m.yaw),ix=-(b.nx*c-b.nz*d),iz=-(b.nx*d+b.nz*c); // into the wall, as he sees it
      const home=pose.hold(side,_h);_g.lerpVectors(home,_g,on);_g.y+=.03*Math.sin(Math.PI*on);
      _f.set(-s*.12+ix*.28,.92,iz*.28);_t.set(-s*iz,0,s*ix).addScaledVector(_f,-.0);_e.set(s*.80,-.60,-.10);
      // Fingers up on the wall and fingers down at his side are half a turn apart: they come down forwards, and not whichever way is shorter just then.
      if(K.off){const u=K.w,by=u*(1-u)*2.4;_f.copy(K.f).multiplyScalar(u).add(_n.set(-s*.10*(1-u),-.95*(1-u),.30*(1-u)+by)).normalize();_t.copy(K.t).multiplyScalar(u).add(_n.set(-s*(.35*(1-u)+by*.5),.10*(1-u),.92*(1-u))).normalize()}else{K.f.copy(_f);K.t.copy(_t)}
      pose.reach(side,_g,{elbow:_e,fingers:_f,thumb:_t,turn:on});if(on>.3)pose.grip(side,.05);
    }
  }
}
const _X=new Vector3(1,0,0),_w=V(),_g=V(),_n=V(),_h=V(),_f=V(),_t=V(),_e=V();
