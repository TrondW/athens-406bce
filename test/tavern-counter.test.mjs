import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Mesh,Raycaster,SRGBColorSpace,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HERO_ENTERABLE_BUILDINGS,tavernCounter,amphoraRack,wineCup} from '../src/streaming/interior_streamer.js';
import {tavern,tavernService} from '../src/streaming/workshop-layout.js';
import {liquidSurface,wellWater,lentilStew} from '../src/streaming/liquids.js';
import {wellhead} from '../src/streaming/andron.js';
import {thrownVessel} from '../src/streaming/attic-ware.js';
import {lebes} from '../src/streaming/workshop-craft.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const room=HERO_ENTERABLE_BUILDINGS.find(s=>s.id==='tripods-kapeleion');
const z=-room.d/2+1.88;
const {stone,wood,dark,jars,lids,places}=tavernCounter(z);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' expected '+b);
const bounds=geo=>new Box3().setFromBufferAttribute(geo.attributes.position);
const mesh=parts=>new Mesh(mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)));
const frame=[mesh(stone),mesh(wood),mesh(dark)];

test('bread, olives, jug and both cups fit each rotated tavern table without intersections',()=>{
  for(const table of tavern.tables){
    const service=tavernService(table);
    const items=Object.values(service),{tx,tz,tw,td,ry,tTopY}=table;
    for(const [i,p] of items.entries()){
      const point=new Vector3(p.x-tx,0,p.z-tz).applyAxisAngle(new Vector3(0,1,0),-ry);
      assert.ok(Math.abs(point.x)+p.radius<tw/2&&Math.abs(point.z)+p.radius<td/2);
      near(p.y,tTopY);
      for(const q of items.slice(i+1)){
        assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>p.radius+q.radius+.01);
      }
    }
  }
});

test('wine meets the wall of each bowl just below its rim',()=>{
  for(const table of tavern.tables){
    const {x,y,z,scale,angle}=tavernService(table).cup;
    const {cup,wine}=wineCup(x,y,z,scale,angle);
    const glass=mesh(cup),liquid=mesh([wine]);
    near(bounds(cup[0]).min.y,y);
    for(let i=0;i<30;i++){
      const a=i*Math.PI/15;
      for(const r of [.02,.083,.087]){
        const ray=new Raycaster(new Vector3(x+scale*r*Math.cos(a),2,z+scale*r*Math.sin(a)),
          new Vector3(0,-1,0));
        assert.equal(ray.intersectObjects([glass,liquid])[0].object,r<.085?liquid:glass);
      }
    }
  }
});

test('liquid levels follow the curved sides of all four vessels without a gap at the edge',()=>{
  const examples=[
    [thrownVessel('kylix'),.1,.0852,28],
    [thrownVessel('krater',.405/.46),.3085,.147,28],
    [lebes(0,0,0,.96,0,true).bowl,.4525,.1692,36],
    [wellhead(0,0).rimGeos[0],.44,.2863,40],
  ];
  for(const [wall,y,radius,n] of examples){
    const vessel=new Mesh(wall);
    const {position,normal}=liquidSurface(radius,n).attributes;
    near(position.getY(0),-.0016);
    for(let i=0;i<normal.count;i++)assert.ok(normal.getY(i)>.58);
    for(let i=position.count-n;i<position.count;i++){
      const rim=new Vector3().fromBufferAttribute(position,i);
      const distance=rim.length();
      const [hit]=new Raycaster(new Vector3(0,y,0),rim.normalize()).intersectObject(vessel);
      assert.ok(distance>=hit.distance&&distance-hit.distance<.001);
    }
  }
});

test('the well reflects ripples and the pot retains the colour and relief of the stew in WebGL',()=>{
  const {convert}=createGLFinishes({pbr:null});
  for(const source of [wellWater(),lentilStew()]){
    const gl=convert(source,new Mesh(liquidSurface(.16,36),source));
    assert.ok(gl.bumpMap&&gl.bumpMap===source.bumpMap);
    assert.equal(gl.bumpScale,source.bumpScale);
    assert.equal(gl.metalness,0);
    if(source.map){
      assert.equal(gl.color.getHex(),0xffffff);
      assert.equal(gl.map.colorSpace,SRGBColorSpace);
      assert.equal(gl.map,source.map);
    }
  }
});

test('the three points pass through the rack while bindings catch on the cleats',()=>{
  const {dark,timber,pottery,reed,rope}=amphoraRack(0,0);
  const rack=mesh([...dark,...timber]);
  assert.equal(reed.length,3);
  for(let i=0;i<3;i++){
    const z=(i-1)*.5;
    const ray=new Raycaster(new Vector3(0,1,z),new Vector3(0,-1,0));
    assert.equal(ray.intersectObject(rack).length,0);
    const body=bounds(pottery[i*3]),binding=bounds(rope[i*2]);
    assert.ok(body.min.y>0&&body.min.y<.18);
    for(const offset of [0,3]){
      const seat=bounds(timber[i*6+offset]);
      assert.ok(binding.intersectsBox(seat));
      assert.ok(Math.abs(binding.min.y-seat.max.y)<.003);
    }
  }
});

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
