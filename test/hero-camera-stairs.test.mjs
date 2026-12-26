// The lens behind him on the real flights of the city, downwards. A landing edge, a step or a parapet of the flight does not push
// it into his neck: it goes past it or over it. Each flight on three lines, at a jog and at a run, over either shoulder.
import test from 'node:test';import assert from 'node:assert/strict';
import {buildCity,buildRider} from './support/city-rig.mjs';import {gait,KEYS} from './support/flight-lab.mjs';import {ballCast,inStone} from '../src/game/hero-camera.js';
const city=await buildCity(),rig=await buildRider(city),{walker:w,hero}=rig,cam=hero.camera;
// name, foot of the flight, the way up, treads, depth of a tread, from the foot to the first riser
const D=.7071,FLIGHTS=[['theatre, lower',134,111.5,0,-1,8,.41,.15],['theatre, middle',131,99.5,0,-1,8,.37,.3],['theatre, upper',132.5,90.5,-D,D,6,.38,.4],['theatre, top',135.5,81.5,0,-1,4,.63,.15],
  ['brook, west bank',-434.5,-547,0,-1,8,.34,.25],['brook, north bank',-433,-559,0,1,8,.34,.35],['second brook',-233.5,-538,0,1,8,.34,.3],['rock steps',-377.5,-214,0,1,7,.47,.1],['rock steps, short',-368.5,-218.5,0,1,5,.47,.6],['four broad steps',-523,-44.5,-D,D,4,.82,.5],['three broad steps',-571,-202,1,0,3,.8,.4]];
let last=null;const real=cam.update.bind(cam);cam.update=(dt,s)=>{const o=real(dt,s);last={x:o.x,y:o.y,z:o.z,s:{...s}};return o};
/** Nothing but the flight is behind him: a line from above his head, rising with the ground, is free for 2.6 m. */
const open=s=>{const h=s.y+1.6*s.height,bx=Math.sin(s.yaw),bz=Math.cos(s.yaw),far=2.6,up=Math.max(.35,w._groundYAt(s.x+bx*far,s.z+bz*far)-s.y+.65);return ballCast(city.world,[s.x,h+.2,s.z],[s.x+bx*far,Math.max(h+.35,s.y+up),s.z+bz*far],.2)===1};
function down([name,X,Z,dx,dz,n,tread,up],g,off,side){
  for(const k of KEYS)rig.up(k);w.touchMove=null;hero.horse.state='none';hero.breath=1;hero.winded=false;
  const l=(n-1)*tread+1.7+up,x=X+dx*l+dz*off,z=Z+dz*l-dx*off;w.enterAt(x,z,Math.atan2(dx,dz),-.1);w.setThirdPerson(true);cam.reset(true);cam.side=side;cam.sideX.set(side);w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);
  if(Math.hypot(w.worldPos.x-x,w.worldPos.z-z)>.25)return null; // no place to stand
  const todo=[...gait(g,.4)],held=new Set(),r={near:9,stone:0,fast:0,free:0};let t=0,free=0,was=0;
  while(t<4.2){
    while(todo.length&&t>=todo[0][0]-1e-6){const want=todo.shift()[1].split(' ').filter(Boolean);for(const h of [...held])if(!want.includes(h)){rig.up(h);held.delete(h)}for(const h of want)if(!held.has(h)){rig.down(h);held.add(h)}}
    hero.looked=0;w.update(1/60);t+=1/60;const {x,y,z,s}=last,d=Math.hypot(x-s.x,y-s.y-1.6*s.height,z-s.z);
    if(inStone(city.world,[x,y,z],.03))r.stone++;
    free=open(s)&&!cam.inEyes?free+1/60:0;if(t<=.3){was=d;continue}
    if(free>.5){r.free++;if(d<r.near){r.near=d;r.where=`${name}, ${g}, ${off} m aside, ${t.toFixed(2)} s, (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`}r.fast=Math.max(r.fast,Math.abs(d-was)*60)}was=d;
  }
  for(const k of KEYS)rig.up(k);return r;
}
for(const f of FLIGHTS)test(`${f[0]} (${f[1]}, ${f[2]}): the lens keeps its distance on the way down`,()=>{
  let runs=0,free=0;const near=[],stone=[];
  for(const g of ['jog','run'])for(const off of [-1,0,1])for(const side of [1,-1]){const r=down(f,g,off,side);if(!r)continue;runs++;free+=r.free;if(r.near<1.5)near.push(`${r.near.toFixed(2)} m: ${r.where}`);if(r.stone)stone.push(`${r.stone} pictures ${g} ${off}`);assert(r.fast<14,`the lens moves with ${r.fast.toFixed(1)} m/s towards him, ${f[0]} ${g} ${off}`)}
  assert(runs>=6&&free>600,`only ${runs} runs, ${free} pictures with a free view`);
  assert.deepEqual(near,[],'the lens falls into his neck');assert.deepEqual(stone,[],'the lens is in stone');
});
/** Keys on the theatre stair with the mouse at rest, so that the view follows him of its own accord. keys: [[second, codes], ...]; see(lens, he) in every picture. */
function rest(x,z,yaw,keys,time,side,see){
  for(const k of KEYS)rig.up(k);w.touchMove=null;hero.horse.state='none';hero.breath=1;hero.winded=false;hero.looked=99;w.enterAt(x,z,yaw,-.1);w.setThirdPerson(true);cam.reset(true);cam.side=side;cam.sideX.set(side);w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);
  const todo=[...keys],held=new Set();let t=0;
  while(t<time){while(todo.length&&t>=todo[0][0]-1e-6){const want=todo.shift()[1].split(' ').filter(Boolean);for(const h of [...held])if(!want.includes(h)){rig.up(h);held.delete(h)}for(const h of want)if(!held.has(h)){rig.down(h);held.add(h)}}w.update(1/60);t+=1/60;if(t>.35)see(last,last.s,t)}
  for(const k of KEYS)rig.up(k);
}
const WAYS={'up':[102,0,[[.4,'KeyW']],4],'up at a run':[102.4,0,[[.4,'KeyW ShiftLeft']],3.4],'down':[94.9,Math.PI,[[.4,'KeyW']],4],'down at a run':[94.9,Math.PI,[[.4,'KeyW ShiftLeft']],3.4],
  'up, and round and round':[101.5,0,[[.4,'KeyW'],[1.9,'KeyS'],[3.1,'KeyW'],[4.2,'KeyS'],[5.4,'']],7],'down, and round and round':[95.4,Math.PI,[[.4,'KeyW'],[1.6,'KeyS'],[2.8,'KeyW'],[4,'KeyS'],[5.2,'']],7],'down and aside':[95.4,Math.PI,[[.4,'KeyW'],[1.5,'KeyD'],[2.1,'KeyA'],[3.1,'KeyD'],[3.7,'']],6]};
test('theatre stair with the mouse at rest, up, down and turning on it: the lens neither sinks into his neck nor jumps',()=>{
  for(const n in WAYS)for(const x of [129.9,130.5,131])for(const side of [1,-1]){
    const [z,yaw,keys,time]=WAYS[n];let near=9,fast=0,p=null;rest(x,z,yaw,keys,time,side,(l,s)=>{const q=[l.x-s.x,l.y-s.y,l.z-s.z];near=Math.min(near,Math.hypot(q[0],q[1]-1.5*s.height,q[2]));if(p)fast=Math.max(fast,Math.hypot(...q.map((c,i)=>c-p[i]))*60);p=q});
    assert(near>2.6,`${n}, x ${x}: the lens comes to ${near.toFixed(2)} m`);assert(fast<7,`${n}, x ${x}: the lens moves with ${fast.toFixed(1)} m/s against him`);
  }
});
test('he falls off the wall of the stair: the lens jumps before a stone, but not through him',()=>{
  let most=0,run=0,p=null,jumps=0;const [z,yaw,keys,time]=WAYS['down, and round and round'];
  rest(131.8,z,yaw,keys,time,1,(l,s)=>{const q=[l.x-s.x,l.y-s.y,l.z-s.z],v=p?Math.hypot(...q.map((c,i)=>c-p[i]))*60:0;p=q;if(v>14){jumps++;run++}else run=0;most=Math.max(most,run)});
  assert(most<=1,`${most} pictures on end faster than 14 m/s`);assert(jumps<=2,`${jumps} jumps`);
});
