import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three/webgpu';
import {koileLoad,koilePoint} from '../src/city/koile.js';
import {koileCargo} from '../src/city/koile-load.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';

const world=new AthensCollisionWorld();
const road=ANCIENT_ROADS.find(r=>r.id==='melitides_road');
let load,kerb,tiers,pose;
before(async()=>{
  const {fetch,Image,document}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    kerb=buildAthensRoadsAndWaterworks().getObjectByName('athens-stone-road-curbs');
    tiers=buildAthensNeighborhoods({layoutOnly:true}).stairTiers;
    world.populateMonumentsAndProps();
    load=koileCargo(heightAt);
    load.updateMatrixWorld(true);
    pose=load.matrixWorld.clone();
    load.position.set(0,0,0);
    load.rotation.y=0;
    load.updateMatrixWorld(true);
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('all four pointed jars bear on both rack rails, leaving the necks and handles clear',()=>{
  const clay=load.getObjectByName('koile:terracotta-amphora');
  const wood=load.getObjectByName('koile:cedar-timber');
  for(const x of [-.755,-.26,.229,.742])for(const sign of [-1,1]){
    const [belly]=new Raycaster(new Vector3(x,.678,.41*sign),new Vector3(0,0,-sign)).intersectObject(clay);
    const [rail]=new Raycaster(new Vector3(x,1,.18*sign),new Vector3(0,-1,0)).intersectObject(wood);
    assert.ok(Math.abs(belly.point.z-.152*sign)<.0005);
    assert.ok(Math.abs(rail.point.y-belly.point.y)<.0001);
  }
});

test('the vessels vary in firing and the loose sherds touch the sloping verge',()=>{
  const clay=load.getObjectByName('koile:terracotta-amphora');
  const {position,color}=clay.geometry.attributes;
  assert.ok(clay.material.vertexColors&&color.count===position.count);
  const shades=new Set();
  for(const x of [-.755,-.26,.229,.742]){
    const [hit]=new Raycaster(new Vector3(x,.89,.5),new Vector3(0,0,-1)).intersectObject(clay);
    const i=hit.face.a;
    shades.add((color.getY(i)/color.getX(i)).toFixed(2));
  }
  assert.equal(shades.size,4);
  let buried=0,exposed=0;
  const p=new Vector3();
  for(let i=0;i<position.count;i++){
    if(position.getX(i)>-1)continue;
    p.fromBufferAttribute(position,i).applyMatrix4(pose);
    const gap=p.y-heightAt(p.x,p.z);
    assert.ok(gap<.043&&gap>-.015);
    if(gap<0)buried++;
    if(gap>.008)exposed++;
  }
  assert.ok(buried>0&&exposed>0);
});

test('each coping block lands on the actual stair and the foot of the flight stays open',()=>{
  let landed=0;
  for(const tier of tiers)for(const p of tier.placements){
    if(Math.hypot(p.x-koileLoad.x,p.z-koileLoad.z)>3)continue;
    const frame=new Matrix4().makeRotationY(p.rotY).scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ))
      .setPosition(p.x,p.y,p.z).premultiply(pose.clone().invert());
    const geo=tier.geometry().clone().applyMatrix4(frame),pos=geo.attributes.position;
    let top=Array(5).fill(-Infinity);
    for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)+.449)<.002){
      const k=Math.round((pos.getX(i)+3.048)/1.03);
      if(k>=0&&k<5)top[k]=Math.max(top[k],pos.getY(i));
    }
    for(let k=0;k<5;k++){
      const origin=new Vector3(-2.529+1.03*k,4,-.48);
      const [stone]=new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(load.getObjectByName('koile:poros'));
      assert.ok(Math.abs(stone.point.y-top[k]-.0715)<.004,'cap '+[k,stone.point.y,top[k]]);
      landed++;
    }
  }
  assert.equal(landed,5);
  const hit=(u,v)=>{
    const [x,z]=koilePoint(u,v);
    return world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  };
  assert.equal(hit(0,0),'prop:koile-jars');
  assert.equal(hit(1.48,0),'prop:koile-basket');
  assert.equal(hit(-3.53,-1.6),null);
});

test('the Koile facing has shallow backed joints and five individually cut coping lips',()=>{
  const wall=load.getObjectByName('koile:poros');
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1));
  const depth=(x,y)=>{
    ray.ray.origin.set(x,y,0);
    const [hit]=ray.intersectObject(wall);
    assert.ok(hit,'open joint at '+[x,y]);
    return hit.distance;
  };
  const spread=values=>Math.max(...values)-Math.min(...values);
  const lips=new Set();
  for(let k=0;k<5;k++){
    const start=-3.048+1.03*k,top=1.30402+.45797*k;
    const samples=[];
    for(let x=start+.05;x<2.08;x+=.009)samples.push(depth(x,top-.194));
    assert.ok(samples.every(d=>d>.38&&d<.413));
    if(k<4)assert.ok(spread(samples)>.016,'unbroken facing at course '+k);
    const lip=Array.from({length:24},(_,i)=>depth(start+.07+i*.037,top+.03));
    assert.ok(spread(lip)>.007);
    lips.add(lip.map(v=>v.toFixed(3)).join());
  }
  assert.equal(lips.size,5);
});

test('the rack and basket stay behind the kerb, and the kerb is one row of blocks',()=>{
  let tris=0;
  const point=new Vector3();
  for(const mesh of load.children){
    const p=mesh.geometry.attributes.position;
    tris+=mesh.geometry.index.count/3;
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(pose);
      const gap=distToPolylineWithTangent(point.x,point.z,road.pts).dist-road.width/2;
      assert.ok(gap>.55,'distance beyond carriageway '+gap);
    }
  }
  assert.ok(tris<20000);
  // One row of kerb blocks, level enough to step on, and nothing of stone in the road before it (B146).
  for(let u=-3;u<3;u+=.25){
    const down=v=>{const [x,z]=koilePoint(u,v);return new Raycaster(new Vector3(x,heightAt(x,z)+1,z),new Vector3(0,-1,0)).intersectObject(kerb)[0]};
    const row=[];for(let v=.2;v<2.4;v+=.05){const hit=down(v);if(hit)row.push([v,hit.face.normal.y])}
    assert.ok(row.some(([,up])=>up>.95),'a flat top at '+u);
    assert.ok(row.at(-1)[0]-row[0][0]<.6,'one row at '+u);
  }
});
