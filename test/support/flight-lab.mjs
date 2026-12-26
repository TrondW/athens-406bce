// A yard with a flight up, a landing and a flight down, and what his limbs do on it: the ground of the studio (tools/hero-stage-page.js),
// the keys of a player, the drawn skeleton measured in every picture.
import {Vector3} from 'three';
import {feelRig} from './feel.mjs';
import {mulberry32} from '../../src/core/rng.js';

export const RISE=.17,TREAD=.34,FLIGHT=10,X=-1500,Z=-1900,KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'];
/** x 4 to 7: up from z=-6, a landing from -9.4 to -13, down again. Elsewhere level ground. */
export const yard=(x,z)=>{x-=X;z-=Z;return x>4&&x<7&&z<-6?z<-13?RISE*Math.max(0,FLIGHT-1-Math.floor((-13-z)/TREAD)):RISE*Math.min(FLIGHT,1+Math.floor((-6-z)/TREAD)):0};
const D=180/Math.PI,a=new Vector3(),b=new Vector3(),c=new Vector3(),up=new Vector3();
/** Keys of a gait from t on. Whoever sprints presses Shift twice. */
export const gait=(g,t=.5,way='KeyW')=>g==='sprint'?[[t,way+' ShiftLeft'],[t+.07,way],[t+.14,way+' ShiftLeft']]:[[t,way+({walk:' AltLeft',run:' ShiftLeft'}[g]??'')]];

/** Watches knees and elbows of a rig while it goes: everything that calls walker.update() is seen. */
export function limbs({walker,hero}){
  const {pose}=hero.body,m=hero.motion,o={},old={},update=walker.update.bind(walker);let dt=1/60;
  const clear=()=>{Object.assign(o,{knee:0,plane:0,elbow:0,wrong:0,at:{}});for(const k in old)delete old[k]},most=(k,v)=>{if(v>o[k]){o[k]=v;o.at[k]=m.time}};
  walker.update=d=>{
    update(d);dt=d;if(!hero.body.root.visible)return;
    for(const s of ['L','R']){
      a.copy(pose.P(s+'_Calf')).sub(pose.P(s+'_Thigh')).normalize();b.copy(pose.P(s+'_Foot')).sub(pose.P(s+'_Calf')).normalize();const bent=a.angleTo(b)*D;most('knee',bent);
      // The plane of the knee, seen from his hips; a leg that is nearly straight has none.
      if(bent>15){c.crossVectors(a,b).normalize();if(old[s])most('plane',c.angleTo(old[s])*D/Math.max(1,dt*60));old[s]=(old[s]??new Vector3()).copy(c)}else old[s]=null;
      a.copy(pose.P(s+'_Forearm')).sub(pose.P(s+'_UpperArm')).normalize();b.copy(pose.P(s+'_Hand')).sub(pose.P(s+'_Forearm')).normalize();const arm=a.angleTo(b)*D;most('elbow',arm);
      // Bent the wrong way: the forearm of an arm that hangs points back behind the line of the upper arm.
      up.copy(pose.P('Neck')).sub(pose.P('Pelvis')).normalize();if(arm>6&&a.dot(up)<-.6){c.set(0,0,1).addScaledVector(a,-a.z).normalize();most('wrong',-Math.asin(Math.max(-1,Math.min(1,b.dot(c))))*D)}
    }
  };
  clear();return {seen:o,clear};
}
export async function flightLab(){
  const rig=await feelRig(),{walker:w,hero}=rig,m=hero.motion,watch=limbs(rig),{pose}=hero.body;let land=yard,put=[];
  // The soles as the gait puts them. Later in the picture the sandals lay his toes down on their own sole (hero-sandals.js, droop): the end of the toe bone is then
  // up to 1.4 cm under the floor he stands on, and that is a matter of the gear, not of a step that went into a tread.
  const went=m.update;m.update=function(...q){const r=went.apply(this,q);put=rig.soles();return r};
  const world=p=>{const co=Math.cos(m.yaw),s=Math.sin(m.yaw),k=m.scale;return [m.x+k*(p.x*co+p.z*s),m.y+k*p.y,m.z+k*(p.z*co-p.x*s)]};
  /**
   * at: [x, z] in the yard; keys: [[second, codes or a function], …]; time, from: seconds, and from when on he is watched.
   * → knee, plane (degrees a picture), elbow, wrong; hips: the hardest jolt of the hips, m/s2, half: that of the middle picture;
   *   deep: cm a sole is in the stone, over its length; jump: the fastest way of a foot, m/s
   */
  // dice: when he shifts his weight or a foot while he stands is drawn. Every run begins with the same draw, or it would hang on the runs before it.
  return {rig,m,run({at,keys,time,from=.45,ground=yard,dt=1/60,dice=1}){
    m.stand.rand=mulberry32(dice);
    land=ground;rig.land(land);for(const k of KEYS)rig.up(k);w.touchMove=null;w.isCrouching=false;hero.horse.state='none';hero.breath=1;hero.winded=false;hero.gesture=m.gesture=null;hero.face=null;hero.waits=99;m.time=0;m.phase=.61;m.carry='none';m.load=0;
    w.enterAt(X+at[0],Z+at[1],0,-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);watch.clear();
    const todo=[...keys],held=new Set(),hip=[],feet=[],all=[],o={hips:0,deep:0,jump:0};let t=0;
    while(t<time-1e-6){
      while(todo.length&&t>=todo[0][0]-1e-6){const [,k]=todo.shift();if(typeof k==='function')k(w,hero);else{const want=k.split(' ').filter(Boolean);for(const h of [...held])if(!want.includes(h)){rig.up(h);held.delete(h)}for(const h of want)if(!held.has(h)){rig.down(h);held.add(h)}}}
      hero.looked=0;w.update(dt);t+=dt;hip.push(world(pose.P('Pelvis')));feet.push(['L_Foot','R_Foot'].map(n=>world(pose.P(n))));const n=hip.length;if(t<from){watch.clear();continue}
      if(n>2){const g=Math.hypot(...[0,1,2].map(i=>hip[n-1][i]-2*hip[n-2][i]+hip[n-3][i]))/dt/dt;all.push(g);if(g>o.hips){o.hips=g;o.hipsAt=t}for(const f of [0,1])o.jump=Math.max(o.jump,Math.hypot(...[0,1,2].map(i=>feet[n-1][f][i]-feet[n-2][f][i]))/dt)}
      for(const q of put){
        a.copy(q.tip).sub(q.heel).setY(0).normalize();
        for(const [u,v,k] of [[q.heel,q.ball,6],[q.ball,q.tip,3]])for(let j=0;j<=k;j++)for(const side of [0,.03,-.03]){
          const x=u.x+(v.x-u.x)*j/k+a.z*side,y=u.y+(v.y-u.y)*j/k,z=u.z+(v.z-u.z)*j/k,e=100*(Math.min(land(x,z),land(x+a.x*.012,z+a.z*.012),land(x-a.x*.012,z-a.z*.012))-y);if(e>o.deep){o.deep=e;o.deepAt=t}}
      }
    }
    for(const k of KEYS)rig.up(k);w.isCrouching=false;all.sort((p,q)=>p-q);return {...o,half:all[all.length>>1]??0,...watch.seen,at:{...watch.seen.at}};
  }};
}
export const median=l=>[...l].sort((p,q)=>p-q)[l.length>>1];
