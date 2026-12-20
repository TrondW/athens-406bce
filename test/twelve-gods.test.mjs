import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {twelveGodsPlan,twelveGodsBasin} from '../src/arch/twelve-gods.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildTwelveGodsAltar} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {cameras,SHOTS} from '../tools/city-views.mjs';

const site=MONUMENTS_406BCE.altar_twelve_gods,world=new AthensCollisionWorld();
const {fetch,document,Image}=globalThis;
let shrine;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
  const ctx=new Proxy({},{get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Image=class {};
  shrine=buildTwelveGodsAltar();
}finally{
  for(const [k,v] of Object.entries({fetch,document,Image})){
    if(v===undefined)delete globalThis[k];
    else globalThis[k]=v;
  }
}
world.populateMonumentsAndProps();
shrine.updateMatrixWorld(true);
const plan=twelveGodsPlan(site,heightAt);
const point=(x,z,y=0)=>shrine.localToWorld(new Vector3(x,y,z));
const mesh=key=>shrine.getObjectByName('TwelveGods:shrine-'+key);
const near=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<=e,a+' vs '+b);
const hit=(x,z)=>world.resolveCapsule(x,z,plan.floor).hitTag;

test('the longer Twelve Gods sill faces west and the low parapet is supported on every return',()=>{
  const box=mesh('poros-sill').geometry.boundingBox;
  near(box.max.x-box.min.x,9.85);
  near(box.max.z-box.min.z,9.35);
  assert.ok(point(0,-plan.zRail).x<site.enu[0]-4);
  assert.ok(point(plan.xRail,0).z<site.enu[1]-4);
  const ray=new Raycaster();
  for(const s of plan.solids){
    const {x,z}=point(s.x,s.z);
    assert.equal(hit(x,z),'monument:twelve-gods-'+s.tag);
    if(s.tag==='altar')continue;
    // Sample in the body of a cap block, clear of the joint over each post.
    const du=s.w>s.d ? .35 : 0,dv=s.w>s.d ? 0 : .35;
    ray.set(point(s.x+du,s.z+dv,2),new Vector3(0,-1,0));
    const top=ray.intersectObject(mesh('limestone-posts'))[0];
    const base=ray.intersectObject(mesh('poros-sill'))[0];
    near(top.point.y,plan.floor+plan.top);
    near(base.point.y,plan.floor+.052);
    const section=s.w>s.d?[s.x,s.z+plan.sill/2]:[s.x+plan.sill/2,s.z];
    const p=point(...section);
    assert.ok(heightAt(p.x,p.z)<base.point.y);
  }
  const basin=shrine.worldToLocal(new Vector3(twelveGodsBasin.x,plan.floor,twelveGodsBasin.z));
  assert.ok(basin.z+.68 < -site.L/2);
  assert.equal(hit(twelveGodsBasin.x,twelveGodsBasin.z),'prop:twelve-gods-basin');
});

test('both gates and both ways around the altar are walkable, including the actual street approach',()=>{
  const {walkableHeightAt:height}=buildAthensCrowds(null,{monuments:shrine},{people:false});
  for(const side of [-1,1]){
    let previous;
    for(let i=-130;i<=130;i++){
      const u=i/20,v=side*Math.max(0,Math.min(2.15,4-Math.abs(u)));
      const {x,z}=point(v,u),h=height(x,z);
      assert.equal(world.resolveCapsule(x,z,h).hitTag,null);
      if(previous!==undefined)near(h,previous,.13);
      if(Math.abs(u)<4.66)near(h,plan.floor,.015);
      previous=h;
    }
  }
  for(const name of ['thaleia','flowers','trader','bazaar']){
    const [x,z]=cameras[name];
    near(height(x,z),heightAt(x,z),.016);
    assert.equal(hit(x,z),null);
  }
});

test('the altar remains visible over the parapet from shot 31 and the paving is the only walkable mesh',()=>{
  const {posXZ:[x,z],dy}=SHOTS.find(s=>s.id===31);
  const origin=new Vector3(x,heightAt(x,z)+dy,z);
  const ray=new Raycaster(origin,point(0,0,1.04).sub(origin).normalize());
  assert.equal(ray.intersectObject(shrine)[0].object,mesh('altar-ash'));
  assert.deepEqual(shrine.children.filter(m=>m.userData.walkable),[mesh('poros-paving')]);
  let triangles=0;
  for(const m of shrine.children){
    assert.ok(m.castShadow&&m.receiveShadow);
    assert.ok(m.userData.noMerge);
    const {index,attributes:{position,normal,uv,color}}=m.geometry;
    for(const attr of [normal,uv,color]){
      assert.equal(attr.count,position.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      const area=(uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))-
                 (uv.getY(b)-uv.getY(a))*(uv.getX(c)-uv.getX(a));
      assert.ok(Math.abs(area)>1e-10,m.name+' collapsed texture triangle '+i/3);
    }
    triangles+=index.count/3;
  }
  assert.ok(triangles<12000);
});

test('a cold, rough bed shades the stone without spilling beyond the altar top',()=>{
  const ash=mesh('altar-ash'),block=mesh('limestone-altar');
  const {position:p,color,normal}=ash.geometry.attributes;
  let charcoal=0,flakes=0,buried=0;
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(p.getX(i))<.784&&Math.abs(p.getZ(i))<.541);
    assert.ok(normal.getY(i)>0);
    if(p.getY(i)<.994)buried++;
    else if(color.getX(i)<.28)charcoal++;
    else if(color.getX(i)>1.5)flakes++;
  }
  assert.ok(charcoal>90&&flakes>90&&buried>100);
  function surface(x,z){
    const ray=new Raycaster(point(x,z,1.4),new Vector3(0,-1,0));
    const {face,point:q}=ray.intersectObject(block)[0];
    near(q.y,plan.floor+.994);
    return block.geometry.attributes.color.getX(face.a);
  }
  assert.ok(surface(.16,0)<.53);
  assert.ok(surface(.70,.47)>.9);
});
