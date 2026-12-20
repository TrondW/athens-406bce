// The WebGL path shares the live pose, diction and eye measurements used by
// acting.js. Work entirely in bind space. The standard vertex chunks rotate
// both the position and normal by the instance matrix exactly once.
import {MeshDepthMaterial} from 'three';
import {expression,heldObject} from './acting.js';
import {gaitTexture,trialGait} from './gait.js';

const rigged = /* glsl */`
uniform vec3 acmEye;
uniform vec4 acmExpression;
#ifdef ACM_FACE
  uniform vec3 acmSide,acmUp,acmFront;
  uniform float acmLip,acmSpacing;
#endif
#ifdef ACM_GAIT
  uniform sampler2D acmSteps;
  uniform float acmStagger;
#endif
#ifdef ACM_PLAYER
  uniform float acmPhase;
#endif

vec3 acmPose(vec3 p,inout vec3 n,vec4 m,vec3 gaze,float t){
  float seed=m.y;
  float speed=clamp(m.x,0.,1.);
  float voice=clamp(-m.x,0.,1.);
  vec4 speech=acmExpression*voice;
  vec3 off=p-acmEye;
  float body=smoothstep(.74,1.38,p.y);
  float neck=smoothstep(-.20,-.10,off.y);
  float breath=sin(1.86*t+seed)*body;
  float phase=t*(4.45+fract(2.17*seed)*1.25)+seed;
  float stepSize=.218;
  #ifdef ACM_PLAYER
    phase=acmPhase;
    stepSize=.337;
  #endif
  const bool drape=ACM_DRAPE;
  float lr=2.*smoothstep(-.064,.064,p.x)-1.;
  float leg=acmFade(.06,.93,p.y);
  float hand=smoothstep(.135,.218,abs(p.x))*smoothstep(.68,.87,p.y)*acmFade(1.01,1.38,p.y);
  float swing=sin(phase)*speed;
  float flight=max(0.,cos(phase)*lr)*speed;
  float headTurn=.089*sin(.91*t+seed)+.048*sin(1.72*t+4.*seed);
  float twist=-.115;
  vec3 d=vec3(swing*body*.019+breath*.006,
    flight*leg*(drape?.027:.088)+swing*swing*smoothstep(.08,.88,p.y)*.027+
      hand*(speech.w*.024+voice*.036)+breath*.004,
    swing*lr*leg*(drape?.086:stepSize)+flight*leg*(1.-leg)*(drape?.09:.24)-swing*lr*hand*.074);

  #ifdef ACM_GAIT
    // The optional path-driven gait stores the cycle row, ease and phase
    // in m.x. Sample the same ankle and knee curves as stridePose().
    if(m.x>=2.){
      float code=floor(m.x)-2.,row=floor(code/128.),f=fract(m.x);
      speed=(code-row*128.)/127.;
      float wave=(f-.029)*6.28318530718;
      swing=cos(wave)*speed;
      float side=smoothstep(-.043,.043,p.x);
      vec2 uv=vec2(f+.5/128.,(row+.5)/3.);
      vec4 stride=mix(textureLod(acmSteps,uv+vec2(.5,0.),0.),textureLod(acmSteps,uv,0.),side)*speed;
      float ankle=acmFade(.155,.52,p.y),hip=smoothstep(.52,.925,p.y);
      float knee=1.-hip-ankle;
      float shift=(2.*side-1.)*speed;
      float fore=(stride.x-shift*acmStagger)*ankle+(stride.z-shift*acmStagger*.45)*knee;
      d.x=sin(wave)*speed*.033*smoothstep(.16,.95,p.y)*(1.-.69*smoothstep(1.,1.69,p.y))
        -shift*(ankle+.58*knee)*(drape?.011:.043)+breath*.004;
      d.y=(stride.y*ankle+stride.w*knee)*(drape?.31:1.)+(-.032*cos(2.*wave)-.027)*speed*hip+breath*.004;
      d.z=fore*(drape?.36:1.)-swing*lr*hand*.09;
    }
    twist=.094;
    float lookAt=fract(t/(4.8+4.*fract(2.44*seed))+seed);
    float reach=smoothstep(.11,.18,lookAt)*acmFade(.34,.48,lookAt);
    headTurn=.23*headTurn+(2.*step(.5,fract(4.53*seed))-1.)*(.16+.16*fract(7.71*seed))*reach;
  #endif

  float rest=1.-speed;
  float turn=sin(4.49*seed)*.225*body*(1.-neck)*rest+swing*body*twist+
    headTurn*neck*(1.-.7*voice)*(1.-.82*gaze.z)+speech.w*body*.043+
    gaze.x*mix(body*.28,1.,neck);
  float tilt=neck*voice*(.033*sin(2.9*seed)+.022*speech.z);
  float nod=neck*(breath*.021+speech.w*.063+gaze.y);
  vec3 v=p-(acmEye-vec3(0.,.084,.078))*neck;
  vec3 turned=acmYaw(v,turn);
  d+=turned-v+vec3(-v.y*tilt,v.x*tilt,body*speed*.038);
  #ifdef ACM_GAZE
    d+=acmPitch(turned,nod)-turned;
  #else
    d.yz+=vec2(-v.z,v.y)*nod;
  #endif
  n=acmPitch(acmYaw(n,turn),nod);

  #ifdef ACM_HERO
    float identity=fract(5.39*seed)-.5;
    d.xy+=off.xy*neck*identity*vec2(.14,-.085);
    float shift=sin(.62*t+2.6*seed);
    float lean=(.043*sin(7.21*seed)+.021*shift+.006*breath)*rest;
    d.x+=smoothstep(.1,.99,p.y)*acmFade(1.,1.71,p.y)*lean;
    d.y+=off.x*lean*body*1.12;
    #if !defined(ACM_GAIT) && !defined(ACM_GAZE)
      d.z+=leg*lr*lean*1.48;
    #endif
    #ifdef ACM_PANEL
      // The G channel marks the optional mantle and its clasp.
      d+=vec3(-off.x,1.19-p.y,-p.z-.054)*step(.62,fract(seed*2.52))*color.g;
    #endif
    float shrug=smoothstep(.078,.19,abs(off.x))*body*(1.-neck);
    d.y+=shrug*lr*(shift*.011+speech.z*.014)-smoothstep(.044,.176,abs(off.x))*body*acmFade(-.11,-.03,off.y)*.021;

    #ifdef ACM_COPYIST
      // Pivot each hand about its own elbow. The grip and its roll use
      // exactly the same rigid transform, including in the shadow map.
      float left=step(0.,p.x);
      float weight=1.;
      #ifdef ACM_SKIN
        weight=smoothstep(.045,.192,p.z)*smoothstep(.69,.82,p.y)*acmFade(1.105,1.21,p.y);
      #endif
      vec3 elbow=mix(vec3(-.21,1.096,-.012),vec3(.152,1.067,-.018),left);
      float drift=sin(.97*t+seed+2.19*left)*(.022*sin(.37*t+seed)+.053);
      float pitch=drift+mix(.12,.055,left)+gaze.z*.082+voice*mix(.105,.30,left)+
        speech.w*mix(.062,.17,left)-swing*(2.*left-1.)*.14;
      float yaw=sin(4.49*seed)*.115*rest+gaze.x*.14+speech.w*.023-swing*.058;
      float spread=mix(-.08,.11+voice*.18+speech.z*.1,left);
      vec3 translated=acmYaw(elbow,yaw)+vec3(lean*.89+swing*.009,
        breath*.003+lean*elbow.x*.56,swing*swing*.014);
      d=mix(d,translated+acmYaw(acmPitch(p-elbow,-pitch),yaw+spread)-p,weight);
      n=normalize(mix(n,acmYaw(acmPitch(normal,-pitch),yaw+spread),weight));
    #elif defined(ACM_ARM)
      vec3 bodyMotion=d;
      float extend=smoothstep(.125,.24,p.z)*acmFade(1.32,1.51,p.y);
      float armAngle=extend*(identity*.54+.067*sin(1.45*t+4.*seed)+voice*.24+speech.w*.12);
      armAngle*=smoothstep(.58,.76,p.y);
      vec3 arm=p-vec3(0.,1.048,.074);
      d+=acmPitch(arm,-armAngle)-arm;
      d+=vec3(.024*lr,0.,.026)*smoothstep(.136,.20,abs(off.x))*acmFade(1.13,1.45,p.y)*smoothstep(.66,.90,p.y)*rest;
      float freeHand=smoothstep(.123,.172,off.x)*smoothstep(.56,.78,p.y)*acmFade(1.,1.33,p.y)*(1.-extend);
      float elbow=acmFade(.98,1.18,p.y)*smoothstep(.58,.73,p.y)*smoothstep(.132,.195,abs(off.x))*(1.-extend)*rest;
      float bend=sin(1.24*t+seed+lr*1.47)*.094+voice*.157+speech.w*.077+.14;
      d.yz+=(1.08-p.y)*elbow*vec2(1.-cos(bend),sin(bend));
      d+=freeHand*vec3(speech.w*.023+.019+identity*.045,voice*.045+.019,breath*.023+.042+voice*.055);
      #ifdef ACM_SKIRT
        // The leading thigh is as far outboard as the hanging wrist.
        // Limit the elbow gesture to projecting forearms and shoulders.
        float armReach=max(smoothstep(.186,.236,abs(off.x)),smoothstep(.060,.123,p.z));
        float sleeve=max(armReach,smoothstep(.91,1.03,p.y))*smoothstep(.63,.78,p.y);
        d=mix(bodyMotion,d,sleeve);
      #elif defined(ACM_SKIN)
        // The short tunics have wider stances. Below the belt the
        // projecting hand sits in front of both thighs.
        float sleeve=max(smoothstep(.064,.082,p.z),smoothstep(.969,.991,p.y))*smoothstep(.74,.85,p.y);
        d=mix(bodyMotion,d,sleeve);
      #endif
      #ifdef ACM_CARRY
        // Advance the walking stick with the opposite foot. The arm
        // follows its upper end. The pitch is about the planted tip.
        #ifdef ACM_STICK
          float grip=acmFade(-.244,-.164,p.x)*smoothstep(-.034,.035,p.z)*smoothstep(.82,1.,p.y)*acmFade(1.224,1.382,p.y);
          vec3 anchor=vec3(-.316,.015,.345);
          vec3 fulcrum=vec3(-.255,1.134,.05);
          float yaw=.19+.046*sin(.89*t+seed)+.042*gaze.x;
          float pitch=-.137*swing+.014*shift;
          vec3 pivot=fulcrum+acmYaw(anchor-fulcrum,yaw);
          float lift=max(0.,cos(phase));
          #ifdef ACM_GAIT
            if(m.x>=2.)lift=max(0.,-sin((fract(m.x)-.029)*6.28318530718));
          #endif
          pivot.y=-.001+.061*lift*lift*speed;
          pivot.z+=.21*swing;
          #ifdef ACM_SOLES
            pivot.y+=aCitSoles.x+dot(pivot.xz,aCitSoles.zw);
          #endif
          #ifndef ACM_SKIN
            // Seat the centreline inside the curled fingers.
            anchor=vec3(-.34,.015,.375);
            grip=1.;
          #endif
        #else
          #ifdef ACM_PITCHER
            vec3 anchor=vec3(-.102,.976,.348);
          #else
            vec3 anchor=vec3(-.139,.979,.264);
          #endif
          float forearm=acmFade(-.113,-.061,p.x)*smoothstep(-.042,.022,p.z);
          float fingers=acmFade(-.051,-.019,p.x)*smoothstep(.071,.206,p.z);
          float grip=max(forearm,fingers)*smoothstep(.881,.938,p.y)*acmFade(1.112,1.285,p.y);
          #ifndef ACM_SKIN
            // The jug shares its material with two shoulder pins.
            grip=1.-step(1.22,p.y);
          #endif
          float yaw=.082*sin(1.07*t+seed)+gaze.x*.14;
          float pitch=-.058-.043*shift-.067*voice+.061*swing;
          vec3 pivot=anchor+vec3(.65*lean-.022+gaze.x*.025,
            .013*shift+.044*voice+.016*speech.w,.035+.025*voice+.03*swing);
          #if defined(ACM_PITCHER) && defined(ACM_SKIN)
            // The open palm spans the ordinary forearm depth mask. Turn
            // the entire hand about the elbow, blending above the wrist.
            if(p.x>=0.){
              d=bodyMotion;
              float inset=.034*acmFade(.915,1.044,p.y);
              grip=smoothstep(.196,.204,p.x-inset)*smoothstep(.795,.828,p.y)*acmFade(1.01,1.18,p.y);
              anchor=vec3(.245,1.052,-.056);
              float shoulder=.112*sin(4.49*seed)*rest+.139*gaze.x-.055*swing+.021*speech.w;
              float inhale=sin(1.86*t+seed);
              float armLean=(.043*sin(7.21*seed)+.021*shift+.003*inhale)*rest;
              pivot=acmYaw(anchor,shoulder)+vec3(.95*armLean+.007+.008*swing,
                .002*inhale+.109*armLean-.007+.007*shift+.024*swing*swing+.023*voice+.01*speech.w,
                .016+.002*speed-.049*swing);
              yaw=shoulder+.09+.104*voice+.056*speech.z;
              pitch=-.083-.072*sin(1.23*t+seed)-.175*voice-.14*speech.w+.18*swing-.12*identity;
            }
          #endif
        #endif
        #if defined(ACM_SKIN) && !defined(ACM_SKIRT)
          grip*=sleeve;
        #endif
        d=mix(d,pivot+acmPitch(acmYaw(p-anchor,yaw),pitch)-p,grip);
        n=normalize(mix(n,acmPitch(acmYaw(normal,yaw),pitch),grip));
      #endif
    #endif

    #ifdef ACM_FACE
      float x=dot(off,acmSide),y=dot(off,acmUp),z=dot(off,acmFront);
      float face=smoothstep(-.054,-.012,z);
      #if defined(ACM_SKIN) || defined(ACM_EYES)
        float period=fract(seed*1.62)*1.93+2.86;
        float at=fract(t/period+seed)*period;
        float blink=smoothstep(0.,.068,at)*acmFade(.078,.19,at);
        #ifdef ACM_EYES
          float look=sin(1.34*t+seed)+.67*sin(.69*t+seed*3.2);
          d.x+=(smoothstep(-.13,.13,look)-.5)*(.00186-voice*.00114)*(1.-gaze.z*.48);
          d.y+=speech.z*.00034-(y+.0015)*blink*.88;
          d.z-=blink*.004;
        #else
          float lid=face*acmFade(.010,.021,abs(abs(x)-acmSpacing))*acmFade(.007,.018,abs(y));
          d.y-=(y+.0015)*lid*blink*1.03;
        #endif
      #endif
      #if defined(ACM_SKIN) || defined(ACM_BEARD)
        float corner=smoothstep(.009,.020,abs(x))*acmFade(.024,.04,abs(x))*acmFade(.002,.017,abs(y-acmLip))*face;
        float hinge=y-acmLip-abs(x)*.078;
        float jaw=face*acmFade(.016,.054,abs(x))*acmFade(-.005,.001,hinge)*smoothstep(-.164,-.101,y);
        float pout=speech.y*face*acmFade(.005,.024,abs(y-acmLip))*acmFade(.016,.037,abs(x));
        float upper=face*acmFade(.007,.021,abs(x))*acmFade(.001,.008,abs(hinge-.003));
        d.x-=x*pout*.065;
        d.y+=corner*(speech.w*.0011+voice*.0003)+(upper*.00065-jaw*.0056)*speech.x;
        d.z+=pout*.0015-jaw*speech.x*.0013;
      #endif
      #if defined(ACM_BROWS) || defined(ACM_SKIN)
        float brow=face*acmFade(.004,.018,abs(y-.015))*acmFade(.015,.032,abs(abs(x)-.031));
        d.y+=brow*.0029*(1.-lr*.27)*speech.z;
      #endif
    #endif
  #endif
  #if defined(ACM_SOLES) && !(defined(ACM_STICK) && !defined(ACM_SKIN))
    float grade=mix(aCitSoles.x,aCitSoles.y,step(0.,p.x))+dot(p.xz,aCitSoles.zw);
    d.y+=grade*acmFade(.11,.56,p.y);
  #endif
  return d;
}
`;

// Unrigged crowd scans retain the phase-derived postures and applause cues
// from buildSculptedCitizenPositionNode, including the seated arm masks.
const sculpted = /* glsl */`
#ifdef ACM_SEATED
  uniform float acmChorus;
#endif
vec3 acmPose(vec3 p,inout vec3 n,vec4 m,vec3 gaze,float t){
  float seed=m.y, h=p.y;
  #ifdef ACM_SEATED
    float response=smoothstep(fract(seed*5.73)*.56,.94,acmChorus)*m.x;
    float pose=fract(seed*3.713);
    float side=step(.5,fract(seed*7.19))*2.-1.;
    float upper=smoothstep(.44,1.08,h),head=smoothstep(.86,1.20,h);
    float lap=smoothstep(.46,.66,h)*acmFade(.84,1.02,h);
    float fwd=1.-step(.22,pose),turn=step(.22,pose)-step(.46,pose);
    float sit=step(.46,pose)-step(.66,pose),hand=step(.66,pose)-step(.84,pose);
    float back=step(.84,pose);
    float angle=side*((turn*.68+sit*.30+fwd*.22-back*.24)*upper+(turn*.32+fwd*.24-back*.24)*head);
    float arm=smoothstep(.14,.21,p.x*side)*smoothstep(.48,.78,h)*acmFade(.95,1.08,h);
    n=acmYaw(n,-angle);
    return acmYaw(p,-angle)-p+vec3(
      side*(upper*(sit*.088+hand*.042+turn*.052)+head*(fwd*.036-back*.042))+sin(t*1.15+seed)*upper*.010,
      head*(-.026*fwd-.014*sit)-lap*sit*.032+arm*(hand*.032+turn*.014)
        +response*(upper*(sin(t*7.+seed)*.025+.052)+arm*(hand+turn)*.114),
      upper*(fwd*.185+sit*.075-back*.125)+lap*(fwd*.065+sit*.055)+arm*(hand*.028+fwd*.022)
        +cos(.95*t+seed*1.5)*upper*.008+response*head*.068);
  #elif defined(ACM_GUARD)
    return smoothstep(.85,1.65,h)*vec3(.006*cos(.75*t+seed),0.,.008*sin(1.35*t+seed));
  #else
    float pose=fract(seed*4.371),side=2.*step(.5,fract(seed*8.13))-1.;
    float walk=smoothstep(.25,.55,m.x),idle=acmFade(.05,.25,m.x);
    float stride=mix(side*(.88+.12*sin(t*2.2+seed)),sin(t*(3.8+1.8*fract(seed*2.17))+seed*3.7),
      smoothstep(.9,.98,m.x)*smoothstep(.02,.10,t));
    float lr=2.*smoothstep(-.045,.045,p.x)-1.;
    float middle=smoothstep(.45,.95,h)*acmFade(1.20,1.55,h);
    float upper=smoothstep(.76,1.48,h),head=smoothstep(1.38,1.66,h);
    float rest=(1.-step(.25,pose))*idle,speak=(step(.25,pose)-step(.50,pose))*idle;
    float bow=(step(.50,pose)-step(.75,pose))*idle,shop=step(.75,pose)*idle;
    float angle=upper*(stride*walk*.16+side*(speak*.14+shop*.16+rest*.09))+side*head*(rest*.08+bow*.07);
    float leg=smoothstep(.02,.14,h)*acmFade(.68,.86,h);
    float arm=smoothstep(.68,.88,h)*acmFade(1.12,1.28,h)*smoothstep(.12,.15,abs(p.x));
    n=acmYaw(n,-angle);
    return acmYaw(p,-angle)-p+vec3(
      side*((rest*.042+shop*.030)*middle+(-.024*rest+shop*.040)*upper)+
        upper*(stride*walk*.016+.009*sin(t*1.15+seed)),
      -.022*head*bow+walk*(max(0.,-stride*lr)*acmFade(.02,.14,h)*.024+abs(stride)*smoothstep(.42,.88,h)*.014),
      upper*(bow*.085+shop*.045+walk*.055+.008*cos(.95*t+seed*1.6))+head*idle*.026+
        stride*lr*walk*(leg*.056-arm*.028)+sin(t*2.1+seed*2.7)*arm*(speak+shop*.6)*.022);
  #endif
}
`;

const helpers = /* glsl */`
uniform float acmTime;
float acmFade(float a,float b,float x){return 1.-smoothstep(a,b,x);}
vec3 acmYaw(vec3 v,float a){
  float c=cos(a),s=sin(a);
  return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);
}
vec3 acmPitch(vec3 v,float a){
  float c=cos(a),s=sin(a);
  return vec3(v.x,v.y*c-v.z*s,v.z*c+v.y*s);
}
`;

function poseSource({rig,slotName:slot,seated,role,phaseUniform,chorusUniform,motionUniform},attrs,clock){
  const flags=[];
  const set=key=>flags.push('#define ACM_'+key);
  const uniforms={acmTime:clock};
  if(attrs.aCitMotion)flags.push('attribute vec4 aCitMotion;');
  else{
    flags.push('uniform vec4 acmMotion;');
    uniforms.acmMotion=motionUniform;
  }
  if(attrs.aCitGaze)flags.push('attribute vec3 aCitGaze;');
  if(rig){
    uniforms.acmExpression=expression;
    uniforms.acmEye={value:rig.eye};
    flags.push('#define ACM_DRAPE '+Boolean(rig.longDrape && (slot==='mat_chiton'||slot==='mat_himation')));
    if(phaseUniform){
      set('PLAYER');
      uniforms.acmPhase=phaseUniform;
    }
    if(attrs.aCitGaze){
      set('GAZE');
      if(attrs.aCitSoles&&['mat_skin','mat_leather','mat_prop_wood'].includes(slot)){
        flags.push('attribute vec4 aCitSoles;');
        set('SOLES');
      }
    }
    else if(!phaseUniform && trialGait){
      set('GAIT');
      uniforms.acmSteps={value:gaitTexture()};
      uniforms.acmStagger={value:rig.stagger??0};
    }
    if(rig.hero){
      set('HERO');
      if(rig.tailored && attrs.color)set('PANEL');
      if(['mat_skin','mat_brows','mat_eyes','mat_beard'].includes(slot)){
        set('FACE');
        set(slot.slice(4).toUpperCase());
        uniforms.acmSide={value:rig.side};
        uniforms.acmUp={value:rig.up};
        uniforms.acmFront={value:rig.front};
        uniforms.acmLip={value:rig.lip};
        uniforms.acmSpacing={value:rig.spacing};
      }
      if(rig.groomed && ['mat_skin','mat_prop_papyrus','mat_prop_wood'].includes(slot))set('COPYIST');
      else if(slot==='mat_skin'||slot.startsWith('mat_prop'))set('ARM');
      if(slot==='mat_skin' && rig.longDrape)set('SKIRT');
      const carried=heldObject(rig,slot);
      if(carried){
        set('CARRY');
        if(carried==='stick')set('STICK');
        if(carried==='pitcher')set('PITCHER');
      }
    }
  }else if(seated){
    set('SEATED');
    uniforms.acmChorus=chorusUniform??{value:0};
  }else if(role==='hoplite')set('GUARD');
  const source=flags.join('\n')+helpers+(rig?rigged:sculpted);
  const setup=`
    vec3 acmN=normal;
    vec4 acmState=${attrs.aCitMotion?'aCitMotion':'acmMotion'};
    vec3 acmDelta=acmPose(position,acmN,acmState,${attrs.aCitGaze?'aCitGaze':'vec3(0.)'},acmTime);
    #ifdef USE_INSTANCING
      // Deltas in acting.js use metres and actor yaw after instancing.
      // Undo scale and seated pitch/roll before Three applies them again.
      mat3 acmBasis=mat3(instanceMatrix);
      vec3 acmScale2=vec3(dot(acmBasis[0],acmBasis[0]),dot(acmBasis[1],acmBasis[1]),dot(acmBasis[2],acmBasis[2]));
      acmDelta.xz=mat2(acmState.z,-acmState.w,acmState.w,acmState.z)*acmDelta.xz;
      acmDelta=(acmDelta*acmBasis)/max(vec3(1e-8),acmScale2);
    #endif
  `;
  return {uniforms,source,setup,key:flags.join('/')};
}

function bind(material,{uniforms,source,setup,key}){
  const compile=material.onBeforeCompile;
  const previous=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>previous+'/citizen-motion-1/'+key;
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+source)
      .replace('#include <uv_vertex>','#include <uv_vertex>\n'+setup)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=acmN;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=acmDelta;');
  };
}

// One pose program per material variant. Cached district materials share the
// depth material too, but read the current mesh's own instance attributes.
const installed=new WeakMap();
export function installCitizenMotion(material,mesh,clock){
  const info=material.userData.citizen??mesh.material?.userData?.citizen;
  const attrs=mesh.geometry.attributes;
  if(!info || !(attrs.aCitMotion || info.motionUniform?.value?.isVector4))return;
  if(!installed.has(material)){
    const pose=poseSource(info,attrs,clock);
    bind(material,pose);
    const depth=new MeshDepthMaterial();
    depth.vertexColors=Boolean(info.rig?.tailored && attrs.color);
    bind(depth,pose);
    material.addEventListener('dispose',()=>depth.dispose());
    installed.set(material,depth);
  }
  mesh.customDepthMaterial=installed.get(material);
}
