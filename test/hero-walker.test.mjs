import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
import {on} from '../src/game/bus.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {FloatingOrigin} from '../src/geo/enu.js';

// The real controller and the real body, driven by key events.
const listeners={},add=(n,f)=>(listeners[n]??=[]).push(f),dom={addEventListener:add,style:{},requestPointerLock(){}};
globalThis.window??=globalThis;window.addEventListener=add;globalThis.document={addEventListener:add,body:{classList:{toggle(){},add(){},remove(){}}},getElementById:()=>null,querySelector:()=>null};
const {StreetWalkerController}=await import('../src/core/walker_controller.js'),{Hero}=await import('../src/game/hero.js'),{body}=await dressed();
const fire=(n,code,key=code.replace('Key','').toLowerCase())=>{for(const f of listeners[n]??[])f({code,key,target:null,preventDefault(){}})};
const down=c=>fire('keydown',c,c==='ShiftLeft'?'shift':c==='Space'?' ':undefined),up=c=>fire('keyup',c,c==='ShiftLeft'?'shift':c==='Space'?' ':undefined);
const world=new AthensCollisionWorld();world.addOBB({cx:0,cz:-30,halfW:3,halfD:.2,minY:0,maxY:.85});
const engine={camera:new T.PerspectiveCamera(56),floatingOrigin:new FloatingOrigin(),renderer:{domElement:dom},setViewMode(){}};
let land=()=>0;
const w=new StreetWalkerController(engine,{target:new T.Vector3(),update(){}},{getWalkableY:(x,z)=>land(x,z),collisionWorld:world});
const hero=new Hero(w),group=new T.Group();
const tick=(n)=>{for(let i=0;i<n;i++)w.update(1/60)},start=(x=0,z=0)=>{w.keys.clear();w._codes.clear();w.isCrouching=false;w.enterAt(x,z,0,-.1);w.setThirdPerson(true);tick(30)};

test('asked for before he is loaded, third person waits for him',()=>{
  let called=0;w.callHero=()=>called++;w.enterAt(0,0,0,0);w.setThirdPerson(true);assert.equal(w.thirdPerson,false);assert.equal(called,1);
  hero.embody(body,group);w.setThirdPerson(true);assert.equal(hero.view,'third');assert.equal(hero.setView('first'),'first');assert.equal(body.root.visible,false);
});
test('W walks, Shift runs, Shift twice sprints, and letting go stops him',()=>{
  start();const steps=[];on('step',e=>{if(e.speed>1)steps.push(e)});
  down('KeyW');tick(90);assert.ok(Math.abs(hero.speed-2.4)<.1,'brisk '+hero.speed);assert.ok(w.worldPos.z<-1,'the camera direction leads');
  down('ShiftLeft');tick(90);assert.ok(Math.abs(hero.speed-4.6)<.15,'run '+hero.speed);up('ShiftLeft');
  // Two presses within a third of a second, however long the machine took for the frames between.
  w._shiftAt=performance.now()-100;down('ShiftLeft');tick(100);assert.ok(Math.abs(hero.speed-6.5)<.2,'sprint '+hero.speed);assert.ok(hero.breath<1);up('ShiftLeft');up('KeyW');
  tick(120);assert.ok(hero.speed<.02,'stopped '+hero.speed);assert.ok(steps.length>8);assert.ok(steps.every((s,i)=>!i||s.foot!==steps[i-1].foot),'left and right take turns '+steps.map(s=>s.foot[0]+s.speed.toFixed(1)).join(' '));
});
test('C crouches and slows him, C again brings him up',()=>{
  start(20,0);down('KeyC');up('KeyC');down('KeyW');tick(90);assert.ok(w.isCrouching&&hero.speed<1.4);const low=hero.motion.crouch;assert.ok(low>.8);
  up('KeyW');down('KeyC');up('KeyC');tick(60);assert.ok(!w.isCrouching&&hero.motion.crouch<.1);
});
test('Space jumps on open ground and vaults a low wall',()=>{
  start(20,0);let jumps=0,lands=0;on('jump',()=>jumps++);on('land',()=>lands++);down('Space');up('Space');let top=0;for(let i=0;i<80;i++){tick(1);top=Math.max(top,w._feetY)}
  assert.equal(jumps,1);assert.ok(top>.25&&top<1,'jump '+top);assert.ok(lands>=1);
  start(0,-28.6);down('KeyW');tick(20);down('Space');up('Space');let vault=false;for(let i=0;i<120;i++){tick(1);vault||=!!hero.vault}up('KeyW');
  assert.ok(vault);assert.ok(w.worldPos.z<-30.4,'over the wall at '+w.worldPos.z);
});
test('a lock holds him still and a release lets him go',()=>{
  start(20,0);hero.lock('talk');down('KeyW');tick(60);assert.ok(hero.speed<.05);hero.release('talk');tick(60);assert.ok(hero.speed>2);up('KeyW');
  assert.equal(hero.play('no such'),0);assert.ok(hero.play('nod')>0);
});
test('losing the window lets go of every key',()=>{
  start(20,0);down('KeyW');tick(60);fire('blur','');tick(120);assert.ok(hero.speed<.02);
});
test('a key that comes up under another name does not stick',()=>{
  start(20,0);down('KeyW');fire('keydown','AltLeft','Alt');tick(30);fire('keyup','KeyW','∑');fire('keyup','AltLeft','Alt');tick(120);assert.ok(hero.speed<.02,'still walking at '+hero.speed);
});
test('he walks round someone who stands in the way and never into them',()=>{
  const folk=[{x:20.05,z:-6},{x:19.9,z:-14}].map(p=>({kind:'cyl',cx:p.x,cz:p.z,radius:.24,minY:0,maxY:1.7,tag:'person',blocksCamera:false,isPassable:null}));world.addDynamicProvider(()=>folk);
  for(const run of [false,true]){
    start(20,0);if(run)down('ShiftLeft');down('KeyW');let near=9,slow=9,turn=0;
    for(let i=0;i<60*14&&w.worldPos.z>-18;i++){tick(1);for(const o of folk){const d=Math.hypot(o.cx-w.worldPos.x,o.cz-w.worldPos.z);near=Math.min(near,d);if(d<2)slow=Math.min(slow,hero.speed)}turn=Math.max(turn,Math.abs(hero.squeeze))}
    up('KeyW');up('ShiftLeft');assert.ok(w.worldPos.z<=-18,(run?'running':'walking')+' he got to '+w.worldPos.z.toFixed(1));assert.ok(near>.5,'as near as '+near);assert.ok(slow<(run?3.6:2.35),'slowest '+slow);assert.ok(turn>.3,'shoulder '+turn);
  }
  start(20,-5);tick(60);assert.ok(Math.hypot(20.05-w.worldPos.x,-6-w.worldPos.z)>.5);folk.length=0;
});
test('whoever is close to the lens, or before him, is thinned; others are not',async()=>{
  const {thinAt}=await import('../src/game/hero-fade.js'),cam={x:0,y:1.7,z:3},man={x:0,z:0},at=(x,z,y=0)=>thinAt({x,y,z},cam,man);
  assert.ok(at(0,2.7)<.05);assert.ok(at(.5,3.3)<.3);assert.ok(at(0,1.5)<.35);assert.equal(at(1.2,1.5),1);assert.equal(at(0,-1),1);assert.equal(at(0,2.7,-4),1);assert.equal(thinAt({x:0,y:0,z:2.7},cam,man,0),1);
  // Nobody is left half drawn: wherever somebody comes to stand, after a third of a second he is whole or gone.
  const {thinFor}=await import('../src/game/hero-fade.js');
  for(let x=0;x<1;x+=.01)for(const z of [.4,.6,1,1.8,2.4])for(const from of [0,1]){const p={thin:from,thinned:!from},foot={x,y:0,z};let t=0;for(let i=0;i<22;i++)t=thinFor(p,foot,cam,man,1/60);assert.ok(t===0||t===1,`at ${x.toFixed(2)},${z} he stays at ${t}`)}
});
test('V is remembered; without him the visit begins in first person and changes at a cut',()=>{
  const said=[];w.onViewChoice=v=>said.push(v);start(20,0);w.toggleThirdPerson();w.toggleThirdPerson();assert.deepEqual(said,['first','third']);w.onViewChoice=null;
  w.viewChoice='first';w.startView();assert.equal(w.thirdPerson,false);w.viewChoice='third';
  const {motion}=hero;hero.motion=null;w._given=false;w.startView();assert.equal(w.thirdPerson,false);hero.motion=motion;w.heroArrived();tick(20);assert.equal(w.thirdPerson,false,'not in the middle of a walk');
  w.enterAt(20,0,0,0);assert.equal(w.thirdPerson,true);
});
test('nobody creeps or leaps up a steep face, from any side; stairs and ramps carry him',()=>{
  // From z = -4 the ground rises to 5 m, over so many metres, a little uneven.
  const faces={sheer:.01,'steep face':.75,'steep bank':1.6,ramp:9,stairs:null},from=-404;
  for(const [name,run] of Object.entries(faces))for(const turn of [0,.35,.8,-1.2])for(const leap of [false,true]){
    land=()=>0;start(300,-400);const wave=x=>.25*Math.sin(x*1.9);
    land=(x,z)=>{const d=from+wave(x)-z;return run===null?Math.max(0,Math.min(31,Math.ceil(d/.3)))*.16:Math.max(0,Math.min(1,d/run))*5};
    w.yaw=turn;down('KeyW');down('ShiftLeft');let top=0;
    for(let i=0;i<(run===null||run>5?720:300);i++){w.yaw=turn;if(leap&&i%40===20)w._jumpBufferTimer=.13;tick(1);top=Math.max(top,w._feetY)}up('ShiftLeft');up('KeyW');land=()=>0;
    if(run===null||run>5)assert.ok(top>4.2,`${name} ${turn} ${leap} only ${top.toFixed(2)}`);else assert.ok(top<1.9,`${name} ${turn} ${leap} got up ${top.toFixed(2)}`);
  }
});
test('from standing, the walk key turns him round to any side',()=>{
  land=()=>0;
  for(const [key,least] of [['KeyS',3],['KeyD',1.4],['KeyA',1.4]]){start(200,200);const from=hero.motion.yaw;down('AltLeft');down(key);tick(60);up(key);up('AltLeft');const by=hero.motion.yaw-from;assert(Math.abs(Math.atan2(Math.sin(by),Math.cos(by)))>least,key)}
});
test('altars, graves, wells and walls above a drop are left alone; benches and walls are not',()=>{
  const box=(x,tag,top=.8)=>world.addOBB({cx:x,cz:299,halfW:1,halfD:.25,minY:0,maxY:top,tag});
  const names=['prop:market-altar','grave:stone','court:well','acropolis:dedication','monument:aiakeion','prop:herm-pedestal','peripatos:retaining','peripatos:bench','house'];names.forEach((n,i)=>box(300+10*i,n));box(400,'terrace-wall');
  land=(x,z)=>x>395&&z<298.9?-3:0;
  const press=x=>{start(x,299.75);let high=0;fire('keydown','Space',' ');fire('keyup','Space',' ');const vault=!!hero.vault;for(let i=0;i<70;i++){tick(1);high=Math.max(high,w._feetY)}return {vault,high}};
  names.forEach((n,i)=>{const r=press(300+10*i),ok=i>5;assert.equal(r.vault||r.high>.5,ok,n+' '+JSON.stringify(r))});
  assert(!press(400).vault);
  // From a run-up beside it, a jump does not come down on an altar either.
  world.addOBB({cx:450,cz:296.6,halfW:1,halfD:1,minY:0,maxY:.7,tag:'altar'});start(450,300.4);down('KeyW');down('ShiftLeft');tick(24);fire('keydown','Space',' ');fire('keyup','Space',' ');for(let i=0;i<90;i++){tick(1);assert(!(w._isGrounded&&w._feetY>.5))}up('KeyW');up('ShiftLeft');land=()=>0;
});
test('a step is heard in the frame in which the foot comes down, walking and running',()=>{
  start(40,0);const seen=[];let n=0;const h=[[],[]];on('step',e=>{if(e.speed>1)seen.push([n,e.foot==='left'?0:1])});
  const run=k=>{for(let i=0;i<k;i++){tick(1);for(const f of hero.motion.feet)h[f.side==='L'?0:1][n]=f.P.y+(f.mode==='swing'?f.h:0)-w._feetY;n++}};
  down('KeyW');run(150);down('ShiftLeft');run(150);up('ShiftLeft');up('KeyW');run(30);assert.ok(seen.length>14,String(seen.length));
  for(const [i,side] of seen){if(i<8||i>n-20)continue;const x=h[side];assert.ok(Math.abs(x[Math.min(n-1,i+1)])<.06,'the foot is down at frame '+i+': '+x[i+1]);assert.ok(Math.max(...x.slice(Math.max(0,i-14),i))>x[i+1]+.015,'it was in the air before frame '+i)}
});
test('a wall that turns solid beside him lets him out gently, and a thin one still stops him at a sprint',()=>{
  // A cheek of a stair, 40 cm wide: above it is level ground, then the way sinks along it and its top comes up past his knee.
  world.addOBB({cx:60,cz:-4,halfW:.2,halfD:3.5,minY:-1,maxY:1});land=(x,z)=>Math.abs(x-60)<3?Math.max(0,Math.min(1,1+.6*(z+2))):0;
  for(const run of [false,true]){
    start(60.05,-.6);w.setThirdPerson(true);down('KeyW');if(run)down('ShiftLeft');let last=w.worldPos.x,most=0;
    for(let i=0;i<150&&w.worldPos.z>-6;i++){tick(1);most=Math.max(most,Math.abs(w.worldPos.x-last));last=w.worldPos.x}
    up('KeyW');if(run)up('ShiftLeft');assert.ok(most<.17,`${run?'running':'walking'}: moved aside ${(100*most).toFixed(0)} cm in one picture`);assert.ok(Math.abs(w.worldPos.x-60)>.2+w.playerRadius-.02,'he stands clear of it '+w.worldPos.x);
  }
  land=()=>0;world.addOBB({cx:80,cz:-12,halfW:6,halfD:.04,minY:0,maxY:3});
  for(const yaw of [0,.5]){start(80,-2);w.yaw=yaw;down('KeyW');w._shiftAt=performance.now()-100;down('ShiftLeft');let far=0;for(let i=0;i<200;i++){tick(1);if(Math.abs(w.worldPos.x-80)<5.5)far=Math.min(far,w.worldPos.z)}
    up('KeyW');up('ShiftLeft');assert.ok(far>-12+w.playerRadius-.05,'he got to '+far)}
});
