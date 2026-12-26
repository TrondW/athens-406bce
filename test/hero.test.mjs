import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ballCast,FollowCamera,STAND} from '../src/game/hero-camera.js';
import {AthensCollisionWorld as CollisionWorld} from '../src/core/collision_world.js';
import {on,off,emit} from '../src/game/bus.js';
import {stepAt,dutyAt,SPEEDS,ankleAt,FOOT} from '../src/game/hero-gait.js';

const flat=()=>0,base={y:0,pitch:-.1,vx:0,vz:0,speed:0,crouch:0,height:.955,ground:flat,ceiling:null,looked:0,baseFov:56,reduced:false};
const run=(cam,s,n=120)=>{let o;for(let i=0;i<n;i++)o=cam.update(1/60,{...base,...s});return o};

test('the ball stops short of walls and columns and leaves what it touches',()=>{
  const w=new CollisionWorld();w.addOBB({cx:0,cz:5,halfW:4,halfD:.25,minY:0,maxY:3});w.addCylinder({cx:10,cz:3,radius:.5,minY:0,maxY:4});
  assert.ok(Math.abs(ballCast(w,[0,1.5,0],[0,1.5,10],.2)*10-4.55)<1e-6);
  assert.ok(Math.abs(ballCast(w,[10,1.5,0],[10,1.5,10],.2)*10-2.3)<1e-6);
  assert.equal(ballCast(w,[0,3.5,0],[0,3.5,10],.2),1,'over the top');
  assert.equal(ballCast(w,[0,1.5,4.6],[0,1.5,-5],.2),1,'away from a wall it touches');
  assert.equal(ballCast(w,[0,1.5,4.6],[0,1.5,5],.2),0,'into a wall it touches');
});
test('the camera keeps clear of walls while he walks a lane and turns about',()=>{
  const w=new CollisionWorld();w.addOBB({cx:-1.2,cz:0,halfW:.3,halfD:60,minY:0,maxY:5});w.addOBB({cx:1.2,cz:0,halfW:.3,halfD:60,minY:0,maxY:5});
  const cam=new FollowCamera();let near=9;
  for(let i=0;i<900;i++){const o=cam.update(1/60,{...base,x:0,z:-i*.04,yaw:i*.013,vz:-2.4,speed:2.4,world:w});near=Math.min(near,.9-Math.abs(o.x))}
  assert.ok(near>.17,'nearest '+near);
});
test('it comes in fast, goes back slowly and does not feel the moving origin',()=>{
  const w=new CollisionWorld(),cam=new FollowCamera();let o=run(cam,{x:0,z:0,yaw:0,world:w});
  assert.ok(Math.abs(o.dist-STAND)<.05);assert.ok(o.z>3.1);
  w.addOBB({cx:0,cz:1.8,halfW:4,halfD:.2,minY:0,maxY:4});
  o=run(cam,{x:0,z:0,yaw:0,world:w},2);assert.ok(o.z<1.6-.05,'behind the wall at '+o.z);
  const free=run(cam,{x:0,z:0,yaw:0,world:new CollisionWorld()},20);assert.ok(free.dist<2.4,'it jumped back');
});
test('through a doorway the lens never closes up on his head',()=>{
  for(const off of [0,.2,-.2])for(const v of [1.5,2.4,4.6]){
    const w=new CollisionWorld();for(const s of [-1,1])w.addOBB({cx:s*2.7,cz:0,halfW:2,halfD:.2,minY:0,maxY:4}); // 1.4 m wide
    const cam=new FollowCamera();let near=9;
    for(let z=5;z>-5;z-=v/60){const o=cam.update(1/60,{...base,x:off,z,yaw:0,vz:-v,speed:v,world:w});near=Math.min(near,o.dist);assert.ok(Math.abs(o.z)>.42||Math.abs(o.x)<.6,'lens in the wall')}
    assert.ok(near>1.2,`${near.toFixed(2)} m at ${v} m/s, ${off} m off the middle`);
  }
});
test('footfalls: longer and quicker steps with speed, both feet down only in a walk',()=>{
  let last=0,rate=0;for(const v of [SPEEDS.stroll,SPEEDS.brisk,SPEEDS.run,SPEEDS.sprint]){const s=stepAt(v);assert.ok(s>last&&v/s>rate);last=s;rate=v/s}
  // Until round 10 both feet were still down together at 2.4 m/s, though the picture showed a jog: his body fell and rose as if it flew,
  // his feet did not leave the ground. Men go over to a run near 2.1 m/s, and since round 10 his feet do as his body does.
  assert.ok(dutyAt(1.5)>.5&&dutyAt(2)>.5&&dutyAt(2.4)<.5&&dutyAt(4.6)<.5);
  // Heel up or toes up, the part that bears on the ground stays where it is.
  for(const a of [-1,-.4,.3]){
    const [x,y]=ankleAt(a),p=a>0?-FOOT.heel:FOOT.ball,z=p-x,h=-y; // from the ankle to the bearing point
    assert.ok(Math.abs(Math.hypot(z,h)-Math.hypot(p,FOOT.ankle))<1e-9);assert.ok(Math.abs(Math.atan2(h,z)-Math.atan2(-FOOT.ankle,p)-a)<1e-9);
  }
});
test('a listener that throws does not stop the others',()=>{
  const seen=[],bad=()=>{throw Error('no')},good=e=>seen.push(e);const log=console.error;console.error=()=>{};
  on('x',bad);on('x',good);emit('x',3);off('x',good);emit('x',4);console.error=log;assert.deepEqual(seen,[3]);
});
test('nobody rides with stirrups and no hero file reaches the network',()=>{
  for(const f of ['hero.js','hero-body.js','hero-motion.js'])assert.doesNotMatch(readFileSync(new URL('../src/game/'+f,import.meta.url),'utf8'),/https?:\/\/(?!localhost)/);
});
