// Nobody may fill the picture. A person who stands closer than a metre to the
// lens, or between the lens and Lykos, is thinned out pixel by pixel. One
// shared value drives it, so whoever draws people needs only these few lines:
//   every frame, for each person: thinFor(person,foot,camera,hero,dt), into his row of data;
//   Object.assign(shader.uniforms,lens);
//   vertex:   thinVertex before main, vThin=mix(1.,that number,lensOn.w);
//   fragment: thinFragment before main, thinOut(); first in main.
// lensOn.xyz is Lykos in scene coordinates; w is 0 in first person, 1 behind him.
import {BufferAttribute,Matrix4,Vector3,Vector4} from 'three';
import {allPlacements} from '../world/tree-batches.js';
import {moduleWorker} from '../core/module-worker.js';
import {centres} from './leaf-centres.js';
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
  uniform vec4 lensOn;varying float vThin;`;
export const thinFragment=/* glsl */`
  varying float vThin;
  void thinOut(){if(vThin<.999&&vThin<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;}`;
/** How much of somebody who stands at foot may be seen: 0 nothing, 1 all of him. */
export function thinAt(foot,camera,hero,on=1){
  const s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  if(on<=0||Math.abs(foot.y+.9-camera.y)>2.3)return 1;
  const ax=foot.x-camera.x,az=foot.z-camera.z,bx=hero.x-camera.x,bz=hero.z-camera.z,l=Math.max(Math.hypot(bx,bz),.001),t=(ax*bx+az*bz)/l;
  const line=1-(1-s(.34,.38,Math.hypot(ax-bx*t/l,az-bz*t/l)))*s(-.1,.2,t)*(1-s(l-.64,l-.56,t));
  return 1+(Math.min(s(.74,.84,Math.hypot(ax,az)),line)-1)*on;
}
/** He is there or he is not. Whoever stands still on the edge would be a net of dots for as long as he stands there, so
 *  the edge is wide in this sum only: he goes when he is well inside it, comes back when he is well out, a quarter of a second each. */
export function thinFor(p,foot,camera,hero,dt){
  const a=Math.abs(foot.x-camera.x)+Math.abs(foot.z-camera.z)>9?1:thinAt(foot,camera,hero),to=p.thinned?a>.85?1:0:a<.4?0:1,was=p.thin??to;
  p.thinned=!to;return p.thin=was+Math.max(-dt*4,Math.min(dt*4,to-was));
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
    // The open place has a narrow edge: whoever stands still beside a stool does not see it as a net of dots.
    float k=smoothstep(.40,.60,veilKeep(-vViewPosition));if(k<.999&&k<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;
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

// Plain lists of a plant's corners and faces, for leaf-centres.js. Straight copies wherever the plant allows it.
function corners(geometry){
  const p=geometry.attributes.position,n=p.count,x=geometry.index;let position;
  if(p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute&&p.itemSize===3)position=p.array.slice(0,3*n);
  else{position=new Float32Array(3*n);for(let i=0;i<n;i++){position[3*i]=p.getX(i);position[3*i+1]=p.getY(i);position[3*i+2]=p.getZ(i)}}
  return {position,index:x?Uint32Array.from(x.array.subarray(0,x.count)):null};
}
function know(geometry,{at,leaves,reach}){
  geometry.setAttribute('leafAt',new BufferAttribute(at,4));Object.assign(geometry.userData,{leaves,reach});return geometry;
}
/** At once, for whoever cannot wait. */
export function leafCentres(geometry){
  if(geometry.attributes.leafAt)return geometry;
  const {position,index}=corners(geometry),work=centres(position,index);let q;do q=work.next();while(!q.done);return know(geometry,q.value);
}
const plants=new Set(),fresh=[],away=new Map();let idle=0,helper=null,turn=0;
/** A plant that will be drawn. Until its leaves are known it is thinned like a stem. */
export function leafy(mesh){if(!mesh.isBatchedMesh&&!mesh.isSkinnedMesh&&mesh.geometry?.attributes?.position&&mesh.geometry.attributes.position.count<3e5){if(!plants.has(mesh))fresh.push(mesh);plants.add(mesh)}return mesh}
/** Its positions are read once more, when he first comes near (cold-store.js). */
export const isLeafy=mesh=>plants.has(mesh);
/** Hands the nearest plants whose leaves are not known yet to the helper, two at a time. */
export function tendLeaves(camera){
  if(typeof Worker==='undefined')return;
  helper??=moduleWorker('./leaf-worker.js',import.meta.url).then(w=>{
    w.onmessage=({data})=>{const g=away.get(data.id);away.delete(data.id);if(g)know(g,data)};
    w.onerror=e=>{e.preventDefault?.();away.clear();helper.worker=null};return helper.worker=w;
  }).catch(()=>{helper.worker=null});
  if(helper.worker===undefined){idle=.2;return}
  if(!helper.worker||away.size>1){idle=helper.worker?.1:1e9;return}
  let best=null,least=1e9;o.setFromMatrixPosition(camera.matrixWorld);const out=new Set(away.values());
  // A plant changes its geometry with the distance, so the one it has now counts.
  for(const m of plants){if(!m.parent||!m.visible||m.geometry.attributes.leafAt||out.has(m.geometry))continue;const e=m.matrixWorld.elements,d=m.isInstancedMesh?20:Math.hypot(e[12]-o.x,e[14]-o.z);if(d<least){least=d;best=m}}
  if(!best||least>40){idle=.5;return}
  const job=corners(best.geometry);away.set(job.id=++turn,best.geometry);idle=.05;
  helper.worker.postMessage(job,[job.position.buffer,...job.index?[job.index.buffer]:[]]);
}
const W=16,H=9,cells=new Uint8Array(W*H),M=new Matrix4(),I=new Matrix4(),c=new Vector3(),o=new Vector3();
// The plants about him, found anew every few steps: looking at a thousand
// roots five times a second costs more than all their leaves.
const REACH=30,STEPS=4,near={at:new Vector3(1e9,0,0),age:1e9,list:[]},widest=e=>Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));
// Where the copies of a mesh stand. What is drawn is packed anew with every turn
// of the head (tree-batches.js), so the full list counts, sorted once by squares.
const SQUARE=32,squares=new WeakMap(),square=(x,z)=>Math.floor(x/SQUARE)*65536+Math.floor(z/SQUARE);
function standing(mesh){
  let q=squares.get(mesh);const all=allPlacements.get(mesh),r=all?.matrices??mesh.instanceMatrix.array,count=all?.count??mesh.count;
  if(q&&q.r===r&&q.count===count)return q;
  q={r,count,at:new Map(),wide:1};
  for(let i=0;i<count;i++){const k=square(r[16*i+12],r[16*i+14]),l=q.at.get(k);if(l)l.push(i);else q.at.set(k,[i]);
    q.wide=Math.max(q.wide,Math.hypot(r[16*i],r[16*i+1],r[16*i+2]),Math.hypot(r[16*i+4],r[16*i+5],r[16*i+6]),Math.hypot(r[16*i+8],r[16*i+9],r[16*i+10]))}
  squares.set(mesh,q);return q;
}
// more: how far the eye may go before the list is made again.
function gather(eye,meshes,more,list=[]){
  for(const mesh of meshes){
    if(!mesh.parent)continue;const w=mesh.matrixWorld.elements,own=mesh.geometry.userData.reach,big=widest(w)*1.3;
    // Until its leaves are known a plant may be as large as the largest.
    if(!mesh.isInstancedMesh){if(Math.hypot(w[12]-eye.x,w[14]-eye.z)<2.6+more+Math.min(REACH,(own??REACH)*big))list.push(mesh,-1);continue}
    const q=standing(mesh),{r}=q,small=big/1.3||1,far=(2.6+more+Math.min(REACH,(own??REACH)*big*q.wide))/Math.min(small,Math.hypot(w[0],w[1],w[2])||1);
    c.copy(eye).applyMatrix4(I.copy(mesh.matrixWorld).invert());
    for(let u=Math.floor((c.x-far)/SQUARE);u<=Math.floor((c.x+far)/SQUARE);u++)for(let v=Math.floor((c.z-far)/SQUARE);v<=Math.floor((c.z+far)/SQUARE);v++)for(const i of q.at.get(u*65536+v)??[]){
      const x=r[16*i+12],y=r[16*i+13],z=r[16*i+14],a=w[0]*x+w[4]*y+w[8]*z+w[12]-eye.x,b=w[2]*x+w[6]*y+w[10]*z+w[14]-eye.z;
      const size=own===undefined?1:big*Math.max(Math.hypot(r[16*i],r[16*i+1],r[16*i+2]),Math.hypot(r[16*i+4],r[16*i+5],r[16*i+6]),Math.hypot(r[16*i+8],r[16*i+9],r[16*i+10])),d=2.6+more+Math.min(REACH,(own??REACH)*size);
      if(a*a+b*b<d*d)list.push(mesh,i);
    }
  }
  return list;
}
/** The share of the picture taken by leaves nearer than 2.6 m, 0 to 1. */
export function fillOf(camera,meshes=null){
  cells.fill(0);o.setFromMatrixPosition(camera.matrixWorld);const e=camera.projectionMatrix.elements;let n=0,list;
  if(meshes)list=gather(o,meshes,0);
  else{
    if(++near.age>12||near.at.distanceTo(o)>STEPS){near.list.length=0;gather(o,plants,STEPS,near.list);near.at.copy(o);near.age=0}
    else if(fresh.length)gather(near.at,fresh,STEPS,near.list);
    fresh.length=0;list=near.list;
  }
  for(let j=0;j<list.length;j+=2){
    const mesh=list[j],i=list[j+1],{leaves,reach}=mesh.geometry.userData;if(!leaves?.length||!mesh.visible||!mesh.parent)continue;
    M.copy(mesh.matrixWorld);if(i>=0){const q=standing(mesh);if(i>=q.count)continue;M.multiply(I.fromArray(q.r,16*i))}
    const q=M.elements,scale=Math.max(Math.hypot(q[0],q[1],q[2]),Math.hypot(q[4],q[5],q[6]),Math.hypot(q[8],q[9],q[10]));
    if(Math.hypot(q[12]-o.x,q[13]-o.y,q[14]-o.z)>reach*scale+2.6)continue;
    // The eye in the plant's own measure: nearly every leaf is out of reach, and that needs no matrix.
    const small=Math.min(Math.hypot(q[0],q[1],q[2]),Math.hypot(q[4],q[5],q[6]),Math.hypot(q[8],q[9],q[10]))||1e-6,most=(2.61/small)**2;
    c.copy(o).applyMatrix4(I.copy(M).invert());const ex=c.x,ey=c.y,ez=c.z;M.premultiply(camera.matrixWorldInverse);
    for(const l of leaves){
      const dx=l[0]-ex,dy=l[1]-ey,dz=l[2]-ez;if(dx*dx+dy*dy+dz*dz>most)continue;
      c.set(l[0],l[1],l[2]).applyMatrix4(M);const z=-c.z;if(z<.12||c.length()>2.6)continue;
      const u=(c.x*e[0]/z*.5+.5)*W,v=(c.y*e[5]/z*.5+.5)*H,r=l[3]*scale*.6/z,ru=r*e[0]*.5*W,rv=r*e[5]*.5*H;
      for(let a=Math.max(0,Math.floor(u-ru));a<=Math.min(W-1,Math.floor(u+ru));a++)for(let b=Math.max(0,Math.floor(v-rv));b<=Math.min(H-1,Math.floor(v+rv));b++)if(!cells[b*W+a]){cells[b*W+a]=1;n++}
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
