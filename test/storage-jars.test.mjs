import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Quaternion,Raycaster,Vector3} from 'three';
import {pithosGeometry,storageJars} from '../src/city/storage-jars.js';
import {barrowCargo,barrowPose} from '../src/city/barrow.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('pithoi seat on their ring feet and only sealed jars have covers',()=>{
  for(const closed of [false,true]){
    const g=pithosGeometry(closed);
    g.computeBoundingBox();
    assert.equal(g.boundingBox.min.y,0);
    assert.ok(g.boundingBox.max.x<=.40&&g.boundingBox.min.x>=-.40);
    const pieces=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
    const ray=new Raycaster(new Vector3(.017,2,.005),new Vector3(0,-1,0));
    const hit=ray.intersectObject(pieces)[0];
    assert.ok(closed?hit.point.y>.94:hit.point.y<.055);
    for(const attribute of Object.values(g.attributes))assert.ok(attribute.array.every(Number.isFinite));
    assert.ok(g.index.count/3<3200);
  }
});

test('a laden jar preserves cart pitch, heel contact and scale on a steep lane',()=>{
  const pose=barrowPose({x:220,z:59,ry:.81},(x,z)=>.085*x-.111*z);
  const item=barrowCargo(pose,.20,.30,.2,.52);
  const [jars]=storageJars([item],[]);
  const m=new Matrix4();
  const pos=new Vector3(),scale=new Vector3(),q=new Quaternion();
  jars.getMatrixAt(0,m);
  m.decompose(pos,q,scale);
  assert.ok(jars.name.endsWith('sealed'));
  assert.ok(pos.distanceTo(new Vector3(.2,.53,.3).applyMatrix4(pose))<.00002);
  assert.ok(q.normalize().angleTo(item.quaternion)<.0001);
  assert.ok(scale.distanceTo(new Vector3(.52,.52,.52))<.00001);
});

test('both jar shapes share a stable pottery finish and retain firing variation under WebGL 2',()=>{
  const spots=[{x:-364,y:7,z:-499,ry:.23},{x:-341,y:8,z:-436,ry:1.2}];
  const [a,b]=storageJars(spots,[{x:232,y:31,z:68,sc:.88}]);
  assert.equal(a.material,b.material);
  const [repeat]=storageJars(spots,[]);
  assert.deepEqual(a.instanceColor.array,repeat.instanceColor.array);
  assert.deepEqual(a.material.bumpMap.image.data,repeat.material.bumpMap.image.data);
  const {convert}=createGLFinishes();
  const gl=convert(a.material,a);
  assert.equal(gl.userData.glFinish,'pottery');
  assert.ok(a.material.vertexColors&&gl.vertexColors);
  assert.equal(gl.bumpMap,a.material.bumpMap);
  assert.equal(gl.roughness,.79);
  assert.equal(gl.metalness,0);
});
