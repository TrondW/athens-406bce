// Living skin. Light enters skin and leaves a little further on, reddened, so
// the edge of a shadow glows instead of greying. Pores, small swellings and
// uneven oil break the smooth sheen that makes a face look like wax. Sun, lamp
// and sky all pass through the same rules, so a face keeps its form in each.
//
// Scattering: the ring integral of Penner, "Pre-Integrated Skin Shading" (GPU
// Pro 2, 2011), with the measured profile of d'Eon, Luebke and Enderton (EGSR
// 2007). Relief: pipeline/skin_relief.py.
import {ShaderChunk,DataTexture,DataUtils,RGBAFormat,HalfFloatType,LinearFilter,RepeatWrapping,TextureLoader,Texture} from 'three';

// Variance in square millimetres, then the share of red, green and blue.
const PROFILE=[[.0064,.233,.455,.649],[.0484,.100,.336,.344],[.187,.118,.198,0],[.567,.113,.007,.007],[1.99,.358,.004,0],[7.41,.078,0,0]];
const WIDE=1.3; // a face on a screen is seen from farther than its size suggests
/** Red, green and blue that leave a ball of radius r (mm) where the sun stands at this cosine. */
export function scattered(cosine,r){
  const at=Math.acos(Math.min(1,Math.max(-1,cosine)));
  if(!(r<4000))return [0,1,2].map(()=>Math.max(0,cosine));
  const sum=[0,0,0],all=[0,0,0],reach=Math.min(Math.PI,9*WIDE/r),n=40;
  for(let i=-n;i<=n;i++){
    const t=i/n,x=reach*t*Math.abs(t),step=reach*(Math.abs(t)+.5/n)*2/n,d=2*r*Math.sin(Math.abs(x)/2)/WIDE,light=Math.max(0,Math.cos(at+x));
    for(const [v,...share] of PROFILE){const g=Math.exp(-d*d/(2*v))/(2*Math.PI*v)*step;for(let k=0;k<3;k++){all[k]+=g*share[k];sum[k]+=g*share[k]*light}}
  }
  return sum.map((v,k)=>v/all[k]);
}
/** The same for all curvatures: across is the cosine, up is sqrt(3 mm / radius). */
function table(){
  const w=64,h=16,a=new Uint16Array(4*w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const bend=j/(h-1),c=scattered(i/(w-1)*2-1,bend>0?3/bend**2:1e9),o=4*(j*w+i);
    for(let k=0;k<3;k++)a[o+k]=DataUtils.toHalfFloat(c[k]);a[o+3]=DataUtils.toHalfFloat(1);
  }
  const t=new DataTexture(a,w,h,RGBAFormat,HalfFloatType);t.magFilter=t.minFilter=LinearFilter;t.needsUpdate=true;return t;
}
const uniforms={slScatter:{value:null},slRelief:{value:null}};
function pictures(){
  if(uniforms.slScatter.value)return;
  uniforms.slScatter.value=table();
  const t=uniforms.slRelief.value=typeof document==='undefined'?new Texture():new TextureLoader().load('/generated/people/skin-relief.png');
  t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=8;
}

const functions=/* glsl */`
  varying vec3 vSkinRest;
  #ifdef SKIN_SKY
    varying float vSkinBend;varying vec4 vSkinSky;
  #endif
  uniform sampler2D slScatter,slRelief;
  float slBare,slThin,slBend,slLimb,slOil,slOpen,slWet;
  vec3 slSoft,slRaw,slPen,slThru;
  vec2 slX,slY,slRep;
  float slHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float slNoise(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(slHash(i),slHash(i+vec3(1,0,0)),f.x),mix(slHash(i+vec3(0,1,0)),slHash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(slHash(i+vec3(0,0,1)),slHash(i+vec3(1,0,1)),f.x),mix(slHash(i+vec3(0,1,1)),slHash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  vec4 slMark(vec2 uv,float k){return textureGrad(slRelief,uv*slRep*k,slX*slRep*k,slY*slRep*k);}
`;
// Runs once for each lamp and for the sun.
const direct=/* glsl */`
  float slLobe(float r,float nl,float nv,float nh){float a=max(r*r,.003);return D_GGX(a,nh)*V_GGX_SmithCorrelated(a,nl,nv);}
  void RE_Direct_Skin(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
    if(slBare<.02){RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);return;}
    vec3 l=directLight.direction;
    float fine=dot(geometryNormal,l),soft=dot(slSoft,l);
    // Red has travelled farthest under the skin and no longer knows its pores.
    vec3 at=mix(vec3(fine),vec3(soft),max(vec3(.80,.45,.25),slWet))*.5+.5;
    vec3 lit=vec3(texture2D(slScatter,vec2(at.r,slBend)).r,texture2D(slScatter,vec2(at.g,slBend)).g,texture2D(slScatter,vec2(at.b,slBend)).b);
    lit=mix(vec3(max(fine,0.)),lit,slBare);
    vec3 body=material.diffuseContribution*RECIPROCAL_PI;
    reflectedLight.directDiffuse+=directLight.color*slPen*lit*body;
    // An ear or a nostril with the light behind it.
    reflectedLight.directDiffuse+=slRaw*body*slBare*vec3(1.05,.20,.085)*smoothstep(-.25,.95,-soft);
    // Two sheens: the skin itself, and a thinner film of oil over it.
    float nl=saturate(fine),nv=saturate(dot(geometryNormal,geometryViewDir))+.001;
    vec3 h=normalize(l+geometryViewDir);
    float nh=saturate(dot(geometryNormal,h)),vh=saturate(dot(geometryViewDir,h)),r=material.roughness;
    float sheen=.74*slLobe(min(1.,r*1.12),nl,nv,nh)+.26*slLobe(r*.60,nl,nv,nh);
    reflectedLight.directSpecular+=directLight.color*slPen.b*nl*sheen*F_Schlick(material.specularColor,material.specularF90,vh);
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Skin
`;

/**
 * Call last in a material's onBeforeCompile. The material needs a map.
 * bare: a GLSL float, 1 on skin, 0 on painted hair or cloth.
 * thin: 1 where light comes through, as at the ears, nostrils and lids.
 * more.rep: how often the relief repeats over one unit of the map, a GLSL vec2.
 * more.limb: 1 for the furrowed skin of arms and legs, 0 for the pores of a face.
 * more.oil: 0 dry to 1 greasy. more.freckle: 0 none to 1 many.
 * more.lines: metres of relief in the light and dark of the photographed map; more.photo reads it at uv, if it is not the map.
 * more.depth: how deep the relief is, 1 unless asked.
 * more.wide: where the broad patches of blood and oil lie, in widths of the relief picture; along the map unless asked.
 * more.graze: how strongly it shines when seen flat, .55 unless asked.
 * more.wet: 1 on the ball of an eye, which has no pores and its own polish (eyes.js).
 * more.sky: the geometry has "sky" (xyz: the open way, w: how open) and "bend". more.turn and more.open: vertex GLSL in their place.
 */
export function skinLight(shader,bare='1.',thin='0.',more={}){
  pictures();Object.assign(shader.uniforms??={},uniforms);
  const begin=ShaderChunk.lights_fragment_begin,sunAt=begin.indexOf('getDirectionalLightInfo('),at=begin.indexOf('RE_Direct(',sunAt),lampAt=begin.indexOf('RE_Direct(',begin.indexOf('getPointLightInfo('));
  if(sunAt<0||at<0||lampAt<0)throw Error('Missing Three light hooks');
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec3 vSkinRest;'+(more.sky?'\n#define SKIN_SKY\nattribute vec4 sky;attribute float bend;varying float vSkinBend;varying vec4 vSkinSky;':''))
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSkinRest=position;'+(more.sky?`vSkinBend=bend;vSkinSky=vec4(normalMatrix*${more.turn??'sky.xyz'},${more.open??'sky.w'});`:''));
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\n'+(more.sky?'#define SKIN_SKY\n':'')+functions)
    .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+direct)
    .replace('#include <color_fragment>',`#include <color_fragment>
      slWet=${more.wet??'0.'};slBare=clamp(${bare},0.,1.);slThin=clamp(${thin},0.,1.);slOpen=1.;slBend=.27;slRaw=vec3(0.);slPen=vec3(1.);slThru=vec3(slThin);
      #ifdef SKIN_SKY
        slBend=vSkinBend;slOpen=vSkinSky.w;
      #endif
      slX=dFdx(vMapUv);slY=dFdy(vMapUv);
      // One picture of the relief covers 48 mm. Unasked, a body's map holds three times the metres of a head's.
      float slWidth=length(dFdx(vSkinRest))+length(dFdy(vSkinRest));bool slBody=slWidth>1.12*(length(slX)+length(slY));
      slRep=${more.rep??'vec2(slBody?38.:12.6)'};slLimb=${more.limb??'(slBody?1.:0.)'};
      vec2 slWide=${more.wide??'vMapUv*slRep'}/slRep;vec4 slBlot=slMark(slWide,.19),slSpot=slMark(slWide,.5);
      // Blood shows unevenly: warmer patches a few centimetres across.
      float slWarm=2.*slBlot.b-1.,slGrain=slBlot.g-.6;
      slOil=clamp(${more.oil??'.34'}+.22*(slSpot.b-.5),0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.+.07*slWarm,1.-.055*slWarm,1.-.07*slWarm)*(1.+.12*slGrain),slBare);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.47,.38),clamp((1.-slSpot.a)*1.33*(${more.freckle??'0.'}),0.,1.)*slBare);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      slSoft=normal;
      if(slBare>.02){
        float slNear=slBare*(1.-slWet)*(1.-smoothstep(.0010,.0036,.5*slWidth));
        if(slNear>0.&&length(slX)+length(slY)<.03){
          #define slHigh(uv) (dot(slMark(uv,1.).rg,vec2(1.-slLimb,slLimb))*.00026*${more.depth??'1.'}${more.lines?`+dot(${more.photo??'textureGrad(map,uv,slX,slY).rgb'},vec3(.3,.6,.1))*${more.lines}`:''})
          float h=slHigh(vMapUv),hx=slHigh(vMapUv+slX)-h,hy=slHigh(vMapUv+slY)-h;
          vec3 A=dFdx(-vViewPosition),B=dFdy(-vViewPosition),R=cross(B,normal),Q=cross(normal,A);
          float D=dot(A,R);
          normal=normalize(abs(D)*normal-sign(D)*slNear*(hx*R+hy*Q));
        }
      }`)
    .replace('#include <lights_physical_fragment>',`
      // Forehead and nose are oilier than cheek and neck.
      roughnessFactor=mix(roughnessFactor,mix(.66,.37,slOil),slBare*(1.-slWet));
      #include <lights_physical_fragment>
      material.specularColor*=mix(1.,.72,slBare);
      material.specularColorBlended*=mix(1.,.72,slBare);
      // Seen flat, rough skin shades its own sheen.
      material.specularF90*=mix(1.,${more.graze??'.55'},slBare*(1.-slWet));`)
    .replace('#include <lights_fragment_begin>',begin.slice(0,lampAt)+'slRaw=directLight.color*slThru;slThru=vec3(slThin);\n\t\t'+begin.slice(lampAt,at)+'slRaw=directLight.color*slThru;slThru=vec3(slThin);\n\t\t'+begin.slice(at))
    .replace('#include <lights_fragment_end>',`
      vec3 slKeep=normal;
      #ifdef SKIN_SKY
        normal=normalize(mix(normal,normalize(vSkinSky.xyz),.55*slBare));
      #endif
      #include <lights_fragment_end>
      normal=slKeep;
      if(slBare>0.){
        // Light that finds its way into a hollow has met skin before, and is redder for it.
        vec3 c=clamp(diffuseColor.rgb,0.,1.),open=vec3(slOpen);
        vec3 deep=max(open,((open*(2.0404*c-.3324)-4.7951*c+.6417)*open+2.7552*c+.6903)*open);
        vec3 slKeepLight=reflectedLight.indirectDiffuse;
        reflectedLight.indirectDiffuse*=mix(vec3(1.),deep*(vec3(1.08,1.09,.97)+vec3(.30,.02,0.)*slThin),slBare);
        // Sunlit ground and one's own clothes light a face from below and in front, most where it looks down.
        float slUp=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.58,1.62,1.68)+vec3(.52,.42,.28)*smoothstep(.55,-.75,slUp),slBare);
        // The mirrored sky knows no awning and no wall: the sheen takes the colour of the light that does arrive.
        vec3 round_=slKeepLight/max(material.diffuseContribution,vec3(.004));const vec3 eyeSees=vec3(.2126,.7152,.0722);
        reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,round_*dot(reflectedLight.indirectSpecular,eyeSees)/max(dot(round_,eyeSees),1e-4),.75*slBare*(1.-slWet));
        float seen=saturate(dot(normal,geometryViewDir));
        reflectedLight.indirectSpecular*=mix(1.,saturate(pow(seen+slOpen,exp2(-16.*material.roughness-1.))-1.+slOpen),slBare);
      }`);
}
