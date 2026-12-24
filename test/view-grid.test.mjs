import test from 'node:test';
import assert from 'node:assert/strict';
import {Frustum,Matrix4,PerspectiveCamera,Sphere,Vector3} from 'three';
import {gridCells,gridFlags} from '../src/core/view-grid.js';

test('the shared grid never hides a copy that the view can see, and skips most others',()=>{
  let q=5;const rnd=()=>(q=q*16807%2147483647)/2147483647,sets=[];
  for(let s=0;s<6;s++){
    const balls=new Float64Array(4*3000);
    for(let i=0;i<3000;i++)balls.set([rnd()*3000-1500,rnd()*80,rnd()*3000-1500,i%97?rnd()*8:60],4*i);
    sets.push([balls,gridCells(balls)]);
  }
  const camera=new PerspectiveCamera(60,1.7,.1,4000),clip=new Matrix4(),view=new Frustum(),ball=new Sphere(new Vector3());
  let skipped=0,all=0;
  for(let f=0;f<60;f++){
    camera.position.set(rnd()*2000-1000,rnd()*60,rnd()*2000-1000);camera.rotation.y=rnd()*6;camera.updateMatrixWorld();
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);view.setFromProjectionMatrix(clip);
    const planes=new Float64Array(view.planes.flatMap(p=>[p.normal.x,p.normal.y,p.normal.z,p.constant]));
    const flags=gridFlags(clip,planes,null,null);
    for(const [balls,cells] of sets)for(let i=0;i<3000;i++){
      ball.center.fromArray(balls,4*i);ball.radius=balls[4*i+3];all++;
      if(!flags[cells[i]]){skipped++;assert.ok(!view.intersectsSphere(ball))}
    }
  }
  assert.ok(skipped>.6*all,`${skipped} of ${all} skipped`);
});
