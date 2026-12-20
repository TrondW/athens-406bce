import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {texture,uv} from 'three/tsl';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {hewnHouseGeometry,distantHouseGeometry} from '../src/city/hewn-house.js';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {houseCharts} from '../src/city/house-light.js';

test('house repairs follow the house and its face without changing the civic plaster program or sampler set',()=>{
  const plaster=new T.Texture(),gl=createGLFinishes({textures:{plaster},pbr:null});
  function wall(residential){
    const source=new MeshStandardNodeMaterial({name:'athens-lime-plaster-pbr'});
    const atlas=new T.Texture();
    atlas.name='house-wall-visibility';
    atlas.userData.residential=residential;
    source.aoNode=texture(atlas,uv(1)).r;
    const geo=new T.BoxGeometry();
    geo.setAttribute('uv1',geo.getAttribute('uv').clone());
    const mat=gl.convert(source,new T.InstancedMesh(geo,source,2));
    const shader={...T.ShaderLib.standard,uniforms:{}};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.afChart.value,atlas);
    assert.equal(shader.uniforms.afPlate.value,plaster);
    return {...shader,key:mat.customProgramCacheKey()};
  }
  const home=wall(true),stoa=wall(false);
  assert.notEqual(home.key,stoa.key);
  assert.deepEqual(Object.keys(home.uniforms),Object.keys(stoa.uniforms));
  assert.match(home.fragmentShader,/#define AF_OIKIA/);
  assert.ok(home.fragmentShader.includes('vec2 brickSize=vec2(0.45,0.084)'));
  assert.ok(home.fragmentShader.includes('float bare=smoothstep(.21,.61,damage)*chip'));
  assert.doesNotMatch(home.fragmentShader,/[$][{]/);
  assert.match(home.fragmentShader,/vec2 spot=vec2\(vAfLime\.x,vAfLocal\.y\)-centre/);
  assert.doesNotMatch(stoa.fragmentShader,/#define AF_OIKIA/);
  assert.match(home.vertexShader,/vAfDetail\.zw=.*instanceMatrix\[3\]\.xz/);
  assert.match(home.vertexShader,/vAfDetail\.xy=fract\([\s\S]*normal\.xz/);
  assert.doesNotMatch(home.vertexShader,/gl_InstanceID/);
  gl.dispose();
});

test('abraded house corners follow the cut geometry without changing the bake or the distant wall program',()=>{
  const plaster=new T.Texture(),gl=createGLFinishes({textures:{plaster},pbr:null});
  const source=new MeshStandardNodeMaterial({name:'athens-lime-plaster-pbr'});
  const atlas=new T.Texture();
  atlas.name='house-wall-visibility';
  atlas.userData.residential=true;
  source.aoNode=texture(atlas,uv(1)).r;
  const panel=new T.BoxGeometry(9.5,3,.8).toNonIndexed();
  panel.setAttribute('uv1',panel.attributes.uv.clone());
  const cut=hewnHouseGeometry(panel,{plaster:true}),light=cut.attributes.uv1.array.slice();
  const {hew}=cut.attributes;
  assert.ok(hew.count>panel.attributes.position.count);
  assert.ok(hew.getZ(0)===4&&hew.getW(0)===0&&hew.getW(36)===1);
  const compile=(geometry,name)=>{
    const wall=new T.InstancedMesh(geometry,source,1);
    wall.name=name;
    const material=gl.convert(source,wall);
    const shader={...T.ShaderLib.standard,uniforms:{}};
    material.onBeforeCompile(shader);
    return {...shader,key:material.customProgramCacheKey()};
  };
  const full=compile(cut,'neighborhoods:arch3-wall:main');
  const flat=compile(panel,'neighborhoods:arch3-wall:main');
  const other=compile(cut,'council:wall');
  assert.notEqual(full.key,flat.key);
  assert.equal(other.key,flat.key);
  assert.match(full.vertexShader,/attribute vec4 hew; varying vec3 vAfArris;/);
  assert.match(full.vertexShader,/vec3\(width,hew\.w,hew\.z-4\.\)/);
  assert.match(full.fragmentShader,/float span=vAfArris\.x\*\(1\.-sharedEnd\)/);
  assert.match(full.vertexShader,/vec2 afAlong=vec2\(afPlane.y,-afPlane.x\)/);
  assert.match(full.fragmentShader,/#define AF_LIME_RETURN/);
  assert.doesNotMatch(flat.fragmentShader,/#define AF_LIME_RETURN/);
  assert.doesNotMatch(flat.vertexShader,/attribute vec4 hew/);
  assert.deepEqual(Object.keys(full.uniforms),Object.keys(flat.uniforms));
  assert.equal(full.uniforms.afChart.value,atlas);
  assert.deepEqual(cut.attributes.uv1.array,light);
  gl.dispose();
});

test('the bakery has one continuous plaster face at the wing join and two exposed outer turns',()=>{
  const houses=buildHouseArchetypes();
  houseCharts(houses);
  const wall=hewnHouseGeometry(houses[13].wall,{plaster:true,far:true,seed:13});
  // Street survey s194 crosses the two wings on the back elevation.
  // The same template is seen from close beside the oven in s145.
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const geometry of [wall,distantHouseGeometry(wall)]){
    const mesh=new T.Mesh(geometry,material),{hew}=geometry.attributes;
    for(const [x,shared] of [[.16,true],[.25,true],[-3.92,false],[4.15,false]]){
      const ray=new T.Raycaster(new T.Vector3(x,2.15,-5),new T.Vector3(0,0,1),0,.5);
      const [hit]=ray.intersectObject(mesh);
      assert.ok(hit&&Math.abs(hit.point.z+4.7)<.001);
      const joins=hew.getZ(3*hit.faceIndex)-4;
      assert.ok(joins>=0&&joins<=3);
      assert.equal(!!(joins&(hit.uv.x<.5?1:2)),shared,'x = '+x);
    }
  }
});
