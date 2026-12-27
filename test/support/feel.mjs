// What the hands and eyes feel, as numbers: how far a sole moves while it
// carries him, what each stair does to the camera, how long a start and a stop
// take. The drawn skeleton is measured, not the plan behind it.
import {Vector3} from 'three';
import {AthensCollisionWorld} from '../../src/core/collision_world.js';
import {buildRider} from './city-rig.mjs';

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export async function feelRig(){
  let land=()=>0;
  const rig=await buildRider({world:new AthensCollisionWorld(),floor:(x,z)=>land(x,z)}),{hero}=rig,{pose}=hero.body;
  // Two points of the sole on the foot bone, and the tips of the toes on the toe bone, taken from the standing body.
  pose.rest();pose.refresh?.();const sole={};
  for(const s of ['L','R']){
    const A=pose.P(s+'_Foot').clone(),B=pose.P(s+'_Toe0').clone(),inv=pose.Q(s+'_Foot').clone().invert(),d=B.clone().sub(A).setY(0).normalize();
    sole[s]={ball:new Vector3(B.x,0,B.z).sub(A).applyQuaternion(inv),heel:A.clone().addScaledVector(d,-.055).setY(0).sub(A).applyQuaternion(inv),
      tip:B.clone().addScaledVector(d,.068).setY(0).sub(B).applyQuaternion(pose.Q(s+'_Toe0').clone().invert())};
  }
  const world=(p,m)=>{const c=Math.cos(m.yaw),s=Math.sin(m.yaw),k=m.scale;return new Vector3(m.x+k*(p.x*c+p.z*s),m.y+k*p.y,m.z+k*(p.z*c-p.x*s))};
  rig.soles=()=>['L','R'].map(s=>{const Q=pose.Q(s+'_Foot'),A=pose.P(s+'_Foot');return {ball:world(sole[s].ball.clone().applyQuaternion(Q).add(A),hero.motion),heel:world(sole[s].heel.clone().applyQuaternion(Q).add(A),hero.motion),
    tip:world(sole[s].tip.clone().applyQuaternion(pose.Q(s+'_Toe0')).add(pose.P(s+'_Toe0')),hero.motion)}});
  rig.World=AthensCollisionWorld;rig.land=f=>{land=f};return rig;
}
const codes={walk:['KeyW','AltLeft'],jog:['KeyW'],run:['KeyW','ShiftLeft']};
/**
 * act: 'walk' | 'jog' | 'run'. land: height(x,z). turn: radians a second of the
 * view. Goes for `time` seconds, lets go, and watches `rest` seconds more.
 */
export function measure(rig,act,{fps=60,land=()=>0,time=7,rest=1.6,turn=0,yaw=0,spin=0,eyes=false,keys=codes[act]??[]}={}){
  const {walker:w,hero,engine}=rig,dt=1/fps,X=-1500,Z=-1900,m=hero.motion;rig.land(land);
  for(const c of ['KeyW','ShiftLeft','AltLeft'])rig.up(c);hero.horse.state='none';w.enterAt(X,Z,yaw,-.1);if(eyes)w.eyeBody='full';w.setThirdPerson(!eyes,{asked:true});hero.camera.reset();hero.looked=9;w._shiftAt=-1e9;w._altAt=-1e9;
  for(let i=0;i<fps*1.2;i++)w.update(dt);
  const rows=[],planted=[null,null];let hover=0,slide=0,where=null,lift=null,t=0;
  const step=(phase)=>{
    if(turn)w.yaw+=turn*dt;w.update(dt);t+=dt;const v=Math.hypot(w.velocity.x,w.velocity.z),soles=rig.soles();
    m.feet.forEach((f,i)=>{
      const down=f.mode==='lock'&&!(m.air>.02);if(!down){planted[i]=null;if(lift===null)lift=t;return}
      const s=soles[i],k=(f.pitch??0)<=0?'ball':'heel',was=planted[i];
      // Down a flight the sole may still be on its way to the tread. It stands once it is there; how long it takes counts too.
      if(!was&&s[k].y-Math.max(f.P.y,land(s[k].x,s[k].z))>.015){hover=Math.max(hover,f.late=(f.late??0)+dt);return}f.late=0;
      // The same point carried him in the last frame too: how far has it come since it was set down?
      if(!was||was.k!==k)planted[i]={k,x:s[k].x,z:s[k].z};
      else{const d=Math.hypot(s[k].x-was.x,s[k].z-was.z);if(d>slide){slide=d;where=`${phase} ${k} ${f.side} at ${t.toFixed(2)} s, short ${(f.short*100).toFixed(1)}`}}
    });
    const c=engine.camera.position,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(0,0);
    rows.push({t,phase,v,x:w.worldPos.x,z:w.worldPos.z,y:w._feetY,cx:c.x-lx,cy:c.y,cz:c.z-lz,hip:m.y+m.scale*hero.body.pose.P('Pelvis').y,yaw:m.yaw,stage:m.feet.map(f=>f.mode).join()});
  };
  if(spin){hero.face=m.yaw+spin;for(let i=0;i<fps*time;i++)step('turn')}
  else{for(const c of keys)rig.down(c);for(let i=0;i<fps*time;i++)step('go');for(const c of keys)rig.up(c)}
  for(let i=0;i<fps*rest;i++)step('stop');
  const go=rows.filter(r=>r.phase!=='stop'),stop=rows.filter(r=>r.phase==='stop'),top=Math.max(...go.map(r=>r.v)),even=go.slice(Math.round(fps*5)); // by then the lens, too, is over the edge of the stairs
  const out={act,fps,top,slide:slide*100,hover,where,lift,to90:go.find(r=>r.v>=.9*top)?.t??0};
  const halt=stop.findIndex(r=>r.v<.03);out.stopTime=halt<0?null:(halt+1)*dt;if(stop.length){const a=stop[0],b=stop.at(-1);out.stopWay=Math.hypot(b.x-a.x,b.z-a.z);const last=stop.findLastIndex(r=>/step|swing/.test(r.stage));out.settled=(last+1)*dt}
  // Up and down movement that is not the way itself: distance from a line fitted over a third of a second.
  const ripple=k=>{const n=Math.round(fps*.3);let most=0;for(let i=n;i<even.length-n;i++){const mean=(even[i-n][k]+even[i+n][k])/2,mid=even[i][k];most=Math.max(most,Math.abs(mid-mean))}return most*100};
  // Change of vertical speed from frame to frame, as acceleration in m/s2.
  const jerk=k=>{let most=0;for(let i=1;i<even.length-1;i++)most=Math.max(most,Math.abs(even[i+1][k]-2*even[i][k]+even[i-1][k])/dt/dt);return most};
  if(even.length>fps){out.camRipple=ripple('cy');out.camJerk=jerk('cy');out.feetRipple=ripple('y');out.hipRipple=ripple('hip');out.hipJerk=jerk('hip');out.camSpeed=Math.max(...even.slice(1).map((r,i)=>Math.abs(r.cy-even[i].cy)/dt))}
  if(spin)out.turned=wrap(rows.at(-1).yaw-rows[0].yaw),out.turnTime=rows.find(r=>Math.abs(wrap(r.yaw-rows.at(-1).yaw))<.03)?.t;
  out.rows=rows;return out;
}
/** Stairs along -z (the way he faces at yaw 0), rising by `rise` every `tread` metres, or falling. */
export const stairs=(rise=.17,tread=.34,Z=-1900,from=1.5,n=90)=>(x,z)=>{const s=Z-z-from;return rise*Math.max(0,Math.min(n,Math.ceil(s/tread)))};
export const slope=(g,Z=-1900,from=3)=>(x,z)=>g*Math.max(0,Z-z-from);
