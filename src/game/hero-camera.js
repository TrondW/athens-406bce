// The camera that follows Lykos. It stands about three metres behind his
// shoulder, comes in at once when something is in the way and goes back
// slowly. It works in the city's coordinates and knows nothing of the engine.
// Behind a horse it keeps further off, lower and more to one side: the whole
// horse is in the picture and the way ahead is free. The faster he goes, the
// further, the lower and the wider.
import {clamp,mix,smooth,wrap} from './hero-gait.js';

const ease=(k,dt)=>1-Math.exp(-k*dt);

const solid=c=>c.kind==='cyl'?c.radius:Math.min(c.halfW,c.halfD);

/**
 * How far a ball of radius r gets from o towards t, 0 to 1, among the
 * collision world's walls, columns and carts. Something the ball already
 * touches stops it only if it moves further in.
 */
export function ballCast(world,o,t,r,{posts=true}={}){
  if(!world)return 1;
  const dx=t[0]-o[0],dy=t[1]-o[1],dz=t[2]-o[2],pad=r+.5;let best=1;
  for(const c of world._collect(Math.min(o[0],t[0])-pad,Math.max(o[0],t[0])+pad,Math.min(o[2],t[2])-pad,Math.max(o[2],t[2])+pad)){
    if(c.isPassable?.()||c.blocksCamera===false&&!(solid(c)>.24&&!/^(person|resident|horse|crowd)/.test(c.tag??'')))continue;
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
    if(hit!==null&&hit<best)best=hit;
  }
  return best;
}

export class FollowCamera{
  constructor(){this.side=1;this.sideNow=1;this.want=3.1;this.dist=3.1;this.out={x:0,y:0,z:0,dx:0,dy:0,dz:-1,fov:56,push:0};this.reset()}
  reset(){this.fresh=true;this.hold=0;this.still=0;this.tight=0;this.ahead=[0,0];this.crowd=0;this.lens=0;this.slip=1;this.shut=0;this.round=0;this.run=this.pull=this.bend=this.face=this.wish=this.open=0;this.wide=.66}
  /**
   * s: {x,y,z feet, yaw,pitch of the look, vx,vz, speed, crouch 0..1, height of the man,
   *     world, ground(x,z), ceiling or null, looked: seconds since the visitor last turned the view, baseFov, reduced,
   *     ride: null on foot, else {u: how far he is up, 0..1, v: speed, a: how fast that grows, spin, yaw, tilt: of the ground, dodge: 0..1, he goes round something, wide: the picture, across by high}}
   */
  update(dt,s){
    const o=this.out,h=s.height,{world}=s,carried=!s.turned&&!(Math.hypot(s.x-this.x,s.z-this.z)<=4);
    if(this.fresh||Math.hypot(s.x-this.x,s.z-this.z)>4||Math.abs(s.y-this.y)>4){this.x=s.x;this.y=s.y;this.z=s.z;this.low=s.crouch;this.first=true}
    // Sideways he may pull ahead by a hand's breadth; stairs are smoothed out.
    const r=s.ride,up=r?.u??0;
    this.x+=(s.x-this.x)*ease(20,dt);this.z+=(s.z-this.z)*ease(20,dt);this.y+=((s.ramp??s.y)-this.y)*ease(9-3*up,dt);this.low+=(s.crouch-this.low)*ease(7,dt);
    this.y=clamp(this.y,s.y-1.2,s.y+.5);
    const go=ease(1.8,dt),k=s.reduced?0:.11;this.ahead[0]+=(s.vx*k-this.ahead[0])*go;this.ahead[1]+=(s.vz*k-this.ahead[1])*go;

    const cp=Math.cos(s.pitch),dx=-Math.sin(s.yaw)*cp,dy=Math.sin(s.pitch),dz=-Math.cos(s.yaw)*cp,rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw);
    const lower=up?this._ride(dt,s,up):(this.want=3.1,0);
    const neck=(1.60-.52*this.low)*h,head=[s.x,s.y+neck,s.z];
    // In a lane he stands further to one side and the camera comes closer.
    const reach=1.5,R=ballCast(world,head,[head[0]+rx*reach,head[1],head[2]+rz*reach],.14)*reach,L=ballCast(world,head,[head[0]-rx*reach,head[1],head[2]-rz*reach],.14)*reach;
    const tight=1-smooth(R+L,1.5,2.7);this.tight+=(tight-this.tight)*ease(2.5,dt);
    const here=this.side>0?R:L,there=this.side>0?L:R;this.crowd=here<.55&&there>here+.35?this.crowd+dt:0;
    if(this.crowd>.35){this.side=-this.side;this.crowd=0}
    this.sideNow+=(this.side-this.sideNow)*ease(5,dt);
    // From the saddle's place he is seen against where he goes: the lens moves on with him sideways, never up to him.
    const along=up*(this.ahead[0]*dx+this.ahead[1]*dz)/(cp||1),close=smooth(this.dist,.5,1.7);
    const out=(mix(mix(.40,this.wide,up),mix(.44,.36,up),this.tight)*this.sideNow-up*.5*this.bend*(1-this.tight))*mix(.35,1,close),lx=this.x+this.ahead[0]-along*dx/(cp||1),lz=this.z+this.ahead[1]-along*dz/(cp||1);
    const high=this.y+(1.62-.50*this.low)*h-lower,want=mix(this.want*(1-.10*this.low),Math.min(this.want,mix(2.05,3.9,up)),this.tight),rise=.10;
    // The shoulder keeps a little more air than the lens (.22): else the lens would start in the wall and be stopped at his neck.
    const shoulder=(k,ax=0,az=0)=>{
      const o=[head[0]+ax,head[1],head[2]+az],p=[lx+ax+rx*out*k,high,lz+az+rz*out*k],f=ballCast(world,o,p,.24);for(let i=0;i<3;i++)p[i]=o[i]+(p[i]-o[i])*f;return p;
    };
    const back=(p,d)=>[p[0]-dx*d,p[1]-dy*d+rise*d/want,p[2]-dz*d];
    // In a doorway the jamb would come between shoulder and lens. A third of a
    // second before that the camera slides in behind his head, or past it.
    let slip=1;
    for(const t of [.34,0]){
      const ax=s.vx*t,az=s.vz*t,room=k=>ballCast(world,shoulder(k,ax,az),back(shoulder(k,ax,az),want),.22,{posts:false})*want;
      if(t&&ballCast(world,head,[head[0]+ax,head[1],head[2]+az],.14)<1)continue;
      const full=room(1);if(full>want*.8)continue;
      let best=full;for(const k of [.5,0,-.5,-1]){const d=room(k)-.12*(1-k);if(d>best+.35){best=d;slip=k}}
      if(slip<1)break;
    }
    this.slip+=(slip-this.slip)*ease(slip<this.slip?11:2.2,dt);
    const p=shoulder(this.slip);

    // ---- how far back ----
    const at=d=>back(p,d);
    let safe=ballCast(world,p,at(want),.22,{posts:false})*want;
    // Pressed to a wall his head is no further from it than the lens is thick: it would be stopped at once, for a
    // frame or for longer. A thinner one, still wide enough to see no stone from inside, may slide along.
    if(safe<1.2)safe=Math.max(safe,ballCast(world,p,at(want),.16,{posts:false})*want-.12);
    // Ground, steps and terraces between the shoulder and the lens.
    for(let i=1;i<=8;i++){const d=want*i/8;if(d>safe)break;const q=at(d);if(s.ground(q[0],q[2])+.20>q[1]){const prev=want*(i-1)/8;let lo=prev,hi=d;for(let n=0;n<5;n++){const m=(lo+hi)/2,w=at(m);s.ground(w[0],w[2])+.20>w[1]?hi=m:lo=m}safe=Math.min(safe,lo);break}}
    safe=Math.max(.12,safe);
    const jam=safe<.9;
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
    if(this.first&&carried&&safe<1.2){
      const turns=[],from=this.side;for(const k of [from,-from]){this.side=k;const a=roomier();if(a)turns.push([a,k],[a,-k],[a+.4*Math.sign(a),k],[a+.8*Math.sign(a),k])}
      const see=([turn,k])=>{this.side=this.sideNow=k;this.slip=1;this.fresh=true;const o=this.update(dt,{...s,yaw:s.yaw+turn,turned:true});o.push+=turn;return o};
      let best=null,most=safe+.3;for(const t of turns){const d=see(t).safe;if(d>most){most=d;best=t}if(d>2)break}
      if(best)return see(best);
      this.side=this.sideNow=from;this.slip=1;if(turns.length){this.fresh=true;return this.update(dt,{...s,turned:true})}
    }
    if(this.first){this.dist=safe;this.first=false}
    if(safe<this.dist){this.hold=.22;this.dist=safe+(this.dist-safe)*Math.exp(-dt*(s.reduced?200:34));this.dist=Math.min(this.dist,safe+.04)}
    // Slowly back, but not while it hangs at his neck: from there it leaves as soon as there is room.
    else{const neck=1-smooth(this.dist,.65,1.3);this.hold-=dt*(1+3*neck);if(this.hold<0)this.dist+=Math.min((safe-this.dist)*ease(mix(2.4,9,neck),dt),3.2*dt)}
    const q=at(this.dist);
    o.x=q[0];o.z=q[2];o.y=Math.max(q[1],s.ground(q[0],q[2])+.20);
    if(s.ceiling!=null)o.y=Math.min(o.y,s.ceiling-.18);
    // Pressed close it looks over his head, not at his neck.
    // Behind a horse, over his croup.
    const near=mix(.34*(1-smooth(this.dist,.6,1.5)),.75*(1-smooth(this.dist,1.4,3.4)),up),lifted=near>.01?near*ballCast(world,[o.x,o.y,o.z],[o.x,o.y+near,o.z],.14):0;
    this.above=(this.above??0)+(lifted-(this.above??0))*ease(6,dt);if(this.above>lifted)this.above=lifted;o.y+=this.above;
    if(s.ceiling!=null)o.y=Math.min(o.y,s.ceiling-.18);
    o.dx=dx;o.dy=dy;o.dz=dz;o.dist=this.dist;o.safe=safe;this.fresh=false;

    // ---- lens ----
    const lens=s.reduced?0:smooth(s.speed,2.8,6.5);this.lens+=(lens-this.lens)*ease(lens>this.lens?2.2:3.5,dt);
    o.fov=mix(s.baseFov-4+7*this.lens,s.baseFov+this.open,up);

    // ---- coming round behind him ----
    // Only while he moves and the visitor leaves the view alone; never when he
    // walks towards the lens.
    let push=0,lift=0;
    if(s.speed>.6&&s.looked>1.1&&s.align!==false){
      // A horse announces his turns: the view goes with him before his way has bent, and is not late when he ends it.
      const gap=wrap(Math.atan2(-s.vx,-s.vz)-s.yaw)+(up?r.spin*.28*up:0),front=1-smooth(Math.abs(gap),1.9,2.6),on=smooth(s.looked,1.1,2.4);
      push=clamp(gap,-1,1)*front*on*mix(.55,1.25,smooth(s.speed,1.5,5));
      lift=(-.10-(up?r.tilt*.5*up:0)-s.pitch)*on*.55;
    }
    // Standing with stone right behind him: the view swings round to the side
    // where there is room, by the smallest angle that does.
    this.shut=safe<want*.5&&s.speed<.5&&s.looked>(jam?.4:.8)?this.shut+dt:0;
    if(this.shut>(jam?.08:.35)&&!this.round&&!s.reduced){
      this.round=roomier();if(!this.round)this.shut=-3;
    }
    if(this.round){
      if(s.speed>.5||s.looked<.3)this.round=0;
      else{const v=clamp(this.round*2.4,-1.3,1.3);push=v;this.round=Math.abs(this.round)<.04?0:this.round-v*dt}
    }
    // Behind a horse the turn of the view itself begins and ends softly; round a man in his way it does not go with him.
    this.wish=up?this.wish+(push*(1-up*r.dodge)-this.wish)*ease(7,dt):push;
    this.push=(this.push??0)+(this.wish-(this.push??0))*ease(up?7:4,dt);o.push=this.push*dt;o.lift=lift*dt;
    return o;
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
    this.want=mix(3.1,5.2+.15*t+.25*g+this.pull,up);this.open=-5+3*t+6*g;
    this.wide=(.66+.08*t+.12*g+.3*this.face)*clamp((r.wide??1.6)/1.25,.4,1);
    return up*(.57+.12*t+.16*g-.42*this.face);
  }
}
