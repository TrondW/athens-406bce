// How a horse goes, from a stand to a gallop.
//
// Each hoof is put down in the city's own coordinates and stays there until it
// is lifted, so it cannot slide. Four numbers say which gait it is: when in the
// stride each hoof comes down. A change of gait is those numbers going over to
// others within a stride or so; a leg that must come later or sooner takes a
// longer or shorter flight, never a jump. The trunk is carried: at any moment
// its height and tilt are what the load on the four legs makes of them, so it
// changes as smoothly as the footfalls do.
//
// Timing from slow-motion film of living horses and Muybridge's plates (1887).
// Load as half a sine, two-humped at the walk: Alexander, Principles of Animal
// Locomotion (2003), ch. 7. Head at the walk: Loscher, Meyer, Kracht and
// Nyakatura, Proc. R. Soc. B 283 (2016) 20161908: lowest over the single
// foreleg, highest while both bear, about 9 cm in all.
//
// Lengths are those of the scan (1.15 to the withers); SIZE makes a horse of
// 1.38 m, an ordinary Greek height (skeletons from Athens and the frieze both
// point to 1.35 to 1.45 m).
import {clamp,mix,smooth,wrap} from './hero-gait.js';

export const SIZE=1.20,TAU=Math.PI*2;
const ease=(k,dt)=>1-Math.exp(-k*dt),near=x=>x-Math.round(x),G=9.81,LAND=.32;
/**
 * speed: what he likes best, m/s; span: the least and the most he does in it.
 * rate: strides a second, at a stand and what every m/s adds: so both stride and rate grow with speed.
 * at: when near hind, near fore, off hind, off fore come down, in strides (canter and gallop: the off fore leads).
 * The rest are pairs, at the two ends of the span:
 * duty: how long a hoof stays down. hump: how two-humped its load is. heave, rock: how much of the load moves the trunk up and down, and tilts it.
 * fore, hind: how high the fetlock comes. low: how deep he carries his trunk. neck: + is down and out. nod: over each foreleg. reach: over both of them, up again when the hind legs come under him. poll: how far he opens it, the nose out. round: how the back bends. narrow: how close to one line the hooves fall.
 */
export const gaits={
  halt:  {speed:0},
  walk:  {speed:1.6,span:[.4,2.4], rate:[.72,.26],  at:[0,.25,.5,.75],  duty:[.66,.575],hump:[.5,.5],heave:[1,1],   rock:[.5,.5],  fore:[.055,.085],hind:[.040,.065],low:[.010,.026],neck:[.09,.05],  nod:[.090,.115],reach:[0,0],    poll:[.04,.05],round:[0,0],   narrow:[1,.92]},
  trot:  {speed:3.5,span:[1.9,5.2],rate:[1.0,.165], at:[0,.5,.5,0],     duty:[.47,.345],hump:[0,0],  heave:[.8,.95],rock:[.4,.4],  fore:[.12,.19],  hind:[.080,.135],low:[.032,.046],neck:[-.13,-.06],nod:[.014,.018],reach:[0,0],    poll:[0,.03],  round:[0,0],   narrow:[.88,.74]},
  canter:{speed:6.3,span:[3.6,8.2],rate:[1.25,.0985],at:[0,.24,.24,.47],duty:[.35,.235],hump:[0,0],  heave:[.55,.5],rock:[.40,.38],fore:[.17,.23],  hind:[.120,.180],low:[.034,.040],neck:[-.05,.13],nod:[0,0],      reach:[.125,.15],poll:[.02,.10],round:[.7,1],  narrow:[.72,.62]},
  gallop:{speed:9.5,span:[6.8,12], rate:[1.35,.0755],at:[0,.35,.15,.53],duty:[.275,.19],hump:[0,0],  heave:[.5,.4], rock:[.38,.32],fore:[.22,.27],  hind:[.180,.240],low:[.040,.045],neck:[.30,.46],  nod:[0,0],      reach:[.14,.17],poll:[.24,.36],round:[1.1,1.5],narrow:[.60,.52]},
};
export const order=['walk','trot','canter','gallop'];
// Backwards the legs go in diagonal pairs, each foreleg a little before the hind leg across from it.
const BACKWARDS=[0,.45,.5,-.05];
const KEYS=Object.keys(gaits.walk).filter(k=>Array.isArray(gaits.walk[k])&&!['span','rate','at'].includes(k));
// Joints of the near legs at rest: [y,z]. The sole's middle is the last point.
export const legs=[
  {name:'near hind',fore:false,x:.135},{name:'near fore',fore:true,x:.112},{name:'off hind',fore:false,x:-.135},{name:'off fore',fore:true,x:-.112},
];
/** share: how far the top bone goes with the leg. glide: how far the shoulder blade does. shift: the middle of a step against the leg at rest. */
export const joints={
  fore:{S:[1.02,.20],E:[.69,.165],K:[.43,.232],F:[.135,.240],H:[0,.295],toe:.05,bend:1,share:.55,glide:.30,shift:-.060},
  hind:{S:[.93,-.43],E:[.70,-.335],K:[.47,-.575],F:[.135,-.555],H:[0,-.505],toe:.05,bend:-1,share:.62,glide:.06,shift:.010},
};
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),less=(a,b)=>[a[0]-b[0],a[1]-b[1]],plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const rot=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)],turn=(a,b)=>Math.atan2(b[1]*a[0]-b[0]*a[1],a[0]*b[0]+a[1]*b[1]);
for(const j of Object.values(joints)){
  j.l0=len(j.S,j.E);j.l1=len(j.E,j.K);j.l2=len(j.K,j.F);
  // Hoof and pastern: the hoof tips about its toe T, the pastern about the coronet C.
  j.C=[.045,j.H[1]+(j.F[1]-j.H[1])/3];j.T=[0,j.H[1]+j.toe];
}
/** Where hoof (tip) and pastern (sunk) bring the fetlock, against where it is at rest. */
const lifted=(j,tip,pastern)=>less(plus(plus(j.T,rot(less(j.C,j.T),tip)),rot(less(j.F,j.C),pastern)),j.F);

/**
 * Bend a leg between its top S and the fetlock F, both [y,z]. straight: how
 * far its middle joint is held locked, 0 to 1 (the foreleg on the ground and
 * before it lands); otherwise the top bone goes with the leg and the middle
 * joint gives. out.short: what the leg lacks.
 */
export function bendLeg(j,S,F,straight,out){
  const L=j.l1+j.l2,e0=less(j.E,j.S),d=less(F,S),D=Math.hypot(...d),u=[d[0]/D,d[1]/D];
  const swing=-j.share*Math.atan2(F[1]-j.F[1]-S[1]+j.S[1],S[0]),free=len(plus(S,rot(e0,swing)),F)/L;
  // Never folded shut, never quite stretched.
  const most=j.bend>0?.9955:.972,least=.50,soft=(x,m,k)=>x<m-k?x:x>m+k?m:m-(x-m-k)**2/(4*k);
  let r=soft(free,most,.03);r=-soft(-r,-least,.05);r=mix(r,.9955,straight)*L;
  // Too far off for that: the leg stretches as far as it goes.
  r=clamp(Math.max(r,D-j.l0*.9995),0,L*.9995);const gap=Math.max(0,D-j.l0-r),reach=D-gap;
  const c=clamp((j.l0*j.l0+reach*reach-r*r)/(2*j.l0*reach),-1,1),s=Math.sqrt(1-c*c)*-j.bend,E=[S[0]+j.l0*(u[0]*c+u[1]*s),S[1]+j.l0*(u[1]*c-u[0]*s)];
  const G=plus(S,[u[0]*reach,u[1]*reach]),g=less(G,E),n=Math.hypot(...g),v=[g[0]/n,g[1]/n],x=(j.l1*j.l1-j.l2*j.l2+n*n)/(2*n),h=Math.sqrt(Math.max(0,j.l1*j.l1-x*x));
  // Down the leg is v; its front side is (v.z,-v.y) in y,z.
  const K=[E[0]+v[0]*x+j.bend*v[1]*h,E[1]+v[1]*x-j.bend*v[0]*h];
  out.S=S;out.E=E;out.K=K;out.F=G;out.short=gap;out.bent=n/L;
  out.a=[turn(e0,less(E,S)),turn(less(j.K,j.E),less(K,E)),turn(less(j.F,j.K),less(G,K)),0];return out;
}

/** How much higher than at rest a hip or shoulder may be over a hoof z before its place. late: the hoof tips already. */
const reach=(j,z,late)=>{const d=lifted(j,late?.55:0,late?.47-.2*z:-.45*z),far=j.bend>0?.886:.868,w=j.F[1]+d[1]-j.S[1]+(1-j.glide)*z;return j.F[0]+d[0]+Math.sqrt(Math.max(.2,far*far-w*w))-j.S[0]};
/** From nothing towards 1, with no corner at the beginning or the end. */
const effort=x=>x<=0?0:Math.tanh(x*x/(x+.25));
/** The larger of two, without a corner. */
const over=(a,b,k)=>{const h=clamp(.5+(b-a)/(2*k));return mix(a,b,h)+k*h*(1-h)};

/** Numbers that go over to others without a jolt: their speed and its change stay whole, and a new goal can come at any time. Counted in strides. */
class Blend{
  constructor(p){this.set(p)}
  set(p){this.p=[...p];this.c=null;this.goal=this.p;this.s=1;this.T=1}
  to(goal,T){
    const k=T/this.T,s=this.s;
    this.c=goal.map((g,i)=>{const q=this.c?.[i],v=q?k*(q[1]+s*(2*q[2]+s*(3*q[3]+s*(4*q[4]+s*5*q[5])))):0,a=q?k*k*(2*q[2]+s*(6*q[3]+s*(12*q[4]+s*20*q[5]))):0,A=g-this.p[i]-v-a/2,B=-v-a,C=-a;return [this.p[i],v,a/2,10*A-4*B+C/2,-15*A+7*B-C,6*A-3*B+C/2]});
    this.goal=goal;this.s=0;this.T=T;
  }
  get busy(){return !!this.c}
  /** Number i, n strides from now. */
  look(i,n=0){const q=this.c?.[i],s=this.s+n/this.T;return !q||s>=1?this.goal[i]:s<=0?this.p[i]:q[0]+s*(q[1]+s*(q[2]+s*(q[3]+s*(q[4]+s*q[5]))))}
  step(n){if(!this.c)return;const p=this.p.map((_,i)=>this.look(i,n));this.s+=n/this.T;this.p=p;if(this.s>=1)this.c=null}
}

/**
 * How fast he goes. The rider's wish is a speed; effort comes and goes, it is
 * never switched on, and the gait follows from the speed: he takes the next
 * one up later than he falls back out of it, so he does not waver.
 */
export class Pace{
  constructor(){this.v=0;this.a=0;this.gait='walk';this.kept=9;this.coil=0;this.set=0}
  get push(){return this.a}
  /** top: the speed wished, below nothing for stepping back. hard: how hard he is pulled up, 0 (let go) to 1. */
  update(dt,{top,hard=0}){
    this.coil=0;if(top<0||this.v<0)return this._back(dt,top);
    // From a stand he first gathers himself over his hind legs, the more the faster he is to go.
    if(top<=0||this.v>.3)this.set=0;else if(this.v===0){const T=mix(.09,.24,smooth(top,1.5,7));if((this.set+=dt)<T){this.coil=mix(.35,1,smooth(top,1.5,7));this.gait='walk';this.a=0;return 0}}
    const {v}=this,h=clamp(+hard),up=v<2?2.1:mix(2.4,2.0,smooth(v,6,10)),down=mix(2.3,mix(3.2,5.2,smooth(v,2,6)),h);
    const wish=top>0?clamp((top-v)*2.6,-down,up):-Math.min(down,mix(.45+.75*v,.8+2.4*v,h));
    this.a+=clamp((wish-this.a)*ease(9,dt),-mix(12,26,h)*dt,12*dt);
    this.v=Math.max(0,v+this.a*dt);if(top<=0&&this.v<.015)this.v=this.a=0;
    this._pick(dt,top,h>.5);return this.v;
  }
  /** Backwards: no faster than a slow walk, and soon still again. */
  _back(dt,top){
    this.set=0;this.gait='walk';this.kept=9;const wish=top<0?clamp((top-this.v)*3,-1.5,1.5):clamp(-this.v*5,.6,2.4);
    this.a+=clamp((wish-this.a)*ease(9,dt),-12*dt,12*dt);this.v=Math.min(0,this.v+this.a*dt);if(top>=0&&this.v>-.015)this.v=this.a=0;return this.v;
  }
  /** Somebody else says how fast he goes: he is led, or finds his own way. */
  follow(dt,v){this.a=this.coil=0;this.v=v;this._pick(dt,v,false);return this.gait}
  _pick(dt,top,hard){
    // Hardly in a gait he does not leave it again, however the rider wavers.
    this.kept+=dt;if(this.kept<.6&&!hard)return;
    const v=this.v,i=order.indexOf(this.gait);
    const up=[top>2.7?2.1:2.4,top>5.5?4.3:5.0,top>8.4?7.3:8.1][i],down=[0,hard?.7:1.75,hard?.7:3.8,6.9][i],to=v>up?order[i+1]:v<down?hard&&i===2?'walk':order[i-1]:this.gait;
    if(to!==this.gait){this.gait=to;this.kept=0}
  }
}

// ---- what the load of a pair of legs does to the end of the trunk above it ----
const part=(x,m)=>{const q=1-(x/m)**2;return Math.abs(q)<1e-3?(m===1?Math.PI/4:-.75*Math.PI):Math.cos(Math.PI*x/2)/q};
/** Harmonics 1 to 4 of the load, about the middle of a hoof's time on the ground. */
const load=(duty,hump)=>[1,2,3,4].map(n=>(part(2*n*duty,1)+hump/3*part(2*n*duty,3))/(1+hump/3));

export class HorseGait{
  constructor({onHoof=null,onLift=null}={}){
    this.onHoof=onHoof;this.onLift=onLift;this.phase=0;this.x=this.y=this.z=this.yaw=0;this.vx=this.vz=this.speed=0;this.gait='halt';this.time=0;this.moving=false;this.stride=1.4;this.rate=.8;
    this.body={x:0,y:0,z:0,pitch:0,roll:0,flex:0,tuck:0,hips:0};this.neck={up:0,nod:0,turn:0,poll:0};this.held=this.holding=0;this.spin=0;this.tilt=0;this.cant=this.canting=0;this.push=this.press=this.pressing=this.drive=this.check=0;this.coil=this.coiling=this.sliding=0;this.back=false;this.short=0;this.left=false;this.led=0;
    this.g=this.flying=0;this.at=new Blend(gaits.walk.at);this.w=new Blend([1,0,0,0]);this.now={};
    this.feet=legs.map((l,i)=>({...l,i,j:l.fore?joints.fore:joints.hind,mode:'stand',X:0,Y:0,Z:0,down:0,off:0,b:[0,0],bv:[0,0],h:0,hv:0,tip:0,pastern:0,pose:{}}));
    this._numbers(0);
  }
  world(lx,lz,yaw=this.yaw,x=this.x,z=this.z){const s=Math.sin(yaw)*SIZE,c=Math.cos(yaw)*SIZE;return [x+lx*c+lz*s,z+lz*c-lx*s]}
  local(X,Z){const dx=(X-this.x)/SIZE,dz=(Z-this.z)/SIZE,s=Math.sin(this.yaw),c=Math.cos(this.yaw);return [dx*c-dz*s,dx*s+dz*c]}
  get wW(){return this.w.p[0]}get wT(){return this.w.p[1]}get wC(){return this.w.p[2]+this.w.p[3]}get wG(){return this.w.p[3]}
  place(x,z,yaw,ground){
    this.x=x;this.z=z;this.yaw=yaw;this.vx=this.vz=this.speed=this.spin=this.push=this.press=this.pressing=this.cant=this.canting=this.coil=this.coiling=this.sliding=this.body.z=0;this.moving=this.back=false;this.gait='halt';this.y=ground(x,z);
    this.g=0;this.at.set(gaits.walk.at);this.w.set([1,0,0,0]);this.held=this.holding=this.neck.turn=0;
    for(const f of this.feet){[f.X,f.Z]=this.world(f.x,f.j.H[1]);f.Y=ground(f.X,f.Z);f.mode='stand';f.h=f.hv=f.tip=f.pastern=0;f.b=[f.X,f.Z];f.bv=[0,0];f.down=-9}
    this._level(1,ground);this._numbers(0);this._trunk(1);this.legs();
  }
  _level(k,ground){
    const [a,b]=[.27,-.50].map(z=>{const [x,w]=this.world(0,z);return ground(x,w)}),tilt=Math.abs(a-b)<.7?-Math.atan2(a-b,.77*SIZE):0;
    this.y+=((a*.65+b*.35)-this.y)*k;this.tilt+=(tilt-this.tilt)*k;
  }
  /** Every number of the gait at this speed, from the gaits he is in. */
  _numbers(v){
    const n=this.now;for(const k of KEYS)n[k]=0;let rate=0;
    order.forEach((name,i)=>{const w=this.w.p[i];if(!w)return;const g=gaits[name],t=clamp((v-g.span[0])/(g.span[1]-g.span[0]));rate+=w*(g.rate[0]+g.rate[1]*v);
      for(const k of KEYS)n[k]+=w*mix(g[k][0],g[k][1],t)*(k==='heave'||k==='rock'?i?Math.min(1,v/g.span[0]):Math.min(1,v/1.6)**2:1)});
    // While he changes his leading leg, hind legs and forelegs come down in pairs: he does it level, or he would pitch.
    if(this.flying&&this.at.busy)n.rock*=1-.55*Math.sin(Math.PI*clamp(this.at.s))**2;
    // Pulled up or in a tight turn, his strides are shorter and quicker; turning on the spot too.
    rate*=(1+.14*this.check)*(1+.10*smooth(Math.abs(this.cant),.05,.28))*(1+.30*smooth(Math.abs(this.spin),.4,1.5)*(1-smooth(Math.abs(this.speed),.5,1.6)));this.rate=rate;this.stride=v/rate;
  }
  /** Go over to another gait: the footfalls are laid so that no leg has to shift its time by more than it must. */
  _change(i,left){
    const a=this.back?BACKWARDS:gaits[order[i]].at,to=left&&!this.back?[a[2],a[3],a[0],a[1]]:a,from=this.at.p,cost=c=>{let m=0,s=0;for(let k=0;k<4;k++){const d=Math.abs(near(to[k]+c-from[k]));m=Math.max(m,d);s+=d}return m+s*.05};
    let c=0;for(let k=1;k<96;k++)if(cost(k/96)<cost(c)-1e-9)c=k/96;
    // On his feet and still, nothing has to go over into anything.
    if(!this.moving&&i===this.g){this.at.set(from.map((q,k)=>q+near(to[k]+c-q)));this.led=0;return}
    // One change on the heels of another takes a little longer.
    const T=(i===this.g?1.6:this.g+i===1?1.05:1.3)+(this.at.busy?.5*(1-this.at.s):0);this.flying=i===this.g?T:0;this.at.to(from.map((q,k)=>q+near(to[k]+c-q)),T);this.w.to(order.map((_,k)=>k===i?1:0),T);this.g=i;this.left=left;this.led=0;
  }
  /** Where he will be in t seconds if he goes on as he does: metres on, and turned. */
  _ahead(t){
    const go=Math.hypot(this.vx,this.vz),a=clamp(this.speed<-.02?-this.push:this.push,-6,3),e=Math.min(t,.5);let d=go*t+a*e*(t-e/2);if(a<-.3)d=Math.min(d,go*go/(2*-a)*1.02);d=Math.max(0,d);if(a<0&&go<-a*t)d=Math.max(d,Math.min(go*go/(2*-a),go*t));
    const k=go>1e-4?d/go:0,q=this.spin*t,s=Math.sin(q/2),c=Math.cos(q/2);return [this.x+(this.vx*c+this.vz*s)*k,this.z+(this.vz*c-this.vx*s)*k,this.yaw+q];
  }
  /** The middle of a hoof's step along him: driving he pushes from further back, pulled up he sets his feet before him. */
  _shift(j){const a=-this.press/G*.55,m=a<0?.11:j.bend>0?.11:.21;return j.shift*Math.min(1,Math.abs(this.speed)/1.2)+m*Math.tanh(a/m)}
  /** The place on the ground for a hoof that lands in t seconds: under his hip or shoulder in the middle of its stand. */
  _spot(f,t){
    const n=this.now,[x,z,yaw]=this._ahead(t+n.duty/this.rate/2);
    return this.world(f.x*n.narrow,f.j.H[1]+this._shift(f.j),yaw,x,z);
  }
  /** The stride at which a hoof in the air comes down. */
  _due(f){
    const fly=1-this.now.duty;let q=f.due;for(let k=0;k<3;k++)q=f.n+this.at.look(f.i,q-this.phase);
    return f.due=clamp(q,f.up+.72*fly,f.up+1.5*fly);
  }
  _lift(f){
    f.mode='air';f.up=this.phase;f.since=0;f.h0=f.h;f.hv0=f.hv;f.y0=f.Y;f.tip0=f.tip;f.flex0=f.pastern-(f.pose.a?.[2]??0);
    const fly=1-this.now.duty;f.n=Math.round(f.up+fly-this.at.look(f.i,fly));f.due=f.n+this.at.look(f.i,fly);this.onLift?.(f,order[this.g]);
  }
  /** x,z,yaw: where the horse has gone. ground(x,z): height. gait: a name from gaits. push: how he is driven or held, m/s2; left out, it is taken from his speed. coil: how far he gathers himself to go, 0 to 1. */
  update(dt,{x,z,yaw,gait='walk',ground,push=null,coil=0,calm=1}){
    if(!(dt>0))return;this.gather=coil;
    if(Math.hypot(x-this.x,z-this.z)>3)this.place(x,z,yaw,ground);
    // A slow picture is several steps of the horse.
    const n=Math.min(6,Math.ceil(dt/.0205)),h=dt/n,x0=this.x,z0=this.z,q0=this.yaw,q=wrap(yaw-q0);
    for(let i=1;i<=n;i++)this._step(h,x0+(x-x0)*i/n,z0+(z-z0)*i/n,wrap(q0+q*i/n),gait,ground,push);
    this._trunk(calm);this.legs();
  }
  _step(dt,x,z,yaw,gait,ground,push){
    const s=Math.sin(yaw),c=Math.cos(yaw),k=ease(18,dt),was=this.speed,b=this.body;
    this.time+=dt;this.vx+=((x-this.x)/dt-this.vx)*k;this.vz+=((z-this.z)/dt-this.vz)*k;this.spin+=(wrap(yaw-this.yaw)/dt-this.spin)*ease(8,dt);
    this.x=x;this.z=z;this.yaw=yaw;this.speed=this.vx*s+this.vz*c;const go=Math.hypot(this.vx,this.vz);
    this.push=push??this.push+(clamp((this.speed-was)/dt,-6,6)-this.push)*ease(5,dt);
    // What the body shows of it comes softly.
    this.pressing+=((this.push*(this.back?.25:1)-this.press)*144-24*this.pressing)*dt;this.press+=this.pressing*dt;
    this.coiling+=((this.gather-this.coil)*150-24.5*this.coiling)*dt;this.coil+=this.coiling*dt;
    // His weight goes on when the legs hold, sways back when he stands, and hangs behind when they push.
    this.sliding+=(-this.push/SIZE-72*b.z-6.6*this.sliding)*dt;b.z+=this.sliding*dt;
    // Head and neck are a tenth of his weight on a long arm: sent on he lowers them, pulled up he throws them up, and
    // each time they swing a little past the place. Into a turn he looks before he goes.
    this.holding+=((this.now.neck*clamp(go/.5)+.16*this.drive-.30*this.check-.26*this.coil-this.held)*52-6.6*this.holding)*dt;this.held+=this.holding*dt;
    this.neck.turn+=(clamp(this.spin*.34,-.46,.46)-this.neck.turn)*ease(5,dt);
    // Into a turn he leans, the whole horse about the line of his hooves, nearly as far as balance asks: the
    // tangent is v x spin / g (15 degrees were measured at a trot on a circle of 2.8 m radius: Clayton & Sha 2006).
    // At a walk his feet are wide enough apart.
    const bank=Math.atan(go*this.spin/G)*.9*smooth(go,1.2,3.4);this.canting+=((-.30*Math.tanh(bank/.30)-this.cant)*81-18*this.canting)*dt;this.cant+=this.canting*dt;
    // Up and down a slope he goes without lag; only steps are smoothed.
    this.y-=Math.tan(this.tilt)*this.speed*dt;this._level(ease(10,dt),ground);
    // ---- which gait, which leg leads ----
    const i=Math.max(0,order.indexOf(gait));this.led+=dt;let left=this.left;
    if(i>1&&(this.g<2?Math.abs(this.spin)>.08:Math.abs(this.spin)>.28&&this.led>1.6))left=this.spin>0;
    const back=this.speed<(this.back?-.02:-.07),turned=back!==this.back;this.back=back;
    if(i!==this.g||turned||i>1&&left!==this.left)this._change(i,left);
    // ---- going, or standing with all four in their places ----
    let astray=0,up=0;for(const f of this.feet){if(f.mode==='air'){up++;continue}const [lx,lz]=this.local(f.X,f.Z);f.away=Math.hypot(lx-f.x*Math.min(1,this.now.narrow),lz-f.j.H[1]);astray=Math.max(astray,f.away)}
    const going=go>(this.moving?.05:.10)||Math.abs(this.spin)>(this.moving?.06:.14)||up>0||astray>(this.moving?.050:.075);
    this._numbers(Math.max(go,Math.min(1.1,Math.abs(this.spin)*.62)));const n=this.now,r=this.rate;
    if(going&&!this.moving){ // the hind leg that is further back (to go backwards: further forward), or on the inside of the turn, goes first
      const h=back?[2,0]:[0,2],first=Math.abs(this.spin)>.2?(this.spin>0?0:2):this.local(this.feet[0].X,this.feet[0].Z)[1]<=this.local(this.feet[2].X,this.feet[2].Z)[1]?h[0]:h[1];
      this.phase=Math.ceil(this.phase)+this.at.p[first]+n.duty;
      for(const f of this.feet){f.off=this.phase+((this.at.p[f.i]+n.duty-this.phase)%1+1)%1;if(f.i===first||f.off-this.phase>(back?.9:.999))f.off=this.phase;f.down=f.off-n.duty;f.mode='down'}
    }
    if(!going&&this.moving)for(const f of this.feet)f.mode='stand';
    this.moving=going;this.gait=!going?'halt':go<.10&&!up?'halt':order[i];
    if(going||this.w.busy){const ds=r*dt;this.phase+=ds;this.at.step(ds);this.w.step(ds)}
    // What is left of his way when he is coming to a stand.
    const way=this.speed<-.02?-1:1,slow=-this.push*way,stop=go<.05?0:slow>.3?go*go/(2*slow):9;
    for(const f of this.feet){
      const j=f.j;
      if(f.mode==='down'){
        const [lx,lz]=this.local(f.X,f.Z),back=lz-j.H[1],far=back<-.52||back>.56||Math.abs(lx-f.x)>.32;
        if(this.phase>=f.off||far){
          // A hoof that will be under him when he stands stays where it is.
          const rest=stop<.5&&Math.abs(back-way*stop/SIZE)<.055&&Math.abs(lx-f.x*n.narrow)<.05&&Math.abs(this.spin)<.15;
          if(rest&&!far)f.off=this.phase+.25;else this._lift(f);
        }
      }
      if(f.mode==='air'){
        const t=(this._due(f)-this.phase)/r,down=t<=dt*.5,T=Math.max(t,dt),goal=this._spot(f,Math.max(0,t));f.since+=dt;
        const e=this._landing(f,goal);
        // A hoof still goes forward a little when it lands.
        for(const q of [0,1]){const gap=goal[q]+e[q]-f.b[q],end=(q?this.vz:this.vx)*LAND,a=6*gap/(T*T)-(4*f.bv[q]+2*end)/T,k3=-12*gap/(T*T*T)+6*(f.bv[q]+end)/(T*T);if(down||T<=dt){f.b[q]=goal[q]+e[q];f.bv[q]=0}else{f.b[q]+=dt*(f.bv[q]+dt*(a/2+dt*k3/6));f.bv[q]+=dt*(a+dt*k3/2)}}
        const u=f.u=down?1:clamp(f.since/(f.since+Math.max(0,t)));f.whole=f.since+Math.max(0,t);
        f.Y=mix(f.y0,ground(f.b[0],f.b[1]),smooth(u,.05,.85));f.h=this._height(f,u);
        if(down){f.mode='down';f.down=this.phase;f.off=this.phase+n.duty;[f.X,f.Z]=goal;f.Y=ground(f.X,f.Z);f.tip=0;this.onHoof?.(f,order[this.g])}
      }
      if(f.mode!=='air')this._stand(f,dt,go);
    }
  }
  /** How far the leg leans, + with the hoof behind. */
  _lean(z,j){return -Math.atan2(z-j.H[1],1)}
  /** Where the fetlock is over a hoof that has just landed, against its place at rest: along the ground, in metres of the city. */
  _landing(f,goal){const [,z]=this.local(goal[0],goal[1]),t=this._due(f)-this.phase,lz=z-Math.hypot(this.vx,this.vz)*t/this.rate/SIZE,d=lifted(f.j,0,.45*this._lean(lz,f.j))[1]*SIZE;f.sink=lifted(f.j,0,.45*this._lean(lz,f.j))[0];return [Math.sin(this.yaw)*d,Math.cos(this.yaw)*d]}
  /** Height of the fetlock over its place at rest, through the flight. */
  _height(f,u){
    const n=this.now,top=f.fore?n.fore:n.hind,p=f.fore?.40:.36,T=f.whole,land=-(f.fore?1.15:.8)*top,H=(a,va,b,vb,t)=>{const q=t*t,c=q*t;return a*(1-3*q+2*c)+va*(t-2*q+c)+b*(3*q-2*c)+vb*(c-q)};
    return u<p?H(f.h0,clamp(f.hv0*T*p,-.02,2.6*top),top,0,u/p):H(top,0,f.sink??0,land*(1-p),(u-p)/(1-p));
  }
  /** On the ground: the pastern gives under the load, and at last the hoof tips over its toe. */
  _stand(f,dt,go){
    const n=this.now,j=f.j,t=f.mode==='stand'?0:clamp((this.phase-f.down)/n.duty),[,lz]=this.local(f.X,f.Z),lean=this._lean(lz,j);
    const carried=f.mode==='stand'?0:Math.sin(Math.PI*t)+n.hump*.35*Math.sin(3*Math.PI*t),tip=f.mode==='stand'?0:.62*smooth(t,.66,1.04)*clamp(go/1.2)*smooth(-lz+j.H[1],-.05,.18);
    f.tip+=(tip-f.tip)*(f.mode==='stand'?ease(9,dt):1);
    const pastern=(f.mode==='stand'?0:.45*lean-.165/n.duty*Math.max(0,carried)*clamp(go/1.0)+.85*f.tip);f.pastern+=(pastern-f.pastern)*(f.mode==='stand'?ease(9,dt):1);
    const d=lifted(j,f.tip,f.pastern),s=Math.sin(this.yaw)*SIZE,c=Math.cos(this.yaw)*SIZE,x=f.X+d[1]*s,z=f.Z+d[1]*c;
    f.bv=[(x-f.b[0])/dt,(z-f.b[1])/dt];f.b=[x,z];f.hv=(d[0]-f.h)/dt;f.h=d[0];f.u=0;
  }
  // ---- the trunk ----
  _trunk(calm){
    const b=this.body,n=this.now,v=Math.hypot(this.vx,this.vz),r=this.rate,p=this.phase,at=this.at.p,on=clamp(v/.5),C=load(n.duty,n.hump),cos=x=>Math.cos(TAU*x),mid=n.duty/2;
    const ends=[0,1].map(k=>{let y=0;for(const i of [k,k+2])for(let m=1;m<=4;m++)y-=G*C[m-1]/(TAU*m*r)**2*cos(m*(p-at[i]-mid));return y/SIZE}); // hind, fore: as if each carried its own weight
    const heave=(ends[0]+ends[1])/2*n.heave,rock=(ends[1]-ends[0])/2*n.rock;
    // Sent on he stretches, held back he gathers himself; both begin softly.
    const drive=this.drive=effort(this.press/1.8),check=this.check=effort(-this.press/3.6),coil=this.coil+(this.back?.35*clamp(v/.5):0);
    // Each end no higher than its legs can reach, where the hooves land and where they leave.
    const low=[0,1].map(k=>{
      const j=k?joints.fore:joints.hind,half=n.duty*this.stride/2/SIZE,m=this._shift(j);let need=n.low+(k?.008*drive+.012*check-.004*coil:.020*drive+.050*check+.042*coil);
      for(const [e,z,late] of this.back?[[0,m-half],[n.duty,half+m]]:[[0,half+m],[n.duty,m-half,true]])for(const i of [k,k+2]){let y=0;for(const q of [k,k+2])for(let h=1;h<=4;h++)y-=G*C[h-1]/(TAU*h*r)**2*cos(h*(at[i]+e-at[q]-mid));need=over(need,y*(n.heave+n.rock)/2/SIZE-reach(j,z,late),.012)}
      return need});
    // The straight forelegs carry the shoulders lower than the hips would be: the quarters come down with them, so he goes level.
    low[0]=over(low[0],low[1]-.002,.010);
    // In a turn the outer legs have further to the ground, and at a gallop all of them: he goes a little lower.
    const crouch=.11*(Math.sqrt(this.cant**2+.0036)-.06)+.012*this.wG,hind=heave-rock-low[0]-crouch,fore=heave+rock-low[1]-crouch;
    // Gathered with the hind legs under him, stretched with the forelegs out: the back rounds and hollows.
    const gather=(cos(p-at[0]+.10)+cos(p-at[2]+.10)-cos(p-at[1]+.08)-cos(p-at[3]+.08))/2*n.round;
    b.flex=.040*gather+.035*check+.020*coil;b.tuck=.095*gather+.15*check-.03*drive+.12*coil;
    // The hips swing: the side that stands is up, the other falls. At a walk of 1.6 m/s about 13 degrees from one end to the
    // other, at the shoulders 4 (Faber and others, Am J Vet Res 61, 2000, 399-406); at a trot about 5 all along the back.
    const side=(cos(p-at[0]-mid)-cos(p-at[2]-mid))/2,front=(cos(p-at[1]-mid)-cos(p-at[3]-mid))/2;
    b.hips=(.036+.064*this.wW)*side*on*(1-.4*this.wG);b.roll=(.014*front+.010*side)*on;b.x=.010*(side+front)*on*(this.wW+.4*this.wT);
    this._back(hind,fore);
    const k=this.neck,H1=(cos(p-at[1]-mid)+cos(p-at[3]-mid))/2,H2=(cos(2*(p-at[1]-mid))+cos(2*(p-at[3]-mid)))/2;
    // At a walk the head sinks over the foreleg that carries alone and rises between them: that saves him work. At canter and gallop the neck stretches forward and down over the forelegs, the nose goes out, and
    // it comes up again when the hind legs come under him.
    k.nod=(n.nod*H2*(this.back?.25:1)+n.reach*H1)*on;k.up=this.held*calm;k.poll=(n.poll+n.reach*(.15+.55*H1)-.10*check)*on;
  }
  /** Lay the back so that hips and shoulders are as high as the legs carry them. Three pieces: quarters, loin, forehand. */
  _back(hind,fore){
    const b=this.body,Sh=joints.hind.S,Sf=joints.fore.S,q=BACK.quarters,f=BACK.forehand,dh=q[0]+rot(less(Sh,q),-b.tuck)[0]-Sh[0],df=f[0]+rot(less(Sf,f),b.flex)[0]-Sf[0],yh=hind-dh,yf=fore-df,slope=(yf-yh)/(Sf[1]-Sh[1]);
    b.pitch=-Math.atan(slope);b.y=yh+slope*(BACK.loin[1]-Sh[1]);
  }
  /** Where a point of the resting trunk is now. piece: 'quarters', 'loin' or 'forehand'. */
  trunk([y,z],x=0,piece=z>-.12?'forehand':'quarters'){
    const b=this.body,o=BACK.loin,at=p=>{const d=rot(less(p,o),b.pitch);return [o[0]+b.y+d[0],o[1]+d[1]+b.z]};
    if(piece==='loin')return plus(at([y,z]),[x*b.roll,0]);
    const h=BACK[piece],a=b.pitch+(piece==='forehand'?b.flex:-b.tuck),d=rot(less([y,z],h),a);return plus(plus(at(h),d),[x*(b.roll+(piece==='quarters'?b.hips:0)),0]);
  }
  /** Bend every leg for the present trunk. */
  legs(){
    const ct=Math.cos(this.tilt),st=Math.sin(this.tilt),cl=Math.cos(this.cant),sl=Math.sin(this.cant);let worst=0;
    for(const f of this.feet){
      const j=f.j,air=f.mode==='air',[lx,l0]=air?this.local(f.b[0],f.b[1]):this.local(f.X,f.Z),h=(f.Y-this.y)/SIZE+(air?f.h:0);
      // Into the frame that lies along the slope and leans with him. In the air the fetlock leads, on the ground the hoof does.
      const up=h*ct+l0*st,foot=[up*cl-lx*sl,l0*ct-h*st],F=plus(j.F,less(foot,j.H));if(!air){const d=lifted(j,f.tip,f.pastern);F[0]+=d[0];F[1]+=d[1]}
      const S=this.trunk(j.S,f.x),dz=F[1]-j.F[1]-(S[1]-j.S[1]);S[1]+=j.glide*dz;
      const u=f.u??0,straight=!f.fore?0:air?Math.max(1-smooth(u,0,.16),smooth(u,.50,.82)):1;
      // What a leg lacks counts on the ground; in the air the hoof is simply not flung quite so far.
      // The sole lies flat on the ground, so in a turn the joint over it stands a little to the inside.
      f.lx=lx*cl+up*sl+(j.C[0]-j.H[0])*sl;const p=bendLeg(j,S,F,straight,f.pose);if(!air)worst=Math.max(worst,p.short);
      if(air){
        // The hoof hangs from the fetlock and folds up behind; then it is held out to land flat.
        const n=this.now,strong=clamp((f.fore?n.fore/.20:n.hind/.16),.35,1.25),hang=p.a[2]+mix(f.flex0,.10,smooth(u,0,.30))+strong*.75*smooth(u,.02,.30)*(1-smooth(u,.45,.80)),out=smooth(u,.45,.90);
        f.pastern=mix(hang,.45*this._lean(l0,j),out);f.tip=mix(mix(f.tip0,f.pastern+.30*strong,smooth(u,0,.28)),0,smooth(u,.42,.88));
        // The sole, for whoever asks where it is.
        const sole=plus(plus(p.F,rot(less(j.C,j.F),f.pastern)),rot(less(j.H,j.C),f.tip)),[X,Z]=this.world(lx,sole[1]*ct+sole[0]*st);f.X=X;f.Z=Z;
      }
      p.a[3]=f.pastern;p.tip=f.tip;p.C=plus(p.F,rot(less(j.C,j.F),f.pastern));f.lift=air?f.h:0;f.hoof=f.tip;
    }
    this.short=worst;
  }
}
/** The joints of the back, [y,z]: before the croup, under the rider, behind the withers. */
export const BACK={quarters:[1.00,-.34],loin:[.80,-.12],forehand:[.98,-.04]};
