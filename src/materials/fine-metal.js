// Gold, silver and new bronze for small precious things that are looked at from arm's length: beaten by hand,
// polished, and a little duller in the hollows. A geometry may carry `color`, how open each corner lies.
import {MeshStandardMaterial} from 'three';
import {declareFinish} from './finish.js';

// Reflectance of the metal (linear), roughness, depth of the hammer marks.
const metals={gold:[[1,.70,.29],.30,.5],bronze:[[.60,.385,.19],.40,.8],darkBronze:[[.30,.19,.10],.46,.9],silver:[[.93,.90,.84],.33,.5]};
const kinds={gold:'gold',bronze:'bronze',darkBronze:'bronze',silver:'plain'};
const made=new Map();
export function fineMetal(kind,{ao=false,size=.016,rough}={}){
  const key=[kind,ao,size,rough].join();
  if(made.has(key))return made.get(key);
  const [c,r,marks]=metals[kind],m=new MeshStandardMaterial({name:'fine '+kind,roughness:rough??r,metalness:1,vertexColors:ao});
  made.set(key,declareFinish(m,{kind:kinds[kind]}));
  m.color.setRGB(...c);
  m.userData.keepShader=true;
  // One shader for every metal: how hard and how wide the blows fell is told to it.
  m.customProgramCacheKey=()=>'fine-metal';
  m.onBeforeCompile=s=>{
    s.uniforms.bhSize={value:size};s.uniforms.bhDeep={value:.085*marks};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBeat;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvBeat=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vBeat;uniform float bhSize,bhDeep;
      vec3 bhHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
      // Distance to the nearest blow of the hammer, and which one it was.
      vec4 bhBlow(vec3 x){vec3 i=floor(x),f=x-i,to=vec3(0.);float d=9.;
        for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c),r=g+bhHash(i+g)-f;float q=dot(r,r);if(q<d){d=q;to=r;}}
        return vec4(to,d);}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float bhNear=1.-smoothstep(1.2,4.5,length(vViewPosition));
      vec4 bhMark=vec4(0.);
      if(bhNear>.01){bhMark=bhBlow(vBeat/bhSize);roughnessFactor+=.10*(bhHash(floor(vBeat*41.)).x-.5)*bhNear;}
      #ifdef USE_COLOR
        roughnessFactor=mix(min(1.,roughnessFactor+.28),roughnessFactor,smoothstep(.35,.85,vColor.g));
      #endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Each blow leaves a shallow dish.
      if(bhNear>.01){vec3 to=(viewMatrix*vec4(mat3(1.)*bhMark.xyz,0.)).xyz;normal=normalize(normal-(to-normal*dot(to,normal))*bhDeep*bhNear);}`);
  };
  return m;
}
