// Tapestry in dyed wool: a picture from data/textiles with the weave of the loom
// close by, and a slow stir where the geometry carries `sway` (0 still, 1 the
// free hem). `w`, `h`: metres that the whole picture covers. An optional `wear`
// gives age (sun, rain and dust), how much light comes through against the sun,
// the way down the cloth from 0 to 1, and a seed. Without it a cloth is new.
// `fly` lets a pennant stream: which way it beats (x, z), metres from the hoist
// plus a phase, and how far. Without it that term is nothing.
import {at as addressOf} from '../core/address.js';
import {BufferGeometry,DoubleSide,Float32BufferAttribute,MeshStandardMaterial,SRGBColorSpace,TextureLoader,Vector3} from 'three';

export const woolClock={value:0};
// Where the world now stands under the eye. A cloth keeps its phase when that shifts.
export const woolOrigin={value:new Vector3()};
const made=new Map();
export function woolMaterial({file,w,h}){
  if(made.has(file))return made.get(file);
  const m=new MeshStandardMaterial({name:'woven wool',color:0xffffff,roughness:.93,side:DoubleSide});
  made.set(file,m);
  if(typeof document!=='undefined'&&document.createElementNS){
    const t=m.map=new TextureLoader().load(addressOf(new URL(`../data/textiles/${file}`,import.meta.url).href));t.colorSpace=SRGBColorSpace;t.anisotropy=8;
  }
  m.userData.keepShader=true;m.customProgramCacheKey=()=>`woven-wool-${w}-${h}`;
  m.onBeforeCompile=s=>{
    s.uniforms.wClock=woolClock;s.uniforms.wOrigin=woolOrigin;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float sway;attribute vec4 wear;attribute vec4 fly;uniform float wClock;uniform vec3 wOrigin;varying vec4 vWear;varying vec2 vWat;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vWear=wear;vWat=position.xy+position.zz;
      vec3 wAt=(modelMatrix*vec4(0.,0.,0.,1.)).xyz-wOrigin;float wT=wClock+wAt.x*.37+wAt.z*.21,wS=sin(wT*.31)*.5+.5;
      float wA=.020+.060*wS*wS;
      transformed.z+=sway*(wA*sin(wT*1.25-position.y*1.1)+.35*wA*sin(wT*2.9+position.x*3.1-position.y*2.3)+.06*wS);
      transformed.x+=sway*wA*.35*sin(wT*.83+1.7);
      if(dot(fly.xy,fly.xy)>.1){
        float wF=1.95*fly.z-5.6*wT,wG=4.3*fly.z-9.7*wT+position.y*.9;
        float wV=fly.w*(.80+.35*wS);
        transformed.xz+=fly.xy*wV*(sin(wF)+.30*sin(wG)+.35*sin(wT*.9));
        transformed.y+=wV*(.42*sin(wT*1.7-.6*fly.z)-.18);
      }`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if(dot(fly.xy,fly.xy)>.1){
        float wU=wClock+(modelMatrix[3].x-wOrigin.x)*.37+(modelMatrix[3].z-wOrigin.z)*.21;
        float wD=fly.w*(1.95*cos(1.95*fly.z-5.6*wU)+1.29*cos(4.3*fly.z-9.7*wU+position.y*.9));
        objectNormal-=vec3(fly.y,0.,-fly.x)*wD*sign(dot(objectNormal.xz,fly.xy));objectNormal=normalize(objectNormal);
      }`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 vWear;varying vec2 vWat;
      float wHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
      float wNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      // Tapestry close by: weft beaten down in ribs over the warps.
      vec2 wQ=vec2(vMapUv.x*${w.toFixed(3)},vMapUv.y*${h.toFixed(3)});float wNear=1.-smoothstep(1.2,5.,length(vViewPosition));
      vec2 wC=wQ/vec2(.0032,.0017);float wRow=floor(wC.y);wC.x+=.5*mod(wRow,2.);vec2 wF=fract(wC)-.5;
      float wH=(1.-1.6*dot(wF,wF)*1.1);
      float wJ=fract(sin(dot(floor(wC),vec2(12.99,78.23)))*43758.5);
      diffuseColor.rgb*=mix(1.,(.70+.42*wH)*(.93+.14*wJ),wNear);
      if(vWear.x>0.){
        // The sun takes the dye, rain draws the dust down in streaks, and the
        // road greys the hem.
        float wL=dot(diffuseColor.rgb,vec3(.3,.59,.11)),wA=vWear.x,wD=vWear.z,wE=vWear.w*37.;
        float wB=wNoise(vWat*vec2(1.1,.7)+wE),wK=wNoise(vec2(vWat.x*9.+wE,vWat.y*.55))*wNoise(vec2(vWat.x*23.-wE,vWat.y*.9));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(wL*1.12+.030,wL*1.05+.026,wL*.92+.020),wA*(.24+.34*wB*(1.-.4*wD)));
        diffuseColor.rgb*=1.-wA*(.62*smoothstep(.22,.62,wK)*smoothstep(0.,.35,wD)+.16*wB);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.245,.17),wA*.42*smoothstep(.72,1.,wD+.12*(wB-.5)));
      }`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(wNear>.01){vec3 wx=dFdx(-vViewPosition),wy=dFdy(-vViewPosition),r1=cross(wy,normal),r2=cross(normal,wx);float wd=dot(wx,r1),wh=wH*.00045*wNear;
        normal=normalize(abs(wd)*normal-sign(wd)*(dFdx(wh)*r1+dFdy(wh)*r2));}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*.05;
      #if NUM_DIR_LIGHTS > 0
      if(vWear.y>0.){
        // Light from the far side. The shadow is asked for a little nearer the
        // sun, or the cloth would lie in its own.
        float wT=max(0.,-dot(normal,directionalLights[0].direction));
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        if(receiveShadow&&wT>0.){DirectionalLightShadow wS=directionalLightShadows[0];wT*=getShadow(directionalShadowMap[0],wS.shadowMapSize,wS.shadowIntensity,-.0016,wS.shadowRadius,vDirectionalShadowCoord[0]);}
        #endif
        reflectedLight.directDiffuse+=RECIPROCAL_PI*directionalLights[0].color*(wT*.62+(1.-smoothstep(0.,.7,abs(dot(normal,directionalLights[0].direction))))*.10)*vWear.y*pow(diffuseColor.rgb,vec3(1.12));
      }
      #endif`);
  };
  return m;
}


// The same picture painted on wood: no weave, no wind.
const painted=new Map();
export function paintOf(file){
  if(painted.has(file))return painted.get(file);
  const m=new MeshStandardMaterial({name:'painted wood',roughness:.62});painted.set(file,m);m.userData.keepShader=true;
  if(typeof document!=='undefined'&&document.createElementNS){
    const t=m.map=made.get(file)?.map??new TextureLoader().load(addressOf(new URL(`../data/textiles/${file}`,import.meta.url).href));t.colorSpace=SRGBColorSpace;t.anisotropy=8;
  }
  return m;
}

// A heavy cloth hung flat against a wall: folds that fall from the ties.
export function wallCloth({w,h,ties=9,deep=.05,nu=72,nv=48,sway=.12}){
  const p=[],uv=[],sw=[],idx=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const s=i/nu,t=j/nv,tie=Math.cos(s*(ties-1)*Math.PI*2),f=.55*tie*(1-.45*t)+.35*Math.sin(s*21+t*1.7)*t+.25*Math.sin(s*9.3+1.1+t*.8)*t;
    p.push((s-.5)*w*(1-.012*t),-t*h-.045*(1-tie)*.5*(1-t)**6,deep*(1+f));uv.push(s,1-t);sw.push(sway*t*t);
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i,d=q+nu+1;idx.push(q,d,q+1,q+1,d,d+1)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('sway',new Float32BufferAttribute(sw,1));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
