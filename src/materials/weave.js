// Household cloth from one shared sheet (pipeline/weaves.py): the ribs of the
// weft close by, a soft nap against the light, a slow stir where it hangs free.
// Geometry carries `cloth`: metres along weft and warp, coarseness, sway 0..1.
import {at as addressOf} from '../core/address.js';
import {DoubleSide,MeshStandardMaterial,SRGBColorSpace,TextureLoader} from 'three';
import {weaveSheet} from '../data/textiles/household-weaves.js';
import {woolClock,woolOrigin} from './wool.js';
import {declareFinish} from './finish.js';

let made;
export function weaveMaterial(){
  if(made)return made;
  const m=made=declareFinish(new MeshStandardMaterial({name:'household weave',roughness:.94,metalness:0,vertexColors:true,side:DoubleSide}),{kind:'cloth'});
  if(typeof document!=='undefined'&&document.createElementNS){
    const t=m.map=new TextureLoader().load(addressOf(new URL(`../data/textiles/${weaveSheet.file}`,import.meta.url).href));t.colorSpace=SRGBColorSpace;t.anisotropy=8;
  }
  m.userData.keepShader=true;m.customProgramCacheKey=()=>'household-weave-2';
  m.onBeforeCompile=s=>{
    s.uniforms.wClock=woolClock;s.uniforms.wOrigin=woolOrigin;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 cloth;varying vec3 vCloth;uniform float wClock;uniform vec3 wOrigin;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vCloth=cloth.xyz;
      if(cloth.w>0.){float wT=wClock+(modelMatrix[3].x-wOrigin.x)*.37+(modelMatrix[3].z-wOrigin.z)*.21+position.x*.6+position.z*.6,wS=sin(wT*.31)*.5+.5;
        transformed+=objectNormal*cloth.w*(.012+.022*wS*wS)*(sin(wT*1.25-position.y*1.6)+.35*sin(wT*2.9-position.y*2.7));}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCloth;')
      .replace('#include <color_fragment>',`#include <color_fragment>
      // Weft beaten down in ribs over the warps.
      vec2 wC=vCloth.xy/(vec2(.0030,.0018)*vCloth.z);vec2 wD=fwidth(wC);float wNear=1.-smoothstep(.20,.55,max(wD.x,wD.y));
      float wH=0.;
      if(wNear>.004){float wRow=floor(wC.y);wC.x+=.5*mod(wRow,2.);vec2 wF=fract(wC)-.5;wH=1.-1.7*dot(wF,wF);
        float wJ=fract(sin(dot(floor(wC),vec2(12.99,78.23)))*43758.5),wK=fract(sin(wRow*7.13)*4375.5);
        diffuseColor.rgb*=mix(1.,(.66+.46*wH)*(.90+.12*wJ+.08*wK),wNear);}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(wNear>.01){vec3 wx=dFdx(-vViewPosition),wy=dFdy(-vViewPosition),r1=cross(wy,normal),r2=cross(normal,wx);float wd=dot(wx,r1),wh=wH*.00050*vCloth.z*wNear;
        normal=normalize(abs(wd)*normal-sign(wd)*(dFdx(wh)*r1+dFdy(wh)*r2));}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      // Loose fibres catch light at a glancing angle.
      float wNap=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
      reflectedLight.indirectDiffuse*=1.+.55*wNap;reflectedLight.directDiffuse*=1.+.30*wNap;`);
  };
  return m;
}
