// Four real flights of the city where his feet went into the stone: rough blocks before the first tread, a slope and a ledge after the last. Six starts each, a few centimetres apart.
// No sole more than 5 cm under a tread, no knee that turns its plane by more than 25 degrees from one picture to the next. The ways that do not keep to that yet have a
// ceiling of their own (OPEN), so that they do not get worse again.
import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {buildCity,buildRider} from './support/city-rig.mjs';import {gait,limbs,KEYS} from './support/flight-lab.mjs';import {mulberry32} from '../src/core/rng.js';
const city=await buildCity(),rig=await buildRider(city),{walker:w,hero}=rig,m=hero.motion,watch=limbs(rig),{pose}=hero.body,D=.7071,DEEP=5,PLANE=25;
// The foot of the flight, the way up, treads, depth of a tread, from the foot to the first riser.
const A={at:'(-377.5, -214)',x:-377.5,z:-214,dx:0,dz:1,n:7,tread:.47,up:.1},B={at:'(-434.5, -547)',x:-434.5,z:-547,dx:0,dz:-1,n:8,tread:.34,up:.25},C={at:'(-523, -44.5)',x:-523,z:-44.5,dx:-D,dz:D,n:4,tread:.82,up:.5},E={at:'(-368.5, -218.5)',x:-368.5,z:-218.5,dx:0,dz:1,n:5,tread:.47,up:.6};
const KEEPS=[[A,'up','walk'],[A,'up','jog'],[A,'up','run'],[A,'down','run'],[B,'up','jog'],[C,'down','run'],[C,'down','sprint'],[C,'up','run'],[E,'up','walk'],[E,'up','jog'],[E,'up','run'],[E,'up','sprint']];
// cm, degrees: what is still open there.
const OPEN=[[A,'up','sprint',9,25],[A,'down','sprint',11,25],[B,'up','run',5,30],[B,'up','sprint',24,25],[C,'up','sprint',8,25],[E,'down','run',16,25],[E,'down','sprint',16,25]];
pose.rest();pose.refresh?.();const sole={},a=new Vector3();
for(const s of ['L','R']){const F=pose.P(s+'_Foot').clone(),T=pose.P(s+'_Toe0').clone(),back=pose.Q(s+'_Foot').clone().invert(),d=T.clone().sub(F).setY(0).normalize();
  sole[s]=[new Vector3().copy(F).addScaledVector(d,-.055).setY(0).sub(F).applyQuaternion(back),new Vector3(T.x,0,T.z).sub(F).applyQuaternion(back),T.clone().addScaledVector(d,.068).setY(0).sub(T).applyQuaternion(pose.Q(s+'_Toe0').clone().invert())]}
const city_=p=>{const c=Math.cos(m.yaw),s=Math.sin(m.yaw),k=m.scale;return new Vector3(m.x+k*(p.x*c+p.z*s),m.y+k*p.y,m.z+k*(p.z*c-p.x*s))},ground=(x,z)=>w._groundYAt(x,z);
/** How far the sole of this foot is in the stone, cm. An edge that it only touches with its side does not count. */
function deep(s){
  const Q=pose.Q(s+'_Foot'),F=pose.P(s+'_Foot'),[h,b,t]=[city_(a.copy(sole[s][0]).applyQuaternion(Q).add(F)),city_(a.copy(sole[s][1]).applyQuaternion(Q).add(F)),city_(a.copy(sole[s][2]).applyQuaternion(pose.Q(s+'_Toe0')).add(pose.P(s+'_Toe0')))],ex=(t.x-h.x)*.06,ez=(t.z-h.z)*.06;let most=0;
  for(const [p,q,l] of [[h,b,6],[b,t,3]])for(let j=0;j<=l;j++){const x=p.x+(q.x-p.x)*j/l,y=p.y+(q.y-p.y)*j/l,z=p.z+(q.z-p.z)*j/l;most=Math.max(most,100*(Math.min(ground(x,z),ground(x+ex,z+ez),ground(x-ex,z-ez))-y))}
  return most;
}
function go(f,way,g,off,see){
  for(const k of KEYS)rig.up(k);w.touchMove=null;m.stand.rand=mulberry32(1);w.isCrouching=false;hero.gesture=m.gesture=null;hero.face=null;hero.waits=99;m.time=0;m.phase=.61;hero.horse.state='none';hero.breath=1;hero.winded=false;const sx=way==='down'?-1:1,l=way==='down'?(f.n-1)*f.tread+1.7+off+f.up:f.up-2.4-off,X=f.x+f.dx*l,Z=f.z+f.dz*l;
  w.enterAt(X,Z,Math.atan2(-f.dx*sx,-f.dz*sx),-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);assert(Math.hypot(w.worldPos.x-X,w.worldPos.z-Z)<.25,'no place to stand');
  watch.clear();const todo=gait(g,.4),held=new Set(),o={deep:0,at:0};let t=0,lo=1e9,hi=-1e9,ended=false;
  while(t<3.4){
    while(todo.length&&t>=todo[0][0]-1e-6){const want=todo.shift()[1].split(' ').filter(Boolean);for(const h of [...held])if(!want.includes(h)){rig.up(h);held.delete(h)}for(const h of want)if(!held.has(h)){rig.down(h);held.add(h)}}
    if(!ended&&t>=2.4){ended=true;todo.length=0;for(const h of held)rig.up(h);held.clear()}
    hero.looked=0;w.update(1/60);t+=1/60;if(t<.35){watch.clear();continue}
    see?.();lo=Math.min(lo,w._feetY);hi=Math.max(hi,w._feetY);for(const s of ['L','R']){const d=deep(s);if(d>o.deep){o.deep=d;o.at=t}}
  }
  for(const k of KEYS)rig.up(k);o.climb=hi-lo;o.plane=watch.seen.plane??0;return o;
}
function sees([f,way,g],cm,degrees){
  const bad=[],off=(f.z*.53%1+1)%1*.6;let climbed=0;go(f,way,g,off); // once for nothing: the first run would hang on the way before it
  for(let i=0;i<6;i++){const o=go(f,way,g,off+i*.065);climbed+=o.climb>.35;if(o.deep>cm)bad.push(`start ${i}: a sole ${o.deep.toFixed(1)} cm in the stone at ${o.at.toFixed(2)} s`);if(o.plane>degrees)bad.push(`start ${i}: the knee turns by ${o.plane.toFixed(0)} degrees in a picture`)}
  assert(climbed>=5,`only ${climbed} of 6 starts went over the flight`);assert.deepEqual(bad,[]);
}
for(const k of KEEPS)test(`${k[0].at}, ${k[1]} at a ${k[2]}: his feet stay on the stone`,()=>sees(k,DEEP,PLANE));
for(const k of OPEN)test(`${k[0].at}, ${k[1]} at a ${k[2]}, still open: no worse than ${k[3]} cm and ${k[4]} degrees`,()=>sees(k,k[3],k[4]));
// At (-377.5, -214) the ground rises to a rough stone edge as high as a step and a half. He took off for it from a stride away, threw the foot up as high as his hips and sank onto it.
/** The first foot over that edge: how high its sole goes over the stone there, and how high his hips are over it when it takes his weight. Metres. */
function over(g,off){
  const f=A,EDGE=-.87,o={foot:null,high:-9,hips:null};
  go(f,'up',g,off,()=>{
    const soles=['L','R'].map(s=>{const Q=pose.Q(s+'_Foot'),F=pose.P(s+'_Foot');return [city_(a.copy(sole[s][0]).applyQuaternion(Q).add(F)),city_(a.copy(sole[s][1]).applyQuaternion(Q).add(F)),city_(a.copy(sole[s][2]).applyQuaternion(pose.Q(s+'_Toe0')).add(pose.P(s+'_Toe0')))]}),along=p=>(p.x-f.x)*f.dx+(p.z-f.z)*f.dz;
    if(o.foot===null){const i=soles.findIndex(q=>along(q[1])>EDGE);if(i<0)return;o.foot=i}if(o.hips!==null)return;
    const q=soles[o.foot];let top=-1e9;for(let i=-1;i<=3;i++)top=Math.max(top,ground(q[1].x+f.dx*i*.06,q[1].z+f.dz*i*.06));o.high=Math.max(o.high,Math.min(q[0].y,q[1].y,q[2].y)-top);
    if(m.feet[o.foot].mode==='lock')o.hips=city_(pose.P('Pelvis')).y-city_(pose.P(['L','R'][o.foot]+'_Foot')).y;
  });
  return o;
}
for(const [g,high] of [['jog',.10],['run',.10],['sprint',.16]])test(`${A.at}, up at a ${g}: over the edge before the first tread he takes a step, the foot no more than a hand's breadth over the stone`,()=>{
  const bad=[];over(g,0);for(let i=0;i<16;i++){const o=over(g,i*.0375);if(o.high>high)bad.push(`start ${i}: the sole ${(100*o.high).toFixed(0)} cm over the stone`);if(!(o.hips>.22))bad.push(`start ${i}: his hips ${(100*o.hips).toFixed(0)} cm over the foot`)}
  assert.deepEqual(bad,[]);
});
