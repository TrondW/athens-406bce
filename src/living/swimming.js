// How people swim here: from what depth, how fast, how long their arms last, and
// the strokes themselves. Breast to the water, the head up, one arm after the
// other over it, the legs kicking: so swim the men on the amphora of the
// Andokides painter (Louvre F 203) and those in the sea battles on the vases.
// How fast, how long and where they turn back is OURS. Lykos (game/hero-swim.js)
// and Mikon (cast.js, folk-clips.js) both swim by this; the boy paddles, his
// arms under the water. (His tunic was never woven for an arm held over the
// head: it would stand off him like a sail.)
import {Vector3} from 'three';
import {axes} from '../game/hero-pose.js';
import {Spring,clamp,mix,smooth} from '../game/hero-gait.js';
import {coastDistance,coastElevation} from '../geo/attic-coast.js';

const {X,Z}=axes,TAU=Math.PI*2;
/** Metres of water for a man of 1.8 m: deeper than FLOAT he swims, in less than STAND he has found his feet again. */
export const FLOAT=1.17,STAND=1.02;
export const PACE={wade:.78,easy:.85,strong:1.35}; // m/s
/** m past the place where he can still stand: a word, the current that stops him, and where it carries him back. */
export const TURN={word:34,slack:30,stop:58};
export const HEAVY=7,DRY=40; // s: wet wool pulls at him, and shows

/**
 * How far out at sea a place is. o.out: metres past the line where a man can
 * stand, o.deep: the water there. slope: also which way leads out, o.x, o.z.
 */
export function offing(x,z,o={},slope=false){
  const d=-coastDistance(x,z);o.x=o.z=0;if(d<=0){o.out=o.deep=0;if(!slope)return o}
  else{o.deep=Math.max(.01,-coastElevation(x,z,0));o.out=Math.max(0,d-d*Math.min(1,FLOAT/o.deep))}
  if(slope){const a=coastDistance(x-1,z)-coastDistance(x+1,z),b=coastDistance(x,z-1)-coastDistance(x,z+1),l=Math.hypot(a,b)||1;o.x=a/l;o.z=b/l}
  return o;
}

/** Whether somebody stands, wades or swims, how far he has gone over from one to the other, and how his arms do. No body in it. */
export class Swimmer{
  constructor(height=1){this.height=height;this.reset()}
  reset(){this.on=false;this.depth=0;this.w=new Spring();this.lie=new Spring();this.dip=new Spring();this.phase=0;this.arms=1;this.tired=false;this.long=0;this.wet=0;this.heavy=0;this.t=0;this.side=0}
  /** 'dry', 'splash' to the knee, 'wade' to where he floats, 'swim'. */
  get state(){return this.on?'swim':this.depth<.03?'dry':this.depth<.5*this.height?'splash':'wade'}
  /** depth: water over the ground he has under his feet. True if he has just begun or ended to swim. */
  feel(depth){
    this.depth=Math.max(0,depth);const on=this.on?depth>STAND*this.height:depth>FLOAT*this.height,turned=on!==this.on;this.on=on;return turned;
  }
  /** What is left of a speed on foot, in water or out of it with wet clothes. */
  walk(top){
    const d=this.depth/this.height;
    if(d>.05)top=mix(mix(top,Math.min(top,.62*top+.35),smooth(d,.05,.5)),Math.min(top,PACE.wade),smooth(d,.42,.92));
    return top*(1-.24*Math.min(1,this.heavy/HEAVY)*(1-smooth(d,.05,.3)));
  }
  /** speed: over the water. hard: he wants to go faster. Returns the speed his arms give him. */
  step(dt,{speed=0,go=false,hard=false}={}){
    this.t+=dt;
    const pull=this.on&&go&&hard&&!this.tired;
    this.arms=clamp(this.arms+(pull?-dt/14:dt/(this.on?go?26:12:8)));if(this.arms<=0)this.tired=true;else if(this.arms>.4)this.tired=false;
    this.long=this.on&&go?this.long+dt:Math.max(0,this.long-dt*(this.on?1:6));
    this.w.to(this.on?1:0,4.5,dt);this.lie.to(this.on?smooth(speed,.10,.55):0,3.4,dt);this.dip.to(0,3.6,dt);
    const lie=this.lie.x,beat=lie*Math.max(.34,speed/(speed>1?1.9:1.72)),was=this.phase;this.phase=(was+beat*dt)%1;
    this.side=lie>.45&&this.w.x>.6?this.phase<was?1:was<.5&&this.phase>=.5?-1:0:0; // a hand goes in: 1 the left, -1 the right
    const under=clamp(this.depth/this.height,0,1.2);
    if(under>.12){this.wet=Math.max(this.wet,Math.min(1,under/.9));if(under>.5)this.heavy=HEAVY}else{this.wet=Math.max(0,this.wet-dt/DRY);this.heavy=Math.max(0,this.heavy-dt)}
    return (pull?PACE.strong:PACE.easy)*mix(1,.78,smooth(this.long,120,240))*this.height**.5;
  }
  /** Small swell under him, metres. The sea itself is drawn flat. */
  swell(x,z){const t=this.t;return .020*Math.sin(t*1.25+x*.55)+.011*Math.sin(t*2.1+z*.8+1)}
}

// ---- the body ----
/** Values that come round again, by the phase of the stroke: no corners. rows: [phase, value ...]. */
export class Round{
  constructor(rows){
    this.t=rows.map(r=>r[0]);this.x=rows.map(r=>r.slice(1));const n=rows.length;this.m=this.x[0].length;this.out=new Array(this.m);
    this.d=this.x.map((_,i)=>{const a=(i+n-1)%n,b=(i+1)%n,h=(this.t[b]-this.t[a]+1)%1;return this.x[i].map((_,k)=>(this.x[b][k]-this.x[a][k])/h)});
  }
  at(p){
    const {t,x,d,m,out}=this,n=t.length;p-=Math.floor(p);let i=n-1;while(i>0&&t[i]>p)i--;const j=(i+1)%n,h=(t[j]-t[i]+1)%1||1,u=(p-t[i])/h,u2=u*u,u3=u2*u;
    for(let k=0;k<m;k++)out[k]=(2*u3-3*u2+1)*x[i][k]+(u3-2*u2+u)*h*d[i][k]+(3*u2-2*u3)*x[j][k]+(u3-u2)*h*d[j][k];return out;
  }
}
// One arm, from the hand going in: outwards of the shoulder, over the water, ahead of the shoulder; which way the fingers point (out, up, ahead); how far the elbow is lifted.
const ARM=new Round([
  [.00, .015,-.02, .52, .00,-.20, 1.0,.35],[.12, .015,-.09, .56, .00,-.22, 1.0,.15],[.27, .045,-.31, .42, .00,-.85, .55,.05],[.42,-.010,-.50, .08, -.10,-1.0,.05,.05],
  [.55, .050,-.36,-.27, .00,-.80,-.55,.20],[.64, .115,-.07,-.35, .10,-.55,-.85,.75],[.73, .235, .15,-.22, .20,-.90,-.25,1.0],[.83, .270, .25, .07, .05,-.62, .75,1.0],[.93, .130, .15, .37, .00,-.32, 1.0,.75]]);
// The boy's: round and round before his breast, all of it in the water, the elbows below the hands' way.
const PADDLE=new Round([
  [.00, .015,-.07, .45, .00,-.15, 1.0,-.75],[.20, .015,-.19, .43, .00,-.60, .80,-.75],[.42, .030,-.34, .25, .00,-1.0, .25,-.70],
  [.60, .050,-.32, .10, .00,-.70, .60,-.70],[.78, .050,-.18, .17, .00,-.15, 1.0,-.75],[.90, .030,-.09, .33, .00, .00, 1.0,-.75]]);
const a=new Vector3(),b=new Vector3(),c=new Vector3(),e=new Vector3(),f=new Vector3(),th=new Vector3();
/** Treading water comes round again after 1/BEAT seconds: three turns of the legs, two of the hands. */
export const BEAT=.34;
/**
 * Draws a swimmer into r, which lies at rest: {at(joint), bend, limb, reach, move(joint, place)}.
 * S: the water over his origin, metres of the 1.8 m body. lie: 0 he treads
 * water, upright; 1 he goes. short: arms and legs of a child, against a man's.
 * paddle: he paddles, not so flat, his arms under the water.
 */
export function stroke(r,{S,phase=0,lie=1,time=0,short=1,quick=1,paddle=false}){
  const flat=lie*(paddle?.78:1),roll=(paddle?.16:.40)*Math.cos(TAU*(phase-.80))*lie,pitch=mix(.13,1.17,flat),k=short,up=1-lie,tread=time*3*BEAT*quick;
  const nod=.02*Math.sin(TAU*2*phase)*lie;
  r.move('Pelvis',a.set(0,S+k*(mix(-.555,-.265,flat)+.012*Math.sin(TAU*2*tread)*up),k*mix(-.03,-.34,flat)));
  r.bend('Pelvis',X,pitch);r.bend('Pelvis',Z,roll*.42);
  for(const n of ['Spine','Spine1','Spine2']){r.bend(n,X,mix(-.03,-.105,flat));r.bend(n,Z,roll*.19)}
  // The face stays level and looks where he goes.
  r.bend('Neck',X,mix(-.03,-.41,flat)+nod);r.bend('Head',X,mix(-.05,-.42,flat)-nod);r.bend('Neck',Z,-roll*.38);r.bend('Head',Z,-roll*.52);
  for(const [side,x] of [['L',1],['R',-1]]){
    const p=phase+(x>0?0:.5);
    // ---- legs: from the hip, three beats to an arm; or treading, one shin after the other in a circle ----
    {const h=r.at(side+'_Thigh'),beat=TAU*(3*phase+(x>0?0:.5)),turn=TAU*(tread+(x>0?0:.5))*x;
      b.set(x*.02,-.10+.115*Math.sin(beat),-.735+.03*Math.cos(beat));c.set(x*(.15+.10*Math.cos(turn)),-.60+.07*Math.cos(turn+.6),.10+.15*Math.sin(turn));
      b.lerp(c,up).multiplyScalar(k).add(h);e.set(x*mix(.12,.55,up),mix(-1,.05,up),mix(-.15,1,up));
      r.limb(side+'_Thigh',side+'_Calf',side+'_Foot',b,e);r.bend(side+'_Foot',X,mix(.35,.95,lie))}
    // ---- arms ----
    const v=(paddle?PADDLE:ARM).at(p),s=r.at(side+'_UpperArm'),scull=TAU*(time*2*BEAT*quick),out=.5+.5*Math.sin(scull);
    b.set(s.x+x*v[0]*k,S+v[1]*k,s.z+v[2]*k);c.set(s.x+x*(.13+.24*out)*k,S+(-.075+.03*Math.cos(scull))*k,s.z+(.36-.10*out)*k);b.lerp(c,up);
    e.set(x*mix(.75,.9,up),mix(mix(.15,1.15,v[6]),-.55,up),mix(-.15,-.45,up));
    f.set(x*mix(v[3],.30,up),mix(v[4],-.05,up),mix(v[5],1,up));th.set(-x,mix(0,.30*Math.cos(scull),up),mix(.12,.1,up));
    r.reach(side,b,{elbow:e,fingers:f,thumb:th});
  }
}
