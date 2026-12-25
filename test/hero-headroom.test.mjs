import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
import {on} from '../src/game/bus.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {FloatingOrigin} from '../src/geo/enu.js';

// He walks under whatever leaves him room, and goes down only as far as it asks (src/game/headroom.js).
const listeners={},add=(n,f)=>(listeners[n]??=[]).push(f),dom={addEventListener:add,style:{},requestPointerLock(){}};
globalThis.window??=globalThis;window.addEventListener=add;globalThis.document={addEventListener:add,body:{classList:{toggle(){},add(){},remove(){}}},getElementById:()=>null,querySelector:()=>null};
const {StreetWalkerController}=await import('../src/core/walker_controller.js'),{Hero}=await import('../src/game/hero.js'),{body}=await dressed();
const fire=(n,code,key=code.replace('Key','').toLowerCase())=>{for(const f of listeners[n]??[])f({code,key,target:null,preventDefault(){}})};
const down=c=>fire('keydown',c,c==='ShiftLeft'?'shift':c==='Space'?' ':undefined),up=c=>fire('keyup',c,c==='ShiftLeft'?'shift':c==='Space'?' ':undefined);
const world=new AthensCollisionWorld();
const engine={camera:new T.PerspectiveCamera(56),floatingOrigin:new FloatingOrigin(),renderer:{domElement:dom},setViewMode(){}};
let land=()=>0;
const w=new StreetWalkerController(engine,{target:new T.Vector3(),update(){}},{getWalkableY:(x,z)=>land(x,z),collisionWorld:world});
const hero=new Hero(w),group=new T.Group();
const tick=(n)=>{for(let i=0;i<n;i++)w.update(1/60)},start=(x=0,z=0)=>{w.keys.clear();w._codes.clear();w.isCrouching=false;w.enterAt(x,z,0,-.1);w.setThirdPerson(true);tick(30)};

hero.embody(body,group);w.setThirdPerson(true);
const v=new T.Vector3(),crown=()=>{let y=-9;body.root.updateMatrixWorld(true);body.root.traverse(m=>{if(!m.isSkinnedMesh)return;m.skeleton.update();const P=m.geometry.attributes.position;for(let i=0;i<P.count;i+=7){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);y=Math.max(y,v.y)}});return y-w._feetY};
const beam={kind:'box',cx:0,cz:-6,halfW:3,halfD:.25,cosR:1,sinR:0,minY:2,maxY:4,tag:'beam',isPassable:null};world.addDynamicProvider(()=>[beam]);
/** Walk at the beam for so long. Returns how far he came, his highest crown beneath it, his slowest pace and his deepest crouch. */
const go=(clear,{run=false,half=.25,secs=6}={})=>{
  beam.minY=clear;beam.halfD=half;start(0,0);if(run)down('ShiftLeft');down('KeyW');tick(40);let high=-9,slow=9,deep=0;
  for(let i=0;i<60*secs&&w.worldPos.z>-11-half;i++){tick(1);const under=Math.abs(w.worldPos.z-beam.cz)<half+.1;if(under&&i%2===0)high=Math.max(high,crown());slow=Math.min(slow,hero.speed);deep=Math.max(deep,hero.motion.crouch)}
  up('KeyW');up('ShiftLeft');const z=w.worldPos.z;tick(60);return {z,high,slow,deep,after:hero.motion.crouch};
};
test('with room above him he walks on as if nothing were there',()=>{const r=go(1.8);assert.ok(r.z<-11&&r.slow>2.3&&r.deep<.01,JSON.stringify(r))});
for(const clear of [1.7,1.6,1.5,1.4])for(const run of [false,true])test((run?'running':'walking')+', he goes under '+clear+' m with his head below it',()=>{
  const r=go(clear,{run});assert.ok(r.z<-11,'came to '+r.z);assert.ok(r.high<clear+.02,'his crown at '+r.high);assert.ok(r.slow>1,'slowest '+r.slow);assert.ok(r.after<.05,'upright again '+r.after);
});
test('he stays down for as long as it is low',()=>{const r=go(1.5,{half:2,secs:9});assert.ok(r.z<-13);assert.ok(r.high<1.52,'crown '+r.high)});
test('what is lower than he can go stops him',()=>{const r=go(1.25);assert.ok(r.z>-5.7,'came to '+r.z)});
for(const [what,rise] of [['on steps',.19],['on the flat',0]])for(const run of [false,true])test('held up '+what+(run?' at a run':'')+' with the key still down, he stands on both feet',()=>{
  beam.minY=50;land=(x,z)=>-6-z<0?0:rise*Math.min(6,1+Math.floor((-6-z)/.31));const wall={...beam,cz:-9.4,halfD:1,minY:-1,maxY:4,tag:'house'};world.addDynamicProvider(()=>[wall]);
  start(0,0);if(run)down('ShiftLeft');down('KeyW');tick(300);const m=hero.motion;
  assert.ok(hero.speed<.02&&w.worldPos.z<-7);for(const f of m.feet){assert.ok(f.h<.01&&Math.abs(f.P.y-land(f.P.x,f.P.z))<.02,'a foot in the air');assert.ok(Math.hypot(f.P.x-m.x,f.P.z-m.z)<.45,'a foot '+Math.hypot(f.P.x-m.x,f.P.z-m.z)+' m away')}
  up('KeyW');up('ShiftLeft');wall.cz=900;land=()=>0;tick(30);
});
