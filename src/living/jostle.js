// What a shoulder does to somebody. The visitor brushes past people, walks
// into them and, if he will not look where he is going, runs into them. A
// brush turns the body a little and moves the feet; a push sends somebody half
// a step to the side, where he catches his balance and looks round; a run
// jolts both. Nobody falls and nobody is hurt.
//
// The body is drawn by folk-pose.js, which adds the numbers in p.struck to whatever the
// person does (radians and shares, all 0 at rest):
//   jr jp jy   the trunk to its left, forward, turned to the left
//   wr wp      the head after it, and with it a load that is carried on it
//   ward       the hand that comes up, wardSide 0 left 1 right
//   stagger    seconds for which he does not walk on
// The feet need nothing: they stand where they stood and step after the body.
import {seedOf} from './folk-feet.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
/** p.struck: all that is needed here (folk-life.js person()). */
export const untouched=()=>({jr:0,jp:0,jy:0,jrv:0,jpv:0,jyv:0,wr:0,wp:0,wrv:0,wpv:0,ward:0,wardSide:1,wardFor:0,stagger:0,bumped:0,jx:0,jz:0,jvx:0,jvz:0,homeX:NaN,homeZ:NaN,homeIn:0});
/** How hard: the speed towards the other, in m/s, and how squarely. */
export const RUN_IN=3.1;
export function gradeOf(closing,speed){
  if(closing>RUN_IN)return 'run';
  if(closing>.55&&closing>.62*speed)return 'walk';
  return speed>.45&&closing>-.35*speed?'brush':null;
}
// [half a step to the side, along his way (m), tilt, turn (rad), seconds he stands, seconds until it can happen to him again]
const FORCE={brush:[.12,.02,.065,.22,0,1.1],walk:[.40,.17,.17,.28,.60,1.3],run:[.46,.36,.25,.38,1.10,2.2]};
const W=7.8;         // how fast half a step is taken: most of it in a third of a second
const TILT=9.5,GIVE=.52,HEAD=8.5,SWAY=.26;

/**
 * hit(x,z,y,r) walls; ground(x,z); frame(x,z,r): in the picture of a talk;
 * around(x,z,r,visit); radius(p): how thick he is; fixed(p,force): he may lean and look, but keeps his place;
 * bump(event) is told of every contact: {p,force,closing,side,x,z,first}.
 */
export function createJostle({hit,ground,frame,around,radius,fixed,bump}){
  const moving=new Set(),away=new Set(),past=[];let lastX=NaN,lastZ=NaN,vx=0,vz=0,clock=0;
  const event={p:null,force:'',closing:0,speed:0,side:0,x:0,z:0,load:false};
  /** His fastest way into (dx,dz) within the last tenth of a second: at the moment of contact the wall of the other body has already stopped him. */
  function closingOn(dx,dz){let best=vx*dx+vz*dz,s=Math.hypot(vx,vz);for(const v of past){const c=v[0]*dx+v[1]*dz;if(c>best){best=c;s=v[2]}}return [best,s]}
  function kick(p,force,dx,dz,side,gain=1,off=side*.7){
    const [to,on,tilt,turn,stand]=FORCE[force],sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),small=p.look?.age==='child'?.8:1;
    // The way he is sent: aside, and a little along with the one who pushed.
    const px=dx*on+dz*side*to,pz=dz*on-dx*side*to,n=Math.hypot(px,pz)||1,ux=px/n,uz=pz/n,left=ux*cs-uz*sn,fore=ux*sn+uz*cs;
    p.struck.jrv+=left*tilt*gain*TILT*1.75;p.struck.jpv+=fore*tilt*gain*TILT*1.75;
    // Struck off his middle he turns: the near shoulder goes back.
    p.struck.jyv+=clamp(off*1.25+side*.25,-1,1)*turn*gain*TILT*1.5;
    p.struck.wrv-=left*tilt*gain*HEAD*1.2;p.struck.wpv-=fore*tilt*gain*HEAD*1.2;
    p.struck.stagger=Math.max(p.struck.stagger,stand*gain);
    if(!fixed(p,force)){p.struck.jx+=px*gain*small;p.struck.jz+=pz*gain*small;if(p.post&&!p.walker&&!p.round&&!(p.struck.homeX===p.struck.homeX)){p.struck.homeX=p.x;p.struck.homeZ=p.z}p.step=null;p.moved=true;p.rested=4}
    moving.add(p);
  }
  function meet(p,eye){
    if(p.struck.bumped>0||!p.look?.sex||p.base==='sleep'||Math.abs(eye.y-1.2-p.y)>1.45)return; // eye.y: his eyes, or his feet
    let dx=p.x-eye.x,dz=p.z-eye.z;const d=Math.hypot(dx,dz)||1e-6;dx/=d;dz/=d;
    if(d>radius(p)*(1-.8*(p.soft??0))+(eye.r??.36)+.055)return;
    const [closing,speed]=closingOn(dx,dz),force=gradeOf(closing,speed);if(!force)return;
    // On which side of his way the other stands: he goes on to that side.
    const w=speed>.2?Math.hypot(vx,vz)>.2?[vx,vz]:past.at(-1)??[dx,dz]:[dx,dz],m=Math.hypot(w[0],w[1])||1,ax=w[0]/m,az=w[1]/m,off=dx*az-dz*ax;let side=off<0?-1:1;
    // Not against a wall if the other side is open.
    if(!fixed(p,force)&&force!=='brush'&&Math.abs(off)<.55){const free=k=>!hit(p.x+az*k*.4,p.z-ax*k*.4,p.y,.25).hitCount;if(!free(side)&&free(-side))side=-side}
    const [,,,,stand,again]=FORCE[force];p.struck.bumped=again;
    kick(p,force,ax,az,side,1,off);
    if(force==='run')p.press=Math.max(p.press??0,.62);else if(force==='walk')p.press=Math.max(p.press??0,.45);
    // He looks round at once; a hand comes up on the side where he was struck, if it is free.
    p.watching='visitor';p.eyes=Math.max(p.eyes??0,force==='run'?2.6:force==='walk'?1.9:.9);
    const from=-(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw)),load=!!(p.bears||p.grasp||/^(carry|balance|shoulder|shoulderPole|restLoad|restPole)$/.test(p.act)),busy=load||p.things?.length>p.look.things?.length;
    if(force!=='brush'&&!busy&&!p.mount&&-(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))>-.5){p.struck.wardSide=p.look.dress==='himation'||from<0?1:0;p.struck.wardFor=force==='run'?1.0:.6}
    event.p=p;event.force=force;event.closing=closing;event.speed=speed;event.side=side;event.x=dx;event.z=dz;event.load=load;bump?.(event);
  }
  /** One step of a body that is being pushed. Walls, edges and the picture of a talk hold him. */
  function shift(p,dt){
    const X=Math.exp(-W*dt);let sx=0,sz=0;
    for(const k of [0,1]){const e=k?p.struck.jz:p.struck.jx,v=k?p.struck.jvz:p.struck.jvx,c=v+W*e,n=(e+c*dt)*X;const w=(v-W*c*dt)*X;if(k){sz=e-n;p.struck.jz=n;p.struck.jvz=w}else{sx=e-n;p.struck.jx=n;p.struck.jvx=w}}
    if(Math.abs(p.struck.jx)+Math.abs(p.struck.jz)<.004){p.struck.jx=p.struck.jz=p.struck.jvx=p.struck.jvz=0}
    const l=Math.hypot(sx,sz);if(l<1e-5)return;
    let x=p.x+sx,z=p.z+sz;const stop=()=>{p.struck.jx=p.struck.jz=p.struck.jvx=p.struck.jvz=0;p.soft=Math.max(p.soft??0,.35)};
    const w=hit(x,z,p.y,.25);
    if(w.hitCount){ // along the wall, not through it
      const tx=w.x-x,tz=w.z-z,n=Math.hypot(tx,tz);if(n>.06||hit(x+tx,z+tz,p.y,.24).hitCount)return stop();
      x+=tx;z+=tz;if((x-p.x)*sx+(z-p.z)*sz<=0)return stop();
    }
    const g=ground(x,z);if(!(Math.abs(g-p.y)<.2)||g<.03&&g<p.y-.02||frame(x,z,.1))return stop();
    // Whoever stands behind him is nudged too, once.
    let shut=false;around(x,z,.42,o=>{
      if(o===p||o.owner===p||!o.look)return;const ox=o.x-x,oz=o.z-z,d=Math.hypot(ox,oz);if(d>.42||ox*sx+oz*sz<=0)return;
      if(o.look.sex&&o.struck&&!(o.struck.bumped>0)){o.struck.bumped=.9;const s=(ox*sz-oz*sx)/l;kick(o,'brush',sx/l,sz/l,s<0?-1:1,.9);o.watching=p;o.eyes=Math.max(o.eyes??0,.8)}
      if(d<.30)shut=true;
    });
    if(shut)return stop();
    p.x=x;p.z=z;p.y+=clamp(g-p.y,-1.2*dt,1.2*dt);if(p.trod!==undefined)p.trod=1;
  }
  const spring=(p,a,v,w,give,dt)=>{p[v]+=(-w*w*p[a]-2*give*w*p[v])*dt;p[a]+=p[v]*dt};
  function settle(p,dt){
    const k=p.struck,n=Math.max(1,Math.ceil(dt*60-1e-6)),h=dt/n;for(let i=0;i<n;i++){spring(k,'jr','jrv',TILT,GIVE,h);spring(k,'jp','jpv',TILT,GIVE,h);spring(k,'jy','jyv',TILT*.8,GIVE+.1,h);spring(k,'wr','wrv',HEAD,SWAY,h);spring(k,'wp','wpv',HEAD,SWAY,h)}
    p.struck.jr=clamp(p.struck.jr,-.30,.30);p.struck.jp=clamp(p.struck.jp,-.22,.32);p.struck.jy=clamp(p.struck.jy,-.6,.6);p.struck.wr=clamp(p.struck.wr,-.13,.13);p.struck.wp=clamp(p.struck.wp,-.13,.13);
    p.struck.stagger=Math.max(0,p.struck.stagger-dt);p.struck.wardFor=Math.max(0,p.struck.wardFor-dt);p.struck.ward+=((p.struck.wardFor>.0?1:0)-p.struck.ward)*(1-Math.exp(-(p.struck.wardFor>0?13:5)*dt));
    if(p.struck.jx||p.struck.jz)shift(p,dt);
    if(p.struck.homeX===p.struck.homeX)away.add(p);
    if(!p.struck.jx&&!p.struck.jz&&!(p.struck.stagger>0)&&!(p.struck.wardFor>0)&&p.struck.ward<.01&&Math.abs(p.struck.jr)+Math.abs(p.struck.jp)+Math.abs(p.struck.jy)+Math.abs(p.struck.wr)+Math.abs(p.struck.wp)<.002&&Math.abs(p.struck.jrv)+Math.abs(p.struck.jpv)+Math.abs(p.struck.jyv)+Math.abs(p.struck.wrv)+Math.abs(p.struck.wpv)<.01){
      p.struck.jr=p.struck.jp=p.struck.jy=p.struck.jrv=p.struck.jpv=p.struck.jyv=p.struck.wr=p.struck.wp=p.struck.wrv=p.struck.wpv=p.struck.ward=0;moving.delete(p);
    }
  }
  /** Before the people move. eye: where the visitor stands, {x,y,z,r}; asks: may somebody be met now? */
  function update(dt,eye,asks=true){
    if(!(dt>0))return;clock+=dt;
    const mx=eye.x-lastX,mz=eye.z-lastZ,far=Math.hypot(mx,mz);lastX=eye.x;lastZ=eye.z;
    if(!(far<.02+12*dt)){vx=vz=0;past.length=0}
    else{
      const k=1-Math.exp(-dt/.035);vx+=(mx/dt-vx)*k;vz+=(mz/dt-vz)*k;
      const s=Math.hypot(vx,vz),o=past.length>=9?past.shift():[0,0,0,0];o[0]=vx;o[1]=vz;o[2]=s;o[3]=clock;past.push(o);while(past.length&&clock-past[0][3]>.16)past.shift();
      if(asks&&(s>.3||past.some(v=>v[2]>.45)))around(eye.x,eye.z,1.05,p=>{if(p.struck)meet(p,eye)});
    }
    for(const p of moving){if(p.gone){moving.delete(p);continue}settle(p,dt)}
    for(const p of cooling)if((p.struck.bumped-=dt)<=0||p.gone){p.struck.bumped=0;cooling.delete(p)}
    for(const p of moving)if(p.struck.bumped>0)cooling.add(p);
    // Back to where he stood, when nobody is in the way any more.
    for(const p of away){
      if(p.gone||p.walker||fixed(p)&&!p.seat){away.delete(p);p.struck.homeX=p.struck.homeZ=NaN;continue}
      const d=Math.hypot(p.x-p.struck.homeX,p.z-p.struck.homeZ);if(d<.03&&!moving.has(p)){away.delete(p);p.struck.homeX=p.struck.homeZ=NaN;p.struck.homeIn=0;continue}
      if(moving.has(p)||p.step||Math.hypot(eye.x-p.x,eye.z-p.z)<1.5||Math.hypot(eye.x-p.struck.homeX,eye.z-p.struck.homeZ)<1.4||Math.hypot(vx,vz)>.3&&Math.hypot(eye.x-p.x,eye.z-p.z)<2.6){p.struck.homeIn=1.6+.9*Math.abs(Math.sin(seedOf(p)*3.7));continue}
      if((p.struck.homeIn-=dt)<0){let shut=hit(p.struck.homeX,p.struck.homeZ,p.y,.22).hitCount>0;around(p.struck.homeX,p.struck.homeZ,.4,o=>{if(o!==p&&(o.x-p.struck.homeX)**2+(o.z-p.struck.homeZ)**2<.16)shut=true});if(shut)p.struck.homeIn=3;else{p.step=[p.struck.homeX,p.struck.homeZ];p.struck.homeIn=6}}
    }
  }
  const cooling=new Set();
  return {update,kick,speed:()=>Math.hypot(vx,vz),
    /** Somebody who went aside of himself comes back as well. */
    leaves(p){if(!(p.struck.homeX===p.struck.homeX)){p.struck.homeX=p.x;p.struck.homeZ=p.z}away.add(p)},
    stats:()=>({moving:moving.size,away:away.size})};
}
