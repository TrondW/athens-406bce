// The mirror that Athens has not got: he himself, in the city, where he stands.
// While a page about his clothes is open the lens goes to a place from which he
// is seen whole, in the part of the picture that the page leaves free, with the
// sun on his front if there is any; he turns round when he is asked to, and
// looks down at what is new on him. Nothing is built for it and nobody is drawn
// twice: it is a guest among hero.talks (game/hero.js), as a talk is.
//
//   const m=Mirror.open(life,{seller,sold})   null without a body, on a horse, in the water. seller: her id, she is in the picture
//                                  if there is room. sold: the places on him for which she has something ('feet', 'belt' …): those are seen
//   m.free(x0,y0,x1,y1)            the part of the picture, 0 to 1 from the left and from above, that is his
//   m.front()                      turned to the lens again, whatever the player has done; m.still(): he stops where he is
//   m.near('all'|'tunic'|'hem'|'belt'|'mantle'|'feet'|'head'|'hand')
//   m.turn(radians)  m.spin()  m.glance()      by his own feet; once round; down at himself, and up again
//   m.ready                        he and the lens stand where they are going to stand: before a stall he takes a step out first (aisle.js)
//   m.sold                         something new is on him: when the page closes he is looked at before the lens goes (stage.js)
//   m.end({walks})                 the lens goes back the way it came. walks {lead}: first it goes before him, or stands (leave.js)
import {Glide} from '../../game/hero-around.js';
import {ballCast,inStone} from '../../game/hero-camera.js';
import {fillOf} from '../../game/hero-fade.js';
import {clamp,mix,smooth,wrap} from '../../game/hero-gait.js';
import {ALONE,Room} from './room.js';
import {Sight} from './sight.js';
import {bright,eased,sunUp,whenShown} from './shade.js';
import {SHOWN,place,asks} from './leave.js';
import {Way,outside,put} from './aisle.js';
import {PerspectiveCamera} from 'three';

const SOMEBODY=/^(person|resident|horse|crowd|cart)/,SIDES=32;
/** After so many seconds without a hand on anything he begins to turn by himself, so far to each side, so fast. */
const IDLE=3,SWAY=.95,RATE=.55;
/** What of him is looked at: the height of the middle and how much of him the free part shows, in metres; how far he turns to it. */
const PARTS={all:[.90,2.12,.34],tunic:[1.02,1.30,.30],belt:[1.02,.62,.18],hem:[.64,.92,.24],mantle:[1.02,1.62,.55],feet:[.20,.62,.62],head:[1.60,.72,.42],hand:[.92,1.9,-.5]};
let probe=null;const NOBODY={still:true};
/** Whose the exposure is: it passes from one page to the next, and back to the game. */
let eye=null;
/** Seconds between two looks at how bright he is in the picture. */
const LOOK=.35;
/** Milliseconds a picture for looking what stands about him and where he is to stand (a third of a long picture), and the seconds after which it has to do. */
const SLICE=6,LOOKS=1.3;
/** Metres from him, away from the counter: the middle of what is looked through. And what has to be seen of him at every stall. */
const AWAY=1.2,BARE=['feet','belt'];
/** Metres round him: as far as he and the lens before him come on his way out. */
const FARTHER=8.5;
/** What it is worth that she who sells is beside him in the picture. */
export const WITH=.75;
/** Metres above his middle: where the lens stands, and where it stands if something low is in the way. */
const LEVELS=[[.22,0],[.55,.12]];

export class Mirror{
  static open(life,{seller=null,sold=[]}={}){
    const hero=life.host.hero;if(!hero?.motion||!hero.body||hero.horse?.ridden||hero.bed||hero.vault||hero.swim?.on)return null;
    for(const t of hero.talks)t.end();const m=new Mirror(hero,life),g=hero.gesture;m.seller=seller;m.sells=sold;hero.talks.push(m);
    // He does not look about for something while he looks at himself.
    if(g?.idle&&g.t<g.time-.35)g.t=g.time-.35;return m;
  }
  constructor(hero,life){
    this.hero=hero;this.life=life;this.first=hero.view==='first';if(this.first)hero.setView('third');
    this.k=new Glide(0);this.over=false;this.at=0;this.t=0;this.round=0;this.about=0;this.whole=0;this.down=-9;this.o={};this.look_=[0,0];this.part='all';this.slow=0;this.open_=[0,0,1,1];this.shot=null;this.tried=false;this.sight=undefined;this.seller=null;this.sells=[];this.square=false;this.rest=0;this.phase=0;this.drift=0;this.fill=this.wish=eye?.hero===hero?eye.fill:1;eye=this;this.felt=-9;this.room=new Room(life);this.goes=null;
    const p=hero.walker.worldPos;this.M=[p.x,hero.walker._feetY+.9,p.z];this.now={...this._part()};
  }
  /** Whoever asks with whom he talks (game/hero-acting.js): with nobody. */
  get other(){return NOBODY}
  /** She who sells, as she stands there; null if she is not drawn, or if nobody sells anything here. */
  get she(){return this.seller?this.room.seller(this.seller)?.p??null:null}
  get calm(){return !!this.hero.walker.reducedMotion}
  free(x0,y0,x1,y1){const a=this.open_;if(a[0]===x0&&a[1]===y0&&a[2]===x1&&a[3]===y1)return;this.open_=[x0,y0,x1,y1];if(this.k.x<.02)this.now=this._part()}
  /** after: not closer before that is so. */
  near(part,after=null){this.then=after&&!after()?[part,after]:null;this.part=this.then?'all':PARTS[part]?part:'all';this.rest=0}
  /** Whatever he was about to do by himself: he stands as he stands now. */
  still(){this.rest=0;if(this.drift){this.round+=this.drift;this.drift=this.phase=0}}
  front(){this.still();this.round=Math.PI*2*Math.round(this.round/(Math.PI*2))}
  turn(by){this.still();this.round+=by;this.whole=0}
  get ready(){return this.over||this.tried&&!this.shot||!this.goes&&!this.fades&&this.at>.94}
  /** Once round, not faster than his feet like it. */
  spin(){this.still();if(this.calm)this.round+=Math.PI/2;else if(!this.whole)this.whole=1e-6}
  glance(sec=1.7){this.down=this.t+sec;this.rest=0}
  end({walks=false}={}){
    if(this.over)return;this.over=true;this.hero.face=null;this.goes?.end();this.goes=null;
    // He goes, and the lens goes before him; or he stands there in his new things, if there is no way out.
    if(walks&&this.shot&&this.E&&!this.calm){const [x,,z]=this.M;this.stays=SHOWN;this.gone=0;this.walks=walks.lead?walks:null;this.from={b:Math.atan2(this.E[0]-x,this.E[2]-z),r:Math.hypot(this.E[0]-x,this.E[2]-z),y:this.E[1]-this.M[1]};this.part='all';this.open_=[0,.02,1,.98];return}
    this.room.end();if(this.calm||!this.shot)this._light(1);
    this.k.go(0,this.calm||!this.shot?0:clamp(this.T*.85,.8,1.6));
  }
  /** Gone when it is back behind him: it is at rest too where it stands before him. */
  get done(){if(!this.over||this.stays>0||!this.k.still)return false;this._light(1);if(this.first){this.first=false;this.hero.setView('first')}return true}

  /** A jump or a scene drops whoever stood in hero.talks: then the picture has the exposure of the game again, at once. */
  static tend(){if(eye&&!eye.hero.talks?.includes(eye)){eye.over=true;eye._light(1)}}

  // ---- the man ----
  /** The place that the lens is going to. */
  _stands(){const {shot:s,M}=this,P=this.P_??=[0,0,0];P[0]=M[0]+Math.sin(s.a)*s.r;P[1]=s.y;P[2]=M[2]+Math.cos(s.a)*s.r;return P}
  /** He is going to walk out: what stands farther off is looked through too meanwhile, for the lens that goes before him (leave.js). */
  _widens(){
    const {engine}=this.hero.walker,M=this.M;if(this.wide===undefined)this.wide=engine.worldRoot&&engine.floatingOrigin?new Sight(engine,[M[0],M[1]-.9,M[2]],{skip:[this.hero.body.root],reach:FARTHER}):null;this.wide?.work(3);
  }
  /** The way he faces: towards the lens, a little aside, as one stands before somebody who is asked how it looks. */
  body(dt){
    this.t+=dt;this.room.update(dt);
    // While he goes, and the lens before him, nobody comes between; and where he stands to be looked at, all is as it was.
    if(this.over){if(this.stays>0&&this.E)this.room.alone(this.M,dt,this.she,true,this.E,this.walks?0:ALONE);return}if(this.sold)this._widens();
    this.fades=!!this.shot&&this.room.alone(this.M,dt,this.she,this.at>.8,this.at>.8?this._stands():null);if(this.goes){if(this.goes.step(dt))return;this.goes=null}if(this.then?.[1]()){const p=this.then[0];this.near(p)}const {hero}=this;this.rest+=dt;
    if(this.whole){this.whole+=dt/5.2;if(this.whole>=1){this.whole=0}}
    // Left alone he turns this way and that, as one does before a shop: by his own feet, never while he holds or shows something.
    if(!this.calm&&!this.slow&&!this.square&&!this.whole&&this.rest>IDLE&&this.t>this.down&&this.part!=='belt'&&this.part!=='head'){this.phase+=dt*RATE*Math.min(1,this.rest-IDLE);this.drift=SWAY*Math.sin(this.phase)}
    else if(this.drift&&this.rest<IDLE){this.drift*=Math.exp(-2.4*dt);if(Math.abs(this.drift)<.02)this.drift=this.phase=0}
    // With a cloth before him he stands straight: it hangs across him, and he is seen over it.
    const e=1-Math.exp(-3.2*dt);this.about+=((this.square?.06:PARTS[this.part][2])-this.about)*e;
    const a=this.shot?this.shot.a:hero.motion.yaw;hero.aim=null;hero.going[0]=hero.going[1]=0;
    hero.face=a-this.about+this.round+this.drift+smooth(this.whole)*Math.PI*2;
  }
  /** His eyes: on the lens, as far as the neck goes; or on himself. */
  get look(){
    if(this.over||!this.shot||this.goes||this.t<.35)return null;const {hero,look_}=this,off=wrap(this.shot.a-hero.motion.yaw),w=hero.walker,p=w.worldPos,E=this.E;
    if(this.t<this.down){look_[0]=hero.motion.yaw+.16;look_[1]=this.part==='feet'?-1.0:-.74;return look_}
    if(Math.abs(off)>1.5||!E){look_[0]=hero.motion.yaw;look_[1]=-.06;return look_}
    look_[0]=Math.atan2(E[0]-p.x,E[2]-p.z);look_[1]=Math.atan2(E[1]-w._feetY-1.6*hero.body.height,Math.hypot(E[0]-p.x,E[2]-p.z));return look_;
  }

  // ---- the lens ----
  /** What the picture has to be now: the middle of what is seen, the opening of the lens, and where in the picture he stands.
   *  away: how far the lens is from him while it goes before him (_after); wider when it is nearer, so that he is whole. */
  _part(){
    const [m,h]=PARTS[this.part],[x0,y0,x1,y1]=this.open_,k=this.hero.body?.height??.955,wide=this.hero.walker.engine.camera.aspect||1.6,r=this.away??this.shot?.r??3.4;
    // As high as he is, but never wider than the free part: a man with a mantle wants a metre.
    const tall=Math.max(h/(y1-y0),(this.part==='all'?1.12:h*.62)/(x1-x0)/wide)*k;
    return {m:m*k,fov:clamp(2*Math.atan(tall/2/r)*180/Math.PI,9,74),nx:x0+x1-1,ny:1-(y0+y1)};
  }
  lens(dt,q,ceiling=null){
    const {hero,o}=this,w=hero.walker,p=w.worldPos;
    if(!this.tried&&!this.over){
      if(this.sight===undefined){this.sight=Sight.of(w.engine,[p.x,w._feetY,p.z],{skip:[hero.body.root],mid:Mirror.middle(hero,this.she)});this.looks=0}
      if(!this._looked(q,ceiling,Math.max(SLICE,dt*350))&&(this.looks+=dt)<LOOKS)return q;
      this._goes(this.found??{shot:this._choose(q,ceiling),path:[]},q)}
    const {shot,M}=this;if(!shot)return q;
    M[0]=p.x;M[1]=w._feetY+.9;M[2]=p.z;if(this.stays>0)this._leads(dt);
    const g=this.k.step(dt);this.at=g;if(g<=1e-5&&this.k.still)return q;this._shade(dt);if(!this.over)this._fine(g,dt);
    const n=this.now,to=this._part(),e=this.calm?1:1-Math.exp(-(this.slow?1.25:4.2)*dt);for(const k of ['m','fov','nx','ny'])n[k]+=(to[k]-n[k])*e;
    const E=this.E??=[0,0,0];if(this.from)this._after(g,q,E,dt);else this._on(g,q,E);
    const f=ballCast(hero.world,M,E,.12);if(f<1)for(let i=0;i<3;i++)E[i]=M[i]+(E[i]-M[i])*f;
    E[1]=Math.max(E[1],w._groundYAt(E[0],E[2])+.3);
    const x=M[0]-E[0],z=M[2]-E[2],flat=Math.max(.2,Math.hypot(x,z)),t=Math.tan(n.fov*Math.PI/360),aspect=w.engine.camera.aspect||1.6;
    const y0=Math.atan2(q.dx,q.dz),p0=Math.asin(clamp(q.dy,-1,1)),pitch=Math.atan2(w._feetY+n.m-E[1],flat)-Math.atan(n.ny*t);
    // Its gaze goes with him all the way round: what changes is only how far beside him it looks, from what it was to what it is to be.
    const beside=wrap(y0-Math.atan2(M[0]-q.x,M[2]-q.z)),a=Math.atan2(x,z)+mix(beside,Math.atan(n.nx*t*aspect),g),b=mix(p0,pitch,g),c=Math.cos(b);o.x=E[0];o.y=E[1];o.z=E[2];o.dx=Math.sin(a)*c;o.dy=Math.sin(b);o.dz=Math.cos(a)*c;o.fov=mix(q.fov,n.fov,g);o.cut=0;return o;
  }
  /** Somewhat out into the aisle: there he is going to stand. */
  static middle(hero,she){
    const w=hero.walker,p=w.worldPos,x=she?p.x-she.x:0,z=she?p.z-she.z:0,l=Math.hypot(x,z);return l>.2&&l<6?[p.x+x/l*AWAY,w._feetY,p.z+z/l*AWAY]:null;
  }
  /** What stands about him, and then where he and the lens are to stand: a little of it in every picture. */
  _looked(q,ceiling,ms){
    if(this.sight&&!this.sight.work(ms))return false;this.search??=outside(this,q,ceiling);const till=performance.now()+ms;
    do{const r=this.search.next();if(r.value)this.found=r.value;if(r.done)return true}while(performance.now()<till);return false;
  }
  /** He goes there, and the lens goes round him meanwhile. */
  _goes(f,q){
    const {hero,M}=this,w=hero.walker;this.tried=true;this.search=null;const s=this.shot=f.shot;if(!s)return;const [x,y,z]=f.at??[w.worldPos.x,w._feetY,w.worldPos.z],others=[...hero.locks??[]].some(k=>k!=='life'),far=Math.hypot(x-w.worldPos.x,z-w.worldPos.z);
    this.now=this._part();this.arc=s.arc;const aside=this.room.clear([x,y+.9,z],[x+Math.sin(s.a)*s.r,s.y,z+Math.cos(s.a)*s.r]);
    if(far>.08&&(f.cut||this.calm||others||!f.path.length)){put(hero,[x,y,z],s.a-this.about);M[0]=x;M[1]=y+.9;M[2]=z;this.T=.95;this.k.set(1);this.room.alone(M,1,this.she,true,this._stands());return}
    if(f.path.length)this.goes=new Way(hero,f.path);
    this.T=clamp(Math.max(.8+.3*s.way,Math.min(2.2,aside*.8),this.goes?.sec??0),.95,2.6);this.k.go(1,this.calm?0:this.T);
  }
  /** From behind him he comes with the coarser net of his cloth, and before the lens he stands just at the border where that would stay (hero-body.js,
   *  see): the folds of the piece on him are to be as fine as in his hands. */
  _fine(g,dt){
    const b=this.hero.body,E=this.E;this.fined=(this.fined??1)+dt;if(g<.4||!E||!(b?.detail>0)||this.fined<.5)return;const d=Math.hypot(E[0]-this.M[0],E[2]-this.M[2])*Math.tan(this.now.fov*Math.PI/360)/.5317;if(d<2.15){this.fined=0;b.see?.(1,56,1)}
  }
  /** On the way: round him, never through him. */
  _on(g,q,E){
    const {M,shot}=this,x=q.x-M[0],z=q.z-M[2],a=Math.atan2(x,z);this.arc+=wrap(shot.a-a-this.arc);const to=a+this.arc*g,r=mix(Math.hypot(x,z),shot.r,g);
    E[0]=M[0]+Math.sin(to)*r;E[1]=mix(q.y,shot.y,g);E[2]=M[2]+Math.cos(to)*r;return E;
  }
  /** The seconds in which he is only looked at: nobody comes between, and nothing is offered to him. */
  _leads(dt){
    const {M,E,room,life}=this,own=asks(this.hero.walker),story=life.host.story;this.stays-=dt;if(story?.t!==undefined)story.freed=story.t;
    if(E)room.follow(M,E);if(this.stays>0&&!own)return;this.stays=0;room.end();this.k.go(0,own?1.1:2.1);
  }
  /** Before him, and then round to behind him: about him, wherever he is by then. */
  _after(g,q,E,dt){
    const {M,from:F,walks:W}=this;if(this.stays>0)this.gone+=dt;let b=F.b,r=F.r;if(W){const o=place(W,F,this.gone,this.at_??=[0,0]);b=Math.atan2(o[0],o[1]);r=Math.hypot(o[0],o[1]);if(this.stays>0)this.away=r}
    const x=q.x-M[0],z=q.z-M[2],a=Math.atan2(x,z);this.arc??=0;this.arc+=wrap(b-a-this.arc);const to=a+this.arc*g,R=mix(Math.hypot(x,z),r,g);
    E[0]=M[0]+Math.sin(to)*R;E[1]=mix(q.y,M[1]+F.y,g);E[2]=M[2]+Math.cos(to)*R;return E;
  }
  // ---- the light ----
  /** The eye of the lens goes by him and not by the shade about him: under an awning the sun may lie on his breast all the same, and
   *  then cream would be white and his skin pink. Where hardly any light comes to him it opens: brown wool in the shade of a wall is
   *  still brown wool. Looked at now and then in the picture itself (shade.js), when nothing is held before him; and so too while he
   *  goes out and the lens goes before him. Then it comes back to the exposure of the game, on its way back behind him. */
  _shade(dt){
    const {hero}=this,{engine}=hero.walker;if(!engine.post?.setExposure)return;const looks=()=>!this.square&&(!this.over||this.stays>0);if(this.over&&!(this.stays>0))this.wish=1;
    if(looks()&&this.at>.5&&this.t-this.felt>LOOK&&globalThis.document?.createElement){
      this.felt=this.t;const day=sunUp(engine)>.10,k=this.fill;
      // What passes before the lens for a moment is not he: two looks have to say the same.
      whenShown(()=>looks()?bright(hero):null,b=>{const to=eased(k,b,day)/k,was=this.last??1;this.last=to;this.wish=k*((to-1)*(was-1)<=0?1:Math.abs(to-1)<Math.abs(was-1)?to:was)});
    }
    // He turns this way and that, and the sun is on him and is not: the lens closes at once, and opens again only slowly.
    const slow=this.wish>this.fill&&this.fill<1&&!this.over;this._light(this.fill+(this.wish-this.fill)*(this.calm?1:1-Math.exp(-(slow?.5:3)*dt)));
  }
  _light(k){if(eye!==this||Math.abs(k-this.fill)<.0004&&k!==1)return;this.fill=k;this.hero.walker.engine.post?.setExposure?.(k);if(k===1&&this.over)eye=null}
  /** Where the lens stands: free to see him from head to foot, nobody between, no leaves, the light on his front, and not far to go.
   *  at: if he stood there; coarse: from fewer sides, for a first look. The answer has its price in `sum`, the less the better; hid and
   *  bare: how much of him is hidden, and of his feet or his belt. */
  _choose(q,ceiling,{at=null,coarse=false}={}){
    const {hero}=this,w=hero.walker,{world}=hero,p=w.worldPos,M=at?[at[0],at[1]+.9,at[2]]:this.M;if(!at){M[0]=p.x;M[1]=w._feetY+.9;M[2]=p.z}
    const fy=M[1]-.9,stand=[M[0],fy,M[2]],sides=coarse?16:SIDES;
    const from=Math.atan2(q.x-M[0],q.z-M[2]),far=Math.hypot(q.x-M[0],q.z-M[2]),sun=w.engine.sunDir,day=sun?.y>.02?Math.atan2(sun.x,sun.z):null,tall=(w.engine.camera.aspect||1.6)<1,list=[];
    const near=[];if(world?._collect)for(const c of world._collect(M[0]-5.4,M[0]+5.4,M[2]-5.4,M[2]+5.4))if(SOMEBODY.test(c.tag??'')&&Math.hypot(c.cx-M[0],c.cz-M[2])>.3&&c.maxY>fy+.5)near.push([c.cx,c.cz,c.kind==='cyl'?c.radius:Math.max(c.halfW,c.halfD)]);
    // Who will step aside when he is asked is not in the way, but it is better if nobody has to.
    // And who keeps his place close to him is left out of the picture (room.js, alone).
    const she=this.she,folk=(this.life.host.folk??[]).filter(s=>s.shown&&!s.gone&&Math.hypot(s.x-M[0],s.z-M[2])<5.4),goes=folk.filter(s=>s!==she&&this.room.moves(s)),out=folk.filter(s=>s!==she&&!goes.includes(s)&&Math.hypot(s.x-M[0],s.z-M[2])<ALONE);for(let i=near.length;i--;)if([...goes,...out].some(s=>Math.hypot(s.x-near[i][0],s.z-near[i][1])<.45))near.splice(i,1);
    for(const s of folk)if(!goes.includes(s)&&!out.includes(s))near.push([s.x,s.z,.3]);const asked=(x,z)=>goes.reduce((n,s)=>n+(Room.blocks(s.x,s.z,M,[x,0,z])?1:0),0);
    // The whole of him has to be free, not only the middle: at his shoulders the picture is wider than at the lens.
    // 2: somebody stands before him. 1: somebody stands so close beside him or behind him that he is in the picture too: that is no reason to show his back.
    const between=E=>{const x=M[0]-E[0],z=M[2]-E[2],l=x*x+z*z;let n=0;for(const [cx,cz,r] of near){const t=clamp(((cx-E[0])*x+(cz-E[2])*z)/l,0,.9);if(Math.hypot(E[0]+x*t-cx,E[2]+z*t-cz)<r+.30+.30*t){if(((M[0]-cx)*x+(M[2]-cz)*z)/Math.sqrt(l)>.2)return 2;n=1}}return n};
    const posts=(P,s)=>{const x=Math.cos(s.a)*.42,z=-Math.sin(s.a)*.42;for(const k of [1,-1])for(const h of [.30,1.0,1.65]){const A=[M[0]+x*k,fy+h,M[2]+z*k],B=[P[0]+x*k*.25,P[1],P[2]+z*k*.25];if(ballCast(world,B,A,.05)<.97)return true}return false};
    const S=this.sight,high=hero.body?.height??.955,must=[...new Set([...this.sells,...BARE])],hides=(P,part)=>S?S.hidden(P,part,high,stand):0;
    for(let i=0;i<sides;i++)for(const r of tall?coarse?[4.3,2.8]:[4.3,3.5,2.8,2.2,1.7]:coarse?[3.6,2.5]:[3.6,3.0,2.5,2.0,1.6]){
      const a=from+(i%2?1:-1)*Math.ceil(i/2)*Math.PI*2/sides,arc=wrap(a-from),lit=day===null?0:.5*(1-Math.cos(wrap(a-day)-.6*Math.sign(wrap(a-day)))),x=M[0]+Math.sin(a)*r,z=M[2]+Math.cos(a)*r;
      const g=w._groundYAt(x,z);if(g>fy+1.1||g<fy-1.2)continue;const plain=.24*Math.abs(arc)+.75*lit+.5*((tall?4.3:3.6)-r)+.16*Math.min(4,asked(x,z));
      for(const [up,more] of coarse?LEVELS.slice(0,1):LEVELS){
        const y=Math.max(M[1]+up,g+.6);if(y>M[1]+.95||ceiling!=null&&y>ceiling-.2)continue;
        const s={a,r,arc,y,way:Math.abs(arc)*(r+far)/2+Math.abs(r-far)},P=[x,y,z];
        // What is hidden of him counts for more than the sun and the way there; what she sells counts twice.
        s.hid=hides(P,'all');s.bare=must.reduce((n,p)=>Math.max(n,hides(P,p)),0);s.she=!!she&&this._beside(P,s,she,M);
        list.push([plain+more+2.6*s.hid+(s.bare?1.2+2.4*s.bare:0)+(s.hid?.4:0)+.7*hides(P,'room')-(s.she?WITH:0),s,P]);
      }
    }
    list.sort((a,b)=>a[0]-b[0]);const top=[M[0],fy+1.6,M[2]],low=[M[0],fy+.35,M[2]];let best=null,least=Infinity;
    for(const [n,s,P] of list){
      if(n>=least)break;
      if(inStone(world,P,.18)||ballCast(world,M,P,.16)<1||ballCast(world,top,P,.10)<1||ballCast(world,low,P,.05)<1)continue;const close=between(P);if(close===2)continue;
      // A post beside him is no post before him, and a few leaves are no tree: but only if there is nothing much better.
      const leaves=coarse?0:this._leaves(P,s,M);if(leaves>=.3)continue;const sum=n+(posts(P,s)?1.2:0)+(leaves>.10?1.6:0)+(close?1.3:0);if(sum<least){least=sum;best=s}
    }
    if(best)best.sum=least;return best;
  }
  /** Is she who sells in the free part of the picture from there: beside him, not behind him, and nothing before her face? */
  _beside(P,s,she,M=this.M){
    const {sight}=this,dx=(M[0]-P[0])/s.r,dz=(M[2]-P[2])/s.r,x=she.x-P[0],z=she.z-P[2],deep=x*dx+z*dz;if(deep<1.2)return false;
    const [x0,y0,x1,y1]=this.open_,[,h]=PARTS.all,wide=this.hero.walker.engine.camera.aspect||1.6,k=this.hero.body?.height??.955,tall=Math.max(h/(y1-y0),1.12/(x1-x0)/wide)*k;
    const beside=Math.abs(z*dx-x*dz)/deep*s.r,edge=tall/2*wide*(x1-x0);
    return beside>.34+.24*s.r/deep&&beside<edge-.16*s.r/deep&&(!sight||sight.sees(P,[she.x,(she.y??M[1]-.9)+1.48,she.z],0));
  }
  _leaves(P,s,M=this.M){
    const c=probe??=new PerspectiveCamera(),{engine}=this.hero.walker;if(!engine.floatingOrigin)return 0;const [x,z]=engine.floatingOrigin.worldToLocalXZ(P[0],P[2]),[mx,mz]=engine.floatingOrigin.worldToLocalXZ(M[0],M[2]);
    c.fov=2*Math.atan(1.1/s.r)*180/Math.PI;c.aspect=.8;c.near=.1;c.far=30;c.updateProjectionMatrix();c.position.set(x,P[1],z);c.lookAt(mx,M[1],mz);c.updateMatrixWorld(true);return fillOf(c);
  }
}
