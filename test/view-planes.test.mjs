import test from 'node:test';
import assert from 'node:assert/strict';
import {Frustum,Matrix4,PerspectiveCamera,WebGLCoordinateSystem,WebGPUCoordinateSystem} from 'three';
import {viewPlanes} from '../src/core/view-planes.js';
test('flat planes are those of the frustum, to the last digit',()=>{
  const f=new Frustum(),m=new Matrix4(),out=new Float64Array(24);
  for(let i=0;i<200;i++){
    const c=new PerspectiveCamera(20+i%90,1+i%3*.4,.1,3000+i);c.position.set(Math.sin(i)*900,i,Math.cos(i*7)*900);c.lookAt(Math.cos(i)*50,3,i);c.updateMatrixWorld();
    m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    for(const system of [WebGLCoordinateSystem,WebGPUCoordinateSystem])for(const reversed of [false,true]){
      f.setFromProjectionMatrix(m,system,reversed);viewPlanes(out,m.elements,system,reversed);
      assert.deepEqual([...out],f.planes.flatMap(p=>[p.normal.x,p.normal.y,p.normal.z,p.constant]));
    }
  }
});
