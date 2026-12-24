// Standing water after rain, on streets, paving and level ground. A puddle is
// the same surface with a flat, smooth normal and little colour of its own,
// so the sky light, the sun and the screen-space mirror all find it by
// themselves. No extra draw, texture or pass, and one compare when it is dry.
import {Vector3} from 'three';

const wetKinds=new Set(['road','paving']);

export function createPuddles({level,rain,origin,clock}){
  const uniforms={apLevel:level,apRain:rain,apRoot:origin??{value:new Vector3()},apTime:clock};
  return {
    uniforms,
    attach(material,ground=false){
      const kind=material.userData?.glFinish;
      if(!ground&&(!wetKinds.has(kind)||material.transparent)||!material.isMeshStandardMaterial)return false;
      const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
      material.customProgramCacheKey=()=>key+'/puddles-2';
      material.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        Object.assign(shader.uniforms,uniforms);
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <common>','#include <common>\n'+functions)
          .replace('#include <lights_physical_fragment>',`${apply(ground?.88:kind==='paving'?.82:1,ground)}
            #include <lights_physical_fragment>
            material.specularF90=mix(material.specularF90,1.,apPool);`);
      };
      return true;
    },
  };
}

const functions=/* glsl */`
uniform float apLevel,apRain,apTime;
uniform vec3 apRoot;
float apHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float apNoise(vec2 p){
  vec2 c=floor(p),f=p-c;f=f*f*(3.-2.*f);
  return mix(mix(apHash(c),apHash(c+vec2(1,0)),f.x),mix(apHash(c+vec2(0,1)),apHash(c+1.),f.x),f.y);
}
// Rings from drops. Each cell of the ground takes one drop, then another.
vec2 apRings(vec2 p,float seed){
  vec2 c=floor(p),l=p-c-.5;
  float t=apTime*1.35+apHash(c+seed)*7.,n=floor(t),age=t-n;
  vec2 d=l-.44*(vec2(apHash(c+n*1.7+seed),apHash(c-n*2.3+seed+5.))-.5);
  float r=length(d),wave=r-age*.42;
  return d/max(r,.01)*sin(wave*62.)*exp(-wave*wave*420.)*(1.-age)*step(r,.48);
}
`;
// Turf drinks the rain: it darkens a little and hardly shines.
const apply=(share,ground)=>/* glsl */`
  float apPool=0.;
  if(apLevel>.01){
    vec3 apUp=normalize(viewMatrix[1].xyz);
    // Wet stone and earth: darker, deeper in colour, with a skin of water.
    float apSkin=apLevel*smoothstep(.25,.9,dot(nonPerturbedNormal,apUp))${ground?'*(1.-.82*arTurfed)':''};
    diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.48,.46),apSkin);
    roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.17+.30*roughnessFactor),apSkin);
    float apFlat=smoothstep(.978,.996,dot(nonPerturbedNormal,apUp));
    if(apFlat>0.){
      vec2 apP=(cameraPosition-apRoot-vViewPosition*mat3(viewMatrix)).xz;
      float apN=.58*apNoise(apP*.21+3.7)+.29*apNoise(apP*.83)+.13*apNoise(apP*3.1);
      float apEdge=mix(.86,.45,apLevel*${share.toFixed(2)});
      // Far off the houses, not the bright horizon, stand in a puddle.
      apPool=apFlat*smoothstep(apEdge,apEdge+.045,apN)*(1.-.72*smoothstep(9.,34.,vViewPosition.z));
      float apDamp=apFlat*smoothstep(apEdge-.10,apEdge+.02,apN)*apLevel;
      diffuseColor.rgb*=1.-.30*apDamp-.34*apPool;
      roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,.42),apDamp),.045,apPool);
      vec2 apWave=vec2(0.);
      if(apRain>.02&&vViewPosition.z<22.)
        apWave=(apRings(apP*3.1,0.)+apRings(apP*4.7+.4,9.))*.11*apRain*smoothstep(22.,7.,vViewPosition.z);
      apWave+=.006*vec2(sin(apP.x*7.+apTime*2.1),cos(apP.y*8.-apTime*1.8));
      normal=normalize(mix(normal,normalize(apUp+(viewMatrix*vec4(apWave.x,0.,apWave.y,0.)).xyz),apPool));
    }
  }
`;
