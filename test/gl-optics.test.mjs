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

test('the profile counts city draws before fullscreen passes reset WebGL statistics',()=>{
  const {optic,frame,renderer,size,scene}=ride(),stages={};
  const render=renderer.render,info=renderer.info={autoReset:true,render:{}};
  renderer.render=function(object,view){
    info.render.triangles=object===scene?23000:1;
    info.render.calls=object===scene?35:1;
    render.call(this,object,view);
  };
  frame(.016,stages);
  assert.equal(stages.cityCalls,35);
  assert.equal(stages.cityTriangles,23000);
  assert.equal(info.render.calls,1);
  size.set(0,0);
  frame(.016,stages);
  assert.equal(stages.cityCalls,0);
  assert.equal(stages.cityTriangles,0);
  optic.setEnabled(false);
  frame(.016,stages);
  assert.equal(stages.cityTriangles,23000);
  assert.equal(stages.cityCalls,35);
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

test('a short sun ray follows the actual light and can be disabled independently of ambient occlusion',()=>{
  const {frame,optic,camera,sun}=ride();
  const {params:p}=frame().atmosphere;
  assert.ok(p.contactGain>0 && p.contactGain<.5);
  const expected=sun.position.clone().sub(sun.target.position).transformDirection(camera.matrixWorldInverse);
  assert.ok(p.sunView.distanceTo(expected)<1e-7);
  optic.settings.shafts=false;
  assert.equal(frame().atmosphere.params.contactGain,p.contactGain);
  optic.settings.contact=false;
  const off=frame().atmosphere.params;
  assert.equal(off.contactGain,0);
  assert.equal(off.aoGain,p.aoGain);
  optic.settings.contact=true;
  sun.intensity=.23;
  assert.equal(frame().atmosphere.params.contactGain,0);
  sun.intensity=4;
  sun.castShadow=false;
  assert.equal(frame().atmosphere.params.contactGain,0);
  optic.dispose();
});

test('all eight jitter phases resolve back to a stationary screen pixel without drifting',()=>{
  const {frame,optic,camera,size}=ride();
  const uv=new T.Vector2(.41,.73),pixel=new T.Vector2(1/size.x,1/size.y);
  frame();
  let offsets=new T.Vector2(),travel=0;
  for(let i=0;i<16;i++){
    const {city,resolve:{params:s}}=frame();
    const hit=new T.Vector4(2*uv.x-1,2*uv.y-1,.991,1).applyMatrix4(s.invProjection);
    hit.multiplyScalar(1/hit.w);
    const old=hit.applyMatrix4(s.oldClipFromView);
    const before=new T.Vector2(.5+.5*old.x/old.w,.5+.5*old.y/old.w);
    travel+=before.clone().sub(uv).divide(pixel).length();
    const error=before.add(s.sampleShift).sub(uv).divide(pixel);
    assert.ok(error.length()<1e-6);
    offsets.x+=city.projection.elements[8]*size.x/2;
    offsets.y+=city.projection.elements[9]*size.y/2;
  }
  assert.ok(travel>6);
  assert.ok(offsets.length()<1e-6);
  camera.position.x+=7;
  assert.equal(frame().resolve.params.sampleShift.length(),0);
  assert.equal(frame(0).resolve.params.sampleShift.length(),0);
  optic.dispose();
});

test('aerial perspective tracks weather, sun loss and camera rotation independently of contrast',()=>{
  const {frame,optic,camera,scene,sun}=ride();
  scene.fog=new T.FogExp2(0x9ab3c6,.00035);
  const clear=frame().resolve.params;
  assert.equal(clear.airGain,1);
  assert.equal(clear.skyFill.getHex(),0x9ab3c6);
  camera.rotation.z=.2;
  optic.settings.weather={mistBoost:{value:.62},rainIntensity:{value:0}};
  const mist=frame().resolve.params;
  assert.ok(mist.airGain>clear.airGain);
  assert.ok(mist.shaftGain>clear.shaftGain);
  assert.ok(mist.viewUp.distanceTo(new T.Vector3(0,1,0).transformDirection(camera.matrixWorldInverse))<1e-7);
  sun.visible=false;
  const unlit=frame().resolve.params;
  assert.equal(unlit.sunView.length(),0);
  assert.equal(unlit.shaftGain,0);
  optic.settings.air=false;
  const flat=frame();
  assert.equal(flat.resolve.params.airGain,0);
  assert.equal(flat.present.params.contrastGain,1);
  optic.settings.contrast=false;
  assert.equal(frame().present.params.contrastGain,0);
  optic.dispose();
});

test('only a sustained slow walk changes raster size and full-resolution history survives both transitions',()=>{
  const {frame,optic,size,camera}=ride();
  const native=frame().city.target;
  const step=(dt=.047)=>{camera.position.x+=dt*2;return frame(dt)};
  for(let i=0;i<5;i++)assert.equal(frame(.1).city.target,native);
  for(let i=0;i<2;i++)assert.equal(step().city.target,native);
  const moving=step();
  assert.equal(optic.renderScale,.79);
  const w=Math.round(size.x*.79),h=Math.round(size.y*.79);
  assert.equal(moving.city.target.width,w);
  assert.equal(moving.atmosphere.target.height,Math.ceil(h/2));
  assert.equal(moving.resolve.params.tDepth,moving.city.target.depthTexture);
  assert.equal(moving.resolve.params.tScene,moving.city.target.texture);
  assert.equal(moving.resolve.params.tAir,moving.atmosphere.target.texture);
  assert.equal(moving.resolve.params.sourcePixel.x,1/w);
  assert.equal(moving.resolve.params.pixel.x,1/size.x);
  assert.equal(moving.resolve.target.width,size.x);
  assert.equal(moving.resolve.params.reuse,true);
  const rest=frame(.05);
  assert.equal(rest.city.target,native);
  assert.equal(rest.resolve.params.tPrevious,moving.resolve.target.texture);
  assert.equal(rest.resolve.params.reuse,true);
  for(let i=0;i<3;i++)step();
  assert.equal(optic.renderScale,.79);
  for(let i=0;i<20;i++)step(.016);
  assert.equal(optic.renderScale,1);
  for(let i=0;i<3;i++)step();
  assert.equal(optic.renderScale,.79);
  optic.uniforms.focusBlend.value=1;
  assert.equal(step().city.target,native);
  optic.uniforms.focusBlend.value=0;
  optic.settings.dynamic=false;
  for(let i=0;i<6;i++)assert.equal(step().city.target,native);
  optic.dispose();
});

test('a long overrun keeps native history and releases both motion scales on a stop',()=>{
  const {frame,optic,size,camera}=ride();
  const native=frame().city.target;
  const step=(dt=.047)=>{camera.position.x+=dt*2;return frame(dt)};
  for(let i=0;i<9;i++)step();
  assert.equal(optic.renderScale,.79);
  const busy=step();
  assert.equal(optic.renderScale,2/3);
  assert.equal(busy.city.target.width,Math.round(size.x*2/3));
  assert.equal(busy.atmosphere.target.height,Math.ceil(Math.round(size.y*2/3)/2));
  assert.equal(busy.resolve.target.width,size.x);
  assert.equal(busy.resolve.params.reuse,true);
  for(let i=0;i<20;i++)step(.016);
  assert.equal(optic.renderScale,.79);
  assert.equal(frame().city.target,native);
  assert.equal(optic.renderScale,1);
  size.set(1280,720);
  // A smaller drawing stays while it makes the frames shorter, and only then.
  for(let i=0;i<60;i++)step(optic.renderScale<1?.026:.047);
  assert.equal(optic.renderScale,.79);
  frame();for(let i=0;i<60;i++)step();
  assert.equal(optic.renderScale,1);
  optic.dispose();
});

test('a rapid turn adapts after two overruns and recovers as soon as the camera settles',()=>{
  const {frame,optic,size,camera}=ride();
  const native=frame().city.target;
  const turn=(dt=.05,delta=2*dt)=>{camera.rotation.y+=delta;return frame(dt)};
  for(let i=0;i<4;i++)assert.equal(turn(.016).city.target,native);
  assert.equal(turn().city.target,native);
  assert.equal(turn(.05,.7).city.target,native); // cut
  assert.equal(turn().city.target,native);
  const pan=turn();
  assert.equal(optic.renderScale,2/3);
  assert.equal(pan.resolve.target.width,size.x);
  assert.equal(pan.resolve.params.reuse,true);
  const stopped=frame(.05);
  assert.equal(stopped.city.target,native);
  assert.equal(stopped.resolve.params.tPrevious,pan.resolve.target.texture);
  optic.uniforms.focusBlend.value=.12;
  for(let i=0;i<4;i++)assert.equal(turn().city.target,native);
  optic.uniforms.focusBlend.value=0;
  assert.equal(turn().city.target,native);
  size.set(1280,720);
  for(let i=0;i<12;i++)turn();
  assert.equal(optic.renderScale,.79);
  optic.dispose();
});

test('shader preflight reserves moving targets only at reachable scales',()=>{
  const {optic,size,renderer}=ride(),warmed=[];
  renderer.initRenderTarget=t=>warmed.push(t);
  size.set(960,540);
  optic.warmMotionTargets();
  assert.equal(warmed.length,0);
  size.set(1440,810);
  optic.warmMotionTargets();
  assert.deepEqual(warmed.map(t=>t.width),[1138,569,960,480]);
  assert.ok(warmed[0].depthTexture&&warmed[2].depthTexture);
  warmed.length=0;
  size.set(1280,720);
  optic.render();
  optic.render();
  assert.deepEqual(warmed.map(t=>t.width),[1011,506]);
  optic.settings.dynamic=false;
  optic.warmMotionTargets();
  assert.equal(warmed.length,2);
  optic.dispose();
});

test('twilight preserves a comparison texture while disabling direct sunlight',()=>{
  const {sun,frame,optic}=ride();
  const depth=sun.shadow.map.depthTexture;
  const daytime=sun.intensity;
  assert.ok(frame().atmosphere.params.shaftGain>0);
  sun.intensity=0;
  const dark=frame().atmosphere.params;
  assert.equal(dark.tShadow,depth);
  assert.equal(dark.shaftGain,0);
  assert.equal(dark.contactGain,0);
  sun.intensity=daytime;
  assert.ok(frame().atmosphere.params.shaftGain>0);
  optic.dispose();
});

test('in the dark the lens on a face opens for the face, and by day and in the open street it meters as before',async()=>{
  const {adapt}=await import('../src/core/gl-optics-shaders.js'),line=adapt.match(/ev = mix\(ev,min\(ev,max\(0\.,log2\(([.\d]+)\)-\.5\*log2\(bright\/norm\)\)\),focusBlend\);/);
  assert.ok(line,'the meter knows whether the lens stands on a face');
  // The same sum as in the shader: what each of the 48 places shows, in stops, and how far the lens opens.
  const open=(stops,close)=>{const mean=stops.reduce((a,b)=>a+b)/48,bright=stops.reduce((a,b)=>a+2**(2*b),0)/48,ev=Math.max(-1.25,Math.min(2.25,.62*(Math.log2(.25)-mean)));return close?Math.min(ev,Math.max(0,Math.log2(+line[1])-.5*Math.log2(bright))):ev};
  const night=[...Array(8).fill(-.4),...Array(40).fill(-6.5)],day=[...Array(8).fill(-1),...Array(40).fill(-2.2)],dusk=Array(48).fill(-4);
  assert.ok(open(night,false)>2&&2**(open(night,true)-.4)<1,'a face by the fire is not white');
  for(const light of [day,dusk])assert.ok(Math.abs(open(light,true)-open(light,false))<1e-9);
});
