import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Mesh,Raycaster,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HERO_ENTERABLE_BUILDINGS,tavernCounter} from '../src/streaming/interior_streamer.js';

const room=HERO_ENTERABLE_BUILDINGS.find(s=>s.id==='tripods-kapeleion');
const z=-room.d/2+1.88;
const {stone,wood,dark,jars,lids,places}=tavernCounter(z);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' expected '+b);
const bounds=geo=>new Box3().setFromBufferAttribute(geo.attributes.position);
const mesh=parts=>new Mesh(mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)));
const frame=[mesh(stone),mesh(wood),mesh(dark)];

test('Tripods worktop retains the dish height, cloth edge and continuous bearing to the floor',()=>{
  const boards=wood.slice(0,4).map(bounds);
  for(const b of boards){
    near(b.max.y,1.08);
    near(b.max.x,2.52);
    near(b.min.x,-2.52);
  }
  near(boards.at(-1).max.z,z+.49);
  near(boards[0].min.z,z-.49);
  const rails=dark.map(bounds).filter(b=>b.max.x-b.min.x>4);
  assert.equal(rails.length,2);
  for(const leg of wood.slice(4).map(bounds)){
    const foot=stone.map(bounds).find(b=>b.containsPoint(new Vector3(leg.max.x,.05,leg.max.z)));
    assert.ok(foot);
    near(foot.min.y,0);
    near(foot.max.y,leg.min.y);
    const rail=rails.find(b=>b.min.z<leg.getCenter(new Vector3()).z&&leg.getCenter(new Vector3()).z<b.max.z);
    near(leg.max.y,rail.min.y);
    near(rail.max.y,boards[0].min.y);
  }
});

test('covered jars sit independently on their seats and remain visible through the open frame',()=>{
  const vessels=mesh(jars);
  assert.equal(lids.length,4);
  const boxes=[];
  places.forEach(([x,v,scale],i)=>{
    const jar=bounds(jars[i*6]),lid=bounds(lids[i]),seat=bounds(stone[i+8]);
    near(jar.min.y,seat.max.y);
    near(jar.max.y,lid.min.y);
    assert.ok(lid.max.y<.881);
    const envelope=jars.slice(i*6,i*6+6).reduce((b,g)=>b.union(bounds(g)),lid);
    assert.ok(envelope.min.z>z-.49&&envelope.max.z<z+.49);
    for(const other of boxes)assert.ok(!envelope.intersectsBox(other));
    boxes.push(envelope);
    const eye=new Vector3(x,.105+scale*.37,z+1.5);
    const hits=new Raycaster(eye,new Vector3(0,0,-1)).intersectObjects([...frame,vessels]);
    assert.equal(hits[0]?.object,vessels);
    assert.ok(hits[0].point.z>z+v);
  });
});
