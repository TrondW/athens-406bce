// Screen-space reflections inside the material, so they use its own normal,
// roughness and Fresnel. The ray is followed through the last finished frame,
// whose alpha holds log depth. Where it leaves the picture, the skylight stays.
import {Matrix4,Texture,Vector2} from 'three';

const glossy=new Set(['polished','marble','gold','bronze','ivory','pottery','pigment','paving','road','mapped','hydria']);
export const reflects=(material,kind=material.userData?.glFinish)=>
  !!material.isMeshStandardMaterial&&!material.transparent&&glossy.has(kind);

export function createMirror(){
  const uniforms={
    amScene:{value:new Texture()},amClip:{value:new Matrix4()},amShift:{value:new Vector2()},
    amReady:{value:0},amPhase:{value:0},amWet:{value:0},
  };
  return {
    uniforms,
    attach(material){
      if(!reflects(material))return false;
      const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
      material.customProgramCacheKey=()=>key+'/athens-mirror-1';
      material.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        Object.assign(shader.uniforms,uniforms);
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <common>','#include <common>\n'+functions)
          .replace('#include <aomap_fragment>',apply+'#include <aomap_fragment>');
      };
      return true;
    },
  };
}

const functions=/* glsl */`
uniform sampler2D amScene;
uniform mat4 amClip;
uniform vec2 amShift;
uniform float amReady,amPhase;
vec4 amTrace(vec3 p,vec3 ray,float jitter){
  if(ray.z>.35)return vec4(0.);
  float reach=min(26.,1.6-p.z*.9),t0=0.;
  vec4 a=amClip*vec4(p,1.),b=amClip*vec4(ray,0.);
  for(int i=0;i<14;i++){
    float f=(float(i)+.35+jitter)/14.,t=reach*f*f+.02;
    vec4 c=a+b*t;
    if(c.w<.12)return vec4(0.);
    vec2 uv=.5+.5*c.xy/c.w+amShift;
    if(any(greaterThan(abs(uv-.5),vec2(.5))))return vec4(0.);
    float gap=c.w-exp2(textureLod(amScene,uv,0.).a*22.-6.);
    if(gap>0.){
      if(gap>.10+1.6*(t-t0))return vec4(0.);
      for(int j=0;j<4;j++){
        float m=.5*(t0+t);
        c=a+b*m;uv=.5+.5*c.xy/c.w+amShift;
        if(c.w>exp2(textureLod(amScene,uv,0.).a*22.-6.))t=m;else t0=m;
      }
      vec2 rim=smoothstep(vec2(.5),vec2(.40),abs(uv-.5));
      return vec4(min(textureLod(amScene,uv,0.).rgb,vec3(6.)),rim.x*rim.y*(1.-f*f*f));
    }
    t0=t;
  }
  return vec4(0.);
}
`;
const apply=/* glsl */`
  if(amReady>0.&&material.roughness<.66&&vViewPosition.z<60.){
    vec3 amP=-vViewPosition;
    float amN=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+amPhase);
    float amM=fract(7.31*amN+.618*fract(dot(gl_FragCoord.xy,vec2(.754878,.569840)))+amPhase);
    // One sample of the gloss lobe per frame. Temporal resolve averages it.
    float amA=material.roughness*material.roughness,amC=6.2831853*amM;
    vec3 amT=normalize(cross(normal,abs(normal.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
    vec3 amH=normalize(normal+.75*amA*sqrt(amN)*(cos(amC)*amT+sin(amC)*cross(normal,amT)));
    vec3 amR=reflect(normalize(amP),amH);
    if(dot(amR,nonPerturbedNormal)>.01){
      vec4 amHit=amTrace(amP+nonPerturbedNormal*(.008+.002*vViewPosition.z),amR,amN);
      float amK=amReady*amHit.a*(1.-smoothstep(.44,.66,material.roughness))*(1.-smoothstep(35.,60.,vViewPosition.z));
      vec3 amF=EnvironmentBRDF(normal,normalize(vViewPosition),material.specularColorBlended,material.specularF90,material.roughness);
      reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,amHit.rgb*amF,amK);
    }
  }
`;
