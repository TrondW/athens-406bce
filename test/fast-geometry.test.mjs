import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {original} from '../src/core/fast-geometry.js';

const same=(a,b,what)=>assert.ok(Buffer.compare(Buffer.from(a.array.buffer),Buffer.from(b.array.buffer))===0,what);
test('the straight geometry loops give the same bits as Three',()=>{
  const m=new T.Matrix4().compose(new T.Vector3(-311.7,42.13,905.4),new T.Quaternion().setFromEuler(new T.Euler(.3,-1.1,2.2)),new T.Vector3(1.7,-.31,2.9));
  const n=new T.Matrix3().getNormalMatrix(m);
  for(const make of [()=>new T.TorusKnotGeometry(3.1,.7,90,9),()=>new T.TorusKnotGeometry(3.1,.7,90,9).toNonIndexed(),()=>new T.CylinderGeometry(0,1,2,7)]){
    const a=make(),b=make();
    for(const k of ['applyMatrix4','applyNormalMatrix']){
      const at=k==='applyMatrix4'?'position':'normal',by=k==='applyMatrix4'?m:n;
      a.attributes[at][k](by);original[k].call(b.attributes[at],by);same(a.attributes[at],b.attributes[at],k);
    }
    a.computeVertexNormals();
    b.normalizeNormals=original.normalizeNormals;original.computeVertexNormals.call(b);
    same(a.attributes.normal,b.attributes.normal,'normals kept');
    a.deleteAttribute('normal');b.deleteAttribute('normal');
    a.computeVertexNormals();original.computeVertexNormals.call(b);
    same(a.attributes.normal,b.attributes.normal,'normals new');
    a.computeBoundingSphere();original.computeBoundingSphere.call(b);
    assert.deepEqual([...a.boundingSphere.center,a.boundingSphere.radius],[...b.boundingSphere.center,b.boundingSphere.radius]);
    a.computeBoundingBox();const box=original.setFromBufferAttribute.call(new T.Box3(),b.attributes.position);assert.deepEqual(a.boundingBox,box);
    if(a.index){
      for(const g of [a,b])g.addGroup(0,30,2);
      const c=a.toNonIndexed(),d=original.toNonIndexed.call(b);assert.deepEqual(Object.keys(c.attributes),Object.keys(d.attributes));
      for(const k in c.attributes)same(c.attributes[k],d.attributes[k],'unshared '+k);
      assert.deepEqual(c.groups,d.groups);assert.equal(c.index,null);
    }
  }
});
