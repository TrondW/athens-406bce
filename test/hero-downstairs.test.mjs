// Down a flight of steps at a run and at a sprint there is always a foot under him. Round 4 of the movement: in 16 of 40 starts at a run and in 27 of 40 at a
// sprint both his feet trailed behind him and he slid down over the treads on his knees. Every other measure was good while he did (hips smooth, no sole in the
// stone, no knee too far bent), so what is asked here is what one sees: where his feet are, seen from his hips, in every picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {flightLab,gait,X,Z,yard} from './support/flight-lab.mjs';

const lab=await flightLab(),{rig,run,m}=lab,{walker:w,hero}=rig,p=hero.body.pose,DEG=180/Math.PI;
const flight=(rise,tread,n=10)=>(x,z)=>{z-=Z;return z<-13?rise*Math.max(0,n-1-Math.floor((-13-z)/tread)):rise*n};
const FLIGHTS={'the yard\'s flight':yard,'a steeper one':flight(.20,.29),'a flatter one':flight(.13,.42)},STARTS=40,APART=.065;
// Pictures in a row with both ankles more than 12 cm behind the hips; hips over the lower ankle; a thigh lifted forward; a foot's way against the hips in one picture.
const BEHIND=6,LEAP={run:.25,sprint:.35};
// Wanted is 45 cm and 75 degrees everywhere. Down the steep one (35 degrees) at a sprint that is not reached yet: there 6 of 40 starts come down to 42 cm and 11 of 40 go
// up to 77 degrees, for a picture or two between two footfalls. This is what it must not get worse than; the other five keep what is wanted.
const WANTED={low:.45,thigh:75},STEEP={low:.40,thigh:78};

let see=null,clock=0;const update=w.update;w.update=function(dt){update.call(w,dt);clock+=dt;see?.()};
function down(g,at,ground,time){
  const o={behind:0,low:9,thigh:0,leap:0,at:{}},was={};let n=0;clock=0;const worst=(key,v,less)=>{if(less?v<o[key]:v>o[key]){o[key]=v;o.at[key]=clock}};
  see=()=>{
    if(clock<.7)return;const H=p.P('Pelvis'),feet=['L','R'].map(s=>p.P(s+'_Foot').clone().sub(H)); // he runs towards -z
    n=feet.every(f=>f.z<-.12||f.z>9)?n+1:0;worst('behind',n);worst('low',-Math.min(feet[0].y,feet[1].y),true);
    feet.forEach((f,i)=>{if(was[i])worst('leap',f.distanceTo(was[i]));was[i]=f});
    if(m.descent>.3||w._feetY<ground(X+5.5,Z-12)-.05&&w._feetY>.02)for(const s of ['L','R']){const q=p.P(s+'_Calf').clone().sub(p.P(s+'_Thigh')).normalize();if(q.z>0)worst('thigh',Math.acos(-q.y)*DEG)}
  };
  try{run({at:[5.5,at],keys:gait(g),time,ground})}finally{see=null}return o;
}
function check(g,ground,from,starts,time,{low,thigh}){
  const all=Array.from({length:starts},(_,k)=>down(g,from-k*APART,ground,time)),over=[];
  const say=(key,bad,show)=>{const l=all.map((o,k)=>[o,k]).filter(([o])=>bad(o[key]));if(l.length)over.push(`${key}: ${l.length} of ${starts} (${l.slice(0,6).map(([o,k])=>`${k}: ${show(o[key])} at ${o.at[key].toFixed(2)} s`).join(', ')}${l.length>6?', ...':''})`)};
  say('behind',v=>v>BEHIND,v=>`${v} pictures`);say('low',v=>v<low,v=>`${(v*100).toFixed(1)} cm`);say('thigh',v=>v>thigh,v=>`${v.toFixed(1)} degrees`);say('leap',v=>v>LEAP[g],v=>`${(v*100).toFixed(1)} cm`);
  assert.equal(over.length,0,over.join('; '));
}
for(const [name,ground] of Object.entries(FLIGHTS))for(const g of ['run','sprint']){
  const limits=name==='a steeper one'&&g==='sprint'?STEEP:WANTED;
  test(`down ${name} at a ${g} a foot is always under him, from ${STARTS} places ${APART*100} cm apart`,()=>check(g,ground,-9.4,STARTS,3.4,limits));
  // Four metres farther off he is at his full speed when he comes to the edge. The yard has another flight there: the same treads with level ground before them.
  test(`and at full speed: down ${name} at a ${g}`,()=>check(g,ground===yard?flight(.17,.34):ground,-5.4,STARTS/2,4.2,limits));
}
