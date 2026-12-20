import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,BufferAttribute,InstancedBufferAttribute,Mesh,InstancedMesh,Texture,MeshStandardMaterial,ShaderLib} from 'three';
import {createCitizenPbrPartMaterial} from '../src/living/crowds.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {cornealHighlight} from '../src/living/attention.js';

function profile(slot,options={}){
  const raw=new MeshStandardMaterial({map:new Texture()});
  raw.userData.portrait={hero:true,lip:-.055,spacing:.031,eye:[0,1.56,.08],
    up:[0,1,0],side:[1,0,0],front:[0,0,1],...options};
  return createCitizenPbrPartMaterial(raw,'mat_'+slot,{chitonHex:0x325481});
}
function build(source,instanced){
  const g=new BoxGeometry();
  g.setAttribute('color',new BufferAttribute(new Float32Array(3*g.attributes.position.count),3));
  const m=instanced?new InstancedMesh(g,source,2):new Mesh(g,source);
  if(instanced)for(const key of ['Skin','Hair','Chiton','Him'])
    g.setAttribute('aCit'+key,new InstancedBufferAttribute(new Float32Array(6),3));
  const {convert}=createGLFinishes();
  const t=convert(source,m);
  assert.equal(convert(source,m),t);
  attachBouncedLight(t,{});
  const shader={...ShaderLib.standard,uniforms:{}};
  t.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/agBounce\(enu,N\)/);
  assert.doesNotMatch(shader.vertexShader+shader.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
  return {...shader,t};
}

test('GL uses the source portrait texture even when the node graph hides material.map',()=>{
  const source=profile('skin',{groomed:true}),{vertexShader,fragmentShader,t}=build(source,true);
  assert.equal(source.map,null);
  assert.ok(t.map?.isTexture);
  assert.equal(t.map,source.userData.citizen.albedo);
  assert.match(vertexShader,/attribute vec3 aCitSkin;/);
  assert.match(fragmentShader,/complexion\*mix/);
  assert.match(fragmentShader,/stubble/);
  assert.match(fragmentShader,/dFdx\(pore\)/);
  assert.match(fragmentShader,/edgeLight=dot\(normal,directionalLights/);
  assert.match(vertexShader,/dot\(citRest,acmUp\)-acmLip/);
  assert.match(vertexShader,/acmExpression.x\*clamp\(-acmState.x/);
  assert.match(fragmentShader,/fwidth\(citSeam\)/);
  assert.match(fragmentShader,/directSpecular\*=1\.-citInside/);
  assert.doesNotMatch(fragmentShader,/#include <color_fragment>/);
});

test('masks remain separate from the garment dyes, combed hair and iris pigmentation',()=>{
  const robes=build(profile('himation',{tailored:true}),true);
  assert.match(robes.vertexShader,/attribute vec3 aCitHim;/);
  assert.match(robes.fragmentShader,/float citPin=step/);
  assert.match(robes.fragmentShader,/metalnessFactor=mix/);
  assert.match(robes.fragmentShader,/fwidth\(cloth\)/);
  assert.match(robes.fragmentShader,/dFdx\(nap\)/);
  assert.match(robes.fragmentShader,/mottling\)\*\(1\.-citPin\)/);
  assert.match(robes.fragmentShader,/float citNoise/);
  const single=build(profile('chiton'),false);
  assert.doesNotMatch(single.fragmentShader,/fibreSlope|citNoise/);
  assert.equal(single.uniforms.aCitChiton.value.getHex(),0x325481);
  const hair=build(profile('hair',{combed:true,fillet:true}),true);
  assert.equal(hair.t.map,null);
  assert.equal(hair.t.alphaTest,0);
  assert.match(hair.fragmentShader,/mix\(hair,fillet/);
  const eyes=build(profile('eyes'),true);
  assert.match(eyes.fragmentShader,/vec3 iris=/);
  assert.equal(eyes.t.roughness,.27);
  assert.match(eyes.fragmentShader,/citDay\*area\*/);
  assert.match(eyes.fragmentShader,/sky\*cornea/);
  assert.ok(eyes.fragmentShader.includes('vec2('+cornealHighlight.join(',')+')'));
  assert.match(eyes.fragmentShader,/sky\+=sky\*.*smoothstep\(\.04,\.84,sky\)/);
  assert.doesNotMatch(eyes.fragmentShader,/totalEmissiveRadiance\s*\+=.*citDay/);
  assert.match(eyes.fragmentShader,/1\.-smoothstep\(\.12,\.24,edge\)/);
});
