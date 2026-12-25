// Draws every fire of fire-kit.js that is in view: four draws for the whole
// city, one for the flames, one for the smoke, two for the fuel in the bowls.
//
// A flame is a body of hot gas and is drawn as one: each pixel walks through
// the column above the bowl, whose form is fixed in the world, so nothing
// turns with the eye. Heights, widths and rhythm follow the fuel bed: a fire
// puffs about 1.5/sqrt(width) times a second (Cetegen and Ahmed, Combustion
// and Flame 93, 1993) and its gas rises with the root of its height. Noise is
// a small random volume, no pictures. An oil flame is laminar and round, so
// its body can be given in closed form.
import * as T from 'three';
import {FIRES,eachFire,fireNight,isFire} from './fire-kit.js';
import {mulberry32} from '../core/rng.js';

const FLAMES=144,PLUMES=72,BEDS=72;
const reach={wick:70,incense:0};

function randomVolume(){
  const rnd=mulberry32(406),a=new Uint8Array(32*32*32*4);
  for(let i=0;i<a.length;i++)a[i]=rnd()*256;
  const t=new T.Data3DTexture(a,32,32,32);
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
  return t;
}
const noise=/* glsl */`
  uniform highp sampler3D eddies;
  // Four smooth random fields at once, one lattice step a unit.
  vec4 field(vec3 p){
    vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
    return textureLod(eddies,(i+f+.5)/32.,0.);
  }`;

const flameVertex=/* glsl */`
  attribute vec4 iSeat,iForm;attribute vec2 iLean;
  uniform float viewport;
  varying vec3 vAt;varying float vFar;
  flat varying vec3 vEye;flat varying vec4 vForm;flat varying vec2 vLean;flat varying float vSteps;
  void main(){
    vec3 foot=(modelMatrix*vec4(iSeat.xyz,1.)).xyz;
    float tall=iSeat.w,wide=iForm.y;
    vec3 to=cameraPosition-foot;float away=max(.05,length(to));
    float pixels=tall*viewport*projectionMatrix[1][1]*.5/away;
    vForm=iForm;vLean=iLean;vec2 half_;vec3 mid;
    if(iForm.x<.5){
      // Below four pixels an oil flame keeps its size and loses strength.
      float grow=max(1.,4.5/max(pixels,.01));tall*=grow;vForm.w/=grow*grow;vSteps=pixels*grow;
      half_=vec2(2.2,2.2);mid=vec3(0.,.5,0.);
    }else{
      vSteps=clamp(pixels*.26,7.,34.);
      vForm.w*=smoothstep(.6,3.,pixels);
      half_=vec2(wide*1.45+.55*length(iLean)+.05,.66+wide*.75);mid=vec3(iLean.x*.4,.54,iLean.y*.4);
    }
    vec3 centre=foot+mid*tall,facing=normalize(cameraPosition-centre);
    vec3 across=normalize(vec3(facing.z,0.,-facing.x)+vec3(1e-6,0.,0.)),up=iForm.x<.5?vec3(0.,1.,0.):cross(facing,across);
    vec2 corner=position.xy*half_;
    vAt=mid+across*corner.x+up*corner.y;
    vEye=(cameraPosition-foot)/tall;
    if(iForm.x<.5)vAt.xz=corner;
    vec4 view=viewMatrix*vec4(centre+tall*(across*corner.x+up*corner.y),1.);
    vFar=-view.z;
    gl_Position=projectionMatrix*view;
  }`;
const flameFragment=/* glsl */`
  precision highp float;
  ${noise}
  uniform float time,night;
  varying vec3 vAt;varying float vFar;
  flat varying vec3 vEye;flat varying vec4 vForm;flat varying vec2 vLean;flat varying float vSteps;
  // An oil flame: a dark wick, a blue rim where the vapour first burns, a
  // darker heart, then the luminous leaf. 1 is the height of the flame.
  vec4 oil(vec2 p){
    float seed=vForm.z,n=sin(time*2.3+seed)+.6*sin(time*5.7+2.1*seed),q=sin(time*11.3+seed*3.);
    float h=p.y/(1.+.05*n+.02*q),x=p.x-(.035*n+vLean.x*.5)*h*h-.012*q*h;
    float width=.215*pow(clamp(h*2.6+.10,0.,1.),.62)*pow(clamp(1.-h,0.,1.),.60)*(1.+.42*(1.-smoothstep(0.,.55,h)));
    float u=x/max(width,.0001),soft=clamp(3./vSteps,.03,.6);
    float body=h>-.03&&h<1.?sqrt(max(0.,1.-u*u))*smoothstep(1.+soft,1.-soft,abs(u)):0.;
    float lit=smoothstep(.10,.42,h)*(1.-.45*smoothstep(.72,1.,h));
    float heart=(1.-smoothstep(.0,.55,abs(u)))*(1.-smoothstep(.16,.42,h));
    vec3 c=mix(vec3(1.,.44,.10),vec3(1.,.79,.43),smoothstep(.25,.95,body))*lit*(1.-.72*heart);
    c+=vec3(.05,.13,.42)*(1.-lit)*body*.55;
    float power=mix(3.0,1.0,night);
    vec4 sum=vec4(c*power*body,body*mix(.18,.92,lit)*(1.-.5*heart));
    // The wick curls into the flame and glows at its end.
    float w=smoothstep(.040,.018,abs(x+.03*h))*step(-.16,h)*smoothstep(.27,.20,h);
    w*=smoothstep(3.,9.,vSteps);
    sum=mix(sum,vec4(mix(vec3(.006),vec3(.7,.13,.012),smoothstep(.13,.23,h)),1.),w);
    float halo=pow(max(0.,1.-length(vec2(p.x,p.y-.52))/1.55),3.2);
    sum.rgb+=vec3(1.,.46,.14)*halo*mix(.04,.030,night);
    return sum*vForm.w;
  }
  void main(){
    if(vForm.x<.5){vec4 c=oil(vAt.xz+vec2(0.,.5));if(c.r+c.a<.0002)discard;gl_FragColor=c;return;}
    float wide=vForm.y,seed=vForm.z,kind=vForm.x;
    vec3 ray=normalize(vAt-vEye),eye=vEye;
    // The column, a little wider than the bowl, sheared by the wind.
    vec3 room=vec3(wide*1.35+.12,.60,wide*1.35+.12)+vec3(abs(vLean.x),0.,abs(vLean.y))*.5;
    vec3 mid=vec3(vLean.x*.5,.575,vLean.y*.5),inverse=1./(ray+vec3(1e-6)),a=(mid-room-eye)*inverse,b=(mid+room-eye)*inverse;
    vec3 lo=min(a,b),hi=max(a,b);
    float near=max(0.,max(lo.x,max(lo.y,lo.z))),far=min(hi.x,min(hi.y,hi.z));
    if(far<=near)discard;
    float stride=(far-near)/vSteps,jitter=.15+.7*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+time*7.13);
    vec3 p=eye+ray*(near+stride*jitter),step_=ray*stride;
    // Metres do not matter here, only the ratio of height and width.
    float beat=vLean_beat();
    vec4 sum=vec4(0.);
    for(float i=0.;i<vSteps;i++,p+=step_){
      float h=p.y;if(h<-.02||h>1.17)continue;
      vec2 q=(p.xz-vLean*h*sqrt(max(h,0.)))/wide;
      float up=h/wide,rise=time*beat;
      // Large eddies carry the small ones, each faster than the last.
      vec4 big=field(vec3(q.x*1.05+seed,up*.55-rise,q.y*1.05-seed));
      q+=(big.xy-.5)*(.16+1.05*h);
      vec4 mid=field(vec3(q.x*2.5-seed,up*.95-rise*1.55,q.y*2.5+seed)+big.wzx*1.2);
      vec4 fine=field(vec3(q.x*5.6+seed,up*1.9-rise*2.4,q.y*5.6)+mid.xyz*1.7);
      float r=length(q);
      // Tongues: each part of the bed sends its gas to a height of its own.
      float crest=field(vec3(q.x*1.55+seed*2.,up*.20-rise*.40,q.y*1.55+seed)).y;
      float top=h/(.34+.74*smoothstep(.22,.74,crest));
      // The bed breathes: a ring of vapour swells, rises and closes over.
      float puff=.5+.5*sin(6.2832*(h*1.15-rise*.42)+seed+2.*big.z);
      float inside=mix(.96,.62,smoothstep(0.,.30,h))*(.84+.30*puff)-r-.95*top*top*top
        +(big.w-.5)*(.14+.95*h)+(mid.x-.5)*(.24+1.0*h)+(fine.x-.5)*(.13+.62*h);
      float skin=smoothstep(0.,.10,inside);if(skin<=0.)continue;
      // Sheets of burning gas with clear air and dark vapour between.
      float sheet=mid.y*.50+fine.y*.36+fine.w*.14;
      float thread=smoothstep(.36,.60,sheet),core=smoothstep(.10,.60,inside);
      float body=skin*(.13+1.12*thread);
      body*=1.-.55*core*smoothstep(.03,.12,h)*(1.-smoothstep(.16,.42,h))*(1.-thread);
      float root=1.-smoothstep(.02,.46,h);
      float hot=clamp(.22*core+.50*root*core+.50*thread*(1.-h*.65)+.10*fine.z,0.,1.);
      vec3 heat=mix(vec3(1.,.27,.022),vec3(1.,.46,.085),smoothstep(.18,.50,hot));
      heat=mix(heat,vec3(1.,.70,.28),smoothstep(.50,1.,hot));
      float cut=smoothstep(-.02,.05,h)*(1.-smoothstep(.95,1.16,h));
      float opaque=1.-exp(-body*cut*stride/wide*mix(2.1,1.55,night));
      float glow=mix(mix(.7,2.1,hot),mix(.16,.80,hot*hot),night);
      sum+=(1.-sum.a)*vec4(heat*glow,1.)*opaque;
      if(sum.a>.97)break;
    }
    // Sparks climb from the bed, slow down and go out.
    float px=max(.0008,length(fwidth(vAt))*.6);
    for(float i=0.;i<4.;i++){
      float k=seed*7.+i*13.62,c=time*(.34+.09*i)*beat+k,age=fract(c),s=k+floor(c)*2.19;
      vec3 at=vec3(wide*.6*sin(s)+age*(.16*sin(age*5.+s)),.1+age*(.9+.3*cos(s)),wide*.6*cos(s*1.3)+.10*age*sin(age*7.-s));
      at.xz+=vLean*at.y;
      float d=length(cross(at-vEye,ray)),size=max(.0055,px);
      float spark=(1.-smoothstep(.2,1.,d/size))*smoothstep(.05,.2,age)*(1.-smoothstep(.45,.95,age))*min(1.,.0055/px)*step(1.5,kind);
      sum+=(1.-sum.a)*spark*vec4(mix(vec3(1.6,.6,.12),vec3(1.1,.40,.05),night),1.);
    }
    sum*=vForm.w;
    if(sum.a<.004)discard;
    gl_FragColor=sum;
  }`.replace('vLean_beat()','vBeat').replace('flat varying float vSteps;','flat varying float vSteps;flat varying float vBeat;');

// Smoke leaves the tips of the flames, widens as it takes in air, and bends
// with the wind that moves the banners.
const smokeVertex=/* glsl */`
  attribute vec4 iSeat,iForm;attribute vec2 iLean;
  uniform float time;uniform vec2 wind;
  varying vec4 vPuff;flat varying vec4 vForm;
  void main(){
    vec3 foot=(modelMatrix*vec4(iSeat.xyz,1.)).xyz;
    float h=position.y*.5+.5,tall=iSeat.w,wide=iForm.y,seed=iForm.z;
    float radius=wide*(.8+.9*h)+tall*(.05+.24*h);
    vec3 axis=foot;axis.y+=h*tall;
    axis.xz+=(wind*.42+iLean)*tall*pow(h,1.7);
    axis.xz+=.11*tall*h*vec2(sin(4.1*h-time*.55+seed)+.5*sin(9.3*h-time*.9+2.*seed),cos(3.6*h-time*.47-seed));
    vec2 eye=cameraPosition.xz-foot.xz,right=normalize(vec2(eye.y,-eye.x)+1e-5);
    axis.xz+=right*position.x*radius;
    // Puffs keep their form in metres while the column widens.
    float puff=wide*.55+tall*.075;
    vPuff=vec4(position.x,h,position.x*radius/puff,h*tall/puff);vForm=iForm;
    gl_Position=projectionMatrix*viewMatrix*vec4(axis,1.);
  }`;
const smokeFragment=/* glsl */`
  precision highp float;
  ${noise}
  uniform float time,night;uniform vec3 shade;
  varying vec4 vPuff;flat varying vec4 vForm;
  void main(){
    float u=vPuff.x,h=vPuff.y,seed=vForm.z,soot=vForm.x;
    // Air slows the smoke and folds it as it climbs.
    // The hours run beside the height, never through it: scaled with it, they
    // pressed the puffs flatter every second until only level streaks were left.
    float grow=1.+.9*h;
    vec2 at=vec2(vPuff.z/grow,vPuff.w*log(grow)/max(.9*h,.001)-time*.85);
    vec4 roll=field(vec3(at*.55+seed,time*.07+seed));
    at+=(roll.xy-.5)*(1.1+2.2*h);
    vec4 fold=field(vec3(at*1.15-seed,time*.11));
    at+=(fold.zw-.5)*(.9+1.2*h);
    vec4 wisp=field(vec3(at*2.6,seed+time*.17));
    float x=u+(roll.z-.5)*.9*smoothstep(.02,.4,h);
    float body=max(0.,1.-x*x*1.6);body*=body*(1.-smoothstep(.70,1.,abs(u)));
    float cloud=fold.y*.58+wisp.y*.30+roll.w*.12;
    float d=body*smoothstep(mix(.10,.44,smoothstep(0.,.45,h)),.82,cloud);
    d*=smoothstep(.0,.26,h)*pow(1.-h,1.25);
    float a=(1.-exp(-d*1.5))*vForm.w;
    if(a<.004)discard;
    vec3 c=mix(vec3(.66,.72,.82),vec3(.46,.42,.39),soot*(1.-.5*h));
    // Thick folds shade their own undersides.
    c*=(.72+.5*wisp.w)*shade;
    c=mix(c,c*.22,night)+vec3(.045,.016,.004)*night*exp(-7.*h);
    gl_FragColor=vec4(c*a,a);
  }`;

const mergeSolid=list=>{
  // Branches are round, broken coals keep their edges.
  let n=0;const parts=list.map(g=>{g.computeVertexNormals();return g.index?g.toNonIndexed():g});for(const g of parts)n+=g.attributes.position.count;
  const p=new Float32Array(3*n),q=new Float32Array(3*n);let k=0;
  for(const g of parts){p.set(g.attributes.position.array,k);q.set(g.attributes.normal.array,k);k+=g.attributes.position.array.length}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(p,3));out.setAttribute('normal',new T.BufferAttribute(q,3));return out;
};
// Fuel for a bowl of radius 1, its top near y=0.
function lumps(rnd,n,size,spread){
  const list=[];
  for(let i=0;i<n;i++){
    const g=new T.IcosahedronGeometry(size*(.65+.7*rnd()),0),p=g.attributes.position,a=i*2.39996,r=spread*Math.sqrt((i+.5)/n);
    for(let v=0;v<p.count;v++){const x=p.getX(v),y=p.getY(v),z=p.getZ(v),s=1+.28*Math.sin(x*51+i)+.22*Math.cos(z*43+y*37-i);p.setXYZ(v,x*s,y*s*.72,z*s)}
    g.rotateY(rnd()*6.3).rotateX(rnd()-.5).translate(r*Math.cos(a),-.06-.10*r*r+.05*rnd(),r*Math.sin(a));list.push(g);
  }
  return list;
}
const charcoal=()=>mergeSolid(lumps(mulberry32(11),58,.125,.90));
function billets(){
  // Split branches laid across one another, burnt thin in the middle.
  const rnd=mulberry32(7),list=lumps(rnd,34,.105,.86);
  for(let i=0;i<8;i++){
    const long=1.25+.5*rnd(),thick=.105+.05*rnd(),g=new T.CylinderGeometry(thick*.86,thick,long,9,10),p=g.attributes.position,a=i*.785+.5*rnd(),layer=i%2;
    for(let v=0;v<p.count;v++){const x=p.getX(v),y=p.getY(v),z=p.getZ(v),s=.70+.42*Math.abs(y/long*2)+.13*Math.sin(y*19+i*3)+.10*Math.sin(Math.atan2(z,x)*3+i)+.05*Math.sin(y*41+Math.atan2(z,x)*5);p.setXYZ(v,x*s+.03*Math.sin(y*7+i),y,z*s*.86)}
    g.rotateZ(Math.PI/2+(.10+.12*rnd())).rotateY(a).translate(.20*(rnd()-.5),.045+layer*.13,.20*(rnd()-.5));list.push(g);
  }
  return mergeSolid(list);
}
// Dark crust, white ash where the draught has passed, and light only from the
// cracks and the undersides near the heart of the fire.
function fuelMaterial(uniforms,wood){
  const m=new T.MeshStandardMaterial({name:wood?'fire: split wood':'fire: charcoal',color:0xffffff,roughness:.96});
  m.userData.keepShader=true;
  m.customProgramCacheKey=()=>'athens/fire-fuel-v1';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{eddies:uniforms.eddies,fireTime:uniforms.time,fireNight:uniforms.night});
    shader.vertexShader='varying vec3 vFuel;varying vec3 vFace;varying float vSeed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vFuel=position;vFace=normal;vSeed=fract(dot(instanceMatrix[3].xz,vec2(.317,.713)))*19.;`);
    shader.fragmentShader='varying vec3 vFuel;varying vec3 vFace;varying float vSeed;uniform float fireTime,fireNight;\n'+noise+'\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
      vec4 grain=field(vFuel*vec3(9.,13.,9.)+vSeed),fineGrain=field(vFuel*31.+vSeed+grain.xyz);
      float heart=1.-smoothstep(.25,1.02,length(vFuel.xz)+.35*(grain.x-.5));
      float ash=smoothstep(.36,.98,grain.y*.42+fineGrain.x*.42+fineGrain.w*.16+.28*vFace.y-.10);
      diffuseColor.rgb=mix(vec3(.020,.017,.015)*(.6+.8*fineGrain.y),vec3(.235,.218,.20),ash*(.30+.6*heart));`)
      .replace('#include <emissivemap_fragment>',`
      float breath=.80+.20*sin(fireTime*1.9+grain.z*9.+vSeed)+.10*sin(fireTime*5.3+grain.w*14.);
      float crack=smoothstep(.10,.0,abs(grain.x-.5)*.7+abs(fineGrain.z-.5)*.35-.035)+.55*smoothstep(.25,-.9,vFace.y);
      float hotness=heart*clamp(crack+.35*smoothstep(.55,.85,grain.w),0.,1.)*breath*(1.-.6*ash);
      totalEmissiveRadiance=mix(vec3(.9,.075,.004),vec3(2.6,.72,.10),smoothstep(.35,1.05,hotness))*hotness*mix(1.15,.13,fireNight);`);
  };
  return m;
}

const hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)};
export function createFires(){
  const group=new T.Group();group.name='fires';
  const uniforms={time:{value:0},night:fireNight,viewport:{value:1080},wind:{value:new T.Vector2(.35,-.04)},shade:{value:new T.Color(1,1,1)},eddies:{value:randomVolume()}};
  const quad=(n,extra)=>{
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    for(const [k,size] of [['iSeat',4],['iForm',4],['iLean',2],...extra])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(size*n),size).setUsage(T.DynamicDrawUsage));
    g.instanceCount=0;return g;
  };
  const shader=(name,vertexShader,fragmentShader)=>{
    const m=new T.ShaderMaterial({name,vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
      blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
    m.userData.keepShader=true;return m;
  };
  const flames=new T.Mesh(quad(FLAMES,[['iBeat',1]]),shader('fires: flames',
    flameVertex.replace('attribute vec2 iLean;','attribute vec2 iLean;attribute float iBeat;flat varying float vBeat;').replace('vForm=iForm;','vForm=iForm;vBeat=iBeat;'),flameFragment));
  const smoke=new T.Mesh(quad(PLUMES,[]),shader('fires: smoke',smokeVertex,smokeFragment));
  const beds=[billets(),charcoal()].map((g,i)=>{const b=new T.InstancedMesh(g,fuelMaterial(uniforms,i===0),BEDS);b.count=0;b.instanceMatrix.setUsage(T.DynamicDrawUsage);return b});
  flames.name='fires:flames';smoke.name='fires:smoke';beds[0].name='fires:wood';beds[1].name='fires:charcoal';
  smoke.renderOrder=40;flames.renderOrder=41;
  const meshes=[smoke,flames,...beds];
  for(const o of meshes){o.frustumCulled=false;o.castShadow=o.userData.castShadow=false;o.raycast=()=>{};o.userData.fireField=true;group.add(o)}
  const seen=[],order=[],matrix=new T.Matrix4(),view=new T.Vector3(),lean=new T.Vector2(),inverse=new T.Matrix4();
  // Most fires never move: their places are worked out once.
  const places=new WeakMap();
  function placesOf(mesh){
    matrix.multiplyMatrices(inverse,mesh.matrixWorld);
    const at=mesh.geometry.attributes.position,copies=mesh.isInstancedMesh?mesh.count+mesh.instanceMatrix.version*1e4:0,smoke=mesh.userData.fireSmoke??1,old=places.get(mesh);
    if(old&&old.at===at&&old.copies===copies&&old.smoke===smoke&&old.matrix.elements.every((v,i)=>Math.abs(v-matrix.elements[i])<1e-4))return old.list;
    const list=[];
    eachFire(mesh,(kind,p,h,bowl,smoke)=>list.push({kind,x:p.x,y:p.y,z:p.z,h,bowl,smoke,lx:0,lz:0,d:0}),inverse);
    places.set(mesh,{at,copies,smoke,matrix:matrix.clone(),list});
    return list;
  }
  let n=0;
  return {
    group,meshes,uniforms,
    /** A visible mesh of the kit. The engine calls this instead of drawing it. */
    see(mesh){seen.push(mesh)},
    is:isFire,
    counts:()=>({seen:n,flames:flames.geometry.instanceCount,smoke:smoke.geometry.instanceCount,beds:beds.map(b=>b.count)}),
    list:()=>order.slice(),
    update(camera,time,night,height){
      n=0;uniforms.time.value=time%3600;uniforms.night.value=night;uniforms.viewport.value=height;
      // The breeze of the trees and banners blows from the west and comes in gusts.
      const gust=.55+.25*Math.sin(time*.43)+.14*Math.sin(time*1.13+1.3)+.06*Math.sin(time*2.9);
      uniforms.wind.value.set(.99*gust,-.11*gust);
      group.updateMatrixWorld();inverse.copy(group.matrixWorld).invert();
      const e=group.matrixWorld.elements,px=camera.position.x-e[12],py=camera.position.y-e[13],pz=camera.position.z-e[14],v=camera.matrixWorldInverse.elements;
      order.length=0;
      for(const mesh of seen){
        // Whoever carries a torch may say how fast he goes, or that no wind reaches it.
        const move=mesh.userData.fireLean,w=mesh.userData.fireStill?0:1;
        lean.set((move?.[0]??0)+uniforms.wind.value.x*.16*w,(move?.[1]??0)+uniforms.wind.value.y*.16*w);
        for(const f of placesOf(mesh)){
          n++;const x=f.x-px,y=f.y+f.h*.5-py,z=f.z-pz;f.d=Math.hypot(x,y,z);
          // Too far, or behind the eye.
          if(f.d>(f.kind==='wick'?reach.wick:260)||v[2]*x+v[6]*y+v[10]*z>f.h*4+1)continue;
          f.lx=lean.x;f.lz=lean.y;order.push(f);
        }
      }
      seen.length=0;order.sort((a,b)=>a.d-b.d);
      let a=0,b=0;const c=[0,0];
      const near=order.filter(f=>FIRES[f.kind].tall>0).slice(0,FLAMES).reverse();
      for(const f of near){
        const k=FIRES[f.kind],g=flames.geometry.attributes,seed=hash(Math.round(f.x*4),Math.round(f.z*4))*31,wick=f.kind==='wick';
        g.iSeat.setXYZW(a,f.x,f.y,f.z,f.h);
        const wide=T.MathUtils.clamp(f.bowl/f.h,.10,2.5),fade=1-T.MathUtils.smoothstep(f.d,(wick?.7:.8)*(wick?reach.wick:260),wick?reach.wick:260);
        g.iForm.setXYZW(a,k.id,wide,seed,fade);
        const indoor=wick?.25:1;g.iLean.setXY(a,f.lx*indoor,f.lz*indoor);
        // Lattice steps a second: gas speed over the size of an eddy.
        g.iBeat.setX(a,wick?1:T.MathUtils.clamp(.62*Math.sqrt(9.8*f.h)/Math.max(.08,f.bowl)*.62,.9,4.2));a++;
      }
      for(const f of order.filter(f=>f.smoke>0&&f.d<220).slice(0,PLUMES).reverse()){
        const k=FIRES[f.kind],g=smoke.geometry.attributes,seed=hash(Math.round(f.x*4),Math.round(f.z*4))*31,tall=f.kind==='incense'?.55+f.bowl*4:.9+f.bowl*7;
        g.iSeat.setXYZW(b,f.x,f.y+(k.tall?f.h*.45:0),f.z,tall);
        g.iForm.setXYZW(b,k.soot,f.kind==='incense'?f.bowl*.35:f.bowl*.62,seed,f.smoke*(1-T.MathUtils.smoothstep(f.d,140,220)));
        g.iLean.setXY(b,0,0);b++;
      }
      for(const f of order){
        const type=FIRES[f.kind].fuel-1;if(type<0||f.d>60||c[type]>=BEDS)continue;
        const r=f.bowl*.96;
        matrix.makeRotationY(hash(f.x,f.z)*6.28).scale(view.set(r,r*Math.min(1,1.05),r)).setPosition(f.x,f.y,f.z);
        beds[type].setMatrixAt(c[type]++,matrix);
      }
      for(const [mesh,count] of [[flames,a],[smoke,b]]){
        mesh.geometry.instanceCount=count;mesh.visible=count>0;
        for(const key in mesh.geometry.attributes)if(key[0]==='i'){const t=mesh.geometry.attributes[key];t.clearUpdateRanges();t.addUpdateRange(0,count*t.itemSize);t.needsUpdate=true}
      }
      beds.forEach((m,i)=>{m.count=c[i];m.visible=c[i]>0;m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,c[i]*16);m.instanceMatrix.needsUpdate=true});
    },
    dispose(){for(const o of meshes){o.geometry.dispose();o.material.dispose()}uniforms.eddies.value.dispose();group.removeFromParent()},
  };
}
