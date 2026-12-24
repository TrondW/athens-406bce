// Painted plaster indoors: one material for every painted wall of the city.
//
// A wall is a few flat faces. The shader looks up the scheme of its room
// (city/wall-schemes.js) and lays the bands from floor to roof, with the slips of
// a ruler and a string, incised joints, the marks of brush and float, and the
// wear of a house that is lived in. Patterns come from one sheet in three inks,
// painted by pipeline/mural/bands.py; a scheme says which colours they take. The
// sheet is asked for when the first painted wall is drawn.
//
// `wall`: metres along the wall, metres above the floor, height of the wall, row
// of the scheme. `rim`: where this stretch of wall begins and ends; 1 a doorway at
// the beginning, 2 at the end; a number 0..1 of its own. `run`: length of the wall
// between its corners; patterns are laid out so that they come out even there.
// `pic`: the place on the sheet of figures (pipeline/mural/rooms.py), -9 without one.
import {ClampToEdgeWrapping,DataTexture,FloatType,MeshStandardMaterial,NearestFilter,RGBAFormat,RepeatWrapping} from 'three';
import {declareFinish} from './finish.js';
import {table} from '../city/wall-schemes.js';
import {LENGTH} from '../data/wall-bands.js';
import {SHEET as FIGURES} from '../data/wall-pictures.js';

const HEAD=/* glsl */`
varying vec4 vWall,vRim;varying float vRun;varying vec2 vPic;uniform highp sampler2D wpPlan;uniform sampler2D wpBands,wpFigures;uniform float wpHung;
float wpHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wpNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(wpHash(i),wpHash(i+vec2(1,0)),f.x),mix(wpHash(i+vec2(0,1)),wpHash(i+vec2(1,1)),f.x),f.y);}
vec3 wpInk(float v){vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.;return c*(c*(c*.305306011+.682171111)+.012522878);}
// A line of half breadth b seen by a pixel of breadth w.
float wpLine(float d,float b,float w){return clamp((b+.5*w-abs(d))/w,0.,1.)*min(1.,2.*b/w+.0);}
// Broad brush: strokes a hand long, each patch laid with its own slant.
float wpBrush(vec2 p){vec2 w=vec2(wpNoise(p*2.3),wpNoise(p*2.3+7.))-.5;float k=smoothstep(.38,.62,wpNoise(p*vec2(2.1,1.4)+4.));
  vec2 a=vec2(p.x+.09*p.y+.018*w.x,p.y),b=vec2(p.x-.13*p.y+.022*w.y,p.y+.31);
  return mix(wpNoise(a*vec2(150.,5.)),wpNoise(b*vec2(135.,4.)),k)*.55+mix(wpNoise(a*vec2(430.,15.)+9.),wpNoise(b*vec2(390.,13.)+3.),k)*.45;}
// Distance in metres to a long hair crack; few cross.
float wpCrack(vec2 p){p+=.05*vec2(wpNoise(p*6.),wpNoise(p*6.+4.))+.010*vec2(wpNoise(p*31.),wpNoise(p*31.+9.));
  float a=wpNoise(p*.55+vec2(3.,17.))-.5,b=wpNoise(p.yx*vec2(.8,.5)+vec2(29.,5.))-.47;
  return min(abs(a)/max(length(vec2(dFdx(a),dFdy(a))),1e-5),abs(b)/max(length(vec2(dFdx(b),dFdy(b))),1e-5));}
`;
const COLOUR=/* glsl */`#include <color_fragment>
  vec2 wP=vWall.xy,wGx=dFdx(wP),wGy=dFdy(wP),wGu=dFdx(vPic),wGv=dFdy(vPic);float wH=vWall.z,wSeed=vRim.w;int wRow=int(vWall.w+.5);
  vec2 wD=max(vec2(length(vec2(wGx.x,wGy.x)),length(vec2(wGx.y,wGy.y))),vec2(1e-5));float wPix=max(wD.x,wD.y);
  float wMid=1.-smoothstep(.004,.016,wPix),wFine=1.-smoothstep(.0007,.0026,wPix);
  vec4 wHead=texelFetch(wpPlan,ivec2(0,wRow),0);vec2 wQ=wP+vec2(wSeed*37.,wSeed*11.);
  // The bands, from the floor up. A string never lies quite true.
  float wEdge=0.,wLo=0.,wHi=wH,wCut=1.;vec4 wB=vec4(0.);int wI=0;vec3 wC=vec3(0.);
  float wPull=.0011*sin(wQ.x*1.7)+.0006*sin(wQ.x*5.3+1.);
  for(int i=0;i<15;i++){
    vec4 t=texelFetch(wpPlan,ivec2(1+2*i,wRow),0);float k=float(i),to=t.x>90.?wH+1.:t.x<0.?wH+t.x:t.x;
    vec3 c=wpInk(t.y);
    if(i==0)wC=c;else{wC=mix(wC,c,smoothstep(-.6,.6,(wP.y-wEdge)/wD.y));wCut=min(wCut,abs(wP.y-wEdge));}
    if(i==0||wP.y>=wEdge){wLo=wEdge;wB=t;wI=i;wHi=to;}
    if(t.x>90.)break;
    // A skirting done without a ruler rises and falls with the arm.
    to+=wPull*sin(k*2.3+1.)+(t.z>3.5&&t.z<4.5?.040*(wpNoise(vec2(wQ.x*1.6,k))-.5)+.016*(wpNoise(vec2(wQ.x*9.,k+5.))-.5)+.010*(wpNoise(vec2(wQ.x*70.,k+9.))-.5):0.);
    wEdge=max(wEdge,to);if(i==wI)wHi=wEdge;
  }
  float wRuled=step(.2,wHead.x),wCutW=.0013,wGroove=wRuled*wpLine(wCut,wCutW,wPix)*step(.012,wH-wP.y),wTone=1.;
  float wInk=0.,wPaint=0.;
  if(wB.z>.5&&wB.z<1.5){
    // Uprights: joints at uneven distances.
    float x=wQ.x/wB.w,c=floor(x),j=(c+.5+.30*(wpHash(vec2(c,3.+wSeed*9.))-.5))*wB.w;
    wGroove=max(wGroove,wpLine(wQ.x-j,wCutW,wPix));wTone=.965+.07*wpHash(vec2(wQ.x<j?c-1.:c,wSeed*50.));
  }else if(wB.z>1.5&&wB.z<2.5){
    float n=max(1.,floor((wHi-wLo)/wB.w+.5)),h=(wHi-wLo)/n,r=floor((wP.y-wLo)/h),l=h*2.5,x=wQ.x/l+.5*mod(r,2.),c=floor(x),j=(c+.5+.10*(wpHash(vec2(c,r))-.5)-.5*mod(r,2.))*l;
    float y=wP.y-wLo-h*floor((wP.y-wLo)/h+.5)+.0010*sin(wQ.x*2.1+r);
    wGroove=max(wGroove,max(wpLine(y,.0011,wPix),wpLine(wQ.x-j,.0011,wPix)));wTone=.975+.05*wpHash(vec2(wQ.x<j?c-1.:c,r+wSeed*50.));
  }else if(wB.z>2.5&&wB.z<3.5){
    vec4 r=texelFetch(wpPlan,ivec2(int(wB.w+.5),0),0),k=texelFetch(wpPlan,ivec2(2+2*wI,wRow),0);float b=max(wHi-wLo,.01);
    float u=${LENGTH.toFixed(3)}*b/(r.z*max(r.w,1.)),fit=r.w>.5?vRun/(u*max(1.,floor(vRun/u+.5))):1.;
    vec2 s=vec2(1./(u*max(r.w,1.)*fit),(r.x-r.y)/b);
    vec3 m=textureGrad(wpBands,vec2(wP.x*s.x+floor(wSeed*r.w)/max(r.w,1.)+(r.w>.5?0.:wSeed),r.y+(wP.y-wLo)*s.y),wGx*s,wGy*s).rgb;wInk=min(1.,m.r+m.g+m.b);
    wC=wC*(1.-wInk)+wpInk(k.x)*m.r+wpInk(k.y)*m.g+wpInk(k.z)*m.b;
  }else if(wB.z>4.5&&vPic.x>=0.){
    // Figures. The band keeps its own ground until their sheet is here.
    float in_=smoothstep(0.,wD.y,min(wP.y-wLo,wHi-wP.y)+.5*wD.y);wC=mix(wC,textureGrad(wpFigures,vPic,wGu,wGv).rgb,wpHung*in_);wPaint=wpHung;
  }
  float wLum=dot(wC,vec3(.2126,.7152,.0722)),wDeep=1.-smoothstep(.08,.50,wLum);
  // Clouds in the coat, brush marks, and lime that looks through where the colour lies thin.
  float wCloud=wpNoise(wQ*.9)*.48+wpNoise(wQ*2.9+7.)*.32+wpNoise(wQ*8.3+3.)*.20,wHair=wMid>.01?mix(.5,wpBrush(wQ),wMid):.5;
  float wKeep=(1.-.62*wHead.x)*(1.-.55*wPaint);
  wC*=wTone*(1.+(wCloud-.5)*mix(.17,.40,wDeep)*(1.-.35*wPaint)+(wHair-.5)*mix(.09,.34,wDeep)*wKeep);
  wC=mix(wC,wC*.72+vec3(.66,.60,.49)*.28,wDeep*(.50-.22*wHead.x)*(1.-.7*wPaint)*smoothstep(.58,.86,wCloud*.62+wHair*.38));
  wC*=.985+.03*wpHash(vec2(floor(wSeed*977.),1.));
  // The groove holds shadow and old colour.
  wC*=1.-wGroove*mix(.34,.52,wDeep);
  if(wFine>.01)wC*=1.+wFine*(wpNoise(wQ*760.)-.5)*mix(.09,.05,wHead.x);
  // Hair cracks in the coat, never everywhere.
  float wSplit=wMid>.01?wMid*smoothstep(.55,.70,wpNoise(wQ*1.1+23.))*(1.-smoothstep(0.,.0007+wPix,wpCrack(wQ)*wPix))*min(1.,.0011/max(wPix,.0004)):0.;
  wC*=1.-.36*wSplit;
  // Wear: brooms and feet along the floor, hands by the doors, smoke under the roof.
  float wRag=wpNoise(wQ*vec2(24.,31.)),wLow=1.-smoothstep(.02,.20,wP.y+.10*(wRag-.5));
  float wChip=wHead.z*(smoothstep(.70,.76,wRag*.62+.38*wpNoise(wQ*140.)+.16*wLow-.14)*wLow+.0);
  wC=mix(wC,vec3(.60,.53,.41),.75*wChip*wMid);
  wC=mix(wC,vec3(.33,.265,.19),(.10+.26*wHead.z)*(1.-smoothstep(.0,.045+.05*wRag,wP.y)));
  float wTo=1e3;if(mod(vRim.z,2.)>.5)wTo=wP.x-vRim.x;if(vRim.z>1.5)wTo=min(wTo,vRim.y-wP.x);
  float wHand=wHead.z*exp(-max(wTo,0.)*9.)*smoothstep(.55,1.,wP.y)*(1.-smoothstep(1.35,1.85,wP.y))*(.35+.9*wCloud);
  wC*=1.-vec3(.30,.36,.42)*wHand;
  float wSmoke=wHead.y*(1.-smoothstep(.0,1.7,wH-wP.y+.7*(wCloud-.5)));wC*=1.-vec3(.52,.58,.64)*wSmoke;
  // Under the open sky colour bleaches, and the splash of rain creeps up the foot.
  if(wHead.w>.5){wC=mix(wC,vec3(dot(wC,vec3(.3,.55,.15)))*1.12,.16+.14*wCloud);wC*=1.-vec3(.10,.13,.17)*(1.-smoothstep(.06,.42,wP.y+.2*(wCloud-.5)));}
  diffuseColor.rgb=max(wC,vec3(.004));
  float wRough=mix(.96,.44,wHead.x)+(wHair-.5)*.16*wMid+.12*(wCloud-.5)+.25*wChip-.10*wHand+.10*wGroove;
  // Palm, float and string; heights in metres.
  vec2 wW=vec2(wpNoise(wQ*1.1+2.),wpNoise(wQ*1.1+8.));float wLay=wpNoise(wQ*vec2(1.5,2.0)+wW*1.6)*.70+wpNoise((wQ.yx+.22*wW)*vec2(3.1,8.5))*.30;
  float wBump=mix(.0068,.0021,wHead.x)*wLay+wMid*(mix(.0006,.00012,wHead.x)*wpNoise(wQ*46.)+.00005*wHair)-wMid*(.0008*wGroove+.0003*wSplit+.0004*wChip-.00005*wInk);
`;
const plan=()=>{const {data,width,height}=table(),t=new DataTexture(data,width,height,RGBAFormat,FloatType);t.name='wall schemes';t.minFilter=t.magFilter=NearestFilter;t.wrapS=t.wrapT=ClampToEdgeWrapping;t.needsUpdate=true;return t};
const none=()=>{const t=new DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return t};

let wall=null;
// The sheet of patterns, and the sheet of figures that only a few rooms ask for.
export const sheet={state:'away',texture:null},figures={state:'away',texture:null};
export function paintedWall(){
  if(wall)return wall;
  const m=wall=declareFinish(new MeshStandardMaterial({name:'home-painted-plaster',roughness:.8,metalness:0}),{kind:'plaster'});
  const uniforms={wpPlan:{value:plan()},wpBands:{value:none()},wpFigures:{value:none()},wpHung:{value:0}};
  m.userData.keepShader=true;m.customProgramCacheKey=()=>'painted-wall-3';
  const fetchSheet=async(is,file,colour,put)=>{
    is.state='coming';
    try{const {compressed}=await import('../sculpt/gallery.js'),t=await compressed('../paintings/'+file+'.ktx2',colour);t.anisotropy=8;t.needsUpdate=true;put(t);is.texture=t;is.state='here'}
    catch(e){is.state='lost';console.warn(file,e.message)}
  };
  m.onBeforeRender=(renderer,scene,camera,geometry,object)=>{
    if(sheet.state==='away')fetchSheet(sheet,'bands',false,t=>{t.wrapS=RepeatWrapping;t.wrapT=ClampToEdgeWrapping;uniforms.wpBands.value.dispose();uniforms.wpBands.value=t});
    if(figures.state==='away'&&object?.userData.figures)fetchSheet(figures,FIGURES,true,t=>{t.wrapS=t.wrapT=ClampToEdgeWrapping;uniforms.wpFigures.value.dispose();uniforms.wpFigures.value=t;uniforms.wpHung.value=1});
  };
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wall,rim;attribute float run;attribute vec2 pic;varying vec4 vWall,vRim;varying float vRun;varying vec2 vPic;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWall=wall;vRim=rim;vRun=run;vPic=pic;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+HEAD)
      .replace('#include <color_fragment>',COLOUR)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(wRough,.30,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 mx=dFdx(-vViewPosition),my=dFdy(-vViewPosition),r1=cross(my,normal),r2=cross(normal,mx);float md=dot(mx,r1);
        vec3 bent=abs(md)*normal-sign(md)*(dFdx(wBump)*r1+dFdy(wBump)*r2);normal=normalize(mix(normal,normalize(bent),1.-smoothstep(.012,.05,wPix)));}`);
  };
  return m;
}
