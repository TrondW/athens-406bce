import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import * as shaders from './gl-optics-shaders.js';

// Non-negative gains may also be switched off with false. Lens distortion
// is expressed as a fraction of the image radius at the corners.
const defaults = {
  taa: true, ssao: .94, shafts: .68, adaptive: true,
  bloom: .048, distortion: .015, exposure: 1,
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
  const history = [target('history-a'),target('history-b')];
  const glow = target('halation',{
    generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
  });
  const meters = ['exposure-a','exposure-b'].map(name=>target(name,{type:THREE.UnsignedByteType}));
  const u = value => ({value});
  const uniforms = {
    pixel:u(new THREE.Vector2()),invProjection:u(new THREE.Matrix4()),
    tDepth:u(city.depthTexture),tScene:u(city.texture),tAir:u(air.texture),
    tPyramid:u(glow.texture),tMeter:u(null),tExposure:u(null),
    tPrevious:u(null),tLinear:u(null),tShadow:u(null),
    oldClipFromView:u(new THREE.Matrix4()),viewToShadow:u(new THREE.Matrix4()),
    sunView:u(new THREE.Vector3()),sunlight:u(new THREE.Color()),
    aoGain:u(0),shaftGain:u(0),bloomGain:u(0),lens:u(0),exposure:u(1),
    focusDistance:u(2),focusBlend:u(0),inspectionLens:u(0),
    dt:u(0),phase:u(0),farPlane:u(0),focalPixels:u(0),
    reuse:u(false),metered:u(false),adaptive:u(true),
    logTolerance:u(hdr ? .0015 : .0045),threshold:u(hdr ? 1 : .67),
  };
  const passes = {};
  let survey;
  for(const name of ['atmosphere','resolve','pyramid','adapt','present']) {
    passes[name] = new THREE.ShaderMaterial({
      name:'Athens '+name,uniforms,
      vertexShader:shaders.fullscreen,fragmentShader:shaders[name],
      depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending,
    });
  }
  const quad = new FullScreenQuad(passes.present);
  function draw(material, output, face=0, level=0) {
    quad.material = material;
    renderer.setRenderTarget(output,face,level);
    quad.render(renderer);
  }

  const size = new THREE.Vector2();
  const projection = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  const oldViewProjection = new THREE.Matrix4();
  const oldEye = new THREE.Vector3(), eye = new THREE.Vector3();
  const oldAxis = new THREE.Vector3(), axis = new THREE.Vector3();
  const targetPosition = new THREE.Vector3();
  let valid=false, lastTAA=false, metered=false, frame=0, previous=0, disposed=false;
  function reset() {
    valid=false;
    metered=false;
    frame=0;
  }
  function resize(w,h) {
    city.setSize(w,h);
    air.setSize(Math.ceil(w/2),Math.ceil(h/2));
    glow.setSize(Math.ceil(w/4),Math.ceil(h/4));
    for(const rt of history) rt.setSize(w,h);
    reset();
  }
  function updateLight() {
    const shadow = sun?.shadow;
    const depth = shadow?.map?.depthTexture;
    const available = sun?.visible && sun.castShadow && renderer.shadowMap.enabled &&
      depth?.compareFunction != null && sun.intensity > 0;
    uniforms.tShadow.value = available ? depth : null;
    uniforms.shaftGain.value = available ? gain(settings.shafts,defaults.shafts) : 0;
    if (!available) return;
    uniforms.viewToShadow.value.multiplyMatrices(shadow.matrix,camera.matrixWorld);
    const direction = uniforms.sunView.value;
    sun.getWorldPosition(direction);
    direction.sub(sun.target.getWorldPosition(targetPosition)).transformDirection(camera.matrixWorldInverse);
    uniforms.sunlight.value.copy(sun.color).multiplyScalar(Math.min(sun.intensity/3,2));
  }

  const api = {
    enabled:options.enabled !== false, hdr, settings,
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
      draw(passes.present,renderer.getRenderTarget(),renderer.getActiveCubeFace(),renderer.getActiveMipmapLevel());
      return true;
    },
    setEnabled(on) { api.enabled=!!on; reset(); },
    setExposure(value) { settings.exposure=value; },
    reset,
    render(dt=1/60,stages) {
      if (disposed) throw new Error('Athens optics are disposed');
      if(stages){
        stages.city=stages.post=stages.atmosphere=stages.resolve=0;
        stages.pyramid=stages.adapt=stages.present=0;
      }
      if (!api.enabled) {
        reset();
        const start=stages?performance.now():0;
        renderer.render(scene,camera);
        if(stages)mark(stages,'city',start);
        return;
      }
      renderer.getDrawingBufferSize(size);
      const {x:w,y:h} = size;
      if (w<1 || h<1) return;
      if (city.width!==w || city.height!==h) resize(w,h);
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
        if (reuse) {
          const [dx,dy] = samples[frame%samples.length];
          camera.projectionMatrix.elements[8] += dx*2/w;
          camera.projectionMatrix.elements[9] += dy*2/h;
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        }
        renderer.setRenderTarget(city);
        renderer.autoClear=true;
        const start=stages?performance.now():0;
        renderer.render(scene,camera);
        const post=stages?mark(stages,'city',start):0;
        let previousMark=post;
        renderer.autoClear=false;
        const s = uniforms;
        s.invProjection.value.copy(camera.projectionMatrixInverse);
        s.oldClipFromView.value.multiplyMatrices(oldViewProjection,camera.matrixWorld);
        s.farPlane.value = camera.far;
        s.focalPixels.value = camera.projectionMatrix.elements[5]*h*.5;
        s.pixel.value.set(1/w,1/h);
        s.phase.value = reuse ? (frame*.61803398875)%1 : 0;
        s.aoGain.value = gain(settings.ssao,defaults.ssao);
        updateLight();
        draw(passes.atmosphere,air);
        if(stages)previousMark=mark(stages,'atmosphere',previousMark);
        s.tPrevious.value = valid ? history[previous].texture : city.texture;
        s.reuse.value = reuse;
        draw(passes.resolve,history[write]);
        if(stages)previousMark=mark(stages,'resolve',previousMark);
        s.tLinear.value = history[write].texture;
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
        s.lens.value = Math.min(.06,gain(settings.distortion,defaults.distortion));
        draw(passes.present,output,face,level);
        if(stages)stages.post=mark(stages,'present',previousMark)-post;
        oldViewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        oldEye.copy(eye);
        oldAxis.copy(axis);
        lastTAA=!!settings.taa;
        metered=!!settings.adaptive;
        valid=true;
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
      for(const rt of [city,air,glow,...history,...meters]) rt.dispose();
      for(const material of Object.values(passes)) material.dispose();
      quad.dispose();
    },
  };
  return api;
}
