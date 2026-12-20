import test from 'node:test';
import assert from 'node:assert/strict';
import {AdditiveBlending,DoubleSide,Mesh,NormalBlending,PlaneGeometry,ShaderLib,Vector3} from 'three';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAcropolisBraziers} from '../src/world/athens_sculptures.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

function compile(material){
  const shader={...ShaderLib.basic,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test('the processional fire keeps its own exposure when the summit is converted first',()=>{
  const group=offlineMonument(buildAcropolisBraziers);
  const summit=group.getObjectByName('acropolis:brazier-flames');
  const pair=group.getObjectByName('acropolis:brazier-flames-theatre');
  const clock={value:4},origin={value:new Vector3()};
  assert.equal(pair.material,summit.material);
  const gl=createGLFinishes({pbr:null,clock,origin});
  const before=pair.geometry.index.count,number=group.children.length;
  const plain=gl.convert(summit.material,summit);
  const fire=gl.convert(pair.material,pair);
  assert.equal(fire,gl.convert(pair.material,pair));
  assert.notEqual(fire,plain);
  assert.equal(fire.blending,AdditiveBlending);
  assert.equal(fire.depthWrite,false);
  assert.equal(fire.forceSinglePass,true);
  assert.equal(pair.count,2);
  assert.equal(pair.geometry.index.count,before);
  assert.equal(group.children.length,number);
  assert.equal(compile(plain).uniforms.fireGain,undefined);
  const s=compile(fire);
  assert.match(s.vertexShader,/seat=instanceMatrix\[3\]/);
  assert.match(s.vertexShader,/\.xz-fireOrigin\.xz/);
  assert.match(s.fragmentShader,/float spark=/);
  assert.match(s.fragmentShader,/float core=/);
  assert.doesNotMatch(s.fragmentShader,/sampler2D/);
  assert.ok(s.uniforms.fireGain.value>0&&s.uniforms.fireGain.value<.36);
  assert.equal(s.uniforms.fireTime,clock);
  assert.equal(s.uniforms.fireOrigin,origin);
  origin.value.set(512,0,-512);
  clock.value+=.25;
  assert.equal(s.uniforms.fireOrigin.value.x,512);
  assert.equal(s.uniforms.fireTime.value,4.25);
  gl.dispose();
});

test('the shallow charcoal fire uses two alpha-blended vanes without changing lamps or monument fire',()=>{
  const gl=createGLFinishes({pbr:null});
  const g=new PlaneGeometry(.54,.72,2,6);
  const source=new MeshBasicNodeMaterial({name:'sanctuary-brazier-flame',
    side:DoubleSide,transparent:true,depthWrite:false});
  const m=new Mesh(g,source);
  const fire=gl.convert(source,m);
  assert.equal(fire.blending,NormalBlending);
  assert.equal(fire.transparent,true);
  assert.equal(fire.depthWrite,false);
  assert.equal(fire.forceSinglePass,true);
  assert.equal(compile(fire).uniforms.fireGain.value,1);
  assert.equal(fire.map,null);
  for(const name of ['Parthenon:oil-lamp','monument:brazier-flame-tsl']){
    const original=new MeshBasicNodeMaterial({name});
    assert.equal(compile(gl.convert(original,new Mesh(g,original))).uniforms.fireGain,undefined);
  }
  g.deleteAttribute('uv');
  assert.equal(compile(gl.convert(source,m)).uniforms.fireGain,undefined);
  gl.dispose();
});
