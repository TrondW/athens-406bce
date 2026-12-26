// The lines in his face that come when the skin is pushed together and go again: over the brows, between them, at the
// corners of the eyes, on the nose, from nose to mouth, on the chin. pipeline/hero_shapes.py draws them (hero-lines.png, two layers of relief;
// hero-lines.json: where in the layout it lies); here they get as much depth as the muscles that make them pull.
//
//   faceLines(mesh, {later}) → {set(shapes)}    shapes: what face.set was told, by name. Works on the material of hero-head.js from outside,
//                                                     before it is linked. The picture comes after the start; until then there are no lines.
// How much each place shows is asked at the points of the mesh, so the skin's own shader has one more picture to read, and that only where a line is.
import {DataTexture,Vector4,Vector3,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {at as addressOf} from '../core/address.js';
import {picture} from './hero-parts.js';

/** Light reaches into the mouth only through the lips: the place in hero-face-skin.js where stands how much of it. */
const DOOR='fDoor=.3;fTooth';
const PICTURE='/generated/people/hero-lines',clamp=v=>v<0?0:v>1?1:v;
const vertex=/* glsl */`
  uniform vec4 flBrow,flEye;uniform vec4 flLow;uniform vec3 flMid;varying vec2 vLines;varying float vDeep;uniform vec4 flLips;uniform float flWide;
  // How much light finds its way through the opening of the lips to a tooth or the tongue: the share of the outside that is seen from there.
  // flLips: middle, edge of the upper and of the lower lip, how far forward they stand; flWide: from the middle to a corner.
  float facesMouth(vec3 p){
    float half_=max(.0003,.5*(flLips.y-flLips.z)),d=max(.0015,flLips.w-p.z),up=p.y-.5*(flLips.y+flLips.z),behind=max(0.,abs(up)-half_)/d;
    float seen=flWide*half_/sqrt((flWide*flWide+d*d)*(half_*half_+d*d))/(1.+.9*behind*behind);
    // The cheek stands before the corners: the row of teeth goes back into the dark there, and no last tooth stands in the light as a white plate. And the lower row lies in the shade of the lip before it.
    // Through lips a hair apart one sees the dark and no teeth.
    return mix(.25,1.,smoothstep(.0002,.0011,half_))*(.10+.90*pow(seen,.48))*(1.-.82*smoothstep(.34,.88,abs(p.x-flLips.x)/flWide))*mix(1.,.74,smoothstep(.1,-.8,up/half_));
  }
  // p in metres from the middle between his eyes; x to his left.
  vec2 facesLines(vec3 p){
    float x=abs(p.x),l=smoothstep(-.012,.012,p.x),front=smoothstep(-.045,-.015,p.z);vec2 w;
    float inner=exp(-p.x*p.x/.0005),outer=mix(flBrow.z,flBrow.y,l)*smoothstep(.004,.030,x),fore=max(flBrow.x*inner,outer)*smoothstep(.016,.024,p.y);
    float crow=mix(flEye.y,flEye.x,l)*smoothstep(.045,.050,x)*smoothstep(-.026,-.016,p.y)*(1.-smoothstep(.012,.020,p.y));
    float fold=mix(flLow.y,flLow.x,l)*smoothstep(.012,.020,x)*smoothstep(-.030,-.040,p.y),chin=flLow.z*(1.-smoothstep(.018,.026,x))*smoothstep(-.080,-.084,p.y);
    w.x=max(max(fore,crow),max(fold,chin));
    float knit=flBrow.w*(1.-smoothstep(.014,.022,x))*smoothstep(-.006,.001,p.y),nose=flMid.x*(1.-smoothstep(.013,.018,x))*(1.-smoothstep(-.006,.000,p.y))*smoothstep(-.036,-.028,p.y);
    float under=mix(flEye.w,flEye.z,l)*smoothstep(.015,.021,x)*smoothstep(-.024,-.018,p.y)*(1.-smoothstep(-.006,-.002,p.y)),lips=flLow.w*(1.-smoothstep(.024,.030,x))*smoothstep(-.044,-.050,p.y),cheek=mix(flMid.z,flMid.y,l)*smoothstep(.030,.034,x)*smoothstep(-.036,-.046,p.y);
    w.y=max(max(knit,nose),max(under,max(lips,cheek)));return w*front;
  }`;
const fragment=/* glsl */`
  if(vLines.x+vLines.y>.01&&fBare>.02){
    vec2 flAt=(vMapUv-flBox.xy)/flBox.zw,flX=dFdx(flAt),flY=dFdy(flAt);
    // A step of a point of the picture, or of the screen if that is longer.
    vec2 e=max(vec2(1./1024.,1./1216.),.5*(abs(flX)+abs(flY)));
    vec2 f0=textureGrad(flPicture,flAt,flX,flY).rg-.50196,fu=textureGrad(flPicture,flAt+vec2(e.x,0.),flX,flY).rg-.50196,fv=textureGrad(flPicture,flAt+vec2(0.,e.y),flX,flY).rg-.50196;
    float h=dot(f0,vLines),hu=(dot(fu,vLines)-h)/e.x,hv=(dot(fv,vLines)-h)/e.y;
    // From the slope along the picture to the slope along the screen; 1 mm from black to white.
    float hx=.001*dot(vec2(hu,hv),flX),hy=.001*dot(vec2(hu,hv),flY);
    vec3 A=dFdx(-vViewPosition),B=dFdy(-vViewPosition),R=cross(B,normal),Q=cross(normal,A);float D=dot(A,R);
    vec3 n=normalize(abs(D)*normal-sign(D)*fBare*(hx*R+hy*Q));
    slLine=normalize(mix(normal,n,.62));normal=n;
    // Less light gets in there, and what comes out is red.
    diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.50,.42),clamp(-h*3.2,0.,1.)*fBare);
  }else slLine=normal;
  fSoft=slLine;`;

export function faceLines(mesh,{later=()=>new Promise(r=>setTimeout(r,1500))}={}){
  const none={set(){}};if(!mesh)return none;const m=mesh.material,before=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  const blank=new DataTexture(new Uint8Array([128,128,128,255]),1,1);blank.needsUpdate=true;
  const u={flPicture:{value:blank},flBox:{value:new Vector4(0,0,1,1)},flBrow:{value:new Vector4()},flEye:{value:new Vector4()},flLow:{value:new Vector4()},flMid:{value:new Vector3()},flLips:{value:new Vector4(0,-.0705,-.0711,.026)},flWide:{value:.0276}};let there=false,lips=null;
  m.onBeforeCompile=function(s,r){
    before.call(this,s,r);if(!s.fragmentShader.includes('fSoft=normal;')||!s.fragmentShader.includes(DOOR))throw Error('hero-lines.js: the skin has changed');Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('void main() {',vertex+'\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 flP=position-vec3(0.,1.686,.094);vLines=facesLines(flP);vDeep=mark.z<.999?facesMouth(flP)*mix(1.,.46*(1.-.86*smoothstep(.0125,.0185,abs(position.x))),sky.z*step(mark.z,.002)):1.;}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D flPicture;uniform vec4 flBox;varying vec2 vLines;varying float vDeep;').replace('void main() {','void main() {\nvec3 slLine;').replace('fSoft=normal;',fragment).replace(DOOR,'fDoor=vDeep;fTooth');
  };
  m.customProgramCacheKey=()=>key+'|lines';
  if(typeof document!=='undefined')later().then(()=>Promise.all([picture(PICTURE+'.png',true),fetch(addressOf(PICTURE+'.json')).then(r=>r.json())])).then(([t,{box,lips:l}])=>{lips=l;u.flBox.value.set(...box);t.anisotropy=4;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.needsUpdate=true;u.flPicture.value=t;blank.dispose();there=true}).catch(e=>console.warn('hero-lines',e.message));
  // The opening is read off the lips as they lie in this picture, whatever moved them.
  const at=mesh.geometry.attributes.position,first=mesh.onBeforeRender;
  mesh.onBeforeRender=function(...a){
    first.apply(this,a);if(!lips)return;const p=at.array,[t,b,l,r]=lips.map(i=>3*i);
    u.flLips.value.set((p[l]+p[r])/2,p[t+1]-1.686,p[b+1]-1.686,(p[t+2]+p[b+2])/2-.094);u.flWide.value=Math.max(.008,(p[l]-p[r])/2);
  };
  return {u,get there(){return there},
    set(f){
      const g=n=>f[n]??0,up=g('browInnerUp'),L=g('browOuterUpLeft'),R=g('browOuterUpRight'),down=(g('browDownLeft')+g('browDownRight'))/2,sneer=(g('noseSneerLeft')+g('noseSneerRight'))/2;
      u.flBrow.value.set(clamp(1.15*up),clamp(1.1*L),clamp(1.1*R),clamp((down-.30)/.70)**1.3+.35*up*Math.min(1,3*down)*(1-down));
      const eye=s=>.70*g('cheekSquint'+s)+.45*g('eyeSquint'+s)+.25*g('mouthSmile'+s);u.flEye.value.set(clamp(eye('Left')),clamp(eye('Right')),clamp(.10+eye('Left')),clamp(.10+eye('Right')));
      const fold=s=>clamp(1.0*g('mouthSmile'+s)+.6*g('noseSneer'+s)+.45*g('mouthUpperUp'+s)+.40*g('mouthStretch'+s)+.4*g('mouthDimple'+s));
      u.flLow.value.set(fold('Left'),fold('Right'),clamp(1.1*g('mouthShrugLower')+.45*(g('mouthFrownLeft')+g('mouthFrownRight'))/2+.3*g('mouthPressLeft')),clamp(1.1*g('mouthPucker')+.4*g('mouthFunnel')));
      u.flMid.value.set(clamp(1.2*sneer+.25*down),clamp(1.1*g('mouthSmileLeft')+g('mouthDimpleLeft')-.35),clamp(1.1*g('mouthSmileRight')+g('mouthDimpleRight')-.35));
    }};
}
