import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('hearth smoke has a feathered moving alpha envelope in the lit WebGL pass',()=>{
  const clock={value:1},gl=createGLFinishes({clock});
  const source=new MeshStandardNodeMaterial({name:'athens-aerial-hearth-kiln-smoke-tsl',
    transparent:true,depthWrite:false,side:T.DoubleSide});
  const plane=new T.PlaneGeometry();
  plane.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(.45),3));
  const m=gl.convert(source,new T.Mesh(plane,source));
  assert.equal(m.userData.glFinish,'plume');
  assert.ok(m.transparent&&!m.depthWrite&&!m.vertexColors&&m.isMeshStandardMaterial);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.afTime,clock);
  assert.match(shader.vertexShader,/afBend/);
  assert.match(shader.fragmentShader,/diffuseColor.a\*=ash\*plume\*plume/);
  assert.match(shader.fragmentShader,/smoothstep\(.05,.97,length\(q\)\)/);
  gl.dispose();
});
