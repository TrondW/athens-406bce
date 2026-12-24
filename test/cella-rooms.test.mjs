// Daylight through the doors and columns of the gateway's wings and of the painted halls (src/core/cella-light.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three';
import {gatewayPlan,gatewayWings} from '../src/arch/propylaea.js';
import {cellaFunctions,cellaUniforms,gatewayRooms,hallRoom,lightRoom} from '../src/core/cella-light.js';
import {siteThings} from '../src/city/public-places.js';
import {sized} from '../src/world/sanctuary-kit.js';
import {tradeModel} from '../src/world/trade-kit.js';

const stone=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster();
const clear=(root,m,a,b)=>{const p=new Vector3(...a).applyMatrix4(m),q=new Vector3(...b).applyMatrix4(m),d=q.clone().sub(p);
  ray.set(p,d.clone().normalize());ray.far=d.length();return !ray.intersectObject(root,true).length};
const share=(root,m,from,[x0,z0,x1,z1,y0,y1],n=8)=>{let seen=0;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const s=(i+.5)/n,t=(j+.5)/n;
    // A little past the opening, so that what stands in it counts.
    seen+=clear(root,m,from,[x0+(x1-x0)*s+(x0===x1?.5:0),y0+(y1-y0)*t,z0+(z1-z0)*s+(z0===z1?.5:0)])}
  return seen/n/n};

test('each room of the wings opens where the building does',()=>{
  const plan=gatewayPlan().wing,root=new Group(),{m}=gatewayWings(gatewayPlan());
  for(const b of Object.values(m)){const g=b.geometry();if(g?.attributes.position.count)root.add(new Mesh(g,stone))}
  root.updateMatrixWorld(true);
  const rooms=gatewayRooms(plan);
  assert.deepEqual(rooms.map(r=>r.room.panes.length),[3,1,2]);
  for(const {name,at:[x,z],turn,room} of rooms){
    const at=new Matrix4().makeRotationY(turn).setPosition(x,0,z),eye=[1.7,1.7,(room.lo[2]+Math.min(0,room.hi[2]))/2];
    for(const p of room.panes)assert.ok(share(root,at,eye,p)>.4,name+' '+share(root,at,eye,p));
    // Floor and ceiling lie in the box, the closed walls just within its sides.
    assert.ok(!clear(root,at,eye,[eye[0],room.lo[1],eye[2]])&&!clear(root,at,eye,[eye[0],room.hi[1]+.4,eye[2]]),name);
    // The boards between the beams lie in it too, or they would shine with open sky.
    for(let u=-4.5;u<=4.5;u+=.31)assert.ok(!clear(root,at,[u,1.7,eye[2]],[u,room.hi[1],eye[2]]),name+' ceiling '+u);
    assert.ok(!clear(root,at,eye,[eye[0],1.7,room.lo[2]]),name+' rear');
    assert.ok(!clear(root,at,eye,[room.lo[0],1.7,eye[2]]),name+' side');
  }
});

test('both painted halls open at the front, between their columns',()=>{
  const halls=siteThings().filter(o=>o.trade.startsWith('hall'));
  assert.deepEqual(halls.map(o=>o.site).sort(),['lost-anakeion','lost-theseion']);
  for(const o of halls){
    const root=new Group(),room=hallRoom(sized(o.trade)),at=new Matrix4(),eye=[.3,1.9,0];
    root.add(new Mesh(tradeModel(o.trade),stone));root.updateMatrixWorld(true);
    assert.ok(share(root,at,eye,room.panes[0])>.6,o.site+' '+share(root,at,eye,room.panes[0]));
    for(const to of [[room.lo[0],1.9,0],[room.hi[0],1.9,0],[.3,1.9,room.lo[2]],[.3,room.lo[1],0],...[-2.1,-1.3,-.6,.9,1.7].map(u=>[u,room.hi[1],0])])assert.ok(!clear(root,at,eye,to),o.site+' '+to);
  }
});

test('a room keeps its place in the shader, and there is no room for a sixth',()=>{
  const u=cellaUniforms(()=>0),box={lo:[-1,0,-1],hi:[1,3,1],fade:.5,back:.2,panes:[[-1,1,1,1,0,3,.8,1]]};
  assert.match(cellaFunctions,/#define OR_ROOMS 5\n/);
  for(let k=0;k<5;k++)lightRoom('r'+k,{x:10*k,y:2,z:0,yaw:0},box);
  lightRoom('r1',{x:70,y:2,z:0,yaw:0},box);
  assert.deepEqual(u.orPlace.value.map(v=>v.x),[0,70,20,30,40]);
  assert.deepEqual(u.orTall.value.slice(0,2).map(v=>v.toArray()),[[2,5,.8,1],[2,2,0,0]]);
  assert.throws(()=>lightRoom('r5',{x:0,y:0,z:0,yaw:0},box),/No place/);
});
