// Sent to and fro, and tapped round from a stand: his head does not whip. It leads, his chest comes after it, and his hips answer the key as soon as ever.
import test from 'node:test';import assert from 'node:assert/strict';
import {Quaternion,Vector3} from 'three';
import {flightLab} from './support/flight-lab.mjs';
const lab=await flightLab(),{rig,m}=lab,w=rig.walker,{pose}=rig.hero.body,D=180/Math.PI,q=new Quaternion(),r=new Quaternion(),v=new Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const zigzag=S=>[[.5,'KeyW'+S],[2,'KeyD'+S],[2.25,'KeyA'+S],[2.5,'KeyD'+S],[2.75,'KeyA'+S],[3,'KeyS'+S],[3.25,'KeyW'+S],[3.5,'KeyS'+S],[3.75,'']];
const WAYS={'a zigzag at a jog':[zigzag(''),4.8],'a zigzag at a run':[zigzag(' ShiftLeft'),4.8],'taps from a stand':[[[.5,'KeyW'],[.6,''],[.9,'KeyW'],[1,''],[1.3,'KeyD'],[1.4,''],[1.7,'KeyS'],[1.85,''],[2.1,'KeyW'],[2.2,''],[2.5,'KeyA'],[2.65,'']],3.8],'one tap right about':[[[.5,'KeyW'],[.6,''],[1.6,'KeyS'],[1.75,'']],3]};
/** Which way a part of him looks, in the world. */
const looks=n=>{const b=pose.list[pose.at[n]];v.set(0,0,1).applyQuaternion(q.copy(b.Q).multiply(r.copy(b.Q0).invert()));return m.yaw+Math.atan2(v.x,v.z)};
let rows=[];const went=w.update;w.update=function(dt){const o=went.call(w,dt);rows.push({head:looks('Head'),chest:looks('Spine2'),hips:looks('Pelvis')});return o};
for(const name in WAYS)test(`${name}: head and chest turn no faster than a man's`,()=>{
  const [keys,time]=WAYS[name],late=[];let head=0,chest=0;
  for(let k=0;k<6;k++){
    rows=[];lab.run({at:[30,0],keys:keys.map(([t,x])=>[t<=.5?t:t+k*.04,x]),time:time+k*.04,ground:()=>0,dice:k+1});
    for(let i=30;i<rows.length;i++){head=Math.max(head,Math.abs(wrap(rows[i].head-rows[i-1].head))*D*60);chest=Math.max(chest,Math.abs(wrap(rows[i].chest-rows[i-1].chest))*D*60)}
    // The first key from the side: how many pictures until his hips turn by a degree more than they did anyway.
    const i=Math.round((keys.find(([t,x])=>t>1.2&&x)[0]+k*.04)*60),was=wrap(rows[i-1].hips-rows[i-2].hips);let n=0;while(n<20&&Math.abs(wrap(rows[i+n].hips-rows[i-1].hips)-was*(n+1))*D<1)n++;late.push(n+1);
  }
  assert(head<500,`the head turns with ${head.toFixed(0)} degrees a second`);assert(chest<450,`the chest turns with ${chest.toFixed(0)} degrees a second`);
  assert(Math.max(...late)<=4,`his hips answer after ${late} pictures`);
});
test('put down somewhere else he looks where he stands, and does not first turn his head there',()=>{
  for(const yaw of [2.8,-1.5,1.2]){m.place(5,0,5,yaw,()=>0);for(let i=0;i<6;i++){m.update(1/60,{x:5,y:0,z:5,vx:0,vz:0,vy:0,yaw,grounded:true,ground:()=>0,look:[0,0],grade:0});for(const n of ['Head','Spine2'])assert(Math.abs(wrap(looks(n)-m.yaw))*D<25,`${n}, picture ${i}: ${(wrap(looks(n)-m.yaw)*D).toFixed(0)} degrees off`)}}
});
