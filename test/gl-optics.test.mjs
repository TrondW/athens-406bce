import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createGLOptics } from '../src/core/gl-optics.js';

// Use actual Three cameras, light, materials and targets, and record each
// submission without needing a window system for the node test suite.
function ride({hdr=true,pcf=true}={}) {
  const camera = new T.PerspectiveCamera(54,1.6,.12,18000);
  const scene = new T.Scene();
  camera.position.set(-78,143,-16);
  const sun = new T.DirectionalLight(0xfff6ee,3.1);
  sun.castShadow = true;
  sun.position.set(48,100,-61);
  sun.updateMatrixWorld();
  sun.shadow.updateMatrices(sun);
  const depth = new T.DepthTexture(2048,2048);
  if(pcf) depth.compareFunction=T.LessEqualCompare;
  sun.shadow.map = new T.WebGLRenderTarget(2048,2048,{depthTexture:depth});

  const size = new T.Vector2(1499,815);
  const draws = [];
  const output = new T.WebGLRenderTarget(size.x,size.y);
  let destination = output, face = 2, level = 1;
  const renderer = {
    autoClear:false, shadowMap:{enabled:true},
    extensions: {has:key=>hdr && key==='EXT_color_buffer_float'},
    getDrawingBufferSize(out){ return out.copy(size); },
    getRenderTarget(){ return destination; },
    getActiveCubeFace(){ return face; },
    getActiveMipmapLevel(){ return level; },
    setRenderTarget(to,f=0,l=0) { destination=to; face=f; level=l; },
    render(object,view) {
      const material = object.material;
      const name = object===scene?'city':material.name.slice(7);
      const params = {};
      if(material) {
        for(const [k,{value:v}] of Object.entries(material.uniforms)) {
          if (v?.isTexture && new RegExp('\\b'+k+'\\b').test(material.fragmentShader)) {
            assert.notEqual(v,destination.texture,'feedback in '+name);
          }
          params[k]=v?.isMatrix4 || v?.isVector3 || v?.isVector2?v.clone():v;
        }
      }
      draws.push({name,target:destination,projection:view.projectionMatrix.clone(),params,
        vp:new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)});
      if(this.fail===name)throw Error('injected failure');
    },
  };
  const optic=createGLOptics({renderer,scene,camera,sun});
  function frame(dt=1/60,stages) {
    const old=camera.projectionMatrix.clone(), inverse=camera.projectionMatrixInverse.clone();
    draws.length=0;
    try { optic.render(dt,stages); }
    finally {
      assert.equal(destination,output);
      assert.equal(face,2);
      assert.equal(level,1);
      assert.equal(renderer.autoClear,false);
      assert.deepEqual(camera.projectionMatrix,old);
      assert.deepEqual(camera.projectionMatrixInverse,inverse);
    }
    return Object.fromEntries(draws.map(draw=>[draw.name,draw]));
  }
  return {optic,scene,camera,sun,renderer,output,size,frame};
}

test('only profiled frames time the city and five post stages, including a direct-render fallback',t=>{
  const {optic,frame,renderer,size}=ride();
  let clock=0,reads=0;
  t.mock.method(performance,'now',()=>{reads++;return clock;});
  const render=renderer.render;
  const times={city:12,atmosphere:5,resolve:4,pyramid:3,adapt:2,present:1};
  renderer.render=function(object,view){
    clock+=times[object.material?.name.slice(7)??'city'];
    render.call(this,object,view);
  };
  const plain=frame(0);
  assert.equal(reads,0);
  const stages={};
  const timed=frame(0,stages);
  assert.deepEqual(stages,{...times,post:15});
  assert.deepEqual(Object.keys(timed),Object.keys(plain));
  for(const key of Object.keys(plain))assert.deepEqual(timed[key].projection,plain[key].projection);
  const calls=reads;
  optic.presentLast();
  assert.equal(reads,calls);
  assert.deepEqual(stages,{...times,post:15});
  size.set(0,0);
  assert.deepEqual(frame(0,stages),{});
  assert.ok(Object.values(stages).every(t=>t===0));
  optic.setEnabled(false);
  assert.deepEqual(Object.keys(frame(0,stages)),['city']);
  assert.deepEqual(stages,{city:12,post:0,atmosphere:0,resolve:0,pyramid:0,adapt:0,present:0});
  optic.dispose();
});

test('WebGL post keeps illumination linear and reduces air, bloom and metering selectively',()=>{
  const {frame,output,sun,optic}=ride();
  const result=frame();
  assert.deepEqual(Object.keys(result),['city','atmosphere','resolve','pyramid','adapt','present']);
  const {city,atmosphere,resolve,pyramid,adapt,present}=result;
  assert.equal(city.target.texture.type,T.HalfFloatType);
  assert.equal(city.target.depthTexture,atmosphere.params.tDepth);
  assert.equal(atmosphere.params.tShadow,sun.shadow.map.depthTexture);
  assert.ok(atmosphere.params.shaftGain>0);
  assert.deepEqual([atmosphere.target.width,atmosphere.target.height],[750,408]);
  assert.deepEqual([pyramid.target.width,pyramid.target.height],[375,204]);
  assert.equal(pyramid.target.texture.generateMipmaps,true);
  assert.equal(pyramid.params.tLinear,resolve.target.texture);
  assert.equal(resolve.params.tScene,city.target.texture);
  assert.equal(resolve.params.tAir,atmosphere.target.texture);
  assert.equal(adapt.params.tPyramid,pyramid.target.texture);
  assert.equal(adapt.target.texture.type,T.UnsignedByteType);
  assert.deepEqual([adapt.target.width,adapt.target.height],[1,1]);
  assert.equal(present.target,output);
  assert.equal(present.params.tExposure,adapt.target.texture);
  assert.equal(present.params.tLinear,resolve.target.texture);
  optic.dispose();
});

test('a moving eye reprojects to the exact previously jittered camera, alternating both histories',()=>{
  const {optic,camera,frame}=ride();
  const first=frame(), second=frame();
  assert.equal(first.resolve.params.reuse,false);
  assert.notDeepEqual(second.city.projection,first.city.projection);
  camera.position.add(new T.Vector3(.17,.008,-.25));
  camera.rotation.y=.1;
  const third=frame();
  assert.equal(third.resolve.params.reuse,true);
  assert.equal(third.resolve.params.tPrevious,second.resolve.target.texture);
  assert.equal(third.adapt.params.tMeter,second.adapt.target.texture);
  assert.equal(third.resolve.target,first.resolve.target);
  const point = new T.Vector4(-77,144,-22,1);
  const expected = point.clone().applyMatrix4(second.city.vp);
  const actual = point.clone().applyMatrix4(camera.matrixWorldInverse)
    .applyMatrix4(third.resolve.params.oldClipFromView);
  assert.ok(actual.sub(expected).length()<1e-9);
  const still = frame(0);
  assert.equal(still.resolve.params.reuse,false);
  assert.equal(still.adapt.params.metered,false);
  assert.deepEqual(still.city.projection,camera.projectionMatrix);
  optic.dispose();
});

test('cuts, resizes and errors invalidate the buffers without leaving a jittered projection',()=>{
  const {frame,optic,camera,size,renderer}=ride();
  frame();
  assert.ok(frame().resolve.params.reuse);
  camera.position.z+=60;
  assert.equal(frame().resolve.params.reuse,false);
  size.set(400,300);
  const after=frame();
  assert.equal(after.resolve.params.reuse,false);
  assert.equal(after.adapt.params.metered,false);
  assert.equal(after.city.target.width,400);
  assert.equal(after.atmosphere.target.width,200);
  renderer.fail='pyramid';
  assert.throws(()=>frame(),/injected failure/);
  renderer.fail=null;
  assert.equal(frame().resolve.params.reuse,false);
  optic.reset();
  assert.equal(frame().adapt.params.metered,false);
  optic.dispose();
  assert.throws(()=>frame(),/disposed/);
});

test('the byte fallback and the per-effect switches remain usable without shadow samplers',()=>{
  const {frame,optic}=ride({hdr:false,pcf:false});
  assert.equal(optic.hdr,false);
  const {city,atmosphere}=frame();
  assert.equal(city.target.texture.type,T.UnsignedByteType);
  assert.equal(atmosphere.params.tShadow,null);
  assert.equal(atmosphere.params.shaftGain,0);
  Object.assign(optic.settings,{taa:false,ssao:false,bloom:false,adaptive:false,distortion:false});
  optic.setExposure(.83);
  const {resolve,adapt,present}=frame();
  assert.equal(resolve.params.reuse,false);
  assert.equal(resolve.params.aoGain,0);
  assert.equal(adapt.params.adaptive,false);
  assert.equal(present.params.exposure,.83);
  assert.equal(present.params.lens,0);
  assert.equal(present.params.bloomGain,0);
  optic.setEnabled(false);
  assert.deepEqual(Object.keys(frame()),['city']);
  optic.dispose();
});

test('canvas captures retain temporal resolve and exposure without redrawing the city',()=>{
  const {frame,optic,renderer,output}=ride();
  assert.equal(optic.presentLast(),false);
  frame();const current=frame();
  let submissions=0;
  renderer.render=object=>{
    submissions++;
    assert.equal(object.material.name,'Athens present');
    assert.equal(object.material.uniforms.tLinear.value,current.resolve.target.texture);
    assert.equal(object.material.uniforms.tExposure.value,current.adapt.target.texture);
    assert.equal(renderer.getRenderTarget(),output);
  };
  assert.equal(optic.presentLast(),true);
  assert.equal(submissions,1);
  optic.reset();
  assert.equal(optic.presentLast(),false);
});

test('inspection and close drive focus on the presentation pass without blurring history',()=>{
  const {optic,frame}=ride();
  const focus=optic.uniforms;
  assert.equal(frame().present.params.focusBlend,0);
  focus.focusDistance.value=.557;
  focus.focusBlend.value=.97;
  focus.inspectionLens.value=.035;
  const shot=frame();
  assert.equal(shot.present.params.focusDistance,.557);
  assert.equal(shot.present.params.inspectionLens,.035);
  assert.equal(shot.present.params.focusBlend,.97);
  assert.equal(shot.present.params.tLinear,shot.resolve.target.texture);
  focus.focusBlend.value=0;
  focus.inspectionLens.value=0;
  assert.equal(frame().present.params.focusBlend,0);
  optic.dispose();
});

test('optional review measures the central field after rendering and preserves the draw target',()=>{
  for(const hdr of [true,false]){
    const {optic,renderer,output,frame}=ride({hdr});
    assert.equal(optic.surveyDepth(),null);
    assert.ok(!frame().surveyDepth);
    renderer.readRenderTargetPixels=(target,x,y,w,h,bytes)=>{
      assert.equal(target.texture.type,T.UnsignedByteType);
      assert.equal(renderer.getRenderTarget(),target);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const cm=i<16?49:i<24?159:i<32?308:800;
        bytes.set([cm>>8,cm&255,0,255],4*(w*j+i));
      }
    };
    assert.deepEqual(optic.surveyDepth(),{samples:144,median:3.08,underHalf:0,underTwo:.5,underFive:1});
    assert.equal(renderer.getRenderTarget(),output);
    assert.equal(renderer.getActiveCubeFace(),2);
    assert.equal(renderer.getActiveMipmapLevel(),1);
    assert.ok(frame().resolve.params.reuse);
    renderer.readRenderTargetPixels=()=>{throw Error('readback failure')};
    assert.throws(()=>optic.surveyDepth(),/readback failure/);
    assert.equal(renderer.getRenderTarget(),output);
    optic.dispose();
    assert.equal(optic.surveyDepth(),null);
  }
});
