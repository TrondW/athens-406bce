import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGLWater, mirrorWaterCamera } from '../src/core/gl-water.js';
import { seaDepthTexture, waterFinish, waterKind } from '../src/core/gl-water-finish.js';
import { createAegeanSeaOpticalMaterial } from '../src/core/webgpu_water.js';

const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-7, a+' != '+b);
const newCamera = () => new THREE.PerspectiveCamera(50, 16/9, .12, 18000);

test('reflected view keeps head roll and lens shift, clipping geometry below the surface', () => {
  const camera = newCamera(), mirror = newCamera();
  camera.setViewOffset(1600,900,2,1,1600,900);
  camera.position.set(4,13,7);
  camera.lookAt(0,10,0);
  camera.rotateZ(.09);
  camera.updateMatrixWorld();
  const p = camera.projectionMatrix.clone();
  assert.equal(mirrorWaterCamera(camera,mirror,10),true);
  near(mirror.position.y,7);
  const direction = m => m.getWorldDirection(new THREE.Vector3());
  assert.ok(direction(camera).reflect(new THREE.Vector3(0,1,0)).distanceTo(direction(mirror)) < 1e-7);
  near(new THREE.Vector3(0,9.992,0).project(mirror).z,-1);
  assert.ok(new THREE.Vector3(0,9.8,0).project(mirror).z < -1);
  const point = new THREE.Vector3(0,11,0);
  assert.ok(Math.abs(point.clone().project(mirror).z) < 1);
  assert.ok(point.clone().project(mirror).unproject(mirror).distanceTo(point) < 1e-7);
  assert.ok(camera.projectionMatrix.equals(p));
  assert.equal(mirrorWaterCamera(camera,mirror,13),false);
});

function fixture() {
  const scene = new THREE.Scene(), camera = newCamera(), worldRoot = new THREE.Group();
  scene.add(camera,worldRoot);
  camera.position.set(0,3,7);
  camera.lookAt(0,0,0);
  const previous = {name:'prior cubemap'};
  const renderer = {
    extensions:{has:type=>type==='EXT_color_buffer_float'},
    shadowMap:{autoUpdate:true,needsUpdate:true}, xr:{enabled:true},
    getDrawingBufferSize:v=>v.set(1440,810),
    getActiveCubeFace:()=>4, getActiveMipmapLevel:()=>2,
    binding:[previous,4,2], getRenderTarget(){return this.binding[0]},
    setRenderTarget(...args){this.binding=args},
    autoClear:true, render(){},
  };
  const water = createGLWater({renderer,scene,camera,worldRoot});
  function surface(name,geometry=new THREE.PlaneGeometry(8,6).rotateX(-Math.PI/2)) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
    mesh.name = name;
    worldRoot.add(mesh);
    assert.equal(water.register(mesh),true);
    return mesh;
  }
  return {scene,worldRoot,camera,renderer,water,surface,previous};
}

test('one shared reflection hides every liquid, suppresses recursion and restores state even if drawing fails', () => {
  const {renderer,water,surface,worldRoot,scene,previous} = fixture();
  const river = surface('stream-ilissos');
  const canal = surface('stream-eridanos-west');
  const drain = surface('agora-great-drain');
  drain.visible = false;
  const stone = new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  stone.name = 'agora-great-drain-footbridges';
  worldRoot.add(stone);
  assert.equal(water.register(stone,'athens-roads-and-waterworks'),false);
  const distant = stone.clone();
  distant.geometry.computeBoundingSphere();
  distant.position.z = -300;
  worldRoot.add(distant);
  let renders = 0;
  renderer.render = (s,m) => {
    renders++;
    assert.equal(s,scene);
    near(m.position.y,-3);
    for (const mesh of [river,canal,drain]) assert.equal(mesh.visible,false);
    assert.equal(stone.visible,true);
    assert.equal(distant.visible,false);
    water.update(.17);
    assert.equal(renderer.shadowMap.needsUpdate,false);
    assert.equal(renderer.shadowMap.autoUpdate,false);
    assert.equal(renderer.xr.enabled,false);
    const rt = renderer.getRenderTarget();
    assert.equal(rt.width,720);
    assert.equal(rt.height,405);
    assert.equal(rt.texture.type,THREE.HalfFloatType);
    throw Error('test drawing failure');
  };
  assert.throws(()=>water.update(.016),/test drawing failure/);
  assert.equal(renders,1);
  assert.deepEqual(renderer.binding,[previous,4,2]);
  assert.deepEqual(renderer.shadowMap,{autoUpdate:true,needsUpdate:true});
  assert.equal(renderer.xr.enabled,true);
  assert.equal(distant.visible,true);
  assert.deepEqual([river.visible,canal.visible,drain.visible],[true,true,false]);
  renderer.render = () => {};
  water.update(.016);
  assert.equal(water.stats.captures,1);
  water.dispose();
  assert.equal(river.material.name,'');
  assert.equal(river.receiveShadow,false);
});

test('separate ribbon sections select their own height, skipping dry gaps, hidden water and redundant frames', () => {
  const {camera,water,surface,worldRoot} = fixture();
  const positions = [], indices = [];
  for (const [x,y] of [[0,1],[65,5]]) {
    const offset = positions.length/3;
    positions.push(x-3,y,-3, x-3,y,3, x+3,y,-3, x+3,y,3);
    indices.push(offset,offset+1,offset+2,offset+2,offset+1,offset+3);
  }
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  ribbon.setIndex(indices);
  const mesh = surface('stream-eridanos-east',ribbon.toNonIndexed());
  water.update(.016);
  near(water.stats.level,1);
  water.update(.016);
  assert.equal(water.stats.captures,1);
  camera.position.x = 31;
  water.update(.2);
  assert.equal(water.stats.active,false);
  camera.position.set(65,8,7);
  water.update(.016);
  near(water.stats.level,5);
  assert.equal(water.stats.captures,2);
  camera.position.x -= 512;
  worldRoot.position.x = -512;
  water.update(.016);
  near(water.stats.level,5);
  assert.equal(water.stats.captures,3);
  worldRoot.visible = false;
  water.update(.25);
  assert.equal(water.stats.active,false);
  worldRoot.visible = true;
  camera.lookAt(camera.position.x,10,100);
  water.update(.25);
  assert.equal(water.stats.active,false);
  assert.equal(mesh.visible,true);
  water.dispose();
});

test('the terrain depth texture gates near-shore reflections while the sea under dry ground stays dormant', () => {
  const {worldRoot,water,camera} = fixture();
  const data = new Uint8Array(16*16*4);
  const bathy = new THREE.DataTexture(data,16,16);
  const source = createAegeanSeaOpticalMaterial(bathy);
  assert.equal(seaDepthTexture(source),bathy);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(64000,64000).rotateX(-Math.PI/2),source);
  worldRoot.add(sea);
  assert.ok(water.register(sea));
  assert.equal(sea.material.depthWrite,true);
  water.update(.2);
  assert.equal(water.stats.captures,0);
  for(let i=1;i<data.length;i+=4)data[i]=42; // shallow water
  water.update(.2);
  assert.equal(water.stats.captures,1);
  camera.lookAt(0,50,0);
  water.update(.2);
  assert.equal(water.stats.active,false);
  water.dispose();
  assert.equal(sea.material,source);
});

test('water hooks extend the installed Three.js shader and leave wet masonry and banks alone', () => {
  for (const name of ['athens-wet-stone-basin-kit','athens-mossy-stream-bank-pbr'])
    assert.equal(waterKind({material:{name}}),null);
  for (const kind of ['sea','river','drain','pool','basin','clay','trough']) {
    const mat = waterFinish(kind,{});
    const shader = {...THREE.ShaderLib.standard, uniforms:{}};
    mat.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/vWater = \(modelMatrix/);
    assert.match(shader.fragmentShader,/wFresnel = .0204/);
    assert.match(shader.fragmentShader,/uWaterVP \* vec4\(vWater/);
    assert.ok(shader.uniforms.uWaterOptics.value.isDataTexture);
    assert.equal(mat.transparent,!['sea','clay'].includes(kind));
    mat.dispose();
  }
});

test('a fountain jet and foam move without requesting their own reflection capture', () => {
  const {worldRoot,water} = fixture();
  for (const name of ['athens-fountain-jet-optical-tsl','athens-fountain-splash-plunge-lit-tsl']) {
    const drops = new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name}));
    worldRoot.add(drops);
    assert.ok(water.register(drops));
    const shader = {...THREE.ShaderLib.standard, uniforms:{}};
    drops.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/wBubbles/);
    assert.doesNotMatch(shader.fragmentShader,/wProject/);
    assert.equal(drops.material.depthWrite,false);
  }
  water.update(.2);
  assert.equal(water.stats.captures,0);
  water.dispose();
});

test('the optional nave basin clears the lamps and only reflects while its room is visible',async()=>{
  const {addBasin,basin}=await import('../src/arch/naos-basin.js');
  const {sanctuary}=await import('../src/arch/naos.js');
  const {eastLamps,naveWidth}=await import('../src/arch/parthenon.js');
  const {renderer,water,worldRoot,camera}=fixture();
  const room=new THREE.Group();
  worldRoot.add(room);
  room.position.set(52,91,-73);
  room.rotation.y=1.34;
  const bed=addBasin(room,new THREE.MeshStandardMaterial(),new THREE.MeshBasicMaterial());
  const [surface,rim]=bed.children;
  assert.equal(water.register(rim),false);
  assert.equal(water.register(surface),true);
  surface.geometry.computeBoundingBox();
  rim.geometry.computeBoundingBox();
  const panel=surface.geometry.boundingBox,extent=panel.getSize(new THREE.Vector3());
  near(extent.x,naveWidth);
  near(extent.x*extent.z,90);
  near(panel.max.y-sanctuary.pavement,.03);
  near(rim.geometry.boundingBox.max.y,basin.rimTop);
  for(const lamp of eastLamps)assert.ok(panel.min.z-basin.rimDepth>lamp[2]+.43);
  const local=(y,z)=>room.localToWorld(new THREE.Vector3(0,y,z));
  camera.position.copy(local(2.14,18.4));
  camera.lookAt(local(.5,8));
  renderer.render=(_,mirror)=>{
    assert.equal(surface.visible,false);
    near(mirror.position.y,2*(room.position.y+basin.level)-camera.position.y);
  };
  water.update(.2);
  assert.equal(water.stats.source,'Parthenon:still-water');
  assert.equal(water.stats.captures,1);
  assert.equal(surface.material.transparent,true);
  assert.equal(surface.material.depthWrite,false);
  assert.equal(surface.visible,true);
  bed.visible=false;
  water.update(.2);
  assert.equal(water.stats.active,false);
  assert.equal(water.stats.captures,1);
  water.dispose();
});
