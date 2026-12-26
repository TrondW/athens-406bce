// From the stall into the street: he turns away from the counter and goes six or seven steps by himself, out to where the street
// is open. For four seconds the lens goes before him, backwards, as one films a man who comes towards one: he is seen whole, from
// the front or a little aside, and nobody is between. Then it comes round behind him (mirror.js, end), where the player has him
// for the rest of the day. Somebody on the way turns his head. Any key of his takes over at once (core/walker_controller.js,
// autoWalk).
//   wayOut(hero,folk,lens,sight)   {x,z,yaw,far,lead}: a way that is free from one end to the other, or null. lens: where it stands,
//                            [x,y,z]: then he goes towards that side, and lead is where it goes before him: {a,r}, see place().
//                            sight: what is drawn there (sight.js): no jar and no table before his feet and his belt, but for a moment in passing
//   leave(life)              {lead} if he goes; {lead:null} if there is no way: then he stands, and is looked at as long
//   place(way,from,t,E)      where the lens is after t seconds, seen from his feet
//   asks(walker)             the player wants to go somewhere himself
import {ballCast,inStone} from '../../game/hero-camera.js';
import {smooth,wrap} from '../../game/hero-gait.js';
/** Metres: six to eight of his steps; where there is less room, four, or three. */
export const FAR=[5.4,3.4,2.2];
const KEYS=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'],SIDES=24;
/** Both feet on the ground, side by side and one before the other: no edge, no lid of a pot, no step. */
export function stands(w,x,z,dx,dz){
  const y=w._groundYAt(x,z);for(const [f,s] of [[.16,.11],[.16,-.11],[-.12,.11],[-.12,-.11],[0,.22],[0,-.22]])if(Math.abs(w._groundYAt(x+dx*f-dz*s,z+dz*f+dx*s)-y)>.045)return false;return true;
}
// AWAY: nearer than the last of these a man fills the picture and it bends him. Then he rather goes fewer steps, or stays.
/** Seconds that he is seen from the front; how long the lens takes to its place before him; how far he is aside of its middle. */
export const SHOWN=4,EASE=1.7;
/** Seconds: until then something may go past before his feet, if there is no better way. Where he comes to stand they are free. */
const PASSING=2.6;
const LEAD=[.50,.72,.34,.92,.20],AWAY=[3.6,3.2,2.9];
/** Metres that he has gone after so many seconds (step, below). */
export const gone=(t,far)=>Math.min(far,Math.max(0,t<.7?1.15*t*t:.56+1.33*(t-.7)));
/** From where it stood to before him, round him and never nearer. from: {b,r} its place about him when he started; way.lead {a,r}: aside of the way, metres. */
export function place(way,from,t,out){
  const k=smooth(t,0,EASE),L=way.lead,to=Math.atan2(way.x,way.z)+L.a,b=from.b+wrap(to-from.b)*k,r=from.r+(L.r-from.r)*k;out[0]=Math.sin(b)*r;out[1]=Math.cos(b)*r;return out;
}
/** Where the lens can go before him on this way and sees all of him all the time, or null. */
function leads(hero,folk,way,lens,sight,passing){
  const w=hero.walker,p=w.worldPos,y=w._feetY,world=hero.world,tall=hero.body?.height??.955,from={b:Math.atan2(lens[0]-p.x,lens[2]-p.z),r:Math.hypot(lens[0]-p.x,lens[2]-p.z)},o=[0,0],M=[0,0,0],E=[0,0,0],side=Math.sign(wrap(from.b-Math.atan2(way.x,way.z)))||1;
  for(const r of AWAY)for(const a of LEAD)for(const s of [side,-side]){
    way.lead={a:a*s,r};let free=true,shut=0;
    for(let t=.4;t<=SHOWN+.01&&free;t+=.3){
      const d=gone(t,way.far);place(way,from,t,o);M[0]=p.x+way.x*d;M[2]=p.z+way.z*d;E[0]=M[0]+o[0];E[2]=M[2]+o[1];E[1]=y+1.15;
      const l=o[0]*o[0]+o[1]*o[1];for(const f of folk){const u=f.x-M[0],v=f.z-M[2],on=(u*o[0]+v*o[1])/l;if(on>.12&&on<1.12&&Math.hypot(u-o[0]*on,v-o[1]*on)<.6){free=false;break}}if(!free)break;
      const g=w._groundYAt(E[0],E[2]);
      if(Math.abs(g-y)>.55||inStone(world,E,.16)){free=false;break}
      for(const h of [.35,1.0,1.65]){M[1]=y+h;if(ballCast(world,M,E,.12)<1){free=false;break}}if(!free)break;
      if(sight&&t>1){M[1]=y;if((sight.hidden(E,'feet',tall,M)||sight.hidden(E,'belt',tall,M))&&(!passing||t>PASSING||++shut>2))free=false}
    }
    if(free)return way.lead;
  }
  return way.lead=null;
}
/** lens: where it stands, [x,y,z]. */
export function wayOut(hero,folk=[],lens=null,sight=null,passing=false){
  const w=hero.walker,p=w.worldPos,y=w._feetY,world=hero.world,cast=(h,x,z,l,r,from=0)=>ballCast(world,[p.x+x*from,y+h,p.z+z*from],[p.x+x*l,y+h,p.z+z*l],r),at=lens?Math.atan2(lens[0]-p.x,lens[2]-p.z):0;
  // With a lens before him he comes towards it, past it to the one side or the other: so he is seen from the front.
  const ways=lens?Array.from({length:19},(_,i)=>at+(i%2?1:-1)*Math.ceil(i/2)*.13):Array.from({length:SIDES},(_,i)=>w.yaw+Math.PI+i*Math.PI*2/SIDES);
  for(const far of FAR){const list=[];
    for(const b of ways){
      const x=Math.sin(b),z=Math.cos(b);let was=y,flat=true;
      for(let s=.4;s<far+.5&&flat;s+=.4){const g=w._groundYAt(p.x+x*s,p.z+z*s);if(Math.abs(g-was)>.10||Math.abs(g-y)>.35)flat=false;was=g}
      const X=p.x+x*far,Z=p.z+z*far;if(!flat||!stands(w,X,Z,x,z))continue;
      if(cast(.55,x,z,far+.5,.36)<1||cast(1.4,x,z,far+.5,.32)<1||cast(.22,x,z,far+.4,.16,.3)<1)continue;
      if(folk.some(f=>{const u=f.x-p.x,v=f.z-p.z,on=u*x+v*z;return on>.1&&on<far+.7&&Math.abs(u*z-v*x)<.75||Math.hypot(f.x-X,f.z-Z)<1}))continue;
      // Out into the open: far to see ahead of him, over no table either, and room to both sides where he comes to stand.
      const ahead=Math.min(cast(1.4,x,z,12,.2),cast(.75,x,z,12,.2))*12,M=[p.x+x*far*.75,y+1.2,p.z+z*far*.75],side=[1,-1].reduce((n,k)=>n+3*ballCast(world,M,[M[0]+z*k*3,M[1],M[2]-x*k*3],.2),0),turn=lens?Math.abs(wrap(b-at)):Math.abs(wrap(b-w.yaw-Math.PI));
      list.push({x,z,yaw:wrap(b-Math.PI),far,lead:null,score:.35*ahead+.7*side-(lens?1.2*Math.abs(turn-.45):.25*turn)});
    }
    list.sort((a,b)=>b.score-a.score);for(const g of list)if(!lens||leads(hero,folk,g,lens,sight,passing))return g;
  }
  return lens&&sight&&!passing?wayOut(hero,folk,lens,sight,true):null;
}
export const asks=w=>KEYS.some(k=>w._codes?.has(k))||w.touchMove?.mag>.1;
export function leave(life){
  const hero=life.host.hero,w=hero?.walker,W=life.wear;if(!w||!W||life.host.still?.()||w.reducedMotion)return false;
  // Who is only left out of the picture stands there all the same (room.js, alone).
  const m=hero.talks?.at(-1),folk=(life.host.folk??[]).filter(f=>(f.shown!==false||m?.room?.hid.has(f))&&!f.gone),way=wayOut(hero,folk,m?.E??null,m?.wide?.done?m.wide:m?.sight?.done?m.sight:null);if(!way)return {lead:null};
  const p=w.worldPos;w.yaw=way.yaw;w.pitch=-.10;w._recenterTargetYaw=null;const a=hero.motion?.yaw??Math.atan2(way.x,way.z);W.walk={...way,left:7.5,t:0,a,by:wrap(Math.atan2(way.x,way.z)-a),from:[p.x,p.z]};
  // One of those who come towards him, or stand there, looks round.
  const on=f=>(f.x-p.x)*way.x+(f.z-p.z)*way.z,one=folk.filter(f=>f.look&&!f.resident&&on(f)>1.2&&Math.hypot(f.x-p.x,f.z-p.z)<11).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(one)W.walk.one=one;
  return way;
}
export function step(life,dt){
  const W=life.wear,g=W?.walk,w=life.host.hero?.walker;if(!g||!w)return;g.left-=dt;
  const own=asks(w),p=w.worldPos,gone=Math.hypot(p.x-g.from[0],p.z-g.from[1]);
  if(g.left<=0||own||life.busy||gone>g.far-.12||w.autoWalk&&w.autoWalk!==g.now){if(w.autoWalk===g.now)w.autoWalk=null;if(w.laden===g.slow)w.laden=null;W.walk=null;return}
  // He turns on the first two steps, not on the spot: the cloth has to come round with him.
  g.t+=dt;if(g.one&&g.t>.9){g.one.watching='visitor';g.one.eyes=3.6;g.one=null}
  const k=smooth(g.t,0,Math.abs(g.by)>2?1.5:1.1),a=g.a+g.by*k;
  // Whatever the turn has cost him sideways he makes good: the way that was looked at is a line.
  const u=p.x-g.from[0],v=p.z-g.from[1],off=u*g.z-v*g.x,b=a+k*Math.max(-.5,Math.min(.5,off*-.9)),on=g.now??={x:0,z:0,pace:0};
  on.x=Math.sin(b);on.z=Math.cos(b);on.pace=.74;w.autoWalk=on;
  // A metre and a third a second: he has time, and wants to be seen. His legs take a pace from what he carries, and from nothing else
  // (game/hero.js, steer); whoever has given him something to carry keeps his say.
  g.speed=(.95+.40*k)*(1-.5*smooth(gone,g.far-1.1,g.far-.1));w.laden??=g.slow??=want=>{want.slow=g.speed;want.run=want.sprint=false};
}
