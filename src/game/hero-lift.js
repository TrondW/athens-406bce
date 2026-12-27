// How a load comes into his arms and leaves them again: hero.hold(id) used to put it there from one picture to the next.
// Now it stands on the ground before him, his eyes go to it first, the knees bend, both hands go to where they will hold it, the legs lift
// it and it comes up along the thighs to the breast; and the other way round when he sets it down. A bundle, a basket or a jug the
// right hand takes from beside him. The thing always belongs to one of two: to the ground, where it stands as still as a stone, or
// to his hands. It is never out of the picture, and it never leaps.
//   Whoever wants to go meanwhile goes: he snatches it up on his first step, or sets it down in passing.
//   new Lift(hero): what hero.held is, and when, stays as it was; hero._carryItem() draws it.
//   hero.loadAt {x,y,z}: where it stands in the city, if the city shows it there itself; without that it stands before him,
//   and what he has set down stays standing until he is far away.
// Two numbers say how far he is: a, his hands on their way to it (0 they hang, 1 they have it), and r, its own way (0 on the ground, 1 at his
// breast). Where it lies in his hands in the end hero-gear.js knows (seat()); it is asked through mesh.userData.way.
import {Box3,Matrix4,Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {bothHands,carryBoth,loads} from './hero-carry.js';
import {FIT,LOADS} from './hero-grips.js';
import {wrapHandle} from './hero-handcraft.js';
import {go,look,stoop,trunk} from './hero-perform.js';
const {X,Y,Z}=axes,V=()=>new Vector3(),Q=()=>new Quaternion(),q=Q(),q2=Q(),_g=V(),_h=V(),_e=V(),_d=V(),_c=V(),_p=V(),_t=Q(),SIDES=['L','R'],ARM=['_UpperArm','_Forearm','_Hand'];
/** seconds: hands down to it, up with it; down to the ground with it, hands off it. free: so far up, and he may walk. The second of each pair: in a hurry. */
export const LIFT={reach:[.78,.32],up:[1.08,.50],down:[1.06,.62],off:[.55,.72],free:.70};
/** In passing: what stands low takes his hands a little longer. */
const takes=o=>LOWS[o.id]?.42:LIFT.reach[1];
const TWO=id=>!!bothHands[id]||id==='pot'||id==='hydria',TURNED={oil:Math.PI/2,pot:-Math.PI/2,hydria:Math.PI},ease=x=>go(x,0,1),clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k;
/** m: no wrist goes deeper than this; what he later has from below he takes by its sides first. */
const LOW=.235,LOWS={jug:.085,billet:.115,leeks:.16,coals:.075,lump:.065},REACHES=.53; // and his arm goes so far without being drawn out
/** So high his hand comes at the end of his arm when he has gone down for something, m. */
const BENT=.32;
/** Nobody stands a stick or a bunch of leeks on its end: they lie, along his way, as his fist from above has them. */
const LIES={billet:true,leeks:true};
/** Set down in passing: how far it is turned with his trunk, how far clear of his way it stands, how far before him it meets the ground (two hands, one hand), and how fast he goes then. */
const ASIDE={turned:1.3,clear:.17,clear1:.20,ahead:.34,ahead1:.26,slow:1.3,after:.12,turn:.55,lean:.32,deep:.95},FIXED=.12;
/** What hangs on a handle from his right hand: as it was fitted to his fingers. That is where the hand is to be while it still stands, or stands again. */
const HUNG=id=>LOADS[id]?.kind==='hang'?FIT[id]?.R:null,yawOf=q=>Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y));
/** From 0 to 1 at an even pace, soft at both ends: no faster in the middle than it must be. */
const even=x=>x<.25?x*x/.375:x<.75?(x-.125)/.75:1-(1-x)*(1-x)/.375;
/** How it stands or lies: half as wide and deep as it is, its middle, and how far its foot is under the point it is held by. */
function shape(mesh,lies){
  const g=mesh.geometry,u=mesh.userData;if(!lies){if(!g.boundingBox)g.computeBoundingBox();return sized(g.boundingBox)}
  if(!u.lies){const P=g.attributes.position,b=new Box3(),p=V();for(let i=0;i<P.count;i++)b.expandByPoint(p.fromBufferAttribute(P,i).applyQuaternion(lies));u.lies={...sized(b),x:0,z:0}}return u.lies; // what lies is taken where the hand has it, not in its middle
}
const sized=({min,max})=>({wide:(max.x-min.x)/2,deep:(max.z-min.z)/2,x:(max.x+min.x)/2,z:(max.z+min.z)/2,low:-min.y,tall:max.y-min.y});

export class Lift{
  constructor(hero){
    this.hero=hero;this.now=null;this.off=null;this.last=null;this.left=[];const kept=hero.hold.bind(hero),carry=hero._carryItem.bind(hero);this.carry=carry;
    hero.hold=async id=>{
      const old=hero.held;if(old&&id===old.id)return true;
      if(old){if(this.off)this._leave(this.off);const o=this.now?.mesh===old.mesh?this.now:null;this.off=null;this.now=null;hero.held=null;
        // Told to put it down before he has it: his hands go back from it.
        this.off=o??this._new(old);this.off.sets=true;if(!o)this._keeps(this.off);if(!o&&HUNG(old.id))this.off.turned=yawOf(old.mesh.quaternion);if(o&&o.a<1)this.off.r=0;if(this._nowhere())this._drop()}
      if(!id)return true;const r=await kept(id);
      if(r&&hero.held)this.now=hero.motion.time>2.5&&!this._nowhere()?this._new(hero.held,true):null;
      return r;
    };
    hero._carryItem=()=>this._draw(this._dt());
    // A thing on a handle is hung from the hand when everything else is done (hero-grips.js). While it stands on the ground it does not come to him.
    const {pose}=hero.body??{};if(pose){const write=pose.write;pose.write=(...a)=>{write.apply(pose,a);this._stays()}}
  }
  _dt(){const t=this.hero.motion.time,d=this.last===null?0:t-this.last;this.last=t;return d>0&&d<.2?d:0}
  /** Somebody else has him, or there is no floor: then it is simply there, or gone. */
  _nowhere(){const h=this.hero;return !!h.vault||!!(h.bed&&!h.bed.done)||!!h.swim?.on||!!h.horse?.ridden||h.leads===false}
  /** Coals and clay: his right hand stays where it was on them in the last picture, however far he bends now. */
  _keeps(o){
    // A pot rests on one palm with the other on its handle. When the
    // carry slot clears, keep both contacts in the vessel's own frame.
    if(o.id==='pot'&&this.hero.embodied&&o.mesh.parent){
      const p=this.hero.body.pose;
      o.from={P:o.mesh.position.clone(),Q:o.mesh.quaternion.clone(),grip:p.Rhand.drawn.slice()};
      o.S.copy(o.from.P);o.Qs.copy(o.from.Q);o.known=true;
      q.copy(o.from.Q).invert();
      for(const side of SIDES){
        const b=p.list[p.at[side+'_Hand']];
        o.rel[side]={P:V().copy(b.P).sub(o.from.P).applyQuaternion(q),
          Q:Q().copy(q).multiply(b.Q),E:V().copy(p.P(side+'_Forearm')).sub(p.P(side+'_UpperArm')).normalize()};
      }
      return;
    }
    if(!LOWS[o.id]||!o.two||!o.mesh.parent)return;const {pose}=this.hero.body,b=pose.list[pose.at.R_Hand],k=o.rel.R={P:V(),Q:Q(),E:V()};o.kept=true;q.copy(o.mesh.quaternion).invert();k.P.copy(b.P).sub(o.mesh.position).applyQuaternion(q);k.Q.copy(q).multiply(b.Q);k.E.copy(pose.P('R_Forearm')).sub(pose.P('R_UpperArm')).normalize()}
  _new(held,lifts=false){return {id:held.id,mesh:held.mesh,a:lifts?0:1,r:lifts?0:1,t:0,quick:false,sets:false,two:TWO(held.id),S:V(),Qs:Q(),P:V(),Q:Q(),M:V(),MQ:Q(),at:V(),rel:{},own:SIDES.map(()=>ARM.map(Q)),bare:SIDES.map(()=>({P:V(),Q:Q(),E:V(),at:V(),seated:false})),borne:SIDES.map(()=>ARM.map(Q)),place:null}}
  _drop(){const o=this.off;if(!o)return;o.mesh.userData.way=null;o.mesh.removeFromParent();this.off=null;this.hero.motion?.stand?.free()}
  /** He is somewhere else at once: what he was taking up he has, what he was setting down is gone. */
  forget(){const o=this.now;if(o){o.mesh.userData.way=null;this.now=null;this.hero.motion?.stand?.free()}this._drop()}
  /** From now on it is the place's, not his. */
  _leave(o){
    const {mesh,place}=o,{root}=this.hero.body,m=this.hero.motion;mesh.userData.way=null;m.stand?.free();if(this.off===o)this.off=null;
    if(!root.parent||this.hero.loadAt||!place)return mesh.removeFromParent();
    mesh.name='hero-left';root.parent.add(mesh);mesh.position.set(place.x,place.y,place.z);mesh.quaternion.setFromAxisAngle(Y,place.yaw);if(LIES[o.id])mesh.quaternion.multiply(this._lies(o.id));mesh.scale.setScalar(root.scale.x);this.left.push({mesh,id:o.id,place});if(this.left.length>4)this.left.shift().mesh.removeFromParent();
  }
  /** What he has set down somewhere and gone away from. */
  tidy(){if(!this.left.length)return;const m=this.hero.motion;this.left=this.left.filter(({mesh,place:p})=>{const near=Math.hypot(p.x-m.x,p.z-m.z)<16;if(!near)mesh.removeFromParent();return near})}
  /** Where it stands or is to stand: a point of the city, and its heading there. */
  _choose(o,speed){
    const h=this.hero,m=h.motion,k=m.scale,s=shape(o.mesh,this._lies(o.id)),yaw=TURNED[o.id]??(LIES[o.id]?0:o.turned)??0,floor=(x,z)=>{const y=h.walker?._groundYAt?.(x,z);return y!==undefined&&Math.abs(y-m.y)<.75?y:m.y},p=V();
    if(!o.sets){
      const i=this.left.findIndex(l=>l.id===o.id&&m.toLocal(l.place,p)&&p.z>.05&&Math.hypot(p.x,p.z)<1.1);if(i>=0){const l=this.left.splice(i,1)[0];l.mesh.removeFromParent();return l.place}
    }
    const at=h.loadAt;if(at){m.toLocal(at,p);if(Math.hypot(p.x,p.z)<1.05&&p.z>.05)return {x:at.x,y:(at.y??floor(at.x,at.z))+(s.low+.002)*k,z:at.z,yaw:m.yaw+yaw}}
    // His toes stay a hand's breadth clear of it. What he sets down in passing comes to his right, out of the way of his feet.
    const wide=Math.abs(Math.sin(yaw))>.5?s.deep:s.wide,deep=Math.abs(Math.sin(yaw))>.5?s.wide:s.deep,by=o.sets?o.by=clamp(speed-.3):0;
    // The trunk turns to the right with it, so that its right handle comes behind and stays under his right shoulder; the left hand lets it go.
    const turned=o.two&&o.sets?-ASIDE.turned*by:0,half=mix(wide,Math.max(deep,wide*.8),Math.min(1,-turned));
    let x=o.two?-by*(half+ASIDE.clear):-(wide+mix(.285,ASIDE.clear1,by)),z=o.two?mix(.265+deep,ASIDE.ahead,by):mix(.10,ASIDE.ahead1,by);z+=speed*(o.sets?o.quick?o.r*LIFT.down[1]:.60:takes(o)+.03);
    // In his own view reach ahead of the toes. Never relocate an authored
    // interaction, an object already on the ground, or a moving set-down.
    if(h.embodied&&!o.two&&!o.quick&&speed<.3){
      x=-Math.max(.30,wide+.16);z=Math.max(.43,deep+.235);
    }
    if(h.embodied&&o.id==='pot'&&!o.quick&&speed<.3)z+=.065;
    const S=Math.sin(yaw+turned),C=Math.cos(yaw+turned);x-=s.x*C+s.z*S;z-=s.z*C-s.x*S;const w=m.toWorld(x,z,{x:0,z:0});return {x:w.x,y:floor(w.x,w.z)+(s.low+.002)*k,z:w.z,yaw:m.yaw+yaw+turned};
  }
  /** In passing: while it is still in the air the place goes along with him, wherever he turns and however fast he is. Then it is fixed. */
  _along(o,dt){
    const m=this.hero.motion,v=m.speed/m.scale;if(!o.quick||this.hero.loadAt)return;const p=o.place;
    if(o.r>FIXED&&(m.moving||v>.3)){const n=this._choose(o,v);o.over=(p.y-n.y)*Math.exp(-dt/.05);o.on=n.y;p.x=n.x;p.z=n.z;p.yaw=n.yaw}
    // From one tread to the next its height goes over softly, and is right when it gets there.
    if(o.over!==undefined)p.y=o.on+o.over*clamp((o.r-dt/LIFT.down[1])/FIXED);
  }
  /** On the ground, seen from him. */
  _ground(o,P,R){const m=this.hero.motion;m.toLocal(o.place,P);P.y-=.0095;R.setFromAxisAngle(Y,o.place.yaw-m.yaw);const l=this._lies(o.id);return l?R.multiply(l):R}
  /** How a long thing lies, seen from him: his fingers down round it, his palm inward, and it is level. */
  _lies(id){
    if(!LIES[id])return null;const all=this.lies??={};if(all[id])return all[id];
    const h=this.hero.body.pose.Rhand,basis=(f,k)=>{const x=f.clone().normalize(),z=x.clone().cross(k).normalize();return new Matrix4().makeBasis(x,z.clone().cross(x),z)},turn=new Quaternion().setFromRotationMatrix(basis(V().set(0,-1,0),V().set(1,0,0)).multiply(basis(h.along,h.palm).invert()));
    turn.multiply(q.set(...FIT[id].R.turn));const along=V().set(0,1,0).applyQuaternion(turn);return all[id]=turn.premultiply(q.setFromUnitVectors(along,along.clone().setY(0).normalize()));
  }
  /** Called instead of hero._carryItem(), and by hero-jolt.js while something is on its way down. */
  _draw(dt){
    const h=this.hero,m=h.motion;if(this.off)this._down(dt);
    const o=this.now;if(!h.held)return;h.held.mesh.visible=true;
    if(!o||o.mesh!==h.held.mesh){this.now=null;return this._carries(1)}
    if(this._nowhere()){o.mesh.userData.way=null;this.now=null;return this._carries(1)}
    o.place??=this._choose(o,m.speed/m.scale);
    // His hands are still at the last thing: this one stands there and waits.
    if(this.off){this._ground(o,o.P,o.Q);o.mesh.position.copy(o.P);o.mesh.quaternion.copy(o.Q);return}
    this._haste(o);const i=o.quick?1:0;o.t+=dt;if(o.a<1)o.a=Math.min(1,o.a+dt/(i?takes(o):LIFT.reach[0]));else o.r=Math.min(1,o.r+dt/LIFT.up[i]);
    if(!o.quick&&o.r<LIFT.free)h.room=Math.min(h.room??9,.02);
    this._way(o);if(o.r>=1){o.done=true;this.now=null;o.mesh.userData.way=null;m.stand?.free();this._carries(1)}
  }
  _down(dt){
    const o=this.off,h=this.hero,m=h.motion;if(this._nowhere())return this._drop();
    this._haste(o,h.gesture&&!h.gesture.idle);o.place??=this._choose(o,m.speed/m.scale);const i=o.quick?1:0;o.t+=dt;
    this._along(o,dt);if(o.r>0)o.r=Math.max(0,o.r-dt/LIFT.down[i]);else o.a=Math.max(0,o.a-dt/(h.gesture&&!h.gesture.idle?Math.min(.42,LIFT.off[i]):LIFT.off[i]));
    if(!o.quick&&o.a>.55)h.room=Math.min(h.room??9,.02);
    // For the third of a second in which it comes to the ground he goes no faster than at a walk.
    if(o.quick&&o.r<.42&&o.a>=1)h.room=Math.min(h.room??9,ASIDE.slow);
    // His hands are off it: he has his arms to himself again in this very picture.
    if(o.a<=0)this._leave(o);else this._way(o);
  }
  /** Any key, a jump, a gesture that is wanted: no waiting. From there on everything goes on from where it is, only faster. */
  _haste(o,more=false){const h=this.hero,m=h.motion;if(!o.quick&&(m.moving||h.aim!=null||m.speed>.5||m.air>.05||more)){o.quick=true;m.stand?.free()}}
  /** As he carries it once he has it. The water jar draws his shoulders back like the oil. */
  _carries(rise){
    const h=this.hero,{pose}=h.body,held=this.off&&!h.held?this.off:h.held;
    if(held.id==='hydria'){const b=.8*rise;for(const [n,a] of [['Spine',-.045],['Spine1',-.060],['Spine2',-.035],['Neck',.075],['Head',.05]])pose.bend(n,X,a*b)}
    // Against the weight at his right he leans a little to the left.
    if(held.id==='wood')for(const [n,a] of [['Spine1',-.030],['Spine2',-.035],['Neck',.035],['Head',.02]])pose.bend(n,Z,a*rise);
    if(bothHands[held.id])return carryBoth(pose,held.mesh,h.held?h.bending:null,{rise});const was=h.held,g=h.gesture;h.held=held;
    // Some small thing that he does while he stands about does not take the wine jug out of his arms.
    if(g?.idle)h.gesture=null;try{this.carry()}finally{h.held=was;h.gesture=g}
  }
  /** One picture of the way up or down: his body, and his arms with the thing between them. */
  _way(o){
    const h=this.hero,{pose}=h.body,{mesh}=o,d=(o.sets&&o.quick?even(o.a):ease(o.a))*(1-ease(o.r)),put=(from,to)=>SIDES.forEach((s,i)=>ARM.forEach((j,n)=>{const b=pose.list[pose.at[s+j]];to?to[i][n].copy(b.q):b.q.copy(from[i][n])}));
    o.mine=false;this._body(o,d,o.sets?ease(clamp((1-o.r)*2.5))*ease(clamp(o.a*1.6)):ease(clamp(o.a*2.4))*(1-ease(clamp(o.r*1.6-.35))));this._after(o,d);put(null,o.own);
    const held=h.held;if(o.sets)h.held=null;this._carries(ease(o.r));h.held=held;o.M.copy(mesh.position);o.MQ.copy(mesh.quaternion);put(null,o.borne);
    // Where his hands are before his head is levelled: his shoulders hang on his neck, and hero-jolt.js puts the hands back there.
    SIDES.forEach((s,i)=>{const b=pose.list[pose.at[s+'_Hand']],k=o.bare[i];k.P.copy(b.P);k.Q.copy(b.Q);k.E.copy(pose.P(s+'_Forearm')).sub(pose.P(s+'_UpperArm')).normalize()});if(o.hung&&!o.bare[SIDES.indexOf('R')].seated)this._hangs(o);
    const back=a=>{put(a);for(const s of SIDES)pose.refresh(pose.at[s+'_UpperArm'])};if(!o.known){o.S.copy(o.M);o.Qs.copy(o.MQ)}
    back(o.own);this._hold(o);
    // hero-gear.js seats it as if it were at his breast already; then it is taken to where it is.
    mesh.userData.way=seat=>{
      if(o.id!=='jug')back(o.borne);mesh.position.copy(o.M);mesh.quaternion.copy(o.MQ);
      // The light grip on the way to it is his own: hero-gear.js is not to take the hand for one that a gesture has.
      const L=pose.Lhand,asked=L.asked;if(o.mine)L.asked=false;SIDES.forEach((s,i)=>o.bare[i].at.copy(pose.P(s+'_Hand')));seat();L.asked=asked;
      // A hand that the seat has taken somewhere is there.
      SIDES.forEach((s,i)=>{const b=pose.list[pose.at[s+'_Hand']],k=o.bare[i];if(k.seated=o.id==='jug'||k.at.distanceToSquared(b.P)>1e-10){k.P.copy(b.P);k.Q.copy(b.Q);k.E.copy(pose.P(s+'_Forearm')).sub(pose.P(s+'_UpperArm')).normalize()}});
      // Bent low his arms are too far from the wine jug for hero-gear.js: then he holds it as he did a moment ago.
      const off=o.id==='pot'&&o.rel.R&&mesh.position.equals(o.M);if(off)mesh.position.add(o.at);else o.at.copy(mesh.position).sub(o.M);
      o.S.copy(mesh.position);if(o.from)o.Qs.copy(o.from.Q);else if(!off)o.Qs.copy(mesh.quaternion);o.known=true;
      // Where a hand holds it. Once that lets go, the place it goes away from stays the same.
      if(!o.from&&!off&&(!o.sets||o.a>=1||!o.rel.R))for(const s of o.two?SIDES:['R']){if(s==='L'&&o.rel.L&&o.left<1)continue;if(s==='R'&&o.kept)continue;const b=o.bare[SIDES.indexOf(s)],k=o.rel[s]??={P:V(),Q:Q(),E:V()};q.copy(o.Qs).invert();k.P.copy(b.P).sub(o.S).applyQuaternion(q);k.Q.copy(q).multiply(b.Q);k.E.copy(b.E)}
      const f=HUNG(o.id);if(f&&(!o.sets||o.a>=1||!o.hung)){
        const b=pose.list[pose.at.R_Hand],k=o.rel.R;o.hung=true;q.copy(f.turn_??=new Quaternion(...f.turn)).invert();k.P.fromArray(f.at).negate().applyQuaternion(q);k.Q.copy(q).multiply(b.Q0);
        this._hangs(o);
      }
      back(o.own);this._hold(o);
    };
  }
  /** What stands lower than his arm goes from there: his back bends farther, all the way down, so that his hand is with it at the ground. */
  _after(o,d){
    if(!LOWS[o.id])return;if(o.rel.R){this._ground(o,_c,_t);o.stoops=clamp((BENT-Math.max(LOWS[o.id],_g.copy(o.rel.R.P).applyQuaternion(_t).y+_c.y))/.21,0,1.25)}
    const {pose}=this.hero.body,k=(o.stoops??0)*d;if(k<.002)return;if(!o.two)trunk({p:pose,m:this.hero.motion,w:1,t:o.t},{side:.20*k});for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,k/3);pose.bend('Head',X,-.6*k); // not the neck: his shoulders hang on it
  }
  /** The thing on its handle, hung from his own hand. */
  _hangs(o){const k=o.rel.R,b=o.bare[SIDES.indexOf('R')];o.Qs.copy(b.Q).multiply(q2.copy(k.Q).invert());o.S.copy(b.P).sub(_g.copy(k.P).applyQuaternion(o.Qs))}
  _hold(o){
    // Once fingers have closed, take up the weight before straightening.
    // On the way down the feet and knees arrest the load early. The last
    // few centimetres settle slowly. Quick grabs keep their short timing.
    const {pose}=this.hero.body,{mesh}=o;
    const load=!o.quick&&this.hero.embodied&&loads[o.id],vessel=load&&o.id==='pot';
    const k=ease(vessel?o.r-.095*4*o.r*(1-o.r):o.r);
    this._ground(o,o.P,o.Q);
    // Close past the knees and the belly, not through them.
    // The carry pose itself rises as the knees straighten. Blending
    // against that moving target twice leaves the pot behind the arms.
    const height=load?mix(o.P.y,o.S.y,ease(clamp(o.r*load.rise))):0;
    o.P.lerp(o.S,k);if(load)o.P.y=height;
    o.P.z+=(load?load.clear:o.two?.10:0)*Math.sin(Math.PI*k);if(!o.two)o.P.x-=.05*Math.sin(Math.PI*k);o.Q.slerp(o.Qs,k);
    if(o.from){
      const blend=1-go(o.t,0,.28);
      o.P.lerp(o.from.P,blend);o.Q.slerp(o.from.Q,blend);
    }
    // It does not go down faster than his arm comes after it: until just before the ground it stays within its reach.
    if(o.sets&&o.rel.R&&o.r>0){const w=(LOWS[o.id]?go(o.r,0,.14):go(o.r,.02,.30))*(1-go(o.r,.80,1));_g.copy(o.rel.R.P).applyQuaternion(o.Q).add(o.P);_d.copy(pose.P('R_UpperArm')).sub(_g);const far=_d.length();if(far>REACHES)o.P.addScaledVector(_d,(1-REACHES/far)*w)}
    mesh.position.copy(o.P);mesh.quaternion.copy(o.Q);
    // It stands and he walks on: his hand goes after it a little and no farther.
    let P=o.P;if(o.sets&&o.quick&&o.r<=0){o.met??=o.P.clone();_c.copy(o.P).sub(o.met);P=_p.copy(o.met).addScaledVector(_c,1/(1+_c.length()/ASIDE.after))}
    o.left=o.sets?1-(o.by??0)*go(1-o.r,0,.70):1;
    for(const s of o.two?SIDES:['R']){
      const rel=o.rel[s],e=(o.sets&&o.quick?even(o.a):ease(o.a))*(s==='L'?o.left:1);if(!rel||e<.002)continue;const g=s==='L'?1:-1,S=pose.P(s+'_UpperArm'),H=pose.P(s+'_Hand');
      _g.copy(rel.P).applyQuaternion(o.Q).add(P);_g.y+=Math.max(0,(LOWS[o.id]??LOW)-_g.y)*(1-ease(clamp(o.r*2.2)));_t.copy(o.Q).multiply(rel.Q);
      _d.copy(pose.P(s+'_Forearm')).sub(S).normalize();if(o.id==='pot'&&s==='L'&&this.hero.embodied)_e.set(1,.21,.16);
      else _e.set(g*.75,-.25,-.6);
      _e.lerp(rel.E,k);_e.lerpVectors(_d,_e,e);
      // Clear the widest ring before cupping the narrower foot.
      if(vessel&&s==='L')_g.x+=(.010+.020*go(o.r,.20,.36))*(1-go(o.r,.38,.59))*e;
      _g.lerpVectors(H,_g,e);_g.x+=g*.06*Math.sin(Math.PI*e);_t.slerp(q2.copy(pose.Q(s+'_Hand')),1-e);
      pose.limb(s+'_UpperArm',s+'_Forearm',s+'_Hand',_g.clone(),_e.clone());pose.setQ(s+'_Hand',_t);
      // Down at the ground the forearm comes from above: the hand turns on the handle as far as a wrist does not.
      const F=pose.P(s+'_Forearm');_c.copy(pose.hold(s,_h)).sub(pose.P(s+'_Hand')).normalize();_d.copy(pose.P(s+'_Hand')).sub(F).normalize();const bent=_c.angleTo(_d),over=(bent-.75)*(1-k)*e;if(over>0){_h.copy(pose.hold(s,_h));pose.bend(s+'_Hand',_e.copy(_c).cross(_d).normalize(),over);_g.copy(pose.P(s+'_Hand')).add(_h).sub(pose.hold(s,_d));q2.copy(pose.Q(s+'_Hand'));_e.copy(F).sub(S);pose.limb(s+'_UpperArm',s+'_Forearm',s+'_Hand',_g.clone(),_e.clone());pose.setQ(s+'_Hand',q2)}
      const fit=!o.two&&HUNG(o.id);
      if(o.from&&s==='R')wrapHandle(pose,s,o.from.grip,e,true);
      else if(fit)wrapHandle(pose,s,fit.shape,e,o.sets);
      else if(e<.9){if(s==='L')o.mine=!pose.Lhand.asked||o.mine;pose.grip(s,.12)}
      else if(vessel&&s==='L'){pose.Lhand.want.set(FIT.pot.L.shape);pose.Lhand.asked=true}
      else if(!o.two)pose.grip(s,.8);
    }
  }
  /** After everything: what hangs on a handle leaves the ground with the hand, not before. */
  _stays(){
    for(const o of [this.now,this.off]){if(!o||o.two||!o.place||o.done)continue;const {position:p,quaternion:r}=o.mesh,k=this.off&&o===this.now?0:ease(clamp(o.r/.30));p.lerpVectors(o.P,_g.copy(p),k);r.slerpQuaternions(o.Q,q.copy(r),k)}
  }
  /** The legs do it: hips back and down, the back leans over no farther than it must; and back up out of the knees. */
  _body(o,d,eyes){
    const h=this.hero,m=h.motion,c={p:h.body.pose,m,w:1,t:o.t},two=o.two,s=o.shape??=shape(o.mesh,this._lies(o.id)),k=o.deep=mix(o.deep??1,o.quick&&m.moving?ASIDE.deep:1,.18),by=o.sets?(o.by??0)*d:0;
    // How far down his hands have to go for it.
    m.toLocal(o.place,_g);const top=two?Math.min(s.tall*.62,.30):s.low,low=clamp((1.0-top)/.8);
    if(!o.stands&&!m.moving&&!o.quick){o.stands=true;m.stand?.ask(two?{L:{x:.175,z:.05,yaw:.42},R:{x:-.175,z:-.05,yaw:.44}}:{L:{x:.12,z:.12,yaw:.12},R:{x:-.13,z:-.10,yaw:.24}},{took:.26})}
    look(c,two?0:-.24*eyes,(two?.34:.30)*eyes*(1-.35*d));d*=k;
    if(two){stoop(c,{down:.47*low*d,fore:-.09*low*d,bow:(.34+.74*low)*d,turn:-ASIDE.turn*by,roll:.06*by});if(by)trunk(c,{side:ASIDE.lean*by})}
    else stoop(c,{down:.48*low*d,fore:-.04*d,side:.035*d,bow:(.12+.70*low)*d,turn:-.26*d,roll:.06*d}),trunk(c,{side:.24*low*d+(ASIDE.lean-.20)*by});
  }
}
