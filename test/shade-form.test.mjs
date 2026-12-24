import test from 'node:test';
import assert from 'node:assert/strict';
import {BatchedMesh,Matrix4,MeshStandardMaterial,OrthographicCamera,TorusKnotGeometry,Vector3} from 'three';
import {shadeBatch,shadeForm} from '../src/core/shade-form.js';

const knot=()=>new TorusKnotGeometry(.3,.09,160,24).toNonIndexed();
test('the shape for the sun has fewer faces and stays within a texel',()=>{
  const g=knot(),far=shadeForm(g),a=g.attributes.position,b=far.attributes.position,p=new Vector3(),q=new Vector3();
  assert.ok(b.count<a.count*.7&&b.count%3===0);
  // Every corner of the full shape has one of the light shape close by.
  for(let i=0;i<a.count;i+=97){
    p.fromBufferAttribute(a,i);let least=1;
    for(let j=0;j<b.count;j++)least=Math.min(least,p.distanceTo(q.fromBufferAttribute(b,j)));
    assert.ok(least<.07,least);
  }
});
test('a batch lists the light shape in the shadow pass and the full one for the eye',()=>{
  const g=knot(),n=g.attributes.position.count,batch=new BatchedMesh(4,2*n,0,new MeshStandardMaterial()),shade=shadeBatch(batch);
  batch.sortObjects=false;
  const id=batch.addGeometry(g,n);shade.add(id,g);
  batch.setMatrixAt(batch.addInstance(id),new Matrix4().makeTranslation(0,0,-5));
  const camera=new OrthographicCamera(-5,5,5,-5,1,20);camera.updateMatrixWorld();
  const list=()=>batch.onBeforeRender(null,null,camera,batch.geometry,batch.material);
  list();assert.equal(batch._multiDrawCounts[0],n);
  shade.draw();assert.ok(batch._multiDrawCounts[0]<n*.7);assert.equal(batch._multiDrawStarts[0],n);
  list();assert.equal(batch._multiDrawCounts[0],n);assert.equal(batch._multiDrawStarts[0],0);
});
