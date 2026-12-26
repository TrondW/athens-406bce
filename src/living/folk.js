// The people of the live city. Everyone shares a few meshes. A person is one
// row of numbers in a texture: where they stand, which frame of which movement
// they are in, where they look and what they wear. The graphics card does the
// rest, so a hundred people cost about as many draws as three did before.
//
// Bodies, heads and recordings: Microsoft Rocketbox (MIT). Clothes, hair and
// sandals: pipeline/greek_dress.py, greek_hair.py, greek_kit.py. See
// docs/PEOPLE.md for what is attested and what is invented.
import {at as addressOf} from '../core/address.js';
import {lens,thinVertex,thinFragment,thinFor} from '../game/hero-fade.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {skinLight} from './skin-light.js';
import {loadDress,hairMaterial,strandPicture} from './greek-dress.js';
import {combedPicture} from './hair-light.js';
import {loadCloth,clothUniforms,clothPose,clothSkin,clothNormal,clothYarn,clothLight,restOf,gaitOf,turnOf,swing} from './cloth.js';
import {lighter as lod,lodReady} from './people-lod.js';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';
import {Rig,bake,RUN} from './folk-clips.js';
import {soles,ease} from './folk-feet.js';
import {bodyOf,LIVE,wraps} from './folk-pose.js';
import {goodsMaterial} from '../world/house-fronts.js';
import {props} from './folk-props.js';
import {plumePose} from './helmet.js';
import {declareRole} from '../core/roles.js';
import {NearShade,nearVertex,nearLight} from './near-shade.js';
import {loadLimbs,limbPicture,limbs,stump,overFoot,limbVertex,limbPlace,limbFragment,limbTone,limbNail,cutKeep,forearms,alongForearm} from './limbs.js';
import {crowdEyes} from './eyes.js';
import {HAIR,BEARD,hairMesh,hairShares,hairVertex} from './hair.js';
import {skullField,headcloth,headband} from './headcloth.js';
import {loadKin,kinVertex,kinMaterial,kinHead,kinFar,kinShell,collarTones} from './kin.js';

const base='/external_assets/people-web/';
export const WOMAN_SKIN=[.590,.304,.182];
export const MAX=1024;
const X0=new T.Vector3();
export const COLUMNS=21; // 15 and 16 are the pose of the moment, 17 and 18 the cloth, 19 the head and its hair, 20 the colour and age of what is worn over the rest
/** Garments by the body they were cut for. */
export const GARMENTS={tunic:'men',exomis:'men',himation:'men',peplos:'women',chiton:'women'};
// Worn over them. Their moments stand in the same order as those of the garment beneath: a chlamys goes over a
// tunic, a veil or a woman's mantle over either gown.
// The woven veil and the long mantle (pipeline/cloth) wait: the gown beneath still comes through them.
export const OVER={chlamys:'men'};
// Metres within which people are given a pose of their own.
const REACH=26;
/** Screen pixels per metre at which a person takes the next lighter form. */
export const NEAR=[245,66,25,13];
// A thousand spectators share the budget of a street.
const SHOW=[400,105,72,38];

// A person a few dozen pixels tall. Keeps the vertices and gives up exact edges.
function rough(g,count){
  const p=g.attributes.position,points=new Float32Array(3*p.count),index=Uint32Array.from(g.index.array);
  for(let i=0;i<p.count;i++)points.set([p.getX(i),p.getY(i),p.getZ(i)],3*i);
  const [short]=MeshoptSimplifier.simplifySloppy(index,points,3,null,count*3,1),out=new T.BufferGeometry();
  for(const [k,a] of Object.entries(g.attributes))out.setAttribute(k,a);
  out.setIndex(new T.BufferAttribute(short,1));return out;
}

// ------------------------------------------------------------------ shader
const pose=/* glsl */`
  attribute float slot;
  #ifndef FOLK_HAIR
    attribute vec4 bi,bw;
    attribute vec2 turn;
    #ifdef FOLK_MERGED
      // Hair hanging behind takes the joints of what it lies on (kinFar in kin.js), so here they can change.
      vec4 bi_,bw_;vec2 turn_;
      void ownJoints(){bi_=bi;bw_=bw;turn_=turn;}
      #define bi bi_
      #define bw bw_
      #define turn turn_
    #endif
  #endif
  #ifdef FOLK_PLUME
    attribute float plume;
  #endif
  #ifdef CAST_FACE
    attribute vec3 mBlink,mOpen,mSmile,mRound,mWorry,mKnit;
  #endif
  #ifdef CAST_EYE
    attribute vec3 pivot;
  #endif
  uniform highp sampler2D folkBones,folkData,folkLive;
  #ifdef FOLK_HANG
    uniform vec3 folkAnchor;
  #endif
  varying vec3 vClothA,vClothB,vHair,vSkin,vRestAt;
  varying vec4 vAge; // elder, bearded, share of grey, seed
  varying vec2 vWear; // border pattern, one bare shoulder
  varying vec4 vSoil; // colour of dust or clay, where (1 forearms, 2 all over) + how much
  vec3 fp,fn,ft;
  float sunk; // metres this skin is drawn further from the eye, because the mantle lies over it, or nearer, because it rests on the mantle
  float alive; // the row of a pose solved for this picture, plus one; see folk-pose.js
  vec4 folk(int k){return texelFetch(folkData,ivec2(k,int(slot+.5)),0);}
  mat3x4 boneAt(float row,int b){
    int r=int(row);float f=row-float(r);
    return mat3x4(
      mix(texelFetch(folkBones,ivec2(3*b,r),0),texelFetch(folkBones,ivec2(3*b,r+1),0),f),
      mix(texelFetch(folkBones,ivec2(3*b+1,r),0),texelFetch(folkBones,ivec2(3*b+1,r+1),0),f),
      mix(texelFetch(folkBones,ivec2(3*b+2,r),0),texelFetch(folkBones,ivec2(3*b+2,r+1),0),f));
  }
  mat3x4 liveAt(int b){
    int r=int(alive-.5);
    return mat3x4(texelFetch(folkLive,ivec2(3*b,r),0),texelFetch(folkLive,ivec2(3*b+1,r),0),texelFetch(folkLive,ivec2(3*b+2,r),0));
  }
  mat3x4 boneNow(vec4 act,int b){
    if(alive>.5)return liveAt(b);
    mat3x4 m=boneAt(act.x,b);
    if(act.z>.001)m=m*(1.-act.z)+boneAt(act.y,b)*act.z;
    return m;
  }
  vec3 about(vec3 v,float yaw,float pitch){
    float s=sin(pitch),c=cos(pitch);
    v=vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);
    s=sin(yaw);c=cos(yaw);
    return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);
  }
  #ifdef FOLK_CLOTH
    ${clothPose}
  #endif
  ${hairShares}
  ${kinVertex}
  ${hairVertex}
  void folkPose(){
    vec4 at=folk(0),size=folk(1),act=folk(2),lean=folk(3),wear=folk(9);
    alive=folk(15).x;
    // Undyed wool gives back about six tenths of the light, never nine.
    vClothA=folk(4).rgb;vClothB=folk(5).rgb;vClothA*=1.-.34*smoothstep(.30,.85,vClothA.g);vClothB*=1.-.34*smoothstep(.30,.85,vClothB.g);
    vec4 hair=folk(6),skin=folk(7),face=folk(8);
    // The film curve feeds colour that is there already: brown hair would turn orange.
    vHair=mix(vec3(dot(hair.rgb,vec3(.3,.6,.1))),hair.rgb,.76)*mix(.80,1.,hair.a);
    vSkin=skin.rgb; // folk-wardrobe.js
    vWear=vec2(wear.x,wear.y+.4*folk(5).a);
    #ifdef FOLK_OVER
      vec4 over=folk(20);vClothA=over.rgb*(1.-.34*smoothstep(.30,.85,over.g));vWear=vec2(mod(wear.x+3.,8.),3.+.4*over.a);
    #endif
    vSoil=abs(folk(14));
    vAge=vec4(step(1.5,wear.z),face.w,hair.a,skin.a);
    vec3 p=position,n=normal;
    #ifdef FOLK_KIN
      kinPose(p,n);
    #endif
    #ifdef FOLK_DRIFT
      p+=kinDrift(p-vec3(0.,EYE_Y,EYE_Z));
    #endif
    #ifdef FOLK_MERGED
      ownJoints();if(vid<-1.5)kinFar(p,n);
    #endif
    #ifdef CAST_FACE
      // Lids, jaw, corners of the mouth and brows; see pipeline/build_cast.py.
      vec4 fa=folk(12),fb=folk(13);
      p+=mBlink*(CAST_BLINK*fa.x)+mOpen*(CAST_OPEN*fa.y)+mSmile*(CAST_SMILE*fa.z)+mRound*(CAST_ROUND*fa.w)+mWorry*(CAST_WORRY*fb.x)+mKnit*(CAST_KNIT*fb.y);
    #endif
    #ifdef CAST_EYE
      vec4 fb=folk(13);
      p=pivot+about(p-pivot,fb.z,fb.w);n=about(n,fb.z,fb.w);
    #endif
    #ifdef FOLK_HAIR
      hairPose(p,n,ft);
    #elif defined(USE_TANGENT)
      ft=tangent.xyz;
    #else
      ft=vec3(1.,0.,0.);
    #endif
    #ifdef FOLK_HAIR
      vRestAt=p;
    #else
      vRestAt=position;
    #endif
    #ifdef FOLK_CLOTH
      fb=n;fopen=1.;if(vid>=0.)dressNow(act,lean.x,p,n);
    #endif
    // A mantle lies over the left arm that hangs under it, and under the right forearm that is laid across it, whatever the wearer's build
    // and movement make of the cloth: only the depth of the skin is moved, not its place in the picture.
    sunk=0.;bool nohand=false;
    #if !defined(FOLK_HANG)&&!defined(FOLK_TOOL)&&!defined(FOLK_HAIR)&&(!defined(FOLK_CLOTH)||defined(FOLK_MERGED))
      #ifdef FOLK_MERGED
      if(vid<0.)
      #endif
      {
        float over=folk(11).w,under=floor(over)/99.,upon=fract(over)/.99,along=smoothstep(.17,.22,position.x);
        sunk=.12*under*along-.11*upon*smoothstep(.29,.35,-position.x);
        p-=n*.012*under*along*(1.-smoothstep(.54,.60,position.x));
        // An arm that is folded away in the mantle, hand and all, shrinks to its own middle line and is not drawn; so does every covered
        // arm where only its shadow counts, or an elbow that touches the wool leaves a dark spot on it.
        float gone=under*upon;
        #if defined(FOLK_SHADE)||defined(NEAR_CAST)
          gone=max(gone,under*(1.-smoothstep(.55,.60,position.x)));
        #endif
        vec3 bone=p.x<ARM1.x?mix(ARM0,ARM1,(p.x-ARM0.x)/(ARM1.x-ARM0.x)):mix(ARM1,ARM2,(p.x-ARM1.x)/(ARM2.x-ARM1.x));
        p.yz=mix(p.yz,bone.yz,gone*smoothstep(.22,.27,position.x));
        nohand=under*upon>.5&&position.x>ARM2.x-.02;if(nohand)p=ARM2; // all of the hand in one point, the wrist
      }
    #endif
    // Skin that the wool covers draws back a finger's breadth, so that it never comes through in a
    // movement the cloth was not made for. It fades out before any edge where it can be seen.
    #if !defined(FOLK_HANG)&&!defined(FOLK_TOOL)&&(!defined(FOLK_CLOTH)||defined(FOLK_MERGED))
      #ifdef FOLK_MERGED
      if(vid<0.)
      #endif
      {
        float y=position.y,x=position.x,in_=1.-smoothstep(.165,.205,abs(x)),collar=min(1.27+1.6*abs(x)+.09*step(position.z,-.02),1.45);
        #ifdef FOLK_GOWN
          in_*=smoothstep(.16,.32,y)*(1.-smoothstep(collar-.10,collar,y))*(.013+.015*wear.w);
        #else
          float robe=step(2.5,wear.y)*step(wear.y,3.5),one=step(.5,wear.y)*step(wear.y,1.5),
            slant=smoothstep(.02,.07,x-.06+(1.5-y)*1.03)*(1.-smoothstep(1.34,1.42,y)),
            up=1.-smoothstep(collar-.07,collar+.02,y);
          up=mix(up,max(1.-smoothstep(.98,1.08,y),slant),max(robe,one));
          in_*=up*mix(smoothstep(.60,.72,y),smoothstep(.29,.42,y),robe)*(.012+.007*smoothstep(1.,.85,y)+.012*wear.w);
        #endif
        #ifdef FOLK_UNDER
          in_+=.011*smoothstep(.42,.55,y)*(1.-smoothstep(.62,.75,y))*(1.-smoothstep(.2,.24,abs(x)));
        #endif
        p-=n*in_;
      }
    #endif
    #ifdef FOLK_SHADE
      // Its shape is coarser than the skin that receives the shadow, and must not lie outside it.
      if(vid<0.)p-=n*.009;
    #endif
    #ifdef FOLK_HANG
      #ifdef FOLK_DANGLE
        // It swings from the hand; folk-feet.js keeps the pendulum.
        vec2 hang=folk(16).xy;p=about(p,0.,-hang.y);
        p=vec3(cos(hang.x)*p.x-sin(hang.x)*p.y,sin(hang.x)*p.x+cos(hang.x)*p.y,p.z);
      #endif
      mat3x4 m=boneNow(act,int(bi.x));
      p=vec4(folkAnchor,1.)*m+p;
    #else
      mat3x4 m;
      if(nohand)m=boneNow(act,FOREARM);
      else{
        m=bw.x*boneNow(act,int(bi.x));
        if(bw.y>0.)m+=bw.y*boneNow(act,int(bi.y));
        if(bw.z>0.)m+=bw.z*boneNow(act,int(bi.z));
        if(bw.w>0.)m+=bw.w*boneNow(act,int(bi.w));
      }
      p=vec4(p,1.)*m;n=vec4(n,0.)*m;ft=vec4(ft,0.)*m;
    #endif
    #ifdef FOLK_PLUME
      ${plumePose}
    #endif
    #ifdef FOLK_CLOTH
      fb=vec4(fb,0.)*m;
      if(vid>=0.)dressSwing(position,(vec4(HIP,1.)*boneNow(act,0)).xz,wear.w,p);
    #endif
    if(turn.x>0.){
      vec3 neck=vec4(NECK,1.)*boneNow(act,NECK_BONE);
      #ifdef FOLK_SHADE
        // Named people bring a head of their own.
        if(folk(14).r<0.)size.w*=.78;
      #endif
      float big=1.+turn.x*(size.w-1.),y=turn.x*lean.w,x=turn.x*(size.z-.55*lean.y);
      #ifdef FOLK_BUST
        // Under the wider neck of a child's head the body's own neck must not show.
        big-=.11*turn.x*step(1.1,size.w);
      #endif
      if(alive>.5)y=x=0.;
      // A child's larger head sits lower, on a shorter neck.
      p=neck+about((p-neck)*big-vec3(0.,.085*(big-1.),0.),y,x);n=about(n,y,x);ft=about(ft,y,x);
    }
    if(alive<.5&&turn.y>0.&&(lean.y!=0.||lean.z!=0.)){
      vec3 hip=vec4(HIP,1.)*boneNow(act,0);
      float y=turn.y*lean.z,x=turn.y*lean.y;
      p=hip+about(p-hip,y,x);n=about(n,y,x);ft=about(ft,y,x);
      #ifdef FOLK_CLOTH
        fb=about(fb,y,x);
      #endif
    }
    p*=vec3(size.y,size.x,size.y);
    p=about(p,at.w,0.);n=about(n,at.w,0.);ft=about(ft,at.w,0.);
    fp=p+at.xyz;fn=n;
    #ifdef FOLK_CLOTH
      vSky=vec4(normalMatrix*about(fb,at.w,0.),fopen);
    #endif
    // Each leg leans to the spot where its foot stands.
    #if !defined(FOLK_HANG)&&!defined(FOLK_TOOL)&&!defined(FOLK_HAIR)
      float leg=clamp((.92-position.y)/.80,0.,1.)*step(abs(position.x),.31),mid=.03;
      #ifdef FOLK_CLOTH
        mid=.12;
        #ifdef FOLK_MERGED
          if(vid<0.)mid=.03;
        #endif
      #endif
      if(leg>0.&&alive<.5)fp+=leg*mix(folk(11).xyz,folk(10).xyz,smoothstep(-mid,mid,position.x));
    #endif
  }
`;

// Fine sunlight for the nearest faces.
const near=new NearShade();
/** A warm lamp beside the lens in talks. xyz: colour times strength, w: +1 or -1, its side. Zero is off. */
export const talkFill={value:new T.Vector4(0,0,0,1)};
/** Give a standard material the shared pose. Call it last. */
function posed(m,uniforms,defines,key){
  const before=m.onBeforeCompile;
  m.userData.pose={uniforms,defines,key};
  m.defines={...m.defines,...defines};
  m.onBeforeCompile=function(shader,renderer){
    before?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms,{talkFill},near.uniforms);
    const lit=!m.isMeshDepthMaterial;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+pose+(lit||defines.NEAR_CAST!==undefined?nearVertex:''));
    if(lit)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`folkPose();
      vec3 objectNormal=fn;
      #ifdef USE_TANGENT
        vec3 objectTangent=ft;
      #endif`);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',(lit?'':'folkPose();\n')+'vec3 transformed=fp;'+(lit?'\nvThin=mix(1.,folk(10).w,lensOn.w);nearPlace(fp,normalize(fn));':defines.FOLK_HAIR!==undefined?'vMapUv=hairUv;':''));
    // What is worn over another garment is drawn a finger's breadth nearer to the eye, and more from afar, where both are coarse.
    if(lit&&defines.FOLK_OVER!==undefined)shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.4,(.007+.0011*-mvPosition.z)/max(.05,-mvPosition.z))),1.);`);
    else if(lit&&defines.FOLK_HANG===undefined&&defines.FOLK_HAIR===undefined)shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      if(sunk!=0.)gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.+sunk/max(.3,length(mvPosition.xyz))),1.);`);
    if(defines.NEAR_CAST!==undefined){
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nnearCast(fp);');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vNearCut;').replace('void main() {','void main() {\nif(max(abs(vNearCut.x),abs(vNearCut.y))>1.)discard;');
    }
    // Too close to the lens, or in front of the hero: see src/game/hero-fade.js.
    if(lit&&m.isMeshStandardMaterial)nearLight(shader,shader.fragmentShader.includes('slPen')?'skin':shader.fragmentShader.includes('strandBulk')?'hair':'');
    if(lit){
      Object.assign(shader.uniforms,lens);
      shader.vertexShader=shader.vertexShader.replace('void main() {',thinVertex+'\nvoid main() {');
      shader.fragmentShader=shader.fragmentShader.replace('void main() {',thinFragment+'\nvoid main() {\nthinOut();');
    }
    if(lit)shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vClothA,vClothB,vHair,vSkin,vRestAt;varying vec4 vAge;varying vec2 vWear;varying vec4 vSoil;uniform vec4 talkFill;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(talkFill.x>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*RECIPROCAL_PI*talkFill.rgb/(1.+2.2*dot(reflectedLight.directDiffuse,vec3(PI))/max(dot(diffuseColor.rgb,vec3(1.))*talkFill.x,1e-3))*smoothstep(-.35,1.,dot(normal,normalize(vec3(talkFill.w*.55,.42,.72))))*(1.-smoothstep(2.2,5.5,length(vViewPosition)));`);
  };
  m.customProgramCacheKey=()=>'folk/'+key+JSON.stringify(defines);
  m.userData.keepShader=true;
  return m;
}

// Woven borders. v is metres from the hem, u metres along it.
const weaving=/* glsl */`
  float edge(float x){float w=max(fwidth(x),1e-4);return smoothstep(-w,w,x);}
  // The running key, drawn on a six by five grid.
  float keyMotif(vec2 q){
    q.x=fract(q.x)*6.;q.y*=5.;
    if(q.y<0.||q.y>5.)return 0.;
    vec2 c=floor(q);
    if(c.y==0.)return 1.;
    if(c.x==0.)return 1.;
    if(c.y==4.)return step(c.x,4.);
    if(c.x==4.)return step(2.,c.y);
    if(c.y==2.)return step(2.,c.x)*step(c.x,4.);
    return 0.;
  }
  float border(float kind,vec2 q){
    float v=q.y,u=q.x;
    float lines=edge(v-.012)*edge(.022-v);
    if(kind<.5)return max(edge(v-.018)*edge(.052-v),edge(v-.064)*edge(.071-v));
    float far=smoothstep(.004,.012,fwidth(u));
    if(kind<1.5){
      float k=mix(keyMotif(vec2(u/.062,(v-.028)/.046)),.58*edge(v-.028)*edge(.074-v),far);
      return max(max(lines,k),edge(v-.082)*edge(.090-v));
    }
    if(kind<2.5){
      float t=(v-.026)/.042,tooth=abs(fract(u/.034)-.5)*2.;
      float k=step(0.,t)*edge(1.-t-tooth);
      return max(max(lines,mix(k,.5*step(0.,t)*step(t,1.),far)),edge(v-.080)*edge(.086-v));
    }
    if(kind<3.5){
      // Running wave.
      float t=(v-.050)/.022,s=sin(u*105.)*.62;
      return max(max(lines,step(-1.,t)*step(t,1.)*mix(edge(s-t),.5,far)),edge(v-.082)*edge(.089-v));
    }
    if(kind>6.5){
      // Swans one behind the other, as in the woven friezes on painted robes.
      vec2 p=vec2(fract(u/.078)*.078-.036,v-.052);
      float bird=length((p-vec2(-.004,-.006))/vec2(.0205,.0105))-1.;
      bird=min(bird*.0105,length((p-vec2(-.021,-.002))/vec2(.010,.0045))*.0045-.0045);
      vec2 n=p-vec2(.0165,.0065);float neck=max(abs(length(n)-.0085)-.0026,n.x*.8-n.y-.004);
      bird=min(bird,min(neck,length((p-vec2(.0245,.0125))/vec2(.0058,.0032))*.0032-.0032));
      float k=mix(edge(-bird),.42*edge(v-.036)*edge(.070-v),smoothstep(.0025,.007,fwidth(u)));
      return max(max(lines,k),max(edge(v-.026)*edge(.030-v),edge(v-.080)*edge(.088-v)));
    }
    if(kind>5.5){
      // Towers: the cloth the Brauron lists call pyrgotos.
      float t=u/.040,high=fract(t)<.5?.062:.040;
      float k=mix(edge(v-.026)*edge(high-v),edge(v-.026)*mix(edge(.040-v),edge(.062-v),.5),far);
      return max(max(lines,k),edge(v-.074)*edge(.081-v));
    }
    if(kind>4.5){
      // A spray of ivy: a stem that winds, a leaf on either side in turn.
      float w=.0085*sin(u*62.8),stem=edge(.0016-abs(v-.050-w));
      vec2 p=vec2(fract(u/.050)*.050-.025,v-.050);float side=step(.5,fract(u/.100))*2.-1.;p.y=p.y*side-.008;
      float leaf=length(p*vec2(1.,.8))-.0088+.0032*cos(3.*atan(p.x,p.y));
      return max(max(lines,mix(max(stem,edge(-leaf)),.40*edge(v-.032)*edge(.068-v),far)),edge(v-.082)*edge(.088-v));
    }
    // A broad band with a row of dots over it.
    vec2 d=vec2((fract(u/.040)-.5)*.040,v-.110);
    return max(edge(v-.010)*edge(.082-v),mix(edge(.0085-length(d)),.0,far));
  }
  // Small stars or dots scattered over the whole cloth, as on red-figure peploi.
  float scatter(vec2 q){
    q/=.092;q.x+=.5*mod(floor(q.y),2.);
    vec2 d=fract(q)-.5;float r=length(d),a=atan(d.y,d.x);
    float far=smoothstep(.05,.16,fwidth(q.x));
    return mix(edge(.085+.045*cos(6.*a)-r),0.,far);
  }
`;

function swapUniforms(source,list){
  for(const [from,to] of list){
    if(!source.includes(from))throw Error('Folk shader hook is missing: '+from);
    source=source.replace(from,to);
  }
  return source;
}

// ------------------------------------------------------------------ geometry
/** A skinned mesh written out in the body's own space, on the shared joints. */
function flatten(mesh,rig){
  const g=mesh.geometry,n=g.attributes.position.count,s=mesh.skeleton;
  const position=new Float32Array(3*n),normal=new Float32Array(3*n),bi=new Uint8Array(4*n),bw=new Float32Array(4*n);
  const at=s.bones.map(b=>rig.index[b.name.replace('Bip01_','')]??0);
  const matrices=s.bones.map((b,i)=>new T.Matrix4().multiplyMatrices(b.matrixWorld,s.boneInverses[i]).multiply(mesh.bindMatrix));
  const v=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),{skinIndex,skinWeight}=g.attributes;
  for(let i=0;i<n;i++){
    p.set(0,0,0);q.set(0,0,0);let sum=0;
    for(let k=0;k<4;k++)sum+=skinWeight.getComponent(i,k);
    for(let k=0;k<4;k++){
      const w=skinWeight.getComponent(i,k)/(sum||1),b=skinIndex.getComponent(i,k);
      bi[4*i+k]=at[b];bw[4*i+k]=w;
      if(!w)continue;
      p.addScaledVector(v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrices[b]),w);
      q.addScaledVector(v.fromBufferAttribute(g.attributes.normal,i).transformDirection(matrices[b]),w);
    }
    p.toArray(position,3*i);q.normalize().toArray(normal,3*i);
  }
  const out=new T.BufferGeometry();
  out.setIndex(g.index?new T.BufferAttribute(Uint32Array.from(g.index.array),1):new T.BufferAttribute(Uint32Array.from({length:n},(_,i)=>i),1));
  out.setAttribute('position',new T.BufferAttribute(position,3));
  out.setAttribute('normal',new T.BufferAttribute(normal,3));
  out.setAttribute('uv',new T.BufferAttribute(Float32Array.from({length:2*n},(_,i)=>g.attributes.uv.getComponent(i>>1,i&1)),2));
  out.setAttribute('bi',new T.BufferAttribute(bi,4));
  out.setAttribute('bw',new T.BufferAttribute(bw,4));
  return turning(out,rig);
}
// How far each point follows a turn of the head, and a turn of the trunk.
function turning(g,rig){
  alongForearm(g,rig);
  const {bi,bw}=g.attributes,n=bi.count,turn=new Float32Array(2*n);
  const share=rig.names.map(name=>/Pelvis|Thigh|Calf|Foot|Toe/.test(name)?[0,0]:name==='Spine'?[0,.3]:name==='Spine1'?[0,.62]:
    name==='Spine2'||/Clavicle|Arm|Forearm|Hand|Finger/.test(name)?[0,1]:name==='Neck'?[.42,1]:[1,1]);
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){
    const q=share[bi.getComponent(i,k)]??[0,1],w=bw.getComponent(i,k);
    turn[2*i]+=q[0]*w;turn[2*i+1]+=q[1]*w;
  }
  g.setAttribute('turn',new T.BufferAttribute(turn,2));
  g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
  return g;
}
/** Clothes, hair and shoes from their own files. */
function dressed(data,rig){
  const a=data.arrays,g=new T.BufferGeometry(),n=data.vertices,at=data.bones.map(b=>rig.index[b.replace('Bip01 ','').replaceAll(' ','_')]);
  if(at.includes(undefined))throw Error('Missing joint in '+data.name);
  const signed=k=>Float32Array.from(k,v=>v/127);
  g.setIndex(new T.BufferAttribute(Uint32Array.from(a.index),1));
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(a.stand),3));
  g.setAttribute('normal',new T.BufferAttribute(signed(a.standNormal),3));
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(a.uv),2));
  g.setAttribute('bi',new T.BufferAttribute(Uint8Array.from(a.joints,j=>at[j]),4));
  g.setAttribute('bw',new T.BufferAttribute(new Uint16Array(a.weights),4,true));
  if(a.shade)g.setAttribute('shade',new T.BufferAttribute(new Uint8Array(a.shade),2,true));
  if(a.tangent)g.setAttribute('tangent',new T.BufferAttribute(signed(a.tangent),4));
  // Belts, cap bands and straps are the second group.
  const trim=new Float32Array(n),[,second]=data.groups;
  if(second?.[1])for(let i=second[0];i<second[0]+second[1];i++)trim[a.index[i]]=1;
  g.setAttribute('trim',new T.BufferAttribute(trim,1));
  return turning(g,rig);
}
/** A garment from pipeline/cloth, with a list of triangles for each distance. */
function woven(d,rig){
  const g=new T.BufferGeometry(),at=d.bones.map(b=>rig.index[b]);
  if(at.includes(undefined))throw Error('Missing joint in '+d.name);
  g.setAttribute('position',new T.BufferAttribute(d.position,3));g.setAttribute('normal',new T.BufferAttribute(d.normal,3));g.setAttribute('uv',new T.BufferAttribute(d.uv,2));
  g.setAttribute('bi',new T.BufferAttribute(Uint8Array.from(d.joints,j=>at[j]),4));g.setAttribute('bw',new T.BufferAttribute(d.weights,4,true));
  g.setAttribute('still',new T.BufferAttribute(d.still,4,true));g.setAttribute('going',new T.BufferAttribute(d.going,4,true));
  g.setAttribute('trim',new T.BufferAttribute(Float32Array.from(d.trim),1));g.setAttribute('vid',new T.BufferAttribute(Float32Array.from({length:d.vertices},(_,i)=>i),1));
  turning(g,rig);
  return d.lists.map(index=>{const o=new T.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(new T.BufferAttribute(index,1));o.boundingSphere=g.boundingSphere;return o});
}
function instanced(g,capacity=MAX){
  const out=new T.InstancedBufferGeometry();
  if(g.index)out.setIndex(g.index);
  for(const [k,a] of Object.entries(g.attributes))out.setAttribute(k,a);
  const slot=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  out.setAttribute('slot',slot);out.instanceCount=0;out.boundingSphere=g.boundingSphere??new T.Sphere(new T.Vector3(),1e5);
  return out;
}

// One plain mesh of a whole dressed person for the middle distance, the far
// distance and every shadow. Colours sit on the points.
function gather(pieces){
  const lists={position:[],normal:[],uv:[],bi:[],bw:[],turn:[],vid:[],tone:[],still:[],going:[]},index=[];
  let base=0;
  for(const {g,kind,tone,vid,keep} of pieces){
    const map=new Map(),a=g.attributes,ix=g.index.array;
    for(let t=0;t<ix.length;t+=3){
      const f=[ix[t],ix[t+1],ix[t+2]];
      if(keep&&!f.some(i=>keep(a.position.getX(i),a.position.getY(i),a.position.getZ(i))))continue;
      for(const i of f){
        let j=map.get(i);
        if(j===undefined){
          j=base++;map.set(i,j);
          for(const [k,n] of [['position',3],['normal',3],['uv',2],['bi',4],['bw',4],['turn',2]])for(let c=0;c<n;c++)lists[k].push(a[k].getComponent(i,c));
          for(const k of ['still','going'])for(let c=0;c<4;c++)lists[k].push(a[k]?a[k].array[4*i+c]:c===3?255:128);
          lists.vid.push(vid?vid(i):a.vid?a.vid.getX(i):-1);
          lists.tone.push(...tone(i),kind+(a.trim?.getX(i)?.5:0));
        }
        index.push(j);
      }
    }
  }
  const out=new T.BufferGeometry(),size={position:3,normal:3,uv:2,bi:4,bw:4,turn:2,vid:1,tone:4,still:4,going:4};
  for(const [k,n] of Object.entries(size))out.setAttribute(k,/still|going/.test(k)?new T.BufferAttribute(new Uint8Array(lists[k]),n,true):new T.BufferAttribute(k==='bi'?new Uint8Array(lists[k]):new Float32Array(lists[k]),n));
  out.setIndex(new T.BufferAttribute(base<65536?new Uint16Array(index):new Uint32Array(index),1));
  out.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
  return out;
}
function pixels(image){
  const w=Math.min(512,image.width),h=Math.min(512,image.height),c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(image,0,0,w,h);const d=x.getImageData(0,0,w,h).data;
  return (u,v)=>{const i=4*(Math.min(w-1,Math.floor((u-Math.floor(u))*w))+w*Math.min(h-1,Math.floor((v-Math.floor(v))*h)));return [d[i]/255,d[i+1]/255,d[i+2]/255]};
}
/** Where the neck of a face of its own ends and the body's begins. */
export const collarCut=(neck,body)=>{
  const [,,y,z]=neck.match(/[-\d.]+/g).map(Number); // vec3(x,y,z): the 3 counts as a number too
  return `{float low=vRestAt.y-${(y+.061).toFixed(5)}+.55*(vRestAt.z-(${z.toFixed(5)})); // one clean cut: a grain here makes the ambient shadow dirty
    if(low${body?'>.0040':'<-.0080'})discard;}`;
};
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;

// Close sleeves and trousers in woven zigzags, the archers' dress on vases.
const scythian=`if(vWear.y>3.5&&vRestAt.y>.085&&vRestAt.y<1.455&&abs(vRestAt.x)<.575){
            float limb=abs(vRestAt.x)>.24?abs(vRestAt.x)*1.35:vRestAt.y,ring=vRestAt.z*9.+vRestAt.x*(abs(vRestAt.x)>.24?0.:9.);
            float zig=fract(limb*13.+.30*abs(fract(ring)*2.-1.));
            diffuseColor.rgb=mix(mix(vec3(.46,.34,.18),vec3(.52,.44,.30),step(.5,fract(vAge.w*5.))),mix(vec3(.115,.055,.035),mix(vec3(.36,.085,.04),vec3(.10,.17,.25),step(.62,fract(vAge.w*9.))),step(.5,fract(limb*6.5))),smoothstep(.42,.50,zig)*(1.-smoothstep(.88,.96,zig)));}`;

// The same dress in cloth, for the few who stand near: zigzags, lozenges or stars in three wools.
const scythianWeave=`{
      float kind_=floor(vAge.w*2.99),far_=smoothstep(.006,.02,clPx);
      vec3 ground_=mix(vec3(.46,.34,.18),vec3(.52,.44,.30),step(.5,fract(vAge.w*5.))),dark_=vec3(.115,.055,.035),warm_=mix(vec3(.36,.085,.04),vec3(.10,.17,.25),step(.62,fract(vAge.w*9.)));
      float tooth=abs(fract(vUv.x/.046)*2.-1.),v_=vUv.y/.066,row_=floor(v_),pat;vec3 ink=mix(dark_,warm_,mod(row_,2.));
      if(kind_<.5){float z=fract(v_+.42*tooth);ink=mix(dark_,warm_,mod(floor(v_+.42*tooth),2.));pat=edge(z-.52)*edge(.90-z);}
      else if(kind_<1.5){float z=abs(fract(v_)-.5)*2.;pat=edge(.86-z-tooth)*(1.-edge(.42-z-tooth))+edge(.22-z-tooth);}
      else{float z=abs(fract(v_)-.5)*2.;pat=max(edge(z-.80),edge(.34-length(vec2(tooth*.72,z))));}
      if(vUv.y<.028){pat=1.;ink=dark_;}
      diffuseColor.rgb=mix(ground_,ink,mix(pat,.45,far_))*clYarn(vUv,vAge.w,clPx);
    }`;

// ------------------------------------------------------------------ loading
// Every woman wears a peplos to the feet. What it always hides is not drawn,
// so no knee comes through when she sits or crouches.
function underDress(g){
  const p=g.attributes.position,s=g.index.array,o=[],hid=i=>p.getY(i)>.42&&p.getY(i)<.99&&Math.abs(p.getX(i))<.30;
  for(let i=0;i<s.length;i+=3)if(!(hid(s[i])&&hid(s[i+1])&&hid(s[i+2])))o.push(s[i],s[i+1],s[i+2]);
  const c=new T.BufferGeometry();for(const k in g.attributes)c.setAttribute(k,g.attributes[k]);
  c.setIndex(o);c.boundingSphere=g.boundingSphere;return c;
}
export async function loadTownsfolk({onStep}={}){
  const pause=()=>new Promise(done=>setTimeout(done));
  const loader=new GLTFLoader(),get=n=>loader.loadAsync(addressOf(`${base}${n}.glb`));
  const textures=new T.TextureLoader();
  const kit={},robes={},body={},recorded={};
  const answer=await fetch(addressOf(base+'people.json'));
  if(!answer.ok)throw Error('The people files are not here');
  const report=await answer.json();
  // The woman's reference was read from a shaded cheek of her photograph, a third darker than her arms and
  // breast and half as blue: divided by it, her limbs came out chalk white beside her face. This is the
  // mean of neck, shoulder and upper arm (test/womens-skin.test.mjs measures it against the picture).
  report.woman_a.skin=[...WOMAN_SKIN];
  let strands,combed,limbMap,K;const limbKit={};
  await Promise.all([lodReady,
    loadKin().then(k=>{K=k}),
    ...[...Object.keys(GARMENTS),...Object.keys(OVER),'scythian'].map(async n=>{robes[n]=await loadCloth(n,pause)}),
    ...['sandals-woman_a','sandals-man_a'].map(async n=>{kit[n]=await loadDress(n,base)}),
    ...['man_a','woman_a'].map(async n=>{body[n]=await get(n)}),
    ...['men-walk','men-stand','women-walk','women-stand'].map(async n=>{recorded[n]=(await get(n)).animations}),
    ...['man_a','woman_a'].map(async n=>{limbKit[n]=await loadLimbs(n)}),limbPicture().then(t=>{limbMap=t}),
    strandPicture().then(t=>{strands=t}),combedPicture().then(t=>{combed=t})]);
  onStep?.('loaded');

  // The two bodies and all their movements.
  const sexes={};
  for(const [sex,name] of [['men','man_a'],['women','woman_a']]){
    const scene=clone(body[name].scene);let skin;scene.traverse(o=>{if(o.isSkinnedMesh)skin??=o});
    const rig=new Rig(scene,skin),clips={};rig.woman=sex==='women';
    for(const c of [...recorded[sex+'-walk'],...recorded[sex+'-stand']]){
      const q=c.clone();q.tracks=q.tracks.filter(t=>t.name.endsWith('.quaternion')||/Pelvis\.position$/.test(t.name));clips[c.name]=q;
    }
    const table=forearms(await bake(rig,clips,pause),rig);
    const neck=new T.Vector3().setFromMatrixPosition(rig.rest[rig.index.Neck]),hip=new T.Vector3().setFromMatrixPosition(rig.rest[0]);
    const eye=new T.Vector3().setFromMatrixPosition(rig.rest[rig.index.LEye]);
    const v=q=>`vec3(${q.toArray().map(n=>n.toFixed(5)).join(',')})`;
    const S=sexes[sex]={rig,...table,feet:soles(rig,table,report[`${sex}/walk`].speed),speed:report[`${sex}/walk`].speed,stroll:report[`${sex}/stroll`]?.speed,runSpeed:RUN.span/table.clips.run.seconds,
      defines:{...(sex==='women'?{FOLK_GOWN:''}:{}),NECK:v(neck),NECK_BONE:rig.index.Neck,FOREARM:rig.index.L_Forearm,HIP:v(hip),...Object.fromEntries(['L_UpperArm','L_Forearm','L_Hand'].map((b,i)=>['ARM'+i,v(new T.Vector3().setFromMatrixPosition(rig.rest[rig.index[b]]))])),SKULL:v(new T.Vector3().setFromMatrixPosition(rig.rest[rig.index.Head]).add(new T.Vector3(0,.160,.028))),EYE_X:Math.abs(eye.x).toFixed(5),EYE_Y:eye.y.toFixed(5),EYE_Z:(eye.z).toFixed(5),...K.defines}};
    S.body=bodyOf(rig,S);
  }
  onStep?.('baked');

  const data=new Float32Array(MAX*COLUMNS*4),rows=new T.DataTexture(data,COLUMNS,MAX,T.RGBAFormat,T.FloatType);
  // The poses solved for the people nearest the lens, one row each.
  const wide=3*Math.max(sexes.men.body.columns,sexes.women.body.columns),live=new T.DataTexture(new Float32Array(wide*LIVE*4),wide,LIVE,T.RGBAFormat,T.FloatType);live.needsUpdate=true;
  const shared=sex=>({folkBones:{value:sexes[sex].texture},folkData:{value:rows},folkLive:{value:live},...K.uniforms});
  const group=new T.Group(),parts=new Map(),grain={value:0};group.name='townsfolk';
  const cloth={};
  for(const n of Object.keys({...GARMENTS,...OVER}))cloth[n]=clothUniforms(robes[n]);

  let warming=false; // behind the dark: one of every near form is drawn, so that nobody is first seen in the far one
  function part(key,geometries,material,{shadow=null,far=1e9}={}){
    const levels=geometries.map((g,i)=>{
      if(!g)return null;
      const mesh=new T.Mesh(instanced(g),material);
      mesh.name=`folk:${key}:${i}`;declareRole(mesh,{whole:true,feet:true});mesh.frustumCulled=false;mesh.receiveShadow=true;
      mesh.castShadow=mesh.userData.castShadow=!!shadow;
      if(shadow){mesh.customDepthMaterial=shadow;mesh.userData.hasShadowCaster=()=>mesh.geometry.instanceCount>0}
      mesh.visible=false;group.add(mesh);return mesh;
    });
    const p={key,levels,far,n:new Int32Array(levels.length)};parts.set(key,p);return p;
  }

  // Skin.
  const flat={},skins={};
  // limb: hands and feet bring a picture of their own (limbs.js); its tones make it this body's skin.
  // collar: neck and breastbone, on the photograph of a head; the head itself comes from kin.js.
  function skinMaterial(source,sex,tone,limb=null,collar=false){
    const m=source.clone();m.color=new T.Color(1,1,1);m.roughness=.74;m.vertexColors=false;if(limb){m.map=limbMap;m.normalMap=null;m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-1}
    m.onBeforeCompile=q=>{
      q.uniforms.folkTone={value:new T.Vector3(...tone)};
      q.fragmentShader=swapUniforms(q.fragmentShader,[['#include <common>','#include <common>\nuniform vec3 folkTone;float shifted;'],
        ['#include <map_fragment>',`#include <map_fragment>
          ${limb?limbTone(limb):collar?`// Where the photograph is cut its black surround leaks in as a thin dark line.
          diffuseColor.rgb=max(diffuseColor.rgb,vec3(${report[sex==='women'?'woman_a':'man_a'].skin.map(v=>(.76*v).toFixed(4))}));diffuseColor.rgb=mix(diffuseColor.rgb,vUnder.rgb*vUnder.rgb,vUnder.a);`:`diffuseColor.rgb=max(diffuseColor.rgb,vec3(${report[sex==='women'?'woman_a':'man_a'].skin.map(v=>(.76*v).toFixed(4))})*smoothstep(1.27,1.33,vRestAt.y));`}
          float ownLight=dot(diffuseColor.rgb,vec3(.3,.6,.1));
          diffuseColor.rgb*=vSkin*folkTone;
          ${limb?limbNail:''}
          ${scythian}
          if(vSoil.a>1.){
            // Clay dries pale and cracks where the wrist bends.
            float where=vSoil.a<2.?smoothstep(.37,.47,abs(vRestAt.x)):smoothstep(.20,.40,abs(vRestAt.x)+.6*smoothstep(1.05,.75,vRestAt.y)),m=1.3*slNoise(vRestAt*34.)+.7*slNoise(vRestAt*130.)-1.;
            diffuseColor.rgb=mix(diffuseColor.rgb,vSoil.rgb*(.85+.2*m),fract(vSoil.a)*where*smoothstep(-.75,.5,m+(vSoil.a<2.?1.2*smoothstep(.45,.6,abs(vRestAt.x)):0.)));
          }
          // Roads are dry earth: feet and shins wear it, thickest round heel and sole.
          // It lies on top of creases and nails and leaves them dark.
          // On dark skin the same dust shows more, so less of it does.
          float low=1.-smoothstep(.01,.42,vRestAt.y),patches=smoothstep(.34,.74,.62*slNoise(vRestAt*vec3(37.,17.,37.))+.38*slNoise(vRestAt*118.));
          float earth=low*low*(.10+.30*patches+.14*slNoise(vRestAt*620.))+.30*(1.-smoothstep(.001,.017,vRestAt.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.265,.165)*clamp(ownLight*3.4,.25,1.25),min(.46,.80*earth)*mix(.58,1.,smoothstep(.05,.20,diffuseColor.g)));
          // A plain shift under the wool closes any gap that opens in it. A woman's
          // is the linen chiton worn under the peplos, from the breast to below the knee.
          float shiftTop=${sex==='women'?'1.325':'(vWear.y>.5&&vWear.y<1.5||vWear.y>2.5&&vWear.y<3.5)?1.03:1.225'};
          shifted=${sex==='women'?'smoothstep(.36,.40,vRestAt.y)':'smoothstep(.76,.79,vRestAt.y)'}*(1.-smoothstep(shiftTop,shiftTop+.015,vRestAt.y))*(1.-smoothstep(.195,.215,abs(vRestAt.x)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vClothA*.62*(.86+.14*sin(vRestAt.x*210.+sin(vRestAt.y*31.))),shifted);`],
        ['#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,shifted);']]);
      if(limb){
        q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\n'+limbVertex).replace('#include <begin_vertex>',limbPlace+'\n#include <begin_vertex>');
        q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\n'+limbFragment);
      }
      if(collar){
        q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 under;varying vec4 vUnder;').replace('#include <begin_vertex>','vUnder=under;\n#include <begin_vertex>');
        q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vUnder;');
      }
      // Patches of blood and oil run on from the body to its hands and feet.
      const wide='vec2(vRestAt.x+.7*vRestAt.z,vRestAt.y)/.048';
      if(limb)skinLight(q,'1.','0.',{wide,rep:'vec2(15.8,8.3)*vDigit.w',depth:'.80',limb:'mix(1.,.30,vDigit.z)',oil:'mix(.10,.24,vDigit.z)',graze:'.34',wet:'nailOn',lines:'.0005*(1.-vSeam.a)'});
      else if(collar){skinLight(q,'1.-shifted','0.',{wide,rep:'vec2(12.6)',limb:'.5',oil:'.14',graze:'.34'});
        q.fragmentShader=q.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+collarCut(sexes[sex].defines.NECK,true))}
      else{skinLight(q,'1.-shifted','0.',{wide,rep:'vec2(38.)',limb:'1.',oil:'.12',graze:'.34'});
        q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 plainly=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(plainly,normal,${cutKeep(limbKit[sex==='women'?'woman_a':'man_a'].planes)}));`)}
      if(limb)q.fragmentShader=q.fragmentShader.replace('#include <lights_physical_fragment>','roughnessFactor=mix(roughnessFactor,.36,nailOn);\n#include <lights_physical_fragment>');
    };
    return posed(m,shared(sex),collar?{...sexes[sex].defines,FOLK_BUST:''}:sexes[sex].defines,limb?'limb':collar?'bust':'skin');
  }
  // The body and, near the lens, its better hands and feet.
  const bodyPart=(sex,name,g,source,tone)=>{
    const {rig}=sexes[sex],kit=limbKit[name],cut=turning(stump(g,kit.planes),rig),fine=turning(limbs(kit,rig,pixels(source.map.image),pixels(limbMap.image)),rig);
    part('body-'+sex,[cut,lod(cut,.55)],skinMaterial(source,sex,tone)).also=part('limbs-'+sex,[fine,lod(fine,.34)],skinMaterial(source,sex,tone,fine.userData.tone));
  };
  for(const [sex,name] of [['men','man_a'],['women','woman_a']]){
    const root=new T.Group(),scene=clone(body[name].scene),S=sexes[sex],woman=sex==='women';root.add(scene);root.updateMatrixWorld(true);
    const [,...neck]=S.defines.NECK.match(/[-\d.]+/g).map(Number),eye=[0,+S.defines.EYE_Y,+S.defines.EYE_Z];
    scene.traverse(m=>{
      if(!m.isSkinnedMesh||m.material.name==='opacity')return;
      const g=flatten(m,S.rig);
      if(m.material.name==='body'){flat[sex]=g;bodyPart(sex,name,woman?underDress(g):g,m.material,woman?[.95,.92,.84]:[.92,.88,.84]);return}
      // Of the photographed head only neck and breastbone stay.
      const p=g.attributes.position,s=g.index.array,o=[],low=i=>p.getY(i)-neck[1]-.061+.55*(p.getZ(i)-neck[2])<.001;
      for(let i=0;i<s.length;i+=3)if(low(s[i])||low(s[i+1])||low(s[i+2]))o.push(s[i],s[i+1],s[i+2]);
      g.setIndex(o);const image=m.material.map.image,photo=pixels(image);
      const {head:under,breast}=collarTones(K,{woman,eye,neck,below:{position:p,uv:g.attributes.uv,skin:(u,v)=>photo(u,v).map(linear)}}),own=report[name].skin;
      g.setAttribute('under',new T.BufferAttribute(breast,4,true));
      skins[sex]=[{key:'bust-'+sex,g,image}];part('bust-'+sex,[g,g],skinMaterial(m.material,sex,[1,1,1],null,true));
      const head=fine=>turning(kinHead(K,{rig:S.rig,woman,eye,fine,under}),S.rig);
      part('kin-'+sex,[head(true),head(false)],posed(kinMaterial(K,{woman,own,grain,swapUniforms}),shared(sex),{...S.defines,FOLK_KIN:''},'kin'));
    });
  }
  await pause();

  // Cloth.
  const wool=kind=>`#include <color_fragment>
    float folkTrim=step(.5,vTrim),clPx=max(length(dFdx(vUv)),length(dFdy(vUv)));clLit=1.-folkTrim;
    #ifdef FOLK_TUNIC
      // A cuirass covers the chest.
      if(abs(vWear.y-2.)<.5&&vRestAt.y>.90&&vRestAt.y<1.37)discard;
    #endif
    ${kind==='cap'?'diffuseColor.rgb=vClothB*(.94+.10*clNoise(vRestAt.xy*61.+vAge.w*9.));':kind==='sleeves'?scythianWeave:`
      vec2 clAt=vUv;
      #ifdef FOLK_LONG
        // The mantle has a border on all four sides.
        float clEnd=min(vUv.x,FOLK_LONG-vUv.x);if(clEnd<vUv.y)clAt=vec2(vUv.y,clEnd);
      #endif
      float worn=border(mod(vWear.x,8.),clAt);
      #ifdef FOLK_TOP
        worn=max(worn,edge(vUv.y-(FOLK_TOP-.011)));
      #endif
      if(mod(vWear.x,16.)>7.5)worn=max(worn,scatter(vUv)*step(.14,vUv.y));
      #ifndef FOLK_LONG
        // The paryphe: a woven band down the middle of the front.
        if(mod(vWear.x,64.)>31.5){vec2 at=vec2(vUv.y,abs(vUv.x-FOLK_FRONT)+.012);float key_=mix(keyMotif(vec2(at.x/.062,(at.y-.014)/.034)),.55,smoothstep(.004,.012,clPx));
          worn=max(worn*step(.075,at.y),max(edge(.048-at.y)*key_,edge(at.y-.055)*edge(.062-at.y)));}
      #endif
      diffuseColor.rgb=mix(vClothA,vClothB,worn)*clYarn(vUv,vAge.w,clPx);
      // Years of sun, lye and the stream: dye goes first from shoulders and chest and stays in the folds.
      float clOld=clamp((vWear.y-floor(vWear.y+.1))/.4,0.,1.),clSun=smoothstep(.85,1.42,vRestAt.y)*clamp(vSky.w*1.4,0.,1.);
      vec3 clPale=dot(diffuseColor.rgb,vec3(.3,.55,.15))*vec3(1.17,1.06,.89)+.035;
      diffuseColor.rgb=mix(diffuseColor.rgb,clPale,clOld*(.22+.30*clSun+.22*clNoise(vUv*vec2(2.3,3.1)+vAge.w*29.)));
      diffuseColor.rgb*=1.-.16*smoothstep(.55,1.,clOld)*smoothstep(.55,.80,clNoise(vUv*vec2(6.1,5.3)+vAge.w*53.));
      // Dust of the streets, kicked up from behind and caught in the hem.
      float clHem=vRestAt.y<.80?vUv.y:9.,clHigh=(.035+.24*clOld)*(.6+.8*clNoise(vec2(vUv.x*4.3,vAge.w*17.)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.345,.255),(.08+.60*clOld)*(1.-.72*smoothstep(.20,.60,vRestAt.y))*pow(smoothstep(clHigh,0.,clHem),1.3)*(.85+.3*clNoise(vUv*19.)));
      if(vSoil.a>1.)diffuseColor.rgb=mix(diffuseColor.rgb,vSoil.rgb,fract(vSoil.a)*(.16+.30*smoothstep(.9,.2,vRestAt.y))*(.6+.8*clNoise(vUv*23.)));
      if(mod(vWear.x,32.)>15.5){
        // Patches of other wool, sewn on with coarse thread.
        float h1=fract(vAge.w*31.7),h2=fract(vAge.w*57.3),h3=fract(vAge.w*83.9);vec2 a=vUv-vec2(FOLK_FRONT-.30+.60*h1,.16+.26*h2),b_=vUv-vec2(FOLK_FRONT-.16+.32*h3,.72+.12*h1);a.x+=(h3-.5)*.3*a.y;b_.y-=(h2-.5)*.3*b_.x;
        vec2 e=abs(a)-vec2(.030+.030*h2,.030+.036*h3),f=abs(b_)-(h2<.5?vec2(.036-.014*h1,.030-.010*h3):vec2(-1.));float d=min(max(e.x,e.y),max(f.x,f.y));bool low=max(e.x,e.y)<max(f.x,f.y);
        vec2 at=low?a:b_,g=low?e:f;
        diffuseColor.rgb=mix(diffuseColor.rgb,(low==(h3<.5)?vec3(.34,.275,.185):vec3(.165,.150,.125)+.10*vec3(h1,.4*h2,h2))*clYarn(at.yx*1.3,vAge.w+.4,clPx),smoothstep(.0015,-.0015,d));
        float along=g.x>g.y?at.y:at.x;
        diffuseColor.rgb*=1.-.55*smoothstep(.0035,.0012,abs(d+.003))*step(.45,fract(along*95.));
      }`}
    // 1: a belt, woven narrow or of leather. 2: bronze, or gilded for the rich.
    vec3 clBand=fract(vAge.w*3.7)<.5?vec3(.085,.037,.016):vClothB*.8;
    if(vTrim>.5&&vTrim<1.5)diffuseColor.rgb=${kind==='cap'?'vClothA':'clBand*(.75+.35*step(.5,fract(vUv.x*170.+floor(vUv.y*240.)*.5)))'};
    if(vTrim>1.5)diffuseColor.rgb=mix(vec3(.52,.30,.115),vec3(.86,.58,.22),step(.6,fract(vAge.w*5.9)));`;
  function woolMaterial(sex,defines,uniforms,kind='cloth'){
    const linen=defines.FOLK_LINEN!==undefined,m=new T.MeshStandardMaterial({color:0xffffff,roughness:linen?.62:.97,side:T.DoubleSide}); // flax has a gleam, wool none
    m.defines={USE_UV:''};
    m.onBeforeCompile=function(q){
      q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float trim;varying float vTrim;'+(kind==='cap'?'varying vec4 vSky;':kind==='sleeves'?'varying vec4 vSky;attribute vec4 still;':''))
        .replace('#include <begin_vertex>','vTrim=trim;\n#include <begin_vertex>'+(kind==='cap'?'\nvSky=vec4(normalMatrix*fn,.92);':kind==='sleeves'?'\nvSky=vec4(normalMatrix*fn,still.w);':''));
      q.fragmentShader=swapUniforms(q.fragmentShader,[['#include <common>','#include <common>\nvarying float vTrim;'+weaving],['#include <uv_pars_fragment>','#include <uv_pars_fragment>\n'+clothSkin(linen)+clothYarn],
        ['#include <color_fragment>',wool(kind)],
        ['#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(vTrim>1.5){metalnessFactor=.85;roughnessFactor=.36;}'],
        ['#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(kind==='cap'?'clFace=faceDirection;clOpen=.92;clRim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.2);':clothNormal(linen))]]);
      clothLight(q);
    };
    return posed(m,{...shared(sex),...uniforms},{...sexes[sex].defines,...defines},'wool-'+kind);
  }
  const dresses={},over={};
  for(const [n,sex] of Object.entries(GARMENTS)){
    const d=robes[n],levels=dresses[n]=woven(d,sexes[sex].rig);let wide=0,high=0;
    for(let i=0;i<d.uv.length;i+=2){wide=Math.max(wide,d.uv[i]);high=Math.max(high,d.uv[i+1])}
    const kind={FOLK_CLOTH:'',FOLK_FRONT:(wide*.75).toFixed(4),...(n==='tunic'?{FOLK_TUNIC:''}:{}),...(n==='chiton'?{FOLK_LINEN:''}:{}),...(n==='himation'?{FOLK_LONG:wide.toFixed(4)}:n==='peplos'?{}:{FOLK_TOP:high.toFixed(4)})};
    part(n,levels.slice(0,2),woolMaterial(sex,kind,cloth[n]));
    d.moment=null;await pause();
  }
  for(const [n,sex] of Object.entries(OVER)){
    const d=robes[n],levels=woven(d,sexes[sex].rig);let wide=0;for(let i=0;i<d.uv.length;i+=2)wide=Math.max(wide,d.uv[i]);
    const defines={FOLK_CLOTH:'',FOLK_OVER:'',FOLK_FRONT:'9.',FOLK_LONG:wide.toFixed(4),...(n==='veil'?{FOLK_LINEN:''}:{})};
    const shadow=posed(new T.MeshDepthMaterial({side:T.DoubleSide}),{...shared(sex),...cloth[n]},{...sexes[sex].defines,FOLK_CLOTH:'',FOLK_OVER:''},'shade-over');
    over[n]=part(n,levels,woolMaterial(sex,defines,cloth[n]),{shadow,far:240});over[n].over=true;
    d.moment=null;await pause();
  }
  part('scythian',woven(robes.scythian,sexes.men.rig),woolMaterial('men',{FOLK_UNDER:''},{},'sleeves'));
  let cap;{
    const {rig,defines}=sexes.women,C=[0,.012,-.078],skull=skullField(K,C),eye=[0,+defines.EYE_Y,+defines.EYE_Z];
    for(const kind of ['bag','kerchief','mantle']){const g=turning(headcloth(skull,C,{kind,eye,joint:rig.index}),rig);cap??=g;part('cloth-'+kind,[g,lod(g,.35)],woolMaterial('women',{FOLK_DRIFT:''},{},'cap'));await pause()}
    // Without a cloth: a woollen ribbon round the hair, or the gilt stephane of the well-to-do.
    const ribbon=turning(headband(skull,C,{eye,joint:rig.index}),rig),crown=turning(headband(skull,C,{eye,joint:rig.index,stephane:true}),rig);
    part('cloth-ribbon',[ribbon,ribbon],woolMaterial('women',{FOLK_DRIFT:''},{},'cap'));
    part('cloth-stephane',[crown,crown],posed(new T.MeshStandardMaterial({color:0xd8a03a,metalness:.45,roughness:.36,side:T.DoubleSide}),shared('women'),{...defines,FOLK_DRIFT:''},'stephane'));
  }

  // Sandals.
  for(const [sex,n] of [['men','man_a'],['women','woman_a']]){
    const g=dressed(kit['sandals-'+n].data,sexes[sex].rig),m=new T.MeshStandardMaterial({color:0xffffff,roughness:.82,side:T.DoubleSide});
    m.onBeforeCompile=q=>{
      q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float trim;varying float vTrim;').replace('#include <begin_vertex>','vTrim=trim;\n#include <begin_vertex>');
      q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTrim;').replace('#include <color_fragment>','diffuseColor.rgb=mix(vec3(.195,.084,.030),vec3(.074,.026,.009),step(.5,vTrim))*(.75+.5*fract(vAge.w*7.));');
    };
    overFoot(g,parts.get('limbs-'+sex).levels[0].geometry);
    part('sandals-'+sex,[g,lod(g,.35)],posed(m,shared(sex),sexes[sex].defines,'leather'));
  }

  // Hair. The city has temporal smoothing, so a moving grain gives soft strands.
  const combing=q=>{q.fragmentShader=swapUniforms(q.fragmentShader,[['uniform float hairShare;','uniform float folkGrain;'],
    ['#include <common>','#include <common>\n#define hairShare vAge.z'],
    ['mix(diffuse, hairGrey, isGrey)','mix(vHair, hairGrey, isGrey)'],
    ['if (diffuseColor.a < alphaTest) discard;','if(diffuseColor.a<mix(.12,.88,fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*folkGrain,vec2(.06711056,.00583715))))))discard;']])};
  function hairCloth(sex){
    const m=hairMaterial({map:strands});m.alphaToCoverage=false;
    const styled=m.onBeforeCompile;
    m.onBeforeCompile=function(q,renderer){
      styled.call(this,q,renderer);q.uniforms.folkGrain=grain;combing(q);
    };
    return posed(m,shared(sex),{...sexes[sex].defines,FOLK_DRIFT:''},'hair');
  }
  const joints=sex=>`vec4(${['Head','Neck','Spine2','Spine1'].map(n=>sexes[sex].rig.index[n]+'.').join()})`;
  for(const [key,sex,kind] of [['hair-men','men',HAIR],['hair-women','women',HAIR],['beard-men','men',BEARD]]){
    const m=hairMaterial({map:combed}),styled=m.onBeforeCompile;m.alphaToCoverage=false;m.defines.STRAND_RUN='vMapUv.y';
    m.onBeforeCompile=function(q,renderer){
      styled.call(this,q,renderer);q.uniforms.folkGrain=grain;combing(q);
      q.vertexShader=swapUniforms(q.vertexShader,[['attribute vec2 shade;','varying float vOut;'],['vShade = shade;','vShade=hairShade;vMapUv=hairUv;vOut=hairOut;']]);
      // A ribbon comes out of the hair below it; its root end has no edge. At the tip every hair ends by itself.
      q.fragmentShader=swapUniforms(q.fragmentShader,[['varying vec2 vShade;','varying vec2 vShade;varying float vOut;'],['min(1., strand.a * (1. + level * .06))','min(1.,strand.a*(1.+level*.06))*smoothstep(0.,.35,vOut-.85*fract(sin(floor(vMapUv.x*200.)*12.9898+floor(vShade.y*61.)*7.)*43758.5453))*smoothstep(0.,.07,1.-.24*fract(sin(floor(vMapUv.x*200.)*78.233+floor(vShade.y*61.)*3.)*43758.5453)-vMapUv.y)'],
        // A woven ribbon among the hair (kind 8 in hair.js) takes the colour of the wearer's borders.
        ['diffuseColor.rgb = strandBulk;','if(vShade.y>1.5){strandBulk=mix(vClothA,vClothB,step(dot(vClothA,vec3(1.)),dot(vClothB,vec3(1.))))*(.84+.16*sin(vMapUv.x*302.)*sin(vMapUv.y*620.))*(.40+.60*strandOpen);strandTone=vec3(.002);strandCloth=1.;}diffuseColor.rgb = strandBulk;'],
        ['if(diffuseColor.a<mix(','if(vShade.y>1.5)diffuseColor.a=1.;if(diffuseColor.a<mix(']]);
    };
    part(key,[hairMesh(K.hair,kind,0),hairMesh(K.hair,kind,1)],posed(m,shared(sex),{...sexes[sex].defines,FOLK_HAIR:kind,HAIR_JOINTS:joints(sex)},'strands'));
  }
  const hairOf={men:hairCloth('men'),women:hairCloth('women')};
  await pause();

  // The whole person in one mesh.
  const plain=(sex,uniforms,tunic)=>{
    const m=new T.MeshStandardMaterial({roughness:.86,side:T.DoubleSide});m.defines={USE_UV:''};
    m.onBeforeCompile=q=>{
      q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 tone;varying vec4 vTone;varying vec2 vHairy;').replace('#include <begin_vertex>','vTone=tone;vHairy=fh;\n#include <begin_vertex>');
      q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vTone;varying vec2 vHairy;'+weaving).replace('#include <color_fragment>',`
        // 0 skin, 1 cloth, 1.5 belt, 2 cap, 2.5 cap band, 3 leather
        float kind=vTone.w;
        if(kind<.25){
          float grown=clamp(max(vHairy.x,vHairy.y),0.,1.);
          vec3 strand=mix(vHair,vec3(.32,.30,.275),vAge.z);
          // Painted hair falls in locks, dark at the roots, until they are finer than a pixel.
          vec3 hq=vRestAt*vec3(150.,120.,150.);float lock=sin(hq.x+2.2*sin(hq.y*.5+hq.z*.3))*sin(hq.z*.8+hq.y+1.8*sin(hq.x*.4)),fine=1.-smoothstep(1.2,3.6,length(fwidth(hq)));
          strand*=1.+.55*lock*fine*(lock>0.?1.:.8);
          diffuseColor.rgb=mix(vTone.rgb*vSkin,strand*(.55+.5*vTone.g),smoothstep(.25,.6,grown));
          ${scythian}
          ${sex==='women'?'if(vRestAt.y>.40&&vRestAt.y<1.33&&abs(vRestAt.x)<.2)diffuseColor.rgb=vClothA*.62;':''}
        }else if(kind<1.25){
          ${tunic?'if(abs(vWear.y-2.)<.5&&vRestAt.y>.90&&vRestAt.y<1.37)discard;':''}
          float worn=border(mod(vWear.x,8.),vUv);
          float old=clamp((vWear.y-floor(vWear.y+.1))/.4,0.,1.);
          diffuseColor.rgb=mix(vClothA,vClothB,worn);
          diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.55,.15))*vec3(1.17,1.06,.89)+.035,old*(.33+.24*smoothstep(.85,1.42,vRestAt.y)))*vTone.r;
          if(vRestAt.y<.8)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.345,.255),(.08+.60*old)*(1.-.72*smoothstep(.20,.60,vRestAt.y))*smoothstep(.035+.24*old,.0,vUv.y));
        }else if(kind<1.75)diffuseColor.rgb=vec3(.085,.037,.016);
        else if(kind<2.75)diffuseColor.rgb=vClothB;
        else diffuseColor.rgb=vec3(.12,.05,.02);`);
    };
    return posed(m,{...shared(sex),...uniforms},{...sexes[sex].defines,FOLK_MERGED:'',FOLK_CLOTH:'',HAIR_JOINTS:joints(sex)},'whole'+(tunic?'-tunic':''));
  };
  const shade=(sex,uniforms)=>posed(new T.MeshDepthMaterial({side:T.DoubleSide}),{...shared(sex),...uniforms},{...sexes[sex].defines,FOLK_MERGED:'',FOLK_CLOTH:'',HAIR_JOINTS:joints(sex),FOLK_SHADE:''},'shade');
  const nothing=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});nothing.name='folk-shadow-only';nothing.userData.keepShader=true;
  const pictures=new Map(),sample=image=>{if(!pictures.has(image))pictures.set(image,pixels(image));return pictures.get(image)};
  // Skin the clothes hide is left out, so it cannot poke through them.
  const bare={tunic:(x,y)=>y<.80||y>1.18||Math.abs(x)>.20,himation:(x,y)=>y<.62||y>1.0||Math.abs(x)>.20,peplos:(x,y)=>y<.34||y>1.20||Math.abs(x)>.20,exomis:(x,y)=>y<.80||y>1.0||Math.abs(x)>.20,chiton:(x,y)=>y<.34||y>1.20||Math.abs(x)>.20};
  function whole(dress,sex,shares,sizes=null){
    const [b,h,c,s]=sizes??shares,lighter=sizes?rough:lod,photo=sample((sex==='men'?body.man_a:body.woman_a).scene.getObjectByProperty('isSkinnedMesh',true).material.map.image);
    const uvTone=(g,read)=>i=>read(g.attributes.uv.getX(i),g.attributes.uv.getY(i)).map(linear),own=report[sex==='men'?'man_a':'woman_a'].skin;
    const bust=skins[sex][0],head=kinFar(K,parts.get('kin-'+sex).levels[1].geometry),tone=head.tone;
    const pieces=[{g:lighter(flat[sex],b),kind:0,tone:uvTone(flat[sex],photo),keep:bare[dress]},{g:lighter(bust.g,h),kind:0,tone:uvTone(bust.g,sample(bust.image))},
      {...head,g:!sizes&&h>.9?head.g:lighter(head.g,h),kind:0,tone:i=>tone(i).map((v,k)=>v*own[k])}];
    pieces.push(kinShell(K,[0,+sexes[sex].defines.EYE_Y,+sexes[sex].defines.EYE_Z]));
    // Folds are darker inside, and far away that is all that is left of them.
    const robe=dresses[dress][c],open=robe.attributes.still.array;
    pieces.push({g:robe,kind:1,tone:i=>{const v=.40+.66*(open[4*i+3]/255)**.8;return [v,v,v]}});
    if(sex==='women')pieces.push({g:lighter(cap,s),kind:2,tone:()=>[1,1,1],vid:()=>-40000});
    return gather(pieces);
  }
  const wholes={};
  for(const [dress,sex] of Object.entries(GARMENTS)){
    const mid=whole(dress,sex,[.34,1,2,.2]);await pause();
    const far=whole(dress,sex,[.13,.30,3,.08]);await pause();
    const speck=whole(dress,sex,[.04,.12,4,.02],[130,70,4,40]);await pause();
    part('whole-'+dress,[mid,far,speck],plain(sex,cloth[dress],dress==='tunic'));
    const d=shade(sex,cloth[dress]);
    for(const [i,g] of [mid,far].entries()){
      const mesh=new T.Mesh(instanced(g),nothing);mesh.name=`folk:shade-${dress}:${i}`;declareRole(mesh,{whole:true});
      mesh.frustumCulled=false;mesh.castShadow=mesh.userData.castShadow=true;mesh.receiveShadow=false;mesh.userData.receiveShadow=false;
      mesh.customDepthMaterial=d;mesh.userData.hasShadowCaster=()=>mesh.userData.casters>0;mesh.userData.casters=0;
      // Present only while the sun map is drawn.
      mesh.onBeforeShadow=()=>{mesh.geometry.instanceCount=mesh.userData.casters};
      mesh.onAfterShadow=()=>{mesh.geometry.instanceCount=0};
      group.add(mesh);(wholes[dress]??=[]).push(mesh);
    }
  }

  // Things worn, held and used.
  const goods={};
  for(const [name,spec] of Object.entries(props)){
    const sexList=spec.sex?[spec.sex]:['men','women'];
    for(const sex of sexList){
      const {rig,defines}=sexes[sex],bone=typeof spec.bone==='number'?rig.list.length+spec.bone:rig.index[spec.bone];
      if(bone===undefined)throw Error('No joint for '+name);
      let extra={FOLK_TOOL:''},key='goods';const u=shared(sex);
      // spec.less: the same thing for eight metres and more.
      const shapes=[spec.make(sex),...(spec.less?[spec.less()]:[])];
      for(const g of shapes){
        const n=g.attributes.position.count,joint=new Uint8Array(4*n),weight=new Float32Array(4*n),turn=new Float32Array(2*n);
        if(spec.skin){const q=g.attributes.position;for(let i=0;i<n;i++){joint.fill(0,4*i,4*i+4);weight.fill(0,4*i,4*i+4);spec.skin(q.getX(i),q.getY(i),q.getZ(i)).forEach(([b,w],k)=>{joint[4*i+k]=rig.index[b];weight[4*i+k]=w})}}
        const t=spec.bone===2?[0,0]:/Head|Neck/.test(spec.bone)?[1,1]:/Pelvis|Thigh|Foot/.test(spec.bone)?[0,0]:spec.bone==='Spine1'?[0,.62]:[0,1];
        for(let i=0;i<n;i++){if(!spec.skin){joint[4*i]=bone;weight[4*i]=1}turn[2*i]=spec.skin&&!spec.body?T.MathUtils.smoothstep(g.attributes.position.getY(i),1.43,1.56):t[0];turn[2*i+1]=t[1]}
        g.setAttribute('bi',new T.BufferAttribute(joint,4));g.setAttribute('bw',new T.BufferAttribute(weight,4));g.setAttribute('turn',new T.BufferAttribute(turn,2));
        if(spec.hang){
          // It hangs or stands upright from a joint, whatever the joint does.
          const at=new T.Vector3();
          if(spec.hang==='palm'){rig.relax();at.copy(rig.hold(spec.bone[0]))}
          else at.setFromMatrixPosition(rig.rest[bone]).add(new T.Vector3(...spec.hang));
          u.folkAnchor={value:at};extra={FOLK_HANG:'',FOLK_TOOL:'',...(spec.hang==='palm'?{FOLK_DANGLE:''}:{})};key='goods-hang';
        }else if(spec.at)g.translate(...new T.Vector3().setFromMatrixPosition(rig.rest[bone]).add(new T.Vector3(...spec.at)).toArray());
        g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
      }
      if(spec.plume){extra.FOLK_PLUME='';key+='-plume'}
      const m=spec.material?.()??goodsMaterial(),old=m.onBeforeCompile,dyed=spec.dyed;
      if(spec.metal){m.metalness=.75;m.roughness=.42}
      if(spec.material)key+='-'+name; // its own shader
      if(dyed){m.onBeforeCompile=function(q,r){old.call(this,q,r);q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>','if(vColor.r>.9&&vColor.b>.9)diffuseColor.rgb*=vClothB;\n#include <color_fragment>')};key+='-dyed'}
      posed(m,u,{...defines,...extra},key);
      const d=posed(new T.MeshDepthMaterial({side:T.DoubleSide}),u,{...defines,...extra},'shade-'+key);
      goods[`${name}|${sex}`]=part(`prop:${name}|${sex}`,shapes,m,{shadow:spec.small?null:d,far:spec.far??42});
      goods[`${name}|${sex}`].head=spec.bone==='Head'&&!spec.small;
      goods[`${name}|${sex}`].palm=spec.hang==='palm'&&spec.bone==='R_Hand'; // the fingers close on its handle: folk-pose.js
    }
  }
  onStep?.('built');
  near.use((m,hair)=>{const {uniforms,defines,key}=m.userData.pose;
    return posed(new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false,...(hair?{map:m.map,alphaTest:.35}:{})}),uniforms,{...defines,NEAR_CAST:''},'near-'+key)},instanced);
  // Where a head is, reckoned from the same numbers the graphics card gets.
  const B=new Float64Array(12),heart=new T.Vector3(),hipAt=new T.Vector3(),spin=new T.Euler(0,0,0,'YXZ');
  const joint=(S,o,b,v,k=1)=>{
    const im=S.texture.image,w=im.width,d=im.data;B.fill(0);
    for(const [row,share] of data[o+10]>.001?[[data[o+8],1-data[o+10]],[data[o+9],data[o+10]]]:[[data[o+8],1]]){const r=Math.floor(row),f=row-r,a=4*(r*w+3*b),c=a+4*w;for(let i=0;i<12;i++)B[i]+=share*(d[a+i]*(1-f)+d[c+i]*f)}
    const {x,y,z}=v;return v.set(B[0]*x+B[1]*y+B[2]*z+B[3]*k,B[4]*x+B[5]*y+B[6]*z+B[7]*k,B[8]*x+B[9]*y+B[10]*z+B[11]*k);
  };
  const face=(p,o)=>{
    const S=sexes[p.look.sex],{rig}=S,n=rig.index.Neck;heart.setFromMatrixPosition(rig.rest[n]).add(X0.set(0,.105,.045));
    if(p.liveRow){const d=live.image.data,a=4*((p.liveRow-1)*wide+3*n),{x,y,z}=heart;heart.set(...[a,a+4,a+8].map(r=>d[r]*x+d[r+1]*y+d[r+2]*z+d[r+3]))}
    else{joint(S,o,n,heart);joint(S,o,0,hipAt.setFromMatrixPosition(rig.rest[0]));heart.sub(hipAt).applyEuler(spin.set(data[o+13],data[o+14],0)).add(hipAt)}
    heart.multiply(X0.set(data[o+5],data[o+4],data[o+5])).applyEuler(spin.set(0,data[o+3],0));
    return heart.add(X0.set(data[o],data[o+1],data[o+2]));
  };

  // -------------------------------------------------------------- each frame
  const view=new T.Frustum(),clip=new T.Matrix4(),ball=new T.Sphere(),eye=new T.Vector3(),heroAt=new T.Vector3();
  const stats={people:0,drawn:0,draws:0,triangles:0,shadow:0};
  function push(p,level,slot){
    const m=p.levels[level];if(!m)return;
    m.geometry.attributes.slot.array[p.n[level]++]=slot;
    if(p.also)push(p.also,level,slot);
  }
  /** Can this part be drawn? late-shaders.js keeps a mesh on no layer until its program is linked, each on its own. */
  const there=(q,level)=>{const m=q.levels[level];return !m||m.layers.mask!==0&&(!q.also||there(q.also,level))};
  // Who is near enough for a pose of their own. The limit moves in when a
  // crowd is near, and the added movement fades before it, so nobody jumps.
  let limit=REACH;const nearest=[];
  // More than a dozen within the street's nearest metres share the triangles of a dozen: the two finest forms
  // then begin nearer to the eye. Counted at the plain edges, so the limit cannot chase itself.
  let close=0,press=1;
  function solve(list){
    nearest.length=0;
    for(const p of list){
      p.liveRow=0;if(!p.shown||p.feet&&!p.move)continue; // the Assembly's sitters (throng.js) have two heights for feet and no walk: the tables draw them
      const d=Math.hypot(p.x-eye.x,p.y+1.2-eye.y,p.z-eye.z);if(d>REACH+4)continue;
      ball.center.set(p.x,p.y+.95,p.z);ball.radius=2.2;
      if(d>9&&!view.intersectsSphere(ball))continue;
      p.away=d;nearest.push(p);
    }
    nearest.sort((a,b)=>a.away-b.away);
    limit+=(Math.min(REACH,nearest.length>LIVE?nearest[LIVE].away:REACH)-limit)*(nearest.length>LIVE&&nearest[LIVE].away<limit?1:.05);
    const out=live.image.data;let r=0;live.clearUpdateRanges();
    for(const p of nearest){
      if(r>=LIVE||p.away>limit)break;
      const S=sexes[p.look.sex],near=T.MathUtils.smoothstep(limit-p.away,0,7);
      S.body.solve(p,out,r*wide*4,near);live.addUpdateRange(r*wide*4,3*S.body.columns*4);p.liveRow=++r;
    }
    stats.live=r;if(r)live.needsUpdate=true;
  }
  let clock=0,last=performance.now();
  /** wind: metres a second over the ground, {x, y} as the clouds have it or {x, z}. */
  function draw(list,camera,height,more={}){
    let {dt=null,wind=null}=typeof more==='number'?{dt:more}:more;
    const now=performance.now();dt??=Math.min(.05,(now-last)/1000);last=now;clock+=dt;for(const k in sexes)sexes[k].now=clock;
    // A street is sheltered: a fraction of what drives the clouds (gl-clouds.js).
    const air={x:Math.max(-3,Math.min(3,(wind?.x??-5.2)*.22)),z:Math.max(-3,Math.min(3,(wind?.z??wind?.y??3.1)*.22))};
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);
    view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    camera.getWorldPosition(eye);group.worldToLocal(eye);group.worldToLocal(heroAt.copy(lens.lensOn.value));
    const focal=height*camera.zoom/(2*Math.tan(T.MathUtils.degToRad(camera.fov)/2));
    for(const p of parts.values())p.n.fill(0);
    const casters={};for(const n in GARMENTS)casters[n]=[0,0];
    grain.value=(grain.value+1)%64;
    press+=(1+.8*T.MathUtils.smoothstep(close,12,40)-press)*Math.min(1,dt*2);close=0;
    let n=0;stats.drawn=0;near.begin();solve(list);
    for(const p of list){
      if(n>=MAX)break;
      // only: what a man holds whom somebody else plays (game/hero-scene.js). The thing is drawn as his movement carries it, and he is not.
      const bare=!p.shown&&p.only?.length>0;if(!p.shown&&!bare)continue;
      const slot=n++,look=p.look,sex=look.sex,s=sexes[sex],o=slot*COLUMNS*4;
      const row=(c,t)=>{const k=s.clips[c]??s.clips.idle;const f=k.loop?(t/k.seconds-Math.floor(t/k.seconds))*k.frames:Math.min(Math.max(0,t/k.seconds),.9999)*k.frames;return k.row+f};
      data[o]=p.x;data[o+1]=p.y+(p.rise??0)+(look.shod?.0095:0);data[o+2]=p.z;data[o+3]=p.yaw;
      data[o+4]=look.tall;data[o+5]=look.tall*look.broad;data[o+6]=p.pitch+(p.nod??0);data[o+7]=look.skull;
      data[o+8]=row(p.act,p.time);data[o+9]=p.mix>.001?row(p.was,p.wasTime):data[o+8];data[o+10]=ease(p.mix);data[o+11]=p.walk;
      data[o+12]=p.phase;data[o+13]=look.stoop+p.lean+(p.breath??0);data[o+14]=p.twist;data[o+15]=p.gaze+(p.aim??0);
      data.set(look.row,o+16);data[o+39]=p.sit;
      for(let i=0;i<2;i++){const f=p.planted?p.feet?.[i]:null;data[o+40+4*i]=f?f.ox:0;data[o+41+4*i]=f?f.oy+f.lift:0;data[o+42+4*i]=f?f.oz:0}
      data[o+43]=thinFor(p,p,eye,heroAt,dt);
      {const a=wraps(look,p.act),b=p.mix>.001?wraps(look,p.was):a,m=data[o+10];data[o+47]=Math.round(99*(a%2*(1-m)+b%2*m))+((a>>1)*(1-m)+(b>>1)*m)*.99}
      if(p.face)data.set(p.face,o+48);else{data.fill(0,o+48,o+56);if((p.level??2)<2)crowdEyes(p,look.row[15],clock,o+48,data)}
      if(look.over)data.set(look.over,o+80);
      if(look.soil)data.set(look.soil,o+56);else data.fill(0,o+56,o+60);
      const b=p.move;data[o+60]=p.liveRow;data[o+61]=b?b.speed:0;data[o+62]=b?b.accel:0;data[o+63]=b?b.turn:0;
      if(p.hang){data[o+64]=p.hang.x;data[o+65]=p.hang.z;data[o+66]=p.hang.wet}else data[o+64]=data[o+65]=data[o+66]=0;
      data[o+67]=p.stride??1;
      // Which moments of the cloth: two at rest, and the gait that is under way, or both on the way from one to the other.
      const robe=robes[look.garment],m=data[o+10],gA=gaitOf(p.act),gB=m>0?gaitOf(p.was):gA,going=(gA?1-m:0)+(gB?m:0),mine=turnOf(robe,gA??gB,gA?p.act:p.was),other=turnOf(robe,gB??gA,gB?p.was:p.act);
      data[o+11]=going;if(going>0){const k=s.clips[gA&&(m<.5||!gB)?p.act:p.was]??s.clips.walk,u=(gA&&(m<.5||!gB)?p.time:gB&&!gA?p.wasTime:p.time)/k.seconds;data[o+12]=u-Math.floor(u)}data[o+68]=restOf(robe,p.act);data[o+69]=restOf(robe,p.was);data[o+70]=mine===other?mine:mine+4096*other+(p.act==='skip'?2048:0);data[o+71]=clock*3.1+(p.look.row[15]??0)*60;
      const hem=swing(p,dt,air,clock);data[o+72]=hem.x;data[o+73]=hem.z;data[o+74]=hem.a;data[o+75]=.006+.0035*Math.hypot(air.x,air.z);
      if(look.kin)data.set(look.kin,o+76);else data.fill(0,o+76,o+80);
      const d=Math.max(.2,Math.hypot(p.x-eye.x,p.y+1.2-eye.y,p.z-eye.z)),size=focal/d*look.tall,edge=p.post?.show?SHOW:NEAR;
      // The sun can see people the eye cannot.
      if(!bare&&d<(p.post?.show?13:62)){const c=casters[look.garment],k=d<(p.post?.show?3:11)?0:1;wholes[look.garment][k].geometry.attributes.slot.array[c[k]++]=slot}
      ball.center.set(p.x,p.y+.95,p.z);ball.radius=1.45*look.tall;
      if(!view.intersectsSphere(ball))continue;
      let level=p.level??2;
      if(size>edge[1])close++;
      const at=i=>edge[i]*(i<2?press:1);
      while(level<4&&size<at(level)*.94)level++;
      while(level>0&&size>at(level-1)*1.06)level--;
      p.level=level;stats.drawn++;if(level===0&&!bare)near.offer(p,d,slot);
      // As long as one part of the fine form is held back the simple form stands in for it, so that nobody is seen in pieces.
      const form=level<2&&!look.parts.every(q=>there(q,level))?2:level;
      if(bare);
      else if(form<2)for(const q of look.parts)push(q,form,slot);
      else push(look.whole,form-2,slot);
      if(form<2||there(look.whole,form-2))for(const q of bare?p.only:p.things)if(d<q.far)push(q,q.over?form:q.levels[1]&&size<110?1:0,slot);
    }
    stats.people=n;stats.close=close;stats.draws=0;stats.triangles=0;stats.shadow=0;
    for(const p of parts.values())p.levels.forEach((m,i)=>{
      if(!m)return;
      const c=p.n[i]||(warming&&i<2?1:0);m.visible=c>0;m.geometry.instanceCount=c;
      if(!c)return;
      const a=m.geometry.attributes.slot;a.clearUpdateRanges();a.addUpdateRange(0,c);a.needsUpdate=true;
      stats.draws++;stats.triangles+=c*(m.geometry.index??m.geometry.attributes.position).count/3;
    });
    for(const [k,c] of Object.entries(casters))c.forEach((v,i)=>{
      const m=wholes[k][i];m.userData.casters=v;m.visible=v>0;
      if(v){const a=m.geometry.attributes.slot;a.clearUpdateRanges();a.addUpdateRange(0,v);a.needsUpdate=true;stats.shadow+=v*m.geometry.index.count/3}
    });
    near.settle(data,COLUMNS,face);
    rows.needsUpdate=true;
  }
  /** Fine shadows for the nearest faces. Call it after draw, before the picture. */
  const fine=(renderer,sun)=>near.render(renderer,sun,parts);
  const thing=(name,sex)=>(OVER[name]===sex?over[name]:goods[`${name}|${sex}`])??null;
  // What src/living/cast.js needs to add faces of its own.
  const studio={skins,pixels,linear,collarCut,part,posed,shared,turning,dressed,lod,kit,hairOf,skinMaterial,flat,woolMaterial,cloth,grain,strands,swapUniforms,MAX};
  return {set warming(v){warming=v},
    /** The near forms that the card cannot draw yet. Whoever comes near meanwhile is shown in the far form. */
    unready:drawable=>[...parts.values()].flatMap(p=>p.levels.slice(0,2)).filter(m=>m&&(m.layers.mask===0||!drawable(m))).map(m=>m.name),
    group,parts,robes,sexes,draw,sunlight:fine,near,stats,thing,report,studio,kin:K,has:n=>parts.has(n),part:n=>parts.get(n)};
}
