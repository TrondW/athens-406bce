// Image-based light from the sky that is actually overhead. The HDR sky is
// evaluated at the current sun height and weather into a small floating-point
// cube, then filtered for every roughness. The sun's disc stays out, because
// the shadowed sun lamp already carries that energy.
import * as T from 'three';
import {skyRadiance} from './gl-sky.js';

export function createSkyLight({renderer,sky,size=128}){
  const uniforms={...sky.uniforms,sunPower:{value:0},day:{value:1},ground:{value:new T.Color()}};
  const material=new T.ShaderMaterial({
    name:'Athens skylight',uniforms,side:T.BackSide,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:/* glsl */`
      varying vec3 ray;
      uniform vec3 ground;
      ${skyRadiance}
      void main(){
        vec3 d=normalize(ray);
        vec3 c=min(atticRadiance(normalize(vec3(d.x,max(d.y,.0),d.z))),vec3(8.));
        // Sunlit earth and pale walls below the horizon, not more sky.
        gl_FragColor=vec4(mix(c,ground,smoothstep(.02,-.16,d.y)),1.);
      }`,
  });
  const scene=new T.Scene(),ball=new T.Mesh(new T.SphereGeometry(5,32,16),material);
  ball.frustumCulled=false;scene.add(ball);
  const cube=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:false});
  const eye=new T.CubeCamera(.1,20,cube),filter=new T.PMREMGenerator(renderer);
  let result=null,dirty=true,last=-1e9,changed=-1e9,rain=-1,mist=-1;
  return {
    get texture(){return result?.texture??null},
    // A new cloud picture. Drift alone is worth a refilter every 12 seconds.
    touch(now=performance.now()){if(now-changed<4000||now-last>12000)dirty=true},
    setDay(value){uniforms.day.value=value;changed=performance.now();dirty=true},
    // Refilter after the hour or weather has changed, at most twice a second.
    update(now=performance.now()){
      const r=uniforms.rain.value,m=uniforms.mist.value;
      if(Math.abs(r-rain)>.04||Math.abs(m-mist)>.04){changed=now;dirty=true}
      if(!dirty||(result&&now-last<500))return false;
      dirty=false;last=now;rain=r;mist=m;
      // The ground is as bright as the light that falls on it.
      const day=uniforms.day.value*(1-.55*r),k=uniforms.keyColor.value,air=sky.air?.night??[0,0,0];
      uniforms.ground.value.setRGB(.30*k.r*day+air[0],.255*k.g*day+air[1],.20*k.b*day+air[2]);
      const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
      const shadows=renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate=false;
      try{
        eye.update(renderer,scene);
        const next=filter.fromCubemap(cube.texture,result);
        result=next;
      }finally{
        renderer.setRenderTarget(target,face,level);
        renderer.shadowMap.needsUpdate=shadows;
      }
      return true;
    },
    dispose(){result?.dispose();cube.dispose();filter.dispose();material.dispose();ball.geometry.dispose()},
  };
}
