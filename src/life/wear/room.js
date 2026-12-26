// Room to be looked at in. People who stand where he wants to be seen, or between him and the lens, go two or three steps aside,
// each of them on his own feet, turn round and look on; when he leaves they go back to where they stood. Whoever sits, works,
// rides or plays a part in a story keeps his place: past him the lens has to find its own way (mirror.js).
//   const r=new Room(life)     r.moves(p)          will he go, if he is asked?
//   r.follow(M,E)              the same while he walks and the lens goes before him
//   r.clear(M,E)               round the man M and on the way to the lens E ([x,y,z] each). Gives the seconds it takes
//   r.invite(p)                he comes nearer, to a place in the picture beside the man, and turns to him: he has something to say
//   r.alone(M,dt,but,all,E,near)   nobody within ALONE metres of him is drawn, but the one who sells: a boy at his heels would lend him a third leg.
//                              So would one who stands two steps farther back, but right behind him as the lens at E sees it; and who stands
//                              nearer to the lens than he would be larger than he. all: those too who are still on their way aside.
//                              near 0: he walks, and only the last counts. True while somebody is still fading. r.back(): they are there again
//   r.update(dt)  r.end()             who comes later is asked aside too; who walks by waits a while, and looks on
import {ballCast} from '../../game/hero-camera.js';
import {clamp,wrap} from '../../game/hero-gait.js';
const STILL=/squat|sleep|ground|tread|pick|hoe|setStone|draw|turnOver|scoop|tip|pour|libate|pound|chisel|knead|wheel|spin|lyre|lean|row|rope/;
/** Metres: as far as nobody stands from him; from the line of the lens; where they stand to look on. PACE: metres a second. */
export const NEAR=1.6,LINE=.85,ON=[2.3,2.7,3.1],PACE=1.05;
/** Seconds: how often it is looked who has come, and how long a passer-by lets himself be kept. */
const OFTEN=.3,STAY=14;
/** Metres: nearer to him than this nobody is in the picture; farther than this he is in it again. */
export const ALONE=1.5,BACK=1.85;
/** Metres: so far behind him, and so little beside him, that his legs and theirs are one bundle. */
export const BEHIND=3.2,COVER=.44;
/** Who has come this share of the way from him to the lens stands before him, while he is looked at and while he walks; and half as wide as
 *  this many metres is the picture where he stands. */
export const BEFORE=[.15,.3],HALF=1.9;
export class Room{
  constructor(life){this.life=life;this.out=new Map();this.kept=new Map();this.hid=new Map();this.next=0;this.guest=null;this.near=NEAR;this.line=LINE;this.M=null;this.E=null}
  get folk(){return this.life.host.folk??[]}
  moves(p){
    return !!(p.shown!==false&&!p.gone&&p.look&&!p.seat&&!p.mount&&!p.resident&&!p.up&&!p.round&&!p.post?.story&&!p.post?.show&&!STILL.test(p.base??'')&&!(p.look.things?.length>1&&p.bears));
  }
  /** The figure of a seller, by her name and not by where somebody stands: 'm-…' at a stall of the market, 'p-…' of the neighbours. Null if she is not drawn. */
  seller(id){
    const all=this.life.host.cast?.people;for(const k of ['m-','p-']){const s=all?.get?.(k+id);if(s?.p&&!s.p.gone&&s.p.shown!==false)return s}return null;
  }
  /** She looks at him and nods: it is paid. Her head is moved by the cast (living/cast.js, _live). Where she is not drawn, nobody nods. */
  nods(id){
    const s=this.seller(id),L=s?.live;if(!L)return null;
    s.p.watching='visitor';s.p.eyes=Math.max(s.p.eyes??0,2.6);L.nodding=0;L.deep=.13;L.nod=4;return s.p;
  }
  /** Is he in the way there? */
  static blocks(x,z,M,E,near=NEAR,line=LINE){
    const u=x-M[0],v=z-M[2];if(Math.hypot(u,v)<near)return true;const a=E[0]-M[0],b=E[2]-M[2],l=Math.hypot(a,b)||1,on=(u*a+v*b)/l;return on>0&&on<l+.9&&Math.abs(u*b-v*a)/l<line;
  }
  /** He walks, and the lens before him: only who comes into the line itself is asked aside. */
  follow(M,E){this.near=.95;this.line=.75;this.M=[...M];this.E=[...E]}
  clear(M,E){
    this.M=[...M];this.E=[...E];let sec=0;
    for(const p of this.folk)if(this.moves(p)&&Math.abs((p.y??M[1]-.9)-M[1]+.9)<.35&&Room.blocks(p.x,p.z,M,E)){const to=this._place(p,M,E,ON);if(to)sec=Math.max(sec,this._send(p,to))}
    return sec;
  }
  /** The nearest free place out of the picture's middle, from which he can see him. */
  _place(p,M,E,far,from=.95,to=2.2){
    const w=this.life.host.hero.walker,world=this.life.host.hero.world,lens=Math.atan2(E[0]-M[0],E[2]-M[2]),y=w._feetY,at=Math.atan2(p.x-M[0],p.z-M[2]),list=[];
    for(const r of far)for(const s of [1,-1])for(let k=0;k<6;k++){const a=lens+s*(from+(to-from)*k/5),x=M[0]+Math.sin(a)*r,z=M[2]+Math.cos(a)*r;list.push([Math.hypot(x-p.x,z-p.z)+.5*Math.abs(wrap(a-at)),x,z])}
    list.sort((a,b)=>a[0]-b[0]);
    for(const [,x,z] of list){
      const g=w._groundYAt(x,z);if(Math.abs(g-y)>.25||Math.abs(w._groundYAt((x+p.x)/2,(z+p.z)/2)-y)>.35)continue;
      if(this.folk.some(o=>o!==p&&o.shown&&Math.hypot((this.out.get(o)?.x??o.x)-x,(this.out.get(o)?.z??o.z)-z)<.62))continue;
      // Not through him, and not through a wall or a table.
      const X=x-p.x,Z=z-p.z,l=X*X+Z*Z||1,t=clamp(((M[0]-p.x)*X+(M[2]-p.z)*Z)/l,0,1);if(Math.hypot(p.x+X*t-M[0],p.z+Z*t-M[2])<Math.min(.6,Math.hypot(p.x-M[0],p.z-M[2])-.02))continue;
      if(this._shut(world,p,x,z,y))continue;return [x,z];
    }
    return null;
  }
  _shut(world,p,x,z,y){
    if(!world)return false;const l=Math.hypot(x-p.x,z-p.z);if(l<.05)return false;
    // From a hand's breadth beside himself: his own body is in the city's list of what one runs into.
    const k=Math.min(.45,l*.5)/l,a=[p.x+(x-p.x)*k,0,p.z+(z-p.z)*k],b=[x,0,z];for(const h of [.5,1.2]){a[1]=b[1]=y+h;if(ballCast(world,a,b,.22)<1)return true}return false;
  }
  _send(p,[x,z]){
    const o=this.out.get(p)??{home:[p.x,p.z]};o.x=x;o.z=z;o.there=false;this.out.set(p,o);p.step=[x,z];p.watching='visitor';p.eyes=6;p.heed=Math.max(p.heed??0,9);return Math.hypot(x-p.x,z-p.z)/PACE;
  }
  get jostle(){return globalThis.__FOLK?.life?.jostle??null}
  /** Where he would stand to say his word; null if he would have to come through the picture, close to the lens. */
  comes(p){
    if(!this.M||!this.moves(p))return null;const {M,E}=this,to=this._place(p,M,E,[1.68,1.85,2.05],1.75,2.35);if(!to)return null;
    const a=E[0]-M[0],b=E[2]-M[2],l=Math.hypot(a,b)||1;for(let k=0;k<=8;k++){const u=p.x+(to[0]-p.x)*k/8-M[0],v=p.z+(to[1]-p.z)*k/8-M[2],on=(u*a+v*b)/l;if(on>.8&&Math.abs(u*b-v*a)/l<1.5)return null}return to;
  }
  invite(p){
    const to=this.comes(p);if(!to)return false;this.guest=p;this._send(p,to);p.heed=14;return true;
  }
  /** Those who come later: who has stopped in the way goes aside as well, who is about to walk through waits and looks on. */
  _watch(){
    const {M,E}=this;for(const p of this.folk){
      if(p.shown===false||p.gone||Math.abs((p.y??M[1]-.9)-M[1]+.9)>.35||Math.hypot(p.x-M[0],p.z-M[2])>6)continue;
      if(p.walker){
        // Nobody is kept standing for ever, and who is already in the middle of it goes on.
        const s=Math.sin(p.yaw??0),c=Math.cos(p.yaw??0),n=this.kept.get(p)??0;
        if(n<STAY&&!Room.blocks(p.x,p.z,M,E,this.near,this.line)&&[.7,1.5].some(d=>Room.blocks(p.x+s*d,p.z+c*d,M,E,this.near,this.line))){this.kept.set(p,n+OFTEN);p.heed=Math.max(p.heed??0,OFTEN*2.5)}
      }else if(this.moves(p)&&p!==this.guest&&(this.out.get(p)?.there??true)&&Room.blocks(p.x,p.z,M,E,this.near-.15,this.line-.1)){const to=this._place(p,M,E,ON);if(to)this._send(p,to)}
    }
  }
  update(dt){
    if(this.M&&(this.next-=dt)<0){this.next=OFTEN;this._watch()}
    for(const [p,o] of this.out){
      if(p.gone){this.out.delete(p);continue}
      const x=o.x-p.x,z=o.z-p.z,d=Math.hypot(x,z);if(o.there)continue;if(d<.03){o.there=true;continue}
      // The street lets them shuffle; two steps are walked (living/folk-life.js, makeRoom, does the rest and stands them down).
      p.step=[o.x,o.z];p.heed=Math.max(p.heed??0,1);const more=Math.min(d,Math.max(0,PACE*clamp(d/.4,.25,1)-.45)*dt);p.x+=x/d*more;p.z+=z/d*more;
    }
  }
  /** They fade within a quarter of a second, as those do who stand before the lens (game/hero-fade.js), and come again in the same way. */
  alone(M,dt,but=null,all=false,E=null,near=ALONE){
    const a=E?E[0]-M[0]:0,b=E?E[2]-M[2]:0,l=Math.hypot(a,b)||1;
    const out=(p,more=0)=>{
      const u=p.x-M[0],v=p.z-M[2];if(near&&Math.hypot(u,v)<(more?BACK:near))return true;if(!E)return false;const on=(u*a+v*b)/l,side=Math.abs(u*b-v*a)/l;
      // Who only walks by behind him is gone again at once.
      if(on<=0)return !!near&&!p.walker&&on>-BEHIND-more&&side*l/(l-on)<COVER+more;
      return on<l&&on/l>BEFORE[near?0:1]-more*.5&&side<HALF*(1-on/l)+.35+more;
    };
    const y=M[1]-.9;for(const [p,k] of [...this.hid]){
      if(p.gone){this.hid.delete(p);continue}
      // Who is on his way aside comes into the picture again when he stands, and not in the middle of a step.
      if(p===but||!out(p,.15)&&(this.out.get(p)?.there??true))this._shows(p);else if(k<1){const to=Math.min(1,k+4*dt);this.hid.set(p,to);p.thin=1-to;if(to===1)p.shown=false}
    }
    for(const p of this.folk)if(p!==but&&p.shown!==false&&!p.gone&&!this.hid.has(p)&&out(p)&&Math.abs((p.y??y)-y)<1.2&&(all||!this.moves(p))){const now=dt>=1;this.hid.set(p,now?1:0);if(now)p.shown=false}
    for(const [p,k] of this.hid)if(k<1&&p.shown!==false)return true;return false;
  }
  /** His feet have not come along while nobody saw him: they start anew where he is now (living/folk-feet.js). */
  _shows(p){this.hid.delete(p);if(p.shown===false){p.thin=0;p.shown=true;if(p.move)p.feet=p.move=null}}
  back(){for(const p of [...this.hid.keys()])if(!p.gone)this._shows(p);this.hid.clear()}
  /** They look on for a while; then each does what he did. */
  end(){this.back();this.M=null;for(const [p,o] of this.out){if(p.gone)continue;p.heed=Math.min(p.heed??0,1.2);if(!o.there)p.step=null;
    // The street brings him home as soon as nobody is in his way (living/jostle.js).
    if(!p.walker&&!p.round&&p.struck){p.struck.homeX=o.home[0];p.struck.homeZ=o.home[1];this.jostle?.leaves(p)}}this.out.clear()}
}
