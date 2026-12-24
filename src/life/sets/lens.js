// A lens for a set piece: it glides from where he looks to where the matter
// is, and back into his own eyes. It never turns faster than one can follow,
// and with reduced motion it cuts. Without a city it does nothing.
const smooth=u=>u*u*(3-2*u),mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
export class Lens{
  constructor(host){this.host=host;this.on=!!host.world&&!!host.xp?.walker;this.still=!!host.still?.();this.t=1;this.now=this.on?this.own():null;this.from=this.goal=this.now}
  own(){const w=this.host.xp.walker,p=w.worldPos,d=w.lookDir,n=14;return {eye:[p.x,p.y,p.z],aim:[p.x+d.x*n,p.y+d.y*n,p.z+d.z*n],fov:w.baseFov}}
  to(eye,aim,fov=46,time=1.6){if(!this.on)return;this.from=this.now;this.goal={eye,aim,fov};this.time=this.still?.01:time;this.t=0;this.home=false}
  back(time=.9){if(!this.on)return;this.to(...Object.values(this.own()),time);this.home=true}
  update(dt){
    if(!this.on)return;if(this.home)this.goal=this.own();this.t=Math.min(1,this.t+Math.min(.05,dt)/(this.time??1));const u=smooth(this.t),a=this.from,b=this.goal;
    this.now={eye:mix(a.eye,b.eye,u),aim:mix(a.aim,b.aim,u),fov:a.fov+(b.fov-a.fov)*u};this.host.place(this.now.eye,this.now.aim,this.now.fov);
  }
}
