// Lykos talks with somebody in the street. Both turn to each other, the feet
// first and then the head, and the lens steps aside, in one move, to a place
// from which both faces are seen. It goes there only where nothing is between:
// no wall, no leaves, nobody else. If there is no such place it stays where it
// is. At the end it comes back the way it went.
// In his own eyes (V) the view turns to the other's face and that is all.
import {PerspectiveCamera} from 'three';
import {Glide} from './hero-around.js';
import {ballCast,inStone} from './hero-camera.js';
import {fillOf} from './hero-fade.js';
import {clamp,mix,smooth,wrap} from './hero-gait.js';

// How far the lens stands towards one of the two from the middle between them, in radians: a little behind Lykos is best.
const TOWARDS=[.14,-.14,.38,-.38,.62];
const SHOULDER=[.62,.45,.80,.25]; // a stone has one face to show: over his shoulder is enough, and nearer
const NEARER=[1,.82,.66,.52];
const PATH=[.2,.4,.6,.8,1];
const SOMEBODY=/^(person|resident|horse|crowd|cart)/;
const HEAD=.28; // seconds after the feet
const ANSWER=2.6; // an answer that was chosen takes him no longer than this
let probe=null;

/** Who he talks with. who: somebody of the crowd, or the name of one of the cast. Null if he is nowhere to be seen. */
export function partner(host,who){
  const at={x:0,y:0,z:0};
  if(who&&typeof who==='object')return {at(){at.x=who.x;at.y=who.y+(who.sit?1.18:1.64)*(who.look?.tall??1);at.z=who.z;return at},turn(){},leave(){}};
  const cast=host?.cast;if(!who||!cast?.has?.(who))return null;
  let was=null;const free=()=>{const s=cast.people?.get(who);return s&&!s.follow&&!s.path&&!/sit|squat|ground|sleep|kneel/.test(s.want??'')?s:null};
  return {at(){const h=cast.head(who);at.x=h.x;at.y=h.y;at.z=h.z;return at},
    turn(x,z){if(was===null&&free()){was=cast.head(who).yaw;cast.turn(who,x,z,0)}cast.look?.(who,'player')},
    leave(){const s=free();if(s&&was!==null)s.turnTo=was}};
}

/** A stone that is greeted (a herm): seen beside him in the same way, but he stays his own master. Any step or look of his ends it. */
export function stone(at){return {still:true,at(){return at},turn(){},leave(){}}}

export class Exchange{
  constructor(hero,other){
    this.hero=hero;this.other=other;this.t=0;this.over=false;this.k=new Glide(0);this.view=new Glide(0);this.shot=null;this.tried=false;this.arc=0;this.at=0;this.o={};this.look_=[0,0];
    const p=hero.walker.worldPos;other.turn(p.x,p.z);
  }
  get act(){return this.hero.body?.face?.act}
  /**
   * who: 'me' or 'them'; text: what is said; mood: a name of hero-feelings.js. The strip shows what the other says to his answer in the same
   * moment as the answer is chosen: he says it all the same, not too slowly, and listens after that.
   */
  says(who,text=null,{mood=null,chosen=false}={}){
    if(this.over||!this.hero.leads)return;const {act}=this;
    if(who==='me'){this.then=null;if(text&&act){const n=act.say(text,{mood});if(chosen&&n>ANSWER)act.say(text,{mood,seconds:ANSWER});this.mine=chosen}this.hero.play('talk');return}
    if(this.mine&&act?.speaking>.15){this.then=text??'';this.felt=mood;return}
    act?.hush();act?.hears(text,mood);this.hero.play('listen');
  }
  /** He has said his answer: now he listens to what is said to it. */
  _heard(){
    const {act,hero}=this,g=hero.gesture;if(this.then!==null&&this.then!==undefined&&!(act?.speaking>0)){const t=this.then;this.then=null;this.mine=false;act?.hears(t,this.felt);if(!this.over)hero.play('listen')}
    // A gesture has its time; a long line has more.
    else if(act?.speaking>.6&&hero.motion?.act==='talk'&&g&&g.t>g.time-.5&&!g.idle)hero.play('talk');
  }
  end(){if(this.over)return;this.over=true;this.other.leave();this.then=null;this.act?.hush();const g=this.hero.gesture;if(g&&/talk|listen/.test(this.hero.motion?.act??''))g.t=Math.max(g.t,g.time-.35);this.k.go(0,this.hero.walker.reducedMotion?0:(this.T??0)*.9)}
  /** Nothing of it is left in the picture. */
  get done(){return this.over&&this.k.still}
  /** Before the body moves. */
  body(dt){
    this.t+=dt;if(this.over)return;this._heard();const {hero}=this,p=hero.walker.worldPos,b=this.other.at();
    if(this.other.still){const w=hero.walker,[x,y]=w.axes??[0,0];this.was??=[w.yaw,w.pitch];if(x||y||hero.now>.6||Math.hypot(wrap(w.yaw-this.was[0]),w.pitch-this.was[1])>.004)return this.end()}
if(Math.hypot(b.x-p.x,b.z-p.z)<.2)return;
    hero.face=Math.atan2(b.x-p.x,b.z-p.z);hero.aim=null;hero.going[0]=hero.going[1]=0;
  }
  /** Where his head looks: a moment later than the feet, at the other's face. Else null. */
  get look(){
    if(this.over||this.t<HEAD)return null;const {hero,look_}=this,w=hero.walker,p=w.worldPos,b=this.other.at();
    look_[0]=Math.atan2(b.x-p.x,b.z-p.z);look_[1]=Math.atan2(b.y-w._feetY-1.60*hero.body.height,Math.hypot(b.x-p.x,b.z-p.z));return look_;
  }
  /** In his eyes: the view turns to the other's face. */
  turn(dt){
    const {hero,view}=this,w=hero.walker;if(this.over)return;if(this.other.still)return this.end();const b=this.other.at(),p=w.worldPos,x=b.x-p.x,z=b.z-p.z,d=Math.hypot(x,z);if(d<.2)return;
    if(!view.goal){this.from=[w.yaw,w.pitch];this.by=wrap(Math.atan2(-x,-z)-w.yaw);view.go(1,w.reducedMotion?0:clamp(.45+.3*Math.abs(this.by),.5,1.2))}
    if(view.x===1&&view.still&&this.held)return;const g=view.step(dt);w.yaw=this.from[0]+this.by*g;w.pitch=mix(this.from[1],clamp(Math.atan2(b.y-w._feetY-w.eyeHeight,d),-.6,.6),g);this.held=view.still;
    if(hero._yaw!==undefined){hero._yaw=w.yaw;hero._pitch=w.pitch}
  }
  heads(){const {hero}=this,w=hero.walker,p=w.worldPos,b=this.other.at();return [[p.x,w._feetY+1.60*hero.body.height,p.z],[b.x,b.y,b.z]]}
  /** The lens of this picture: q as the camera behind him would have it, in the city's coordinates. Returns it, or another. */
  lens(dt,q,ceiling=null){
    if(!this.tried&&!this.over){
      this.tried=true;const [A,B]=this.heads();this.M=[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2];
      this.shot=this._choose(q,A,B,ceiling);
      if(this.shot){this.arc=this.shot.arc;this.T=clamp(.85+.33*this.shot.way,1,1.9)*(this.other.still?.87:1);this.k.go(1,this.hero.walker.reducedMotion?0:this.T)}
    }
    const {shot,M,o}=this;if(!shot){if(!this.over&&!this.other.still&&this.hero.camera.eyes.x>.9)this.turn(dt);return q}
    // They may still take a step.
    if(!this.over){const [A,B]=this.heads(),e=1-Math.exp(-2.5*dt);for(let i=0;i<3;i++)M[i]+=((A[i]+B[i])/2-M[i])*e}
    const g=this.k.step(dt);this.at=g;if(g<=1e-5&&this.k.still)return q;
    const E=this._on(g,q,shot,this.E??=[0,0,0]),world=this.hero.world,p=this.hero.walker.worldPos;
    const n=[mix(p.x,M[0],g),M[1],mix(p.z,M[2],g)],f=ballCast(world,n,E,.14);if(f<1)for(let i=0;i<3;i++)E[i]=n[i]+(E[i]-n[i])*f;
    E[1]=Math.max(E[1],this.hero.walker._groundYAt(E[0],E[2])+.35);
    const x=M[0]-E[0],z=M[2]-E[2],flat=Math.hypot(x,z),y0=Math.atan2(q.dx,q.dz),p0=Math.asin(clamp(q.dy,-1,1));
    this.dy=(this.dy??0)+wrap(Math.atan2(x,z)-y0-(this.dy??0));
    const a=y0+(this.dy+shot.pan)*g,b=mix(p0,Math.atan2(M[1]-shot.low-E[1],flat),g),c=Math.cos(b);
    o.x=E[0];o.y=E[1];o.z=E[2];o.dx=Math.sin(a)*c;o.dy=Math.sin(b);o.dz=Math.cos(a)*c;o.fov=mix(q.fov,shot.fov,g);o.cut=0;return o;
  }
  /** On the way, 0 to 1: round the middle between them, never across it. */
  _on(g,q,shot,E){
    const {M}=this,x=q.x-M[0],z=q.z-M[2],a=Math.atan2(x,z);this.arc+=wrap(shot.a-a-this.arc);
    const to=a+this.arc*g,r=mix(Math.hypot(x,z),shot.r,g);E[0]=M[0]+Math.sin(to)*r;E[1]=mix(q.y,shot.y,g);E[2]=M[2]+Math.cos(to)*r;return E;
  }
  _choose(q,A,B,ceiling){
    const {hero,M}=this,w=hero.walker,{world}=hero,dx=A[0]-B[0],dz=A[2]-B[2],d=Math.hypot(dx,dz);
    if(hero.horse?.ridden||d<.35||d>4.2||Math.abs(A[1]-B[1])>1)return null;
    const to=Math.atan2(dx,dz),wide=w.engine.camera.aspect||1.6,from=Math.atan2(q.x-M[0],q.z-M[2]),far=Math.hypot(q.x-M[0],q.z-M[2]),R=(1.5+.72*d)*clamp(1.35/wide,1,1.5),all=[],card=this.other.still&&wide>1.1;
    // Who else stands about.
    const pad=R+1,near=[];if(world)for(const c of world._collect(M[0]-pad,M[0]+pad,M[2]-pad,M[2]+pad))if(SOMEBODY.test(c.tag??'')&&Math.hypot(c.cx-A[0],c.cz-A[2])>.3&&Math.hypot(c.cx-B[0],c.cz-B[2])>.4&&c.maxY>M[1]-.7)near.push([c.cx,c.cz,c.kind==='cyl'?c.radius:Math.max(c.halfW,c.halfD)]);
    const between=(E,H)=>{const x=H[0]-E[0],z=H[2]-E[2],l=x*x+z*z;for(const [cx,cz,r] of near){const t=clamp(((cx-E[0])*x+(cz-E[2])*z)/l,0,1);if(Math.hypot(E[0]+x*t-cx,E[2]+z*t-cz)<r+.12||Math.hypot(E[0]-cx,E[2]-cz)<r+.5)return true}return false};
    for(const side of [1,-1])for(const s of this.other.still?SHOULDER:TOWARDS)for(const k of NEARER){
      const a=to+side*(Math.PI/2-s),r=R*k,arc=wrap(a-from),half=(d/2*Math.cos(s)+.30+.10*d)*(card?1.2:1),deep=r-d/2*Math.abs(Math.sin(s))*.5;
      const shot={a,r,arc,y:M[1]+.05,low:.17*r/2.4,fov:clamp(2*Math.atan(half/deep/wide)*180/Math.PI,34,58),pan:0,way:Math.abs(arc)*(r+far)/2+Math.abs(r-far)};
      // The card with what is cut into the stone stands on the right: both move a little to the left.
      if(card)shot.pan=-Math.atan(.22*Math.tan(shot.fov*Math.PI/360)*wide);
      all.push([.30*Math.abs(arc)+.9*Math.abs(s-(this.other.still?.6:.1))+(1-k)*1.1,shot]);
    }
    all.sort((a,b)=>a[0]-b[0]);const E=[0,0,0];
    for(const [,shot] of all){
      const x=M[0]+Math.sin(shot.a)*shot.r,z=M[2]+Math.cos(shot.a)*shot.r,y=Math.max(shot.y,w._groundYAt(x,z)+.55),P=[x,y,z];if(y>shot.y+.7||ceiling!=null&&y>ceiling-.2)continue;shot.y=y;
      if(inStone(world,P,.2)||ballCast(world,M,P,.22)<1||ballCast(world,A,P,.07)<1||ballCast(world,B,P,.07)<1||between(P,A)||between(P,B))continue;
      let free=true;this.arc=shot.arc;
      for(const g of PATH){this._on(g,q,shot,E);const n=[mix(A[0],M[0],g),M[1],mix(A[2],M[2],g)];if(inStone(world,E,.14)||ballCast(world,n,E,.14)<1||w._groundYAt(E[0],E[2])+.3>E[1]){free=false;break}}
      if(!free||this._leaves(P,shot)>.12)continue;
      return shot;
    }
    return null;
  }
  /** How much of the picture leaves would fill. */
  _leaves(P,shot){
    const c=probe??=new PerspectiveCamera(),{engine}=this.hero.walker,[x,z]=engine.floatingOrigin.worldToLocalXZ(P[0],P[2]),[mx,mz]=engine.floatingOrigin.worldToLocalXZ(this.M[0],this.M[2]);
    c.fov=shot.fov;c.aspect=engine.camera.aspect||1.6;c.near=.1;c.far=50;c.updateProjectionMatrix();c.position.set(x,P[1],z);c.lookAt(mx,this.M[1]-shot.low,mz);c.updateMatrixWorld(true);return fillOf(c);
  }
}
/** Both faces in the picture? For tests: the angles of a head from the middle of the picture, as parts of its half width and half height. */
export function inPicture(o,head,aspect){
  const l=Math.hypot(o.dx,o.dz),x=head[0]-o.x,y=head[1]-o.y,z=head[2]-o.z,ahead=x*o.dx+y*o.dy+z*o.dz,right=(-x*o.dz+z*o.dx)/l,up=(y-ahead*o.dy)/l,t=Math.tan(o.fov*Math.PI/360);
  return [right/ahead/t/aspect,up/ahead/t,ahead];
}
