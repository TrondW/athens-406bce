// The red channel of a dark vein is not a height map. Use normalized
// luminance for fine grain only. Form large joints from the supplemental
// material's packed cavity map, and let geometry carry the major relief.
import {Vector4} from 'three';
import {courtBounds} from '../world/summit-contact.js';

const varyings = /* glsl */ `
varying vec3 vAfWorld;
varying vec3 vAfLocal;
varying vec2 vAfUV;
varying vec4 vAfDetail;
uniform float afTime;
uniform int afStyle;
`;

const surfaceFunctions = /* glsl */ `
uniform sampler2D afPlate;
uniform vec4 afGrain;
uniform float afWet, afPaint;
#ifdef AF_SECONDARY
  uniform sampler2D afDetailColor, afMask;
#endif
#ifdef AF_CHART
  uniform sampler2D afChart;
  varying vec2 vAfChart;
#endif
#ifdef AF_SLIP
  varying vec3 vAfClay, vAfSlip;
#endif

#ifdef AF_COURSES
// Integrate thin joints over a pixel footprint so a horizontal bed line
// doesn't shimmer on foreshortened marble when walking past a colonnade.
float afJoint(float p,float spacing,float width,float pixel) {
  float d=abs(fract(p/spacing+.5)-.5)*spacing;
  return (1.-smoothstep(max(0.,width-.5*pixel),width+.5*pixel,d))
    *min(1.,2.*width/pixel);
}
#endif

float afLuma(vec3 c){ return dot(c,vec3(.25,.65,.10)); }

// Mip selection is implicit in all 3 projections, even at a meeting of two
// planes. Avoid a dominant-axis jump on the rounded flutes and capitals.
vec3 afStone(vec3 p, vec3 weights) {
  return texture2D(afPlate,p.zy).rgb*weights.x+
         texture2D(afPlate,p.xz).rgb*weights.y+
         texture2D(afPlate,p.xy).rgb*weights.z;
}

// Surface gradient in view space. The denominator is the projected area
// of the pixel, so the same height in metres works at any camera distance.
vec3 afRelief(vec3 N, float height) {
  vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
  vec3 R=cross(dy,N), S=cross(N,dx);
  float area=dot(dx,R);
  vec3 g=(R*dFdx(height)+S*dFdy(height))*sign(area)/max(abs(area),1.e-10);
  return normalize(N-g*inversesqrt(1.+3.*dot(g,g)));
}
`;

const surface = /* glsl */ `
{
  vec3 N=normalize(nonPerturbedNormal*mat3(viewMatrix));
  float up=max(0.,N.y), side=1.-abs(N.y);
  vec3 weights=N*N;
  weights*=weights;
  weights/=max(.0001,dot(weights,vec3(1.0)));
  vec3 p=vAfWorld*afGrain.x;
  float detail=1.-smoothstep(20.,115.,length(vViewPosition));
  // Coarsest mip is a cheap neutral reference for a photographic plate.
  // These textures are uploaded as sRGB and sampled in scene-linear space.
  vec3 meanColor=max(textureLod(afPlate,vec2(.5),14.).rgb,vec3(.026));
  vec3 plate=afStone(p,weights)/meanColor;
  // Two oblique projections at unrelated frequencies break up repetition.
  vec2 oblique=vec2(p.x+.36*p.y-.67*p.z,p.z+.73*p.y+.41*p.x);
  float pores=afLuma(texture2D(afPlate,oblique*4.41).rgb/meanColor)-1.;
  float wash=afLuma(texture2D(afPlate,oblique*.186).rgb/meanColor)-1.;
  float tone=afLuma(plate)-1.;
  float grain=clamp(tone*.81+wash*.39+pores*.36,-.68,.59);
  vec3 tint=clamp(plate-vec3(tone+1.),vec3(-.26),vec3(.26));
  float wear=clamp(vAfDetail.y,0.,1.);
  float cavity=clamp(vAfDetail.x,0.,1.);
  float relief=(tone*.63+pores*.25)*afGrain.z;
  float gloss=wear*.075;
  float water=clamp(afWet*(.27+.76*up),0.,1.);
  float stain=smoothstep(.035,.43,-wash-.22*grain);
  vec3 colorScale=vec3(1.)+(vec3(grain)+tint*.48)*afGrain.y;
  colorScale*=mix(vec3(1.),vec3(.92,.865,.79),stain*afGrain.w);
  colorScale*=1.+.064*wear-.37*cavity;
  #ifdef AF_COURSES
    // The order generator encodes height above drum zero in aux.w.
    // Masonry keeps the local architectural axes through district merges.
    float code=vAfDetail.w;
    bool drum=code>=.8 && code<=2.2;
    bool wall=code>=2.8 && code<=4.2;
    vec2 run=(abs(N.x)>abs(N.z))?vAfLocal.zy:vAfLocal.xy;
    #ifdef AF_ASHLAR
      run=vAfLocal.xy;
    #endif
    float y=drum?(code-1.)*100.:run.y;
    vec2 pixel=max(fwidth(vec2(run.x,y)),vec2(.001));
    float h=drum?1.08:max(.24,(code-3.)*10.);
    float w=2.25*h;
    float x=run.x+fract(floor(y/h)*.5)*w;
    float bed=afJoint(y,h,drum?.0025:.007,pixel.y);
    float head=afJoint(x,w,.005,pixel.x);
    float seam=(drum?bed:wall?max(bed,head):0.)*side*detail;
    colorScale*=1.-seam*.34;
    relief-=seam*.0011;
  #endif
  #ifdef AF_SCULPTURE
    colorScale*=mix(.41,1.,smoothstep(.1,.98,vAfDetail.z));
    if(afStyle==12){
      float gilt=smoothstep(.3,.7,vAfDetail.w);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.46,.14),gilt);
      metalnessFactor=mix(metalnessFactor,.89,gilt);
      roughnessFactor=mix(roughnessFactor,.34,gilt);
    }
  #endif
  #ifdef AF_CHART
    float mask=texture2D(afChart,vAfChart).r;
    #ifdef AF_SLIP
      diffuseColor.rgb=mix(vAfClay,vAfSlip,mask);
      roughnessFactor=.72-.33*mask;
    #else
      if(afStyle==10)colorScale*=1.-.73*mask;
      else colorScale*=mix(vec3(.52,.47,.43),vec3(1.),mask);
    #endif
  #endif
  #ifdef AF_SECONDARY
    // Roof UVs are in metres and follow each slope. Road and retaining
    // wall meshes use ENU so a batch boundary cannot form a new joint.
    vec2 texCoord=abs(N.x)>abs(N.z)?vAfWorld.zy:vAfWorld.xy;
    if(abs(N.y)>.65) texCoord=vAfWorld.xz;
    texCoord*=.50;
    if(afStyle==7 && length(fwidth(vAfUV))>1.e-7) texCoord=vAfUV*.72;
    if(afStyle==8) texCoord=mat2(.31,.15,-.15,.31)*vAfWorld.xz;
    if(afStyle==9) texCoord*=vec2(.88,1.48);
    vec3 rgb=texture2D(afDetailColor,texCoord).rgb;
    vec3 arm=texture2D(afMask,texCoord).rgb;
    float mean=max(.018,afLuma(textureLod(afDetailColor,vec2(.5),14.).rgb));
    float joint=1.-arm.r;
    float value=clamp(afLuma(rgb)/mean,.21,1.74);
    float depth=1.;
    if(afStyle==8){
      // Worn cart tracks in the centre, dust gradually obscuring the
      // outside edge. No fixed-size pattern at junctions.
      float edge=abs(vAfUV.x-.5)*2.;
      float track=1.-smoothstep(.023,.092,abs(edge-.23+wash*.064));
      depth=1.-.69*smoothstep(.56,.96,edge-wash*.35);
      gloss+=track*.095;
      colorScale*=1.-track*.061;
    }
    colorScale*=mix(1.,(.36+.64*value)*(1.-.46*joint),depth);
    relief+=(value*.49-joint)*afGrain.z*depth;
    roughnessFactor+=.32*(arm.g-.67)*depth;
  #endif

  if(afStyle==1){ // painted marble
    float loss=clamp(.08+.71*stain+.48*wear,.03,.78);
    diffuseColor.rgb=mix(vec3(.76,.681,.56),diffuseColor.rgb,afPaint*(1.-loss));
  }else if(afStyle==2){ // sheltered limewash
    float low=(1.-smoothstep(.04,.82,vAfLocal.y+.24*grain))*side;
    float streak=afLuma(texture2D(afPlate,vec2(p.x+p.z,p.y*.126)*2.9).rgb/meanColor);
    float runoff=side*smoothstep(.12,.55,1.-streak)*smoothstep(.1,.85,vAfUV.y);
    colorScale*=vec3(1.)-vec3(.18,.23,.32)*low-vec3(.12,.13,.14)*runoff;
  }else if(afStyle==3||afStyle==12){ // rubbed edges, oxidised cast bronze
    float patina=clamp(.66*stain+.69*cavity-.52*wear,0.,.88);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.103,.081),patina);
    metalnessFactor*=1.-patina*.68;
    roughnessFactor+=.19*patina;
  }else if(afStyle==4){ // ivory/gilt mask and baked local occlusion
    float ivory=clamp(vAfDetail.z,0.,1.);
    diffuseColor.rgb=mix(vec3(.825,.44,.101),vec3(.81,.709,.535),ivory);
    colorScale*=.13+.87*vAfDetail.w;
    roughnessFactor=mix(.295,.49,ivory);
    metalnessFactor=mix(.86,.025,ivory);
  }else if(afStyle==5){ // margin of the weathered earth shoulder
    float u=vAfUV.x+.09*grain;
    diffuseColor.a*=smoothstep(.03,.18,u)*(1.-smoothstep(.36,.95,u))*.94;
  }else if(afStyle==6){ // damp bank, independent of weather
    float margin=min(vAfUV.x,1.-vAfUV.x);
    diffuseColor.a*=smoothstep(.01,.19,margin+grain*.14);
    water=max(water,smoothstep(.04,.22,margin)*.88);
  }else if(afStyle==10){ // stone court, individual worn edges
    vec2 corner=(vec2(.5)-abs(vAfLocal.xz))*vec2(2.4,1.8);
    float edge=min(corner.x,corner.y);
    float silt=1.-smoothstep(.002,.086,edge+.075*grain);
    colorScale*=vec3(1.)-vec3(.14,.20,.26)*silt;
    gloss+=.12*(1.-silt)*smoothstep(-.15,.37,grain);
  }else if(afStyle==11){ // feathered boundary of the Agora
    float border=min(min(vAfUV.x,1.-vAfUV.x),min(vAfUV.y,1.-vAfUV.y));
    diffuseColor.a*=smoothstep(.008,.18,border+grain*.06);
  }

  // Water collects on broad upward-facing patches before the verticals.
  float film=clamp(water*(.93-.51*wash+.28*cavity),0.,1.);
  roughnessFactor=clamp(roughnessFactor-.15*grain-gloss,.12,.98);
  roughnessFactor=mix(roughnessFactor,.155+.091*afGrain.w,film);
  diffuseColor.rgb*=max(colorScale,vec3(.08))*(1.-film*.37*afGrain.w);
  normal=afRelief(normal,relief*(1.-.55*film)*detail);
}
`;

const foliage = /* glsl */ `
  // The tree builder supplies canopy depth and a per-card hue. Preserve
  // alpha-tested silhouettes from the photographic foliage atlas.
  vec3 afLeaf = vAfDetail.xyz;
  diffuseColor.rgb*=mix(vec3(.90,1.,.88),vec3(1.15,1.03,.91),afLeaf.z)
                   * (.36+.70*afLeaf.x)*afLeaf.y;
  diffuseColor.rgb*=gl_FrontFacing?vec3(1.):vec3(1.04,1.06,1.10);
  diffuseColor.rgb*=1.-afWet*.14;
  roughnessFactor=mix(.86,.48,afWet);
`;

const transparent = /* glsl */ `
  vec2 q=vAfUV*2.-1.;
  float t=afTime*.9+dot(vAfWorld.xz,vec2(.31,.63));
  if(afStyle==1){
    float n=floor(vAfUV.x*.5);
    vec2 uvw=vec2(vAfUV.x-n*2.,vAfUV.y);
    float edge=min(min(uvw.x,uvw.y),min(1.-uvw.x,1.-uvw.y));
    float glow=afNight*smoothstep(.62,.68,fract(n*.618034));
    diffuseColor.rgb=mix(vec3(.039,.024,.013),vec3(.89,.336,.085)*(.95+.05*sin(6.*t)),glow)
        *(.24+.76*smoothstep(0.,.16,edge))*(1.-.43*smoothstep(.7,.99,uvw.y));
  }else if(afStyle==2){
    diffuseColor=vec4(vec3(.79,.84,.92),.21);
  }else if(afStyle==3){
    diffuseColor.rgb=vec3(6.2,2.41,.54)*(1.+.11*sin(t*9.));
  }else if(afStyle==4){
    float y=vAfUV.y;
    float width=abs(q.x+.19*y*sin(t*7.+y*4.));
    diffuseColor.rgb=mix(vec3(3.5,1.21,.27),vec3(1.88,.28,.019),y);
    diffuseColor.a*=(1.-smoothstep(.04,1.-.7*y,width))*smoothstep(0.,.19,y)*(1.-smoothstep(.53,1.,y));
  }else if(afStyle==5){
    diffuseColor=vec4(1.,.81,.5,.15*exp(-5.*dot(q,q)));
  }else if(afStyle==6){
    diffuseColor=vec4(.66,.625,.57,.096*(1.-smoothstep(.05,1.,dot(q,q))));
  }else{
    diffuseColor.a*=.52*pow(max(0.,1.-smoothstep(.02,.72,dot(q,q))),1.65);
  }
`;

const basicStyles={recess:1,rain:2,wick:3,flame:4,dust:5,smoke:6,shadow:7};
function styleFor(kind,name) {
  if(basicStyles[kind])return basicStyles[kind];
  if(name.includes('verge-earth'))return 5;
  if(name.includes('wet-riverbank'))return 6;
  if(name.includes('worn court'))return 10;
  if(/agora-beaten-earth|vineyard-loam/.test(name))return 11;
  if(name==='athena-promachos-bronze-gilt')return 12;
  return ({pigment:1,plaster:2,bronze:3,ivory:4,roof:7,road:8,wood:9})[kind]??0;
}

const movements={
  rain:`
    #ifdef USE_INSTANCING
      float drop=float(gl_InstanceID);
      vec3 seed=fract(sin(vec3(drop+.67,drop*7.,drop*13.3))*vec3(735.1,339.6,441.7));
      transformed+=vec3((seed.x-.5)*38.,14.-18.*fract(seed.y+afTime*(.73+.18*seed.z)),(seed.z-.5)*38.);
    #endif`,
  bird:`
    #ifdef USE_INSTANCING
      float phase=float(gl_InstanceID)*2.4;
      transformed.y+=sin(afTime*10.+phase)*abs(position.x)*.76;
      transformed+=vec3(cos(phase+afTime*.23)*9.,sin(phase+afTime*.28)*1.9,sin(phase+afTime*.23)*8.);
    #endif`,
  leaf:`
    vec3 afAnchor=position;
    #ifdef USE_INSTANCING
      afAnchor+=instanceMatrix[3].xyz;
    #endif
    float sway=sin(afTime*1.27+dot(afAnchor,vec3(.61,.94,.81)));
    transformed.xz+=vec2(.013,.007)*sway*smoothstep(0.,1.4,position.y);`,
  dust:`
    #ifdef USE_INSTANCING
      float t=afTime*.66+float(gl_InstanceID)*2.4;
      transformed+=vec3(.29*sin(t),.17*sin(t*.89),.22*cos(t));
    #endif`,
};

const featureLayout={
  aux:['attribute vec4 aux;', 'aux'],
  finish:['attribute vec2 finish;', 'vec4(0.,0.,finish)'],
  aCanopy:['attribute vec3 aCanopy;', 'vec4(aCanopy,0.)'],
  transfer:['attribute vec4 transfer;', 'transfer'],
  slip:['attribute vec3 earth, slip; varying vec3 vAfClay, vAfSlip;', 'vec4(0.)',
    'vAfClay=earth; vAfSlip=slip;'],
  sculpture:['attribute vec3 color;', 'vec4(color.g,0.,color.r,color.b)'],
  ashlar:['attribute vec4 archCoord;', 'vec4(0.,0.,0.,3.084)',
    'vAfLocal=vec3(mix(archCoord.x,archCoord.z,archCoord.w),archCoord.y,0.);'],
  course:['', 'vec4(0.,0.,0.,3.084)', 'vAfLocal=vAfWorld;'],
};

export function installFinish(material,{kind,data,profile,plate,base,atlas,shared}) {
  const basic=!!basicStyles[kind], leaf=kind==='leaf', motion=movements[kind]||'';
  const family=basic?'sprite':leaf?'leaf':plate?'plate':kind==='decal'?'decal':'ordinary';
  if(family==='ordinary'&&!motion&&data!=='transfer')return;
  const [attributes,read,setup='']=featureLayout[data]||['',leaf?'vec4(1.,1.,.5,0.)':'vec4(0.)'];
  const uniforms={...shared,afStyle:{value:styleFor(kind,material.name)}};
  if(plate){
    uniforms.afPlate={value:plate};
    uniforms.afGrain={value:new Vector4(...profile.slice(1,5))};
  }
  if(base){
    uniforms.afDetailColor={value:base.map};
    uniforms.afMask={value:base.armMap};
  }
  let chart='',project='',flags='';
  if(data==='aux'||data==='ashlar'||data==='course')flags+='#define AF_COURSES\n';
  if(data==='ashlar')flags+='#define AF_ASHLAR\n';
  if(data==='sculpture')flags+='#define AF_SCULPTURE\n';
  if(data==='slip')flags+='#define AF_SLIP\n';
  if(base)flags+='#define AF_SECONDARY\n';
  if(atlas){
    uniforms.afChart={value:atlas};
    flags+='#define AF_CHART\n';
    chart='varying vec2 vAfChart;\n';
    if(data==='slip'){
      project='vAfChart=uv;';
    }else if(uniforms.afStyle.value===10){
      const {x,z,width,depth}=courtBounds;
      uniforms.afCourt={value:new Vector4(x,z,width,depth)};
      chart+='uniform vec4 afCourt;';
      project='vAfChart=(vAfWorld.xz-afCourt.xy)/afCourt.zw;';
    }else{
      chart+='#ifndef USE_UV1\nattribute vec2 uv1;\n#endif';
      project='vAfChart=uv1;';
    }
  }
  // Three keys WebGL programs on material capabilities. Include only
  // differences in injected code here. Hue and finish are uniforms.
  const signature=['athens-surface-v2',family,data,motion?kind:'',!!base,project].join('/');
  material.customProgramCacheKey=()=>signature;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        ${varyings}
        uniform vec3 afOrigin;
        ${attributes}
        ${chart}`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+motion)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vAfWorld=mvPosition.xyz*mat3(viewMatrix)+cameraPosition-afOrigin;
        vAfLocal=position;
        vAfUV=uv;
        vAfDetail=${read};
        ${setup}
        ${project}`);
    let functions='',apply='';
    if(family==='plate'){
      functions=flags+surfaceFunctions;
      apply=surface;
    }else if(leaf){
      functions='uniform float afWet;';
      apply=foliage;
    }else if(basic){
      apply=transparent;
      functions='uniform float afNight;';
    }else if(family==='decal'){
      apply='diffuseColor.a*=.37*(1.-smoothstep(.04,.9,length(vAfUV-.5)*2.));';
    }else if(data==='transfer'){
      apply='diffuseColor.rgb*=.40+.60*clamp(dot(vAfDetail,vec4(1.)),0.,1.);';
    }
    const hook=basic?'#include <color_fragment>':'#include <normal_fragment_maps>';
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+varyings+'\n'+functions)
      .replace(hook,hook+'\n{\n'+apply+'\n}');
  };
}
