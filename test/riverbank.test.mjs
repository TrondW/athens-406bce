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
  // Neither covered reach should carry loose stone into the street.
  const eridanos=103,ilissos=1430;
  for(const {x,z} of boulderPlaced)if(z<0){
    assert.ok(x<-414||x>-318);
    assert.ok(x<=-470||x>=-437.2);
  }
  assert.equal(boulderPlaced.length,eridanos+ilissos);
  // Seven strips per bank including the two capillary courses. Each
  // open run has four end caps with four triangles per cap. The masonry
  // begins at the city wall: outside it the Eridanos has banks of earth.
  const sides=895*2*7*2,ends=4*4*3;
  assert.equal(total,sides+ends+eridanos*80+ilissos*180);
  assert.ok(drawn<total/2,drawn+' triangles');
});

test('the same Ilissos stones darken when covered, without repainting the Eridanos',()=>{
  const {sections:dry}=streamBankSections(()=>-1);
  const {sections:wet}=streamBankSections(()=>1);
  let stones=0;
  for(const [i,g] of dry.entries()){
    const {position:p,color:base}=g.attributes;
    const {position:q,color:flood}=wet[i].attributes;
    assert.deepEqual(p.array,q.array);
    if(g.userData.dressedBank||p.getZ(0)<0){
      assert.deepEqual(flood.array,base.array);
      continue;
    }
    for(let j=0;j<p.count;j+=540){
      let high=j,low=j;
      for(let k=j;k<j+540;k++){
        if(p.getY(k)>p.getY(high))high=k;
        if(p.getY(k)<p.getY(low))low=k;
        assert.ok(flood.getY(k)<base.getY(k)*.55);
      }
      assert.ok(base.getY(high)>base.getY(low));
      stones++;
    }
  }
  assert.equal(stones,1430);
});
