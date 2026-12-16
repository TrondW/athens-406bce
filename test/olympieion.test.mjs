import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildUnfinishedOlympieion} from '../src/world/athens_monuments.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {SHOTS} from '../tools/city-views.mjs';
import {olympieionFloor} from '../src/arch/olympieion-plan.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const spec=MONUMENTS_406BCE.olympieion_unfinished;
let site,walk;
const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    site=buildUnfinishedOlympieion();
    site.updateMatrixWorld(true);
    walk=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});
function sample(x,z){
  const p=site.localToWorld(new Vector3(x,0,z));
  const h=walk(p.x,p.z);
  return {y:h-p.y,hit:world.resolveCapsule(p.x,p.z,h).hitTag,ground:heightAt(p.x,p.z)-p.y};
}
test('two low steps sit below the open centre of the idle precinct',()=>{
  for(const s of [-1,1]){
    const step=[20.75,20.22,19.5].map(x=>sample(s*x,1.2).y);
    assert.ok(Math.abs(step[0])<.001);
    assert.ok(Math.abs(step[1]-.19)<.015);
    assert.ok(Math.abs(step[2]-.38)<.015);
  }
  for(let z=-51;z<=51;z+=.25){
    const p=sample(0,z);
    assert.ok(Math.abs(p.y-.38)<.001);
    assert.equal(p.hit,null);
  }
});
test('the eastern stair joins both surviving courses without a drop to terrain',()=>{
  for(const x of [-3,-1,0,1,3]){
    let last=sample(x,50);
    for(let z=50.05;z<60;z+=.05){
      const p=sample(x,z);
      assert.ok(Math.abs(p.y-last.y)<.205,'rise at '+[x,z,p.y,last.y]);
      assert.equal(p.hit,null);
      last=p;
    }
    assert.ok(Math.abs(last.y-last.ground)<.019);
  }
});
test('nine separate limestone drums have irregular shoulders, a dressing band and recessed beds',()=>{
  const m=site.getObjectByName('olympieion:abandoned-drums');
  const height=(x,z)=>{
    const ray=new Raycaster(site.localToWorld(new Vector3(x,4,z)),new Vector3(0,-1,0));
    return ray.intersectObject(m)[0].point.y-site.position.y;
  };
  for(const [x,z,h] of spec.drums){
    const floor=sample(x,z);
    assert.equal(floor.hit,'monument:olympieion-drum');
    assert.ok(Math.abs(height(x+1,z)-floor.y-h)<.001);
    assert.ok(Math.abs(height(x+.1,z+.08)-floor.y-h+.022)<.001);
  }
});
test('the camera clears each low drum and follows the actual stepped profile of both walls',()=>{
  const floor=olympieionFloor(spec,heightAt);
  assert.ok(Math.abs(floor-site.position.y-.38)<.001);
  function arm(x,z,h){
    const segment=[-2.5,2.5].flatMap(offset=>site.localToWorld(
      new Vector3(x+offset,.38+h,z)).toArray());
    return world.raycastCameraArm(...segment,.05);
  }
  for(const [x,z,h] of spec.drums){
    assert.ok(arm(x,z,h-.1)<1);
    assert.equal(arm(x,z,h+.08),1);
  }
  const blocks=site.getObjectByName('olympieion:incomplete-courses');
  for(const x of [-spec.courses.offset,spec.courses.offset]){
    for(const [z,h] of [[-37,1.56],[-27,1.04],[0,.52],[19,1.04],[36,1.56]]){
      // A ray can land on the chamfer of a single dressed stone.
      const top=Math.max(...[-.16,0,.16].map(d=>{
        const pos=site.localToWorld(new Vector3(x,4,z+d));
        const hit=new Raycaster(pos,new Vector3(0,-1,0)).intersectObject(blocks)[0];
        return hit?.point.y??-Infinity;
      }));
      assert.ok(Math.abs(top-floor-h)<.001);
      assert.ok(arm(x,z,h-.1)<1);
      assert.equal(arm(x,z,h+.08),1);
    }
  }
});
test('soil varies along the worn path without lifting or folding the walking surface',()=>{
  const fill=site.getObjectByName('olympieion:exposed-fill');
  assert.equal(fill.userData.castShadow,false);
  assert.ok(fill.receiveShadow);
  const {normal,position,color,uv}=fill.geometry.attributes;
  assert.ok(fill.material.map&&fill.material.normalMap&&fill.material.roughnessMap&&fill.material.vertexColors);
  assert.equal(uv.count,position.count);
  assert.equal(color.count,position.count);
  let low=Infinity,high=-Infinity;
  const warp=new Set();
  for(let i=0;i<position.count;i++){
    assert.ok(normal.getY(i)>.99);
    assert.ok(Math.abs(position.getY(i)-.38)<.0001);
    low=Math.min(low,color.getX(i));
    high=Math.max(high,color.getX(i));
    const x=position.getX(i),z=position.getZ(i);
    warp.add(Math.round(100*(uv.getX(i)-.47*x-.19*z)));
  }
  assert.ok(high-low>.42&&warp.size>12);
});

test('the retaining walls cast shadows without buried back faces below the exposed soil',()=>{
  const podium=site.getObjectByName('olympieion:archaic-foundations');
  assert.ok(podium.castShadow);
  for(const x of [-16,-8,0,8,16])for(const z of [-49,0,49]){
    const eye=site.localToWorld(new Vector3(x,.012,z));
    const ray=new Raycaster(eye,new Vector3(0,1,0),0,.4);
    assert.equal(ray.intersectObject(podium).length,0);
  }
});
test('ambient contact follows each embedded drum foot without darkening the open path',()=>{
  const fill=site.getObjectByName('olympieion:exposed-fill');
  const mat=createGLFinishes().convert(fill.material,fill);
  const atlas=mat.aoMap;
  assert.equal(atlas,fill.material.aoMap);
  assert.equal(atlas.channel,1);
  const {data,width,height}=atlas.image;
  assert.ok(data.length===width*height&&data.length<750000);
  function ambient(x,z){
    const eye=site.localToWorld(new Vector3(x,1,z));
    const [hit]=new Raycaster(eye,new Vector3(0,-1,0)).intersectObject(fill);
    const {x:u,y:v}=hit.uv1;
    return data[Math.floor(v*height)*width+Math.floor(u*width)]/255;
  }
  for(const [x,z] of spec.drums)for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const read=r=>ambient(x+r*Math.cos(angle),z+r*Math.sin(angle));
    assert.ok(read(1.17)<.44);
    assert.ok(read(1.3)>.68&&read(1.3)<.89);
    assert.ok(read(1.61)>.966);
  }
  for(let z=-49;z<=49;z++)assert.equal(ambient(0,z),1);
});
test('the southern view looks past an unfinished drum at standing eye height',()=>{
  const shot=SHOTS.find(v=>v.id===82);
  const [x,z]=shot.posXZ,[tx,tz]=shot.targetXZ;
  const eye=new Vector3(x,heightAt(x,z)+shot.dy,z);
  const aim=new Vector3(tx,heightAt(tx,tz)+shot.tdy,tz);
  const feet=walk(x,z),rise=eye.y-feet;
  assert.ok(rise>1.5&&rise<1.76);
  assert.equal(world.resolveCapsule(x,z,feet).hitTag,null);
  const local=site.worldToLocal(eye.clone());
  assert.ok(local.x<0&&Math.abs(local.x)<spec.W/2&&Math.abs(local.z)<spec.L/2);
  const ray=new Raycaster(eye,aim.clone().sub(eye).normalize(),0,eye.distanceTo(aim));
  assert.equal(ray.intersectObject(site,true).length,0);
  const nearest=Math.min(...spec.drums.map(([u,v])=>Math.hypot(local.x-u,local.z-v)));
  assert.ok(nearest>4&&nearest<7);
});
test('stone, weathering and grass stay batched separately from the walking surface',()=>{
  let tris=0,count=0;
  site.traverse(m=>{
    if(!m.isMesh)return;
    count++;
    tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    if(m.name==='olympieion:incomplete-courses'||m.name==='olympieion:dry-grass'){
      assert.equal(m.userData.walkable,undefined);
      assert.ok(m.geometry.attributes.color);
    }
  });
  assert.ok(count<=8&&tris<30000);
});
