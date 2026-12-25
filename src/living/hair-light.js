// Light on hair and beards, drawn on the cards of pipeline/greek_hair.py.
//
// A hair is a clear, tinted thread with scales on it. Light leaves it three
// ways: a white sheen off the scales, a warm glow straight through, and a
// second sheen, tinted by two passes through the thread and moved a little
// towards the root. Marschner et al., "Light Scattering from Human Hair Fibers"
// (SIGGRAPH 2003), in the short form of Karis, "Physically Based Hair Shading
// in Unreal" (SIGGRAPH 2016 course). What bounces on from hair to hair makes
// even black hair a dark brown and never a hole in the picture.
//
// Three ideas here come from threejs-hair-shader by Sander Moerch-Jensen (https://github.com/creategamecharacters/
// threejs-hair-shader, src/hair-shader.js), Copyright (c) 2026 Sander Moerch-Jensen, creategamecharacters.com, MIT License
// (full text in ATTRIBUTIONS.md): the tone that runs from root to tip, the shade on ribbons seen edge-on, and its own
// lightness for every strand. The code is written anew for ribbons without a second pass.
import * as T from 'three';

const threads=/* glsl */`
  float hairBell(float wide,float x){return exp(-.5*x*x/(wide*wide))/(2.5066*wide);}
  float hairMirror(float c){return .0465+.9535*pow(1.-c,5.);}
`;
// Replaces the body of three's own function, so lamps and sun both use it.
const strandLight=/* glsl */`
  vec3 L=directLight.direction,V=geometryViewDir,along=strandAlong;
  float sl=clamp(dot(along,L),-1.,1.),sv=clamp(dot(along,V),-1.,1.),cl=sqrt(max(1.-sl*sl,1e-4)),cv=sqrt(max(1.-sv*sv,1e-4));
  float turn=clamp((dot(L,V)-sl*sv)/(cl*cv),-1.,1.),halfTurn=sqrt(max(.5+.5*turn,0.)),tilt=cos(.5*abs(asin(sv)-asin(sl)));
  // The lock's own roundness: its far side gets light only through the other hair.
  float face=dot(geometryNormal,L),lit=smoothstep(-.55,.75,face),over=smoothstep(-.12,.45,face)*strandOpen;
  float lean=sl+sv+strandShift;
  // Hair that is combed with a little oil and lives in dust has a broad, warm sheen, never the hard white line of wet hair.
  vec3 white=hairBell(.215,lean+.075)*.34*halfTurn*hairMirror(sqrt(saturate(.5+.5*dot(L,V))))*mix(vec3(1.,.86,.70),sqrt(strandTone)*1.6,.55);
  vec3 gold=hairBell(.235,lean-.125)*exp(17.*turn-16.78)*hairMirror(tilt*.5)*pow2(1.-hairMirror(tilt*.5))*pow(strandTone,vec3(.8/tilt));
  vec3 glow=hairBell(.085,lean-.035)*exp(-3.65*turn-3.98)*pow(strandTone,vec3(.62/tilt))*.88;
  reflectedLight.directSpecular+=directLight.color*over*(white*(1.-strandCloth)+gold*3.1);
  // The crown of every curl is turned a little otherwise: unchecked, each would light up as a white dot of its own.
  glow*=strandOpen*strandOpen*saturate(-dot(L,V)*1.3)*.55;glow/=1.+3.2*max(glow.r,glow.g);
  reflectedLight.directSpecular+=directLight.color*glow;
  reflectedLight.directDiffuse+=directLight.color*strandBulk*RECIPROCAL_PI*lit*mix(.55,1.,cl);
`;

/** The strands drawn by pipeline/hair_atlas.py. Its middle tone is darker than the old picture's; the material asks. */
export async function strandPicture(){
  const t=await new T.TextureLoader().loadAsync('/generated/people/locks.png');t.anisotropy=8;t.userData.light=1;t.needsUpdate=true;return t;
}
/** The finer picture of pipeline/strand_picture.py, for the ribbons of hair.js. */
export async function combedPicture(){
  const t=await new T.TextureLoader().loadAsync('/generated/people/strands.png');t.anisotropy=8;t.userData.light=1;t.needsUpdate=true;return t;
}
/**
 * Hair cards. grey is the share of strands in the second colour.
 * Both faces use the lock's own outward normal, so a card seen from behind is not black.
 */
export function hairMaterial({map,color=0x2a1a10,grey=0,greyColor=0x9a948a}){
  const m=new T.MeshStandardMaterial({color,map,roughness:.75,side:T.DoubleSide,alphaTest:.12,alphaToCoverage:true});
  m.defines={...m.defines,USE_TANGENT:''};
  // Alpha only sets which samples a strand covers. The picture itself stays opaque.
  Object.assign(m,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
  const second={value:new T.Color(greyColor)},share={value:grey};
  const direct=T.ShaderChunk.lights_physical_pars_fragment.replace(/(void RE_Direct_Physical\([^{]*\{)[\s\S]*?\n\}/,`${threads}\n$1${strandLight}}`);
  if(!direct.includes('strandBulk'))throw Error('Missing Three light hook for hair');
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{hairGrey:second,hairShare:share,hairLight:{value:map?.userData?.light??.62}});
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 shade;\nvarying vec2 vShade;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvShade = shade;');
    // The sky is seen as a faint sheen only: a full mirror would turn black hair blue.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
        float hairSky=.36*strandOpen*mix(1.,.4,saturate(abs(dot(strandAlong,normalize(vViewPosition)))));
        material.specularColor*=hairSky;material.specularColorBlended*=hairSky;material.specularF90=.20*strandOpen;`)
      // In open shade the light comes from all sides and wanders far among the hairs.
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=mix(vec3(1.95,1.72,1.52),vec3(1.12),smoothstep(.03,.20,strandTone.g))*(.75+.6*strand.r);')
      .replace('#include <common>',`#include <common>
        varying vec2 vShade;
        uniform vec3 hairGrey;
        uniform float hairShare;
        uniform float hairLight;
        vec3 strandAlong,strandTone,strandBulk;
        float strandShift,strandOpen,strandCloth=0.;`)
      .replace('#include <lights_physical_pars_fragment>',direct)
      .replace('#include <map_fragment>',`
        vec4 strand = texture2D(map, vMapUv);strand.r = min(1., strand.r * hairLight);
        // Deep in a bundle, and deep in the head of hair, little light arrives.
        strandOpen = clamp(vShade.x*mix(.34,1.12,strand.b),0.,1.);
        strandShift = (strand.r-.42)*.16+(vShade.y-.5)*.07;
        // Ribbons seen edge-on lie deeper in the hair.
        strandOpen *= mix(.42,1.,smoothstep(.05,.55,abs(dot(normalize(vNormal),normalize(vViewPosition)))));
        #ifdef STRAND_RUN
          float strandRun = clamp(STRAND_RUN,0.,1.);
        #else
          float strandRun = .55;
        #endif
        // Grey hairs are mixed in strand by strand, not lock by lock.
        float isGrey = smoothstep(-.26, .26, hairShare - mix(strand.r * 1.3, vShade.y, .18)) * step(.001, hairShare);
        strandTone = clamp(mix(diffuse, hairGrey, isGrey)*mix(.45+1.30*strand.r,.92,isGrey*.35)*mix(.80+.40*vShade.y,1.,isGrey*.7)*mix(mix(vec3(.56,.52,.50),vec3(1.16,1.10,1.02),smoothstep(0.,.95,strandRun)),vec3(.95),isGrey*.65),.002,.9);
        // White hair hands the light on: its depths are never as dark as those of black hair.
        float pale = smoothstep(.10, .42, strandTone.g);strandOpen = mix(strandOpen, sqrt(strandOpen), pale);
        // Many crossings from hair to hair even the colour out and lift it.
        // Black hair is black only in its depths: where light gets in it is a warm brown.
        strandBulk = mix(strandTone,sqrt(strandTone)*vec3(.74,.60,.47),mix(.16,.42,strandOpen)*(1.-isGrey*.75))*mix(mix(.10,.52,pale),1.08,strandOpen)*(.50+1.15*strand.r);
        diffuseColor.rgb = strandBulk;
        // Smaller mip levels lose cover, so distant hair would go bald.
        vec2 texels = vMapUv * vec2(textureSize(map, 0));
        float level = max(0., .5 * log2(max(dot(dFdx(texels), dFdx(texels)), dot(dFdy(texels), dFdy(texels)))));
        // The solid layer under the locks.
        diffuseColor.a = vShade.x < .004 ? 1. : min(1., strand.a * (1. + level * .06));`)
      .replace('#include <alphatest_fragment>','if (diffuseColor.a < alphaTest) discard;')
      .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0')+
        '\nstrandAlong = normalize(normalize(vTangent) + normalize(vBitangent) * (strand.g - .5) * .6);');
  };
  m.customProgramCacheKey=()=>'dress-hair-13';
  return m;
}
