// The real hero, with his real controls, among people of the town: he meets
// them (he does not steer round everybody), it costs him some speed, and he is
// through in time, in the open, in a lane and against a wall.
import test from 'node:test';import assert from 'node:assert/strict';
import {feelRig} from './support/feel.mjs';
import {sexOf} from './support/folk-rig.mjs';
import {createTownLife,streetNet} from '../src/living/folk-life.js';
import {emit} from '../src/game/bus.js';

const rig=await feelRig(),{walker:w,hero}=rig,world=w.collisionWorld,men=await sexOf('men'),women=await sexOf('women');
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men,women},part:n=>({n}),thing:n=>({n})};
const net=streetNet([{id:'far',width:3,weight:0,pts:[[900,900],[960,900]]}]),X=-1500;let now=null,lane=0;const told=[];
world.addDynamicProvider(()=>now?now.colliders():[]);world.addDynamicProvider(()=>lane?[-1,1].map(s=>({kind:'obb',cx:X+s*(lane+.5),cz:-1906,halfW:.5,halfD:2.4,cosR:1,sinR:0,minY:-1,maxY:4,tag:'wall',isPassable:null,blocksCamera:false})):[]);
const place={};
function meet(people,{keys=['KeyW'],side=0,seconds=5,half=0,each}={}){
  for(const k of ['KeyW','ShiftLeft','AltLeft'])rig.up(k);rig.land(()=>0);w.enterAt(X+side,-1900,0,-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;told.length=0;lane=0;
  const eye=()=>{const p=hero.presence;return Object.assign(place,p,{wish:w.wish})};
  now=createTownLife(folk,{net,posts:people.map((m,i)=>({x:X+m.x,z:-1906+m.z,when:'rest',sure:true,people:[{x:X+m.x,z:-1906+m.z,yaw:m.yaw??0,act:m.act??'idle',sit:m.act==='sit',who:{sex:'men',dress:'tunic',seed:5+i}}]})),collision:world,ground:()=>0,hour:()=>11,player:eye,camera:()=>({x:0,z:-1}),bump:e=>{told.push(e.force);emit('bump',e)}});
  const step=()=>{w.update(1/60);now.update(1/60)};for(let i=0;i<40;i++)step();assert.equal(now.people.length,people.length);lane=half;
  for(const k of keys)rig.down(k);const v=[];let through=Infinity;
  for(let i=0;i<seconds*60;i++){step();v.push(Math.hypot(w.velocity.x,w.velocity.z));if(through===Infinity&&w.worldPos.z<-1909.2)through=i/60;each?.(i/60,now.people)}
  for(const k of keys)rig.up(k);return {v,through,people:now.people};
}
test('he walks into somebody who stands in his way, loses some speed and gets past',()=>{
  for(const [keys,force,least] of [[['KeyW'],'walk',.25],[['KeyW','ShiftLeft'],'run',.4]]){
    let tilt=0;const free=meet([],{keys}).through,r=meet([{x:.05,z:0}],{keys,each:()=>{tilt=Math.max(tilt,Math.abs(hero.motion.jolt.t))}}),after=r.v.slice(60),top=Math.max(...r.v),low=Math.min(...after);
    assert.ok(told.includes(force),`he met him: ${told}`);assert.ok(low<top*(1-least),`${force}: ${top.toFixed(1)} down to ${low.toFixed(1)} m/s`);assert.ok(r.v.at(-1)>top*.9,'and is at his pace again');
    assert.ok(tilt>.02&&tilt<.3,'his trunk feels it: '+tilt.toFixed(3));assert.ok(r.through<free+1.3,`through after ${r.through}, alone ${free}`);
  }
});
test('nobody holds him up in a lane, whatever they do there and however he goes',()=>{
  for(const half of [.5,.7,1.0])for(const act of ['idle','talk','sit','pound'])for(const keys of [['KeyW'],['KeyW','ShiftLeft'],['KeyW','AltLeft']]){
    const r=meet([{x:0,z:0,act},{x:.1,z:1.6,act:'idle'}],{keys,half,seconds:9});assert.ok(r.through<9,`${act} in ${2*half} m, ${keys}`);
    for(const p of r.people)assert.ok(Math.abs(p.x-X)<Math.max(.06+.1,half-.22),'in the wall: '+(p.x-X).toFixed(2));
  }
});
