import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, PerspectiveCamera, WebGPUCoordinateSystem} from 'three/webgpu';
import {filterStaticInstances} from '../src/world/tree-batches.js';

test('house walls outside a view can still cast shadows, roofs follow the camera with their original dyes',()=>{
  const geometry=new BoxGeometry(4,5,6);
  const camera=new PerspectiveCamera(22,1,.05,160);
  camera.coordinateSystem=WebGPUCoordinateSystem;
  const mat=new Matrix4(), tint=new Color();
  const houses=new InstancedMesh(geometry,new MeshStandardMaterial(),9);
  for(let j=0;j<9;j++){
    houses.setMatrixAt(j,mat.makeTranslation(14*(j-4),0,-25));
    houses.setColorAt(j,tint.setRGB(j/16,.21,.09));
  }
  houses.computeBoundingSphere();
  const full=houses.boundingSphere.clone();
  const keys=()=>{
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    houses.onBeforeRender(null,null,camera);
    assert.ok(full.equals(houses.boundingSphere));
    return Array.from({length:houses.count},(_,j)=>{
      houses.getColorAt(j,tint);
      houses.getMatrixAt(j,mat);
      assert.equal(mat.elements[12],14*(tint.r*16-4));
      return tint.r*16;
    });
  };
  houses.castShadow=true;
  filterStaticInstances(houses);
  assert.equal(keys().length,9);
  houses.castShadow=false;
  filterStaticInstances(houses);
  assert.deepEqual(keys(),[4]);
  const version=houses.instanceColor.version;
  assert.deepEqual(keys(),[4]);
  assert.equal(version,houses.instanceColor.version);
  camera.position.x=28;
  assert.deepEqual(keys(),[6]);
  camera.fov=62;
  assert.deepEqual(keys(),[5,6,7]);
  camera.rotation.y=Math.PI;
  assert.deepEqual(keys(),[]);
  camera.rotation.y=0;
  camera.position.x=0;
  camera.fov=145;
  assert.deepEqual(keys(),[0,1,2,3,4,5,6,7,8]);
});
