// Short gestures drawn on top of whatever he is doing. draw(pose,u,w): u runs
// from 0 to 1, w is how much of the gesture shows.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
const {X,Y,Z}=axes,v=new Vector3(),q=new Quaternion();
const at=(pose,x,y,z)=>v.set(x,y,z).applyQuaternion(q.copy(pose.Q('Spine2')).multiply(_i.copy(pose.list[pose.at.Spine2].Q0).invert())).add(pose.P('Spine2')).clone();
const _i=new Quaternion();
const reach=(pose,side,x,y,z,w,fingers,thumb,grip=.2)=>{
  const from=pose.hold(side).clone(),to=at(pose,x,y,z),sign=side==='L'?1:-1,S=pose.P(side+'_UpperArm'),H=pose.P(side+'_Hand');
  // The elbow leaves from where it is, or the arm would jump at the first picture.
  const elbow=pose.P(side+'_Forearm').clone().sub(S),along=H.clone().sub(S).normalize();elbow.addScaledVector(along,-elbow.dot(along));if(elbow.lengthSq()<1e-6)elbow.set(sign*.6,-.8,-.3);elbow.normalize().lerp(new Vector3(sign*.57,-.77,-.29),w);
  from.lerp(to,w);pose.reach(side,from,{elbow,turn:w,...(fingers?{fingers:new Vector3(...fingers),thumb:new Vector3(...thumb)}:{})});pose.grip(side,grip);
};
/** A pot in both arms, before the belly. Puts its middle into `out`. */
export function embrace(pose,out){
  for(const [side,s] of [['L',1],['R',-1]])reach(pose,side,s*.108,-.165,.262,1,[-s*.34,-.12,1],[0,1,.1],.16);
  return out.copy(at(pose,0,-.165,.272));
}
// One billet: down to the heap at his right, up, and an underhand throw into the mouth before him.
const seg=(u,a,b)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*(3-2*t)};
export const THROW={time:1.15,grab:.24,go:.58};
export const gestures={
  nod:{time:.9,draw(p,u,w){p.bend('Head',X,.26*Math.sin(Math.PI*2*u)**2*w)}},
  shake:{time:1.2,draw(p,u,w){p.bend('Head',Y,.30*Math.sin(Math.PI*4*u)*w)}},
  bow:{time:1.8,draw(p,u,w){for(const n of ['Spine','Spine1','Spine2'])p.bend(n,X,.17*w);p.bend('Neck',X,.10*w)}},
  // The greeting: right hand raised, palm forward.
  wave:{time:2.0,draw(p,u,w){reach(p,'R',-.34+.05*Math.sin(u*22),.42,.22,w,[0,1,.1],[1,0,.1],'open')}},
  point:{time:1.8,draw(p,u,w){reach(p,'R',-.20,.14,.62,w,[.05,0,1],[.2,1,0],'point')}},
  // The wall is not for him: a hand half up to it, taken back, and a shake of the head.
  barred:{time:1.15,draw(p,u,w){const a=Math.sin(Math.PI*Math.min(1,u/.62))**2;reach(p,'R',-.16,.12,.40,w*a,[.05,.8,.6],[1,.2,0],'open');p.bend('Head',Y,.24*Math.sin(Math.PI*3.4*Math.max(0,u-.30))*w);p.bend('Spine2',X,-.05*w*a)}},
  reach:{time:1.4,draw(p,u,w){reach(p,'R',-.12,-.06,.50,w,[.1,-.1,1],[.6,.8,0],.35);p.bend('Spine2',Y,.12*w)}},
  // One hand on the breast, a word of thanks.
  thanks:{time:1.7,draw(p,u,w){reach(p,'R',-.03,.02,.17,w,[1,.15,.1],[0,1,.1],'flat');p.bend('Head',X,.14*w)}},
  // A sleeve across a wall, to and fro.
  wipe:{time:2.8,draw(p,u,w){const s=Math.sin(u*17);reach(p,'R',-.05+.20*s,.02+.07*Math.sin(u*7.3),.44,w,[.75,.45,.45],[-.2,1,-.2],.30);p.bend('Spine2',Y,.10*s*w)}},
  // Down past the outside of the knee, not through the thigh.
  pickup:{time:1.9,draw(p,u,w,m){m.squash=Math.max(m.squash,.34*w);reach(p,'R',-.24,-.52,.52,w,[0,-1,.35],[1,0,.1],u>.45?.8:.15)}},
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
    const h=p.P('Head'),s=p.P('Spine2');reach(p,'R',.055-.15*go+(h.x-s.x)*w,h.y-s.y+.14,.150+(h.z-s.z)-.035*go,w,[1,.15,.05],[0,.1,-1],.24);
  }},
  throw:{time:THROW.time,draw(p,u,w,m){
    const down=seg(u,.02,.22)*(1-seg(u,.27,.46)),back=seg(u,.27,.44)*(1-seg(u,.46,.60)),out=seg(u,.46,.60);
    m.squash=Math.max(m.squash,.30*down*w);p.bend('Spine',X,(.30*down+.10*out)*w);p.bend('Spine2',Y,(-.22*down-.20*back+.24*out*(1-seg(u,.7,1)))*w);
    reach(p,'R',-.20+.06*out,-.30-.32*down+.02*back+.22*out,.24+.12*down-.30*back+.34*out,w,[0,-.7+.9*out,.7],[1,.2,0],u>.2&&u<THROW.go?.85:.12);
  }},
  talk:{time:6,draw(){}},listen:{time:6,draw(){}},
};
void Z;
gestures.take=gestures.pickup; // the word the story uses
