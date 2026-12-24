import {citySunGLSL} from './gl-city-shadow.js';
import {ShaderChunk,Vector2,Vector3,MathUtils} from 'three';

// Snap the *light's* image plane, in absolute metres. Rounding world XYZ
// leaves a fractional shadow texel jump at every 4 m tracking step and at
// each 512 m origin change. DirectionalLightShadow uses this same up vector.
const right=new Vector3(), vertical=new Vector3(), absolute=new Vector3();
export function alignShadow(target,root,direction,texel){
  right.set(direction.z,0,-direction.x);
  if(right.lengthSq()<1e-12)right.set(1,0,0);
  else right.normalize();
  vertical.crossVectors(direction,right);
  absolute.subVectors(target,root);
  for(const axis of [right,vertical]){
    const metres=absolute.dot(axis);
    target.addScaledVector(axis,Math.round(metres/texel)*texel-metres);
  }
  return target;
}

// Project soft cloud shadows along the solar vector. Two scales of smooth
// value noise avoid another material sampler, even on the decorated roofs.
// No screen coordinates or camera-relative offsets enter the cloud field.
const cloudFunctions=/* glsl */`
uniform vec3 acOrigin,acShear;
uniform vec2 acDrift;
uniform float acStrength;
float acNoise(vec2 point){
  vec2 grid=floor(point),f=fract(point);
  vec4 x=grid.x+vec4(0.,1.,0.,1.);
  vec4 z=grid.y+vec4(0.,0.,1.,1.);
  vec4 h=fract(x*.1031+z*.11369);
  h=fract((h+19.19)*h*31.7);
  f=f*f*(3.-2.*f);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
float acTransmission(vec3 point){
  vec2 q=(point.xz-point.y*acShear.xz+acDrift)*.0034;
  float field=acNoise(q+vec2(4.31,2.7))+.39*acNoise(mat2(1.57,2.39,-2.39,1.57)*q);
  return 1.-acStrength*smoothstep(.86,1.10,field);
}
`;

const begin='#include <lights_fragment_begin>';
const key='getDirectionalLightInfo( directionalLight, directLight );';
// A separable 3x3 tent, linearly interpolated between shadow texels.
// For subtexel phase f the four weights are [1-f, 2-f, 1+f, f].
// Combining adjacent pairs lets four bilinear depth comparisons cover
// the entire footprint. The penumbra stays on the surface, including
// on a still frame without history. No screen-space stipple or rotation.
const tentPCF=/* glsl */`
  float getShadow(sampler2DShadow shadowMap,vec2 shadowMapSize,float shadowIntensity,
                  float shadowBias,float shadowRadius,vec4 shadowCoord){
    vec3 p=shadowCoord.xyz/shadowCoord.w;
    vec2 edge=.5-abs(p.xy-.5);
    float border=min(edge.x,edge.y);
    if(border<=0. || p.z>1.)return 1.;
    float z=p.z+shadowBias;
    vec2 st=p.xy*shadowMapSize-.5,base=floor(st)+.5,f=fract(st);
    vec2 a=3.-2.*f,b=1.+2.*f;
    vec2 left=(base-(1.-f)/a)/shadowMapSize;
    vec2 right=(base+1.+f/b)/shadowMapSize;
    float bottom=texture(shadowMap,vec3(left,z))*a.x+
                 texture(shadowMap,vec3(right.x,left.y,z))*b.x;
    float top=texture(shadowMap,vec3(left.x,right.y,z))*a.x+
              texture(shadowMap,vec3(right,z))*b.x;
    float visibility=(bottom*a.y+top*b.y)*.0625;
    return mix(1.,visibility,shadowIntensity*smoothstep(0.,.07,border));
  }
`;
// Substitute only the WebGL hardware PCF branch. Keep the utility
// functions, point shadows, VSM and basic PCF from the installed Three.
const shadowChunk=ShaderChunk.shadowmap_pars_fragment.replace(
  /float getShadow\( sampler2DShadow shadowMap,[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/,
  tentPCF);

// Where the sun only grazes a face, one texel of its map spans a long way down
// the wall, and the wall shades itself in stripes. The lookup steps further off
// such a face: the filter reaches 7.5 cm to either side, so a face at angle a to
// the light needs 7.5 cm * sin a. It grows evenly, for slopes and roofs at half
// light had stripes too. A face turned to the sun keeps the small step and its
// fine shadows.
const step='shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias';
const grazing=ShaderChunk.shadowmap_vertex.replace(step,
  step+' * ( 4.6 - 3.6 * pow2( dot( shadowWorldNormal, normalize( vec3( directionalShadowMatrix[ i ][0].z, directionalShadowMatrix[ i ][1].z, directionalShadowMatrix[ i ][2].z ) ) ) ) )');

export function createDaylight(origin,clouds=true,cascade=null){
  const uniforms={...cascade?.uniforms,acOrigin:origin,acShear:{value:new Vector3()},acStrength:{value:0},acDrift:{value:new Vector2()}};
  return {
    uniforms,
    // wind: metres per second, the same one that carries the clouds.
    update(dir,rain,intensity,time=0,wind=null){
      if(wind)uniforms.acDrift.value.copy(wind).multiplyScalar(-time);
      uniforms.acShear.value.copy(dir).divideScalar(Math.max(.15,dir.y));
      uniforms.acStrength.value=.50*(1.-rain)*MathUtils.smoothstep(intensity,.3,3.5);
    },
    attach(material){
      if(!material.isMeshStandardMaterial)return;
      const compile=material.onBeforeCompile,cache=material.customProgramCacheKey();
      material.customProgramCacheKey=()=>cache+'/attic-sun-v7/'+Number(clouds)+'/'+Number(!!cascade);
      material.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',shadowChunk);
        shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',grazing);
        if(!clouds&&!cascade)return;
        // The market blossoms already supply an expanded light chunk.
        // Modulate only the sun, before their two-sided transmission.
        const src=shader.fragmentShader.replace(begin,ShaderChunk.lights_fragment_begin);
        if(!src.includes(key))return;
        Object.assign(shader.uniforms,uniforms);
        const enu='cameraPosition-acOrigin-vViewPosition*mat3(viewMatrix)';
        const light=clouds?'directLight.color*=mix(acTransmission('+enu+'),.93,.6*smoothstep(1200.,3600.,length(vViewPosition)));':'';
        const block=cascade?'directLight.color*=acCitySun('+enu+',geometryNormal,directLight.direction);':'';
        // The shadow varyings and receiveShadow are declared after common.
        const functions=(clouds?cloudFunctions:'uniform vec3 acOrigin;')+(cascade?citySunGLSL:'');
        shader.fragmentShader=src.replace('void main() {',functions+'\nvoid main() {')
          .replace(key,key+'\n'+light+'\n'+block);
      };
    },
  };
}
