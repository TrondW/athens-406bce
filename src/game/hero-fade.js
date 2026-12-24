// Nobody may fill the picture. A person who stands closer than a metre to the
// lens, or between the lens and Lykos, is thinned out pixel by pixel. One
// shared value drives it, so whoever draws people needs only these few lines:
//   Object.assign(shader.uniforms,lens);
//   vertex:   thinVertex before main, vThin=thin(footpoint in the scene);
//   fragment: thinFragment before main, thinOut(); first in main.
// lensOn.xyz is Lykos in scene coordinates; w is 0 in first person, 1 behind him.
import {BufferAttribute,Matrix4,Vector3,Vector4} from 'three';
export const lens={lensOn:{value:new Vector4(0,0,0,0)}};
/** Where his own camera stands. Seen from anywhere else, by a film or a mirror, nothing is thinned. */
export const lensEye={value:new Vector3(0,-1e4,0)};
/** For one frame of his camera. The leaves part over a quarter of a second, never at once. */
export function lookFrom(eye,x,y,z,dt=1/60){
  const on=lens.lensOn.value;on.set(x,y,z,held?0:Math.min(1,on.w+dt*4));lensEye.value.copy(eye);
}
let held=false;
/** Everything is whole again. With `keep` it stays so, for a picture, until lookAway() is called anew. */
export const lookAway=(keep=false)=>{lens.lensOn.value.w=0;held=keep};
export const thinVertex=/* glsl */`
  uniform vec4 lensOn;varying float vThin;
  float thin(vec3 foot){
    if(lensOn.w<=0.||abs(foot.y+.9-cameraPosition.y)>2.3)return 1.;
    vec2 a=foot.xz-cameraPosition.xz,b=lensOn.xz-cameraPosition.xz;float l=max(length(b),.001),t=dot(a,b)/l;
    float near=smoothstep(.65,.95,length(a));
    // In the line of sight he is gone, with a narrow edge: half of him would be a net of dots.
    float line=1.-(1.-smoothstep(.28,.40,length(a-b*t/l)))*smoothstep(-.1,.2,t)*(1.-smoothstep(l-.75,l-.45,t));
    return mix(1.,min(near,line),lensOn.w);
  }`;
export const thinFragment=/* glsl */`
  varying float vThin;
  void thinOut(){if(vThin<.999&&vThin<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;}`;
/** The same sum in JavaScript, for tests and for anyone who needs to know. */
export function thinAt(foot,camera,hero,on=1){
  const s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  if(on<=0||Math.abs(foot.y+.9-camera.y)>2.3)return 1;
  const ax=foot.x-camera.x,az=foot.z-camera.z,bx=hero.x-camera.x,bz=hero.z-camera.z,l=Math.max(Math.hypot(bx,bz),.001),t=(ax*bx+az*bz)/l;
  const line=1-(1-s(.28,.40,Math.hypot(ax-bx*t/l,az-bz*t/l)))*s(-.1,.2,t)*(1-s(l-.75,l-.45,t));
  return 1+(Math.min(s(.65,.95,Math.hypot(ax,az)),line)-1)*on;
}

// Leaves and hung cloth have no footpoint. They part around the line from the
// lens to his body, measured on the picture at his distance, and close to the
// lens. A leaf is never cut: it draws in to its own middle and is gone. Cloth,
// stems and goods are thinned pixel by pixel.
/** 0 to 1: how far plants fill the picture. Then those beside him part as well. */
export const lensFill={value:0};
const keep=/* glsl */`
  uniform vec4 lensOn;uniform vec3 lensEye;uniform float lensFill;
  float veilKeep(vec3 p){
    if(lensOn.w<=0.||distance(cameraPosition,lensEye)>.5)return 1.;
    vec3 a=(viewMatrix*vec4(lensOn.xyz+vec3(0.,.1,0.),1.)).xyz,b=(viewMatrix*vec4(lensOn.xyz+vec3(0.,1.7,0.),1.)).xyz;
    float z=.5*(a.z+b.z),l=length(p),k=mix(smoothstep(.6,1.5,l),smoothstep(1.3,2.6,l),lensFill);
    if(z<-.6&&p.z<-.05){
      vec2 q=p.xy*z/p.z-a.xy,s=b.xy-a.xy;
      float d=length(q-s*clamp(dot(q,s)/max(dot(s,s),.01),0.,1.));
      k=min(k,1.-(1.-smoothstep(.34,1.05,d))*smoothstep(.3,.8,p.z-z));
    }
    return mix(1.,k,lensOn.w);
  }`;
// leafAt: the middle of the leaf this corner belongs to, and 0; without a leaf 1.
const leafVertex=/* glsl */`
  attribute vec4 leafAt;varying float vWhole;${keep}
  vec3 drawIn(vec3 at){
    vWhole=leafAt.w;if(leafAt.w>.5)return at;
    vec4 c=vec4(leafAt.xyz,1.);
    #ifdef USE_INSTANCING
      c=instanceMatrix*c;
    #endif
    return mix(leafAt.xyz,at,veilKeep((modelViewMatrix*c).xyz));
  }`;
const pixel=leaves=>/* glsl */`${keep}
  ${leaves?'varying float vWhole;':''}
  void partVeil(){
    ${leaves?'if(vWhole<.5)return;':''}
    float k=veilKeep(-vViewPosition);if(k<.999&&k<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;
  }`;
/** Let a finished standard material part before him. leaves: its meshes went through leafCentres. */
export function partBefore(m,leaves=false){
  const before=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=function(shader,renderer){
    before?.call(this,shader,renderer);
    Object.assign(shader.uniforms,lens,{lensEye,lensFill});
    const whole=leaves&&shader.vertexShader?.includes('#include <project_vertex>');
    if(whole)shader.vertexShader=shader.vertexShader.replace('void main() {',leafVertex+'\nvoid main() {').replace('#include <project_vertex>','transformed=drawIn(transformed);\n#include <project_vertex>');
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',pixel(whole)+'\nvoid main() {\npartVeil();');
  };
  m.customProgramCacheKey=()=>key+(leaves?'/veil-leaves':'/veil');
  return m;
}

/**
 * Gives every corner of a plant the middle of its own leaf: the pieces whose
 * triangles share edges, as long as they are small, or a single card. Long
 * pieces are stems. In steps, so that a large plant holds up no frame.
 */
function* centring(geometry,most=.45,card=2.4){
  const p=geometry.attributes.position,n=p.count,x=geometry.index,at=i=>x?x.getX(i):i,m=Math.floor((x?x.count:n)/3);
  const weld=new Int32Array(n),same=new Map(),up=new Int32Array(m).map((_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},edges=new Map();
  for(let i=0;i<n;i++){if(i%2048===2047)yield;const k=Math.round(p.getX(i)*5e3)+','+Math.round(p.getY(i)*5e3)+','+Math.round(p.getZ(i)*5e3),j=same.get(k);if(j===undefined)same.set(k,weld[i]=i);else weld[i]=j}
  for(let t=0;t<m;t++){
    if(t%1024===1023)yield;
    for(let e=0;e<3;e++){const a=weld[at(3*t+e)],b=weld[at(3*t+(e+1)%3)];if(a===b)continue;const k=Math.min(a,b)*n+Math.max(a,b),o=edges.get(k);if(o===undefined)edges.set(k,t);else up[find(t)]=find(o)}
  }
  const box=new Map(),of=new Int32Array(n).fill(-1);
  for(let t=0;t<m;t++){
    if(t%2048===2047)yield;const r=find(t);let b=box.get(r);if(!b)box.set(r,b=[1e9,1e9,1e9,-1e9,-1e9,-1e9,0]);b[6]++;
    for(let e=0;e<3;e++){const i=at(3*t+e),X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);of[i]=r;if(X<b[0])b[0]=X;if(Y<b[1])b[1]=Y;if(Z<b[2])b[2]=Z;if(X>b[3])b[3]=X;if(Y>b[4])b[4]=Y;if(Z>b[5])b[5]=Z}
  }
  yield;const out=new Float32Array(4*n),leaves=[];
  for(const b of box.values()){const size=Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2]),leaf=size<(b[6]<=4?card:most);b[7]=leaf?0:1;if(leaf&&size>.02)leaves.push([(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,size/2])}
  for(let i=0;i<n;i++){const b=box.get(of[i]);if(!b){out[4*i+3]=1;continue}out[4*i]=(b[0]+b[3])/2;out[4*i+1]=(b[1]+b[4])/2;out[4*i+2]=(b[2]+b[5])/2;out[4*i+3]=b[7]}
  geometry.setAttribute('leafAt',new BufferAttribute(out,4));
  // A sample of the leaves is enough to see how much of the picture they take.
  const step=Math.max(1,Math.ceil(leaves.length/240)),d=geometry.userData;d.leaves=leaves.filter((_,i)=>i%step===0).map(l=>[l[0],l[1],l[2],l[3]*Math.sqrt(step)]);d.reach=leaves.reduce((r,l)=>Math.max(r,Math.hypot(l[0],l[1],l[2])+l[3]),0);
}
export function leafCentres(geometry){if(!geometry.attributes.leafAt)for(const _ of centring(geometry));return geometry}
const plants=new Set();let work=null,idle=0;
/** A plant that will be drawn. Until its leaves are known it is thinned like a stem. */
export function leafy(mesh){if(!mesh.isBatchedMesh&&!mesh.isSkinnedMesh&&mesh.geometry?.attributes?.position&&mesh.geometry.attributes.position.count<3e5){plants.add(mesh)}return mesh}
/** Its positions are read once more, when he first comes near (cold-store.js). */
export const isLeafy=mesh=>plants.has(mesh);
/** A little of the waiting work, at most ms milliseconds, the nearest plant first. */
export function tendLeaves(camera,ms=1.5){
  const end=performance.now()+ms;
  while(performance.now()<end){
    if(!work){
      let best=null,least=1e9;o.setFromMatrixPosition(camera.matrixWorld);
      // A plant changes its geometry with the distance, so the one it has now counts.
      for(const m of plants){if(!m.parent||!m.visible||m.geometry.attributes.leafAt)continue;const e=m.matrixWorld.elements,d=m.isInstancedMesh?20:Math.hypot(e[12]-o.x,e[14]-o.z);if(d<least){least=d;best=m}}
      if(!best||least>40){idle=.5;return}work=centring(best.geometry);
    }
    if(work.next().done)work=null;
  }
}
const W=16,H=9,cells=new Uint8Array(W*H),M=new Matrix4(),I=new Matrix4(),c=new Vector3(),o=new Vector3();
/** The share of the picture taken by leaves nearer than 2.6 m, 0 to 1. */
export function fillOf(camera,meshes=plants){
  cells.fill(0);o.setFromMatrixPosition(camera.matrixWorld);const e=camera.projectionMatrix.elements;let n=0;
  for(const mesh of meshes){
    const {leaves,reach}=mesh.geometry.userData;if(!leaves?.length||!mesh.visible||!mesh.parent)continue;const count=mesh.isInstancedMesh?mesh.count:1;
    for(let i=0;i<count;i++){
      M.copy(mesh.matrixWorld);if(mesh.isInstancedMesh){mesh.getMatrixAt(i,I);M.multiply(I)}
      const q=M.elements,scale=Math.max(Math.hypot(q[0],q[1],q[2]),Math.hypot(q[4],q[5],q[6]),Math.hypot(q[8],q[9],q[10]));
      if(Math.hypot(q[12]-o.x,q[13]-o.y,q[14]-o.z)>reach*scale+2.6)continue;
      M.premultiply(camera.matrixWorldInverse);
      for(const l of leaves){
        c.set(l[0],l[1],l[2]).applyMatrix4(M);const z=-c.z;if(z<.12||c.length()>2.6)continue;
        const u=(c.x*e[0]/z*.5+.5)*W,v=(c.y*e[5]/z*.5+.5)*H,r=l[3]*scale*.6/z,ru=r*e[0]*.5*W,rv=r*e[5]*.5*H;
        for(let a=Math.max(0,Math.floor(u-ru));a<=Math.min(W-1,Math.floor(u+ru));a++)for(let b=Math.max(0,Math.floor(v-rv));b<=Math.min(H-1,Math.floor(v+rv));b++)if(!cells[b*W+a]){cells[b*W+a]=1;n++}
      }
    }
  }
  return n/(W*H);
}
let wait=0,goal=0;
/** Five times a second look, and between looks go there slowly. */
export function watchLeaves(camera,dt){
  if((idle-=dt)<=0)tendLeaves(camera);
  if((wait-=dt)<=0){wait=.2;camera.updateMatrixWorld();const f=fillOf(camera);goal=goal?(f>.18?1:0):(f>.25?1:0)}
  lensFill.value+=(goal-lensFill.value)*(1-Math.exp(-3*dt));
}
/** The same sum in JavaScript. All points in scene coordinates; the lens looks along the unit vector d. */
export function veilAt(p,eye,d,hero,on=1,fill=0){
  const s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};if(on<=0)return 1;
  const l=Math.hypot(d.x,d.z)||1e-6,right=[-d.z/l,0,d.x/l],up=[right[1]*d.z-right[2]*d.y,right[2]*d.x-right[0]*d.z,right[0]*d.y-right[1]*d.x];
  const view=(x,y,z)=>{const v=[x-eye.x,y-eye.y,z-eye.z],by=w=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2];return [by(right),by(up),by([d.x,d.y,d.z])]};
  const q=view(p.x,p.y,p.z),a=view(hero.x,hero.y+.1,hero.z),b=view(hero.x,hero.y+1.7,hero.z),z=(a[2]+b[2])/2;
  const l1=Math.hypot(...q);let keep=s(.6,1.5,l1)*(1-fill)+s(1.3,2.6,l1)*fill;
  if(z>.6&&q[2]>.05){
    const u=q[0]*z/q[2]-a[0],v=q[1]*z/q[2]-a[1],m=b[0]-a[0],n=b[1]-a[1],t=Math.max(0,Math.min(1,(u*m+v*n)/Math.max(m*m+n*n,.01)));
    keep=Math.min(keep,1-(1-s(.34,1.05,Math.hypot(u-m*t,v-n*t)))*s(.3,.8,z-q[2]));
  }
  return 1+(keep-1)*on;
}
