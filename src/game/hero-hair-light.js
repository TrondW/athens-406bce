// The shaders of Lykos' hair (hero-hair.js): ribbons as wide as a few hairs that always face the lens. Each knows the share
// of a pixel it really covers. Drawn twice: first what covers a pixel by more than half, solid, with depth, before the sky;
// then, after the sky, only the rest, softly laid over it. So the order in which the hairs come does not matter.
//
// Light on one hair: a white sheen off its scales, a second, tinted one a little nearer the root, and the glow when the
// light comes from behind. Marschner et al., "Light Scattering from Human Hair Fibers" (SIGGRAPH 2003), in the short form
// of Karis, "Physically Based Hair Shading in Unreal" (SIGGRAPH 2016 course), as in living/hair-light.js.
// Light among the hairs: how thick the hair is lies in a small box of numbers round the head (hairBox in hero-hair.js).
// Each point looks through it towards the sun, and so does the skin of brow, temples and nape under it (shadeMaterial).
// Lamplight: the city adds it to the finished picture (gl-optics-shaders.js), from the depth and one normal a pixel, and knows
// nothing of hairs. So the hair works out for itself what the two strongest lamps do to it (hairLamps below), marks itself as
// hair in the fourth channel (HAIR in gl-own-normal.js), and divides by the little that this pass gives to hair, a tenth of every lamp.
import * as T from 'three';
import {HAIR} from '../core/gl-own-normal.js';

export const GUIDES=14;
const box=/* glsl */`
  uniform highp sampler3D hairBox;uniform vec3 boxAt,boxSize;
  // r the hair there, g the skull, b the hair softened over a centimetre and a half. Outside the box there is none.
  vec3 hairThick(vec3 p){vec3 q=(p-boxAt)/boxSize;return textureLod(hairBox,q,0.).rgb;}
`;
const lampBox=/* glsl */`
  // Where the three strongest lamps stand, seen from the eye, and how strong; how much of the first two is worked out hair by
  // hair; the others together: where from, and how much; the light of a lamp, and the same through the light of the sky.
  uniform vec4 hairLamp[3],hairLampRest;uniform vec2 hairLampHard;uniform vec3 hairLampHue,hairLampGain;uniform float hairLampOn;
  float hairLampFar(float d2){float w=max(0.,1.-d2/340.);return w*w/(d2+.22);}
`;
const vertexHead=/* glsl */`
  attribute vec4 along,bulk,own,sway;
  #ifndef HAIR_CHIN
    attribute vec4 pull,tint;
  #endif
  uniform float hairUnit,hairTall,hairShare,hairWiden,hairWet,hairTime,hairFlutter;
  uniform vec3 hairGuide[${GUIDES}],hairOrigin;
  uniform vec4 hairHat; // the plane of a rim in the space of the head, w its height; above it the hair lies flat
  varying vec3 vAlong,vLamp;varying vec4 vRun,vLit;varying float vAlone;
  ${lampBox}${box}
  #if NUM_DIR_LIGHTS > 0 && !defined(HAIR_LIGHTS)
    #define HAIR_LIGHTS
    struct DirectionalLight{vec3 direction;vec3 color;};
    uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
  #endif
  // How much sunlight arrives at p through the hair on the way.
  float hairThrough(vec3 p,vec3 l){
    vec3 a=hairThick(p+l*.0030)*.0036+hairThick(p+l*.0068)*.0042+hairThick(p+l*.0118)*.0058+hairThick(p+l*.0185)*.0078+hairThick(p+l*.028)*.011+hairThick(p+l*.042)*.016;
    float d=a.r+a.g;
    return exp(-d*150.);
  }
`;
// Where the ribbon runs: its own place, what wind and stride do to it, and drawn together when it is wet.
const moved=/* glsl */`
  vec3 transformed=position;
  #ifndef HAIR_CHIN
  {
    float run=own.x,slack=sway.w*run*(.35+.65*run);
    vec3 push=mix(hairGuide[int(sway.x*255.+.5)],hairGuide[int(sway.y*255.+.5)],sway.z)*(.55+.9*own.z);
    float beat=hairTime*(5.+7.*own.z)+own.y*40.;
    // Locks of a finger's breadth move as one in a gust, each in its own time; single hairs tremble a little in them.
    vec3 lockAt=(transformed-along.xyz*run*.03*hairUnit)/hairUnit*vec3(190.,120.,170.);float gust=sin(hairTime*6.1+lockAt.x+lockAt.y)*sin(hairTime*3.7+lockAt.z-1.3*lockAt.y);
    push*=1.+min(hairFlutter*400.,.8)*gust;
    push+=hairFlutter*(vec3(sin(beat),.6*sin(1.7*beat+1.),cos(1.3*beat))*(.15+.45*own.y)+bulk.xyz*max(gust,0.)*1.6);
    // A storm gets under whole locks, lifts them and lays them down again; between them the hair parts.
    push+=bulk.xyz*max(hairFlutter-.0020,0.)*gust*step(0.,gust)*11.;
    push*=slack;push-=bulk.xyz*min(dot(push,bulk.xyz),0.)*.8;
    // Wet: the strands stick together and lie down.
    push+=(pull.xyz*.016*.86*smoothstep(.0,.55,run)-bulk.xyz*pull.w*.04*.46)*hairWet*(1.-.35*run);
    vec3 here=transformed/hairUnit+hairOrigin,out_=here-vec3(0.,1.70,.005);
    float under=smoothstep(-.012,.010,dot(here,hairHat.xyz)-hairHat.w);
    push=mix(push,-normalize(out_)*max(pull.w*.04-.0035,0.),under);
    transformed+=push*hairUnit;
  }
  #else
    transformed+=chinMove();
  #endif
`;
const ribbon=/* glsl */`
  vec4 mvPosition=vec4(transformed,1.);
  vec3 hairDir=along.xyz;
  #ifdef USE_SKINNING
    hairDir=mat3(skinMatrix)*hairDir;
  #endif
  mvPosition=modelViewMatrix*mvPosition;
  vAlong=normalize(mat3(modelViewMatrix)*hairDir);
  vec3 hairSide=cross(vAlong,normalize(mvPosition.xyz));hairSide/=max(length(hairSide),1e-3);
  float hairPixel=-mvPosition.z*2./(projectionMatrix[1][1]*hairTall);
  // Far away fewer hairs are drawn, and each of them is wider.
  float stays=clamp((hairShare*1.12-own.y)/(.12*hairShare),0.,1.);
  float shape=HAIR_SHAPE;
  #ifndef HAIR_CHIN
    // Before the ear they do not all end on one line, like a brush: each thins out at a height of its own, and between their ends the stubble begins.
    vec3 burn=transformed/hairUnit+hairOrigin;
    shape*=mix(1.,smoothstep(0.,.013,burn.y-1.6485-.019*fract(own.y*37.)),smoothstep(.050,.057,abs(burn.x))*smoothstep(.010,.016,burn.z));
  #endif
  float broad=.5*shape*stays*hairWiden*mix(1.,.82,hairWet)/hairPixel,reach=max(broad,.5)+.5;
  if(stays<=0.)reach=0.;
  mvPosition.xyz+=hairSide*along.w*reach*hairPixel;
  gl_Position=projectionMatrix*mvPosition;
  #ifdef HAIR_CHIN
    vRun=vec4(along.w*reach,broad,own.x,own.z);
  #else
    // How light the hair is in the pictures of him: each for itself near by, tuft by tuft from where one ribbon stands for many.
    vRun=vec4(along.w*reach,broad,own.x,mix(tint.x,tint.y,smoothstep(.55,.12,hairShare)));
  #endif
  vec3 hairSun=vec3(0.,1.,0.);
  #if NUM_DIR_LIGHTS > 0
    hairSun=directionalLights[0].direction;
  #endif
  #if defined(HAIR_CHIN)||defined(HAIR_RIM)
    vLit=vec4(1.,1.,own.y,1.);
  #else
    vLit=vec4(stays>0.?hairThrough(transformed/hairUnit+hairOrigin,normalize(hairSun*mat3(modelViewMatrix))):0.,bulk.w,own.y,smoothstep(.074,.098,transformed.z/hairUnit+hairOrigin.z)*smoothstep(-.004,.014,transformed.x/hairUnit+hairOrigin.x));
    vLamp=vec3(0.);vAlone=0.;
    if(hairLampOn>0.&&stays>0.){
      vec3 here=transformed/hairUnit+hairOrigin;
      // Behind a loose hair on his outline lies the street and not his skin. Over the brow and behind the ears that is sure; before the temples it is not.
      vAlone=(1.-smoothstep(.25,.60,abs(dot(normalize(vNormal),normalize(mvPosition.xyz)))))*max(smoothstep(1.742,1.762,here.y),smoothstep(.030,.0,here.z));float all=.10/.38*hairLampRest.w;
      for(int i=0;i<3;i++){
        vec3 to=hairLamp[i].xyz-mvPosition.xyz;float d2=max(dot(to,to),.0001);to*=inversesqrt(d2);
        all+=.10*hairLamp[i].w*hairLampFar(d2);
        if(i<2&&hairLamp[i].w>0.){float t=hairThrough(here,normalize(to*mat3(modelViewMatrix)));if(i==0)vLamp.x=t;else vLamp.y=t;}
      }
      vLamp.z=all;
      // The thin ends over the bare brow have no hair behind them that swallows the light: they shone like gold wire.
      vLamp.xy*=1.-HAIR_GILT*smoothstep(.35,.85,own.x)*smoothstep(.084,.098,here.z)*smoothstep(1.768,1.750,here.y);
    }
  #endif
`;
const fragmentHead=/* glsl */`
  varying vec3 vAlong,vLamp;varying vec4 vRun,vLit;varying float vAlone;uniform float hairWet,hairSolid,hairFar,hairMeter;
  ${lampBox}
  vec3 hairAlong,hairTone,hairBody;float hairLean,hairShine,hairOpen,hairDay=1.,hairSun=-1.,hairNoon=0.,hairArrives=0.,hairPit=1.,hairCover;
  float hairHash(float n){return fract(sin(n)*43758.5453);}
  float hairBell(float wide,float x){return exp(-.5*x*x/(wide*wide))/(2.5066*wide);}
  float hairMirror(float c){return .0465+.9535*pow(1.-c,5.);}
`;
const strandHead=/* glsl */`
  // One hair in the light of direction L, seen from V: what its scales mirror and what has gone through it once more; and the glow against the light.
  void hairStrand(vec3 L,vec3 V,out vec3 sheen,out vec3 glow){
    float sl=clamp(dot(hairAlong,L),-1.,1.),sv=clamp(dot(hairAlong,V),-1.,1.),cl=sqrt(max(1.-sl*sl,1e-4)),cv=sqrt(max(1.-sv*sv,1e-4));
    float turn=clamp((dot(L,V)-sl*sv)/(cl*cv),-1.,1.),halfTurn=sqrt(max(.5+.5*turn,0.)),tilt=cos(.5*abs(asin(sv)-asin(sl)));
    float lean=sl+sv+hairLean,wide=mix(1.,.55,hairWet);
    vec3 white=vec3(hairBell(.25*wide,lean+.095)*.25*halfTurn*hairMirror(sqrt(saturate(.5+.5*dot(L,V))))*(1.+1.5*hairWet));
    vec3 gold=hairBell(.26*wide,lean-.155)*exp(17.*turn-16.78)*hairMirror(tilt*.5)*pow2(1.-hairMirror(tilt*.5))*pow(hairTone,vec3(1./tilt));
    // Many hairs side by side spread the second light round them.
    gold+=hairBell(.36,lean-.12)*.0125*(.4+.6*halfTurn)*pow(hairTone,vec3(.72));
    sheen=(white*HAIR_WHITE*mix(vec3(1.,.775,.525),vec3(1.),hairWet)+gold*HAIR_GOLD)*hairShine;
    glow=hairBell(.110,lean-.045)*exp(-3.65*turn-3.98)*pow(hairTone,vec3(.55/tilt));glow/=1.+2.2*max(glow.r,glow.g);glow*=HAIR_GLOW;
  }
`;
const strandLight=/* glsl */`
  vec3 sheen,glow;hairStrand(directLight.direction,geometryViewDir,sheen,glow);
  float face=dot(geometryNormal,directLight.direction),sl=dot(hairAlong,directLight.direction);
  // The sun's way through the hair is known; for a lamp the roundness of the head has to do.
  if(hairSun>=0.)hairNoon+=dot(directLight.color,vec3(.33));
  float through=hairSun>=0.?hairSun:smoothstep(-.35,.6,face)*mix(.25,1.,hairOpen);
  #ifdef HAIR_CHIN
    // Hair this short lies in the shade of the skin it stands on: with the light behind him it glitters nowhere on the face. Only on the last line of the jaw a little comes round.
    sheen*=smoothstep(.02,.40,face);glow*=.35*smoothstep(-.55,-.10,face)*(1.-smoothstep(.10,.34,dot(geometryNormal,geometryViewDir)));through*=smoothstep(-.30,.12,face);
  #endif
  #ifndef HAIR_CHIN
    // Against the light only the last hairs of his outline and the loose ends burn, in the red-brown that the light takes from hair. Through a
    // whole lock none of it comes: spread over all that the sun reaches, it made him straw blond up to a line where the box said shade.
    glow*=HAIR_BURN*smoothstep(.45,.98,hairOpen)*mix(.05,1.,max(smoothstep(.62,.08,dot(geometryNormal,geometryViewDir)),.45*smoothstep(.55,1.,vRun.z)));
  #endif
  if(hairSun>=0.)hairArrives+=dot(directLight.color,vec3(.33))*through*mix(.30,1.,smoothstep(-.5,.8,face));
  reflectedLight.directSpecular+=directLight.color*(sheen*HAIR_WARM*through*smoothstep(-.30,.35,face)+glow*through*through);
  reflectedLight.directDiffuse+=directLight.color*hairBody*RECIPROCAL_PI*through*mix(.30,1.,smoothstep(-.5,.8,face))*mix(.35,1.,sqrt(max(1.-sl*sl,0.)))*HAIR_BULK;
`;
// Two highlights, the glow and the shade in the hair from each of two lamps; the others light it softly from where most of them are.
const strandLamps=/* glsl */`
  // A lone fine hair lies on skin that this pass lights in full (rimMaterial marks only what covers more); on his outline it stands before the street, which gets none, and keeps what it has:
  // divided like the others these hairs were black, and by night his hair was a smooth cap.
  #ifdef HAIR_SOFT
    #define HAIR_LONE mix(mix(5.,0.,vAlone),1.,smoothstep(HAIR_LEAST_LIT-.12,HAIR_LEAST_LIT+.06,hairCover))
  #else
    #define HAIR_LONE 1.
  #endif
  #ifndef HAIR_CHIN
  if(hairLampOn>0.){
    vec3 lit=vec3(0.),sheen,glow,eye=normalize(vViewPosition);
    for(int i=0;i<3;i++){
      vec3 to=hairLamp[i].xyz+vViewPosition;float d2=max(dot(to,to),.0001),e=hairLamp[i].w*hairLampFar(d2),hard=i==0?hairLampHard.x:i==1?hairLampHard.y:0.;
      to*=inversesqrt(d2);float face=dot(normal,to),sl=dot(hairAlong,to),t=i==0?vLamp.x:vLamp.y;
      if(hard>0.){
        // A flame is small and near: on the side of his head that looks away from it there is no light, and no scale may glitter there like gold (the way through the hair knows nothing of his face).
        // What comes through from behind shows only in the last hairs of the edge, in their own brown.
        hairStrand(to,eye,sheen,glow);glow*=HAIR_EDGE*smoothstep(.55,.95,hairOpen);
        lit+=e*hard*mix(.22,1.,smoothstep(-.45,.25,face))*(PI*(.62*sheen*t*smoothstep(-.30,.35,face)+.55*glow*t*t)+hairBody*t*mix(.30,1.,smoothstep(-.5,.8,face))*mix(.35,1.,sqrt(max(1.-sl*sl,0.)))*HAIR_BULK);
      }
      lit+=e*hairBody*hairOpen*HAIR_LAMP*((1.-hard)*max(0.,.35+.65*face)+.10*hard);
    }
    lit+=hairBody*hairOpen*HAIR_LAMP*max(0.,hairLampRest.w+dot(hairLampRest.xyz,normal));
    outgoingLight=(outgoingLight+lit*hairLampHue)/(1.+hairLampGain*vLamp.z*HAIR_LONE);
  }
  #endif
`;
// Far away he has few hairs and no soft edges, and the picture darkens the hollows between them; so much lighter are they there.
const HAIR_AFAR='.5',HAIR_LEAST_LIT='.28';
const numbers={HAIR_WHITE:'.20',HAIR_GOLD:'3.0',HAIR_GLOW:'.9',HAIR_BULK:'.42',HAIR_SKY:'9.',HAIR_FILL:'1.9',HAIR_SHADE:'.95',HAIR_DUSK:'.55',HAIR_KNEE:'80.',HAIR_LAMP:'.55',HAIR_EDGE:'vec3(.40,.34,.26)',HAIR_HUE:'vec3(.425,.535,.82)',HAIR_RELIEF:'3.6',HAIR_LEAST:'vec3(.0640,.0460,.0310)',HAIR_PIT:'.34',HAIR_EVEN:'.80',HAIR_FEW:'.30',HAIR_SWOOP:'vec3(1.18,1.03,.84)',HAIR_GILT:'.55',HAIR_BURN:'vec3(1.05,.66,.40)',HAIR_WARM:'vec3(1.13,.92,.69)',HAIR_EVENING:'vec3(.90,.60,.40)'},beard={HAIR_WHITE:'.10',HAIR_WARM:'vec3(1.)',HAIR_GOLD:'.7',HAIR_GLOW:'.3',HAIR_BULK:'.45',HAIR_SKY:'.8',HAIR_FILL:'1.',HAIR_LAMP:'1.',HAIR_EDGE:'1.'};

/** Between lights of three.js: the sun gets the way through the hair, lamps do not. */
function sunFirst(){
  const begin=T.ShaderChunk.lights_fragment_begin,sunAt=begin.indexOf('getDirectionalLightInfo('),at=begin.indexOf('RE_Direct(',sunAt),after=begin.indexOf('}',at);
  if(sunAt<0||at<0||after<0)throw Error('Missing Three light hooks for hair');
  return begin.slice(0,at)+'hairSun=vLit.x;'+begin.slice(at,after)+'hairSun=-1.;'+begin.slice(after);
}
/**
 * The solid pass stands among the solid things, the soft one is laid over all of them and the sky.
 * The fourth channel of the picture tells the last steps what a pixel is (gl-optics-shaders.js, gl-own-normal.js). The solid
 * hair and the hull write .25 there: hair, no coarse contact shade; and where lamps burn, HAIR (see above). The soft edges and the stubble leave in it what lies under
 * them, the normal of the skin above all: mixed with a share of theirs it would be a number that says something else.
 * userData.ownNormal: the engine must not put a normal of its own into these shaders. To the soft pass the fourth
 * channel is how much of the pixel the hair covers, and with a number up to 65,504 in it the hair is a white lamp.
 */
const STRAND_SHAPE='(own.w*.001*mix(.8,1.,smoothstep(0.,.15,own.x))*(1.-.82*own.x*own.x*own.x))';
const MARK={blending:T.CustomBlending,blendSrcAlpha:T.OneFactor,transparent:false},KEEP={blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor},
  SOLID={...MARK,depthWrite:true,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendDstAlpha:T.ZeroFactor},SOFT={...MARK,depthWrite:false,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,...KEEP};

const coverage=/* glsl */`// The share of this pixel that the ribbon covers. One narrower than a pixel is drawn a pixel wide and thinner instead.
        float across=vRun.x,broad=vRun.y,seed=vLit.z*255.;
        hairCover=clamp(max(broad,.5)+.5-abs(across),0.,1.)*min(1.,2.*broad);
        float tone=vRun.w,fibre=0.;
        #ifdef HAIR_CHIN
          // Along the outline of the jaw a hundred hairs stand behind each other; the eye does not see a black line there.
          hairCover*=smoothstep(-.05,.55,dot(normalize(vNormal),normalize(vViewPosition)));
        #else
          // From near one sees the four or five hairs of a ribbon: each a little lighter or darker, each ending in its own place.
          float close_=smoothstep(.75,1.7,broad);
          if(close_>0.){
            float at=(across/broad*.5+.5)*4.+hairHash(seed)*2.,cell=floor(at),f=fract(at)-.5,h=hairHash(cell*7.13+seed*1.7),ends=.80+.24*hairHash(cell*3.1+seed);
            hairCover*=mix(1.,(1.-smoothstep(ends-.06,ends+.05,vRun.z))*(1.-.55*smoothstep(.22,.5,abs(f))*smoothstep(.25,1.,vRun.z)),close_);
            tone+=close_*((h-.5)*.26-.17*f*f);fibre=close_*(hairHash(cell*5.7+seed*2.3)-.5);
          }
          hairCover*=1.-.55*smoothstep(.80,1.,vRun.z);
        #endif
`;

export function strandMaterial({color,uniforms,chin=false,soft=false,name='hair',roughness=.75}){
  const m=new T.MeshStandardMaterial({name,color,roughness,side:T.DoubleSide,...(soft?SOFT:SOLID),...(chin?KEEP:{})});m.userData.ownNormal=true;m.defines={...m.defines,...(chin?beard:numbers),HAIR_AFAR,HAIR_LEAST_LIT};if(chin)m.defines.HAIR_CHIN='';if(soft)m.defines.HAIR_SOFT='';
  // Ribbons thin out towards the tip; a hair of the beard is as thick as it is long enough.
  m.defines.HAIR_SHAPE=chin?'sway.w*.0002*(1.-.45*own.x)':STRAND_SHAPE;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vertexHead+(chin?`
        attribute vec3 slot,hold;uniform sampler2D chinMoves;
        vec3 chinAt(float i){int n=int(i+.5);return texelFetch(chinMoves,ivec2(n%64,n/64),0).xyz;}
        vec3 chinMove(){return chinAt(slot.x)*hold.x+chinAt(slot.y)*hold.y+chinAt(slot.z)*hold.z;}`:''))
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=bulk.xyz;').replace('#include <begin_vertex>',moved).replace('#include <project_vertex>',ribbon)
      // His own head lies in the sun's map a hand's breadth too coarse: ask it beyond the hair, the rest is known from the box.
      .replace('#include <shadowmap_vertex>',`#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
        worldPosition.xyz+=(hairSun*mat3(viewMatrix))*.19;
      #endif
      #include <shadowmap_vertex>`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+fragmentHead)
      .replace('#include <lights_physical_pars_fragment>',strandHead+'#include <lights_physical_pars_fragment>')
      .replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace(/(void RE_Direct_Physical\([^{]*\{)[\s\S]*?\n\}/,`$1${strandLight}}`))
      .replace('#include <map_fragment>',/* glsl */`
${coverage}        #ifdef HAIR_SOFT
          if(hairCover<.03
          #ifndef HAIR_CHIN
            ||hairCover>=.7
          #endif
          )discard;
        #else
          if(hairCover<hairSolid)discard;
        #endif
        float own1=hairHash(seed+3.),own2=hairHash(seed*1.31+9.),off=0.;
        #ifndef HAIR_CHIN
          // No hair is like the next: near by one sees it, from afar only the tuft.
          tone+=mix(.06,.46,smoothstep(.25,.9,broad))*(own1-.5);
        #endif
        #ifndef HAIR_CHIN
          tone=max(tone,.08+.72*tone);
          // From some metres off the tufts run together into one dark brown, and out of it stand a few hairs that carry the light, each as narrow as a hair can be drawn there.
          off=clamp((hairMeter-.68)/.13,0.,1.);tone=mix(tone,.5+(tone-.5)*HAIR_EVEN+HAIR_FEW*(pow(own2,7.)-.125),off*(1.-hairFar));
        #endif
        hairOpen=vLit.y;
        #ifdef HAIR_CHIN
          hairLean=(own1-.5)*.18+(tone-.5)*.10+fibre*.30;hairShine=max(.12,.40+1.35*own2*own2+.5*(tone-.5)+1.0*fibre);
        #else
          // The light sits on single hairs, each a little further up or down than its neighbour, and most of them carry little of it.
          hairLean=(own1-.5)*.34+(tone-.5)*.10+fibre*.34;hairShine=max(.10,.22+2.6*own2*own2*own2+.7*(tone-.5)+1.3*fibre);
          // Between the locks it is dark: what lay deep in the pictures lies in the shade of its neighbours here too.
          hairPit=mix(mix(HAIR_PIT,1.06,smoothstep(.10,.60,tone)),1.,.55*hairFar);
        #endif
        // How much of a day it is, by the strength of the sun, whether it reaches him or not. All that is given to the dark hair against the glare of noon
        // is too much when the light is low: in evening shade his hair was as light as his skin, and by the moon it had silver streaks.
        #if NUM_DIR_LIGHTS > 0
          hairDay=smoothstep(1.,5.,dot(directionalLights[0].color,vec3(.33)));
        #endif
        // Dark brown, some hairs nearly black, some with the sun in them, all a little lighter towards the tip.
        #ifdef HAIR_CHIN
          hairTone=clamp(diffuse*vec3(.62,.86,1.24)*mix(.36,1.55,clamp(tone+.30*(own1-.5),0.,1.))*mix(vec3(.88,.86,.84),vec3(1.10,1.05,1.),vRun.z),.002,.9);
        #else
          hairTone=clamp(diffuse*HAIR_HUE*exp((tone-.5)*HAIR_RELIEF*(1.-.45*hairFar)),.002,.9);
          // The swoop over his left brow has the most sun in it: its light hairs are more golden than those of the crown.
          hairTone*=mix(vec3(1.),HAIR_SWOOP,vLit.w*smoothstep(.35,.85,tone));
        #endif
        // Light that wanders from hair to hair comes out warmer and evener than one hair is.
        hairBody=mix(hairTone,sqrt(hairTone)*vec3(.25,.205,.172),mix(.08,.18,hairOpen)+.12*off);
        // The deepest gap is very dark brown, not black: light goes round in it from hair to hair.
        diffuseColor.rgb=hairBody*mix(vec3(.62,.52,.44),vec3(1.),hairOpen)*(1.+HAIR_AFAR*hairFar);diffuseColor.a=hairCover;`)
      .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0')+'\nhairAlong=normalize(vAlong);')
      .replace('#include <opaque_fragment>',strandLamps+'#include <opaque_fragment>')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>'+(soft||chin?'':'\ngl_FragColor.a=hairLampOn>0.?'+HAIR.toFixed(1)+':.25;'))
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
        // Sky and ground do not mirror in hair as in a ball; their light is worked out for the hair below.
        material.specularColor*=.10*hairOpen;material.specularColorBlended*=.10*hairOpen;material.specularF90=.05*hairOpen;`)
      .replace('#include <lights_fragment_begin>',sunFirst())
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      {
        // The open sky: most of it comes from above and a little from where one stands.
        vec3 sheen,glow,up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,above=normalize(up*1.2+geometryViewDir*.45+geometryNormal*.6);hairStrand(above,geometryViewDir,sheen,glow);
        vec3 round_=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.0015));float crown=dot(geometryNormal,up),fill=HAIR_FILL;
        #ifndef HAIR_CHIN
          // Where no sun reaches his head at all the eye opens and sees into dark hair. The picture has one opening for everything.
          fill*=mix(HAIR_SHADE,1.,smoothstep(.4,2.5,hairNoon/max(dot(round_,vec3(.33)),1e-5)));
          // By a lamp the eye is no longer open for the night.
          float lamp_=hairLampOn>0.?vLamp.z*dot(hairLampHue,vec3(.33)):0.;fill*=mix(mix(HAIR_DUSK,1.,hairDay),.40,lamp_/(lamp_+4.*dot(round_,vec3(.33))+1e-5));round_*=fill/HAIR_FILL;
          // The sky is blue, brown hair under it is not: the eye takes that off too.
          // Beside a low sun the shaded side of brown hair is dark and warm; lit as at noon it was khaki.
          #if NUM_DIR_LIGHTS > 0
            float low=(1.-smoothstep(.18,.55,dot(directionalLights[0].direction,up)))*smoothstep(.4,2.,hairNoon);
          #else
            float low=0.;
          #endif
          round_=mix(round_,dot(round_,vec3(.33))*mix(vec3(1.12,1.,.84),HAIR_EVENING,low),.85);
        #endif
        reflectedLight.indirectSpecular+=round_*sheen*HAIR_WARM*HAIR_SKY*mix(.25,1.,hairOpen)*(.72+.5*max(crown,0.));
        // And the ground throws warm light back up, on nape and sides.
        #ifndef HAIR_CHIN
          reflectedLight.indirectDiffuse+=round_*hairBody*vec3(1.,.86,.70)*.55*hairOpen*(1.-smoothstep(-.6,.5,crown));
          // What the scales throw back from all sides is greyer than the hair itself: without it the shaded side is a red-brown hole.
          reflectedLight.indirectSpecular+=round_*vec3(.1000,.0685,.0420)*(.18+1.9*tone*tone)*mix(.35,1.,hairOpen);
        #endif
        reflectedLight.indirectDiffuse*=fill;
        #ifndef HAIR_CHIN
          // And beside a sunlit lock it does not see it four times as light as the one in the shade: what is lit gives some of it back.
          float much=hairPit*hairMeter/(1.+hairArrives*fill/HAIR_FILL/(HAIR_KNEE*max(dot(round_,vec3(.33)),1e-5)));
          reflectedLight.directDiffuse*=much;reflectedLight.directSpecular*=much;reflectedLight.indirectDiffuse*=much;reflectedLight.indirectSpecular*=much;
          // Nothing in brown hair is black: the last of the light has wandered through all of it.
          vec3 least=(dot(round_,vec3(.33))+mix(.05,.014,low)*hairNoon)*HAIR_LEAST*mix(vec3(1.),vec3(1.10,.84,.70),low)*hairMeter*hairPit*hairPit,have=reflectedLight.directDiffuse+reflectedLight.directSpecular+reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular;
          reflectedLight.indirectDiffuse+=least*exp(-have/least);
        #endif
      }`);
  };
  m.customProgramCacheKey=()=>'hero-'+name+(soft?'-soft':'');
  return m;
}

/**
 * What the hair does to the light on his skin: laid over the head itself (the same points, only the triangles near the
 * hair) and multiplied with what is drawn there. It works out how much of the light there is sun and how much sky, and
 * takes from each what the hair keeps back; so it is right in sun, shade and lamplight.
 */
export function shadeMaterial({uniforms}){
  const m=new T.MeshStandardMaterial({name:'hair-shade',color:0xffffff,roughness:1,transparent:false,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});m.userData.ownNormal=true;
  m.defines={...m.defines,HAIR_AFAR,SHADE_SUN:'vec3(.34,.27,.24)',SHADE_SKY:'vec3(.70,.60,.55)',SHADE_LAMP:'.14',SHADE_ROOTS:'vec3(.78,.90,.90)'};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 under;varying vec3 vUnder;varying vec3 vHere;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHere=position;vUnder=under;')
      // A millimetre nearer than the skin itself, or the two fight for the place and leave spots on the brow.
      .replace('#include <project_vertex>','#include <project_vertex>\nmvPosition.xyz*=1.-.0012/max(length(mvPosition.xyz),.1);gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vUnder,vHere;uniform mat3 hairFrame;uniform float hairFar,hairLampOn;${box}
      float hairOver(vec3 p,vec3 l){
        // The skin is no obstacle to itself: only what is less than skull counts.
        float d=0.,s=.0050;for(int i=0;i<8;i++){d+=hairThick(p+l*s).b*s*.40;s*=1.40;}
        return exp(-d*150.);
      }`)
      .replace('#include <map_fragment>',`
        vec3 sunHere=vec3(0.,1.,0.);
        #if NUM_DIR_LIGHTS > 0
          sunHere=normalize((directionalLights[0].direction*mat3(viewMatrix))*hairFrame);
        #endif
        float through=hairOver(vHere,sunHere),bare=smoothstep(.10,.60,vUnder.x),deep=smoothstep(.70,1.,vUnder.z);
        if(min(through,vUnder.x)>.985||vUnder.y<.01)discard;`)
      .replace('#include <opaque_fragment>',`
        vec3 all=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+1e-5;
        // A shadow on skin is red at its edge; between the roots the skin takes the colour of the hair and no red shines out.
        // Deep in it not less than half of the light: the curve of the picture is steep there, half the light is a tenth on the screen, a third is black.
        vec3 keep=(reflectedLight.directDiffuse*mix(vec3(.19,.215,.215)*deep+vec3(.050,.056,.054)+.13*through,mix(vec3(.20,.21,.215),vec3(1.),vec3(pow(through,.88),pow(through,.94),through)),bare)+reflectedLight.indirectDiffuse*mix(mix(vec3(.17,.18,.17),vec3(.62,.62,.58),deep),vec3(1.),vUnder.x))/all;
        keep=clamp(keep,0.,1.);
        // And brown as the hair, not the rust-red of skin in the dark: seen from above it shone out of every parting. Only as far as the hair darkens it: at the last edge of this mesh on his nape it drew a line.
        keep*=mix(vec3(1.),SHADE_ROOTS,smoothstep(.55,.95,vUnder.z)*(1.-smoothstep(.55,.95,keep.g)));
        // Near by it is laid on twice, in one go: that is the depth it was judged with, when two versions of the head lay in one another here (hero-hair.js).
        keep*=mix(keep,vec3(1.),hairFar);
        // That is for the scalp. On bare skin, where the sky comes in from the front under the locks, so dark a shade was one even band across the brow, the rim of a cap: what is
        // seen there in the owner's pictures is a soft red-brown breath, a quarter darker at the roots and gone after a finger's breadth. The shadow of a lock in the sun is deeper, but red light still wanders in the skin.
        vec3 soft_=(reflectedLight.directDiffuse*mix(SHADE_SUN,vec3(1.),through)+reflectedLight.indirectDiffuse*mix(SHADE_SKY,vec3(1.),smoothstep(0.,1.,vUnder.x)))/all;
        keep=mix(vec3(1.),mix(soft_,keep,smoothstep(.45,.95,vUnder.z)),vUnder.y);
        // The lamps come later and know no hair over the scalp: between the locks it shone like brass.
        if(hairLampOn>0.)keep*=mix(1.,SHADE_LAMP,smoothstep(.35,.90,vUnder.z)*vUnder.y);
        // Before the ear it thins out with the hairs (ribbon) into the stubble.
        keep=mix(keep,vec3(1.),.88*smoothstep(1.681,1.651,vHere.y)*smoothstep(.048,.056,abs(vHere.x))*smoothstep(.008,.016,vHere.z));
        gl_FragColor=vec4(keep,1.);`);
  };
  m.customProgramCacheKey=()=>'hero-hair-shade';
  return m;
}

/**
 * After the last hair: a smooth skin over the hair that only writes how far away it is. The last steps of the picture
 * (lamps at night, lens, what moved where) work out slopes from the depths, and ten thousand hairs give ten thousand
 * slopes: by lamplight the hair was noise. Nothing of it is seen.
 * It also marks what lies between the hairs as hair (MARK), or the coarse contact shade makes grains of it.
 */
export function hullMaterial({uniforms}){
  const m=new T.MeshBasicMaterial({name:'hair-hull',depthWrite:true,fog:false,...MARK,blendSrc:T.ZeroFactor,blendDst:T.OneFactor,blendDstAlpha:T.ZeroFactor});
  // Only where enough hair lies in the line of sight: between the last hairs one sees sky or skin, and those have to stay where they are.
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float hairy;varying float vHairy;uniform float hairLampOn;varying vec3 vHere,vRay,vOut;').replace('#include <project_vertex>','#include <project_vertex>\nvHairy=hairy;mvPosition.xyz*=1.-(hairLampOn>0.?.030:.016)/max(length(mvPosition.xyz),.1);gl_Position=projectionMatrix*mvPosition;vHere=position;vOut=normal;vRay=position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHairy;varying vec3 vHere,vRay,vOut;'+lampBox+box).replace('#include <map_fragment>',`
      // Not over the bare skin of the brow under a hanging lock: skin without its contact shade there is a bright torn patch.
      // By lamplight it stays: there the fringe needs its even slopes, or it glitters.
      if(vHairy<(hairLampOn>0.?.06:.55))discard;
      // Nor where the hair before the ear runs out: there it is a few hairs on skin, and as hair the lamps left a black block of it.
      if(vHere.y<1.676&&abs(vHere.x)>.050&&vHere.z>.010)discard;
      vec3 ray=normalize(vRay);float d=0.;for(int i=-1;i<6;i++)d+=hairThick(vHere+ray*(float(i)*.004)).r;
      // By lamplight neither the sky behind him nor the bare skin of his brow must get the depth and the slope of his hair: the
      // lamp would light it as hair, a pale strip along the locks. Where the line of sight does not end on his scalp it asks
      // for so much hair that nothing is seen between.
      if(hairLampOn>0.){float all=max(d,0.)*.004,skull=0.;for(int i=0;i<13;i++){vec3 h=hairThick(vHere+ray*(.028+float(i)*.012));skull=max(skull,h.g);if(skull>.5)break;all+=h.r*.012;}if((skull<.5||vHairy<HULL_SCALP)&&all*150.<HULL_SKY)discard;}
      // Seen edge-on it asks for more of it: there the sky begins.
      if(d*.004*150.<mix(HULL_RIM*(hairLampOn>0.?.80:1.),hairLampOn>0.?mix(.12,.03,vHairy*vHairy):.15,smoothstep(.10,.40,-dot(ray,normalize(vOut)))))discard;`)
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=hairLampOn>0.?'+HAIR.toFixed(1)+':.25;');
  };m.defines={HULL_RIM:'.7',HULL_SKY:'2.2',HULL_SCALP:'.95'};
  m.customProgramCacheKey=()=>'hero-hair-hull';
  return m;
}

/**
 * The loose hairs, those that cover less than most of a pixel, drawn once more, not to be seen but to be known: how far away they are and, where lamps
 * burn, that they are hair. The lens of a talk (inspected in gl-optics-shaders.js) blurs by the depth of a pixel. The soft hairs write none, so each was
 * taken for the street behind him and blurred away: what stayed was the solid middle of his hair, cut out in steps. And the pass of the lamps took a
 * soft hair before his temple for the skin under it and lit it ten times too much: gold. Only there does it write into the picture (colorWrite, hero-hair.js).
 */
export function rimMaterial({uniforms}){
  const m=new T.MeshBasicMaterial({name:'hair-rim',side:T.DoubleSide,fog:false,...MARK,depthWrite:true,colorWrite:false,blendSrc:T.ZeroFactor,blendDst:T.OneFactor,blendDstAlpha:T.ZeroFactor});m.userData.ownNormal=true;
  m.defines={...m.defines,HAIR_RIM:'',HAIR_SHAPE:STRAND_SHAPE,HAIR_LEAST_SEEN:'.28',HAIR_LEAST_LIT};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vertexHead).replace('#include <begin_vertex>',moved).replace('#include <project_vertex>',ribbon);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+fragmentHead).replace('#include <map_fragment>',coverage+`
        if(hairCover<(hairLampOn>0.?HAIR_LEAST_LIT:HAIR_LEAST_SEEN))discard;`)
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a='+HAIR.toFixed(1)+';');
  };
  m.customProgramCacheKey=()=>'hero-hair-rim';
  return m;
}

const spot=new T.Vector3(),way=new T.Vector3(),ramp=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const lampSlots=()=>({hairLamp:{value:[0,1,2].map(()=>new T.Vector4())},hairLampRest:{value:new T.Vector4()},hairLampHard:{value:new T.Vector2()},hairLampHue:{value:new T.Vector3()},hairLampGain:{value:new T.Vector3()},hairLampOn:{value:0}});
/**
 * The lamps of the city as his head sees them. lamps: lampUniforms of core/night-lights.js; at: the middle of his head, seen from the eye.
 * What a lamp has over the third strongest is worked out hair by hair, the rest softly: so nothing jumps when two change places.
 * Gives back which share of their light he returns so near to them (easeOf in hero-face-skin.js).
 */
export function hairLamps(u,lamps,at,easeOf=()=>1){
  const n=lamps.lampCount.value;u.hairLampOn.value=0;if(!n)return 1;
  const found=[],list=lamps.lampAt.list,side=lamps.lampFace.list,rest=u.hairLampRest.value.set(0,0,0,0);
  for(let i=0;i<n;i++){
    const l=list[i],f=side[i];way.set(l.x,l.y,l.z).sub(at);const d2=Math.max(1e-4,way.lengthSq());if(d2>=340)continue;
    // As in lampsGLSL: a flame in a basket is dark under its bowl and soft near by, a lamp on a sill lights only the street.
    const down=way.x*f.x+way.y*f.y+way.z*f.z,basket=f.w<0,face=basket?down>.2?.1+.9*ramp(.12,.95,Math.sqrt(Math.max(d2-down*down,0))/down):1:ramp(-f.w,.14-f.w,(f.w>=.5?1:0)-down);
    const power=l.w*face*(basket?(d2+.22)/(d2+1):1),w=1-d2/340,v=power*w*w/(d2+.22);if(v>0)found.push({l,power,v});
  }
  if(!found.length)return 1;found.sort((a,b)=>b.v-a.v);u.hairLampOn.value=1;
  for(let k=0;k<3;k++){const f=found[k];if(f)u.hairLamp.value[k].set(f.l.x,f.l.y,f.l.z,f.power);else u.hairLamp.value[k].set(0,0,0,0)}
  for(const {l,v} of found.slice(3)){spot.set(l.x,l.y,l.z).sub(at).normalize();rest.x+=.5*v*spot.x;rest.y+=.5*v*spot.y;rest.z+=.5*v*spot.z;rest.w+=.38*v}
  const third=found[2]?.v??0;u.hairLampHard.value.set(1-third/found[0].v,found[1]?1-third/found[1].v:0);
  const h=lamps.lampHue.value,s=lamps.lampShade.value;// Brown hair by a flame would look red; the eye, used to the flame, sees it brown.
  const ease=easeOf(found.reduce((sum,f)=>sum+f.v,0)),grey=(.3*h.r+.6*h.g+.1*h.b)*.18;u.hairLampHue.value.set(.82*h.r+grey,.82*h.g+grey,.82*h.b+grey).multiplyScalar(3.4*ease);u.hairLampGain.value.set(h.r/Math.max(s.r,1e-3),h.g/Math.max(s.g,1e-3),h.b/Math.max(s.b,1e-3)).multiplyScalar(3.4);
  return ease;
}
