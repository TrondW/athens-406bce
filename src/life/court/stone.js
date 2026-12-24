// Up on the stone and down again, on his own feet: the two blocks are ground
// one can stand on, and he walks the last steps himself while nobody steers.
import {court,courtYaw} from './place.js';
import {treads,stand,foot} from './lenses.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** The blocks as ground for feet: [{cx,cz,cosR,sinR,halfW,halfD,maxY}], for walker.treads. */
export const blocks=floor=>treads.map(t=>{const [cx,cz]=court(...t.at);return {cx,cz,cosR:Math.cos(courtYaw),sinR:Math.sin(courtYaw),halfW:t.w,halfD:t.d,maxY:floor+t.h}});
export class Steps{
  constructor(host){this.host=host;this.w=host.xp?.walker;this.on=!!host.world&&!!this.w;this.still=!!host.still?.();this.path=null}
  get busy(){return !!this.path}
  _set(x,z){const w=this.w,p=w.worldPos,y=w._groundYAt(x,z);p.x=x;p.z=z;w._feetY=y;p.y=y+(w.eyeHeight??1.62)}
  _place([u,v],yaw){const o=this.host.hero,[x,z]=court(u,v),w=this.w;this._set(x,z);w.velocity?.set(0,0,0);if(o?.motion?.place){o.motion.place(x,w._feetY,z,yaw,(a,b)=>w._groundYAt(a,b));o._x=x;o._z=z;o.heading=yaw;o.body?.reset?.()}if(o)o.face=yaw}
  up(){
    if(!this.on)return;const w=this.w,back=courtYaw+Math.PI,[x,z]=court(...stand),p=w.worldPos;w.yaw=courtYaw;w.pitch=-.06;
    if(this.still)return this._place(stand,back);if(Math.hypot(p.x-x,p.z-z)<.35){if(this.host.hero)this.host.hero.face=back;return}
    this._place(foot,back);this.path={to:stand,yaw:back,wait:.45};
  }
  down(){
    if(!this.on)return;const w=this.w;w.yaw=courtYaw+Math.PI;w.pitch=-.06;
    if(this.still)return this._place(foot,courtYaw);this.path={to:foot,yaw:courtYaw,wait:0,turn:true};
  }
  /** One frame of walking. The walker is held, so his speed is given to him here. */
  update(dt){
    const a=this.path;if(!a||!(dt>0))return;const w=this.w,p=w.worldPos,o=this.host.hero;if(o)o.face=a.yaw;
    if((a.wait-=dt)>0)return;
    if(a.turn&&o?.motion&&Math.abs(wrap(o.motion.yaw-a.yaw))>.9&&(a.turned=(a.turned??0)+dt)<1.2)return;
    const [x,z]=court(...a.to),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    if(d<.02){this.path=null;w.velocity.set(0,0,0);w.meant=0;return}
    a.v=Math.min(1.05,(a.v??0)+2.4*dt);const v=Math.min(a.v,Math.max(.12,d*3.2)),s=Math.min(d,v*dt);
    this._set(p.x+dx/d*s,p.z+dz/d*s);const held=Math.max(.2,1-14*dt);w.velocity.set(dx/d*v/held,0,dz/d*v/held);w.meant=v; // a held walker slows down by that much before his legs are drawn
  }
  free(){this.path=null;if(this.w?.velocity)this.w.velocity.set(0,0,0);const o=this.host.hero;if(o)o.face=null}
}
