import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Float32BufferAttribute,Mesh,PlaneGeometry,ShaderLib,Texture} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {atticMosaicFloorMaterial} from '../src/materials/marble.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {rainExposure,rainFrame} from '../src/streaming/room-light.js';

const textures={plaster:new Texture(),stone:new Texture()};
function shader(material){
  const src={...ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(src);
  return src;
}

test('a room shares the city rain uniform but shelters its furniture independently of an outdoor prop',()=>{
  const wetness={value:.74};
  const {convert}=createGLFinishes({textures,wetness,pbr:null});
  const source=new MeshStandardNodeMaterial({name:'stone:timber'});
  const mesh=new Mesh(new BoxGeometry(),source);
  const outdoor=convert(source,mesh);
  const uv=mesh.geometry.attributes.uv.array.slice();
  const bakery={archetype:'bakery'},court={archetype:'weaver_oikia',w:10.4,d:9.6};
  rainExposure(mesh.geometry,bakery);
  const dry=convert(source,mesh);
  assert.equal(mesh.geometry.attributes.roomRain.getY(0),1);
  assert.notEqual(dry.customProgramCacheKey(),outdoor.customProgramCacheKey());
  rainExposure(mesh.geometry,court);
  assert.equal(convert(source,mesh),dry);
  assert.deepEqual(mesh.geometry.attributes.uv.array,uv);
  const {vertexShader,fragmentShader,uniforms}=shader(dry);
  assert.match(vertexShader,/attribute vec2 roomRain;/);
  assert.match(fragmentShader,/#define AF_ROOM_RAIN/);
  assert.equal(uniforms.afWet,wetness);
  assert.doesNotMatch(shader(outdoor).fragmentShader,/#define AF_ROOM_RAIN/);
  const desk=new Mesh(new BoxGeometry(),source);
  desk.userData.rainFrame=rainFrame(bakery);
  const underRoof=convert(source,desk);
  desk.userData.rainFrame=rainFrame(court);
  const courtyard=convert(source,desk);
  assert.notEqual(courtyard,underRoof);
  assert.equal(courtyard.customProgramCacheKey(),underRoof.customProgramCacheKey());
  assert.deepEqual(shader(underRoof).uniforms.afRainFrame.value.toArray(),[0,0,0,1]);
  assert.deepEqual(shader(courtyard).uniforms.afRainFrame.value.toArray(),rainFrame(court));
  assert.match(shader(courtyard).vertexShader,/position.xz\*afRainFrame.xy/);
});

test('the three wall finishes keep their local dimensions, smoke level and mineral palette in WebGL',()=>{
  const {convert}=createGLFinishes({textures,pbr:null});
  let program;
  for(const [name,kind,smoke] of [
    ['classical-fresco:23404d',1,.22],['classical-fresco:7a261d',1,.22],
    ['raw-mudbrick:8d7e69',2,.48],['sooty-limewash:d0c0a6',3,.94],
  ]){
    const source=new MeshStandardNodeMaterial({name});
    const wall=new Mesh(new BoxGeometry(),source);
    const plain=convert(source,wall);
    assert.equal(shader(plain).uniforms.afRoomSize,undefined);
    wall.userData.roomFinish=[4.67,4.17,4.25,smoke];
    const material=convert(source,wall);
    assert.notEqual(material,plain);
    program??=material.customProgramCacheKey();
    assert.equal(material.customProgramCacheKey(),program);
    attachBouncedLight(material,{});
    const {uniforms,fragmentShader,vertexShader}=shader(material);
    assert.equal(uniforms.afPlate.value,textures.plaster);
    assert.deepEqual(uniforms.afRoomSize.value.toArray(),wall.userData.roomFinish);
    assert.equal(uniforms.afWallFinish.value,kind);
    if(kind===1)assert.equal(uniforms.afDado.value.getHex(),parseInt(name.split(':')[1],16));
    assert.match(fragmentShader,/#define AF_ROOM_WALL/);
    assert.match(fragmentShader,/agBounce\(enu,N\)/);
    assert.match(vertexShader,/abs\(normal.z\)/);
    // A shared graph may be reused in a slightly wider court.
    wall.userData.roomFinish[0]+=.15;
    assert.notEqual(convert(source,wall),material);
    assert.equal(uniforms.afRoomSize.value.x,4.67);
    assert.equal(source.color.getHex(),0xffffff);
    assert.equal(source.vertexColors,false);
  }
});

test('charted boards in a room reuse the shared wood plate and keep rain exposure independent',()=>{
  const map=new Texture(),armMap=new Texture();
  const {convert}=createGLFinishes({textures,pbr:name=>{
    assert.equal(name,'rough_wood');
    return {map,armMap};
  }});
  const source=new MeshStandardNodeMaterial({name:'stone:timber'});
  const mesh=new Mesh(new BoxGeometry(),source);
  const street=shader(convert(source,mesh));
  mesh.userData.rainFrame=rainFrame({archetype:'olive_press'});
  const {uniforms,fragmentShader}=shader(convert(source,mesh));
  assert.equal(uniforms.afStyle.value,9);
  assert.equal(uniforms.afDetailColor.value,map);
  assert.equal(uniforms.afMask.value,armMap);
  assert.match(fragmentShader,/#define AF_ROOM_RAIN/);
  assert.match(fragmentShader,/#define AF_CUT_BOARDS/);
  assert.match(fragmentShader,/if\(afStyle==9\)\{[^}]+#ifdef AF_CUT_BOARDS[^}]*if\(vAfUV.x < -2.\) texCoord=vAfUV;/);
  assert.doesNotMatch(street.fragmentShader,/#define AF_ROOM_RAIN/);
  assert.doesNotMatch(street.fragmentShader,/#define AF_CUT_BOARDS/);
});

test('an uncovered timber deck retains vertex tint, contact, daylight, and full exposure to rain',()=>{
  const wetness={value:.93},base={map:new Texture(),armMap:new Texture()};
  const {convert}=createGLFinishes({textures,wetness,pbr:()=>base});
  const source=new MeshStandardNodeMaterial({name:'stone:timber',vertexColors:true});
  const mesh=new Mesh(new BoxGeometry(),source);
  for(const [attr,n] of [['aux',4],['color',3]])
    mesh.geometry.setAttribute(attr,new Float32BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count*n),n));
  const plain=convert(source,mesh);
  mesh.userData.cutBoards=true;
  const deck=convert(source,mesh);
  assert.equal(deck.vertexColors,true);
  assert.notEqual(deck.customProgramCacheKey(),plain.customProgramCacheKey());
  attachBouncedLight(deck,{});
  const {vertexShader,fragmentShader,uniforms}=shader(deck);
  assert.equal(uniforms.afWet,wetness);
  assert.equal(uniforms.afRainFrame,undefined);
  assert.match(vertexShader,/attribute vec4 aux;/);
  assert.match(fragmentShader,/agBounce\(enu,N\)/);
  assert.match(fragmentShader,/#include <lights_fragment_begin>/);
  assert.match(fragmentShader,/#define AF_CUT_BOARDS/);
  assert.doesNotMatch(fragmentShader,/#define AF_ROOM_RAIN/);
  const masonry=new MeshStandardNodeMaterial({name:'stone:mudbrick'});
  assert.doesNotMatch(shader(convert(masonry,mesh)).fragmentShader,/#define AF_CUT_BOARDS/);
  mesh.geometry.deleteAttribute('uv');
  assert.equal(convert(source,mesh),plain);
});

test('pebble floor has a separate plate program and preserves exact dimensions for the border',()=>{
  const {convert}=createGLFinishes({textures,pbr:null});
  const source=new MeshStandardNodeMaterial({name:'attic-mosaic:8.9x2.9'});
  const floor=new Mesh(new PlaneGeometry(8.93,2.88),source);
  const plain=convert(source,floor);
  floor.userData.roomFinish=[8.93,2.88,3,0];
  const material=convert(source,floor);
  const s=shader(material);
  assert.notEqual(plain.customProgramCacheKey(),material.customProgramCacheKey());
  assert.deepEqual(s.uniforms.afRoomSize.value.toArray(),[8.93,2.88,3,0]);
  assert.equal(s.uniforms.afPlate.value,textures.stone);
  assert.match(s.fragmentShader,/#define AF_ROOM_MOSAIC/);
  assert.doesNotMatch(s.fragmentShader,/#define AF_ROOM_WALL/);
});

test('six and eight petal mosaics alternate pigment between whole lobes in both renderers',()=>{
  const {convert}=createGLFinishes({textures,pbr:null});
  const mesh=new Mesh(new PlaneGeometry(8.9,2.9));
  const sources=new Set(),programs=new Set();
  const unwrap=n=>n.isVarNode?unwrap(n.node):n;
  for(const petals of [6,8]){
    const source=offlineMonument(()=>atticMosaicFloorMaterial({roomW:8.9,roomD:2.9,seed:2,petals}));
    sources.add(source);
    // Inspect the actual TSL contour and pigment masks around the boss.
    const nodes=new Set([source.colorNode]),frequencies=[];
    for(const n of nodes){
      for(const c of n.getChildren())nodes.add(c);
      if(n.method!=='cos')continue;
      const angle=unwrap(n.aNode);
      if(angle.op==='*'&&unwrap(angle.aNode).method==='atan')frequencies.push(angle.bNode.value);
    }
    assert.deepEqual(frequencies.sort((a,b)=>a-b),[petals/2,petals]);
    mesh.userData.roomFinish=[8.9,2.9,2,petals];
    const gl=convert(source,mesh),s=shader(gl);
    programs.add(gl.customProgramCacheKey());
    assert.equal(s.uniforms.afRoomSize.value.w,petals);
    assert.match(s.fragmentShader,/cos\(petals\*angle\)/);
    assert.match(s.fragmentShader,/cos\(\.5\*petals\*angle\)/);
  }
  assert.equal(sources.size,2);
  assert.equal(programs.size,1);
});
