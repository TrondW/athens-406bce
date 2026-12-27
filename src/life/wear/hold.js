// His hands and his clothes: the one place that knows what he holds, what he is about to put on, and whether anything of it is
// still to be done. Whoever wants something says only what is to be true (he holds this; what the wardrobe says is on him); how
// he gets there, in which order, and that nothing is left over, is decided here and nowhere else.
//   const k=handsOf(hero)           one for each body, or null where he cannot be seen
//   k.open(life,mirror)  k.close()  a page about clothes begins and ends: afterwards his hands are free, whatever was going on
//   k.hold(id)                      he takes it from the counter, folded, lets it fall open and holds it up by the shoulders
//   k.nothing()                     he puts it down again, and shows no belt
//   k.belt()                        he lifts the blouse off his belt and looks down at it, until k.nothing()
//   k.put({on,off,fold})            the wardrobe has said something else (state.js, shown): on him it is so after the next sweep
//   k.answer(place)                 what his body does when what he has on is his: nothing goes past the lens for it, and a mantle he leaves alone
//   k.rest()                        a promise: nothing is in his hands, nothing is before the lens, he wears what he is to wear
//   k.mantle(on)                    his mantle lies on the counter while he shows what is under it
//   k.stop()                        at once, in the middle of anything
//   tick(dt)                        the seconds of the game; here everything goes on, and here it is looked after (index.js)
//   prepare(hero)                   the cuts of the cloth, made while he stands before the stall, and what stands about him (sight.js)
//
// How a man puts on a tunic no net of threads shows well, so it is told as film tells it. He holds the garment itself before him
// (held.js), lifts it, and it goes past the lens (sweep.js): behind it he has it on, and is pulling it straight. There is never a
// picture with two of one garment, or with one of them half on. Whatever changes on him, changes behind such a sweep, or before
// anybody has looked.
// One state, one owner: `held` is the only cloth in his hands, `phase` what his arms do, `late` whether the body is behind the
// wardrobe. Every step that has to wait asks afterwards whether it is still wanted (run, got). stop() puts all of it back, and
// tick() looks whether somebody has taken his hands away from him, or left a cloth where nobody holds it.
import {Quaternion,Vector3} from 'three';
import {axes} from '../../game/hero-pose.js';
import {smooth} from '../../game/hero-gait.js';
import {byId,places,looks} from './catalogue.js';
import {Held,NAME,canHold,pattern,placeOf} from './held.js';
import {Sweep} from './sweep.js';
import {light,shade,whenShown} from './shade.js';
import {Outline,clothOf} from './worn.js';
import {raise,tickGirding} from './girding.js';
import {Sight} from './sight.js';
import {Mirror} from './mirror.js';
const {X,Y,Z}=axes,q=new Quaternion(),_i=new Quaternion(),a=new Vector3(),b=new Vector3();
/** Where his left hand is, from the breast: aside, up, forward. Folded on his hands, held up, above his head, at the hem, before his hips. */
const AT={counter:[.200,-.215,.300],held:[.245,.100,.330],head:[.250,.455,.330],hem:[.215,-.355,.175],waist:[.190,-.120,.290],lap:[.215,-.300,.300]};

// ---- his arms ----
const place=(pose,x,y,z,out)=>out.set(x,y,z).applyQuaternion(q.copy(pose.Q('Spine2')).multiply(_i.copy(pose.list[pose.at.Spine2].Q0).invert())).add(pose.P('Spine2'));
const elbow=new Vector3(),way=new Vector3(),fingers=new Vector3(),thumb=new Vector3(),goal=new Vector3(),from=new Vector3(),c1=new Vector3(),c2=new Vector3();
/** A hand and as much of the forearm as may touch him: so far from the cloth that he wears, in metres. */
const HAND=.050,ARM=.052,ARM_OF=['_UpperArm','_Forearm','_Hand'];
/** A hand to a place before his breast, by w. The elbow leaves from where it is, and goes out as far as the cloth asks. */
function reach(pose,side,[x,y,z],w,f,t,grip,round,again=false){
  if(w<=.001)return;
  // Shoulder and elbow take over a part of the turn each time that he reaches (hero-pose.js, share): each try begins with the arm as it hung.
  const arm=ARM_OF.map(n=>pose.list[pose.at[side+n]]),hung=(round.hung??={})[side]??=arm.map(b=>b.q.clone()),hang=()=>{arm.forEach((b,i)=>b.q.copy(hung[i]));pose.refresh(pose.at[side+ARM_OF[0]])};if(again)hang();else arm.forEach((b,i)=>hung[i].copy(b.q));
  const s=side==='L'?1:-1,S=pose.P(side+'_UpperArm'),H=pose.P(side+'_Hand');from.copy(pose.hold(side));place(pose,x,y,z,goal);round.clear(goal,HAND);
  elbow.copy(pose.P(side+'_Forearm')).sub(S);a.copy(H).sub(S).normalize();elbow.addScaledVector(a,-elbow.dot(a));if(elbow.lengthSq()<1e-6)elbow.set(s*.6,-.8,-.3);elbow.normalize().lerp(b.set(s*.70,-.66,-.20),w).normalize();
  // From his side to the front it goes round him and not through: the straight way there is not free.
  const far=Math.hypot(from.x,from.z)*(1-w)+Math.hypot(goal.x,goal.z)*w,turn=Math.atan2(goal.x*s,goal.z)-Math.atan2(from.x*s,from.z),A=Math.atan2(from.x*s,from.z)+turn*w,Y0=from.y+(goal.y-from.y)*w;from.set(Math.sin(A)*far*s,Y0,Math.cos(A)*far);round.clear(from,HAND*smooth(w,0,.4)+.012);
  const go=()=>{hang();pose.reach(side,from,{elbow,turn:w,fingers:fingers.set(...f).normalize(),thumb:thumb.set(...t).normalize()})};go();way.copy(elbow);
  for(let n=0;n<6;n++){
    const E=pose.P(side+'_Forearm'),W=pose.P(side+'_Hand');let deep=0,where=0;for(const u of [.35,.6,.85,1]){c1.copy(E).lerp(W,u);const d=round.clear(c1,ARM);if(d>deep){deep=d;where=u}}
    if(deep<.001)break;
    // The hand comes away from him, and the elbow goes out and forward: the more, the deeper it was, or it would jump.
    c2.copy(from);const r=Math.hypot(c2.x,c2.z)||1;from.x+=c2.x/r*deep*(.35+.65*where);from.z+=c2.z/r*deep*(.35+.65*where);elbow.add(b.set(s*.35,.10,.28).multiplyScalar((1+deep*8)*smooth(deep,0,.022))).normalize();go();
  }
  // How far the cloth has pushed his elbow out changes softly from one picture to the next.
  const {pushed}=round;c2.copy(elbow).sub(way);if(pushed[side])c2.lerp(pushed[side],1-round.quick);(pushed[side]??=c2.clone()).copy(c2);elbow.copy(way).add(c2).normalize();
  go();pose.grip(side,grip);
  // What led it there, for the second time (stays): the same place, whatever his breast has done since.
  const l=(round.led??={})[side]??={at:new Vector3(),was:new Vector3(),elbow:new Vector3(),fingers:new Vector3(),thumb:new Vector3()};l.at.copy(from);l.was.copy(pose.hold(side));l.elbow.copy(elbow);l.fingers.copy(fingers);l.thumb.copy(thumb);l.turn=w;l.grip=grip;
}
/** Once more to where reach() has led it in this picture, from the arm as it hung. */
function stays(pose,side,round){
  const l=round.led[side];goal.copy(l.at);
  // An arm stops a few millimetres before its goal, and from another shoulder at other millimetres: what counts is where the hand was, for there is the cloth.
  for(let n=0;n<4;n++){
    round.hung[side].forEach((q,i)=>pose.list[pose.at[side+ARM_OF[i]]].q.copy(q));pose.refresh(pose.at[side+ARM_OF[0]]);pose.reach(side,goal,l);
    c1.copy(l.was).sub(pose.hold(side));if(c1.lengthSq()<1e-6)break;goal.add(c1);
  }
  pose.grip(side,l.grip);
}
const mix=(u,v,t)=>u.map((x,i)=>x+(v[i]-x)*t),flip=([x,y,z])=>[-x,y,z];
// A pose of both arms and the head: each hand [where, how much, fingers, thumb, grip]; neck, head, turn, back, shoulder in radians.
const between=(A,B,t)=>t<=0?A:t>=1?B:({L:hand(A.L,B.L,t),R:hand(A.R,B.R,t),bend:mix(A.bend,B.bend,t)}),hand=(A,B,t)=>[mix(A[0],B[0],t),A[1]+(B[1]-A[1])*t,mix(A[2],B[2],t),mix(A[3],B[3],t),A[4]+(B[4]-A[4])*t];
function show(pose,{L,R,bend},w,round){
  // First the trunk, then the arms: they hang on it.
  const [neck,head,turn,back,shoulder]=bend;pose.bend('Spine2',X,back*w);pose.bend('L_Clavicle',Z,shoulder*w);pose.bend('Neck',X,neck*w);pose.bend('Head',X,head*w);pose.bend('Head',Y,turn*w);
  arms(pose,{L,R},w,round);
}
function arms(pose,{L,R},w,round,again=false){reach(pose,'L',L[0],w*L[1],L[2],L[3],L[4],round,again);reach(pose,'R',R[0],w*R[1],R[2],R[3],R[4],round,again)}
const both=(p,f,t,bend,grip=.92)=>({L:[p,1,f,t,grip],R:[flip(p),1,flip(f),flip(t),grip],bend});
/** Holding a cloth by its two shoulders: backs of the hands outward, the edge in the closed fingers. */
const holding=(p,bend,grip=.92)=>both(p,[-.62,.30,.72],[-.25,.75,-.45],bend,grip);
/** It lies on his hands: palms up, the thumbs over its edge. */
const carrying=(p,bend)=>both(p,[-.22,.06,.97],[.93,.30,.10],bend,.42);
const line=(u,p)=>{for(let i=1;i<p.length;i++)if(u<=p[i][0]){const [u0,...x]=p[i-1],[u1,...y]=p[i],t=smooth(u,u0,u1);return x.map((v,k)=>v+(y[k]-v)*t)}return p.at(-1).slice(1)};
/** Both hands to the knot before him, pulled tight; then the one hand draws the skirt straight at the side, and he looks up. */
function pulls(u){
  const L=line(u,[[0,.20,-.33,.20],[.12,.075,-.262,.26],[.24,.055,-.268,.25],[.34,.135,-.262,.25],[.40,.150,-.262,.25],[.56,.270,-.400,.120],[.66,.285,-.440,.100],[1,.30,-.42,.10]]),R=line(u,[[0,-.20,-.33,.20],[.12,-.075,-.262,.26],[.24,-.055,-.268,.25],[.34,-.135,-.262,.25],[.40,-.150,-.262,.25],[.60,-.30,-.42,.10],[1,-.30,-.42,.10]]);
  // His fingers let go of the cord first. The forearm stays beside the loose
  // fold while the left hand straightens it, then falls softly to his side.
  const tie=1-smooth(u,.40,.52),release=1-smooth(u,.72,.91),lets=1-smooth(u,.70,.82),down=smooth(u,0,.10)*(1-smooth(u,.70,.86)),proud=smooth(u,.74,.9);
  return {L:[L,lets,mix([.15,-.9,.35],[-.80,-.12,.35],tie),mix([.10,.2,1],[.05,.92,.28],tie),.35+.5*tie+.2*smooth(u,.54,.60)],R:[R,release,mix([-.15,-.9,.35],[.80,-.12,.35],tie),mix([-.10,.2,1],[-.05,.92,.28],tie),.35+.5*tie],bend:[.17*down,.29*down-.05*proud,.10*smooth(u,.5,.6)*(1-smooth(u,.7,.84)),-.05*proud,0]};
}
export const PULLS=3.1;
/** One hand draws the skirt straight at the side while he looks down along it; then he looks up. Nothing crosses his breast. */
function straightens(u){
  const t=.44+.56*u,p=pulls(t);// The other arm hangs, but beside the blouse and not in it.
  p.R[1]=Math.max(p.R[1],.75*(1-smooth(u,.86,1)));return {...p,bend:[.17*smooth(u,0,.16)*(1-smooth(u,.60,.80)),.30*smooth(u,0,.16)*(1-smooth(u,.60,.80))-.05*smooth(u,.72,.9),.12*smooth(u,.10,.24)*(1-smooth(u,.55,.75)),-.04*smooth(u,.72,.9),0]};
}
/** The hand feels for the end of the belt, or he looks down at his feet: a nod, and up again. */
const nods=(u,deep)=>({L:[AT.lap,0,[0,-1,0],[0,0,1],.3],R:[flip(AT.lap),0,[0,-1,0],[0,0,1],.3],bend:[.20*deep*smooth(u,.02,.26)*(1-smooth(u,.62,.86)),.34*deep*smooth(u,.02,.26)*(1-smooth(u,.62,.86)),.10*Math.sin(u*6.28)*deep,.05*deep*smooth(u,.02,.26)*(1-smooth(u,.62,.86)),0]});
/** The lowest fold of the blouse in both hands: from where it hangs to a hand's breadth higher. */
const FOLD=[[.150,-.250,.235],[.155,-.150,.245]],lifting=k=>both(mix(FOLD[0],FOLD[1],k),[-.62,-.22,.60],[-.10,.92,.28],[.16,.40,0,.05,0],.80);

// ---- the mantle that he has on ----
const mantleOf=hero=>clothOf(hero?.body)?.mantle??null;
export const aside=hero=>!!hero?.motion?.laidAside;
/** Out of sight from this picture on: folded on the counter. */
function hide(hero){const m=mantleOf(hero);hero.motion.laidAside=true;hero.motion.wraps='off';if(!m)return;const s=m.h.solver;m.gone=1;s.fresh=true;m.turn('off');s.gone=1;m.mesh.visible=false;m.cover(1)}
/** Over his shoulder, as if it had never been away. */
function back(hero){
  const m=mantleOf(hero),o=hero.motion;o.laidAside=false;o.wraps=null;if(!m)return;
  m.gone=1;m.h.solver.fresh=true;if(m.laid==='picture'){m.laid=m.last='gathered'}m.turn('picture');m.gone=0;m.mesh.visible=true;m.cover(1);
}
/** How far the throw is when it is first seen: before that the wool lies round his hips like a ring. */
const THROWN=.42;
function thrown(hero){
  const m=mantleOf(hero),o=hero.motion;o.laidAside=false;o.wraps=null;if(!m)return false;const s=m.h.solver;
  m.gone=1;if(m.laid!=='girt'||s.gone<1){s.fresh=true;if(m.laid==='girt')m.laid=m.last='gathered';m.turn('girt')}m.gone=0;m.mesh.visible=true;m.cover(1);
  s.reset(m.ctx.pose);m.turn('picture');s.gone=THROWN;return true;
}

// ---- the one owner ----
/** Seconds: until the cloth is taken, hangs open, is above his head, is put down; a sweep, one for
 *  what he throws, whose arm has first to come down from above his head, and the longest. With the time that its edges need the lens is covered
 *  a tenth of a second longer than that, and in the city, where a picture behind the cloth takes longer, a little more. */
const TAKEN=.24,OPEN=1.70,LIFT=.34,DOWN=.95,FULL=.045,THROW=.098,LONGEST=.13,PATIENCE=12;
/** Metres a second at which the wool on him counts as hanging still, and fiftieths of a second that it has for that behind the cloth, at
 *  least: many in one picture, for nobody sees them. In each it falls freely first, and is then braked. */
const CALM=.10,SETTLED=48,FALLS=.6,was=new Float32Array(3*4096);
function falls(c){
  const s=c?.tunic?.solver;if(!s?.P||s.n>4096)return ()=>0;for(let i=0;i<s.n;i+=3)for(let q=0;q<3;q++)was[3*i+q]=s.P[4*i+q];
  return ()=>{let d=0,n=0;for(let i=0;i<s.n;i+=3){d+=Math.hypot(s.P[4*i]-was[3*i],s.P[4*i+1]-was[3*i+1],s.P[4*i+2]-was[3*i+2]);n++}return d/n*50};
}
/** Nobody sees it fall: what it has of speed is taken out of it, step by step, and the sleeves do not swing to and fro first. */
function rests(c){const V=c?.tunic?.solver?.V;if(V)for(let i=0;i<V.length;i++)V[i]*=.72}
const owners=new WeakMap();
export function handsOf(hero){
  if(!hero?.motion||!hero.body||!clothOf(hero.body))return null;let k=owners.get(hero);if(!k||k.body!==hero.body){k?.stop();owners.set(hero,k=new Hands(hero))}return k;
}
const all=new Set();
export class Hands{
  constructor(hero){
    this.hero=hero;this.body=hero.body;this.round=new Outline();this.sweep=new Sweep(null);this.life=this.mirror=null;this.run=this.got=0;this.waits=[];this.coming=new Set();this.strays=0;this._clear();
    const me=this;this.g={t:0,time:1e6,w:0,draw(pose){me._draw(pose)},hands(pose){me._hands(pose)}};
  }
  _clear(){this.phase=null;this.t=0;this.w=0;this.due=0;this.held=null;this.wish=null;this.looks=false;this.aside=false;this.late=false;this.plan=null;this.behind=this.now=null;this.from=this.pose=null;this.part=null;this.closing=false;this.throws=false;this.felt=-1;this._unspare()}
  get W(){return this.life?.wear??null}
  /** Something is under way that somebody might have to wait for. */
  get busy(){return this.late||this.sweep.on||!!this.held||['lift','doff','folded','down','hold'].includes(this.phase)}
  get id(){return this.held?.id??null}

  // ---- what is asked of him ----
  open(life,mirror=null){
    if(this.closing)this.stop();const {hero}=this;this.life=life;this.mirror=mirror;this.sweep.end();this.sweep=new Sweep(life.host?.root??null,{calm:!!hero.walker?.reducedMotion||!!life.host?.still?.()});all.add(this);hero.dresses=true;
    // What the story gave him to carry he puts down. The story does not ask by itself any more once a page is open (game/story-mode.js, notice).
    life.host?.story?._inHand?.();this._watch();return this;
  }
  hold(id){
    if(!canHold(id))return this.nothing();this.looks=false;if(this.wish===id&&(this.held||this.phase==='hold'))return;this.wish=id;this.mantle(false);
    if(this.held||this.phase==='hold')this._down();this._next();
  }
  nothing(){this.wish=null;if(this.looks){this.looks=false;if(this.phase==='belt')this._phase('unbelt')}if(this.phase==='hold')this._down();this._next()}
  belt(){this.wish=null;this.mantle(false);this.looks=true;if(this.phase==='hold')this._down();this._next()}
  mantle(on){this.aside=!on&&!!clothOf(this.body)?.mantle;if(on)this.aside=false;this._next()}
  /** on, off: the piece that comes or goes; fold: he has what he took off folded on his hands afterwards. */
  put({on=null,off=null,fold=false}={}){
    const {W}=this;if(!W)return;const id=on??off,place=id&&placeOf(id);
    // It is on him already, or still: then there is nothing to be done, and what was to be done is forgotten.
    if(this._same()){this.late=false;this.plan=null;W.show();if(place==='mantle')this.aside=!on&&fold&&!!W.shown.mantle;return on&&this.wish===on?this.nothing():this._next()}
    const cloth=place==='tunic'||place==='mantle',lift=!!on&&cloth&&this.wish===on;if(place==='mantle')this.aside=!on&&fold&&!!W.shown.mantle;
    if(!lift){this.wish=null;if(this.phase==='hold')this._down()}
    this.plan={on,off,place,fold:fold&&cloth?off:null,lift,ready:false,t:0};this.late=true;if(!lift||this.held)this._ahead();this._next();
  }
  /** What is his now he has on already, and it stays on: he pulls the skirt straight, or looks down at it. A mantle he leaves alone. */
  answer(place){if(place==='mantle'||this.held||this.sweep.on)return;if(place==='tunic')this._smooths('straight');else this._phase('nod',{deep:place==='feet'?1.15:place==='head'?.35:.7})}
  /** He pulls at the new tunic with both hands. But a staff does not stand by itself: with one in his hand he only looks down at it. */
  _smooths(how,o={}){if(this.body.wardrobe.on.hand)this._phase('nod',{deep:.7});else this._phase(how,o)}
  rest(){if(!this.busy)return Promise.resolve();return new Promise(r=>this.waits.push(r))}
  close(){
    this.wish=null;this.looks=false;this.aside=false;this.plan=null;if(this.mirror)this.mirror.square=false;this.mirror=null;this.closing=true;this.got++;this.W?.unready();
    if(!this._same())this.late=true;if(this.phase==='belt')this._phase('unbelt');if(!this.sweep.on)this._next();if(!this.phase&&!this.busy&&!this.behind)this._free();
  }
  /** Nothing is asked of him any more, and nothing is left over. */
  _free(){this.closing=false;all.delete(this);this.hero.dresses=false;this._sweepUp();this._tell()}
  stop(){
    this.run++;this.got++;const {hero,body}=this,late=this.late||!!this.W&&!this._same(),part=this.part;this.sweep.end();this._away();if(hero.gesture===this.g){hero.gesture=null;hero.motion.gesture=null}
    if(part&&clothOf(body)?.tunic)raise(clothOf(body),false,.01);if(this.mirror)this.mirror.square=false;this._clear();if(aside(hero))back(hero);else if(hero.motion.wraps==='off'||hero.motion.wraps==='girt')hero.motion.wraps=null;
    this._sweepUp();if(late)this.W?.show();if(!this.mirror||this.mirror.over){all.delete(this);hero.dresses=false}this._tell();
  }
  // ---- the clock ----
  tick(dt){
    this.beat=(this.beat??0)+1;const {hero,sweep}=this;
    // Somebody else has taken his hands: a scene, a jump, a blow. Then he has nothing in them.
    if(this.phase&&hero.gesture!==this.g)this._lost();
    this.t+=dt;this.due+=dt;if(this.plan)this.plan.t+=dt;// He waits at the counter until the cloth can be drawn.
    if(this.phase==='hold'&&!this._seen()&&this.t>TAKEN)this.t=TAKEN;
    this.w=this.phase&&this.phase!=='let'?Math.min(1,this.w+dt/.26):this.w;
    // Nobody has asked for his hands: a body without a face, or a picture in which no time went by.
    if(this.now)this._hands(this.body.pose);
    sweep.step(dt);
    if(sweep.full){
      if(!this.behind)this._behind();
      else if(this.behind.done&&(!this.held||this._seen())){
        const c=clothOf(this.body),me=this.behind,most=Math.max(8,Math.min(SETTLED,Math.ceil(dt*960)));
        if(dt>0){let speed=null;for(let i=1;i<=most;i++){if(i===most)speed=falls(c);if(i%8===1){this._settles();if(i+me.n===1&&me.sewn)c?.tunic?.reset?.()}// A new tunic falls from his arms as they are now, not from where he had them before.
          c?.follow?.(1/50,hero.motion);this._held();if(i>most*FALLS)rests(c)}me.n+=most;me.calm=this.throws||speed()<CALM}// What is still being thrown is not to hang still.
        if((!dt||me.n>=SETTLED)&&(me.calm!==false&&sweep.since>=(this.throws?THROW:FULL)||sweep.since>=LONGEST)){this._held();this.throws=false;this.behind=null;sweep.open()}
      }
    }
    // The light in which he stands, for the cloth before the lens: looked at now and then, as soon as a picture is drawn to its end.
    if(!sweep.on&&this.life&&(this.lit=(this.lit??0)+dt)>.4&&globalThis.document?.createElement&&(this.held?this.phase==='hold'&&this.t>OPEN+.3:!this.phase||this.phase==='straight')){this.lit=0;const {held}=this;whenShown(()=>held===this.held&&!sweep.on?light(hero,held):null,l=>{this.light=l},3)}
    this._on(dt);if(!sweep.on||sweep.state==='out')this._next();
    if(this.mirror)this.mirror.square=!!this.held||['hold','lift','doff','folded'].includes(this.phase);
    if(this.spare&&!this.behind&&this.plan?.fold!==this.spare.id)this._unspare();
    if(!this.held)this._sweepUp();if(!this.busy)this._tell();
    if(this.closing&&!this.busy&&!this.behind&&!this.phase)this._free();
  }
  /** Is there a cloth, and has the card all that it needs for it? Until then nobody draws it (core/late-shaders.js). */
  _seen(){return !!this.held&&this.held.mesh.layers.mask!==0}
  _tell(){for(const r of this.waits.splice(0))r()}
  /** Where nobody holds a cloth there is none. */
  _sweepUp(){for(const m of this.body.root.children.filter(m=>m.name===NAME&&m!==this.held?.mesh&&m!==this.spare?.mesh&&!this.coming.has(m))){this.strays++;m.removeFromParent()}}
  _lost(){this.got++;this._away();this.phase=null;this.w=0;this.wish=null;this.looks=false;this.pose=this.from=null;if(this.part){raise(clothOf(this.body),false,.3);this.part=null}}
  /** If the seconds of the game stand still because the page is gone, a scene has begun or nobody looks, it is all brought to its end at once. */
  _watch(){
    if(this.timer||!globalThis.document?.createElement)return;let was=-1,n=0;this.timer=setInterval(()=>{
      if(!all.has(this)){clearInterval(this.timer);this.timer=null;return}
      n=this.beat===was?n+1:0;was=this.beat;if(n>=(this.closing?1:3)&&(this.closing||!this.life?.screen||document.hidden)&&(this.phase||this.held||this.sweep.on||this.late)){n=0;this.stop()}},500);
  }

  // ---- what comes next ----
  /** Is on him what the wardrobe says? */
  _same(){const {W}=this,w=this.body.wardrobe;if(!W)return true;const on=W.shown,s=W.states;return places.every(p=>w.on[p]===on[p]&&(W.next||w.wanted[p]===on[p])&&looks(on[p],s)===looks(on[p],w.shown))}
  _next(){
    // On his way out to where he is seen he takes nothing into his hands (aisle.js).
    const p=this.plan,ph=this.phase;if(this.sweep.on||this.mirror?.goes)return;
    if(this.late){
      // Folded together first, whatever it is, unless it is this that he is going to put on.
      if(p?.lift&&this.wish===p.on){
        if(ph==='lift'){if(this.t>=.14)this._cover(false);return}
        if(ph==='hold'){if(this.held?.id===p.on&&this.t>=OPEN&&(p.ready||p.t>PATIENCE))this._phase('lift');return}
        if(ph==='down'&&this.t<.66)return;if(aside(this.hero)!==this._wantsAside())return this._cover(true);return this._take();
      }
      if(p&&!p.ready&&p.t<PATIENCE)return;
      if(ph==='doff'){if(this.t>=.17)this._cover(!p?.fold);return}
      if(p?.place==='tunic'&&!this.held&&!this.closing)return this._phase('doff');
      return this._cover(!p?.fold);
    }
    if(aside(this.hero)!==this._wantsAside()){if(ph==='down'&&!this.closing)return;return this._cover(true)}
    if(this.closing){if(this.held)this._cover(true);else if(ph&&ph!=='let'&&ph!=='unbelt')this._phase('let');return}
    if(ph==='folded'||ph==='down'&&!(this.wish&&this.t>.66))return;
    if(this.wish){if(ph!=='hold'&&ph!=='lift')this._take();return}
    if(this.looks){if(ph!=='belt')this._phase('belt');return}
  }
  /** Of each garment there is one: what he has on he does not hold. */
  _worn(id){return Object.values(this.body.wardrobe.on).includes(id)}
  /** The throw waits until he is seen; and two hands over his head were not those of a man who hangs on a wall (hero-mantle.js, busy). */
  _held(){
    // Where no mantle lies on it the tunic is whole again: what was covered was not drawn, and stays so if the mantle goes at once,
    // or has still to come over the shoulder.
    const m=mantleOf(this.hero);if(!m||m.gone>=1||this.throws)clothOf(this.body)?.tunic?.solver?.cover?.fill(0);
    if(!m)return;m.full=m.stood=0;if(this.throws&&m.h.solver.gone>THROWN)m.h.solver.gone=THROWN;
  }
  _wantsAside(){return this.aside&&!!mantleOf(this.hero)}
  _phase(name,o={}){
    // From where his arms are now.
    this.from=this.pose&&this.w>.05?this.pose:null;this.phase=name;this.t=0;this.o=o;this.felt=-1;const {hero}=this;
    if(name&&hero.gesture!==this.g){this.g.t=0;this.g.time=1e6;this.w=0;this.from=null;hero.gesture=this.g}
  }
  /** What ends by itself. */
  _on(dt){
    const {t,phase:ph}=this;
    if(ph==='down'){if(t>.60)this._away();if(t>=DOWN)this._phase('let')}
    else if(ph==='folded'){if(t>1.55)this._away();if(t>=1.75)this._phase('let')}
    else if(ph==='pulls'&&t>=PULLS*(1-this.o.from)||ph==='straight'&&t>=2.2||ph==='nod'&&t>=1.7||ph==='unbelt'&&t>=.85)this._phase('let');
    if(this.phase==='let'){this.w=Math.max(0,this.w-dt/.32);if(this.w<=0){this.phase=null;this.pose=this.from=null;if(this.hero.gesture===this.g){this.hero.gesture=null;this.hero.motion.gesture=null}}}
  }
  _down(){if(!this.held||this.t<TAKEN){this.got++;this._away();this._phase('let')}else this._phase('down')}
  _away(){const h=this.held;this.held=null;h?.dispose()}
  /** What he will have on his hands after the next sweep, made before it and seen by nobody. */
  _unspare(){const h=this.spare;this.spare=null;h?.dispose()}
  // ---- he takes a cloth ----
  _take(){
    const id=this.wish,no=++this.got,{W}=this;this._phase('hold');
    // First the cloth in his hands, then the one that is to be on him: whatever comes to his body while a piece is being made for it is kept unseen with that piece (hero-body.js, later).
    W?.unready();this._make(id,()=>no===this.got).then(h=>{if(!h)return;if(no!==this.got||this.phase!=='hold')return h.dispose();this.held=h;this._ahead()}).catch(e=>{console.warn('[wear]',e);if(no===this.got){this.wish=null;this._phase('let');if(this.plan)this._ahead()}});
  }
  /** What he is going to wear is made while he looks at it. */
  _ahead(){
    const {W,plan:p,held:h}=this;if(!W||this.closing)return;if(this.late){
      // First what he will hold, then what he will have on (_take).
      const on=()=>W.ahead(W.shown).then(()=>{if(p)p.ready=true}),mine=()=>this.late&&!!p&&this.plan===p&&!this.closing;if(!p?.fold)return on();
      W.unready();this._make(p.fold,mine).then(h=>{if(!h)return;this._unspare();this.spare=h},e=>console.warn('[wear]',e)).then(()=>{if(mine())on()});
    }else if(h&&!W.owns(h.id))W.ahead({[placeOf(h.id)]:h.id});
  }
  /** A cloth that nobody sees yet. wanted: asked after each time that it had to wait. */
  async _make(id,wanted){
    const {body,W}=this,cut=await pattern(id);await body.wardrobe.line;if(!wanted())return null;const h=new Held(id,W?.states?.[id]??{},cut,body.keep);
    this.coming.add(h.mesh);body.root.add(h.mesh);try{if(body.link)await linked(body,[h.mesh])}finally{this.coming.delete(h.mesh)}
    if(!wanted()){h.dispose();return null}return h;
  }
  // ---- behind the sweep ----
  _cover(brief){this.behind=null;const p=this.plan;this.sweep.begin({...shade(this.hero,{light:this.light,id:this.held?.id??(this.late?p?.on??p?.off:null)}),short:brief})}
  async _behind(){
    const no=++this.run,me=this.behind={done:false,n:0},{hero,body}=this,still=()=>no===this.run,p=this.plan;
    try{
      this._away();this.got++;
      for(let i=0;this.late&&i<6;i++){this.late=false;await this.W?.show();if(!still())return;if(!this._same()&&!this.late&&i<2)this.late=true}
      me.sewn=!!p&&(p.place==='tunic'||!p.place);if(me.sewn)clothOf(body)?.tunic?.reset?.();
      if(this.wish&&this.wish===this.plan?.on)this.wish=null;const now=this.plan,throws=now?.on&&now.place==='mantle';if(this._wantsAside())hide(hero);else if(throws&&W_has(this.W,'mantle',mantleOf(hero)))this.throws=thrown(hero);else if(aside(hero)||hero.motion.wraps==='off')back(hero);
      if(now?.fold&&!this.wish&&!this.closing&&!this._worn(now.fold)){let h=this.spare;if(h?.id===now.fold)this.spare=null;else{h=await this._make(now.fold,still);if(!still()){h?.dispose();return}}this._away();this.held=h}
      this.did=now;this.plan=this.late?this.plan:null;
    }catch(e){console.warn('[wear]',e)}
    finally{
      if(still()){
        // Behind the cloth he is already at what he will be seen at.
        this.from=this.pose=null;if(this.held)this._phase('folded');else if(this.phase==='belt'){this.part=null}else if(this.phase){this.phase=null;this.w=0;if(hero.gesture===this.g){hero.gesture=null;hero.motion.gesture=null}}
        const d=this.did;this.did=null;
        if(!this.held&&d?.on&&!this.closing&&this.phase!=='belt'){if(d.place==='tunic')this._smooths('pulls',{from:.12});else if(d.place!=='mantle'&&d.place!=='belt')this._phase('nod',{deep:d.place==='feet'?1.15:d.place==='head'?.35:.7})}
        else if(!this.held&&d?.off&&d.place==='tunic'&&!this.closing)this._smooths('straight');
        this.from=null;if(this.phase)this.w=1;this._held();me.done=true;
      }
    }
  }

  // ---- his arms, picture by picture ----
  /** Behind the cloth: the wool falls against his arms, and they make room for it, until both are where they stay. */
  _settles(){if(this.pose&&this.w>=1&&this.phase&&this.phase!=='let'){const {round,body}=this;round.feel(body);round.quick=1;arms(body.pose,this.pose,1,round,true)}}
  _draw(pose){
    const {phase:ph,t,round,body}=this;const dt=Math.min(.05,this.due);this.due=0;this.now=null;if(!ph)return;
    // Behind the cloth he feels in every picture how the new wool falls; seen, his arms go softly to where it has gone.
    const unseen=!!this.behind;if(unseen||this.felt<0||t-this.felt>.12||t<this.felt){this.felt=t;round.feel(body,!unseen)}round.quick=unseen?1:1-Math.exp(-9*dt);round.ease(round.quick);
    // A staff hangs on his back so long: it stood by itself while he pulled at his tunic (game/hero-staff.js).
    if(ph!=='let'&&ph!=='nod')pose.both=unseen?2:1;
    let A=ph==='let'?this.pose:this._arms(ph,t);if(!A)return;if(this.from&&ph!=='let')A=between(this.from,A,smooth(t,0,.28));if(ph!=='let')this.pose=A;const w=smooth(this.w,0,1);show(pose,A,w,round);this.now={A,w,dt};
    if(ph==='belt'){const c=clothOf(body);if(c!==this.part&&t>.30){raise(c,true,this.part?.05:.55);this.part=c}}else if(ph==='unbelt'&&this.part){raise(clothOf(body),false,.5);this.part=null}
  }
  /** After that he still looks about, breathes and lifts his shoulders (game/hero-acting.js), and his arms hang on his neck: a hand went
   *  along by as much as eight centimetres. So they are led once more to where they were, and only then the cloth is drawn between them. */
  _hands(pose){
    const n=this.now;this.now=null;if(!n)return;for(const s of ['L','R'])if(n.w*n.A[s][1]>.001)stays(pose,s,this.round);if(this.held)this._cloth(pose,n.dt);
  }
  _arms(ph,t){
    if(ph==='hold'||ph==='lift'){
      const T=ph==='lift'?9:t,lift=smooth(T,.40,1.0),look=1-smooth(T,1.9,2.6);
      const x=this.held?.sheet.hands??AT.held[0],to=[x,AT.held[1],AT.held[2]],A=between(carrying(mix(AT.counter,to,lift),[.20,.30,0,.05,0]),holding(mix(AT.counter,to,lift),[.12*look,.22*look,0,-.04,0]),smooth(T,.45,.85));
      return ph==='hold'?A:between(A,holding([x+.01,AT.head[1],AT.head[2]],[-.04,-.10,0,-.05,.10]),smooth(t,0,LIFT));
    }
    if(ph==='down'){const A=carrying(AT.counter,[.18,.26,0,.05,0]);return t<.62?A:between(A,{...A,L:[A.L[0],0,...A.L.slice(2)],R:[A.R[0],0,...A.R.slice(2)]},smooth(t,.62,.9))}
    if(ph==='folded'){const A=carrying(mix(AT.waist,AT.counter,smooth(t,.95,1.5)),[.15,.26*(1-.6*smooth(t,.2,.7)),0,.03,0]);return t<1.5?A:between(A,{...A,L:[A.L[0],0,...A.L.slice(2)],R:[A.R[0],0,...A.R.slice(2)]},smooth(t,1.5,1.75))}
    // Both hands to the hem at his thighs, and up with it.
    if(ph==='doff'){const u=smooth(t,.04,.40);return both(mix(AT.hem,[.225,-.05,.27],u),[-.10,-.85,.45],[-.25,.35,.85],[.16*(1-u),.26*(1-u),0,.05,0])}
    if(ph==='pulls'){const u=this.o.from+t/PULLS,A=pulls(Math.min(1,u)),k=1-smooth(t,.1,.7);A.bend=A.bend.slice();A.bend[4]+=.16*k*Math.sin(t*7);return A}
    if(ph==='straight')return straightens(Math.min(1,.12+t/2.5));if(ph==='nod')return nods(Math.min(1,.10+t/1.9),this.o.deep??.7);
    if(ph==='belt')return lifting(smooth(t,.32,.80));
    if(ph==='unbelt'){const A={...lifting(1-smooth(t,0,.45)),bend:[.05,.10,0,0,0]};return between(A,{...A,L:[A.L[0],0,...A.L.slice(2)],R:[A.R[0],0,...A.R.slice(2)]},smooth(t,.45,.8))}
    return null;
  }
  _cloth(pose,dt){
    const {held:h,phase:ph,round}=this,S=h.sheet,m=h.mesh,L=pose.hold('L',a).toArray(L3),R=pose.hold('R',b).toArray(R3),H=pose.P('Head');
    const t=ph==='lift'?9:this.t,flat=ph==='folded'?.12:Math.PI/2*smooth(t,.42,.90)+.06;S.out=[0,-Math.sin(flat),Math.cos(flat)];
    // Held by an edge it goes into the fist, and not past the palm.
    if(ph==='hold'||ph==='lift'){const f=smooth(t,.45,.85);for(const [s,H] of [['L',L],['R',R]]){c1.copy(pose.P(s+'_Hand'));H[0]+=(c1.x-H[0])*.30*f;H[1]+=(c1.y-H[1])*.30*f+.030*f;H[2]+=(c1.z-H[2])*.30*f}}
    if(!m.visible){S.fold(L,R,S.out);m.visible=true}
    if(ph==='folded'){S.open=S.half=S.rest=0;S.give=1-.6*smooth(this.t,1.47,1.55);S.aim(L,R);S.hold.fill(1)}
    else if(ph==='down'){const u=smooth(this.t,0,.46);S.out=[0,-Math.sin(1.5*(1-u)+.08),Math.cos(1.5*(1-u)+.08)];S.give=u;S.gather(L,R,Math.max(.02,u))}
    else{const f=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))**2;S.half=f(.72,1.06);S.rest=f(1.04,1.44);S.open=smooth(t,1.16,1.62);S.aim(L,R);S.fall(t<.72?0:ph==='lift'?9:4.5+64*(1-smooth(t,1.2,1.75)))}
    // Off his face and off his breast.
    const solid=ph==='down'||ph==='folded'?null:(p,I,far)=>{
      const x=p[I],y=p[I+1],z=p[I+2];if(z>.46)return;const dx=x-H.x,dy=y-H.y-.085,dz=z-H.z-.02,r=dx*dx/.0125+dy*dy/.0225+dz*dz/.0185;if(r<1){const k=1/Math.sqrt(r+1e-6);p[I]=H.x+dx*k;p[I+1]=H.y+.085+dy*k;p[I+2]=H.z+.02+Math.abs(dz)*k;return}
      if(z>0&&round.known&&y>.42&&y<1.46&&Math.abs(x)<.36){const f=round.far(x,y,z)+(far?.026:.040),d=Math.hypot(x,z);if(d<f){const s=Math.sqrt(Math.max(1e-4,f*f-x*x));p[I+2]+=(s-z)*.5}}
    };
    S.step(dt,L,R,solid);h.draw();
  }
}
const W_has=(W,place,m)=>!!m&&(!W||!!W.shown[place]),L3=[0,0,0],R3=[0,0,0];
/** The seconds of the game go by here (index.js). */
export function tick(dt){tickGirding(dt);Mirror.tend();for(const k of [...all])try{k.tick(dt)}catch(e){console.warn('[wear]',e);k.stop()}}
export const owned=hero=>owners.get(hero)??null;

// ---- the programs ----
/** The city draws a picture in slices, with other work between them (core/between.js). A program linked while such a picture is
 *  half drawn mixes up its list of lights: the engine then makes every program of the city again, for twice as many lights, and
 *  that held the game up for a minute. So the picture is finished first, whatever it is that he is going to put on. */
export function whole(hero){
  const body=hero?.body,link=body?.link;if(!link||link.whole)return;
  body.link=l=>{hero.walker?.engine?.between?.finish();return link.call(body,l)};body.link.whole=true;
}
/** Linked, really: body.link gives up after eight seconds, and whatever is drawn before its time stops the picture until it is ready. */
const linked=async(body,list)=>{for(let i=0;i<3;i++){const t=performance.now();try{await body.link(list)}catch{return}if(performance.now()-t<7900)return}};
let warmed=null;
/** Before anything is taken off its peg: the cuts of the cloth. The program is that of what he wears. */
export function prepare(hero,about=true,she=null){
  whole(hero);if(about&&hero?.body&&hero.walker)Sight.ahead(hero.walker.engine,[hero.walker.worldPos?.x,hero.walker._feetY,hero.walker.worldPos?.z],{skip:[hero.body.root],mid:Mirror.middle(hero,she)});const body=hero?.body;if(!body||warmed===body||!globalThis.document)return;warmed=body;const breath=()=>new Promise(r=>setTimeout(r,0));
  return (async()=>{for(const id of ['t-sack','t-cream','m-madder'])await pattern(id,breath)})().catch(e=>console.warn('[wear]',e));
}
export const poses={AT,pulls,show,holding,carrying,straightens,lifting};
