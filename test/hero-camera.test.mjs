import test from 'node:test';
import assert from 'node:assert/strict';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {ballCast,FollowCamera} from '../src/game/hero-camera.js';
import {buildRider} from './support/city-rig.mjs';

const world=new AthensCollisionWorld(),X=-1500,Z=-1900,rig=await buildRider({world,floor:()=>0}),{walker:w,hero,horse,engine}=rig;
// A plinth of a grave, a lane of 1.9 m and a house wall.
world.addOBB({cx:X,cz:Z+2.4,halfW:3,halfD:1.4,rotY:0,minY:-1,maxY:1.8,tag:'monument:grave',blocksCamera:false});
for(const s of [-1,1])world.addOBB({cx:X+60+s*2.95,cz:Z,halfW:2,halfD:12,rotY:0,minY:-1,maxY:5,tag:'house'});
world.addOBB({cx:X+120,cz:Z,halfW:8,halfD:.3,rotY:0,minY:-1,maxY:5,tag:'house'});
const lens=()=>{const c=engine.camera.position,[x,z]=engine.floatingOrigin.worldToLocalXZ(0,0);return [c.x-x,c.y,c.z-z]};
const seen=()=>{const p=w.worldPos,q=lens();return {free:ballCast(world,[p.x,w._feetY+1.6,p.z],q,.05)===1,far:Math.hypot(q[0]-p.x,q[2]-p.z)}};
test('behind a grave plinth the camera swings round to where he is seen whole',()=>{
  w.enterAt(X,Z+.1,0,-.1);w.setThirdPerson(true);hero.looked=9;let turn=0,yaw=w.yaw;
  for(let i=0;i<60*4;i++){w.update(1/60);assert(seen().free,'the stone is between');turn=Math.max(turn,Math.abs(w.yaw-yaw)*60);yaw=w.yaw}
  assert(seen().far>2.2,'far '+seen().far);assert(turn<1.6,'turns '+turn);
});
test('it leaves the view alone while the visitor turns it, and never enters the stone',()=>{
  // He has just been set down there; the visitor turns him back towards the open, the stone behind him.
  w.enterAt(X,Z+.1,0,-.1);w.update(1/60);w.yaw=0;for(let i=0;i<60*3;i++){w.yaw+=.01*Math.sin(i/9);w.update(1/60);assert(seen().free)}
  assert(Math.abs(w.yaw)<.4);
});
test('in a narrow lane it stays between the walls and does not jump',()=>{
  w.enterAt(X+60,Z+8,.0,-.1);rig.down('KeyW');let last=null,most=0;
  for(let i=0;i<60*6;i++){w.update(1/60);if(i<20)continue;const q=lens();assert(seen().free);if(last)most=Math.max(most,Math.hypot(q[0]-last[0],q[2]-last[2]));last=q}
  rig.up('KeyW');assert(most<.12,'step '+most);
});
for(const side of [-1,1])test(`man and led horse against a wall do not share a place (${side})`,()=>{
  horse.state='none';w.enterAt(X+120+side*-5,Z+2.2,side*Math.PI/2*-1,-.1);w.setThirdPerson(true);const yaw=w.yaw;
  horse.put(w.worldPos.x+Math.sin(yaw)*1.2,Z+1.6,yaw+Math.PI,'Korax');horse._take();rig.down('KeyW');let worst=9,sum=0,n=0,wall=9;
  for(let i=0;i<60*5;i++){
    // Pushed against the wall all the way, then he stands.
    w.yaw=i<150?yaw*.72:yaw;if(i===200)rig.up('KeyW');w.update(1/60);if(i<60)continue;
    const p=w.worldPos,s=Math.sin(horse.yaw),c=Math.cos(horse.yaw),dx=p.x-horse.x,dz=p.z-horse.z,l=Math.max(-.95,Math.min(1,dx*s+dz*c)),d=Math.hypot(dx-s*l,dz-c*l);
    if(i>260){worst=Math.min(worst,d);wall=Math.min(wall,...[.8,-.72].map(k=>horse.z+c*k-Z-.3))}
  }
  rig.up('KeyW');assert(worst>.52,'man and horse '+worst.toFixed(2));assert(wall>.18,'horse and wall '+wall.toFixed(2));void sum;void n;
});
test('in a corner it finds the widest view and looks over his head, not at his neck',()=>{
  world.addOBB({cx:X+200,cz:Z+1.0,halfW:6,halfD:.3,rotY:0,minY:-1,maxY:5,tag:'house'});world.addOBB({cx:X+201.2,cz:Z-3,halfW:.3,halfD:6,rotY:0,minY:-1,maxY:5,tag:'house'});
  for(const yaw of [0,.8,-.8,2.4]){w.enterAt(X+200.4,Z+.2,yaw,-.1);w.setThirdPerson(true);hero.looked=9;for(let i=0;i<60*5;i++){w.update(1/60);assert(seen().free,'a wall is between')}
    assert(hero.camera.dist>1.6,yaw+': only '+hero.camera.dist.toFixed(2));}
});
test('carried into a corner he is seen from outside in the first frame',()=>{
  w.enterAt(X+500,Z,0,-.1);w.setThirdPerson(true);for(let i=0;i<9;i++)w.update(1/60);
  for(const yaw of [0,.8,-.8]){w.enterAt(X+500,Z,0,-.1);w.update(1/60);w.enterAt(X+200.4,Z+.2,yaw,-.1);w.update(1/60);w.update(1/60);assert(hero.camera.dist>1.5,yaw+': '+hero.camera.dist.toFixed(2));assert(seen().free)}
});
test('carried close to two walls, whichever way he looks, the lens does not begin inside the stone',()=>{
  world.addOBB({cx:X+700,cz:Z+.75,halfW:4,halfD:.2,rotY:0,minY:-1,maxY:5,tag:'house'});world.addOBB({cx:X+700.75,cz:Z-1,halfW:.2,halfD:2,rotY:0,minY:-1,maxY:5,tag:'house'});
  for(let k=0;k<12;k++){w.enterAt(X+500,Z,0,-.1);w.update(1/60);w.enterAt(X+700,Z,k*Math.PI/6,-.1);w.setThirdPerson(true);w.update(1/60);w.update(1/60);assert(hero.camera.dist>1.2,k*30+': '+hero.camera.dist.toFixed(2));assert(seen().free,k*30+': a wall is between')}
});
test('along a wall the lens is never at his neck for a frame',()=>{
  // His shoulder brushes the wall and he looks a hair towards it or away from it.
  world.addOBB({cx:X+900,cz:Z,halfW:.2,halfD:12,rotY:0,minY:-1,maxY:5,tag:'house'});
  for(const out of [.24,.26,.30])for(let a=-.06;a<=.061;a+=.01){const c=new FollowCamera(),x=X+900.2+out;
    for(let i=0;i<20;i++){c.update(1/60,{x,y:0,z:Z+6-i*.03,yaw:a,pitch:-.1,vx:0,vz:-1.8,speed:1.8,crouch:0,height:1.7,world,ground:()=>0,ceiling:null,looked:0,baseFov:56,ramp:0});assert(c.dist>1.2,out+' '+a.toFixed(2)+': '+c.dist.toFixed(2))}}
});
test('who walks straight ahead goes straight, whatever stands beside him',()=>{
  // The view once looked for the free side of a wall and took his course along: 2.8 m aside in ten.
  world.addOBB({cx:X+1300,cz:Z,halfW:.2,halfD:16,rotY:0,minY:-1,maxY:5,tag:'house'});
  world.addOBB({cx:X+1400,cz:Z+13,halfW:2,halfD:2,rotY:0,minY:-1,maxY:5,tag:'house'});
  // Herms along his way, so near that he brushes each with a shoulder. The view may not take that for a new direction.
  for(let k=0;k<6;k++)world.addOBB({cx:X+1500+(k%2?.5:-.5),cz:Z+11.6-3*k,halfW:.16,halfD:.16,rotY:0,minY:-1,maxY:2.4,tag:'herm'});
  for(const [what,x,yaw] of [['open ground',X+1200,.4],['a wall on the left',X+1300.9,0],['a wall on the right',X+1299.1,0],['a house just behind',X+1400,0],['herms on both sides',X+1500,0],['a lane',X+60,0]]){
    w.enterAt(x,Z+9.5,yaw,-.1);w.setThirdPerson(true);hero.looked=9;for(let i=0;i<180;i++)w.update(1/60);
    rig.down('KeyW');for(let i=0;i<60;i++)w.update(1/60);
    const from=[w.worldPos.x,w.worldPos.z,w.yaw];let aside=0,turn=0;
    for(let i=0;i<60*8;i++){w.update(1/60);const dx=w.worldPos.x-from[0],dz=w.worldPos.z-from[1];aside=Math.max(aside,Math.abs(dx*Math.cos(from[2])-dz*Math.sin(from[2])));turn=Math.max(turn,Math.abs(w.yaw-from[2]))}
    rig.up('KeyW');for(let i=0;i<30;i++)w.update(1/60);
    assert(Math.hypot(w.worldPos.x-from[0],w.worldPos.z-from[1])>8,what+': he does not get on');
    assert(aside<(/herms/.test(what)?.4:.05)&&turn<.01,`${what}: ${aside.toFixed(2)} m aside, the view turned ${turn.toFixed(2)}`);
  }
});
