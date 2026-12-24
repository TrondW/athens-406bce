import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cityShadow} from '../src/core/gl-city-shadow.js';
import {createDaylight} from '../src/core/gl-daylight.js';

function shadowScene(){
  const c=cityShadow(256),dir=new T.Vector3(.41,.7,.28).normalize();
  const calls=[],previous=new T.WebGLRenderTarget(4,4);
  const renderer={shadowMap:{needsUpdate:true},target:previous,
    getRenderTarget(){return this.target},getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,
    setRenderTarget(t){this.target=t},
    render(s,v){
      assert.equal(this.shadowMap.needsUpdate,false);
      assert.equal(this.target.depthTexture,c.uniforms.acDistant.value);
      calls.push({s,v,projection:c.uniforms.acClip.value.clone()});
    }};
  const houses={userData:{houseColliders:[{cx:-128,cz:41,halfW:6,halfD:3,minY:52,maxY:58,rotY:.39}]}};
  return {renderer,previous,calls,c,dir,houses};
}
test('the outer cascade fits the uncropped house boxes and redraws only for a new direction or source',()=>{
  const {renderer,previous,calls,c,dir,houses}=shadowScene();
  const draw=()=>c.update(renderer,dir,4.5);
  draw();assert.equal(calls.length,0);
  c.collect(houses);c.collect(houses);
  draw();draw();
  assert.equal(calls.length,1);
  const {s,projection}=calls[0];
  assert.equal(s.children.length,1);
  const m=new T.Matrix4();s.children[0].getMatrixAt(0,m);
  const middle=new T.Vector3().setFromMatrixPosition(m);
  assert.ok(middle.distanceTo(new T.Vector3(-128,54.925,41))<.0001);
  const a=middle.clone().applyMatrix4(projection);
  const b=middle.clone().addScaledVector(dir,42).applyMatrix4(projection);
  assert.ok(b.z<a.z&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<1e-7);
  const grid=new T.Mesh(new T.PlaneGeometry(128,128,8,8).rotateX(-Math.PI/2));
  grid.name='terrain-core-2400m-0';
  c.collect(grid);draw();
  assert.equal(calls.length,2);assert.equal(s.children[1].geometry.index.count,4*4*6);
  dir.x+=.0001;dir.normalize();draw();assert.equal(calls.length,2);
  dir.x+=.025;dir.normalize();draw();assert.equal(calls.length,3);
  assert.ok(!projection.equals(c.uniforms.acClip.value));
  assert.equal(renderer.target,previous);assert.equal(renderer.shadowMap.needsUpdate,true);
  c.update(renderer,dir,0);assert.equal(c.uniforms.acEnabled.value,0);
  renderer.render=()=>{throw Error('Interrupted')};dir.negate();
  assert.throws(draw,/Interrupted/);
  assert.equal(renderer.target,previous);assert.equal(renderer.shadowMap.needsUpdate,true);
  c.dispose();previous.dispose();
});

test('distant shadow modulates direct solar light in ENU with or without clouds',()=>{
  const {c}=shadowScene();
  for(const clouds of [true,false]){
    const m=new T.MeshStandardMaterial();
    createDaylight({value:new T.Vector3()},clouds,c).attach(m);
    const sh={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(sh);
    const src=sh.fragmentShader;
    assert.ok(src.indexOf('float acCitySun')>0&&src.indexOf('float acCitySun')<src.indexOf('void main()'));
    assert.equal(sh.uniforms.acDistant.value.compareFunction,T.LessEqualCompare);
    assert.equal(src.includes('float acTransmission'),clouds);
    assert.match(src,/acCitySun\(cameraPosition-acOrigin-vViewPosition\*mat3\(viewMatrix\)/);
    assert.match(src,/vDirectionalShadowCoord\[0\]/);
    m.dispose();
  }
  c.dispose();
});

test('the cached light pass retains each crown’s centre, turn and independent radii',()=>{
  const {renderer,previous,calls,c,dir,houses}=shadowScene();
  c.collect(houses);c.update(renderer,dir,4);
  const trees={userData:{crowns:new Float32Array([32,83,-75,4,1.75,5,.3,8,44,120,1,6,1,-.1])}};
  c.collect(trees);c.collect(trees);
  c.update(renderer,dir,4);c.update(renderer,dir,4);
  assert.equal(calls.length,2);
  const {s}=calls[1];
  assert.equal(s.children.length,2);
  const crowns=s.children[1],m=new T.Matrix4();
  assert.equal(crowns.count,2);
  crowns.getMatrixAt(0,m);
  const expected=new T.Matrix4().makeRotationY(.3).scale(new T.Vector3(4,1.75,5)).setPosition(32,83,-75);
  assert.ok(m.elements.every((x,i)=>Math.abs(x-expected.elements[i])<1e-5));
  crowns.getMatrixAt(1,m);
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(m).toArray(),[8,44,120]);
  assert.equal(m.elements[5],6);
  c.dispose();previous.dispose();
});

test('stationary stone keeps its sunlight while moving casters and the solar clock refresh it',async()=>{
  const {AthensGLEngine}=await import('../src/core/gl-engine.js');
  const e=Object.create(AthensGLEngine.prototype);
  Object.assign(e,{viewMode:'street',camera:new T.PerspectiveCamera(),cameraTarget:new T.Vector3(),
    lastAnchor:new T.Vector3(),sunLight:new T.DirectionalLight(),sunDir:new T.Vector3(0,1,0),
    renderer:{shadowMap:{}},worldRoot:new T.Group(),cityStats:{people:false,animals:false},
    _casterKey:7,_shadowsDirty:true,time:0});
  function refresh(t){
    e.time=t;
    e.renderer.shadowMap.needsUpdate=false;
    e._updateShadow();
    return e.renderer.shadowMap.needsUpdate;
  }
  assert.ok(refresh(0));
  e.camera.rotateY(1);
  assert.ok(!refresh(.4));
  e._casterKey=9;
  assert.ok(refresh(.41));
  e._movingShadow=true;
  assert.ok(!refresh(.5)&&refresh(.74));
  e._movingShadow=false;
  e.cityStats.animals=true;
  assert.ok(refresh(.83));
  e.cityStats.animals=false;
  e.camera.position.x+=5;
  assert.ok(refresh(.84));
  e._shadowsDirty=true;
  assert.ok(refresh(.85));
  assert.ok(!refresh(1.9)&&refresh(2.4));
});

test('a quiet doorway updates moving and final shadows with the horizon culler disabled',async()=>{
  const {AthensGLEngine}=await import('../src/core/gl-engine.js');
  const e=Object.create(AthensGLEngine.prototype);
  Object.assign(e,{viewMode:'street',camera:new T.PerspectiveCamera(),cameraTarget:new T.Vector3(),
    lastAnchor:new T.Vector3(),sunLight:new T.DirectionalLight(),sunDir:new T.Vector3(0,1,0),
    renderer:{shadowMap:{}},params:new URLSearchParams('horizon=0'),worldRoot:new T.Group(),
    _casterKey:3,_shadowsDirty:true,time:0});
  const entries=[{doorOpenT:0},{doorOpenT:1}];
  e.setRooms(entries);
  function update(t,pose){
    e.time=t;entries[1].doorOpenT=pose;
    e.renderer.shadowMap.needsUpdate=false;
    e._updateShadow();
    return e.renderer.shadowMap.needsUpdate;
  }
  assert.ok(update(0,1));
  assert.ok(!update(.6,1));
  assert.ok(update(.64,.87));
  assert.ok(!update(.68,.65));
  assert.ok(update(.73,.41));
  assert.ok(!update(.76,.74));
  assert.ok(update(.83,1));
  assert.ok(!update(1.46,1));
});

test('distant trunks bridge the low-sun gap from the planted soil to the crown in a single cached batch',()=>{
  const {renderer,previous,calls,c,dir}=shadowScene();
  const entries=[{x:732,y:59,z:445,r:.31},{x:-441,y:76,z:-21,r:.5}];
  const crowns=new Float32Array([732,71,445,5,1.8,5,.4,-441,83,-21,1,6,1,-.3]);
  const trees={userData:{crowns,treeColliders:entries}};
  dir.set(-.96,.224,-.165).normalize();
  c.collect(trees);c.collect(trees);
  c.update(renderer,dir,4);c.update(renderer,dir,4);
  assert.equal(calls.length,1);
  const trunks=calls[0].s.getObjectByName('Attica · distant trunks');
  assert.equal(trunks.count,entries.length);
  for(const [i,t] of entries.entries()){
    const m=new T.Matrix4();trunks.getMatrixAt(i,m);
    const foot=new T.Vector3(0,-.5,0).applyMatrix4(m);
    const head=new T.Vector3(0,.5,0).applyMatrix4(m);
    assert.ok(foot.distanceTo(new T.Vector3(t.x,t.y-.28,t.z))<.001);
    assert.ok(head.distanceTo(new T.Vector3().fromArray(crowns,i*7))<.001);
  }
  let disposed=0;
  for(const o of [trunks,trunks.geometry])o.addEventListener('dispose',()=>disposed++);
  c.dispose();previous.dispose();
  assert.equal(disposed,2);
});

test('the distant comparison texture requests allocation even before the first lit frame',()=>{
  const c=cityShadow(256);
  const depth=c.uniforms.acDistant.value;
  assert.equal(depth.compareFunction,T.LessEqualCompare);
  assert.ok(depth.version>0);
  c.dispose();
});
