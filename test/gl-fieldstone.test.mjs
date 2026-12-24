import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {hewnHouseGeometry,distantHouseGeometry} from '../src/city/hewn-house.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

function compile(material){
  const shader={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  return {...shader,key:material.customProgramCacheKey()};
}

test('hewn houses carry the same stone courses through the distance change without affecting civic masonry',()=>{
  const textures={stone:new T.Texture()};
  const scans={map:new T.Texture(),armMap:new T.Texture(),normalMap:new T.Texture()};
  const gl=createGLFinishes({textures,pbr:()=>scans});
  const material=new MeshStandardNodeMaterial({name:'athens-fieldstone-socle-pbr'});
  const plain=new T.BoxGeometry(8,2.6,.48).toNonIndexed();
  const cut=hewnHouseGeometry(plain,{far:true});
  const distance=distantHouseGeometry(cut);
  const home='neighborhoods:arch2-socle:0';
  const finish=(geometry,name=home)=>{
    const instanced=new T.InstancedMesh(geometry,material,2);
    instanced.name=name;
    return gl.convert(material,instanced);
  };
  const close=finish(cut),standard=finish(plain);
  assert.equal(finish(distance),close);
  assert.equal(finish(cut,'neighborhoods:contour-walls:0'),close);
  assert.equal(finish(cut,'neighborhoods:cellar-stone:0'),close);
  assert.equal(finish(plain,'monuments-zone:acropolis'),standard);
  assert.notEqual(close.customProgramCacheKey(),standard.customProgramCacheKey());
  const a=compile(close),b=compile(standard);
  assert.deepEqual(Object.keys(a.uniforms),Object.keys(b.uniforms));
  assert.equal(a.uniforms.afScanNormal.value,scans.normalMap);
  assert.match(a.vertexShader,/attribute vec4 hew;/);
  assert.match(a.vertexShader,/position.xz\*metres.xz/);
  assert.doesNotMatch(a.vertexShader,/gl_InstanceID/);
  assert.match(a.fragmentShader,/#define AF_FIELDSTONE/);
  assert.doesNotMatch(b.fragmentShader,/#define AF_FIELDSTONE|float looseness/);
  assert.doesNotMatch(b.vertexShader,/attribute vec4 hew/);
  gl.dispose();
});

test('terraces carry coping joints across the lid while stair sides turn onto the returns, also without a scan',()=>{
  const gl=createGLFinishes({textures:{stone:new T.Texture()},pbr:null});
  const source=new MeshStandardNodeMaterial({name:'athens-fieldstone-socle-pbr'});
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),source,2);
  mesh.name='neighborhoods:stepped-terraces:0';
  const slab=compile(gl.convert(source,mesh));
  assert.match(slab.fragmentShader,/#define AF_RETAINING/);
  assert.match(slab.vertexShader,/vAfLocal.xz=position.xz\*metres.xz/);
  assert.match(slab.fragmentShader,/reach.x>reach.y\?vAfLocal.z:vAfLocal.x/);
  assert.match(slab.fragmentShader,/mix\(\.45,dy,step\(\.5,body\)\)/);
  assert.match(slab.fragmentShader,/mix\(\.45,dx,step\(\.5,heads\)\)/);
  mesh.name='neighborhoods:entry-stairs-2step:0';
  mesh.geometry.setAttribute('cheekChart',new T.BufferAttribute(new Float32Array(3*mesh.geometry.attributes.position.count),3));
  const stair=compile(gl.convert(source,mesh));
  assert.notEqual(slab.key,stair.key);
  assert.match(stair.fragmentShader,/#define AF_CHEEK/);
  assert.match(stair.vertexShader,/abs\(1.12-abs\(position.x\)\)\*metres.x/);
  assert.match(stair.vertexShader,/cheekChart.xy\*metres.zy/);
  assert.match(stair.fragmentShader,/float spall=nose\*chip/);
  assert.match(stair.fragmentShader,/dFdy\(relief\)\)\+masonrySlope/);
  assert.match(stair.fragmentShader,/material.specularF90=mix\(\.17,\.74,afWet\)/);
  assert.doesNotMatch(slab.fragmentShader,/material.specularF90=/);
  assert.doesNotMatch(stair.fragmentShader,/#define AF_SCAN/);
  assert.doesNotMatch(stair.vertexShader,/attribute vec4 hew/);
  gl.dispose();
});
