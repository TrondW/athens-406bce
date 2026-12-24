import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  BufferGeometry,Float32BufferAttribute,Group,InstancedMesh,Matrix4,MeshBasicMaterial,
  PerspectiveCamera,Raycaster,Sphere,Vector3,
} from 'three';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {roomVisibility} from '../src/core/gl-rooms.js';
import {filterStaticInstances,selectForGL} from '../src/world/tree-batches.js';

function district(geometry,index,placement=new Matrix4()){
  const root=new Group(),wall=new InstancedMesh(geometry,new MeshBasicMaterial(),1);
  wall.name='neighborhoods:arch'+index+'-wall:q1_1';
  wall.userData.isNeighborhoodFull=true;
  wall.setMatrixAt(0,placement);
  root.add(wall);
  root.updateMatrixWorld();
  return {root,wall,pass:roomVisibility([],root)};
}
function panel(){
  const g=new BufferGeometry();
  const p=[];
  for(const [a,b] of [[-5,-1],[1,5]])
    p.push(a,4,-5,a,0,-5,b,4,-5,a,0,-5,b,0,-5,b,4,-5);
  return g.setAttribute('position',new Float32BufferAttribute(p,3));
}

test('open shop, headroom and near plane remain clear after rebasing and switching wall cells',()=>{
  const {root,wall,pass}=district(panel(),2);
  const eye=new PerspectiveCamera(66,1.8,.12,1000);
  const hidden=(x,y,z,r=.04)=>pass.occluded(new Sphere(new Vector3(x,y,z),r),root.matrixWorld);
  const model=new InstancedMesh(panel(),new MeshBasicMaterial(),1);
  model.geometry.boundingSphere=new Sphere(new Vector3(),.05);
  model.setMatrixAt(0,new Matrix4().makeTranslation(6,2,-10));
  filterStaticInstances(model,0);
  for(const origin of [0,-1024]){
    root.position.set(origin,0,origin);
    root.updateMatrixWorld();
    model.matrixWorld.copy(root.matrixWorld);
    eye.position.set(origin,2,origin);
    eye.updateMatrixWorld();
    assert.ok(pass.begin(eye));
    // What was seen in the round before is drawn for some views more (sight.js).
    for(let k=0;k<30;k++)pass.begin(eye);
    assert.ok(hidden(6,2,-10));
    assert.ok(!hidden(0,2,-10));
    assert.ok(!hidden(2.3,2,-10,.5));
    assert.ok(!hidden(6,6,-10));
    assert.ok(!hidden(1.5,2,-3));
    selectForGL(model,eye,null,eye.projectionMatrix,pass);
    assert.equal(model.count,0);
    wall.visible=false;
    pass.begin(eye);
    selectForGL(model,eye,null,eye.projectionMatrix,pass);
    assert.ok(!hidden(6,2,-10));
    assert.equal(model.count,1);
    wall.visible=true;
    wall.material.transparent=true;
    assert.equal(pass.begin(eye),false);
    wall.material.transparent=false;
    eye.position.z=origin-4.85;
    eye.updateMatrixWorld();
    assert.equal(pass.begin(eye),false);
  }
});

test('every rejected ray hits opaque plaster on all 18 housing models',()=>{
  const eye=new PerspectiveCamera(57,1.78,.12,1000);
  const ray=new Raycaster(),p=new Vector3(),bound=new Sphere(p,.015);
  const arches=buildHouseArchetypes();
  assert.equal(arches.length,18);
  let skipped=0,total=0;
  for(const [i,{wall:g}] of arches.entries()){
    const pose=new Matrix4().makeRotationY(i*.58).scale(new Vector3(.72,1.12,1.28));
    const {root,wall,pass}=district(g,i,pose);
    let count=0;
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      eye.position.set(14*Math.cos(a),2.3+Math.sin(2*a),14*Math.sin(a));
      eye.lookAt(0,3,0);
      eye.updateMatrixWorld();
      pass.begin(eye);
      for(let j=-7;j<=7;j++)for(let u=-12;u<=12;u++){
        ray.setFromCamera({x:u/16,y:j/16},eye);
        ray.ray.at(37,p);
        total++;
        if(!pass.occluded(bound,root.matrixWorld))continue;
        const hit=ray.intersectObject(wall)[0];
        assert.ok(hit&&hit.distance<37,'uncovered ray at '+[i,k,j,u]);
        count++;
      }
    }
    assert.ok(count>50,'no supported surfaces on '+i);
    skipped+=count;
  }
  assert.equal(total,81000);
  assert.ok(skipped>10000);
});

test('split curtain panels respect the gate, grade, camera origin and changes to the active mesh',async()=>{
  const {Mesh}=await import('three');
  const root=new Group(),g=new BufferGeometry(),p=[];
  for(const [x,z,h] of [[-43,-90,2],[-23,-90,2],[3,-90,3],[23,-90,3]]){
    const a=[x,h,z],b=[x+20,h,z],c=[x+20,h+8,z],d=[x,h+8,z];
    p.push(...a,...b,...c,...a,...c,...d);
  }
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setIndex(Array.from({length:p.length/3},(_,i)=>i));
  const wall=new Mesh(g,new MeshBasicMaterial({name:'themistoclean-wall-mudbrick-pbr'}));
  wall.name='themistoclean-city-wall:batched-shadow';
  root.add(wall);
  const filter=roomVisibility([],root),eye=new PerspectiveCamera(65,16/9,.12,2000);
  const hidden=(x,y,z,r=.15)=>filter.occluded(new Sphere(new Vector3(x,y,z),r),root.matrixWorld);
  for(const offset of [0,1024]){
    root.position.set(offset,0,offset);
    root.updateMatrixWorld();
    eye.position.set(offset,6,offset);
    eye.updateMatrixWorld();
    assert.ok(filter.begin(eye));
    assert.ok(hidden(60,6,-360)&&hidden(-60,6,-360));
    assert.ok(!hidden(0,6,-360)&&!hidden(12,6,-360,4));
    assert.ok(!hidden(60,26,-360)&&!hidden(-60,-11,-360));
    assert.ok(!hidden(10,6,-75));
    wall.visible=false;assert.equal(filter.begin(eye),false);wall.visible=true;
    wall.material.transparent=true;assert.equal(filter.begin(eye),false);wall.material.transparent=false;
    g.setDrawRange(0,6);assert.equal(filter.begin(eye),false);g.setDrawRange(0,Infinity);
  }
  root.remove(wall);
  assert.equal(filter.begin(eye),false);
  root.add(wall);
  wall.material.wireframe=true;
  assert.equal(filter.begin(eye),false);
  wall.material.wireframe=false;
  assert.ok(filter.begin(eye));
  g.index.needsUpdate=true;
  assert.equal(filter.begin(eye),false);
});
