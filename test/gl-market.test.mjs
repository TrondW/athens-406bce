import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {SKY_UNIFORMS} from '../src/core/webgpu_sky.js';
import {hydriaGeometry} from '../src/living/market.js';
import {gardenMesh,votiveCuttings} from '../src/living/market-garden.js';
import {readGardenSun,readGardenReturn} from '../src/living/garden-sun.js';
import {packGardenLight} from '../src/living/stall-light.js';
import {timberStand,contactMap,tableSpec} from '../src/living/trestle.js';

function compile(material){
  const {vertexShader,fragmentShader}=T.ShaderLib.standard;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}
function transfer(g){
  g.setAttribute('transfer',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count*4),4,true));
}
const data=name=>readFileSync(new URL('../src/data/'+name+'.bin',import.meta.url));

test('the hydria keeps the untinted photo as its burnish mask with or without baked transfer',()=>{
  const {convert}=createGLFinishes();
  const map=new T.Texture(),mat=new MeshStandardNodeMaterial({map,color:0xb99c88,roughness:.59});
  const jar=new T.Mesh(hydriaGeometry(),mat);
  const plain=convert(mat,jar);
  jar.name='Orpheus Painter:hydria';
  const dry=convert(mat,jar);
  assert.equal(plain.userData.glFinish,'mapped');
  assert.equal(dry.userData.glFinish,'hydria');
  assert.equal(dry.map,map);
  assert.ok(dry.color.equals(mat.color));
  assert.match(T.ShaderChunk.map_fragment,/vec4 sampledDiffuseColor =/);
  const {fragmentShader:f}=compile(dry);
  assert.match(f,/smoothstep\(\.08,\.58,sampledDiffuseColor\.r\)/);
  assert.match(f,/normal=afSlope\(normal,bump/);
  assert.doesNotMatch(f,/texture2D\(|afContactFloor/);
  transfer(jar.geometry);
  const lit=convert(mat,jar);
  assert.notEqual(lit.customProgramCacheKey(),dry.customProgramCacheKey());
  const shader=compile(lit);
  assert.equal(shader.uniforms.afContactFloor.value,.5);
  assert.match(shader.fragmentShader,/sampledDiffuseColor\.r/);
  assert.match(shader.vertexShader,/vAfDetail=transfer/);
});

test('blade details, animated stems and opaque fruit use the production interleaved visibility fields',()=>{
  const clock={value:1.2};
  const {convert}=createGLFinishes({clock});
  const plants=gardenMesh(tableSpec.h,0), g=plants.geometry;
  const garden=()=>convert(plants.material,plants);
  const unlit=garden();
  assert.equal(unlit.side,T.DoubleSide);
  assert.equal(unlit.vertexColors,true);
  assert.doesNotMatch(compile(unlit).vertexShader,/dawnShade|reverseTransfer|attribute vec4 transfer/);
  transfer(g);
  const ambient=garden();
  const directions=readGardenSun(g,data('garden-sun'));
  const single=garden();
  assert.doesNotMatch(compile(single).vertexShader,/reverseTransfer/);
  readGardenReturn(g,data('garden-return'));
  packGardenLight(g);
  const both=garden();
  assert.equal(new Set([unlit,ambient,single,both].map(m=>m.customProgramCacheKey())).size,4);
  const {vertexShader:v,fragmentShader:f,uniforms:u}=compile(both);
  assert.equal(u.afTime,clock);
  assert.match(v,/breeze\*uv\.y/);
  assert.match(v,/dot\(dawnShade,afDawn\)\+dot\(duskShade,afDusk\)/);
  assert.match(v,/vAfBack=reverseTransfer/);
  assert.match(f,/#define AF_REVERSE/);
  assert.match(f,/vAfBlade\.z<=0\.\?0\.:\(gl_FrontFacing/);
  assert.match(f,/afResolve\(vein\)/);
  assert.match(f,/roughnessFactor=mix\(.*rind\)/);
  const directional=f.slice(f.indexOf('getDirectionalLightInfo('));
  assert.match(directional,/getShadow\([\s\S]*\.78\*vAfBlade\.w[\s\S]*reflectedLight\.directDiffuse\+=[\s\S]*RE_Direct\(/);
  const sun=SKY_UNIFORMS.sunDir.value,original=sun.clone();
  try{
    for(const [index,active,other] of [[1,u.afDawn,u.afDusk],[5,u.afDusk,u.afDawn]]){
      sun.copy(directions[index]);
      both.onBeforeRender();
      assert.ok(active.value.y>.99999);
      assert.equal(other.value.lengthSq(),0);
    }
  }finally{sun.copy(original)}
});

test('votive cuttings sway without requiring the flower stall attributes',()=>{
  const cuttings=votiveCuttings(()=>0,Array(6).fill([0,0,.5]));
  const {vertexShader:v}=compile(createGLFinishes().convert(cuttings.material,cuttings));
  assert.match(v,/breeze\*uv\.y/);
  assert.doesNotMatch(v,/blade|tissue|transfer/);
});

test('tabletop contact uses its separate chart once, after city and local indirect light',()=>{
  const stand=timberStand(new T.Group(),()=>0,()=>{});
  const map=contactMap(data('market_contact'));
  stand.material.aoMap=map;
  stand.material.map=new T.Texture();
  transfer(stand.geometry);
  const mat=createGLFinishes().convert(stand.material,stand);
  assert.equal(mat.aoMap,map);
  assert.equal(mat.aoMap.channel,1);
  assert.equal(stand.geometry.attributes.uv1.itemSize,2);
  attachBouncedLight(mat,{});
  const {fragmentShader:f}=compile(mat);
  const city=f.indexOf('agBounce(enu,N)'),local=f.indexOf('vec4 field=vAfDetail');
  assert.ok(city>0&&local>city&&f.indexOf('#include <aomap_fragment>')>local);
  assert.match(f,/#ifndef USE_AOMAP\s+float contact/);
  assert.doesNotMatch(f,/diffuseColor\.rgb\*=\.40\+\.60/);
});
