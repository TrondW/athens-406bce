// Short gestures drawn on top of whatever he is doing. draw(pose,u,w): u runs
// from 0 to 1, w is how much of the gesture shows.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
const {X,Y,Z}=axes,v=new Vector3(),q=new Quaternion();
const at=(pose,x,y,z)=>v.set(x,y,z).applyQuaternion(q.copy(pose.Q('Spine2')).multiply(_i.copy(pose.list[pose.at.Spine2].Q0).invert())).add(pose.P('Spine2')).clone();
const _i=new Quaternion();
const reach=(pose,side,x,y,z,w,fingers,thumb,grip=.2)=>{
  const from=pose.hold(side).clone(),to=at(pose,x,y,z),sign=side==='L'?1:-1;from.lerp(to,w);
  pose.reach(side,from,{elbow:new Vector3(sign*.6,-.8,-.3),...(w>.5&&fingers?{fingers:new Vector3(...fingers),thumb:new Vector3(...thumb)}:{})});pose.grip(side,grip);
};
export const gestures={
  nod:{time:.9,draw(p,u,w){p.bend('Head',X,.26*Math.sin(Math.PI*2*u)**2*w)}},
  shake:{time:1.2,draw(p,u,w){p.bend('Head',Y,.30*Math.sin(Math.PI*4*u)*w)}},
  bow:{time:1.8,draw(p,u,w){for(const n of ['Spine','Spine1','Spine2'])p.bend(n,X,.17*w);p.bend('Neck',X,.10*w)}},
  // The greeting: right hand raised, palm forward.
  wave:{time:2.0,draw(p,u,w){reach(p,'R',-.34+.05*Math.sin(u*22),.42,.22,w,[0,1,.1],[1,0,.1],.08)}},
  point:{time:1.8,draw(p,u,w){reach(p,'R',-.20,.14,.62,w,[.05,0,1],[.2,1,0],.45)}},
  reach:{time:1.4,draw(p,u,w){reach(p,'R',-.12,-.06,.50,w,[.1,-.1,1],[.6,.8,0],.35);p.bend('Spine2',Y,.12*w)}},
  // One hand on the breast, a word of thanks.
  thanks:{time:1.7,draw(p,u,w){reach(p,'R',-.03,.02,.17,w,[1,.15,.1],[0,1,.1],.12);p.bend('Head',X,.14*w)}},
  pickup:{time:1.9,draw(p,u,w,m){m.squash=Math.max(m.squash,.34*w);reach(p,'R',-.10,-.62,.46,w,[0,-1,.35],[1,0,.1],u>.45?.8:.15)}},
  // ---- left alone ----
  // Over one shoulder, then the other, and a glance up at the roofs.
  about:{time:4.6,idle:true,draw(p,u,w){
    const e=(a,b)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*(3-2*t)},side=e(.02,.22)-2*e(.40,.64)+e(.80,.98);
    p.bend('Spine2',Y,.13*side*w);p.bend('Neck',Y,.20*side*w);p.bend('Head',Y,.36*side*w);p.bend('Head',X,-.12*(e(.60,.72)-e(.80,.95))*w);
  }},
  // The strap has slipped: a hand under it, a shrug, and it sits again.
  bag:{time:2.3,idle:true,draw(p,u,w){
    const lift=Math.sin(Math.PI*Math.min(1,Math.max(0,(u-.35)/.3)));
    p.bend('R_Clavicle',Z,-.10*lift*w);p.bend('Spine2',Z,.035*lift*w);p.bend('Head',X,.10*w);p.bend('Head',Y,.10*w);
    reach(p,'R',-.09,.045+.045*lift,.185,w,[1,.3,-.15],[-.2,1,.1],.86);
  }},
  // The back of the hand across a hot forehead.
  brow:{time:2.5,idle:true,draw(p,u,w){
    const t=Math.max(0,Math.min(1,(u-.28)/.45)),go=t*t*(3-2*t);p.bend('Head',X,.13*w);
    const h=p.P('Head'),s=p.P('Spine2');reach(p,'R',.055-.15*go+(h.x-s.x)*w,h.y-s.y+.14,.150+(h.z-s.z)-.035*go,w,[1,.15,.05],[.1,-1,.1],.18);
  }},
  talk:{time:6,draw(){}},listen:{time:6,draw(){}},
};
void Z;
gestures.take=gestures.pickup; // the word the story uses
