// The camera that follows Lykos. It stands three to five metres behind his
// shoulder, so far that the whole man and the ground under his feet are in the
// picture: nearer while he stands, further when he runs. It looks two thirds of
// a second ahead on his way and on the turn of the view: where a wall will come
// between them it is already nearer when it does. Everything it does by itself
// begins and ends softly; the hand of the player is followed at once.
// It works in the city's coordinates and knows nothing of the engine.
// In a small room there is no place behind him from which one sees more than
// plaster. There the view goes into his eyes at the door, softly, and comes out
// again behind him when he leaves. A lens in an upper corner was the other way:
// but it takes the look away from the hand of the player, the keys mean another
// direction with every room, and what he came for lies behind his back.
// In a lane the view turns along the lane and not across it.
// Behind a horse it keeps further off, lower and more to one side: the whole
// horse is in the picture and the way ahead is free. The faster he goes, the
// further, the lower and the wider.
import {Spring,clamp,mix,smooth,wrap} from './hero-gait.js';
import {Around,Glide} from './hero-around.js';

const ease=(k,dt)=>1-Math.exp(-k*dt);

/** A spring that is never pushed harder than `most`: a goal that leaps does not throw the lens. */
function soft(q,goal,w,dt,most){
  if(Math.abs(w*w*(goal-q.x)-2*w*q.v)<=most)return q.to(goal,w,dt);
  const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++){q.v+=clamp(w*w*(goal-q.x)-2*w*q.v,-most,most)*h;q.x+=q.v*h}return q.x;
}
/** Down to the goal by the shortest way with no more push than A, and at rest there. */
function rush(q,goal,A,dt){
  const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;
  for(let i=0;i<n;i++){const gap=q.x-goal,v=gap>0?-Math.min(Math.sqrt(1.5*A*gap),24*gap):0;q.v+=clamp(v-q.v,-A*h,A*h);q.x+=q.v*h}return q.x;
}
const solid=c=>c.kind==='cyl'?c.radius:Math.min(c.halfW,c.halfD);

/**
 * How far a ball of radius r gets from o towards t, 0 to 1, among the
 * collision world's walls, columns and carts. Something the ball already
 * touches stops it only if it moves further in. `ballCast.top` is then the
 * upper edge of what stopped it.
 */
export function ballCast(world,o,t,r,{posts=true}={}){
  if(!world)return 1;
  const dx=t[0]-o[0],dy=t[1]-o[1],dz=t[2]-o[2],pad=r+.5;let best=1;ballCast.top=Infinity;
  for(const c of world._collect(Math.min(o[0],t[0])-pad,Math.max(o[0],t[0])+pad,Math.min(o[2],t[2])-pad,Math.max(o[2],t[2])+pad)){
    if(c.isPassable?.()||c.blocksCamera===false&&!(solid(c)>.23&&!/^(person|resident|horse|crowd)/.test(c.tag??'')))continue;
    // A thin post may pass between the two. It only matters where the camera stops.
    if(!posts&&c.kind==='cyl'&&c.radius<.30){if(Math.hypot(t[0]-c.cx,t[2]-c.cz)>c.radius+r+.10)continue}
    const y0=c.minY-r,y1=c.maxY+r;let a=0,b=1,hit=null;
    const slab=(p,d,lo,hi)=>{
      if(Math.abs(d)<1e-9){if(p<lo||p>hi)a=2;return}
      let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];if(u>a)a=u;if(v<b)b=v;
    };
    slab(o[1],dy,y0,y1);if(a>b)continue;
    if(c.kind==='cyl'){
      const x=o[0]-c.cx,z=o[2]-c.cz,R=c.radius+r,A=dx*dx+dz*dz,B=x*dx+z*dz,C=x*x+z*z-R*R;
      if(A<1e-12){if(C>0)continue}
      else{const D=B*B-A*C;if(D<0)continue;const s=Math.sqrt(D);a=Math.max(a,(-B-s)/A);b=Math.min(b,(-B+s)/A)}
      if(a>b||b<0)continue;
      if(a<=0){hit=C<0&&B>=0?null:0}else hit=a;
    }else{
      const x=o[0]-c.cx,z=o[2]-c.cz,lx=x*c.cosR-z*c.sinR,lz=x*c.sinR+z*c.cosR,ex=dx*c.cosR-dz*c.sinR,ez=dx*c.sinR+dz*c.cosR,W=c.halfW+r,D=c.halfD+r;
      slab(lx,ex,-W,W);slab(lz,ez,-D,D);if(a>b||b<0)continue;
      if(a<=0){const sx=W-Math.abs(lx),sz=D-Math.abs(lz);hit=(sx<sz?Math.sign(lx)*ex:Math.sign(lz)*ez)>=0?null:0}else hit=a;
    }
    if(hit!==null&&hit<best){best=hit;ballCast.top=c.maxY}
  }
  return best;
}

/** Is a point in stone, or nearer to it than r? */
export function inStone(world,p,r){
  if(world)for(const c of world._collect(p[0]-r,p[0]+r,p[2]-r,p[2]+r)){
    if(c.isPassable?.()||c.blocksCamera===false&&!(solid(c)>.23&&!/^(person|resident|horse|crowd)/.test(c.tag??''))||p[1]<c.minY-r||p[1]>c.maxY+r)continue;
    const x=p[0]-c.cx,z=p[2]-c.cz;if(c.kind==='cyl'?Math.hypot(x,z)<c.radius+r:Math.abs(x*c.cosR-z*c.sinR)<c.halfW+r&&Math.abs(x*c.sinR+z*c.cosR)<c.halfD+r)return true;
  }
  return false;
}

// Nearer than this a wall fills the picture; this far is free enough; and so many turns are tried to either side.
const FACE=.95,FREE=3,TRIES=12;
/**
 * Where somebody looks who has just been set down at (x,z), his eyes at height y.
 * Mostly where he was told to. With his face to a wall (a house has been built
 * there since) he looks the nearest way that is free for three metres, or else
 * the freest there is, rather with some room behind him for the lens.
 */
export function freeView(world,x,y,z,yaw){
  if(!world)return yaw;
  const o=[x,y,z],t=[0,y,0],free=(a,far)=>{t[0]=x-Math.sin(a)*far;t[2]=z-Math.cos(a)*far;return ballCast(world,o,t,.10)*far};
  if(free(yaw,FREE)>=FACE)return yaw;
  let best=yaw,most=-9;
  for(let i=1;i<=TRIES;i++)for(const s of [1,-1]){const a=yaw+s*i*Math.PI/TRIES,v=2*free(a,FREE)+.35*free(a+Math.PI,2)-.06*i;if(v>most+1e-6){most=v;best=a}}
  return Math.atan2(Math.sin(best),Math.cos(best));
}

/** Metres behind his shoulder: standing, walking, and added at a run. In a lane no more than LANE. */
export const STAND=3.35,WALK=4.15,RUN=.6,LANE=3.3;
// Seconds ahead at which the way is tried.
const SOON=[.12,.26,.44,.66,.9];
// It goes over ground that rises behind it by so much and only then nearer.
const RISE=.85;
const STEPS=[-.6,-.36,-.12,.12,.36,.6]; // a flight of stairs is a slope to it
const ASIDE=[1,.5,0,-.5];
// On a flight of steps the edge of a landing or a parapet may stand a little into the way of the lens: up to HOP metres it goes
// over it, at his shoulder by the share NEAR of that. Only where the ground falls or rises by SLOPE between them: a wall in a lane pushes it in.
const HOP=.9,NEAR=.6,SLOPE=.14,LEDGE=2.6;
const JUMPED=6; // m/s, no more is left of a jump
// Into his eyes and out again, in seconds.
const IN=.95,OUT=1.05;
// Other ways to look at him than from right behind, for a lane: eighths of a right angle.
const BESIDE=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6].map(k=>k*Math.PI/16);
export class FollowCamera{
  constructor(){this.side=1;for(const k of ['arm','far','zoom','high','sideX','slipX','beside','lid','over','stair','crest','fall','raised','hop'])this[k]=new Spring();this.around=new Around(ballCast);this.eyes=new Glide();this.refuse=false;this.want=STAND;this.dist=STAND;this.nearing=0;this.mend=[new Glide(),new Glide(),new Glide()];this.loc=[0,0,0];this.vel=[0,0,0];this.raw=[0,0,0];this.rawV=[0,0,0];this.way=new Float64Array(2*SOON.length);this.out={x:0,y:0,z:0,dx:0,dy:0,dz:-1,fov:56,cut:0};this.reset()}
  /**
   * What would still be a jump, a corner met too late, is spread over a fifth of a second: the lens goes on from where it was,
   * as fast as it was, and never through stone. Measured from his head along the axes of the view, so that a turn by the
   * player's hand is not touched.
   */
  _mend(dt,o,rx,rz,dx,dy,dz,neck,anew,world){
    const {mend,loc,vel,raw,rawV}=this,X=o.x-this.x,Y=o.y-this.y-neck,Z=o.z-this.z,ux=-rz*dy,uy=rz*dx-rx*dz,uz=rx*dy;let miss=0;
    const a=X*rx+Z*rz,b=X*ux+Y*uy+Z*uz,c=X*dx+Y*dy+Z*dz;
    if(anew||!(dt>1e-5)){this.jumped=false;loc[0]=raw[0]=a;loc[1]=raw[1]=b;loc[2]=raw[2]=c;for(let i=0;i<3;i++){mend[i].set();vel[i]=rawV[i]=0}return}
    for(let i=0;i<3;i++){const m=(i?i>1?c:b:a)-raw[i]-rawV[i]*dt;mend[i].step(dt);miss+=m*m}
    // How fast it goes on after a jump only the picture after it tells: then the plan is made once more, or it would take up the new speed at a stroke.
    const jump=miss>Math.max(4e-4,(230*dt*dt)**2);
    if(jump||this.jumped){
      let far=0,to=0;for(let i=0;i<3;i++){const g=mend[i],n=i?i>1?c:b:a;g.x=loc[i]+vel[i]*dt-n;g.v=vel[i]-(jump?rawV[i]:(n-raw[i])/dt);g.a=0;far+=g.x*g.x;to-=g.x*g.v}
      const T=to>0?clamp(2.6*far/to,.09,.2):.2;this.jumped=jump;for(const g of mend)g._plan(0,T); // what is on its way there already does not go past it
    }
    const p=mend[0].x,q=mend[1].x,r=mend[2].x;let f=1;
    if(p||q||r){const wx=p*rx+q*ux+r*dx,wy=q*uy+r*dy,wz=p*rz+q*uz+r*dz;f=ballCast(world,[o.x,o.y,o.z],[o.x+wx,o.y+wy,o.z+wz],.1);o.x+=wx*f;o.y+=wy*f;o.z+=wz*f;if(f<1)for(const g of mend){g.x*=f;g.v*=f;g.a=0;g._plan(0,Math.max(.06,g.T-g.t))}}
    for(let i=0;i<3;i++){const n=i?i>1?c:b:a,d=n+mend[i].x;vel[i]=(d-loc[i])/dt;loc[i]=d;rawV[i]=(n-raw[i])/dt;raw[i]=n}
    // Where stone let it only jump, the jump is not a speed to go on with: it would shoot through him and out on the other side.
    if(f<1){const k=JUMPED/Math.hypot(...vel);if(k<1)for(let i=0;i<3;i++)vel[i]*=k}
  }
  /** cut: he has been carried to another place, or the picture was elsewhere. Then it may look at him from any side. */
  reset(cut=false){this.cut=cut;this.around.reset();this.eyes.set(0);this.pressed=this.eased=0;this.inEyes=this.was=false;this.coming=this.door=null;this.beyond=0;this.fresh=true;this.swing=0;this.seen=null;this.shade=0;this.sideX.set(this.side);this.slipX.set(1);this.beside.set(1);this.lid.set();this.crest.set();this.over.set();this.raised.set();this.hop.set();this.steps=0;this.hold=0;this.still=0;this.tight=0;this.brake=1e9;this.ahead=[0,0];this.crowd=0;this.lens=0;this.shut=0;this.round=0;this.run=this.pull=this.bend=this.face=this.wish=this.open=this.push=this.lift=0;this.wide=.66}
  /**
   * s: {x,y,z feet, yaw,pitch of the look, vx,vz, speed, go: [x,z] the velocity he is asked for, crouch 0..1, height of the man,
   *     wall: {x,z,fx,fz,top,y} he is climbing over: its edge, the way over it, its height and the ground behind it, or null,
   *     eye: metres from his feet to his eyes, whole: he must be seen, he climbs,
   *     world, ground(x,z), ceiling or null, looked: seconds since the visitor last turned the view, baseFov, reduced,
   *     ride: null on foot, else {u: how far he is up, 0..1, v: speed, a: how fast that grows, spin, yaw, tilt: of the ground, dodge: 0..1, he goes round something}, aspect: the picture, across by high}
   */
  update(dt,s){
    const o=this.out,h=s.height,{world}=s,carried=!s.turned&&(this.cut||!(Math.hypot(s.x-this.x,s.z-this.z)<=4));if(!s.turned)this.cut=false;
    if(this.fresh||Math.hypot(s.x-this.x,s.z-this.z)>4||Math.abs(s.y-this.y)>4){this.x=this.sx=s.x;this.y=s.y;this.z=this.sz=s.z;this.stair.set(s.ramp??s.y);this.low=s.crouch;this.first=true;this.far.set();this.zoom.set(s.zoom??1);this.vx=s.vx;this.vz=s.vz;this.seen=null}
    // Sideways he may pull ahead by a hand's breadth; stairs are smoothed out.
    const r=s.ride,up=r?.u??0;
    // He has moved on evenly during this picture, not at its end. So his place in the picture is the same after a long one as after a short one.
    const after=(x,from,to,k)=>{if(!(dt>1e-5))return x;const u=(to-from)/(dt*k);return to-u+(x-from+u)*Math.exp(-k*dt)};
    this.x=after(this.x,this.sx,s.x,20);this.z=after(this.z,this.sz,s.z,20);this.y=this.stair.to(s.ramp??s.y,14-5*up,dt);this.sx=s.x;this.sz=s.z;this.low+=(s.crouch-this.low)*ease(7,dt);
    if(this.y<s.y-1.2||this.y>s.y+.5){this.y=clamp(this.y,s.y-1.2,s.y+.5);this.stair.x=this.y}
    const k=s.reduced?0:.11;this.ahead[0]=after(this.ahead[0],this.vx*k,s.vx*k,1.8);this.ahead[1]=after(this.ahead[1],this.vz*k,s.vz*k,1.8);this.vx=s.vx;this.vz=s.vz;
    if(this.first&&carried)this.refuse=false;const e=this._eyes(dt,s,up),seen=1-e,thin=t=>Math.max(.02,1-this.eyes.at(t));
    // How fast the view is being turned, by whomever.
    if(this.seen!==null&&dt>1e-5)this.swing+=(clamp(wrap(s.yaw-this.seen)/dt,-3,3)-this.swing)*ease(14,dt);this.seen=s.yaw;

    // Behind a wall he has just come over it looks down on him across the top, until he has walked away from it.
    let steep=0;if(s.wall){const W=s.wall,b=Math.max(.5,(s.x-W.x)*W.fx+(s.z-W.z)*W.fz),c=Math.sin(s.yaw)*-W.fx+Math.cos(s.yaw)*-W.fz;if(c>.12){const over=t=>Math.atan2(W.top-W.y-1.34*h+.06+.25/Math.cos(t),b/c);steep=clamp(over(over(over(.6)))+s.pitch,0,1.15)*smooth(c,.12,.5)*(1-smooth(b/c,this.want+.3,this.want+1.5))}}
    // Looking down a long flight, keep the landing below the line of
    // sight to his hips. Ask for the pitch of the slope only when the
    // feet have found a descent and the ground actually rises behind us.
    if(s.descent>.01&&!up&&!s.wall&&!s.ceiling&&!s.whole&&s.pitch>-.64){
      const x=Math.sin(s.yaw),z=Math.cos(s.yaw),y=s.ramp??s.y;
      const rise=d=>s.ground(s.x+x*d,s.z+z*d)-y;
      const mid=rise(1.6),far=rise(3.2);
      if(mid>.16&&far>mid&&far<2.65){
        const slope=Math.atan2(far,3.2);
        steep=Math.min(.43,Math.max(0,s.pitch+slope-.04))*smooth(mid,.16,.57)*s.descent;
      }
    }
    const crest=this.crest.to(steep,6,dt),pitch=s.pitch-(crest>1e-4?Math.min(crest,1.2+s.pitch):0);
    const cp=Math.cos(pitch),dx=-Math.sin(s.yaw)*cp,dy=Math.sin(pitch),dz=-Math.cos(s.yaw)*cp,rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw);
    this.thin=clamp((s.aspect??1.6)/1.25,.4,1); // a tall picture (a telephone) has no room beside him
    const zoom=this.zoom.to(s.zoom??1,8,dt),out_=this.far.to(s.reduced?.5:smooth(s.speed,.3,1.8),2.4,dt),lower=up?this._ride(dt,s,up):0;
    if(!up)this.want=mix(STAND,WALK,out_)+RUN*this.lens;this.want*=up?clamp(zoom,.8,1.4):zoom;if(this.door&&!up)this.want=Math.min(this.want,this._door(s));
    const neck=(1.60-.52*this.low)*h,head=[s.x,s.y+neck,s.z];
    // In a lane he stands further to one side and the camera comes closer.
    const reach=1.5,R=ballCast(world,head,[head[0]+rx*reach,head[1],head[2]+rz*reach],.14)*reach,L=ballCast(world,head,[head[0]-rx*reach,head[1],head[2]-rz*reach],.14)*reach;
    const tight=1-smooth(R+L,1.5,2.7);this.tight+=(tight-this.tight)*ease(2.5,dt);
    const here=this.side>0?R:L,there=this.side>0?L:R;this.crowd=here<.55&&there>here+.35&&!(e>0||this.coming)?this.crowd+dt:0; // not on the way into his eyes
    if(this.crowd>.35){this.side=-this.side;this.crowd=0}
    this.sideNow=this.sideX.to(this.side,8,dt);
    // From the saddle's place he is seen against where he goes: the lens moves on with him sideways, never up to him.
    const along=up*(this.ahead[0]*dx+this.ahead[1]*dz)/(cp||1),dist=Math.max(0,this.dist+this.nearing*dt),close=smooth(dist,.3,2.2);
    const out=(mix(mix(.40*this.thin,this.wide,up),mix(.44,.36,up)*this.thin,this.tight)*this.sideNow-up*.5*this.bend*(1-this.tight))*mix(.35,1,close)*(1-smooth(e,.5,1)),lx=this.x+this.ahead[0]-along*dx/(cp||1),lz=this.z+this.ahead[1]-along*dz/(cp||1);
    // From a distance it stands at the height of his chest: head and feet are both in the picture. Near by it looks over his shoulder.
    const behind_=this.y+(mix(1.62,1.40,(1-up)*smooth(dist,1.1,2.7))-mix(.50,.38,(1-up)*smooth(dist,1.1,2.7))*this.low)*h-lower,high=e>0?mix(behind_,this.y+(s.eye??1.62*h),smooth(e,.25,1)):behind_,want=mix(this.want*(1-.10*this.low),Math.min(this.want,mix(LANE,3.9,up)),this.tight),rise=.10;
    // The shoulder keeps a little more air than the lens (.22): else the lens would start in the wall and be stopped at his neck.
    // turn: by how much the view will have been turned by then.
    const shoulder=(k,ax=0,az=0,turn=0,share,ay=0)=>{
      const X=turn?Math.cos(s.yaw+turn):rx,Z=turn?-Math.sin(s.yaw+turn):rz,o=[head[0]+ax,head[1]+ay,head[2]+az],p=[lx+ax+X*out*k,high+ay,lz+az+Z*out*k],f=share??ballCast(world,o,p,.24);this.free=f;for(let i=0;i<3;i++)p[i]=o[i]+(p[i]-o[i])*f;return p;
    };
    let hop=this.hop.x;
    const back=(p,d,turn=0,u=hop)=>{const y=p[1]-dy*d+rise*d/want+(u?u*(NEAR+(1-NEAR)*d/want):0);return turn?[p[0]+Math.sin(s.yaw+turn)*cp*d,y,p[2]+Math.cos(s.yaw+turn)*cp*d]:[p[0]-dx*d,y,p[2]-dz*d]};
    const line=(p,turn,r,u=hop)=>ballCast(world,u?back(p,0,turn,u):p,back(p,want,turn,u),r,{posts:false})*want;
    // A flight, a landing or a terrace between them; the top of a house wall is none.
    const foot=s.ground(s.x,s.z);this.steps-=dt;
    if(!up)for(let i=1;i<=4&&this.steps<.59;i++){const d=want*i/4,k=out*(i&1),rise=Math.abs(s.ground(lx+rx*k-dx/cp*d,lz+rz*k-dz/cp*d)-foot);if(rise>SLOPE&&rise<LEDGE)this.steps=.6}
    // Ground, steps and terraces between the shoulder and the lens.
    const over=(p,most,turn,n,u=hop)=>{
      for(let i=1;i<=n;i++){const d=want*i/n;if(d>most)break;const q=back(p,d,turn,u);if(s.ground(q[0],q[2])+.20>q[1]+RISE*d/want){let lo=want*(i-1)/n,hi=d;for(let m=0;m<5;m++){const c=(lo+hi)/2,w=back(p,c,turn,u);s.ground(w[0],w[2])+.20>w[1]+RISE*c/want?hi=c:lo=c}return Math.min(most,lo)}}
      return most;
    };
    // How far the lens gets among walls and over the ground. On steps it goes over the edge of a landing, a terrace or a parapet
    // that stands in its way, and this.lifted is how high it must for that.
    const share=d=>NEAR+(1-NEAR)*d/want,reaches=(p,turn,r,n,lift=true)=>{
      let u=this.lifted=hop,d=line(p,turn,r,u),top=ballCast.top,g=over(p,d,turn,n,u);const first=g;if(!lift||!(this.steps>0)||g>want*.98)return g;
      for(let m=0;m<5&&g<want*.98;m++){
        let need=u;
        if(g<d)for(let i=1;i<=n;i++){const e=want*i/n;if(e>d)break;const q=back(p,e,turn,0);need=Math.max(need,(s.ground(q[0],q[2])+.23-q[1]-RISE*e/want)/share(e))}
        else need=(top+r+.03-back(p,d,turn,0)[1])/share(d);
        if(!(need>u+1e-4&&need<HOP))break;u=need;d=line(p,turn,r,u);top=ballCast.top;g=over(p,d,turn,n,u);
      }
      if(g<first+.35||s.ceiling!=null&&p[1]+u>s.ceiling-.2||ballCast(world,p,back(p,0,turn,u),r-.04)<1)return first;
      this.lifted=u;return g;
    };
    // Where he will be he stands on the ground there, not as high as now.
    const rises=(x,z)=>{const d=Math.hypot(x,z);return d>.02&&!up?clamp(s.ground(s.x+x,s.z+z)-foot,-1.1*d,1.1*d):0};
    // In a doorway the jamb would come between shoulder and lens. A third of a
    // second before that the camera slides in behind his head, or past it.
    let slip=1;
    for(const t of [.40,.2,0]){
      const ax=s.vx*t,az=s.vz*t,ay=t?rises(ax,az):0,room=(k,lift=false,q=shoulder(k,ax,az,0,undefined,ay))=>this.steps>0?reaches(q,0,.22,4,lift):line(q,0,.22);
      if(t&&ballCast(world,head,[head[0]+ax,head[1],head[2]+az],.14)<1)continue;
      const full=room(1);if(full>want*.8)continue;
      let best=full;for(const k of [.5,0,-.5,-1]){const d=room(k)-.12*(1-k);if(d>best+.35){best=d;slip=k}}
      // Over an edge rather than half past it.
      if(best<want*.8&&this.steps>0&&room(1,true)>want*.8)slip=1;
      if(slip<1)break;
    }
    // So far aside it will be in t seconds.
    const side_=soft(this.slipX,slip,slip<this.slipX.x?14:4,dt,95),aside=t=>slip+(side_-slip)*(1+14*t)*Math.exp(-14*t);
    // A corner beside him takes the shoulder's place at once; the lens gives way before and after it.
    shoulder(side_);let room_=this.free;if(s.speed>.3){shoulder(side_,s.vx*.2,s.vz*.2);room_=Math.min(room_,this.free+.25)}
    const p=shoulder(side_,0,0,0,this.first?room_:this.beside.to(room_,room_<this.beside.x?20:9,dt));if(this.first)this.beside.set(room_);

    // ---- how far back ----
    const at=d=>back(p,d);
    // Through the door into the room it makes itself thin: it looks the way it goes, and a post beside it is not in the picture.
    const thick=smooth(e,0,.15),far=Math.max(want,this.first?0:this.arm.x);let safe=ballCast(world,back(p,0),at(far),mix(.22,.13,thick),{posts:false})*far,over_=0;
    if(this.steps>0&&e<=0&&(safe<want*.8||hop>0)){const d=reaches(p,0,.22,8);if(this.lifted>hop){safe=d;hop=over_=this.lifted}}
    // Pressed to a wall his head is no further from it than the lens is thick: it would be stopped at once, for a
    // frame or for longer. A thinner one, still wide enough to see no stone from inside, may slide along.
    if(safe<1.2)safe=Math.max(safe,line(p,0,.16)-.12);
    safe=Math.max(.12,over(p,safe,0,8));
    // On steps his shoulder may touch a corner while his head is still seen from where the lens is: there it stays.
    if(this.steps>0&&e<=0&&!this.first&&safe<this.arm.x){
      const d=Math.min(want,this.arm.x),a=at(d);let seen_=ballCast(world,head,a,.16,{posts:false})===1;
      for(let i=1;i<=6&&seen_;i++){const f=i/6;if(s.ground(mix(head[0],a[0],f),mix(head[2],a[2],f))+.20>mix(head[1],a[1],f)+RISE*f)seen_=false}
      if(seen_)safe=Math.max(safe,d);
    }
    const bare=safe;
    // On the way into his eyes only a part of the arm is left, and only that part has to be clear.
    if(e>0)safe=Math.min(far,safe/thin(0));
    // What will be there soon: he goes on as he goes, the view turns on as it turns.
    const goal=Math.min(want,safe);let brake=1e9,least=9;
    if(!s.reduced&&(s.speed>.3||Math.abs(this.swing)>.08)){
      const x=this.arm.x,v=this.arm.v,way=this.way;
      // Where he will be: he turns to where the player wants him as soon as a wall lets him.
      let n=0,px=0,pz=0,t0=0;const go=(x,z)=>ballCast(world,[head[0]+px,s.y+.9*h,head[2]+pz],[head[0]+px+x,s.y+.9*h,head[2]+pz+z],.3)===1;
      for(const t of SOON){
        const T=t-t0,turn=smooth(t,0,.3),wx=(s.go?mix(s.vx,s.go[0],turn):s.vx)*T,wz=(s.go?mix(s.vz,s.go[1],turn):s.vz)*T;
        if(s.speed>.3){if(go(wx,wz)){px+=wx;pz+=wz}else if(go(s.vx*T,s.vz*T)){px+=s.vx*T;pz+=s.vz*T}else break}
        way[n]=px;way[n+1]=pz;n+=2;t0=t;
      }
      const reach=(t,i)=>{
        const a=i?SOON[i-1]:0,k=(t-a)/(SOON[i]-a),ax=mix(i?way[2*i-2]:0,way[2*i],k),az=mix(i?way[2*i-1]:0,way[2*i+1],k),turn=clamp(this.swing*t,-1.2,1.2),ay=rises(ax,az);let most=0,high_=0;
        // In a doorway it will have slid in behind his head by then.
        // It goes over an edge only where there is no way past it.
        for(const lift of this.steps>0?[false,true]:[false]){
          for(const k of t>.2?ASIDE:slip<side_-.01?[side_,aside(t)]:[side_]){
            const q=shoulder(k===1?side_:k,ax,az,turn,undefined,ay);let d=reaches(q,turn,.22,4,lift);
            // What the thinner one passes now it will pass then.
            if(d<1.2)d=Math.max(d,over(q,line(q,turn,.16)-.12,turn,4));
            if(k<1&&t>.2)d-=.2;if(d>most){most=d;high_=this.lifted}if(d>want*.8)break;
          }
          if(most>want*.8)break;
        }
        if(high_>over_)over_=high_;
        return Math.min(want,most/thin(t));
      };
      // The push that brings it to rest at d just when the stone is there: the gentlest of all that do.
      const meet=(d,t)=>{
        const D=Math.max(.5,d-.06);let T=Math.max(.08,t-.02);if(D>=x+Math.max(0,v)*T)return;
        if(v<0)T=Math.max(.02,Math.min(T,3*(x-D)/-v)); // fast enough already: it only has to come to rest
        brake=Math.min(brake,6*(D-x)/(T*T)-4*v/T);
      };
      let clear=0;
      for(let i=0;i<n/2;i++){
        const t=SOON[i],d=reach(t,i);if(d<least)least=d;
        // The moment at which it comes between them, not the next of the five.
        if(d<want*.98&&clear>=0){let lo=clear,hi=t,e=d;for(let j=0;j<4;j++){const m=(lo+hi)/2,f=reach(m,i);if(f<want*.98){hi=m;e=f}else lo=m}meet(e,hi);clear=-1}else if(clear>=0)clear=t;
        if(clear<0)meet(d,t);
      }
    }
    if(!(this.steps>0)||e>0)over_=0;
    if(this.first||hop>this.hop.x+1e-6)this.hop.x=hop;this.hop.to(over_,over_>this.hop.x?11:4,dt);if(this.hop.x<1e-3&&!over_)this.hop.set();
    const jam=bare<.9;
    // By the smallest turn that gives room; in a corner, where no way is wholly
    // free, the widest one if it gains enough.
    const roomier=()=>{
      const full=d=>{const X=-Math.sin(s.yaw+d)*cp,Z=-Math.cos(s.yaw+d)*cp,to=[head[0]-X*want,high-dy*want+rise,head[2]-Z*want];
        let f=ballCast(world,head,to,.24)*want;if(s.ground(to[0],to[2])+.25>to[1])f=Math.min(f,want*.4);return f};
      for(let a=.25;a<=1.8;a+=.25)for(const k of [this.side,-this.side])if(full(a*k)>want*.8)return (a+.12)*k;
      let best=0;if(jam){let most=safe+.7;for(let a=.25;a<=2.9;a+=.2)for(const k of [this.side,-this.side]){const d=full(a*k)-.12*a;if(d>most){most=d;best=a*k}}}
      return best;
    };
    // Carried to a place with stone behind him he is seen from the free side at once: a cut, not a swing.
    // The turn is measured from his head, the lens hangs beside him: so each view is tried out, over either shoulder.
    if(this.first&&carried&&safe<1.7&&!this.inEyes){
      const turns=[],from=this.side;for(const k of [from,-from]){this.side=k;const a=roomier();if(a)turns.push([a,k],[a,-k],[a+.4*Math.sign(a),k],[a+.8*Math.sign(a),k])}
      const see=([turn,k])=>{this.side=this.sideNow=k;this.sideX.set(k);this.slipX.set(1);this.fresh=true;const o=this.update(dt,{...s,yaw:s.yaw+turn,turned:true});o.cut+=turn;return o};
      // A turn that would put a wall before his nose counts for less: worth it only where the lens would else be at his neck.
      const nose=a=>ballCast(world,head,[head[0]-Math.sin(s.yaw+a)*FACE,head[1],head[2]-Math.cos(s.yaw+a)*FACE],.1)<1?.9:0;
      let best=null,most=safe+.3-nose(0);const weigh=t=>{const n=nose(t[0]);if(n&&most>1.3)return false;const d=Math.min(see(t).safe,2.2)-n;if(d>most){most=d;best=t}return d>2};
      // In a corner there is most room behind him when he looks into it. Along one of the walls there is enough on both sides.
      if(!turns.some(weigh))for(let i=1;i<=6&&most<2;i++)for(const a of [i*.5,-i*.5])if(weigh([a,from])||weigh([a,-from]))break;
      if(best)return see(best);
      this.side=this.sideNow=from;this.sideX.set(from);this.slipX.set(1);if(turns.length){this.fresh=true;return this.update(dt,{...s,turned:true})}
    }
    const begun=this.first;if(begun){this.arm.set(safe);this.first=false;this.nearing=null}
    // In softly and in time; out again as soon as the way is free, a little slower. At his neck it does not stay.
    const {arm}=this,near_=1-smooth(arm.x,.65,1.3);
    if(brake<0||goal<arm.x+.02)this.hold=.10;else this.hold-=dt*(1+3*near_);
    const free=goal<arm.x+.02||this.hold<0,aim=free?goal:Math.min(goal,arm.x),was=arm.x,wasV=arm.v,w=s.reduced?40:goal<arm.x?12.5:free?mix(4.6,9,near_):9;
    if(brake<w*w*(aim-arm.x)-2*w*arm.v){const a=clamp(brake,-80,120);arm.x+=arm.v*dt+a*dt*dt/2;arm.v+=a*dt}else s.reduced?arm.to(aim,w,dt):soft(arm,aim,w,dt,Math.max(48,arm.v<0?.65*arm.v*arm.v/Math.max(.12,arm.x-.35):0));
    this.brake=brake;
    // Something came between them all the same. A corner may hide him for a tenth of a second; into the stone the lens never goes.
    if(arm.x>safe){
      const {fall}=this,small=was<=safe||arm.x-safe<.05&&arm.v>-1;fall.x=small?arm.x:was;fall.v=Math.min(0,small?arm.v:wasV);this.shade+=dt;const d=s.reduced?safe:small?safe+(arm.x-safe)*Math.exp(-24*dt):rush(fall,safe-.03,150,dt);
      // Past a door post it goes no further than it must to come out of the stone.
      const long=this.shade>.18||s.speed<.3&&Math.abs(this.swing)<.2;
      if(d>safe&&(long||inStone(world,at(d*seen),mix(.16,.065,thick)))){let to=safe;if(!long)for(let q=d-.04;q>safe;q-=.04)if(!inStone(world,at(q*seen),mix(.16,.065,thick))){to=q;break}arm.x=to;arm.v=clamp(fall.v,-12,0)}else{arm.x=d;arm.v=fall.v}
    }else this.shade=0;
    // How fast it nears: with that its height is that of this picture and not of the last one.
    this.nearing=this.nearing===null||!(dt>0)?0:clamp((arm.x*seen-this.dist)/dt,-12,12);this.dist=arm.x*seen;
    const q=at(this.dist);
    o.x=q[0];o.z=q[2];
    // Over a rise of the ground and under a roof it goes softly too.
    const floor=s.ground(q[0],q[2]);let mean=0;for(const k of STEPS)mean+=s.ground(q[0]+dx*k,q[2]+dz*k)/STEPS.length;
    o.y=Math.max(floor+.12,q[1]+this.over.to(Math.max(0,Math.max(floor+.16,s.ground(q[0]+s.vx*.2,q[2]+s.vz*.2)+.16,mean+.34)-q[1]),12,dt));
    o.y-=this.lid.to(s.ceiling==null?0:Math.max(0,o.y-s.ceiling+.18),14,dt);
    // Pressed close it looks over his head, not at his neck.
    // Behind a horse, over his croup.
    const near=mix(.34*(1-smooth(this.dist,.6,1.5)),.75*(1-smooth(this.dist,1.4,3.4)),up)*(1-smooth(e,0,.4)),lid=(r,t=0,up=near)=>{const x=o.x-dx*t,z=o.z-dz*t;return up*ballCast(world,[x,o.y,z],[x,o.y+up,z],r)},top_=near>1e-4?Math.min(lid(.16),lid(.16,.35),lid(.16,.7),lid(.16,-.35),lid(.16,-.7)):0,lifted=s.ceiling==null?top_:Math.min(top_,Math.max(0,s.ceiling-.18-o.y));
    const raised=this.raised.to(lifted,lifted<this.raised.x?13:8,dt),most=raised>lifted+.01?lid(.08,0,raised):raised;if(raised>most)this.raised.set(most);o.y+=this.raised.x;
    this._mend(dt,o,rx,rz,dx,dy,dz,neck,begun||s.reduced,world);
    o.dx=dx;o.dy=dy;o.dz=dz;o.dist=this.dist;o.safe=safe;this.fresh=false;

    // ---- lens ----
    const lens=s.reduced?0:smooth(s.speed,2.8,6.5);this.lens+=(lens-this.lens)*ease(lens>this.lens?2.2:3.5,dt);
    o.fov=mix(mix(s.baseFov-4+7*this.lens,s.baseFov+4,e),s.baseFov+this.open,up);

    // ---- coming round behind him ----
    // Only while he moves and the visitor leaves the view alone; never when he
    // walks towards the lens.
    let push=0,lift=0;
    if(s.speed>.6&&s.looked>.5&&s.align!==false){
      // A horse announces his turns: the view goes with him before his way has bent, and is not late when he ends it.
      // On foot, who steers straight ahead goes straight, even where he slides past a post: a view that turned of its
      // own accord would bend his way. Who steers aside is followed as his way bends.
      const to=(x,z)=>wrap(Math.atan2(-x,-z)-s.yaw),bent=to(s.vx,s.vz);let gap=bent+(up?r.spin*.28*up:0);
      if(!up){const free=smooth(Math.abs(s.goal?to(...s.goal):bent),.02,.10);if(free)gap=this._along(bent,s)*free;else gap=this.beside_=0}
      const front=1-smooth(Math.abs(gap),1.9,2.6),on=smooth(s.looked,1.1,2.4);
      // Through a door the view goes with him: seen from the side the door post would push the lens to his neck.
      const door=up?0:(1-smooth(least,1.1,2))*smooth(s.looked,.5,1.1);
      push=clamp(gap*(1+door),-1,1)*front*Math.max(on,door)*mix(mix(.55,1.25,smooth(s.speed,1.5,5)),2.3,door);
      lift=(-.10-(up?r.tilt*.5*up:0)-s.pitch)*on*.55;
    }
    // Standing with stone right behind him: the view swings round to the side
    // where there is room, by the smallest angle that does.
    this.shut=!this.inEyes&&e<.05&&bare<want*.5&&s.speed<.5&&s.looked>(jam?.4:.8)?this.shut+dt:0;
    if(this.shut>(jam?.08:.35)&&!this.round&&!s.reduced){
      this.round=roomier();if(!this.round)this.shut=-3;
    }
    if(this.round){
      if(s.speed>.5||s.looked<.3||this.inEyes)this.round=0;
      else{const v=clamp(this.round*2.4,-1.3,1.3);push=v;this.round=Math.abs(this.round)<.04?0:this.round-v*dt}
    }
    // Pressed to a wall with no other side to look from, or held there by the hand of the player.
    this.pressed=bare<.8&&!this.round&&!up?this.pressed+dt:0;this.eased=bare>1.6?this.eased+dt:0;
    push*=seen;lift*=seen;
    // Behind a horse the turn of the view itself begins and ends softly; round a man in his way it does not go with him.
    this.wish=up?this.wish+(push*(1-up*r.dodge)-this.wish)*ease(7,dt):push;
    this.push+=(this.wish-this.push)*ease(up?7:4,dt);this.lift=lift;o.cut=0; // push and lift are speeds: the next picture turns by as much as it is long
    return o;
  }
  /** 0 behind him, 1 in his eyes. He is asked for once and stays: `refuse` holds until he has left the room. */
  _eyes(dt,s,up){
    const a=this.around,E=this.eyes,first=this.first,ahead=s.speed>.3&&s.world?Math.min(1.1,2/s.speed):0;
    if(up){if(E.goal)E.go(0,OUT);this.inEyes=false;return E.step(dt)}
    let x=s.x+s.vx*ahead,z=s.z+s.vz*ahead;
    if(ahead&&ballCast(s.world,[s.x,s.y+1.2,s.z],[x,s.y+1.2,z],.3)<1){x=s.x;z=s.z}
    // The room he is about to enter counts until he stands in it or turns away from it; then the place where he is.
    const c=this.coming;
    if(c&&(first||Math.hypot(c.x-s.x,c.z-s.z)<.6||(c.t+=(c.x-s.x)*s.vx+(c.z-s.z)*s.vz>.05?dt*.3:dt)>.5))this.coming=null;
    if(this.coming){x=c.x;z=c.z}else if(this.inEyes){x=s.x;z=s.z}
    a.feel(dt,s.world,x,s.y,z,first);
    if(!this.inEyes&&a.small&&ahead)this.coming={x,z,t:0};
    // Out of a door the lens comes forth when the door posts are behind it: it does not look at him out of the room he has left.
    if(this.inEyes&&!this.coming&&this.was&&!a.small)this.door={x:s.x,z:s.z};this.was=a.small&&!this.coming;
    const shut=this.inEyes&&!a.small?!(this.eased>.2&&this._door(s)>1.8):this.pressed>.45,want=a.small||shut&&!first;
    if(!want){if((this.beyond+=dt)>.6)this.refuse=false}else this.beyond=0;
    this.inEyes=want&&!this.refuse&&!s.whole;
    if(first)E.set(this.inEyes?1:0);else E.go(this.inEyes?1:0,s.reduced?0:this.inEyes?IN:OUT);
    // The door post is nearer than he thought.
    if(this.inEyes&&(this.brake<-90||this.shade>0)&&!first)E.within(.42);
    return E.step(dt);
  }
  /** How long the arm may be, so that the lens does not look at him out of the room he has just left. */
  _door(s){
    const D=this.door;if(!D)return 9;
    const ox=D.x-s.x,oz=D.z-s.z,d=Math.hypot(ox,oz),X=Math.sin(s.yaw),Z=Math.cos(s.yaw),along=ox*X+oz*Z;if(d>4.6){this.door=null;return 9}
    return Math.max(1.3,d-.1)+9*Math.max(smooth(Math.abs(ox*Z-oz*X),.75,1.4),smooth(-along,-.2,.3));
  }
  /** Is there anything else to see here than from behind him? Then V changes between the two for as long as he is here. */
  other(){if(!(this.around.small||this.inEyes||this.refuse))return false;this.refuse=this.inEyes;return true}
  /** The turn that brings the view behind him; beside a wall as near to that as there is room for the lens. */
  _along(gap,s){
    const back=s.yaw+gap,room=Math.min(2.9,this.want*.75);let best=0,most=-9;
    for(const k of BESIDE){const v=Math.min(room,this.around.free(back+k))-.9*Math.abs(k)+(k===this.beside_?.25:0);if(v>most){most=v;best=k}}
    this.beside_=best;return wrap(gap+best);
  }
  /**
   * Behind a horse. How far back, how far aside and how wide, by a speed that
   * the lens takes late: he springs away from it, and comes back towards it
   * when he is pulled up. Returns how much lower it stands than at a man's
   * shoulder on his back. With reduced motion it keeps its place.
   */
  _ride(dt,s,up){
    const r=s.ride,go=s.reduced?0:1;
    this.run+=(r.v*go-this.run)*ease(1.7,dt);this.pull+=(clamp(r.a*.16,-.45,.5)*go-this.pull)*ease(2.2,dt);
    this.bend+=(clamp(r.spin,-.9,.9)*smooth(r.v,1.5,5)*go-this.bend)*ease(2.4,dt);
    // Seen from in front his horse's neck would hide him: then from higher and further aside.
    this.face=smooth(Math.cos(s.yaw-r.yaw),.1,.85);
    const t=smooth(this.run,1.8,6),g=smooth(this.run,5.6,9.4);
    this.want=mix(3.1,5.2+.15*t+.25*g+this.pull,up);this.open=-5+3*t+6*g+5*smooth(this.run,9.5,11.5);
    this.wide=(.66+.08*t+.12*g+.3*this.face)*this.thin;
    return up*(.57+.12*t+.16*g-.42*this.face);
  }
}
