import test from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh,Matrix4,MeshStandardMaterial,OrthographicCamera,Vector3} from 'three';
import {buildSteppedTerracePlatformGeo} from '../src/city/terrace-masonry.js';
import {filterStaticCasters,selectForGL} from '../src/world/tree-batches.js';

function placement(x,z,angle,w,d){
  return new Matrix4().makeRotationY(angle).scale(new Vector3(w,1,d)).setPosition(x,0,z);
}

function batch(g,poses,name='neighborhoods:stepped-terraces:q1_0'){
  const mesh=new InstancedMesh(g,new MeshStandardMaterial(),poses.length);
  mesh.name=name;
  mesh.castShadow=true;
  poses.forEach((pose,i)=>mesh.setMatrixAt(i,pose));
  filterStaticCasters(mesh,.10);
  return mesh;
}

test('offset and splayed terraces keep every vertex and the culling margin after nonuniform scaling',()=>{
  const eye=new OrthographicCamera(-150,150,150,-150,.1,300);
  eye.position.set(512,-2,125);
  eye.updateMatrixWorld();
  const poses=[placement(-45,8,.72,17,8),placement(3,24,-1.27,8,13),placement(29,-5,.12,14,6)];
  for(const splay of [false,true]){
    const g=buildSteppedTerracePlatformGeo({splay,seed:2});
    const m=batch(g,poses),spheres=[],boxes=[];
    m.position.x=512;
    m.updateMatrixWorld();
    selectForGL(m,eye,null,undefined,{
      occluded(s){spheres.push(s.clone());return false},
      occludedBox(b){boxes.push(b);return false},
    });
    assert.equal(m.count,poses.length);
    assert.equal(boxes.length,poses.length);
    const transform=new Matrix4(),p=new Vector3(),vertices=g.attributes.position;
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,transform);
      const inner=boxes[i].clone().expandByScalar(-.0999);
      const hull=spheres[i];
      assert.ok(hull.radius<.45*g.boundingSphere.radius*transform.getMaxScaleOnAxis());
      for(let j=0;j<vertices.count;j++){
        p.fromBufferAttribute(vertices,j).applyMatrix4(transform);
        assert.ok(inner.containsPoint(p)&&hull.distanceToPoint(p)<-.0999);
      }
    }
  }
});

test('a grazing terrace stays visible and an offscreen caster stays in the sun pass after rebasing',()=>{
  const g=buildSteppedTerracePlatformGeo();
  const poses=[placement(13,-18,0,16,8),placement(24,-18,0,16,8),placement(50,-18,0,16,8)];
  const m=batch(g,poses),control=batch(g,poses,'neighborhoods:entry-stairs-contour:q1_0');
  const eye=new OrthographicCamera(-5,5,8,-8,.1,80),sun=eye.clone();
  for(const offset of [0,-512]){
    m.position.x=control.position.x=eye.position.x=offset;
    sun.position.x=offset+50;
    for(const o of [m,control,eye,sun])o.updateMatrixWorld();
    selectForGL(control,eye,null);
    assert.equal(control.count,3);
    selectForGL(m,eye,null);
    assert.equal(m.count,1);
    assert.equal(m.instanceMatrix.array[12],13);
    selectForGL(m,eye,sun);
    assert.equal(m.count,2);
    m.onBeforeShadow({isWebGLRenderer:true},null,eye,sun);
    assert.equal(m.count,1);
    assert.equal(m.instanceMatrix.array[12],50);
    m.onAfterShadow({isWebGLRenderer:true},null,eye,sun);
    assert.equal(m.count,2);
    assert.equal(m.instanceMatrix.array[28],13);
  }
});
