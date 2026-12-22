import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {layCourses,COURSE} from '../src/materials/wall-courses.js';

const mesh=g=>new T.Mesh(g);
test('a wall is divided into whole courses and whole or half blocks, in metres, whatever its direction',()=>{
  for(const turn of [0,.7,2.4]){
    const g=new T.BoxGeometry(9.3,3.4,.6).rotateY(turn).translate(30,57.2,-410);
    assert.ok(layCourses(mesh(g)));
    const b=g.attributes.bond,n=g.attributes.normal;
    let laid=0;
    for(let i=0;i<b.count;i++){
      const [run,rise,h,w]=[b.getX(i),b.getY(i),b.getZ(i),b.getW(i)];
      if(Math.abs(n.getY(i))>.5){assert.equal(h,0,'courses on a bed');continue}
      if(!h)continue;
      laid++;
      assert.ok(Math.abs(rise/h-Math.round(rise/h))<1e-4,'cut course at the top');
      assert.ok(Math.abs(run/w-Math.round(run/w))<1e-4,'cut block at the corner');
      assert.ok(Math.abs(h-COURSE.height)<.13&&w>1);
    }
    assert.equal(laid,8,'both long faces, not the .6 m ends');
  }
});
test('steps, shafts and walls with their own courses are left alone',()=>{
  assert.equal(layCourses(mesh(new T.BoxGeometry(6,.3,1))),false);
  assert.equal(layCourses(mesh(new T.CylinderGeometry(.5,.5,5,20))),false);
  const g=new T.BoxGeometry(6,3,1);
  g.setAttribute('aux',new T.BufferAttribute(new Float32Array(g.attributes.position.count*4).fill(3.05),4));
  assert.equal(layCourses(mesh(g)),false);
  assert.ok(!g.attributes.bond);
});
