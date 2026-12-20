import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  DirectionalLight,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,
  PerspectiveCamera,Raycaster,Scene,Sphere,SphereGeometry,Vector3,
} from 'three';
import {buildSouthStoa,buildAsclepieion} from '../src/world/athens_monuments.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {asclepieionPlan} from '../src/arch/asclepieion.js';
import {southStoaPlan} from '../src/arch/south-stoa.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {SHOTS} from '../tools/city-views.mjs';
import {roomVisibility} from '../src/core/gl-rooms.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';

const a=asclepieionPlan(),s=southStoaPlan(MONUMENTS_406BCE.south_stoa_i);
const world=new Group();
let slope,south;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    slope=buildAsclepieion();
    south=buildSouthStoa();
    world.add(slope,south);
  }finally{
    for(const [k,v] of Object.entries({fetch,document,Image})){
      if(v===undefined)delete globalThis[k];else globalThis[k]=v;
    }
  }
});

function fixture(){
  const camera=new PerspectiveCamera(55,16/9,.12,20000);
  const filter=roomVisibility([],world);
  function move(hall,p){
    camera.position.copy(p).applyMatrix4(hall.matrixWorld);
    camera.updateMatrixWorld();
    return filter.begin(camera);
  }
  const hidden=(hall,p,r=.05)=>filter.occluded(new Sphere(p,r),hall.matrixWorld);
  return {camera,filter,move,hidden};
}

test('only the two interior shots on the city circuit activate the room filter before and after rebasing',()=>{
  const {camera,move,hidden}=fixture();
  for(const shift of [0,512]){
    world.position.set(shift,-128,-shift);
    world.updateMatrixWorld(true);
    for(const {id,posXZ:[x,z],dy,fov} of SHOTS){
      camera.fov=fov;
      camera.updateProjectionMatrix();
      const p=new Vector3(x,heightAt(x,z)+dy,z);
      assert.equal(move(world,p),id===9||id===40,'camera '+id);
      const hall=id===9?slope:south;
      const q=hall.worldToLocal(p.clone().add(world.position));
      const behind=q.clone().add(new Vector3(0,0,-80));
      assert.equal(hidden(hall,behind,1),id===9||id===40);
      assert.equal(hidden(hall,q,1.8),false);
    }
  }
});

test('all 18 rooms retain grazing door, roof and floor rays and partially visible objects',()=>{
  world.updateMatrixWorld(true);
  const {move,hidden}=fixture();
  const rooms=[
    ...a.rooms.map(r=>({hall:slope,...r,half:a.span/2,side:a.span/2,bottom:0,top:a.wallH,width:a.doorW,h:a.doorH})),
    ...s.rooms.filter(r=>r.number&&r.number!==8).map(r=>({
      hall:south,...r,half:(r.north-r.south)/2,side:(r.west-r.east)/2,z:(r.south+r.north)/2,
      bottom:s.floor,top:s.floor+s.wallH,width:1.2,h:s.doorH,
    })),
  ];
  assert.equal(rooms.length,18);
  for(const {hall,x,z,half,side,bottom,top,width,h,door} of rooms){
    for(const u of [-side+.61,0,side-.61])for(const v of [-half+.61,half-.61]){
      const p=new Vector3(x+u,bottom+1.62,z+v);
      assert.equal(move(hall,p),true);
      const exits=[];
      for(const dx of [-1,1])for(const dy of [0,h]){
        exits.push(new Vector3(door+dx*width/2,bottom+dy,z+half));
        for(const y of [bottom,top])exits.push(new Vector3(x+dx*side,y,z+(dy===0?-half:half)));
      }
      for(const exit of exits)for(const t of [1.02,7,220]){
        const q=p.clone().lerp(exit,t);
        assert.equal(hidden(hall,q),false);
        q.x+=.66;
        assert.equal(hidden(hall,q,.68),false);
      }
      assert.ok(hidden(hall,p.clone().add(new Vector3(80,0,0))));
    }
  }
});

test('thresholds, near-plane crossings and Room VIII with its shared anteroom use normal visibility',()=>{
  world.updateMatrixWorld(true);
  const {camera,move}=fixture();
  for(const r of s.rooms){
    if(!r.number||r.number===8)assert.equal(move(south,new Vector3(r.x,2,r.north-2)),false);
    if(r.door)for(const z of [r.north-.15,r.north,r.north+1.2])
      assert.equal(move(south,new Vector3(r.door,2,z)),false);
  }
  const p=new Vector3(a.rooms[1].x,1.6,a.rooms[1].z);
  assert.ok(move(slope,p));
  camera.near=.45;camera.updateProjectionMatrix();
  assert.equal(move(slope,p),false);
  camera.near=.16;camera.fov=150;camera.aspect=4;camera.updateProjectionMatrix();
  assert.equal(move(slope,p),false);
});

test('hidden street rays meet the built masonry before reaching the rejected object',()=>{
  world.updateMatrixWorld(true);
  const {move,hidden}=fixture();
  const ray=new Raycaster();
  for(const hall of [slope,south]){
    const walls=(hall===slope?['Asclepieion:plaster','Asclepieion:shrine-stonework','Asclepieion:doorways-and-beams']
      :['South Stoa I:plaster','South Stoa I:poros','South Stoa I:lintels']).map(name=>hall.getObjectByName(name));
    const rooms=hall===slope?a.rooms:s.rooms.filter(r=>r.number&&r.number!==8);
    for(const r of rooms){
      const p=new Vector3(r.x+.35,hall===slope?1.62:s.floor+1.62,r.z??(r.north+r.south)/2);
      assert.ok(move(hall,p));
      let rejected=0;
      for(let i=0;i<48;i++){
        const angle=i*Math.PI/24;
        const d=new Vector3(Math.sin(angle),.31*Math.cos(5*angle),Math.cos(angle));
        if(!hidden(hall,p.clone().addScaledVector(d,40)))continue;
        ray.set(p.clone().applyMatrix4(hall.matrixWorld),d.transformDirection(hall.matrixWorld));
        const hit=ray.intersectObjects(walls)[0];
        assert.ok(hit&&hit.distance<6,'open ray at '+[p.x,p.z,i]);
        rejected++;
      }
      assert.ok(rejected>34);
    }
  }
});

test('a closed wall hides exterior draws only for the eye, preserving sun casters and reflections',()=>{
  const scene=new Scene(),sun=new DirectionalLight();
  const {camera,filter}=fixture(),pass=createBatchPass(sun,camera);
  const g=new SphereGeometry(.25,32,20),mat=new MeshBasicMaterial();
  const solid=new Mesh(g,mat),batch=new InstancedMesh(g,mat,8);
  g.computeBoundingSphere();
  for(let i=0;i<8;i++)batch.setMatrixAt(i,new Matrix4().makeTranslation(i*.5-2,0,0));
  batch.userData.staticPlacements=true;
  solid.castShadow=batch.castShadow=sun.castShadow=true;
  prepareGLBatch(batch);
  assert.ok(batch.userData.filteredTrees);
  pass.terrain=filter;
  pass.batches.push(batch);pass.solids.push(solid);
  scene.add(world,camera,solid,batch,sun,sun.target);
  scene.updateMatrixWorld();
  const {x,z}=a.rooms[1];
  camera.position.copy(slope.localToWorld(new Vector3(x,1.62,z)));
  solid.position.copy(slope.localToWorld(new Vector3(x,1.62,z-40)));
  batch.position.copy(solid.position);
  camera.lookAt(solid.position);
  sun.position.copy(solid.position).add(new Vector3(0,20,5));
  sun.target.position.copy(solid.position);
  scene.updateMatrixWorld();
  function check(cam,shadow,count,visible){
    pass.beforeRender({shadowMap:{enabled:true,needsUpdate:shadow}},scene,cam);
    assert.equal(batch.count,count);
    assert.equal(solid.visible,visible);
    pass.restore();
    assert.ok(solid.visible);
  }
  check(camera,false,0,false);
  check(camera,true,8,true);
  check(camera.clone(),false,8,true);
  check(camera,false,0,false);
});
