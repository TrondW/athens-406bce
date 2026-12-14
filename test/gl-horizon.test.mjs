import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,MeshStandardMaterial,Mesh,DirectionalLight,Object3D,PerspectiveCamera,Matrix4,Sphere,Vector3,Float32BufferAttribute} from 'three';
import {terrainHorizon} from '../src/core/gl-horizon.js';
import {createBatchPass} from '../src/core/gl-batches.js';

function ridge(pass=false){
  const points=[];
  for(let z=-128;z<=128;z+=4)for(let x=-128;x<=128;x+=4)
    points.push(x,(z>=-68&&z<=-16&&(!pass||Math.abs(x)>6))?18:0,z);
  const root=new Object3D(),eye=new PerspectiveCamera(70,1,.1,500);
  eye.position.set(0,2,0);eye.updateMatrixWorld();
  const terrain=terrainHorizon(new Float32BufferAttribute(points,3),root);
  return {root,eye,terrain};
}
const unit=new Matrix4();
const target=(y=3,r=1)=>new Sphere(new Vector3(0,y,-100),r);

test('a whole object must fall behind the ridge, even with displaced origin',()=>{
  const {eye,terrain,root}=ridge();
  assert.ok(terrain.begin(eye));
  assert.ok(terrain.occluded(target(),unit));
  assert.ok(!terrain.occluded(target(96),unit));
  assert.ok(!terrain.occluded(target(3,96),unit));
  assert.ok(!terrain.occluded(new Sphere(new Vector3(0,1,-11),1),unit));
  eye.position.x=root.position.x=512;
  eye.updateMatrixWorld();root.updateMatrixWorld();
  assert.ok(terrain.begin(eye));
  assert.ok(terrain.occluded(target(),root.matrixWorld));
  assert.ok(!terrain.occluded(target(96),root.matrixWorld));
});

test('a gap and uncertain camera elevations keep distant surfaces visible',()=>{
  const {eye,terrain}=ridge(true);
  assert.ok(terrain.begin(eye));
  assert.ok(!terrain.occluded(target(),unit));
  eye.position.set(24,2,-32);eye.updateMatrixWorld();
  assert.ok(!terrain.begin(eye));
  eye.position.x=500;eye.updateMatrixWorld();
  assert.ok(!terrain.begin(eye));
  assert.ok(!terrain.occluded(target(),unit));
});

test('a terrain rejection only applies to the eye draw and cannot drop a visible shadow',()=>{
  const {eye,terrain}=ridge();
  const m=new Mesh(new BoxGeometry(2,2,2),new MeshStandardMaterial());
  m.position.set(0,2,-100);m.updateMatrixWorld();m.geometry.computeBoundingSphere();
  const sun=new DirectionalLight();
  sun.position.set(0,30,-100);sun.target.position.copy(m.position);
  sun.castShadow=true;
  sun.updateMatrixWorld();sun.target.updateMatrixWorld();
  const pass=createBatchPass(sun,eye);pass.terrain=terrain;
  pass.solids.push(m);
  const renderer={shadowMap:{enabled:true,needsUpdate:true}};
  pass.beforeRender(renderer,null,eye);
  assert.equal(m.visible,false);
  assert.equal(pass.stats.hidden,1);
  pass.restore();
  assert.equal(m.visible,true);
  m.castShadow=true;
  pass.beforeRender(renderer,null,eye);
  assert.equal(m.visible,true);
  pass.restore();
  m.castShadow=false;
  pass.beforeRender(renderer,null,eye.clone());
  assert.equal(m.visible,true);
});
