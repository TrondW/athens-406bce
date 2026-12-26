// What the player sees move, as numbers: the same input is played with even and
// uneven pictures and once more in steps of four milliseconds. Where he and the
// ground stand on the screen may not depend on how long the pictures took, and
// neither body nor camera may jerk.
import {feelRig} from './feel.mjs';
import {evenTime} from '../../src/core/even-time.js';

export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft','Space'],W='KeyW',RUN='ShiftLeft',SLOW='AltLeft';
/** Milliseconds between pictures as a browser gave them on a busy machine. */
const ROUGH=[16.7,16.7,33.3,16.7,50,16.7,16.7,16.7,33.3,33.3,16.7,16.7,66.7,16.7,16.7,33.3,16.7,16.7,16.7,50,33.3,16.7,16.7,16.7,16.7,33.3];
// The city page gives each picture an evened length (src/core/even-time.js): the same rough pictures through it, twelve seconds of them.
const EVENED=(e=>Array.from({length:520},(_,i)=>1e3*e.step(ROUGH[i%ROUGH.length]/1e3)))(evenTime());
export const clocks={8:[8.33],16:[16.67],33:[33.3],rough:ROUGH,evened:EVENED,beats:[2,2,3,2,1,4,2,3,2,2,1,2].map(n=>n/.12)};
const wave=(size,rate)=>t=>size*Math.sin(rate*t);
/** events: [seconds, {keys}|{stick,run}|{pad}]. view: how far the visitor has turned the view by then, in radians. land: height of the ground. looked: he leaves the view alone. */
export const scripts={
  'walk, stand, walk':{time:6,events:[[1,{keys:[W]}],[3.4,{keys:[]}],[4.4,{keys:[W]}]]},
  'run and stop':{time:5.4,events:[[1,{keys:[W,RUN]}],[3.6,{keys:[]}]]},
  'walk, run, sprint, walk':{time:7.5,events:[[.5,{keys:[W]}],[2.2,{keys:[W,RUN]}],[4.6,{keys:[W]}],[6.2,{keys:[W,SLOW]}]]},
  'turns at a walk':{time:6,events:[[.5,{keys:[W]}],[2.2,{keys:['KeyA']}],[3.6,{keys:['KeyD']}],[5,{keys:[W]}]]},
  'turns at a run':{time:6,events:[[.5,{keys:[W,RUN]}],[2.2,{keys:['KeyA',RUN]}],[3.6,{keys:['KeyD',RUN]}],[5,{keys:[W,RUN]}]]},
  'view swept at a walk':{time:6,events:[[.5,{keys:[W]}]],view:t=>.9*Math.sin(1.7*t)},
  'view swept at a run':{time:6,events:[[.5,{keys:[W,RUN]}]],view:t=>.9*Math.sin(1.7*t)},
  'view swept, standing':{time:4,events:[],view:t=>.9*Math.sin(1.7*t)},
  'stairs up':{time:6,events:[[.5,{keys:[W]}]],land:Z=>(x,z)=>.17*Math.max(0,Math.min(20,Math.ceil((Z-z-2)/.34)))},
  'stairs down':{time:6,events:[[.5,{keys:[W]}]],land:Z=>(x,z)=>-.17*Math.max(0,Math.min(20,Math.ceil((Z-z-2)/.34)))},
  'cobbles':{time:6,events:[[.5,{keys:[W]}]],land:()=>(x,z)=>.018*Math.sin(x*13.1+2*Math.sin(z*7))*Math.cos(z*11.7)+.012*Math.sin(z*29+x*17)},
  'kerbs':{time:6,events:[[.5,{keys:[W]}]],land:Z=>(x,z)=>{const s=(Z-z-1.6)%2.6;return Z-z>1.6&&s<1.3?.16:0}},
  'slope begins and ends':{time:7,events:[[.5,{keys:[W]}]],land:Z=>(x,z)=>.22*Math.max(0,Math.min(6,Z-z-2.5))},
  'past a corner of a house':{time:6.5,events:[[.5,{keys:[W]}],[2.6,{keys:[W,'KeyA']}]],walls:(X,Z)=>[[X-2.6,Z-3.2,2,4.2,5]],follow:true},
  'into a wall, along it, away':{time:7,events:[[.5,{keys:[W]}],[2.6,{keys:[W,'KeyD']}],[4.4,{keys:['KeyS']}]],walls:(X,Z)=>[[X,Z-4.4,9,.3,5]],follow:true},
  'running into a wall':{time:4.5,events:[[.5,{keys:[W,'ShiftLeft']}]],walls:(X,Z)=>[[X,Z-9,9,.3,5]],follow:true},
  'the view swung into a wall':{time:5,events:[[.5,{keys:[W]}]],view:t=>1.1*Math.sin(1.3*t),walls:(X,Z)=>[[X+1.9,Z-2,.3,12,5]]},
  'through a door':{time:6,events:[[.5,{keys:[W]}]],walls:(X,Z)=>[[X-2.65,Z-4,2,.3,5],[X+2.65,Z-4,2,.3,5]],roof:Z=>(x,z)=>z<Z-4&&z>Z-9?0:null},
};
const JOINTS=['Pelvis','Head'];

export async function glideLab(){
  const rig=await feelRig(),{walker:w,hero,engine}=rig,m=hero.motion,{pose}=hero.body,X=-1500,Z=-1900,own=[];
  /** split: steps of this many ms within the same pictures. until: no input after that. */
  const run=(script,{clock=clocks[16],split=0,until=99,pad=false}={})=>{
    for(const c of own.splice(0)){w.collisionWorld._grid?.clear?.();void c}
    const world=w.collisionWorld=hero.world=new rig.World();for(const [cx,cz,halfW,halfD,maxY] of script.walls?.(X,Z)??[])world.addOBB({cx,cz,halfW,halfD,rotY:0,minY:-1,maxY,tag:'house'});
    rig.land(script.land?.(Z)??(()=>0));w.getInteriorFloorY=script.roof?.(Z)??null;for(const c of KEYS)rig.up(c);w.touchMove=null;w.setVirtualGamepad(null);hero.horse.state='none';hero.breath=1;hero.winded=false;hero.gesture=m.gesture=null;hero.face=null;hero.waits=99;m.time=0;m.phase=.61;
    w.thirdPerson=true;w.enterAt(X,Z,0,-.1);w.setThirdPerson(true);hero.camera=new hero.camera.constructor();hero.stairs=0;hero.grade=0;hero.room=9;hero.side=0;hero.idles=0;hero.talking=0;w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);w._jumpBufferTimer=0;
    const todo=script.events.filter(e=>e[0]<until),held=new Set(),rows=[],view=script.view??(()=>0);let t=0,n=0,given=0;
    while(t<script.time){
      const frame=clock[n++%clock.length]/1000,steps=split?Math.ceil(frame*1000/split-1e-6):1,dt=frame/steps;
      while(todo.length&&todo[0][0]<=t+1e-9){
        const e=todo.shift()[1];
        if(e.keys){for(const k of [...held])if(!e.keys.includes(k)){rig.up(k);held.delete(k)}for(const k of e.keys)if(!held.has(k)){rig.down(k);held.add(k)}}
        if(e.stick)w.touchMove={x:e.stick[0],y:e.stick[1],run:!!e.run};if(e.pad)w.setVirtualGamepad(e.pad);if(e.view)given=e.view;
      }
      for(let i=0;i<steps;i++){const a=t<until?view(t+dt)-view(t):0;w.yaw+=a;if(given){w.yaw+=given;given=0}if(!script.follow)hero.looked=0;w.update(dt);t+=dt}
      const c=Math.cos(m.yaw),s=Math.sin(m.yaw),k=m.scale,cam=engine.camera,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(0,0),L=w.lookDir;
      const at=n=>{const p=pose.P(n);return [m.x+k*(p.x*c+p.z*s),m.y+k*p.y,m.z+k*(p.z*c-p.x*s)]};
      // On a flight motion.level holds, besides the ramp, how far the hips go down with each step (motion.sagged): rise and fall of the stride, which is not
      // meant here, as it says below. Two clocks may be a tenth of a stride apart there. The hips themselves are watched by shake().
      rows.push({t,dt:frame,v:Math.hypot(w.velocity.x,w.velocity.z),x:w.worldPos.x,z:w.worldPos.z,mid:[m.x,(m.level??m.y)-(m.downs?.x>0?m.sagged??0:0)+.9,m.z],yaw:m.yaw,P:JOINTS.map(at),feet:['L_Foot','R_Foot','L_Hand','R_Hand','Spine2'].map(at),
        cam:[cam.position.x-lx,cam.position.y,cam.position.z-lz],look:[L.x,L.y,L.z],fov:cam.fov,dist:hero.camera.dist});
    }
    for(const c of KEYS)rig.up(c);w.touchMove=null;w.setVirtualGamepad(null);w.getInteriorFloorY=null;return rows;
  };
  return Object.assign(run,{rig});
}
/** Pixels in a picture 720 high, from its middle, right and down. */
export function project(r,p){
  const [dx,dy,dz]=r.look,h=Math.hypot(dx,dz)||1,rx=-dz/h,rz=dx/h,ux=-rz*0-dx*dy/h,uy=h,uz=-dz*dy/h,q=[p[0]-r.cam[0],p[1]-r.cam[1],p[2]-r.cam[2]];
  const far=q[0]*dx+q[1]*dy+q[2]*dz,f=360/Math.tan(r.fov*Math.PI/360)/Math.max(.2,far);return [(q[0]*rx+q[2]*rz)*f,-(q[0]*ux+q[1]*uy+q[2]*uz)*f];
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),len=a=>Math.hypot(...a);
/** Largest change of speed and of acceleration of a path, m/s2 and m/s3, over uneven times. */
export function shake(rows,path,{from=0,to=99}={}){
  let v0=null,a0=null,acc=0,jerk=0,at=0,atj=0;
  for(let i=1;i<rows.length;i++){
    const r=rows[i],q=rows[i-1],v=sub(path(r),path(q)).map(x=>x/r.dt);
    if(v0){const h=(r.dt+q.dt)/2,a=sub(v,v0).map(x=>x/h);if(r.t>=from&&r.t<to){if(len(a)>acc){acc=len(a);at=r.t}if(a0&&len(sub(a,a0))/h>jerk){jerk=len(sub(a,a0))/h;atj=r.t}}a0=a}
    v0=v;
  }
  return {acc,jerk,at,atj};
}
/**
 * wobble: by how many pixels his middle (without the rise and fall of the stride) jumps on the screen from one picture to the next, beyond what the same
 * input gives in fine steps. ground: the same for a mark on the ground four metres ahead of the lens.
 * Not measured while the lens hangs at his neck: there a hand's breadth is the whole picture.
 * off: how far he is from that place at all.
 */
export function against(rows,fine,{from=.3}={}){
  const out={wobble:0,ground:0,off:0,way:0,at:0};let last=null,lastG=null;
  rows.forEach((r,i)=>{
    const f=fine[i];if(!f)return; // the last picture may be missing by a rounding of the clock
    const e=sub(project(r,r.mid),project(f,f.mid)),mark=[f.cam[0]+f.look[0]*5,0,f.cam[2]+f.look[2]*5],g=sub(project(r,mark),project(f,mark));
    if(r.t>from&&Math.min(...[r,f].map(q=>Math.hypot(...sub(q.cam,q.mid))))>1.5){if(last){const w=len(sub(e,last));if(w>out.wobble){out.wobble=w;out.at=r.t}out.ground=Math.max(out.ground,len(sub(g,lastG)))}out.off=Math.max(out.off,len(e));out.way=Math.max(out.way,100*Math.hypot(r.x-f.x,r.z-f.z))}
    last=e;lastG=g;
  });
  return out;
}
export const eye=r=>r.cam,hips=r=>r.P[0],head=r=>r.P[1];
