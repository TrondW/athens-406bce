import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { channelDepths, createGLWater, mirrorWaterCamera } from '../src/core/gl-water.js';
import { seaDepthTexture, waterFinish, waterKind } from '../src/core/gl-water-finish.js';
import { createAegeanSeaOpticalMaterial } from '../src/core/webgpu_water.js';
import { createAtticSky, skyRadiance } from '../src/core/gl-sky.js';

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

function fixture(gl) {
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
    autoClear:true, render(){}, getContext:()=>gl,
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

test('a graded stream mirrors upstream even above eye level and pins reflections to contacts', () => {
  const {scene,camera,water,surface,renderer,worldRoot} = fixture();
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute([
    -4.25,1,-4, 4.25,1,-4, -4.25,.5,4, 4.25,.5,4,
  ],3));
  ribbon.setAttribute('uv', new THREE.Float32BufferAttribute([0,0,1,0,0,.8,1,.8],2));
  ribbon.setIndex([0,1,2,1,3,2]);
  ribbon.computeVertexNormals();
  const river = surface('stream-ilissos',ribbon);
  const drain = surface('agora-great-drain',ribbon.clone().scale(.25,1,1).toNonIndexed());
  drain.visible = false;
  const compile = mesh => {
    const shader = {...THREE.ShaderLib.standard,uniforms:{}};
    mesh.material.onBeforeCompile(shader);
    return shader.uniforms;
  };
  const u = compile(river);
  near(u.uChannelWidth.value,8.5);
  near(compile(drain).uChannelWidth.value,2.125);
  scene.background = null;
  scene.userData.athensSky = new THREE.Texture();
  scene.userData.athensSky.mapping = THREE.EquirectangularReflectionMapping;
  const normal = new THREE.Vector3(0,1,.0625).normalize();
  const bank = new THREE.Vector3(-1,.75,0);
  let mirror,depth;
  renderer.render = (s,m) => {
    mirror = m;
    depth = renderer.getRenderTarget().depthTexture;
  };
  for (const x of [0,-512]) {
    worldRoot.position.x = x;
    bank.x = x-1;
    camera.position.set(x,.46,9);
    camera.lookAt(x,.75,0);
    camera.rotateZ(.12);
    water.update(.2);
    assert.equal(water.stats.active,true);
    assert.ok(water.stats.level > camera.position.y);
    assert.equal(u.uWaterSky.value,scene.userData.athensSky);
    assert.ok(depth.isDepthTexture);
    assert.equal(u.uMirrorDepth.value,depth);
    const equation = u.uWaterPlane.value;
    near(equation.dot(new THREE.Vector4(...bank,1)),0);
    near(mirror.position.clone().sub(camera.position).normalize().dot(normal),-1);
    near(bank.clone().addScaledVector(normal,-.008).project(mirror).z,-1);
    const clip = new THREE.Vector4(...bank,1).applyMatrix4(u.uWaterVP.value);
    // Compare the shader's one-sample reconstruction with actual
    // distances measured from the mirror through the water to the hit.
    for (const ratio of [1,1.001,1.2,2,20]) {
      const hit = mirror.position.clone().lerp(bank,ratio);
      const z = hit.project(mirror).z;
      near((clip.z-z*clip.w)*u.uMirrorInvZ.value,1-1/ratio);
    }
    // A short lateral step reuses the texture. Reprojection should
    // move the reflection of a distant branch, but leave the wet
    // contact directly underneath it undisturbed.
    const captures = water.stats.captures;
    camera.position.x += .067;
    water.update(.001);
    assert.equal(water.stats.captures,captures);
    const h = equation.dot(new THREE.Vector4(...camera.position,1));
    const eye = camera.position.clone().addScaledVector(normal,-2*h);
    const shift = u.uMirrorEye.value.clone().sub(eye);
    near(shift.x,-.067);
    for (const ratio of [1,1.04,2,5]) {
      const projected = eye.clone().lerp(bank,ratio).project(mirror);
      const corrected = bank.clone().addScaledVector(shift,1-1/ratio).project(mirror);
      near(corrected.x,projected.x);
      near(corrected.y,projected.y);
    }
  }
  camera.position.y = .12;
  camera.lookAt(-512,.75,0);
  water.update(.2);
  assert.equal(water.stats.active,false);
  water.dispose();
});

test('bed samples follow both banks and the centre on indexed and expanded channel ribbons', () => {
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute('position',new THREE.Float32BufferAttribute([
    -2,3,0, 2,3,0, -2,2.75,2, 2,2.75,2, -2,2.5,4, 2,2.5,4,
  ],3));
  ribbon.setAttribute('uv',new THREE.Float32BufferAttribute([
    0,0, 1,0, 0,.2, 1,.2, 0,.4, 1,.4,
  ],2));
  ribbon.setIndex([0,1,2,1,3,2, 2,3,4,3,5,4]);
  const ground = (x,z) => 2+.067*x*x+.055*x-.1*z;
  for (const geometry of [ribbon,ribbon.toNonIndexed()]) {
    const samples = channelDepths(geometry,ground);
    const p = geometry.attributes.position;
    assert.equal(samples.count,p.count);
    for (let i=0; i<samples.count; i++) {
      const a=samples.getX(i), b=samples.getY(i), c=samples.getZ(i);
      for (const t of [0,.18,.5,.73,1]) {
        const depth = a*(1-t)+c*t+4*t*(1-t)*(b-(a+c)/2);
        near(depth,p.getY(i)-ground(t*4-2,p.getZ(i)));
      }
    }
  }
  assert.equal(channelDepths(new THREE.PlaneGeometry(2,2),ground),null);
});

test('a short drop into a long pool keeps the nearest bank and the distant bridge in one mirror', () => {
  const {camera,water,surface} = fixture();
  const ribbon = new THREE.BufferGeometry(), positions=[], uv=[], indices=[];
  for (let i=0; i<=18; i++) {
    const y = i===0 ? 0 : .12+.004*(i-1);
    positions.push(-2,y,-2*i,2,y,-2*i);
    uv.push(0,.2*i,1,.2*i);
    const k = 2*i;
    if (i) indices.push(k-2,k-1,k,k-1,k+1,k);
  }
  ribbon.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  ribbon.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  ribbon.setIndex(indices);
  ribbon.computeVertexNormals();
  const river = surface('stream-eridanos-west',ribbon);
  const shader = {...THREE.ShaderLib.standard,uniforms:{}};
  river.material.onBeforeCompile(shader);
  camera.lookAt(0,.15,-24);
  water.update(.2);
  const plane = shader.uniforms.uWaterPlane.value;
  near(plane.dot(new THREE.Vector4(2,0,0,1)),0);
  // A tangent to the first two metres misses the bridge by 1.27 m.
  const bridge = new THREE.Vector4(0,.164,-24,1);
  assert.ok(Math.abs(plane.dot(bridge))<.15);
  water.dispose();
});

test('reflection misses and the gulf horizon share the moving sky with the main view', () => {
  const weather = {rainIntensity:{value:0},mistBoost:{value:.2}};
  const sky = createAtticSky(null,weather);
  assert.ok(sky.mesh.material.fragmentShader.includes(skyRadiance));
  for (const kind of ['sea','river','drain','pool','trough','clay','basin','jet','splash']) {
    const mat = waterFinish(kind,{},sky);
    const shader = {...THREE.ShaderLib.standard,uniforms:{}};
    mat.onBeforeCompile(shader);
    const source = shader.fragmentShader;
    if (['basin','jet','splash'].includes(kind)) {
      assert.ok(!source.includes(skyRadiance));
    } else {
      assert.ok(source.includes(skyRadiance));
      assert.match(source,/#define WATER_ATTIC/);
      for (const [name,uniform] of Object.entries(sky.uniforms)) {
        assert.equal(shader.uniforms[name],uniform);
      }
      if (kind === 'sea') {
        assert.ok(source.indexOf('vec3 wSky = atticRadiance') < source.indexOf('if(wRange>6400.)'));
        assert.match(source,/vec3 wHorizon=wSky/);
      }
    }
    mat.dispose();
  }
  sky.dispose();
});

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
    if(kind==='river'){
      const pass=shader.fragmentShader;
      assert.match(pass,/WATER_RIVER[^#]*transformNormalByInverseViewMatrix\(normal, viewMatrix\)/);
      assert.match(pass,/wN = normalize\(wBed - wBed.y \* vec3\(wSlope.x, 0., wSlope.y\)\)/);
      assert.match(pass,/waveSlope\(wCurl\).*fwidth\(wCurl\)/);
      assert.match(pass,/wAcross = dot\(wRay.xz, wFrame\[0\]\)/);
      assert.ok(pass.indexOf('wLight *= mix(wValley')<pass.indexOf('wLight = mix(wLight,wReflected'));
      const edge=pass.indexOf('diffuseColor.a*=smoothstep(-.16,.41,wLine)');
      assert.ok(pass.indexOf('if(uChannelWidth>7.')>0);
      assert.ok(edge>pass.indexOf('wGlint)/diffuseColor.a')&&edge<pass.indexOf('#include <opaque_fragment>'));
      assert.match(pass,/wGlint \/= 1\.\+\.34\*max\(wHot-\.78,0\.\)/);
    }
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

test('the open gulf meets the photographic sky at the far plane without another reflection',()=>{
  const {worldRoot,scene,water,camera}=fixture();
  const depth=new Uint8Array(16*16*4);
  for(let j=0;j<16;j++)for(let i=0;i<4;i++)depth[(j*16+i)*4+1]=96;
  const source=createAegeanSeaOpticalMaterial(new THREE.DataTexture(depth,16,16));
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(64000,64000).rotateX(-Math.PI/2),source);
  worldRoot.add(sea);
  assert.ok(water.register(sea));
  const shader={...THREE.ShaderLib.standard, uniforms:{}};
  sea.material.onBeforeCompile(shader);
  const frag=shader.fragmentShader,u=shader.uniforms;
  const edge=frag.indexOf('vec3 wHorizon=');
  assert.ok(edge>frag.indexOf('#include <fog_fragment>')&&edge>0);
  assert.match(frag,/uHasWaterSky && wRange>6400\./);
  assert.match(frag,/equirectUv\(uWaterSkyRotation \* -wView\)/);
  assert.match(frag,/linearToOutputTexel\(vec4\(wHorizon,1\.\)\)/);
  const [,lo,hi]=frag.match(/smoothstep\((\d+)\.,(\d+)\.,wRange\)\);/).map(Number);
  const fade=d=>THREE.MathUtils.smoothstep(d,lo,hi);
  assert.equal(fade(4200),0);
  assert.equal(fade(camera.far),1);
  scene.background=new THREE.Texture();
  scene.background.mapping=THREE.EquirectangularReflectionMapping;
  camera.position.set(58.06,157.1,-15.37);
  camera.quaternion.set(.075166991,.776549729,-.094391176,.618393683).normalize();
  const view=new THREE.Vector3(-.9416,-.0069,-.3366).normalize();
  const range=-camera.position.y/view.y;
  assert.equal(fade(range),1);
  for(const angle of [-2.93,.87,2.24]){
    scene.backgroundRotation.y=angle;
    scene.backgroundIntensity=.81+.2*Math.sin(angle);
    water.update(.016);
    assert.equal(u.uWaterSky.value,scene.background);
    assert.equal(u.uHasWaterSky.value,true);
    assert.equal(u.uWaterSkyGain.value,scene.backgroundIntensity);
    const ray=view.clone().applyMatrix3(u.uWaterSkyRotation.value);
    assert.ok(ray.applyEuler(scene.backgroundRotation).distanceTo(view)<1e-6);
  }
  scene.background=new THREE.Color(0x90bade);
  water.update(.016);
  assert.equal(u.uHasWaterSky.value,false);
  assert.equal(water.stats.captures,0);
  camera.position.set(-12000,2,7);
  camera.lookAt(-12000,0,0);
  water.update(.2);
  assert.equal(water.stats.captures,1);
  for(const kind of ['river','drain','pool','basin','clay','trough','jet']){
    const mat=waterFinish(kind,{}),local={...THREE.ShaderLib.standard,uniforms:{}};
    mat.onBeforeCompile(local);
    assert.doesNotMatch(local.fragmentShader,/wHorizon/);
    mat.dispose();
  }
  water.dispose();
});

test('water that a house hides draws no reflection, and does so again once it shows',()=>{
  let shows=true,open=0,begun=0;
  const gl={ANY_SAMPLES_PASSED:1,QUERY_RESULT:2,QUERY_RESULT_AVAILABLE:3,createQuery:()=>({}),deleteQuery(){},beginQuery(k,q){assert.equal(open++,0);begun++;q.any=shows},endQuery(){open--},getQueryParameter:(q,k)=>k===3||q.any};
  const {scene,camera,renderer,water,surface}=fixture(gl),pool=surface('stream-ilissos');scene.updateMatrixWorld(true);
  const frame=()=>{const n=water.stats.captures;water.update(.8);pool.onBeforeRender(renderer,scene,camera,pool.geometry,pool.material,null);pool.onAfterRender(renderer,scene,camera,pool.geometry,pool.material,null);return water.stats.captures-n};
  let n=0;for(let i=0;i<6;i++)n+=frame();assert.ok(n>=4&&begun>=5,'seen water has its mirror '+n);
  shows=false;for(let i=0;i<5;i++)frame();assert.equal(frame()+frame(),0);assert.equal(water.stats.behind,true);
  shows=true;frame();frame();assert.ok(frame()+frame()>0,'it is back');
});

test('a swimmer sees the submerged forearm before the surface closes over it',()=>{
  const {worldRoot,water}=fixture();
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(64000,64000).rotateX(-Math.PI/2),
    createAegeanSeaOpticalMaterial(new THREE.DataTexture(new Uint8Array(16*16*4),16,16)));
  worldRoot.add(sea);
  assert(water.register(sea));
  const order=sea.renderOrder;
  const arm=water.wetArms();
  assert.equal(arm.length,8);
  for(const v of arm)assert(v.isVector3);
  water.update(1/60);
  water.update(1/120);
  assert(sea.renderOrder>14);
  assert.equal(sea.material.blending,THREE.CustomBlending);
  assert(sea.material.depthWrite&&!sea.material.transparent);
  for(let i=0;i<10;i++)water.update(1/60);
  assert.equal(sea.renderOrder,order);
  assert.equal(sea.material.blending,THREE.NormalBlending);
  water.wetArms();water.update(1/60);
  water.dispose();
  assert.equal(sea.renderOrder,order);
});
