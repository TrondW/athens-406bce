import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BoxGeometry,Color,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {doorstep,addDoorsteps,clearDoorsteps} from '../src/city/threshold-crafts.js';
import {filterStaticInstances,selectForGL} from '../src/world/tree-batches.js';
import {locations} from '../tools/city-scenes.mjs';

test('distance cutoffs use world metres after rebasing and work for either renderer',()=>{
  const mesh=new InstancedMesh(new BoxGeometry(1,1,1),new MeshStandardMaterial(),4);
  const m=new Matrix4(),dye=new Color();
  for(const [i,z] of [-3,-5.6,-8,-14].entries()){
    mesh.setMatrixAt(i,m.makeTranslation(0,0,z));
    mesh.setColorAt(i,dye.setScalar(i*.2));
  }
  mesh.position.set(-600,80,320);
  mesh.scale.setScalar(2);
  mesh.updateMatrixWorld();
  filterStaticInstances(mesh,0,false,10);
  const camera=new PerspectiveCamera(50,1,.1,500);
  const inspect=(z,gl)=>{
    camera.position.copy(mesh.position);
    camera.position.z+=z;
    camera.updateMatrixWorld();
    if(gl)selectForGL(mesh,camera,null);
    else mesh.onBeforeRender(null,null,camera);
    return Array.from({length:mesh.count},(_,i)=>{
      mesh.getColorAt(i,dye);
      return Math.round(dye.r*5);
    });
  };
  assert.deepEqual(inspect(0,true),[0,1]); // Box 1 has its centre past the cutoff.
  assert.deepEqual(inspect(800,false),[]);
  assert.deepEqual(inspect(-20,false),[3]);
  assert.deepEqual(inspect(0,true),[0,1]);
});

test('craft objects sit fully on solved treads, clear of the walking line, including rotated stairs',()=>{
  const templates=new Group();
  const kinds=['marble','pitcher','wool'];
  addDoorsteps(templates,kinds.map(kind=>({kind,x:0,y:0,z:0,rotY:0,scale:1,tint:1})));
  const models=new Map(templates.children.map((m,i)=>[kinds[i],m.geometry.attributes.position]));
  const counts={marble:0,pitcher:0,wool:0};
  for(let i=0;i<128;i++){
    const deme=['industrial_district','kollytos','kydathenaion'][i%3];
    const flight={x:i-60,y:3,z:i*.29,rotY:i*.31,width:1.72,rise:.17,tread:.31,landing:.36,steps:4};
    const item=doorstep(flight,deme,()=>1);
    assert.deepEqual(item,doorstep(flight,deme,()=>1));
    assert.equal(doorstep(flight,deme,()=>3),undefined);
    assert.equal(doorstep({...flight,steps:1},deme,()=>1),undefined);
    assert.equal(doorstep(flight,'attica_suburb',()=>1),undefined);
    if(!item)continue;
    counts[item.kind]++;
    const dx=item.x-flight.x,dz=item.z-flight.z,s=Math.sin(flight.rotY),c=Math.cos(flight.rotY);
    const a=item.rotY-flight.rotY;
    const along=dx*c-dz*s,out=dx*s+dz*c;
    const index=Math.round((flight.y-item.y)/flight.rise);
    const start=flight.landing+(index-1)*flight.tread;
    assert.ok(index>0&&index<flight.steps);
    const p=models.get(item.kind);
    let min=Infinity;
    for(let k=0;k<p.count;k++){
      const x=p.getX(k)*item.scale,z=p.getZ(k)*item.scale;
      const w=Math.abs(along+Math.cos(a)*x+Math.sin(a)*z);
      const d=out-Math.sin(a)*x+Math.cos(a)*z-start;
      min=Math.min(min,p.getY(k)*item.scale+item.y);
      assert.ok(w>.55&&w<flight.width*.5,'walk line and cheek clearance');
      assert.ok(d>.015&&d<flight.tread,'full footprint on tread');
    }
    assert.ok(Math.abs(min-(flight.y-index*flight.rise))<.0001);
  }
  assert.ok(Object.values(counts).every(c=>c>0));
});

test('other houses, terraces and road junctions exclude doorstep details',()=>{
  const houses=[{cx:0,cz:0,halfW:1,halfD:6,rotY:Math.PI/2}];
  const terraces=[{x:-10,z:0,scaleX:10,scaleZ:10,rotY:0}];
  const roads=[{pts:[[10,-10],[10,10]],width:3},{pts:[[13,-10],[13,10]],width:8}];
  const items=[{x:0,z:1.1},{x:-15,z:0},{x:9,z:2},{x:16,z:0},{x:7,z:0}];
  assert.deepEqual(clearDoorsteps(items,houses,terraces,roads),[{x:7,z:0}]);
});

test('all household objects meet their modeled tread and stream in three batches',async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const {doorsteps,stairTiers}=buildAthensNeighborhoods({layoutOnly:true});
  const stairs=new Map(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.11);
  for(const {placements,geometry} of stairTiers){
    const mesh=new Mesh(geometry());
    for(const p of placements){
      const key=Math.floor(p.x/16)+Math.floor(p.z/16)*256;
      if(!stairs.has(key))stairs.set(key,[]);
      stairs.get(key).push({mesh,p});
    }
  }
  for(const item of doorsteps){
    ray.ray.origin.set(item.x,item.y+.1,item.z);
    const key=Math.floor(item.x/16)+Math.floor(item.z/16)*256;
    let supported=false;
    for(const i of [-1,0,1])for(const j of [-256,0,256]){
      for(const {mesh,p} of stairs.get(key+i+j)??[]){
        if(Math.abs(p.x-item.x)>3||Math.abs(p.z-item.z)>3)continue;
        mesh.position.set(p.x,p.y,p.z);
        mesh.scale.set(p.scaleX,p.scaleY,p.scaleZ);
        mesh.rotation.y=p.rotY;
        mesh.updateMatrixWorld();
        if(ray.intersectObject(mesh).some(hit=>Math.abs(hit.point.y-item.y)<.0001))supported=true;
      }
    }
    assert.ok(supported,item.kind+' at '+item.x+', '+item.z);
  }
  const root=new Group();
  addDoorsteps(root,doorsteps);
  assert.equal(root.children.length,3);
  const camera=new PerspectiveCamera(50,16/9,.1,1500);
  for(const id of ['melite','kollytos','kydathenaion']){
    let peak=0;
    for(const view of locations.find(s=>s.id===id).views){
      if(!view.posXZ)continue;
      const point=([x,z],dh)=>new Vector3(x,heightAt(x,z)+dh,z);
      camera.position.copy(point(view.posXZ,view.dy));
      camera.lookAt(point(view.targetXZ,view.tdy));
      camera.fov=view.fov;
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      let triangles=0;
      for(const mesh of root.children){
        selectForGL(mesh,camera,null);
        triangles+=mesh.count*mesh.geometry.attributes.position.count/3;
      }
      peak=Math.max(peak,triangles);
    }
    assert.ok(peak>0&&peak<20000,id+' peak '+peak);
  }
});

test('terrace vessels sit on their own stone coping and clear nearby stair cheeks',async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const {terraceItems,stairTiers,terraces}=buildAthensNeighborhoods({layoutOnly:true});
  const root=new Group();
  addDoorsteps(root,terraceItems);
  const jar=root.getObjectByName('neighborhoods:doorsteps-hydria');
  assert.ok(jar.count>175&&jar.count<380);
  assert.ok(jar.userData.filteredTrees);
  const model=terraces.geometry();
  model.computeBoundingBox();
  const deck=model.boundingBox.max.y;
  const shapes=new Map();
  for(const m of root.children){
    m.geometry.computeBoundingBox();
    const points=m.geometry.attributes.position;
    let extent=0;
    for(let i=0;i<points.count;i++)extent=Math.max(extent,Math.hypot(points.getX(i),points.getZ(i)));
    assert.equal(m.geometry.boundingBox.min.y,0);
    shapes.set(m.name.split('-').at(-1),extent);
  }
  const supports=new Set(terraces.placements);
  for(const {x,y,z,support:t,scale,kind,radius} of terraceItems){
    assert.ok(supports.has(t));
    assert.ok(Math.abs(t.y+deck-y)<.0001);
    assert.ok(shapes.get(kind)*scale<=radius);
    const c=Math.cos(t.rotY),s=Math.sin(t.rotY);
    const u=(x-t.x)*c-(z-t.z)*s,v=(x-t.x)*s+(z-t.z)*c;
    assert.ok(Math.abs(u)+radius<t.scaleX/2-1.2);
    assert.ok(v-radius>t.scaleZ/2-.9);
    assert.ok(v+radius<t.scaleZ*.518-.419);
  }
  for(const t of stairTiers){
    const g=t.geometry();
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    for(const p of t.placements){
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
      for(const item of terraceItems){
        const dx=item.x-p.x,dz=item.z-p.z;
        if(Math.abs(dx)>12||Math.abs(dz)>12)continue;
        const u=dx*c-dz*s,v=dx*s+dz*c;
        assert.ok(u<min.x*p.scaleX-item.radius||u>max.x*p.scaleX+item.radius||
          v<min.z-item.radius||v>max.z+item.radius);
      }
    }
  }
});
