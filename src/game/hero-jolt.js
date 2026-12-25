// What it does to him when he runs into something: the near shoulder goes in,
// a hand comes out to the other, the knees give, and after a hard one he needs two or three steps to find his stride again. Drawn on top
// of whatever he is doing, like a gesture. Told by the bus: 'bump' (a person,
// src/living/jostle.js) and 'knock' (a jar, src/life/jars/).
// Before a wall he slows by himself (hero-walls.js).
import {Vector3,Quaternion} from 'three';
import {axes} from './hero-pose.js';
import {on} from './bus.js';
const {X,Y,Z}=axes,TRUNK=['Spine','Spine1','Spine2'],to=new Vector3(),elbow=new Vector3(),fingers=new Vector3(),thumb=new Vector3(),q=new Quaternion(),q0=new Quaternion();
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),bell=(u,a,b)=>{const s=v=>{v=clamp(v);return v*v*(3-2*v)};return s(u/a)*(1-s((u-b)/(1-b)))};
// [forward tilt (rad), shoulder back (rad), knees (m), what is left of his speed, seconds he goes short, the pace he keeps then, seconds the hand is out]
export const HARD={brush:[.012,.15,0,.94,0,9,0],walk:[.075,.22,.02,.55,.25,1.5,.62],run:[.19,.30,.075,.34,.62,1.35,.95],jar:[.05,.06,.015,.72,.15,1.9,0]};
const W=9,GIVE=.5;

export class HeroJolt{
  constructor(hero){
    this.hero=hero;this.t=this.v=this.s=this.sv=0;this.sideways=this.sidev=0;this.trip=0;this.pace=9;this.hand=null;
    on('bump',e=>this.strike(e.force,e.x,e.z,e.side));
    on('knock',e=>{if(e.by==='body'&&e.force!=='rub')this.strike('jar',e.x,e.z,e.side)});
  }
  /** (x,z): from him to what he met; side: 1 if it stands to his left, -1 to his right. */
  strike(force,x,z,side){
    const k=HARD[force],h=this.hero;if(!k||!h.motion||h.vault||h.bed||h.horse?.ridden||h.locked)return;
    const [tilt,turn,knees,keep,trip,pace,hand]=k,yaw=h.motion.yaw,fore=x*Math.sin(yaw)+z*Math.cos(yaw),left=x*Math.cos(yaw)-z*Math.sin(yaw);
    if(!(Math.abs(left)<.12))side=left<0?-1:1;
    // The trunk goes on for a moment while the hips are stopped; the shoulder that struck stays behind.
    this.v+=tilt*fore*W*1.85;this.sv+=turn*side*W*1.7;this.sidev+=(.03+tilt*.5)*side*W*1.8;
    const m=h.motion;if(knees){m.bounce=Math.max(m.bounce??0,130);m.squashSpeed+=knees*15}
    const w=h.walker;if(keep<1){w.velocity.x*=keep;w.velocity.z*=keep;h.force.x=h.force.z=0;h._drop?.()}
    this.trip=Math.max(this.trip,trip);this.pace=pace;
    if(hand&&!h.held)this.hand={side,t:0,time:hand,x:clamp(left,-.55,.55),far:force==='run'?.40:.36,high:-.02};
  }
  /** Called for every picture by hero-motion.js, after the arms. */
  draw(pose,dt,m){
    if(!(dt>0))return;const h=this.hero;
    if(this.trip>0){this.trip-=dt;h.room=Math.min(h.room,this.pace)}
    const n=Math.max(1,Math.ceil(dt*60-1e-6)),d=dt/n;
    for(let i=0;i<n;i++){this.v+=(-W*W*this.t-2*GIVE*W*this.v)*d;this.t+=this.v*d;this.sv+=(-W*W*this.s-2*GIVE*W*this.sv)*d;this.s+=this.sv*d;this.sidev+=(-W*W*this.sideways-2*GIVE*W*this.sidev)*d;this.sideways+=this.sidev*d}
    if(Math.abs(this.t)+Math.abs(this.s)+Math.abs(this.sideways)+Math.abs(this.v)*.1>.002){
      const t=clamp(this.t,-.16,.30),s=clamp(this.s,-.45,.45),r=clamp(this.sideways,-.2,.2);
      for(const b of TRUNK){pose.bend(b,X,t/3);pose.bend(b,Y,s/3);pose.bend(b,Z,r/3)}
      // He keeps his eyes where they were: the neck takes most of it back, a little late.
      pose.bend('Neck',Y,-s*.42);pose.bend('Head',Y,-s*.46);pose.bend('Neck',X,-t*.22);pose.bend('Head',X,-t*.30);pose.bend('Neck',Z,-r*.4);pose.bend('Head',Z,-r*.4);
    }
    const a=this.hand;if(!a)return;
    a.t+=dt;const u=a.t/a.time;if(u>=1||h.held){this.hand=null;return}
    const g=bell(u,.20,.55);
    // Before the breast, towards the other: the palm goes first, the elbow stays bent.
    const k=a.side,L=k>0?'L':'R';q.copy(pose.Q('Spine2')).multiply(q0.copy(pose.list[pose.at.Spine2].Q0).invert());
    to.set(.45*a.x+k*.10,a.high,a.far).applyQuaternion(q).add(pose.P('Spine2'));
    const from=pose.hold(L);to.lerpVectors(from.clone(),to,g);
    pose.reach(L,to,{elbow:elbow.set(k*.75,-.7,-.25),...(g>.35?{fingers:fingers.set(-k*.18,.92,.35),thumb:thumb.set(-k,.05,.1)}:{})});pose.grip(L,.8-.68*g);
  }
}
