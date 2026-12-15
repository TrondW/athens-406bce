import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Frustum,PerspectiveCamera,Matrix4,Vector3} from 'three/webgpu';
import {streamBankSections} from '../src/city/athens_roads.js';
import {cameras} from '../tools/city-views.mjs';

test('channel sections preserve all the stone and can cull distant banks from the first street',()=>{
  const {sections,boulderPlaced}=streamBankSections();
  const camera=new PerspectiveCamera(56,16/9,.05,3500);
  const [x,z,yaw,pitch]=cameras.opening;
  // Without the DEM the road and embankments both use a zero datum.
  camera.position.set(x,1.6,z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  camera.updateMatrixWorld();
  const frustum=new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const point=new Vector3();
  let total=0,drawn=0;
  for(const g of sections){
    const {position,normal,uv}=g.attributes;
    assert.equal(position.count,normal.count);
    assert.equal(position.count,uv.count);
    assert.equal(position.count%3,0);
    const bound=g.boundingSphere.clone();
    bound.radius+=.00001;
    for(let i=0;i<position.count;i++)assert.ok(bound.containsPoint(point.fromBufferAttribute(position,i)));
    total+=position.count/3;
    if(frustum.intersectsSphere(bound))drawn+=position.count/3;
  }
  // The west reach now bends around the Kerameikos lots and follows
  // the Sacred Way through its own opening in the wall.
  assert.equal(total,287596);
  assert.equal(boulderPlaced.length,1497);
  assert.ok(drawn<total/2,drawn+' triangles');
});
