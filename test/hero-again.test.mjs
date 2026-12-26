// What went well the first time has to go well the second time: hands at a wall after a jump, a jump right after a jump, a climb out of a crouch, a gesture on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab} from './support/climb-lab.mjs';
const {rig,w,hero,build,place}=await climbLab(),m=hero.motion,p=m.pose,KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft','Space','KeyC'],HANDS=['L_Hand','R_Hand'];
const up=()=>KEYS.forEach(k=>rig.up(k)),run=(n,each)=>{for(let i=0;i<n;i++){w.update(1/60);each?.(i)}},cm=x=>(100*x).toFixed(0)+' cm';
const jump=()=>{rig.down('Space');run(3);rig.up('Space')},hands=()=>HANDS.map(n=>p.P(n).clone());
/** The farthest a hand goes in one picture, seen from him, while f plays n pictures. */
const farthest=(n,each)=>{let last=hands(),most=0;run(n,i=>{const now=hands();now.forEach((h,j)=>most=Math.max(most,h.distanceTo(last[j])));last=now;each?.(i)});return most};
const WALL=[0,8.5,6,.4,3,'wall'];
/** He goes at the wall until his hands are on it. */
const meets=keys=>{for(const k of keys)rig.down(k);for(let i=0;i<500;i++){w.update(1/60);if(m.jolt.ready?.meets?.met>=0)return true}return false};

test('his hands meet a wall after a jump as they did before it',()=>{
  const met=[];for(const jumps of [0,1,2]){up();build([]);place();run(60);for(let i=0;i<jumps;i++){jump();run(120)}build([WALL]);run(30);met.push( // no place() after the jump: put somewhere else he forgets it
      meets(['KeyW','ShiftLeft']))}
  up();assert.deepEqual(met,[true,true,true],'hands on the wall before a jump, after one, after two');
});
test('up from the ground he rises before he strides out, after a jump too',()=>{
  const fast=[];for(const jumps of [0,1]){up();build([]);place();m.air=0;run(60);if(jumps){jump();run(120)}hero.play('pickup');run(73);const low=p.P('Pelvis').y;rig.down('KeyW');run(24);fast.push(m.speed);assert(low<.80,`he is not down: hips at ${low.toFixed(2)} m`);up();hero.gesture=null;run(60)}
  assert(Math.abs(fast[1]-fast[0])<.25,`after .4 s he goes ${fast[0].toFixed(2)} m/s, and ${fast[1].toFixed(2)} if he has jumped before`);
});
test('Space again as soon as he is down: no hand is thrown to its new place',()=>{
  let worst=[0,''];for(const [name,keys] of [['standing',[]],['jogging',['KeyW']],['running',['KeyW','ShiftLeft']]])for(const wait of [0,3,6,10,15,21])for(const more of [0,13]){
    up();build([]);place();run(40);for(const k of keys)rig.down(k);run(80+more);jump();for(let i=0;i<90&&!w._isGrounded;i++)run(1);run(wait);rig.down('Space');const d=farthest(10,i=>{if(i===2)rig.up('Space')});if(d>worst[0])worst=[d,`${name}, ${wait} pictures after the landing`]}
  up();assert(worst[0]<.22,`${worst[1]}: a hand goes ${cm(worst[0])} in one picture`);
});
test('turned away from a wall his hands let go of it, they are not gone from it',()=>{
  let worst=[0,''];for(const [name,keys] of [['running',['KeyW','ShiftLeft']],['jogging',['KeyW']]])for(const to of ['KeyD','KeyA','KeyS'])for(const wait of [1,6,14,24]){
    up();build([WALL]);place();m.air=0;run(30);assert(meets(keys),`${name}: no hand on the wall`);run(wait);rig.up('KeyW');rig.down(to);const d=farthest(80);if(d>worst[0])worst=[d,`${name}, ${to} ${wait} pictures after he met it`]}
  up();assert(worst[0]<.16,`${worst[1]}: a hand goes ${cm(worst[0])} in one picture`);
});
test('out of a crouch up onto a block: at the end his hips do not drop',()=>{
  let worst=[0,''];for(const high of [.45,.7,1.0,1.5])for(const holds of [false,true]){
    up();w.isCrouching=false;build([[0,1.6,3,1,high,'wall']]);place();run(30);rig.down('KeyC');run(40);assert(m.crouch>.8,'he does not crouch');if(!holds)rig.up('KeyC');rig.down('Space');let last=null,climbs=false;
    run(200,i=>{if(i===2){rig.up('Space');rig.up('KeyC')}climbs||=!!hero.vault;const y=m.y+m.scale*p.P('Pelvis').y;if(last!==null){const d=Math.abs(y-last);if(d>worst[0])worst=[d,`block of ${high} m, picture ${i}`]}last=y});
    assert(climbs&&w._feetY>high-.05,`block of ${high} m: he does not get up`)}
  up();w.isCrouching=false;assert(worst[0]<.09,`${worst[1]}: his hips go ${cm(worst[0])} in one picture`);
});
test('a greeting on the way does not slow him when he walks crouched',()=>{
  const go=what=>{up();w.isCrouching=false;build([]);place();m.air=0;run(40);rig.down('KeyC');run(2);rig.up('KeyC');run(40);rig.down('KeyW');run(80);const before=m.speed;if(what)hero.play(what);let least=9;run(60,()=>least=Math.min(least,m.speed));return [before,least,m.crouch]};
  for(const what of ['wave','shade','pay']){const [before,least,crouch]=go(what);assert(crouch>.8,'he does not crouch');assert(least>before-.12,`${what}: from ${before.toFixed(2)} down to ${least.toFixed(2)} m/s`)}
  up();w.isCrouching=false;
});
