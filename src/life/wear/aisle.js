// One step out into the aisle. Before a counter the table hides him from the belt down, and the next man's table is at his back. So
// before the page opens he goes to where he is seen from head to foot: by the nearest free way, a step or two, seldom three. Where
// a man cannot get out on his feet (a journey can set him down between two tables) the picture changes over to him outside.
//   const g=outside(mirror,q,ceiling)      looks for the place in portions: g.next() until it is done; each value is the best so far:
//                                          {at:[x,y,z],path:[[x,z]…],shot,cut}. path: from him to there, empty if he stays; cut: no way
//   const w=new Way(hero,path)             w.step(dt): true while he goes; w.end(): he stops where he is, and is the player's again
import {ballCast} from '../../game/hero-camera.js';
import {stands} from './leave.js';
import {ALONE} from './room.js';
import {WITH} from './mirror.js';
/** Metres: the mesh of the ways, and how far he goes at most. */
export const MESH=.2,FAR=2.8;
/** Metres a second, and what he needs of them to come to a stand. */
const PACE=1.25,BRAKE=1.5;
const ROOM=.22,BODY=.30;
/** Metres: how much higher or lower than here the ground may be there, and from one place of the mesh to the next. */
const SLOPE=.4,STEP=.08;
/** Every place that he can reach on foot, and how far it is: [{x,z,d,from}], himself first. */
function* reach(hero,sight,folk){
  const w=hero.walker,p=w.worldPos,y=w._feetY,world=w.collisionWorld??hero.world,n=Math.ceil(FAR/MESH),W=2*n+1,all=new Array(W*W).fill(null);
  const shift=(x,z,r,g=y)=>{if(!world?.resolveCapsule)return 0;const a=world.resolveCapsule(x,z,g,r,1.72,null);return Math.hypot(a.x-x,a.z-z)};
  const node=(i,k)=>all[k*W+i]??=(()=>{const x=p.x+(i-n)*MESH,z=p.z+(k-n)*MESH,g=w._groundYAt(x,z);
    const open=Math.abs(g-y)<SLOPE&&(!sight||sight.free(x,z,ROOM,g))&&shift(x,z,BODY,g)<.02&&!folk.some(f=>Math.hypot(f.x-x,f.z-z)<.52);
    return {i,k,x,z,y:g,open,wide:open&&(!sight||sight.free(x,z,.34,g))&&shift(x,z,.42,g)<.02,d:Infinity,from:null,done:false}})();
  const start=node(n,n),queue=[start],out=[];start.d=0;let c=0;
  while(queue.length){
    let b=0;for(let j=1;j<queue.length;j++)if(queue[j].d<queue[b].d)b=j;const a=queue.splice(b,1)[0];if(a.done)continue;a.done=true;if(a.d>FAR)break;out.push(a);if(!(++c%12))yield;
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){if(!u&&!v||a.i+u<0||a.k+v<0||a.i+u>=W||a.k+v>=W)continue;const o=node(a.i+u,a.k+v);if(o.done||Math.abs(o.y-a.y)>STEP)continue;
      // Close to a counter he stands among baskets and against the board: the first step gets him out of that, and no more than the first.
      const near=Math.hypot(o.x-p.x,o.z-p.z);if(!o.open&&!(near<.45&&!a.free))continue;o.free=o.open||a.free;
      const d=a.d+MESH*Math.hypot(u,v)*(o.wide?1:o.open?1.35:2.2);if(d<o.d){o.d=d;o.from=a;queue.push(o)}}
  }
  return {out,node,n,W,shift};
}
/** Straight on wherever nothing is in between. */
function straight(a,clear){
  const list=[];for(let o=a;o;o=o.from)list.unshift([o.x,o.z]);const path=[];let i=0;
  while(i<list.length-1){let j=list.length-1;while(j>i+1&&!clear(list[i],list[j]))j--;path.push(list[j]);i=j}return path;
}
/** He comes to a stand a finger's breadth or two beside the place, and the lens with him: is he as free there? */
function unsure(m,[x,y,z],s){
  let n=0;const S=m.sight,high=m.hero.body?.height??.955;for(let u=-.044;u<.05;u+=.022)for(let v=-.044;v<.05;v+=.022)for(const h of [-.008,0,.008]){const at=[x+u,y+h,z+v],E=[at[0]+Math.sin(s.a)*s.r,s.y+h,at[2]+Math.cos(s.a)*s.r];for(const k of ['feet','belt'])n=Math.max(n,S.hidden(E,k,high,at))}return n?1.2+2.4*n:0;
}
export function* outside(m,q,ceiling=null){
  const {hero,sight,life}=m,w=hero.walker,p=w.worldPos,y=w._feetY,she=m.she,sells=!!m.seller,own=[p.x,y,p.z];
  const folk=(life.host.folk??[]).filter(s=>s.shown!==false&&!s.gone&&Math.hypot(s.x-p.x,s.z-p.z)<FAR+2&&Math.abs((s.y??y)-y)<1);
  const first=m._choose(q,ceiling);let best={at:own,path:[],shot:first,cut:false};yield best;
  // Before his own chest, or in the street, he stays where he is, if he can be seen there.
  if(!sight||!sells&&first&&!first.bare&&first.hid<.12)return best;
  const {out,node,n,W,shift}=yield* reach(hero,sight,folk.filter(f=>f===she||!m.room.moves(f))),list=[];
  // What the place itself is worth: a short way, room for his arms and for the cloth, nobody at his elbow who cannot go.
  const worth=(o,d,cut)=>{
    if(!o.open||she&&Math.hypot(she.x-o.x,she.z-o.z)<ALONE+.06||!stands(w,o.x,o.z,0,1)||!sight.free(o.x,o.z,BODY,o.y)||shift(o.x,o.z,.42,o.y)>.03)return;
    const crowd=folk.reduce((n,f)=>n+(f!==she&&!m.room.moves(f)&&Math.hypot(f.x-o.x,f.z-o.z)<ALONE?1:0),0),far=she?Math.hypot(she.x-o.x,she.z-o.z):0;
    list.push({o,cut,s:.30*d+(cut?.8:0)+(sight.free(o.x,o.z,.62,o.y)?0:.6)+(sight.free(o.x,o.z,.95,o.y)?0:.3)+.4*crowd+.15*Math.max(0,far-2.6)});
  };
  let c=0,won=Infinity,sure=false;for(const o of out){worth(o,o.d,false);if(!(++c%8))yield best}
  const clear=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.ceil(d/.1);let was=w._groundYAt(a[0],a[1]);for(let i=1;i<k;i++){const x=a[0]+(b[0]-a[0])*i/k,z=a[1]+(b[1]-a[1])*i/k,g=w._groundYAt(x,z);if(!sight.free(x,z,ROOM,g)||shift(x,z,BODY,g)>.02||Math.abs(g-was)>STEP)return false;was=g}return true};
  const tries=function*(){
    list.sort((a,b)=>a.s-b.s);const top=[];let least=won;
    for(const l of list){if(l.s-WITH>=least)break;const s=m._choose(q,ceiling,{at:[l.o.x,l.o.y,l.o.z],coarse:true});yield best;if(!s)continue;l.sum=l.s+s.sum;top.push(l);least=Math.min(least,l.sum)}
    // The best six in full; and if he is only just free in all of them, more, until there is one where a finger's breadth does not matter.
    top.sort((a,b)=>a.sum-b.sum);let n=0;for(const l of top){if(++n>6&&sure||n>30)break;const at=[l.o.x,l.o.y,l.o.z],shot=m._choose(q,ceiling,{at});if(shot){const grazes=unsure(m,at,shot),sum=l.s+shot.sum+grazes;sure||=!grazes&&!shot.bare;if(sum<won){won=sum;best={at,path:l.cut||!l.o.from?[]:straight(l.o,clear),shot,cut:l.cut}}}yield best}
  };
  yield* tries();
  if(!sure){
    // No way out for a man on his feet. But he does not come out behind a wall: his eye goes there, or nothing that he would run into is between.
    const over=o=>{const a=[p.x,y+1.25,p.z],b=[o.x,o.y+1.25,o.z];return sight.sees(a,b,0)||!!hero.world&&ballCast(hero.world,a,b,.05)===1};
    list.length=0;for(let k=0;k<W;k++)for(let i=0;i<W;i++){const o=node(i,k),d=Math.hypot(o.x-p.x,o.z-p.z);if(d<=FAR&&!o.done&&o.open&&over(o))worth(o,d,true);if(!(++c%12))yield best}
    yield* tries();
  }
  return best;
}
/** He goes there on his own feet, though the page holds the keys (core/walker_controller.js, stepping). */
export class Way{
  constructor(hero,path){
    this.hero=hero;this.path=path;this.i=0;this.t=0;this.left=0;const w=hero.walker,p=w.worldPos;let a=[p.x,p.z];for(const b of path){this.left+=Math.hypot(b[0]-a[0],b[1]-a[1]);a=b}
    this.sec=this.left/PACE+.75;this.most=this.sec*1.6+.8;this.locked=hero.locks?.size===1&&hero.locks.has('life');if(this.locked)hero.release('life');
    this.was=w.laden;this.own=(want,side)=>{this.was?.(want,side);this._steer(want);return true};w.laden=this.own;w.stepping=true;this.on=true;this.stood=0;
  }
  _steer(want){
    const p=this.hero.walker.worldPos;want.run=want.sprint=false;let b=this.path[this.i],x=b?b[0]-p.x:0,z=b?b[1]-p.z:0,d=Math.hypot(x,z);
    while(b&&this.i<this.path.length-1&&d<.26){b=this.path[++this.i];x=b[0]-p.x;z=b[1]-p.z;d=Math.hypot(x,z)}
    const last=this.i===this.path.length-1;if(!b||last&&(d<.035||d<.3&&this.ux!==undefined&&x*this.ux+z*this.uz<0)){this.i=this.path.length;want.amount=0;want.x=want.z=0;want.slow=.01;return}
    this.ux=x/d;this.uz=z/d;want.x=this.ux;want.z=this.uz;want.amount=1;want.slow=Math.max(.28,Math.min(PACE,last?Math.sqrt(2*BRAKE*d):PACE));
  }
  step(dt){
    // Past a post he goes with his shoulder first, as between two people (game/hero.js, _shoulder, which gives him his breadth again).
    if(!this.on)return false;this.t+=dt;const w=this.hero.walker,v=w.velocity;w.playerRadius=Math.min(w.playerRadius??BODY,BODY);const there=this.i>=this.path.length;if(there&&Math.hypot(v?.x??0,v?.z??0)<.06)this.stood+=dt;
    if(this.stood>.12||this.t>this.most)this.end();return this.on;
  }
  end(){
    if(!this.on)return;this.on=false;const {hero}=this,w=hero.walker;if(w.laden===this.own)w.laden=this.was??null;w.stepping=false;w.velocity?.set?.(0,0,0);
    if(this.locked&&hero.talks?.some(t=>t.goes===this&&!t.over))hero.lock('life');
  }
}
/** The change of the picture: he stands there. */
export function put(hero,[x,y,z],yaw){
  const w=hero.walker,p=w.worldPos;p.x=x;p.z=z;p.y+=y-w._feetY;w._feetY=y;w.velocity?.set?.(0,0,0);hero._x=x;hero._z=z;if(hero.force)hero.force.x=hero.force.z=0;hero.motion.place?.(x,y,z,yaw,(a,b)=>w._groundYAt(a,b));hero.body.reset?.();
}
