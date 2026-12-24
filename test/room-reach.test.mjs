// Which meshes carry the program for the light of closed rooms (src/core/room-reach.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,StreamDrawUsage,Vector3} from 'three';
import {createRoomReach} from '../src/core/room-reach.js';
import {roomBoxes} from '../src/core/cella-light.js';
import {allPlacements} from '../src/world/tree-batches.js';

const ground=()=>150,origin=new Vector3(-512,0,-512),room=roomBoxes(ground)[0];
const world=new Group();world.position.copy(origin);
// The middle of the room in the city.
const mid=room.lo.map((v,i)=>(v+room.hi[i])/2),at=(x,y,z)=>[room.x+room.c*x+room.s*z,y,room.z-room.s*x+room.c*z];
const box=(size,p)=>{const m=new Mesh(new BoxGeometry(size,size,size),new MeshStandardMaterial());m.position.set(...p);world.add(m);return m};

test('a thing in a lit room has the light of rooms, one in the street has not',()=>{
  const reaches=createRoomReach(ground,origin);
  assert.equal(reaches(box(.4,at(...mid))),true);
  assert.equal(reaches(box(.4,at(mid[0]+60,mid[1],mid[2]))),false);
  assert.equal(reaches(box(.4,at(mid[0],mid[1]+30,mid[2]))),false);
});
test('a wide shell counts only where its faces meet the room',()=>{
  const reaches=createRoomReach(ground,origin);
  assert.equal(reaches(box(400,at(...mid))),false);
});
test('a thinned batch is judged by its full list of copies',()=>{
  const reaches=createRoomReach(ground,origin),batch=new InstancedMesh(new BoxGeometry(.3,.3,.3),new MeshStandardMaterial(),2);world.add(batch);
  const m=new Matrix4().setPosition(0,0,0);batch.setMatrixAt(0,m);batch.setMatrixAt(1,new Matrix4().setPosition(...at(...mid)));
  assert.equal(reaches(batch),true);
  batch.instanceMatrix.setUsage(StreamDrawUsage);
  allPlacements.set(batch,{matrices:batch.instanceMatrix.array.slice(),count:2});batch.count=0;
  assert.equal(reaches(batch),true);
  allPlacements.set(batch,{matrices:batch.instanceMatrix.array.slice(),count:1});
  assert.equal(reaches(batch),false);
});
