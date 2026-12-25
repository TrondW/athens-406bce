// Floors made by hand: beaten clay, lime mortar and coloured plaster.
//
// Clay in the plain rooms was wetted, rammed and rubbed smooth; dining rooms
// with a picture floor had fine mortar about it and a low plastered border for
// the couches, often yellow or red (Olynthos: Robinson and Graham, Olynthus
// VIII, 1938; Agora XIV, 1972, 180-182). Colours of single rooms: conjectural.
//
// The mortar of the time was slaked lime with sand and crushed potsherd: a warm
// pink buff, never grey. It was laid by hand in arcs of a wooden float, rubbed
// close while it set, and takes a shine where people walk.
//
// `band` lays a painted border on a strip: x along it in units of its breadth,
// y across it 0..1, z the pattern plus ten times the ink. 1 line, 2 running wave,
// 3 key, 4 tongues, 5 leaves, 6 beads, 7 saw teeth. Inks: 0 blue-black, 1 dark
// red, 2 cream, 3 ochre. Patterns of the vase painters' borders.
//
// `coat` says what a point is made of: x 0 clay, 1 lime mortar, 2 painted
// plaster; y how far its paint is rubbed off, 0..1, or on clay and mortar how
// much it is walked on. Below 0 x says how many pebbles a court has. Geometry without it is clay.
import {BufferAttribute,Color,MeshStandardMaterial} from 'three';
import {declareFinish} from './finish.js';

const HEAD=/* glsl */`
varying vec3 vMoP;varying vec3 vMoN;varying vec2 vMoC;
float moHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float moNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(moHash(i),moHash(i+vec2(1,0)),f.x),mix(moHash(i+vec2(0,1)),moHash(i+vec2(1,1)),f.x),f.y);}
// Distance in pixels to a long wandering hair crack; few cross.
float moCrack(vec2 p){p+=.05*vec2(moNoise(p*7.),moNoise(p*7.+4.))+.012*vec2(moNoise(p*34.),moNoise(p*34.+9.));
  float a=moNoise(p*.62+vec2(3.,17.))-.5,b=moNoise(p.yx*vec2(.85,.55)+vec2(29.,5.))-.47;
  return min(abs(a)/max(length(vec2(dFdx(a),dFdy(a))),1e-5),abs(b)/max(length(vec2(dFdx(b),dFdy(b))),1e-5));}
// Trowel and palm: long shallow strokes.
float moHand(vec2 p){vec2 w=vec2(moNoise(p*1.9),moNoise(p*1.9+7.));return moNoise((p+.10*w)*vec2(4.6,13.))*.6+moNoise((p.yx+.12*w)*vec2(3.9,10.)+3.)*.4;}
// Sweeps of a wooden float, each an arm's reach across: ridge, and tone of its patch.
vec2 moFloat(vec2 p){vec2 q=p/.62,i=floor(q-.5),o=vec2(0.);float t=0.;
  for(float a=0.;a<1.5;a++)for(float b=0.;b<1.5;b++){vec2 c=i+vec2(a,b),j=vec2(moHash(c),moHash(c+31.)),d=q-c-.5-(j-.5)*.5;
    float w=max(0.,1.-dot(d,d)*1.25);w*=w;vec2 e=d-(vec2(moHash(c+7.),moHash(c+13.))-.5)*3.2;
    o+=w*vec2(moNoise(vec2(length(e)*26.,atan(e.y,e.x)*1.4+j.x*40.)),j.y);t+=w;}
  return o/max(t,1e-4);}
`;
const COLOUR=/* glsl */`#include <color_fragment>
  vec2 moP=abs(vMoN.y)>.55?vMoP.xz:vec2(vMoP.x+vMoP.z,vMoP.y);
  float moFoot=max(length(dFdx(moP)),length(dFdy(moP)));
  float moFine=1.-smoothstep(.0008,.0030,moFoot),moMid=1.-smoothstep(.006,.022,moFoot);
  float moLime=clamp(vMoC.x,0.,1.),moPaint=clamp(vMoC.x-1.,0.,1.);
  float moCloud=moNoise(moP*.9+5.)*.6+moNoise(moP*3.1)*.4,moHandy=moHand(moP);
  vec3 moC=diffuseColor.rgb*(1.+mix(.28,.13,moLime)*(moCloud-.5))*(1.+.12*(moHandy-.5)*moMid);
  vec2 moSweep=vec2(.5);
  if(moLime>.5){
    // Only true mortar keeps the arcs of the float. Clay with lime in it was rammed
    // and trodden, and feet wear the arcs away in a season.
    float moArc=smoothstep(.70,.95,moLime)*(1.-.8*clamp(vMoC.y,0.,1.));
    if(moMid*moArc>.01)moSweep=mix(moSweep,moFloat(moP),.5*moMid*moArc*(1.-.75*moPaint));
    // Pink buff, a shade creamier or redder from one batch of mortar to the next.
    float l=dot(moC,vec3(.30,.55,.15));
    moC=mix(moC,l*mix(vec3(1.38,.865,.485),vec3(1.27,.90,.555),clamp(moNoise(moP*.7+41.)*1.5-.25,0.,1.))*(1.+.10*(moSweep.y-.5)+.13*(moSweep.x-.5)),1.-moPaint);
  }
  // Foot traffic rubs paths darker and closes the pores; in a court the vertex tones say how pale a way is.
  float moTrod=smoothstep(.46,.70,moNoise(moP*1.35+11.)*.7+moNoise(moP*4.7)*.3)*(1.-moPaint);
  float moWalk=clamp(vMoC.y,0.,1.)*(1.-moPaint);
  moTrod=max(moTrod*(1.-.6*moLime),moWalk*(.72+.4*moCloud));
  moC*=mix(vec3(1.),mix(vec3(.90),vec3(.90,.83,.77),moLime),moTrod);
  // Sand, a little chopped straw in the clay, crushed potsherd in the mortar.
  float moGrain=moNoise(moP*900.),moGrit=moHash(floor(moP*420.)),moBit=length(fract(moP*420.)-.5);
  moC*=mix(1.,.90+.20*moGrain,moFine);
  // Small stones and crushed lime trodden into the clay, the size of a pea to a
  // walnut, still seen from standing height.
  float moSee=1.-smoothstep(.004,.014,moFoot);
  if(moSee>.01&&moPaint<.5){for(float k=0.;k<1.5;k++){vec2 q=moP*mix(23.,61.,k)+k*17.3,i=floor(q),j=vec2(moHash(i+2.7),moHash(i+8.1));float r=moHash(i+5.3);
      vec2 e=q-i-.5-.45*(j-.5);float d=length(e*vec2(.7+.9*j.x,1.3-.5*j.x))+.30*(moNoise(q*3.1)-.5)+.12*(moNoise(q*8.)-.5),R=.09+.15*j.y*j.y,o=(1.-moPaint)*moSee*step(r,mix(.055,.12,k));
      moC*=1.-.22*o*(1.-smoothstep(R,R+.14,d));moC=mix(moC,mix(moC*1.45+.02,moC*.62,step(.5,j.x))*(.85+.3*j.y),.62*o*(1.-smoothstep(R-.05,R+.02,d)));}
    // Dust lies pale between them.
    moC*=1.+.16*moSee*(moNoise(moP*13.)*.6+moNoise(moP*37.)*.4-.5);}
  // A court lies open: pebbles the size of a nut to an egg pressed into its clay, few on the ways. Beside each
  // lies its own small shadow, so that they are seen as stones from standing height.
  float moStony=clamp(-vMoC.x,0.,1.),moFar=1.-smoothstep(.010,.030,moFoot);
  if(moStony*moFar>.01){for(float k=0.;k<1.5;k++){vec2 q=moP*mix(11.,19.,k)+k*9.7,i=floor(q),j=vec2(moHash(i+3.3),moHash(i+6.9));float r=moHash(i+1.9),a=j.x*6.28;
      vec2 e=q-i-.5-.36*(j-.5);e=vec2(dot(e,vec2(cos(a),sin(a))),dot(e,vec2(-sin(a),cos(a))));float w=.16*(moNoise(q*3.)-.5),d=length(e*vec2(1.,1.25+.5*j.y))+w,sh=length((e+vec2(.045,.035))*vec2(1.,1.25+.5*j.y))+w,R=.13+.13*r*j.y,o=moFar*step(moHash(i+12.1),.42*moStony);
      moC*=1.-.5*o*(1.-smoothstep(R,R+.05,sh));moC=mix(moC,mix(vec3(.112,.094,.071),vec3(.050,.040,.030),moHash(i+4.4))*(.75+.5*r),.85*o*(1.-smoothstep(R-.03,R,d)));}}
  float moDot=moFine*(1.-smoothstep(.22,.40,moBit))*(1.-moPaint);
  moC=mix(moC,moC*1.45,moDot*step(.965,moGrit));moC=mix(moC,moC*.62,moDot*step(moGrit,.022));
  moC=mix(moC,vec3(.30,.115,.065),moDot*moLime*step(.925,moGrit)*step(moGrit,.955)*.7);
  if(moLime<.5&&moMid>.01){float a=moHash(floor(moP*26.))*6.28;vec2 q=fract(moP*26.)-.5;q=vec2(dot(q,vec2(cos(a),sin(a))),dot(q,vec2(-sin(a),cos(a))));
    moC=mix(moC,vec3(.47,.35,.17),moMid*.42*step(.80,moHash(floor(moP*26.)+9.))*(1.-smoothstep(.020,.042,abs(q.y+.25*q.x*q.x)))*(1.-smoothstep(.20,.34,abs(q.x))));}
  // Hair cracks, few and never everywhere.
  float moSplit=moMid*smoothstep(.50,.66,moNoise(moP*1.7+23.))*(1.-smoothstep(.0,.0011+moFoot,moCrack(moP)*moFoot))*min(1.,.0016/max(moFoot,.0006))*(1.-.6*moPaint);
  moC*=1.-.42*moSplit;
  // Paint rubbed through to the plaster along the lip and where couches are dragged.
  float moBare=moPaint*smoothstep(.50,.78,vMoC.y*.95+.42*(moNoise(moP*23.)-.5)+.34*(moNoise(moP*110.)-.5)+.10*moTrod);
  moC=mix(moC,vec3(.60,.43,.30)*(.88+.2*moCloud),moBare*.85);
  diffuseColor.rgb=moC;
  float moRough=max(.44,mix(.93,mix(.80,.70,moWalk),moTrod)-.10*moPaint*(1.-moBare)-moLime*(.06+.16*moTrod*(1.-moPaint)+.10*(moSweep.x-.5)));
  float moH=moMid*(.0011*moLime*(moSweep.x-.5)+.0016*(moHandy-.5)+.0009*(moNoise(moP*31.)-.5))+moFine*.00016*moGrain-.0007*moSplit-.00025*moBare;
`;
const BAND=/* glsl */`
varying vec3 vMoB;
float moSeg(vec2 p,vec2 a,vec2 b){vec2 d=max(max(min(a,b)-p,p-max(a,b)),0.);return max(d.x,d.y)-.5;}
// How much of this point the ink covers, for a brush a little unsteady.
float moInk(vec3 b,float id){
  vec2 p=b.xy+.030*vec2(moNoise(b.xy*3.7)-.5,moNoise(b.xy*3.1+8.)-.5);
  float w=max(length(fwidth(b.xy)),.012),d=1.,mean=.5;
  if(id<1.5){d=min(abs(p.y-.22)-.09,abs(p.y-.80)-.045);mean=.27;}
  else if(id<2.5){vec2 q=vec2(fract(p.x),p.y);d=1e3;for(float k=-1.;k<1.5;k++){vec2 r=q-vec2(k,0.);d=min(d,max(length(r-vec2(.50,.56))-.40,.265-length(r-vec2(.665,.465))));}d=min(d,.86-p.y);mean=.44;}
  else if(id<3.5){vec2 q=vec2(fract(p.x/1.2)*6.,p.y*5.);
    d=min(min(moSeg(q,vec2(.5,.5),vec2(.5,4.5)),moSeg(q,vec2(.5,.5),vec2(4.5,.5))),min(moSeg(q,vec2(4.5,.5),vec2(4.5,2.5)),min(moSeg(q,vec2(2.5,2.5),vec2(4.5,2.5)),abs(q.y-4.5)-.5)));
    d=(min(d,moSeg(q-vec2(6.,0.),vec2(.5,.5),vec2(.5,4.5)))+.06)/5.;mean=.55;}
  else if(id<4.5){vec2 q=vec2((fract(p.x*2.)-.5)*.5,p.y);d=min(length(vec2(q.x,max(q.y-.70,0.)+min(q.y-.10,0.)))-.165,abs(p.y-.05)-.05);mean=.60;}
  else if(id<5.5){vec2 q=vec2(fract(p.x*1.5)/1.5,abs(p.y-.5));vec2 c=q-vec2(.33,.235);c=vec2(c.x*.80+c.y*.60,-c.x*.60+c.y*.80);d=min((length(vec2(c.x*.52,c.y*1.35))-.120)*.8,q.y-.022);mean=.42;}
  else if(id<6.5){vec2 q=vec2(fract(p.x*2.)*.5-.25,p.y-.5);d=min(length(q)-.17,abs(abs(p.y-.5)-.44)-.035);mean=.42;}
  else{vec2 q=vec2(abs(fract(p.x*1.5)-.5)/1.5,p.y);d=(q.x*2.6+q.y-.90)*.36;mean=.5;}
  return mix(1.-smoothstep(-w*.6,w*.6,d),mean,smoothstep(.30,.75,w));
}
`;
const INK=/* glsl */`
  if(vMoB.z>.5){float moK=floor(vMoB.z*.1+.001),moI=moInk(vMoB,floor(vMoB.z-moK*10.+.5));
    vec3 moT=moK<.5?vec3(.040,.047,.058):moK<1.5?vec3(.235,.050,.030):moK<2.5?vec3(.62,.53,.39):vec3(.50,.27,.06);
    moC=mix(moC,moT*(.88+.24*moCloud),moI*(.94-.16*smoothstep(.55,.9,moNoise(moP*60.))));}
`;
let clay,floor;
function make(name,banded=false){
  const m=new MeshStandardMaterial({name,vertexColors:true,roughness:.9,metalness:0});
  m.userData.keepShader=true;m.customProgramCacheKey=()=>banded?'mortar-18':'mortar-17';
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 coat;varying vec3 vMoP;varying vec3 vMoN;varying vec2 vMoC;'+(banded?'attribute vec3 band;varying vec3 vMoB;':''))
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvMoP=(modelMatrix*vec4(position,1.)).xyz;vMoN=mat3(modelMatrix)*normal;vMoC=coat;'+(banded?'vMoB=band;':''));
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+HEAD+(banded?BAND:''))
      .replace('#include <color_fragment>',banded?COLOUR.replace('  // Paint rubbed',()=>INK+'  // Paint rubbed'):COLOUR)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=moRough;')
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectSpecular=dot(reflectedLight.indirectSpecular,vec3(.3,.5,.2))*vec3(.52,.42,.31);reflectedLight.indirectDiffuse*=vec3(1.05,.99,.90);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(moMid>.01){vec3 mx=dFdx(-vViewPosition),my=dFdy(-vViewPosition),r1=cross(my,normal),r2=cross(normal,mx);float md=dot(mx,r1);
        vec3 bent=abs(md)*normal-sign(md)*(dFdx(moH)*r1+dFdy(moH)*r2);normal=normalize(mix(normal,normalize(bent),.8));}`);
  };
  return m;
}
// Beaten clay for every plain room, one material for the city.
export const clayFloorMaterial=()=>clay??=declareFinish(make('beaten clay floor'),{kind:'earth'});
/** Gives a finished floor the beaten clay. `walked` 0..1: how far feet have closed its pores. */
export function beatClay(mesh,hex,walked=.35){
  const g=mesh.geometry,n=g.attributes.position.count,coat=new Float32Array(2*n);for(let i=0;i<n;i++)coat[2*i+1]=walked;
  g.setAttribute('color',new BufferAttribute(new Float32Array(3*n).fill(1),3));g.setAttribute('coat',new BufferAttribute(coat,2));
  tintFloor(g,hex);mesh.material=clayFloorMaterial();return mesh;
}
// Shades stored as vertex colours are laid over the colour of the clay.
export function tintFloor(geometry,hex){
  const c=new Color(hex),a=geometry.attributes.color;
  for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*c.r,a.getY(i)*c.g,a.getZ(i)*c.b);
}
export const mortarFloorMaterial=()=>floor??=declareFinish(make('mortar floor',true),{kind:'plaster'});
