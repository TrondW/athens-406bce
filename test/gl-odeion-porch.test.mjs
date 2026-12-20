import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,PerspectiveCamera,Raycaster,Sphere,Vector3} from 'three';
import {buildOdeionOfPericles} from '../src/world/athens_monuments.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {odeionPlan} from '../src/arch/odeion.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {SHOTS} from '../tools/city-views.mjs';
import {roomVisibility} from '../src/core/gl-rooms.js';

const plan=odeionPlan(MONUMENTS_406BCE.odeion_pericles);
const world=new Group();
let hall,filter;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    hall=buildOdeionOfPericles();
    world.add(hall);
    filter=roomVisibility([],world);
  }finally{
    for(const [k,v] of Object.entries({fetch,document,Image})){
      if(v===undefined)delete globalThis[k];else globalThis[k]=v;
    }
  }
});
const camera=new PerspectiveCamera(48,16/9,.45,2500);
function at(position){
  camera.position.copy(position).applyMatrix4(hall.matrixWorld);
  camera.updateMatrixWorld();
  return filter.begin(camera);
}
const hidden=(position,r=.05)=>filter.occluded(new Sphere(position,r),hall.matrixWorld);

test('only v003 enters the Odeion porch and it keeps the entire colonnade visible',()=>{
  for(const near of [.12,.45])for(const shift of [0,512]){
    camera.near=near;
    world.position.set(shift,-128,-shift);
    world.updateMatrixWorld(true);
    for(const {id,posXZ:[x,z],dy,fov} of SHOTS){
      camera.fov=fov;
      camera.updateProjectionMatrix();
      const eye=hall.worldToLocal(new Vector3(x,heightAt(x,z)+dy,z).add(world.position));
      assert.equal(at(eye),id===3,'camera '+id);
      if(id!==3)continue;
      for(const side of [-1,1])for(const y of [0,7.2]){
        const exit=new Vector3(side*(plan.W/2-plan.thickness),y,plan.L/2);
        for(const t of [1,3,12]){
          assert.equal(hidden(eye.clone().lerp(exit,t)),false);
          const fringe=eye.clone().lerp(exit,t);
          fringe.x+=.79*side;
          assert.equal(hidden(fringe,.8),false);
        }
      }
      assert.equal(hidden(eye.clone().add(new Vector3(0,0,-160)),8),true);
    }
  }
});

test('every rejected sightline meets the actual back wall or a return',()=>{
  const walls=[];
  hall.traverse(m=>{if(m.name==='Odeion:hall'||m.name==='Odeion:return')walls.push(m)});
  assert.equal(walls.length,3);
  const ray=new Raycaster();
  camera.fov=48;
  camera.near=.45;
  camera.updateProjectionMatrix();
  for(const x of [-29,-12,0,9.6,28]){
    const eye=new Vector3(x,1.64,31.7);
    assert.ok(at(eye));
    let total=0;
    for(let i=0;i<96;i++)for(const pitch of [-.1,0,.08,.4]){
      const a=i*Math.PI/48,d=new Vector3(Math.sin(a),pitch,Math.cos(a));
      if(!hidden(eye.clone().addScaledVector(d,90)))continue;
      ray.set(camera.position,d.transformDirection(hall.matrixWorld));
      const hit=ray.intersectObjects(walls)[0];
      assert.ok(hit&&hit.distance<70,'open ray '+[x,i,pitch]);
      total++;
    }
    assert.ok(total>120);
  }
  for(const z of [plan.back,plan.L/2,plan.L/2+1]){
    assert.equal(at(new Vector3(0,1.64,z)),false);
  }
});
