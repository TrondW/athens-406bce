// The mantle: one woollen rectangle with a woven border, thrown from the right hip over the left shoulder, its two ends
// before and behind the left arm (reports/hero10/dress-sheet.md). It is one cloth in several ways of wearing it, each
// hung once by the slow loom (pipeline/cloth/hero_drape.py, mantle): the same threads, so he goes from one to the next
// without a new mesh, the cloth is drawn there by his hands (hero-cloth-solver.js, change()).
//
//   buildMantle(ctx, make, tunic) → {mesh, follow(dt, motion), reset(), detail(n), take(old), dispose(), way}
//
//   picture    standing, walking, talking: the left forearm carries it (hero-carry-arm.js)
//   gathered   running and jumping: the left hand holds the front at the breastbone, the lower edge comes up
//   girt       both hands free (climbing, riding, work): rolled round the hips
//   off        in the water and in bed
//
// Which one: motion.wraps, if somebody sets it ('girt' before he takes hold of a rope), else what he can see himself: how
// fast he is, whether he lies, whether somebody else moves his body.
import {Matrix4,Vector3} from 'three';
import {garment} from './hero-loom.js';
import {look} from './hero-weave.js';
import {byColumns} from './hero-cloth-solver.js';
import {carryArm,helpArm,gatherArm,ARMS} from './hero-carry-arm.js';

// What the dress sheet says and the wardrobe does not. A mantle that is not named here is a plain one of its colour.
export const OWN={
  'm-madder':{colour:0x8c382b,threads:[1050,1000],slub:.045,mottle:.075,fuzz:.80,through:.022,relief:.95,band:{from:.0085,width:.044,pattern:'lines',colour:0xc09a78,second:0x8a5040}},
  'm-old':{threads:[800,700],slub:.12,mottle:.15,fuzz:.7,relief:1.5},
  'm-white':{threads:[1200,1100],slub:.05,mottle:.04,fuzz:.6,through:.09},
};

export const drapes=make=>make.cut==='rectangle'||make.cut==='mantle';

export async function buildMantle(ctx,make,tunic,Hanging){
  const {breath}=ctx,g=await garment('madder'),scale=.955,own={slub:.08,mottle:.08,fuzz:.7,relief:1.2,threads:[1000,950],...OWN[make.id]};
  const numbers=look({...own,colour:own.colour??make.colour,threads:own.threads.map(n=>n*scale),size:[(g.grid[1]-1)*g.step,(g.grid[0]-1)*g.step],belt:0,slot:-1,neck:[0,0],
    band:own.band??(make.border?{from:make.border.from/scale,width:make.border.width/scale,pattern:'lines',...make.border}:null),all:true,salt:0,dust:(make.dust??0)*.5});
  const h=await Hanging.on(ctx,g,numbers,{bend:13,damp:1.6,memory:1.2,room:.020,top:.018,drag:.24,settling:140,cap:0,haste:9,home:25,bounce:.40,rise:.07},make.colour);await breath();await h.make('hero-mantle');h.mesh.userData.wet=[.50,-.30];
  // What hangs clear of him in the drape and comes to his back at a run keeps so far off him that his tunic
  // has room between with its folds: pressed into his skin, that would show him bare. Nor does what was laid far off come much nearer than it lay.
  for(const way of WAYS){const s=h.solver,w=s.way(ways(g,way));s.fit(w);if(way!=='girt')for(let q=0;q<w.touching;q++){const d=s.gaps[q];w.roomAt[q]=d>8?s.room+.014:Math.max(w.roomAt[q],Math.min(s.room+.008,d-.0015))}await breath()}h.solver.change(g,0);
  return new Mantle(ctx,h,tunic,numbers);
}
const WAYS=['picture','gathered','girt'],ways=(g,way)=>g.ways?.[way]??g;
// How long his hands need for it, in seconds, by where it goes.
const TAKES={picture:1.45,gathered:.6,girt:1.35};

class Mantle{
  constructor(ctx,h,tunic,numbers){
    this.ctx=ctx;this.h=h;this.mesh=h.mesh;this.tunic=tunic;this.numbers=numbers;this.way='picture';this.laid='picture';this.last='picture';this.hold=1;this.fast=0;this.stood=0;this.clock=-1;this.gone=0;this.up=new Vector3();this.at=[...ARMS.picture.at];this.grip=ARMS.picture.grip;
    // Where it hangs free of his arm and shoulder it is always the upper one.
    const s=h.solver,g=h.g;s.veil=s.put(new Float32Array(s.n));
    this.loose=0;s.joints=M=>this.stay(M);
    // How far along the cloth: the end that he threw last lies over the one that he began with, and the border is turned outward over the wool.
    this.along=new Float32Array(s.n);this.begun=new Uint8Array(s.n);this.turned=new Uint8Array(s.n);let top=0;for(let q=0;q<g.direct.length;q+=2)top=Math.max(top,Math.floor(g.direct[q]/g.wide));for(let q=0;q<g.direct.length;q+=2){const p=g.direct[q],i=g.direct[q+1],u=this.along[i]=p%g.wide/g.wide,v=Math.floor(p/g.wide)/(g.high-1);this.begun[i]=u<FIRST+SLANT*v?1:0;this.turned[i]=p>=(top-1)*g.wide&&u>.24&&u<.62?1:0}this.cover(1);
  }
  /** His left hand holds the front, before the waist or at a run at the breastbone. When that hand is somewhere else, at a gesture or with the staff at
   *  his side, the front stays where it was held and goes with his trunk: the joints from the elbow on count for it as they lay in the drape. Led by that
   *  hand it stood a third of a metre before him at a run, and standing it was torn into ragged points at his wrist. */
  stay(M){
    const {solver,g}=this.h,k=solver.gone,on=way=>(this.laid===way?k:0)+(this.last===way?1-k:0),low=on('picture'),high=on('gathered'),all=low+high;if(all<=0){this.loose=0;return}
    const S=this.stays??=(()=>{const at=n=>g.bones.indexOf(n),bend=g.used.filter(j=>/^L_(Forearm|elbow|turn|wrist|Hand|Finger|bend)/.test(g.bones[j]));
      const held=(way,trunk)=>{const st=ways(g,way).stance??g.stance,of=j=>{const o=new Float32Array(16);byColumns(st[j],o,0);o[15]=1;return new Matrix4().fromArray(o)},from=at(trunk),back=of(from).invert();return {from,hand:back.clone().multiply(of(at('L_Hand'))),to:bend.map(j=>back.clone().multiply(of(j)))}};
      return {hand:at('L_Hand'),bend,low:held('picture','Spine'),high:held('gathered','Spine2')}})();
    // Where it is held: in going from one place to the other, between the two.
    const place=(h,m)=>{_a.fromArray(M,16*h.from).elements[15]=1;return _b.multiplyMatrices(_a,m).elements},mix=(i,o)=>{o.fill(0);for(const [h,w] of [[S.low,low/all],[S.high,high/all]])if(w>0){const e=place(h,i<0?h.hand:h.to[i]);for(let c=0;c<16;c++)o[c]+=e[c]*w}return o};
    // While he has it in his hand before his waist, that place goes to where the hand is; from there on it stays.
    const r=this.lent>=1&&this.hold>.98&&low>=1?1-Math.exp(-6*this.dt):0;if(r>0){const h=S.low,b=_a.fromArray(M,16*h.from);b.elements[15]=1;b.invert();const own=(j,m)=>{_b.fromArray(M,16*j).elements[15]=1;_b.premultiply(b);for(let c=0;c<16;c++)m.elements[c]+=(_b.elements[c]-m.elements[c])*r};own(S.hand,h.hand);S.bend.forEach((j,i)=>own(j,h.to[i]))}
    const o=16*S.hand,p=_p.copy(this.ctx.pose.list[this.ctx.pose.at.L_Hand].P0),n=mix(-1,_m),off=r=>(M[o+r]-n[r])*p.x+(M[o+4+r]-n[4+r])*p.y+(M[o+8+r]-n[8+r])*p.z+M[o+12+r]-n[12+r],x=Math.max(1-(this.lent??1),Math.min(1,(Math.hypot(off(0),off(1),off(2))-.05)/.12));
    const e=all*x*x*(3-2*x);this.loose=e;if(e<=0)return;
    S.bend.forEach((j,i)=>{const b=mix(i,_m);for(let c=0;c<4;c++)for(let r=0;r<3;r++)M[16*j+4*c+r]+=(b[4*c+r]-M[16*j+4*c+r])*e});
  }
  /** What he wants to do with it, seen from how he moves. */
  wish(dt,motion){
    if(motion?.wraps)return motion.wraps;const pose=this.ctx.pose,up=this.up.copy(pose.P('Neck')).sub(pose.P('Pelvis')),lies=up.y/(up.length()+1e-6)<.62;this.low=lies?(this.low??0)+dt:0;if(this.low>.7)return 'off';if(lies)return 'gathered';
    if(this.busy(dt,motion))return 'girt';
    const v=motion?.speed??0;this.fast=v>(this.fast?2.8:3.4)||(motion?.air??0)>.5;return this.fast?'gathered':this.way==='girt'&&v>1.2?'girt':'picture';
  }
  /** Has he both hands full? On a horse the thighs lie forward; whoever hangs on a wall has both hands over his neck, and then rises without a step. */
  busy(dt,motion){
    const P=n=>this.ctx.pose.P(n),y=P('Pelvis').y,up=motion?.y??0,rose=dt>0?(up-(this.high??up))/dt:0;this.high=up;
    const still=motion&&!motion.moving&&!(motion.air>.05),rides=still&&motion.riding?.u>.1&&Math.min(P('L_Calf').y,P('R_Calf').y)>y-.36,neck=P('Neck').y-.06,hangs=still&&motion.speed===0&&(this.full>0&&rose>.12&&rose<6||P('L_Hand').y>neck&&P('R_Hand').y>neck);
    this.full=rides||hangs?Math.min(1,(this.full>0?this.full:0)+dt*6):Math.max(0,(this.full??0)-dt*1.4);this.stood=rides||hangs||this.full>.5&&this.stood?1:0;return this.stood>0&&this.full>.6;
  }
  /** His arms, before the clothes are laid on him and before the staff or a load asks for the same hand. */
  before(dt,motion){
    this.dt=dt;const {h,ctx}=this,s=h.solver,want=this.wish(dt,motion);if(want!==this.way&&s.gone>=1)this.turn(want);
    // His arms: the left one carries it, the right one helps while it is taken from one place to the next.
    const arm=ARMS[this.way],k=1-Math.exp(-9*dt);this.hold+=((arm?1:0)-this.hold)*k;if(arm){for(let i=0;i<3;i++)this.at[i]+=(arm.at[i]-this.at[i])*k;this.grip+=(arm.grip-this.grip)*k}
    // Whoever does something with that hand has it, and the mantle waits: a jar, a gesture, a rope. pose.Lhand.lent says that only the mantle has asked for it (hero-staff.js).
    // While he talks the right hand does it alone: that is what an Athenian learnt to do in a mantle.
    const L=ctx.pose.Lhand,load=ctx.root.children.find(m=>m.name==='hero-held')?.userData.load,theirs=L.asked&&!(motion?.talking>.3)||!!load&&load!=='wood'&&load!=='billet',calm=motion?.gesture&&!(motion.speed>.3),lets=calm?.34:.14;this.lent=Math.max(0,Math.min(1,(this.lent??1)+(theirs?-dt/lets:dt/.34)));L.lent=!theirs&&this.stood===0&&this.hold>.5;
    if(this.stood===0){carryArm(ctx.pose,this.hold*this.lent,this,!theirs);if(s.gone<1&&this.laid==='girt'!==(this.last==='girt'))helpArm(ctx.pose,this.laid==='girt'?s.gone:1-s.gone)}
  }
  follow(dt,motion){
    const {h,ctx}=this,s=h.solver;
    // Taken off: his hands draw it off the shoulder into a bundle, and the bundle he lays aside. Put on: the same backwards.
    const out=this.way==='off'&&(this.laid==='girt'&&s.gone>=.80)?1:0;if(this.gone!==out){this.gone=Math.max(0,Math.min(1,this.gone+Math.sign(out-this.gone)*dt/.60));this.mesh.visible=this.gone<1;if(this.gone===0||this.gone===1)this.cover(1)}
    if(this.gone>=1&&s.gone>=1)return;const was=s.gone;h.follow(dt,motion);if(this.gone>0&&this.gone<1){if(this.stood===0)gatherArm(ctx.pose,this.gone);this.draw()}
    if(was<1){const k=s.gone,e=k*k*(3-2*k);h.cloth.turned(k>=1?1:e);if(k>=1)h.cloth.wear(name(this.laid),name(this.laid));this.cover(e)}
  }
  /** Taken off for good: before his belly he draws it hand over hand into his right hand, the end first, round him and not
   *  through him, until nothing hangs any more. From behind his own body hides it. The net is drawn, not simulated. */
  draw(){
    const {h}=this,{wide,high}=h.g,s=h.solver,c=h.cloth;c.write(s.picture());const p=c.net,pose=this.ctx.pose,H=pose.P('R_Hand'),B=pose.P('Pelvis'),hx=H.x-B.x,hz=H.z-B.z,A=Math.atan2(hx,hz),R=Math.hypot(hx,hz);
    for(let r=0;r<high;r++)for(let i=0;i<wide;i++){
      const o=4*(r*wide+i),k=Math.max(0,Math.min(1,this.gone*1.8-.8*(1-i/wide))),e=k*k*(3-2*k);if(e<=0)continue;const x=p[o]-B.x,z=p[o+2]-B.z,a=Math.atan2(x,z),l=Math.hypot(x,z),d=Math.atan2(Math.sin(A-a),Math.cos(A-a)),b=a+d*e,q=l+(R-l)*e;
      p[o]=B.x+Math.sin(b)*q;p[o+2]=B.z+Math.cos(b)*q;p[o+1]+=(H.y-.03-p[o+1])*e}
  }
  turn(way){
    const s=this.h.solver;this.way=way;if(way==='off')way='girt';if(way===this.laid)return;this.last=this.laid;this.laid=way;
    // He takes it up again: the bundle at his hip first, then over the shoulder.
    if(this.gone>=1&&this.last==='girt'&&!s.fresh){s.reset(this.ctx.pose);this.gone=.99}
    if(this.gone>=1||s.fresh){s.change(ways(this.h.g,way),0);s.fresh=true;this.h.cloth.wear(name(way),name(way));this.last=way;this.cover(1);return}
    s.change(ways(this.h.g,way),TAKES[way]);this.h.cloth.wear(name(way),name(this.last));this.h.cloth.turned(0);
  }
  /** The tunic lies under it, wherever it is (ClothSolver.under), as far as he has it on. */
  cover(k){
    const T=this.tunic.solver,s=this.h.solver;T.under(this.gone<1?s:null,1-this.gone,this.laid==='girt'?1:this.last==='girt'?1-k:0);T.asleep=false;if(k>=1)s.wearing.st.stray.forEach((v,i)=>{const u=this.along[i];s.veil[i]=this.begun[i]?(s.wearing.rest[3*i+1]>1.25?.30:.12):v>100&&u>.33?-1:u>.55?s.wearing.rest[3*i+1]<.94?-.85:-.7:s.wearing.rest[3*i+1]<.94?-.6:u<.5&&s.wearing.rest[3*i]<.35*(s.wearing.rest[3*i+1]-.94)?-.2:-.45;if(this.turned[i])s.veil[i]=u<.5?-1:Math.max(-1,s.veil[i]-.3)});
    const over=this.laid!=='girt'&&this.gone<1;T.shelter(over?s:null);this.mesh.userData.back=over; // his back is under it: hero-gear.js, slings()
  }
  reset(){this.h.reset();this.hold=1}
  detail(n){this.h.cloth.detail(n)}
  /** The same mantle over another tunic, or another mantle, while he walks: worn as the last one was, and laid aside if that one was. */
  take(old){
    if(!old)return;const s=this.h.solver,o=old.h.solver;if(old.laid!==this.laid){s.change(ways(this.h.g,old.laid),0);this.h.cloth.wear(name(old.laid),name(old.laid))}
    for(const k of ['way','laid','hold','fast','gone','grip','lent','stays'])this[k]=old[k];this.last=this.laid;this.at=[...old.at];this.low=old.low;this.mesh.visible=this.gone<1;this.cover(1);if(o.gone>=1&&s.take(o))this.h.cloth.write(s.picture());
  }
  dispose(){this.h.dispose()}
}
/** Where the hidden end that he began with goes over the shoulder: so much of the cloth's length at its lower edge, and so much more at the upper. */
const FIRST=.114,SLANT=.118;
const name=way=>way==='picture'?'':way,_a=new Matrix4(),_b=new Matrix4(),_p=new Vector3(),_m=new Float64Array(16);
