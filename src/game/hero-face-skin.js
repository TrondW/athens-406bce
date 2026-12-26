// The skin of Lykos' face: one shader for this one head and its three pictures (pipeline/bake_hero_face.py). It keeps the
// rules of src/living/skin-light.js, so that neck and breast meet the old skin without a seam, and adds what a face
// needs that is looked at from half a metre: pores, lines and lip folds out of a height made for this head; two
// sheens, one of the skin and one of the oil or moisture on it, both by region; light through ear, nostril and lid by how thin
// they are, and only where the sun reaches; the edge of a shadow warm, because red light goes on under the skin.
//
//   faceSkin(shader, {relief, fields, hair, near, shut})   in onBeforeCompile of a MeshStandardMaterial with map and vertex colours
//       relief, fields   the pictures; hair {value: Color}: his hair, for the scalp; near {value: 1 | 0}: 0 leaves out what
//                        one cannot see from nine metres (pores, second sheen, light through the ear);
//                        shut {value: Vector3}: how far his left and right eye are closed and his jaw is open; quick {value: 1 | 0}: his lids moved since the last picture
// The geometry has "lid" (hero-head-data.js, lidLines: millimetres above the lash line of the shut eye, and where along it), "mark" (hair; socket of the eye, or inside the mouth the tongue; outer skin, falling to 0 behind the lips; lip or crown of a tooth), "sky" (w: how open, x: with the eye shut or the lips apart, y: the fold of the lid, z: the edge of the lid), "bend" (hero-head.js: marked).
//
// Light under the skin: Penner, "Pre-Integrated Skin Shading" (GPU Pro 2, 2011), the table of skin-light.js. Light
// through thin parts after Barré-Brisebois and Bouchard, "Approximating Translucency" (GDC 2011).
import {ShaderChunk,Vector3} from 'three';
import {skinLight} from '../living/skin-light.js';
import {LAMPS,lampUniforms} from '../core/night-lights.js';
import {HAIR,FRESH} from '../core/gl-own-normal.js';

/** Black to white of the height picture, metres (HIGH in bake_hero_face.py, twice). */
export const RELIEF=.00032;
/**
 * The light from round about, as his skin takes it. In high sun the streets throw it back with two fifths as much blue as
 * red; whatever of him looks away from the sun turned orange in it, the neck under the jaw most: .56/.29 (green and blue
 * over red, sRGB) where the owner's pictures have .64/.43 and his bare skin has .62/.39 (reports/hero10/face-r5.md).
 * Head and body (hero-skin.js) take it the same way, or the neck would show its seam; so with light in hollows (HOLLOW) and from below (BELOW). Neutral and blue light stays as it is.
 */
export const HOLLOW='vec3(1.07,1.08,1.01)',BELOW='vec3(.48,.43,.37)';
export const paleGround='vec3 paleGround(vec3 q){return mix(q,vec3(dot(q,vec3(.2126,.7152,.0722))),.88*smoothstep(.04,.36,1.-q.b/max(q.r,1e-4)));}';
let table=null;
/** The table of scattered light is made once for everybody. */
function scatter(){
  if(!table){const s={uniforms:{},vertexShader:'',fragmentShader:''};skinLight(s);table=s.uniforms.slScatter}
  return table;
}

const functions=/* glsl */`
  varying vec3 vSkinRest,vLid;varying vec4 vMark,vSkinSky;varying float vSkinBend,vSkinFold;float fLid=0.,fLash=0.;
  ${paleGround}
  float fThroat=0.;
  /** Which way it looks round him stays; how far up or down it looks is evened out. */
  vec3 fLevel(vec3 n,float much){vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;return normalize(n+up*(.16-dot(n,up))*much);}
  uniform sampler2D slScatter,faceRelief,faceFields;uniform vec3 hairTint;uniform float faceNear,faceQuick;
  #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
    varying float vThruZ;
  #endif
  float hairCover,fBare,fThin,fOpen,fOil,fLip,fSmall,fShine=1.,fShy=1.,fBowl=0.,fDoor=.3,fTooth=0.,fTongue=0.,fSeam=1.;varying vec3 vFaceWay;
  vec3 fSoft,fRaw;
  float fHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float fNoise(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(fHash(i),fHash(i+vec3(1,0,0)),f.x),mix(fHash(i+vec3(0,1,0)),fHash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(fHash(i+vec3(0,0,1)),fHash(i+vec3(1,0,1)),f.x),mix(fHash(i+vec3(0,1,1)),fHash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  /** Half in shadow: blue and green are gone first, red comes round from the lit side. */
  vec3 fEdge(float s){return mix(vec3(s),vec3(s+.62*(sqrt(s)-s)*(1.-.4*s),s*(.96+.04*s),s*(.84+.16*s)),fBare);}
`;
const direct=/* glsl */`
  float fLobe(float r,float nl,float nv,float nh){float a=max(r*r,.0025);return D_GGX(a,nh)*V_GGX_SmithCorrelated(a,nl,nv);}
  void RE_Direct_Face(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
    // Between the lips and behind them the sun comes only as far as they are open: the map of shadows is too coarse to know it, and a point of light in a closed mouth is a white chip. From behind his head none comes in.
    IncidentLight inner=directLight;inner.color*=fSeam*mix(fDoor*(.25+.75*vSkinSky.w)*smoothstep(-.10,.35,dot(directLight.direction,vFaceWay)),1.,vMark.z);
    if(fBare<.02){RE_Direct_Physical(inner,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);return;}
    vec3 l=directLight.direction;
    // Light from behind him never comes round to the nose; the map of shadows is too coarse there and left a white point on its wing.
    inner.color*=1.-smoothstep(.098,.106,vSkinRest.z)*smoothstep(-.12,-.34,dot(l,vFaceWay));
    float fine=dot(geometryNormal,l),soft=dot(fSoft,l);
    vec3 at=mix(vec3(fine),vec3(soft),vec3(.80,.45,.25))*.5+.5;
    vec3 lit=vec3(texture2D(slScatter,vec2(at.r,vSkinBend)).r,texture2D(slScatter,vec2(at.g,vSkinBend)).g,texture2D(slScatter,vec2(at.b,vSkinBend)).b);
    lit=mix(vec3(max(fine,0.)),lit,fBare);
    vec3 body=material.diffuseContribution*RECIPROCAL_PI;
    // Light from behind him: the bowl of the ear stands between it and all that lies before the bowl, finer than the map of shadows can tell.
    float shy=fShy*(1.-fBowl*smoothstep(.05,-.35,dot(l,vFaceWay)));
    float nl=saturate(fine),nv=saturate(dot(geometryNormal,geometryViewDir))+.001;
    reflectedLight.directDiffuse+=inner.color*lit*body*mix(1.,fSmall,.4)*shy; // the hollows of an ear see the sun through a narrow gap
    if(faceNear>.5){
      // Through ear, nostril and lid: more of it the more one looks towards the light.
      float back=smoothstep(-.35,.9,-soft)+.8*pow(saturate(dot(geometryViewDir,-normalize(l+fSoft*.35))),5.);
      reflectedLight.directDiffuse+=fRaw*body*fBare*fThin*back*vec3(1.12,.21,.075);
      // The down of a cheek catches light that comes from the side.
      reflectedLight.directDiffuse+=inner.color*body*fBare*(1.-fLip)*.16*pow(1.-nv,3.)*saturate(soft*.8+.35);
    }
    vec3 h=normalize(l+geometryViewDir);
    float nh=saturate(dot(geometryNormal,h)),vh=saturate(dot(geometryViewDir,h)),r=material.roughness;
    float wet=mix(.16,.46,fOil),sheen=(1.-wet)*1.25*fLobe(min(1.,r*1.18),nl,nv,nh);
    sheen+=1.2*wet*fLobe(r*mix(.60,.44,fLip),nl,nv,nh);
    reflectedLight.directSpecular+=inner.color*nl*sheen*(1.+.55*smoothstep(.45,.85,fOil))*fSmall*fShine*shy*mix(1.,.55,vMark.y)*F_Schlick(material.specularColor,material.specularF90,vh);
  }
  vec3 fLamps(vec3 grain,vec3 view,const in PhysicalMaterial material){
    vec3 sum=vec3(0.);
    for(int i=0;i<3;i++){
      if(i>=lampCount)break;
      Fire f=fireAt(i,-vViewPosition);float soft=dot(fSoft,f.way);vec3 n=normalize(mix(fSoft,grain,smoothstep(.02,.38,soft)));float nl=saturate(dot(n,f.way)),nv=saturate(dot(n,view))+.001;vec3 h=normalize(f.way+view); // where a lamp only grazes the skin its pores would be grit: there the smooth skin counts
      float nh=saturate(dot(n,h)),r=material.roughness,wet=mix(.16,.46,fOil);
      vec3 add=vec3(nl*fSmall*mix(1.,fShine,.45)*((1.-wet)*1.25*fLobe(min(1.,r*1.18),nl,nv,nh)+1.2*wet*fLobe(max(.24,r*mix(.60,.44,fLip)),nl,nv,nh)))*F_Schlick(material.specularColor,material.specularF90,saturate(dot(view,h)));
      float red=texture2D(slScatter,vec2(soft*.5+.5,vSkinBend)).r,back=smoothstep(-.35,.9,-soft)+.8*pow(saturate(dot(view,-normalize(f.way+fSoft*.35))),5.);
      add+=material.diffuseContribution*RECIPROCAL_PI*(max(red-(.10+.90*max(soft,0.)),0.)*vec3(1.,.22,.10)+fThin*back*vec3(1.12,.21,.075));
      sum+=min(add,vec3(4.))*fBare*f.colour*f.under;
    }
    return sum;
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Face
`;

/**
 * The lamps and fires of the night (src/core/night-lights.js) light the finished picture in a later pass, which knows neither oil nor blood. What it cannot do is laid under it here,
 * divided by what it will be multiplied with: the lamp's mirror on oily skin or a wet eye, the red beyond the edge of the light, the glow of an ear. The three
 * nearest fires count. For any shader with fLamps() behind lights_physical_pars_fragment.
 */
export const lampsBelow=/* glsl */`
  uniform int lampCount;uniform float lampEase;uniform vec4 lampAt[${LAMPS}];uniform vec3 lampHue,lampShade;
  struct Fire {vec3 way,colour,under;};
  Fire fireAt(int i,vec3 p){
    vec3 to=lampAt[i].xyz-p;float d2=dot(to,to),k=max(0.,1.-d2/340.)*lampAt[i].w/(d2+.22)*max(0.,1.-d2/340.);
    return Fire(to*inversesqrt(max(d2,1e-4)),lampHue*k*3.4*PI,1./(1.+lampHue*k*3.4/max(lampShade,vec3(.02))));
  }
`;
/**
 * A lamp half a metre from his cheek is four times as strong as at arm's length. The picture has one opening for the whole night and a face in it was a pale yellow patch, stubble and pores gone. What stands so near
 * a flame is given back less of its light, all of it alike, so that the shape stays as it is: v is how strong the lamps are at his head (hairLamps in hero-hair-light.js). Up to KNEE nothing changes; the kiln
 * in the street at three metres is below it. Skin, eyes and hair take the same share.
 */
const KNEE=.16,ROOM_ABOVE=.08;
export const easeOf=v=>v<=KNEE?1:(KNEE+ROOM_ABOVE*(1-Math.exp((KNEE-v)/ROOM_ABOVE)))/v;
export const lampEase={value:1};
export const lampValues=()=>({lampEase,lampCount:lampUniforms.lampCount,lampAt:lampUniforms.lampAt,lampHue:lampUniforms.lampHue,lampShade:lampUniforms.lampShade});

/**
 * Does the sun reach his cheek, though not the socket above it? The map of shadows is asked once more, a hand's breadth before the face and a little lower. For eyes and the skin round them:
 * from there comes most of the light that one sees his eyes by at noon.
 */
export const sunAhead={
  declare:`
    #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
      varying vec4 vSunAhead;
    #endif`,
  write:`
    #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
      // In the fourth place, always one for a sun, stands how far the cheek is turned to it: with the sun in his back the air before his face is bright, his cheek is not.
      {mat4 m=directionalShadowMatrix[0];vec3 out_=normalize(mat3(modelMatrix)*vec3(skinMatrix[2]));vSunAhead=vec4((m*(worldPosition+vec4(.055*out_-vec3(0.,.035,0.),0.))).xyz,
        clamp(-1.7*dot(normalize(vec3(m[0][2],m[1][2],m[2][2])),normalize(out_+vec3(0.,.25,0.))),0.,1.));}
    #endif`,
  read:`
    #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
      varying vec4 vSunAhead;
      float sunOnCheek(vec4 at){DirectionalLightShadow s=directionalLightShadows[0];return at.w<=0.?0.:at.w*getShadow(directionalShadowMap[0],s.shadowMapSize,s.shadowIntensity,s.shadowBias,s.shadowRadius,vec4(at.xyz,1.));}
    #endif`};

/** Three's own loop over the lights, with the shadow's edge warmed and the bare light kept for the thin places. */
function lights(){
  let s=ShaderChunk.lights_fragment_begin;const was=s;
  s=s.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getPointShadow\([^;]*\)) : 1\.0;/,'fRaw=directLight.color;directLight.color*=(directLight.visible&&receiveShadow)?fEdge($1):vec3(1.);');
  s=s.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap[^;]*\)) : 1\.0;/,(_,call)=>`fRaw=vec3(0.);
      if(faceNear>.5&&fThin*fBare>.0&&dot(fSoft,directLight.direction)<.35)fRaw=directLight.color*(receiveShadow?smoothstep(.0,1.,${call.replace('vDirectionalShadowCoord[ i ]','vDirectionalShadowCoord[ i ]-vec4(0.,0.,vThruZ,0.)').replace('directionalLightShadow.shadowRadius','11.*directionalLightShadow.shadowRadius')}):1.); // wide and soft: light that has wandered through flesh knows no sharp edge
      directLight.color*=(directLight.visible&&receiveShadow)?fEdge(${call.replace('directionalLightShadow.shadowRadius','(1.8+1.6*vMark.y)*directionalLightShadow.shadowRadius')}):vec3(1.); // in the socket the edge is wide`);
  if(s===was||!s.includes('vThruZ'))throw Error('Missing Three shadow hooks');
  return s;
}

export function faceSkin(shader,{relief,fields,hair,near,shut={value:new Vector3()},quick={value:0}}){
  Object.assign(shader.uniforms,{slScatter:scatter(),faceRelief:{value:relief},faceFields:{value:fields},hairTint:hair,faceNear:near,faceShut:shut,faceQuick:quick},lampValues());
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>',`#include <common>
      uniform vec3 faceShut;attribute vec4 mark,sky;attribute float bend;attribute vec2 lid;varying vec3 vSkinRest,vLid;varying vec4 vMark,vSkinSky;varying float vSkinBend,vSkinFold;varying vec3 vFaceWay;
      #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
        varying float vThruZ;
      #endif`+sunAhead.declare)
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSkinRest=position;vMark=mark;vSkinBend=bend;float lidShut=mark.w>.3?faceShut.z:position.x>0.?faceShut.x:faceShut.y;vSkinFold=mark.w>.3||mark.z<.5?0.:sky.y*(1.-lidShut)-sky.z*lidShut;vLid=vec3(lid,mark.w>.3?0.:lidShut);vSkinSky=vec4(normalMatrix*objectNormal,mix(sky.w,sky.x,lidShut));')
    .replace('#include <project_vertex>','#include <project_vertex>\nvFaceWay=normalize(mat3(modelViewMatrix)*vec3(skinMatrix[2]));')
    .replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
      #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
        {mat4 m=directionalShadowMatrix[0];vThruZ=.022*length(vec3(m[0][2],m[1][2],m[2][2]));} // 22 mm nearer to the sun: out of an ear, not out of a head
      #endif`+sunAhead.write);
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\n'+functions)
    .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+lampsBelow+direct)
    .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+sunAhead.read)
    .replace('#include <color_fragment>',`#include <color_fragment>
      // Under the hair the scalp is dark, with a ragged edge.
      hairCover=vMark.x>.02?.86*smoothstep(.30,1.02,vMark.x+.55*(fNoise(vSkinRest*vec3(1300.,330.,1300.))-.5))*(1.-.75*smoothstep(.088,.100,vSkinRest.z)):0.;
      // Before the ear it runs out into the stubble; cut off there, it was a square tongue on his cheek.
      hairCover*=mix(1.,smoothstep(1.650,1.682,vSkinRest.y+.012*(fNoise(vSkinRest*vec3(900.,260.,900.))-.5)),smoothstep(.048,.056,abs(vSkinRest.x))*smoothstep(.008,.016,vSkinRest.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,hairTint*.55,hairCover);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.48,.44),max(vSkinFold,0.));
      if(vLid.z>.01&&abs(vLid.x)<20.&&abs(vLid.y)<1.3){
        // A shut lid: the lashes stand in one dark line from corner to corner, never thinner than a point of the picture; above it lies the thinnest skin he
        // has, hardly redder than the cheek; and it ends in the one soft fold it was tucked into. That fold runs out before the corners: drawn as far as the lashes it was the rim of a coin on his eye.
        float over=vLid.x,to=vLid.y,fine_=max(fwidth(over),.05),half_=max(.48,.95*fine_)*(1.-.40*smoothstep(.45,1.,abs(to))),top_=9.-6.2*to*to;
        fLash=smoothstep(.30,.80,vLid.z)*(1.-smoothstep(.75*half_,1.75*half_,abs(over+.12)))*(1.-smoothstep(.84,1.02,abs(to)));
        fLid=vLid.z*smoothstep(-.3,.7,over)*(1.-smoothstep(top_-3.5,top_+2.,over))*(1.-smoothstep(.82,1.08,abs(to)));
        float wide_=max(1.15,1.1*fine_),fold_=1.15/wide_*exp(-pow2((over-top_)/wide_))*smoothstep(.92,.35,abs(to-.06));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.985,.915,.885)*(.96+.08*fNoise(vec3(to*9.,over*.55,2.))),fLid);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.47,.41),clamp(fold_,0.,1.)*vLid.z*.55);
      }
      if(vMark.z<.999){
        // Behind the lips: red flesh, a tongue that is rough and paler along the middle, ivory teeth, yellower towards the gum and a little grey at the edge.
        fDoor=.3;fTooth=vMark.z<.002?vMark.w:0.;fTongue=(1.-vMark.z)*vMark.y;
        float rough_=fNoise(vSkinRest*vec3(2100.,2100.,1500.));vec3 inside_=mix(vec3(.300,.082,.066),vec3(.290,.102,.084)*(.80+.36*rough_),fTongue);
        inside_=mix(inside_,vec3(.60,.515,.385)*(.94+.12*fNoise(vSkinRest*vec3(130.,30.,130.))),fTooth);
        diffuseColor.rgb=mix(inside_,diffuseColor.rgb,vMark.z*vMark.z);
      }
      vec3 fField=texture2D(faceFields,vMapUv).rgb;
      fBare=vMark.z*(1.-hairCover);fOil=fField.r*mix(1.,.62,vMark.y)*mix(1.,.45,smoothstep(.15,.50,fField.g)*(1.-vMark.y));float fEar=smoothstep(.052,.064,abs(vSkinRest.x));fThin=max(0.,mix(.07*fField.g,1.05*fField.g*fField.g,fEar)-.03); // an ear glows, the wing of a nose only a little; round the eye and on the ear lies no oil
     // What the bake knows of small hollows it drew over collarbones and throat pit as soft dark strokes, and two scratches beside each other on the breastbone: there only a trace of it counts.
     fSmall=mix(1.,mix(fField.b,1.,.86*smoothstep(1.555,1.520,vSkinRest.y)*smoothstep(-.02,.03,vSkinRest.z)),vMark.z);fShy=mix(1.,smoothstep(.02,.40,fField.b),fEar*fBare);
      fBowl=fBare*smoothstep(.0655,.0700,abs(vSkinRest.x))*smoothstep(.008,.014,vSkinRest.z)*smoothstep(1.632,1.640,vSkinRest.y)*smoothstep(1.700,1.692,vSkinRest.y);
      fLip=vMark.w*vMark.z;fOpen=vSkinSky.w*mix(1.,fSmall,.6);fSeam=mix(1.,smoothstep(.10,.62,vSkinSky.w),smoothstep(.2,.7,fLip)); // where the lips meet no sun gets in, and nothing shines`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(.34,.22,fTooth),mix(.70,.335,fOil),vMark.z),1.,hairCover);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // The ball bulges through a shut lid, but not as if it lay bare: skin and fat even it out.
      if(fLid>0.)normal=normalize(mix(normal,normalize(vFaceWay),.72*fLid));
      // Over collarbones and throat pit the skin is drawn across from bone to bone. As deep as the bones lie, every hollow that looks at the ground was a dark smear under a light from above.
      fThroat=vMark.z*smoothstep(-.005,.035,vSkinRest.z)*smoothstep(1.530,1.490,vSkinRest.y)*smoothstep(1.420,1.440,vSkinRest.y);
      normal=fLevel(normal,.34*fThroat); // without a branch: at its edge the sun drew a thin dark line across the skin
      fSoft=normal;
      if(faceNear>.5&&fBare>.02){
        vec2 X=dFdx(vMapUv),Y=dFdy(vMapUv);float wide=.5*(length(dFdx(vSkinRest))+length(dFdy(vSkinRest)));
        // Nearer than the picture is fine, the steps stay a point of the picture wide.
        float kx=max(1.,1.2/(2048.*length(X)+1e-6)),ky=max(1.,1.2/(2048.*length(Y)+1e-6)),shown=1.-smoothstep(.0011,.0034,wide),far_=smoothstep(.00012,.00030,wide),deep=fBare*shown*mix(.62,.94,far_)*${RELIEF.toFixed(6)}; // near, every swelling is seen by itself and needs less
        // What is too small to be drawn from here still spreads the light: the sheen grows wider and duller as the pores go.
        roughnessFactor=mix(roughnessFactor,pow(pow(roughnessFactor,4.)+.034*(1.-fLip),.25),(1.-shown)*fBare);
        if(deep>0.&&length(X)+length(Y)<.03){
          float h=textureGrad(faceRelief,vMapUv,X,Y).r,hx=(textureGrad(faceRelief,vMapUv+X*kx,X,Y).r-h)*deep/kx,hy=(textureGrad(faceRelief,vMapUv+Y*ky,X,Y).r-h)*deep/ky;
          vec3 A=dFdx(-vViewPosition),B=dFdy(-vViewPosition),R=cross(B,normal),Q=cross(normal,A);float D=dot(A,R);
          normal=normalize(abs(D)*normal-sign(D)*(hx*R+hy*Q));
          // No light mirrors out of the ground of a pore, and most of it from the small swellings: so the sheen is broken, where a smooth one would be plastic. From afar h is .5 and this is 1. It takes away more than it adds: glints would be sweat.
          fSmall*=mix(1.,smoothstep(.12,.50,h),.55*min(1.,deep/${RELIEF.toFixed(6)}));fShine=mix(1.,min(1.12,1.76*smoothstep(.26,.70,h)),mix(.24,.66,far_)*shown*fBare*smoothstep(.12,.70,dot(fSoft,normalize(vViewPosition)))*smoothstep(1.50,1.58,vSkinRest.y)); // seen flat it would look like scales, and down the neck like cracks
        }
      }`)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.specularColor*=mix(1.,.72,fBare)*(1.-hairCover);material.specularColorBlended*=mix(1.,.72,fBare)*(1.-hairCover);
      material.specularF90*=mix(1.,.55,fBare);`)
    .replace('#include <lights_fragment_begin>',lights())
    .replace('#include <lights_fragment_end>',`
      vec3 fKeep=normal;normal=normalize(mix(normal,normalize(vSkinSky.xyz),.45*fBare));normal=fLevel(normal,.60*fThroat);
      #include <lights_fragment_end>
      normal=fKeep;
      // The light of the street is felt out with a few looks, other ones in every point (porch-light.js); on skin that reads as a weave.
      // Four neighbours together know four times as much.
      vec3 fGather=reflectedLight.indirectDiffuse/max(material.diffuseContribution,vec3(.004));vec2 fCorner=.5-mod(floor(gl_FragCoord.xy),2.);
      fGather+=fCorner.x*dFdx(fGather);fGather+=fCorner.y*dFdy(fGather);fGather=mix(fGather,paleGround(max(fGather,vec3(0.))),fBare);reflectedLight.indirectDiffuse=max(fGather,vec3(0.))*material.diffuseContribution;
      vec3 fMouth=vec3(0.),fWet=vec3(0.);
      if(vMark.z<.999){
        // What finds its way in comes from the front and a little from above, has met lips and cheeks before, and is redder the deeper it goes: a dark red at the end, never black.
        vec3 up_=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,mouthWay=normalize(vFaceWay+.35*up_),in_=max(fGather,vec3(0.))*1.55;
        #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
          in_+=directionalLights[0].color*sunOnCheek(vSunAhead)*vec3(.150,.118,.098);
        #endif
        float turned=dot(normal,mouthWay),wide=lampCount>0?pow(fDoor,1.2):fDoor;
        vec3 light_=in_*mix(vec3(1.),vec3(1.18,.98,.86),fTooth)*max(wide*mix(mix(vec3(1.30,.70,.58),vec3(1.42,.98,.80),fTooth),vec3(1.),sqrt(wide)),(lampCount>0?vec3(.26,.115,.095):vec3(.42,.17,.14))*mix(1.,.34,fTooth))*(.26+.74*pow(clamp(.5+.5*turned,0.,1.),1.6))*mix(1.,.30+.70*vSkinSky.w,fTooth);
        if(lampCount>0&&vMark.z<.85){
          // By lamplight all that lies behind the lips is lit here and not by the later pass (it is marked as hair, gl-own-normal.js): that one knows no lips, and the slopes it reads out of the depth of
          // a tooth at the corner of the mouth were black and golden splinters.
          vec3 fires=vec3(0.);float all=0.;
          for(int i=0;i<4;i++){if(i>=lampCount)break;vec3 to=lampAt[i].xyz+vViewPosition;float d2=dot(to,to),k=max(0.,1.-d2/340.);k*=k*lampAt[i].w/(d2+.22);all+=k;to*=inversesqrt(max(d2,1e-4));fires+=lampHue*k*3.4*(.15+.85*smoothstep(-.35,.80,dot(mouthWay,to)))*(.12+.88*pow2(.5+.5*dot(normal,to)));}
          light_+=fires*mix(wide*mix(.42,.62,fTooth),1.,vMark.z*vMark.z)*(.35+.65*clamp(.5+.5*turned,0.,1.))*mix(vec3(1.,.74,.62),vec3(1.),fTooth);light_/=1.+lampHue*all*.34/max(lampShade,vec3(.02));
        }
        fMouth=light_*material.diffuseContribution;
        // All of it is wet: the opening stands in it as a soft light.
        vec3 r_=reflect(-geometryViewDir,normal);float shine_=smoothstep(.62,.97,dot(r_,normalize(vFaceWay+.55*up_)));
        fWet=in_*wide*shine_*mix(.050,.105,max(fTooth,fTongue*(.45+.8*fNoise(vSkinRest*900.))))*(1.-vMark.z);
        reflectedLight.indirectSpecular*=mix(.10*wide,1.,vMark.z);
      }
      if(faceNear>.5&&fBare>.02&&lampCount>0)reflectedLight.directSpecular+=fLamps(normal,geometryViewDir,material);
      if(fBare>0.){
        // Light that finds its way into a hollow has met skin before, and is redder for it.
        vec3 c=clamp(diffuseColor.rgb,0.,1.),open=vec3(fOpen);
        vec3 deep=max(open,((open*(2.0404*c-.3324)-4.7951*c+.6417)*open+2.7552*c+.6903)*open),fRound=reflectedLight.indirectDiffuse;
        reflectedLight.indirectDiffuse*=mix(vec3(1.),deep*(${HOLLOW}+vec3(.62,.24,.17)*fThin),fBare);
        // Sunlit ground and one's own clothes light a face from below and in front, most where it looks down.
        float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.58,1.62,1.68)+${BELOW}*smoothstep(.55,-.75,up),fBare);
        #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
          // And the sunlit cheek lights the socket of the eye above it.
          if(faceNear>.5&&vMark.y>.02)reflectedLight.indirectDiffuse+=directionalLights[0].color*sunOnCheek(vSunAhead)*material.diffuseContribution*vMark.y*fSmall*mix(.35,1.,fOpen)*vec3(.104,.082,.066);
        #endif
        // The mirrored sky knows no awning and no wall: the sheen takes the colour of the light that does arrive.
        vec3 round_=fRound/max(material.diffuseContribution,vec3(.004));const vec3 eyeSees=vec3(.2126,.7152,.0722);
        reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,round_*dot(reflectedLight.indirectSpecular,eyeSees)/max(dot(round_,eyeSees),1e-4),.88*fBare);
        float seen=saturate(dot(normal,geometryViewDir));
        reflectedLight.indirectSpecular*=mix(1.,saturate(pow(seen+fOpen,exp2(-16.*material.roughness-1.))-1.+fOpen)*fSmall*mix(1.,fShine,.6),fBare);
        // What the pass of the lamps reads as the way of this skin (gl-own-normal.js): where the nearest one only grazes it, its pores would be grit.
        if(lampCount>0){normal=normalize(mix(normal,mix(fSoft,normal,smoothstep(.10,.60,dot(fSoft,fireAt(0,-vViewPosition).way))),fBare));
          reflectedLight.indirectDiffuse*=mix(1.,smoothstep(-.10,.55,fOpen),fBare);} // and that pass multiplies: a nostril lets no lamp in
      }
      reflectedLight.indirectSpecular*=fSeam;
      float fRim=max(smoothstep(-.30,-1.,vSkinFold),fLash);if(fRim>0.){vec3 rim_=min(mix(vec3(1.),vec3(.26,.18,.15),fRim),mix(vec3(1.),vec3(.13,.095,.085),fLash));reflectedLight.directDiffuse*=rim_*rim_;reflectedLight.indirectDiffuse*=rim_;reflectedLight.directSpecular*=1.-fRim;reflectedLight.indirectSpecular*=1.-fRim;} // the line of a shut lid
      if(vMark.z<.999){reflectedLight.indirectDiffuse=mix(fMouth,reflectedLight.indirectDiffuse,vMark.z);reflectedLight.indirectSpecular+=fWet;}`)
    .replace('#include <opaque_fragment>','outgoingLight*=lampEase;\n#include <opaque_fragment>')
    // Behind the normal that the engine lets every surface hand over (attachOwnNormal): the inside of the mouth by lamplight, and a lid on its way over the eye.
    .replace('#include <dithering_fragment>',`#include <dithering_fragment>
      if(lampCount>0&&vMark.z<.85)gl_FragColor.a=${HAIR.toFixed(1)};
      else if(faceQuick>.5&&abs(vLid.y)<1.2&&vLid.x>-3.&&vLid.x<11.){${FRESH}}`);
}
