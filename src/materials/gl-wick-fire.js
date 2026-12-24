import {ShaderChunk} from 'three';
import {finishOf} from './finish.js';
import {roleOf} from '../core/roles.js';

// Small oil flames keep the round cross section of their own spouts.
// Nothing here adds a light, a particle pass, or a new receiver.
export function wickFinish(source,mesh,variant=finishOf(source,mesh).variant,look=roleOf(mesh).look){
  const g=mesh.geometry;
  if(mesh.isInstancedMesh||g?.attributes.normal?.itemSize!==3)return '';
  if(look==='templeWick'&&variant==='lampFire'&&
      g.index&&g.attributes.position.count%77===0)return 'templeWick';
  if(g.attributes.uv?.itemSize!==2)return '';
  if(look==='lampWick'&&source.isMeshBasicNodeMaterial&&
      g.type==='SphereGeometry'&&g.parameters.radius===.02)return 'bronzeWick';
  // The room builder leaves these materials unnamed, but deliberately
  // excludes them from the static precinct and furniture merges.
  if(!source.isMeshStandardNodeMaterial||source.name||!source.emissiveIntensity||
      (variant!=='roomFire'&&look!=='roomFire'))return '';
  if(!source.map&&!source.emissiveMap&&source.emissive.getHex()===0xff620a&&
      !g.index&&g.attributes.position.count%300===0)return 'atticWick';
  if(source.emissiveMap?.isDataTexture&&source.emissive.getHex()===0xff8a36||
      source.emissiveMap?.isCanvasTexture&&source.map&&source.bumpMap&&source.emissive.getHex()===0xffca89)
    return 'bankedCoals';
  return '';
}

// OpenEmber v0.23.0, crates/openember-render/src/look.wgsl,
// look_blackbody, adapted to GLSL over just the 700–2200 K interval.
// Copyright (c) 2026 The OpenEmber authors. MIT, tools/openember/LICENSE.
// These are colour coordinates, not estimates of ancient fuel temperature.
const heatRamp=/* glsl */`
  vec3 wickHeat(float k){
    vec3 c=vec3(.15,.01,0.)*clamp((k-700.)/100.,0.,1.);
    c=mix(c,vec3(.55,.08,.01),clamp((k-800.)/200.,0.,1.));
    c=mix(c,vec3(1.,.30,.04),clamp((k-1000.)/300.,0.,1.));
    c=mix(c,vec3(1.,.62,.18),clamp((k-1300.)/400.,0.,1.));
    return mix(c,vec3(1.,.86,.55),clamp((k-1700.)/500.,0.,1.));
  }
`;

// One integer per wick, constant around the seam and along the length.
// The twelve chamber flames use 7 indexed rings of 10 sides plus a seam
// vertex. Attic ware is merged as 5 unindexed bands of 10 quads each.
const profile={
  templeWick:`
    float id=float(gl_VertexID/77);
    float h=float((gl_VertexID%77)/11)/6.;
    float span=.15;
    float angle=.62831853*float(gl_VertexID%11);
    vec2 radial=vec2(sin(angle),cos(angle));`,
  atticWick:`
    float id=float(gl_VertexID/300);
    float h=uv.y;
    float span=.033;
    vec2 radial=normal.xz/max(length(normal.xz),.001);`,
  // The five suspended bronze lamps provide only a sphere at each
  // mouth. Draw its lower ring into the bronze and taper the upper ones.
  bronzeWick:`
    float id=0.;
    float h=uv.y;
    float span=.047;
    vec2 radial=normal.xz/max(length(normal.xz),.001);
    transformed.xz*=.77-.61*h;
    transformed.y=-.010+span*h;`,
};

const movement=/* glsl */`
  vec2 house=modelMatrix[3].xz-afOrigin.xz;
  float phase=dot(house,vec2(2.377,4.95))+id*2.39996;
  float drift=sin(afTime*3.17+phase);
  float pulse=sin(afTime*9.07-1.7*phase+drift);
  float wave=sin(afTime*12.37+phase-4.8*h+.65*drift);
  float lift=span*h*h;
  transformed.x+=lift*(.133*drift+.054*wave);
  transformed.z+=lift*(.073*cos(afTime*6.23-phase-2.6*h)+.042*pulse);
  transformed.y+=lift*(.073*pulse+.049*wave);

  // Project the ring radius across the line of sight. A view through
  // the centre then sees a longer, brighter path than a grazing ray.
  vec3 eye=(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz)*mat3(modelMatrix);
  vec2 across=vec2(eye.z,-eye.x)/max(length(eye.xz),.001);
  vWick=vec4(dot(across,radial),h,wave,pulse);
`;

const emission=/* glsl */`
  float h=vWick.y;
  float x=vWick.x+.12*vWick.z*h;
  float footprint=clamp(fwidth(x),.01,1.);
  float chord=sqrt(max(0.,1.-x*x));
  float hot=pow(chord,4.)*smoothstep(.06,.43,h)*(1.-smoothstep(.45,.90,h));
  // The cooler centre at the spout opens into a luminous, slender core.
  float stem=(1.-smoothstep(.08,.29,abs(x)))*(1.-smoothstep(.2,.44,h));
  float k=858.+232.*chord+628.*hot*hot+38.*vWick.z-124.*stem;
  float gain=(.30+.70*hot)*(.97+.084*vWick.w+.052*vWick.z);
  float alpha=(1.-exp(-2.5*chord))*smoothstep(.01,.18,h)*(1.-smoothstep(.73,1.,h));
  alpha*=(1.-smoothstep(.58,.98,abs(x)))*(1.-.54*stem);
  // Preserve a little of the luminous core when the diameter is below
  // two pixels, instead of flashing on and off at every grazing sample.
  float small=smoothstep(.5,1.,footprint);
  alpha=mix(alpha,.68*smoothstep(.01,.18,h)*(1.-smoothstep(.6,1.,h)),small);
  diffuseColor=vec4(wickHeat(mix(k,1390.,small*.52))*gain*wickPower,alpha);
`;

// The logs and coals have authored, linearised emission masks. Let a
// moving front catch in those fissures alone, with no UV-seam animation.
const cinders=/* glsl */`
  float draw=sin(dot(vHearth,vec3(16.3,5.2,9.7))-afTime*1.87);
  float air=.61*draw+.39*sin(dot(vHearth,vec3(-6.2,10.,19.3))-afTime*3.37+draw);
  float vein=emissiveColor.r;
  #ifdef USE_BUMPMAP
    // Log cracks are narrow strokes in a 256 px map. Restore their
    // contrast when the mip level averages them into the bark.
    vein=sqrt(vein);
  #endif
  float heat=clamp(vein*(.93+.22*air),0.,1.);
  float k=705.+(392.+80.*air)*heat;
  totalEmissiveRadiance=wickHeat(k)*heat*(1.5+3.5*heat);
`;

// The fire point sits inches from its own fuel. Damp just that near-field
// glare, leaving the sun, sky, GI and spill onto other surfaces intact.
const point='getPointLightInfo( pointLight, geometryPosition, directLight );';
const fireLights=ShaderChunk.lights_fragment_begin.replace(point,point+`
  directLight.color*=.16+.84*smoothstep(.15,.62,distance(pointLight.position,geometryPosition));`);

export function installWickFire(material,kind,{afTime,afOrigin}){
  material.customProgramCacheKey=()=>'athens/wick/'+kind;
  if(kind==='bankedCoals'){
    material.name=material.map?'Tripods:hearth-billets':'Tripods:hearth-coals';
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{afTime,afOrigin});
      shader.vertexShader='uniform vec3 afOrigin;\nvarying vec3 vHearth;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        vHearth=(modelMatrix*vec4(position,1.)).xyz-afOrigin;`);
      shader.fragmentShader='uniform float afTime;\nvarying vec3 vHearth;\n'+heatRamp+shader.fragmentShader
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+cinders)
        .replace('#include <lights_fragment_begin>',fireLights);
    };
    return;
  }
  if(kind==='atticWick')material.name='Tripods:lamp-wick';
  material.userData.glFinish='wick';
  material.transparent=true;
  material.depthWrite=false;
  material.onBeforeCompile=shader=>{
    const shared='varying vec4 vWick;\n';
    Object.assign(shader.uniforms,{afTime,afOrigin,wickPower:{value:kind==='templeWick'?3.35:1.66}});
    shader.vertexShader=shared+'uniform float afTime;\nuniform vec3 afOrigin;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n'+profile[kind]+movement);
    shader.fragmentShader=shared+'uniform float wickPower;\n'+heatRamp+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n'+emission);
  };
}
