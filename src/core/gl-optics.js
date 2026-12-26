import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import * as shaders from './gl-optics-shaders.js';
import { createMovers } from './gl-movers.js';
import { lampUniforms } from './night-lights.js';
import { createMotionBudget } from './quality.js';

// Non-negative gains may also be switched off with false. Lens distortion
// is expressed as a fraction of the image radius at the corners.
const defaults = {
  taa: true, ssao: .94, contact: .43, shafts: .68, adaptive: true,
  bloom: .048, distortion: .015, exposure: 1,
  air:1, contrast:1, punch:0, dynamic:true, motionBlur:.5,
};
const gain = (value, base) => value === true ? base :
  Number.isFinite(value) ? Math.max(0,value) : 0;

// Profile mode only. CPU milliseconds spent submitting each stage include
// driver waits. GPU work can finish asynchronously after a call returns.
function mark(stages,key,start){
  const end=performance.now();
  stages[key]=end-start;
  return end;
}

// r185 resets these per render, including the fullscreen passes. Copy
// after the city while fresh shadow draws still count toward this frame.
function markCity(stages,renderer,start){
  const end=mark(stages,'city',start);
  const info=renderer.info;
  if(info?.autoReset && info.render){
    stages.cityTriangles=info.render.triangles;
    stages.cityCalls=info.render.calls;
  }
  return end;
}

// Centred eight-point Halton pattern, in pixels.
const samples = [
  [1/2,1/3], [1/4,2/3], [3/4,1/9], [1/8,4/9],
  [5/8,7/9], [3/8,2/9], [7/8,5/9], [1/16,8/9],
].map(([x,y]) => [x-57/128,y-.5]);

/**
 * WebGL 2 presentation for the perspective walk and orbit cameras.
 * Call reset() after a cut, weather jump or floating-origin change.
 * The caller owns scene, camera, renderer and the directional light.
 */
export function createGLOptics({renderer,scene,camera,sun,options={}}) {
  const settings = {...defaults,...options};
  const hdr = renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const target = (name, extra={}) => {
    const rt = new THREE.WebGLRenderTarget(1,1,{type,depthBuffer:false,...extra});
    rt.texture.name = 'athens:'+name;
    return rt;
  };
  const city = target('radiance',{
    depthBuffer:true,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
  });
  const air = target('visibility');
  // Keep the full-size buffers alive. Reallocating the eye and depth
  // targets whenever the walker stops can block the GPU command queue.
  // The smaller pair is allocated by WebGL only on its first actual use.
  const movingCity = target('moving-radiance',{
    depthBuffer:true,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
  });
  const movingAir = target('moving-visibility');
  // A sustained overrun on the first moving target gets one more step.
  // Never resize an attached render target in the middle of a walk.
  const fastCity = target('fast-radiance',{
    depthBuffer:true,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
  });
  const fastAir = target('fast-visibility');
  const history = [target('history-a'),target('history-b')];
  const glow = target('halation',{
    generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
  });
  // Allocated by WebGL on the first frame that moves.
  const velocity = target('velocity',{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  // Two by turns: the picture between two needs the older one as it was shown, with its open shutter.
  const shutters = [target('shutter'),target('shutter-b')];let streaked = shutters[0];
  // For the pictures between two finished ones (between.js).
  const flow = target('flow',{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  const mid = target('between');
  const meters = ['exposure-a','exposure-b'].map(name=>target(name,{type:THREE.UnsignedByteType}));
  const u = value => ({value});
  const uniforms = {
    pixel:u(new THREE.Vector2()),sourcePixel:u(new THREE.Vector2()),invProjection:u(new THREE.Matrix4()),
    tDepth:u(city.depthTexture),tScene:u(city.texture),tAir:u(air.texture),
    tPyramid:u(glow.texture),tMeter:u(null),tExposure:u(null),
    tPrevious:u(null),tLinear:u(null),tShadow:u(null),
    oldClipFromView:u(new THREE.Matrix4()),viewToShadow:u(new THREE.Matrix4()),
    sampleShift:u(new THREE.Vector2()),
    sunView:u(new THREE.Vector3()),sunlight:u(new THREE.Color()),
    viewUp:u(new THREE.Vector3()), skyFill:u(new THREE.Color()),
    airGain:u(0),contrastGain:u(0),
    aoGain:u(0),contactGain:u(0),shaftGain:u(0),bloomGain:u(0),lens:u(0),exposure:u(1),punch:u(0),
    focusDistance:u(2),focusBlend:u(0),inspectionLens:u(0),
    dt:u(0),phase:u(0),farPlane:u(0),focalPixels:u(0),
    reuse:u(false),metered:u(false),adaptive:u(true),
    marked:u(!!hdr),logTolerance:u(hdr ? .0015 : .0045),threshold:u(hdr ? 1 : .67),
  };
  const movers = settings.movers ?? createMovers().uniforms;
  Object.assign(uniforms,movers,lampUniforms,{tMotion:u(velocity.texture),shutter:u(0),frameTime:u(0),glowTexel:u(4)});
  const mirror = settings.mirror;
  if(mirror)mirror.amScene.value=history[0].texture;
  const passes = {};
  let survey;
  for(const name of ['atmosphere','resolve','motion','streak','pyramid','adapt','present']) {
    passes[name] = new THREE.ShaderMaterial({
      name:'Athens '+name,uniforms,
      vertexShader:shaders.fullscreen,fragmentShader:shaders[name],
      depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending,
    });
  }
  // The same last pass once more, with its own values: it runs while the next picture is being drawn.
  const shown = {...uniforms,tLinear:u(null),tExposure:u(null),pixel:u(new THREE.Vector2())};
  const middle = {tNow:u(null),tBefore:u(null),tFlow:u(flow.texture),pixel:u(new THREE.Vector2()),share:u(1),
    invProjection:u(new THREE.Matrix4()),oldClipFromView:u(new THREE.Matrix4()),sampleShift:u(new THREE.Vector2())};
  for(const [name,own,text] of [['flow',uniforms,shaders.flow],['between',middle,shaders.between],['shown',shown,shaders.present]]){
    passes[name] = new THREE.ShaderMaterial({
      name:'Athens '+name,uniforms:own,vertexShader:shaders.fullscreen,fragmentShader:text,
      depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending,
    });
  }
  const front = {image:null,old:null,meter:null,moved:false};
  const quad = new FullScreenQuad(passes.present);
  function draw(material, output, face=0, level=0) {
    quad.material = material;
    renderer.setRenderTarget(output,face,level);
    quad.render(renderer);
  }

  const size = new THREE.Vector2();
  const projection = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  const oldViewProjection = new THREE.Matrix4();
  const lastJitter = new THREE.Vector2(), jitter = new THREE.Vector2();
  const oldEye = new THREE.Vector3(), eye = new THREE.Vector3();
  const oldAxis = new THREE.Vector3(), axis = new THREE.Vector3();
  const targetPosition = new THREE.Vector3();
  let valid=false, cut=false, lastTAA=false, metered=false, frame=0, previous=0, disposed=false;
  const budget=createMotionBudget();
  function reset() {
    valid=false;
    metered=false;
    frame=0;
    cut=true;
    budget.rest();
  }
  function resize(w,h) {
    city.setSize(w,h);
    air.setSize(Math.ceil(w/2),Math.ceil(h/2));
    movingCity.setSize(Math.round(w*.79),Math.round(h*.79));
    movingAir.setSize(Math.ceil(movingCity.width/2),Math.ceil(movingCity.height/2));
    fastCity.setSize(Math.round(w*2/3),Math.round(h*2/3));
    fastAir.setSize(Math.ceil(fastCity.width/2),Math.ceil(fastCity.height/2));
    glow.setSize(Math.ceil(w/4),Math.ceil(h/4));
    for(const rt of history) rt.setSize(w,h);
    velocity.setSize(Math.ceil(w/2),Math.ceil(h/2));
    for(const rt of shutters)rt.setSize(w,h);
    flow.setSize(Math.ceil(w/2),Math.ceil(h/2));
    mid.setSize(w,h);
    front.image=null;
    reset();
  }
  function motionBudget(dt,reuse,w,h){
    if(settings.coarse&&reuse)return settings.coarse; // the studio's: 1 or 2, as on a machine that cannot keep up
    // Ignore idle sway, a single long frame, inspection, camera cuts and
    // small windows. Keep the output and reprojected history native.
    const sweep=axis.distanceToSquared(oldAxis);
    const moving=eye.distanceToSquared(oldEye)>(.28*dt)**2 || sweep>(.13*dt)**2;
    if(!settings.dynamic||!reuse||!moving||uniforms.focusBlend.value>0||w*h<850000)return budget.rest();
    return budget.step(api.hold?(api.strain>.2?.034:.0166):dt,sweep,w*h>=1100000);
  }
  function updateLight() {
    uniforms.viewUp.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
    if(scene.fog)uniforms.skyFill.value.copy(scene.fog.color);
    const weather=settings.weather;
    const mist=weather?.mistBoost?.value??0,rain=weather?.rainIntensity?.value??0,grey=Math.max(rain,weather?.overcast?.value??0);
    uniforms.airGain.value=scene.fog?gain(settings.air,defaults.air)*(1+mist*2.6+rain):0;
    uniforms.contrastGain.value=gain(settings.contrast,defaults.contrast);
    const shadow = sun?.shadow;
    const depth = shadow?.map?.depthTexture;
    const available = sun?.visible && sun.castShadow && renderer.shadowMap.enabled &&
      depth?.compareFunction != null && sun.intensity > 0;
    // WebGL validates the comparison sampler even when both gains are
    // zero. At twilight keep the allocated PCF depth map bound.
    uniforms.tShadow.value = depth?.compareFunction != null ? depth : null;
    uniforms.shaftGain.value = available ? gain(settings.shafts,defaults.shafts)*(1+.6*mist-.72*grey) : 0;
    // Keep moonlit surfaces and reflections independent of this direct
    // sunlight term. The sun's shadow map still handles offscreen casters.
    uniforms.contactGain.value = available ? gain(settings.contact,defaults.contact) *
      THREE.MathUtils.smoothstep(sun.intensity,.3,3.1) : 0;
    if (!available) {
      uniforms.sunView.value.set(0,0,0);
      uniforms.sunlight.value.setScalar(0);
      return;
    }
    uniforms.viewToShadow.value.multiplyMatrices(shadow.matrix,camera.matrixWorld);
    const direction = uniforms.sunView.value;
    sun.getWorldPosition(direction);
    direction.sub(sun.target.getWorldPosition(targetPosition)).transformDirection(camera.matrixWorldInverse);
    uniforms.sunlight.value.copy(sun.color).multiplyScalar(Math.min(sun.intensity/3,2));
  }

  const api = {
    enabled:options.enabled !== false, hdr, settings,
    /** While true a finished picture is kept, and show() puts it on the screen. `strain`: how often a refresh was missed. */
    hold:false,strain:0,
    /** The finished picture, or for a share below one the picture that far on the way to it from the one before. */
    show(share=1){
      if(disposed||!front.image)return false;
      const output=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),clear=renderer.autoClear;
      const lights=renderer.lightMemory,w=1/front.image.width,h=1/front.image.height;
      renderer.autoClear=false;if(lights)lights.quiet=true;
      try{
        let image=front.image;
        if(share<1&&front.moved){
          middle.tNow.value=front.image.texture;middle.tBefore.value=front.old.texture;middle.share.value=share;middle.pixel.value.set(w,h);
          draw(passes.between,mid);image=mid;
        }
        shown.tLinear.value=image.texture;shown.tExposure.value=front.meter.texture;shown.pixel.value.set(w,h);
        draw(passes.shown,null);
      }finally{if(lights)lights.quiet=false;renderer.autoClear=clear;renderer.setRenderTarget(output,face,level)}
      return true;
    },
    get renderScale(){return [1,.79,2/3][budget.level]},
    get strained(){return budget.strained},
    // City, depth and visibility buffers otherwise allocate during the
    // first sustained turn. Prepare only reachable scales at the actual
    // drawing-buffer size during the loading-screen shader pass.
    /** Passes that only a moving picture uses would otherwise be linked at the first step. */
    warmPasses(){
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2).deleteAttribute('normal'),passes.motion),target=renderer.getRenderTarget();
      try{renderer.setRenderTarget(city);for(const k of ['motion','streak','flow','between','shown']){mesh.material=passes[k];renderer.compile(mesh,camera)}}
      finally{renderer.setRenderTarget(target);mesh.geometry.dispose()}
    },
    warmMotionTargets(){
      if(disposed||!api.enabled||!settings.dynamic||!settings.taa||!renderer.initRenderTarget)return;
      renderer.getDrawingBufferSize(size);
      const {x:w,y:h}=size;
      if(w*h<850000)return;
      if(city.width!==w||city.height!==h)resize(w,h);
      renderer.initRenderTarget(movingCity);
      renderer.initRenderTarget(movingAir);
      if(w*h>=1100000){
        renderer.initRenderTarget(fastCity);
        renderer.initRenderTarget(fastAir);
      }
    },
    // Song animates the same focus controls on the two renderer backends.
    uniforms:{
      focusDistance:uniforms.focusDistance,focusBlend:uniforms.focusBlend,
      inspectionLens:uniforms.inspectionLens,
    },
    // Review only, after the timed window and the beauty pass. The
    // current depth includes actual tree silhouettes, doors and props.
    // The centre third deliberately excludes the near road and roofline.
    surveyDepth(){
      if(disposed||!valid||!api.enabled)return null;
      const w=48,h=27;
      if(!survey){
        survey=target('survey-depth',{type:THREE.UnsignedByteType});
        survey.setSize(w,h);
        passes.surveyDepth=new THREE.ShaderMaterial({
          name:'Athens surveyDepth',uniforms,
          vertexShader:shaders.fullscreen,fragmentShader:shaders.surveyDepth,
          depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending,
        });
      }
      const output=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
      const bytes=new Uint8Array(w*h*4);
      try{
        draw(passes.surveyDepth,survey);
        renderer.readRenderTargetPixels(survey,0,0,w,h,bytes);
      }finally{
        renderer.setRenderTarget(output,face,level);
        quad.material=passes.present;
      }
      const centre=[];
      for(let y=h/3;y<2*h/3;y++)for(let x=w/3;x<2*w/3;x++){
        const i=(y*w+x)*4;
        if(bytes[i+3]!==255)return null;
        centre.push((bytes[i]*256+bytes[i+1])*.01);
      }
      centre.sort((a,b)=>a-b);
      const fraction=distance=>centre.filter(z=>z<distance).length/centre.length;
      return {samples:centre.length,median:centre[centre.length>>1],
        underHalf:fraction(.5),underTwo:fraction(2),underFive:fraction(5)};
    },
    // Re-present the resolved image for a canvas readback. A zero-delta
    // rerender would replace the TAA result and reset eye adaptation.
    presentLast(){
      if(disposed||!valid||!api.enabled)return false;
      if(api.hold)return api.show(1);
      draw(passes.present,renderer.getRenderTarget(),renderer.getActiveCubeFace(),renderer.getActiveMipmapLevel());
      return true;
    },
    setEnabled(on) { api.enabled=!!on; reset(); },
    setExposure(value) { settings.exposure=value; },
    reset,
    render(dt=1/60,stages) {for(const _ of api.renderSteps(dt,stages));},
    /** The same in pieces, for between.js. Each yield names the piece that comes next. */
    *renderSteps(dt=1/60,stages) {
      if (disposed) throw new Error('Athens optics are disposed');
      if(stages){
        stages.city=stages.post=stages.atmosphere=stages.resolve=0;
        stages.pyramid=stages.adapt=stages.present=0;
        if('cityTriangles' in stages)stages.cityTriangles=stages.cityCalls=0;
      }
      if (!api.enabled) {
        reset();
        const start=stages?performance.now():0;
        renderer.render(scene,camera);front.image=null;
        if(stages)markCity(stages,renderer,start);
        return;
      }
      renderer.getDrawingBufferSize(size);
      const {x:w,y:h} = size;
      if (w<1 || h<1) return;
      if (city.width!==w || city.height!==h) {
        resize(w,h);
        // A change in pixel ratio, viewport or fullscreen state invalidates
        // the preflight allocations. Reserve them before movement resumes.
        api.warmMotionTargets();
      }
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      axis.setFromMatrixColumn(camera.matrixWorld,2);
      if (valid && (eye.distanceToSquared(oldEye)>4 || axis.dot(oldAxis)<.90 ||
        Math.abs(camera.projectionMatrix.elements[5]-projection.elements[5])>.1 || dt>.35)) reset();

      const output = renderer.getRenderTarget();
      const face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel();
      const clear = renderer.autoClear;
      const write = 1-previous;
      projection.copy(camera.projectionMatrix);
      inverse.copy(camera.projectionMatrixInverse);
      try {
        // A zero-time render is also used for stills after hour changes.
        // Meter directly and avoid depending on the previous capture.
        const reuse = dt>0 && valid && !!settings.taa && lastTAA;
        const low=motionBudget(dt,reuse,w,h);
        const sceneTarget=low===2?fastCity:low?movingCity:city;
        const airTarget=low===2?fastAir:low?movingAir:air;
        const sw=sceneTarget.width,sh=sceneTarget.height;
        jitter.set(0,0);
        if (reuse) {
          const [dx,dy] = samples[frame%samples.length];
          jitter.set(dx/sw,dy/sh);
          camera.projectionMatrix.elements[8] += jitter.x*2;
          camera.projectionMatrix.elements[9] += jitter.y*2;
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        }
        if(mirror){
          // Reflections look up the last finished frame.
          mirror.amScene.value=history[previous].texture;
          mirror.amClip.value.multiplyMatrices(oldViewProjection,camera.matrixWorld);
          mirror.amShift.value.set(lastJitter.x,lastJitter.y);
          mirror.amPhase.value=(frame*.61803398875)%1;
          mirror.amReady.value=reuse?gain(settings.ssr??1,1):0;
        }
        renderer.setRenderTarget(sceneTarget);
        renderer.autoClear=true;
        const start=stages?performance.now():0;
        cut=false;
        try{
          if(api.hold&&renderer.renderSteps)yield* renderer.renderSteps(scene,camera);
          else renderer.render(scene,camera);
        }finally{if(mirror)mirror.amReady.value=0}
        const post=stages?markCity(stages,renderer,start):0;
        let previousMark=post;
        renderer.autoClear=false;
        const s = uniforms;
        s.invProjection.value.copy(camera.projectionMatrixInverse);
        s.oldClipFromView.value.multiplyMatrices(oldViewProjection,camera.matrixWorld);
        // Resolve the sample into the unjittered pixel. The previous
        // projection and the current depth both include their own shifts.
        if(reuse)s.sampleShift.value.subVectors(lastJitter,jitter);
        else s.sampleShift.value.set(0,0);
        s.farPlane.value = camera.far;
        s.tScene.value=sceneTarget.texture;
        s.tDepth.value=sceneTarget.depthTexture;
        s.tAir.value=airTarget.texture;
        s.focalPixels.value = camera.projectionMatrix.elements[5]*sh*.5;
        s.pixel.value.set(1/sw,1/sh);
        s.sourcePixel.value.copy(s.pixel.value);
        s.phase.value = reuse ? (frame*.61803398875)%1 : 0;
        s.aoGain.value = gain(settings.ssao,defaults.ssao);
        updateLight();
        draw(passes.atmosphere,airTarget);
        s.pixel.value.set(1/w,1/h);
        // What follows writes over the pictures that show() still needs.
        if(api.hold)yield 'gate';
        if(stages)previousMark=mark(stages,'atmosphere',previousMark);
        s.tPrevious.value = valid ? history[previous].texture : city.texture;
        s.reuse.value = reuse;
        draw(passes.resolve,history[write]);
        if(stages)previousMark=mark(stages,'resolve',previousMark);
        s.tLinear.value = history[write].texture;
        // A 1/90 s exposure, whatever the frame rate. Skip it when still.
        const open=reuse&&!(uniforms.focusBlend.value>0)?gain(settings.motionBlur,defaults.motionBlur):0;
        const sweeping=eye.distanceToSquared(oldEye)>(.35*dt)**2||axis.distanceToSquared(oldAxis)>(.03*dt)**2;
        if(open>0&&(sweeping||movers.moverCount.value>0||movers.limbCount.value>0)){
          s.shutter.value=open*Math.min(.6,1/90/dt);
          s.frameTime.value=dt;
          draw(passes.motion,velocity);
          streaked=shutters[front.image===shutters[0]?1:0];
          draw(passes.streak,streaked);
          s.tLinear.value=streaked.texture;
          if(stages)previousMark=mark(stages,'motion',previousMark);
        }
        draw(passes.pyramid,glow);
        if(stages)previousMark=mark(stages,'pyramid',previousMark);
        s.tMeter.value = metered ? meters[previous].texture : glow.texture;
        s.adaptive.value = !!settings.adaptive;
        s.metered.value = metered && dt>0;
        s.dt.value = THREE.MathUtils.clamp(dt,0,.1);
        draw(passes.adapt,meters[write]);
        if(stages)previousMark=mark(stages,'adapt',previousMark);
        s.tExposure.value = meters[write].texture;
        s.bloomGain.value = gain(settings.bloom,defaults.bloom);
        s.exposure.value = gain(settings.exposure,defaults.exposure);
        s.punch.value = gain(settings.punch,defaults.punch);
        s.lens.value = Math.min(.06,gain(settings.distortion,defaults.distortion));
        if(api.hold){
          front.old=front.image??history[previous];front.image=s.tLinear.value===streaked.texture?streaked:history[write];front.meter=meters[write];
          front.moved=reuse&&!(uniforms.focusBlend.value>0);
          if(front.moved){
            draw(passes.flow,flow);
            // Its own copies: the next picture changes the others while this one is being shown.
            for(const k of ['invProjection','oldClipFromView','sampleShift'])middle[k].value.copy(s[k].value);
          }
        }else draw(passes.present,output,face,level);
        if(stages)stages.post=mark(stages,'present',previousMark)-post;
        oldViewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        lastJitter.copy(jitter);
        oldEye.copy(eye);
        oldAxis.copy(axis);
        lastTAA=!!settings.taa;
        metered=!!settings.adaptive;
        valid=!cut;
        previous=write;
        frame++;
      } catch(error) {
        reset();
        throw error;
      } finally {
        camera.projectionMatrix.copy(projection);
        camera.projectionMatrixInverse.copy(inverse);
        renderer.autoClear=clear;
        renderer.setRenderTarget(output,face,level);
      }
    },
    dispose() {
      if (disposed) return;
      disposed=true;
      survey?.dispose();
      for(const rt of [city,air,movingCity,movingAir,fastCity,fastAir,glow,velocity,...shutters,flow,mid,...history,...meters]) rt.dispose();
      for(const material of Object.values(passes)) material.dispose();
      quad.dispose();
    },
  };
  return api;
}
