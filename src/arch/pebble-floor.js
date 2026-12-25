// Pebble floors, stone by stone.
//
// A floor is a list of stones (pipeline/pebbles/lay.py): place, length, width,
// turn and tone of each. The shader finds the four stones nearest to a point
// through a small grid, gives each its egg shape, worn crown and joint, and so
// stays sharp however close one kneels. Further off, where a stone is smaller
// than a pixel, a small averaged picture of the same stones takes over.
//
// Load on approach: a floor asks for its stones the first time it is drawn
// within `reach` metres, builds its tables in slices of a few milliseconds, and
// gives them back when many others have been visited since.
import {at as addressOf} from '../core/address.js';
import {declareFinish} from '../materials/finish.js';
import {pebbleSizes} from '../data/pebbles/index.js';
import {BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter,Mesh,MeshStandardMaterial,NearestFilter,
  PlaneGeometry,RGBAFormat,RGBAIntegerFormat,RepeatWrapping,ClampToEdgeWrapping,SRGBColorSpace,UnsignedByteType,UnsignedIntType,UnsignedShortType,Vector2,Vector3,Vector4} from 'three';

const CELL=.0065,ROW=1024,FAR=.004,KEEP=18;
// Fine mortar: river sand in lime, browned by feet.
const MORTAR=[.300,.232,.158];
const lin=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const enc=v=>255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055);

const blank=(type,array)=>{const t=new DataTexture(array,1,1,RGBAIntegerFormat,type);
  t.internalFormat=type===UnsignedIntType?'RGBA32UI':'RGBA16UI';t.needsUpdate=true;return t};
let none;
const nothing=()=>none??={grid:blank(UnsignedShortType,new Uint16Array(4)),stones:blank(UnsignedShortType,new Uint16Array(4)),
  far:(()=>{const t=new DataTexture(new Uint8Array([150,140,122,255]),1,1);t.colorSpace=SRGBColorSpace;t.needsUpdate=true;return t})(),
  contact:(()=>{const t=new DataTexture(new Uint8Array([255,255,255,255]),1,1);t.needsUpdate=true;return t})()};

// Decode the list. Exported for the tests.
export function readStones(raw){
  const v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  if(v.getUint32(0,true)!==0x314c4250)throw Error('not a pebble floor');
  const w=v.getFloat32(4,true),h=v.getFloat32(8,true),n=v.getUint32(12,true),palette=raw.subarray(16,16+384);
  let o=400;const part=k=>raw.subarray(o,o+=k);
  const u16=()=>{const lo=part(n),hi=part(n),r=new Uint16Array(n);let s=0;for(let i=0;i<n;i++)r[i]=s=(s+lo[i]+(hi[i]<<8))&65535;return r};
  const x=u16(),y=u16(),a=part(n),b=part(n),turn=part(n),tone=part(n);
  if(o!==raw.length)throw Error('pebble floor of the wrong length');
  return {w,h,n,palette,x,y,a,b,turn,tone};
}

// Which stones lie under each cell of the grid; at most four, nearest first.
export function* stoneTables(s,tile=false){
  const {w,h,n}=s,gx=Math.ceil(w/CELL-1e-6),gy=Math.ceil(h/CELL-1e-6),wide=n>65534;
  const grid=new (wide?Uint32Array:Uint16Array)(gx*gy*4),score=new Float32Array(gx*gy*4).fill(1e9);
  const cw=w/gx,ch=h/gy;
  const rows=Math.ceil(n/ROW)+1,stones=new Uint16Array(ROW*rows*4);
  const fw=Math.max(4,Math.round(w/FAR)),fh=Math.max(4,Math.round(h/FAR)),tw=w/fw,th=h/fh;
  const rgb=new Float32Array(fw*fh*3);
  for(let i=0;i<fw*fh;i++){rgb[i*3]=MORTAR[0]*.72;rgb[i*3+1]=MORTAR[1]*.72;rgb[i*3+2]=MORTAR[2]*.72}
  const pal=Array.from(s.palette,lin);
  for(let i=0;i<128;i++)for(let k=0;k<3;k++)stones[((rows-1)*ROW+i)*4+k]=pal[i*3+k]*65535;
  for(let i=0;i<n;i++){
    if(i%6000===5999)yield;
    stones[i*4]=s.x[i];stones[i*4+1]=s.y[i];stones[i*4+2]=s.a[i]<<8|s.b[i];stones[i*4+3]=s.turn[i]<<8|s.tone[i];
    const x=s.x[i]/65535*w,y=s.y[i]/65535*h,a=s.a[i]*1e-4,b=s.b[i]*1e-4,t=s.turn[i]*Math.PI/255,c=Math.cos(t),q=Math.sin(t);
    const ex=Math.hypot(a*c,b*q)+.0004,ey=Math.hypot(a*q,b*c)+.0004;
    const x0=Math.floor((x-ex)/cw),x1=Math.floor((x+ex)/cw),y0=Math.floor((y-ey)/ch),y1=Math.floor((y+ey)/ch);
    for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
      let J=j,K=k;
      if(tile){J=(j%gy+gy)%gy;K=(k%gx+gx)%gx}else if(j<0||k<0||j>=gy||k>=gx)continue;
      const dx=(k+.5)*cw-x,dy=(j+.5)*ch-y,u=dx*c+dy*q,v=dy*c-dx*q,d=Math.hypot(u/a,v/b)*b;
      if(d-b>.75*CELL)continue;
      const g=(J*gx+K)*4;let m=0;for(let z=1;z<4;z++)if(score[g+z]>score[g+m])m=z;
      if(d<score[g+m]){score[g+m]=d;grid[g+m]=i+1}
    }
    const p=s.tone[i]*3,f0=Math.floor((x-ex)/tw),f1=Math.floor((x+ex)/tw),g0=Math.floor((y-ey)/th),g1=Math.floor((y+ey)/th);
    for(let j=g0;j<=g1;j++)for(let k=f0;k<=f1;k++){
      let J=j,K=k;if(tile){J=(j%fh+fh)%fh;K=(k%fw+fw)%fw}else if(j<0||k<0||j>=fh||k>=fw)continue;
      const dx=(k+.5)*tw-x,dy=(j+.5)*th-y,u=dx*c+dy*q,v=dy*c-dx*q,r=Math.hypot(u/a,v/b);
      const f=Math.min(1,Math.max(0,(1-r)*b/tw+.5));if(!f)continue;
      const l=1.04-.30*r*r,o=(J*fw+K)*3;
      for(let z=0;z<3;z++)rgb[o+z]+=(pal[p+z]*l-rgb[o+z])*f;
    }
  }
  yield;
  // Fill gaps in the four places from the front, so that the shader can stop early.
  for(let g=0;g<grid.length;g+=4){
    const o=[0,1,2,3].sort((p,q)=>score[g+p]-score[g+q]).map(z=>grid[g+z]);
    grid[g]=o[0];grid[g+1]=o[1];grid[g+2]=o[2];grid[g+3]=o[3];
    if(g%120000===0)yield;
  }
  const far=new Uint8Array(fw*fh*4);
  for(let i=0;i<fw*fh;i++){for(let k=0;k<3;k++)far[i*4+k]=enc(rgb[i*3+k]);far[i*4+3]=255;if(i%120000===0)yield}
  return {grid,gx,gy,wide,stones,rows,far,fw,fh};
}

const breathe=()=>new Promise(done=>setTimeout(done,0));
const files=new Map();
async function load(file,tile){
  const r=await fetch(addressOf(new URL(`../data/pebbles/${file}.bin`,import.meta.url)));
  if(!r.ok)throw Error(`pebble floor ${file}: ${r.status}`);
  const raw=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  await breathe();
  const s=readStones(raw),work=stoneTables(s,tile);
  let step,at=performance.now();
  while(!(step=work.next()).done)if(performance.now()-at>5){await breathe();at=performance.now()}
  const t=step.value;
  const whole=(array,w,h,wide)=>{const x=new DataTexture(array,w,h,RGBAIntegerFormat,wide?UnsignedIntType:UnsignedShortType);
    x.internalFormat=wide?'RGBA32UI':'RGBA16UI';x.minFilter=x.magFilter=NearestFilter;x.unpackAlignment=4;x.needsUpdate=true;return x};
  const far=new DataTexture(t.far,t.fw,t.fh,RGBAFormat,UnsignedByteType);
  far.colorSpace=SRGBColorSpace;far.magFilter=LinearFilter;far.minFilter=LinearMipmapLinearFilter;far.generateMipmaps=true;far.anisotropy=8;
  far.wrapS=far.wrapT=tile?RepeatWrapping:ClampToEdgeWrapping;far.needsUpdate=true;
  return {grid:whole(t.grid,t.gx,t.gy,t.wide),stones:whole(t.stones,ROW,t.rows),far,cells:[t.gx,t.gy,t.rows-1],size:[s.w,s.h],
    bytes:t.grid.byteLength+t.stones.byteLength+t.far.byteLength*4/3};
}
// Floors in use. The one unseen for longest gives up its tables first.
const BUDGET=24e6;
export function trimFloors(now=performance.now()){
  const held=[...files.values()].filter(o=>o.ready).sort((a,b)=>a.seen-b.seen);let sum=held.reduce((s,o)=>s+o.ready.bytes,0);
  for(const old of held){
    if(files.size<=KEEP&&sum<=BUDGET||now-old.seen<4000)return;
    sum-=old.ready.bytes;for(const k of ['grid','stones','far'])old.ready[k].dispose();old.ready=null;files.delete(old.file);
  }
}
function want(file,tile){
  let f=files.get(file);
  if(!f){
    files.set(file,f={file,seen:0,ready:null});
    f.wait=load(file,tile).then(t=>{f.ready=t;trimFloors()},e=>{console.warn(e.message);f.failed=true});
  }
  f.seen=performance.now();
  return f;
}
export const pebbleStore={files,get bytes(){let b=0;for(const f of files.values())b+=f.ready?.bytes??0;return b}};

const HEAD=/* glsl */`
uniform highp usampler2D pbGrid;uniform highp usampler2D pbStones;uniform sampler2D pbFar;uniform sampler2D pbContact;
uniform vec4 pbSize;uniform vec3 pbCells;uniform vec4 pbShade;uniform vec4 pbSpan;
varying vec2 vPb;varying vec3 vPbEye;varying vec3 vPbU;varying vec3 vPbV;varying vec3 vPbN;varying vec2 vPbC;
float pbHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pbNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(pbHash(i),pbHash(i+vec2(1,0)),f.x),mix(pbHash(i+vec2(0,1)),pbHash(i+vec2(1,1)),f.x),f.y);}
// Height (m) above the bed, slope, and the stone that carries the point.
struct Pebble{float h;vec2 g;uint id;float r;vec2 q;float b;uvec4 s;};
Pebble pbAt(vec2 p){
  Pebble o;o.h=0.;o.g=vec2(0.);o.id=0u;o.r=9.;o.q=vec2(0.);o.b=.005;o.s=uvec4(0u);
  vec2 f=p/pbSize.xy;
  if(pbSize.z>.5)f=fract(f);else if(f.x<0.||f.y<0.||f.x>=1.||f.y>=1.)return o;
  uvec4 ids=texelFetch(pbGrid,ivec2(f*pbCells.xy),0);
  vec2 at=f*pbSize.xy;
  for(int i=0;i<4;i++){
    uint k=ids[i];if(k==0u)break;k-=1u;
    uvec4 s=texelFetch(pbStones,ivec2(int(k&1023u),int(k>>10u)),0);
    vec2 d=at-vec2(s.xy)/65535.*pbSize.xy;
    if(pbSize.z>.5)d-=pbSize.xy*floor(d/pbSize.xy+.5);
    float a=float(s.z>>8u)*1e-4,b=float(s.z&255u)*1e-4,t=float(s.w>>8u)*.0123200;
    float e=fract(float(k)*.61803+.31),e2=fract(float(k)*.75488+.17);
    vec2 u=vec2(cos(t),sin(t));if(e2>.5)u=-u;
    vec2 q=vec2(dot(d,u),dot(d,vec2(-u.y,u.x)))/vec2(a,b);
    // Egg: blunt at one end; a flat or a corner here and there.
    float lean=.10+.24*e;vec2 w=vec2(q.x,q.y*(1.+lean*q.x));
    float th=atan(w.y,w.x),bump=.055*sin(3.*th+e*40.)+.030*sin(5.*th+e2*50.);
    float r=length(w)*(1.+bump);
    if(r>=1.)continue;
    // Set on edge: a round shoulder, and a crown worn level by feet.
    float top=(.0030+.55*b)*(.86+.28*e2),m=r*r,ro=sqrt(max(0.,1.-m*m*.96));
    float h=top*ro;
    if(h>o.h){
      o.h=h;o.id=k+1u;o.r=r;o.q=q;o.b=b;o.s=s;
      vec2 n=w/max(r,.02);n=vec2(n.x+n.y*q.y*lean,n.y*(1.+lean*q.x))/vec2(a,b);
      o.g=-top*(1.92*m*r)/max(ro,.22)*(u*n.x+vec2(-u.y,u.x)*n.y);
    }
  }
  return o;
}
float pbBed(vec2 p){return .0034+.0009*pbNoise(p*90.)+.0004*pbNoise(p*900.);}
float pbCol(vec2 p){return max(pbAt(p).h,.0036);}
float pbSunk=1.,pbOcc=1.;
`;
const COLOUR=/* glsl */`#include <color_fragment>
  vec2 pbP=vPb;vec2 pbX=dFdx(vPb),pbY=dFdy(vPb);
  float pbLong=max(length(pbX),length(pbY)),pbFoot=sqrt(max(1e-12,abs(pbX.x*pbY.y-pbX.y*pbY.x)));
  // Tone of the averaged picture, for all that lies too far to see stones.
  vec3 pbFarC=textureGrad(pbFar,vPb/pbSize.xy,pbX/pbSize.xy,pbY/pbSize.xy).rgb;
  float pbNear=(1.-smoothstep(.0045,.0100,pbLong))*pbShade.w;
  vec3 pbNrm=vec3(0.,1.,0.);float pbRough=.62;vec3 pbC=pbFarC;
  float pbDrift=pbNoise(vPb*1.7+3.1)*.6+pbNoise(vPb*5.3)*.4;
  float pbWet=pbShade.x*smoothstep(.40,.62,pbDrift);
  if(pbNear>.004){
    vec3 eye=normalize(vPbEye);vec2 slip=eye.xz/max(eye.y,.16);
    // Look into the joints: three steps down along the line of sight.
    float fine=1.-smoothstep(.0010,.0035,pbLong);
    if(fine>.01){float H=.0066;vec2 q=pbP;
      for(int i=0;i<3;i++){float h=pbCol(q);q=pbP-slip*(H-h)*fine;}pbP=q;}
    Pebble s=pbAt(pbP);
    float bed=pbBed(pbP),edge=max(pbFoot*.9,.00012);
    float cover=s.id==0u?0.:smoothstep(-edge,edge,s.h-bed);
    // Sand and lime between.
    float grain=pbNoise(pbP*1500.),grit=pbHash(floor(pbP*1300.));
    vec3 mortar=vec3(${MORTAR})*(.72+.42*grain)*(.86+.3*pbDrift);
    mortar=mix(mortar,vec3(.62,.55,.44),step(.93,grit)*.55*fine);mortar=mix(mortar,vec3(.07,.06,.055),step(.95,1.-grit)*.6*fine);
    float hide=smoothstep(.0,.0030,bed-.0012);
    vec3 stone=mortar;float e=0.,e2=0.;
    if(s.id>0u){
      stone=vec3(texelFetch(pbStones,ivec2(int(s.s.w&255u),int(pbCells.z)),0).rgb)/65535.;
      e=fract(float(s.id)*.4142+.27);e2=fract(float(s.id)*.7321+.61);
      vec2 g=s.q*vec2(1.35,1.)*s.b;float lum=dot(stone,vec3(.3,.6,.1));
      float mott=pbNoise(g*420.+e*91.),fleck=pbNoise(g*1700.+e2*57.),cloud=pbNoise(g*150.+e*33.);
      stone*=mix(1.,.80+.40*mott,fine)*(.90+.20*cloud);
      // One in ten carries a vein or a band; pale stones have dark specks.
      float vein=abs(dot(g,vec2(cos(e*6.3),sin(e*6.3)))+.0007*(mott-.5)-(e2-.95)*.04);
      stone=mix(stone,mix(vec3(.72,.68,.60),vec3(.10,.09,.08),step(.32,lum)),step(.90,e2)*fine*.55*(1.-smoothstep(.0002,.0007,vein)));
      stone=mix(stone,stone*.45,fine*smoothstep(.74,.86,fleck)*(.35+.65*e)*.8);
      // Feet polish the crown and bring out a paler middle; dirt stays below.
      float crown=1.-smoothstep(.35,.95,s.r);
      stone*=mix(.62,1.05,smoothstep(1.,.72,s.r));
      stone=mix(stone,stone*1.16+.012,crown*e*.8);
      stone=mix(stone,mortar*.9,.55*smoothstep(.0012,.0,s.h-bed));
    }
    float low=clamp((.0072-max(s.h,bed))/.0040,0.,1.);
    pbOcc=mix(1.,1.-.62*low*low,pbNear);
    vec3 nearC=mix(mortar*.86,stone,cover);
    pbC=mix(pbFarC,nearC,pbNear);
    vec2 tilt=s.g*cover+(1.-cover)*vec2(pbNoise(pbP*700.)-.5,pbNoise(pbP*700.+9.)-.5)*.7*fine;
    tilt+=cover*fine*.05*vec2(pbNoise(pbP*1100.)-.5,pbNoise(pbP*1100.+5.)-.5);
    tilt*=pbNear*(1.-.55*smoothstep(.0015,.0060,pbLong));
    pbNrm=normalize(vec3(-tilt.x,1.,-tilt.y));
    float shine=cover*(.45+.55*(1.-smoothstep(.2,.9,s.r)));
    pbRough=mix(pbRough,mix(.94,.58-.24*shine*(.6+.4*e)*pbShade.y,cover),pbNear);
    #if NUM_DIR_LIGHTS>0
    // The stones shade their neighbours when the sun is low.
    vec3 sun=vec3(dot(directionalLights[0].direction,vPbU),dot(directionalLights[0].direction,vPbN),dot(directionalLights[0].direction,vPbV));
    if(fine>.01&&sun.y>.02){vec2 to=sun.xz/max(sun.y,.12);float here=max(s.h,bed),dark=0.;
      for(int i=1;i<=3;i++){float up=.0011*float(i);dark=max(dark,(pbCol(pbP+to*up)-here-up)/.0011);}
      pbSunk=1.-.85*clamp(dark,0.,1.)*fine;}
    #endif
    // Water fills the joints before it covers the crowns.
    float pool=pbWet*smoothstep(.0072,.0050,max(s.h,bed));
    pbC*=mix(1.,.62,pbWet*pbNear);
    pbRough=mix(pbRough,.16,pbWet*(.55+.45*pool)*pbNear);
    pbNrm=normalize(mix(pbNrm,vec3(0.,1.,0.),pool*.8*pbNear));
  }
  pbC*=mix(1.,.72,pbWet*(1.-pbNear));pbRough=mix(pbRough,.30,pbWet*(1.-pbNear));
  // Traffic greys the middle; washing never reaches the edges.
  pbC*=.93+.14*pbDrift;
  diffuseColor.rgb=pbC*diffuse;
`;

// Room shading from the floor that this one lies upon.
const q0=new Vector3();
function inherit(mesh,under){
  const map=under.material?.aoMap,g=under.geometry,p=g?.attributes.position,uv=map&&g.attributes[map.channel?`uv${map.channel}`:'uv'];
  if(!uv)return;
  under.updateWorldMatrix(true,false);mesh.updateWorldMatrix(true,false);
  const {x:ox,z:oz}=mesh.geometry.boundingSphere?.center??q0;
  const to=mesh.matrixWorld.clone().invert().multiply(under.matrixWorld),q=new Vector3();
  const index=g.index,count=index?index.count:p.count,v=i=>{const k=index?index.getX(i):i;q.fromBufferAttribute(p,k).applyMatrix4(to);return [q.x-ox,q.z-oz,uv.getX(k),uv.getY(k),q.y]};
  for(let i=0;i+2<count;i+=3){
    const [a,b,c]=[v(i),v(i+1),v(i+2)],d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
    if(Math.abs(d)<1e-5||Math.max(a[4],b[4],c[4])-Math.min(a[4],b[4],c[4])>.02)continue;
    const s=(-a[0]*(c[1]-a[1])+(c[0]-a[0])*a[1])/d,t=(-(b[0]-a[0])*a[1]+a[0]*(b[1]-a[1]))/d;
    if(s<-.01||t<-.01||s+t>1.01)continue;
    const at=mesh.geometry.attributes.position,out=new Float32Array(at.count*2);
    for(let j=0;j<at.count;j++){const x=at.getX(j)-ox-a[0],z=at.getZ(j)-oz-a[1],S=(x*(c[1]-a[1])-(c[0]-a[0])*z)/d,T=((b[0]-a[0])*z-x*(b[1]-a[1]))/d;
      out[j*2]=a[2]+S*(b[2]-a[2])+T*(c[2]-a[2]);out[j*2+1]=a[3]+S*(b[3]-a[3])+T*(c[3]-a[3])}
    mesh.geometry.setAttribute('pbContactUv',new BufferAttribute(out,2));
    return map;
  }
}

// `file` names the design. With `tile` it repeats over width by depth metres.
// wet 0..1: how much of the floor has just been washed. polish 0..1.
// indoor 0..1: under a roof the stones mirror pale walls, not the sky.
// under: the floor mesh beneath, whose contact shading this floor takes over.
// ground(u,v): height of an uneven bed at u,v metres from the middle.
// Pieces of pebble work put together by src/arch/floor-work.js. The geometry
// brings `pbAt`, the place in the file, and `pbDir`, the turn of the file.
export function layPieces({file,geometry,tile=false,wet=0,polish=.8,indoor=0,tint=0xffffff,reach=24,name='pebble pieces',under=null}){
  geometry.computeBoundingSphere();
  return lay({file,geometry,tile,wet,polish,indoor,tint,reach,name,under,pieces:true,far:geometry.boundingSphere.radius});
}
export function layPebbles({file,width=pebbleSizes[file][0],depth=pebbleSizes[file][1],x=0,y=0,z=0,turn=0,name='pebble floor',tile=false,wet=0,polish=.8,indoor=0,tint=0xffffff,reach=24,under=null,ground=null}){
  const geometry=new PlaneGeometry(width,depth,ground?Math.ceil(width/.5):1,ground?Math.ceil(depth/.5):1).rotateX(-Math.PI/2);
  if(ground){const p=geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)));geometry.computeVertexNormals();geometry.computeBoundingSphere()}
  const mesh=lay({file,geometry,width,depth,tile,wet,polish,indoor,tint,reach,name,under,far:Math.hypot(width,depth)/2});
  mesh.position.set(x,y,z);mesh.rotation.y=turn;
  return mesh;
}
function lay({file,geometry,width=pebbleSizes[file][0],depth=pebbleSizes[file][1],tile,wet,polish,indoor=0,tint,reach,name,under=null,pieces=false,far}){
  const count=geometry.attributes.position.count;
  if(!geometry.attributes.pbContactUv)geometry.setAttribute('pbContactUv',new BufferAttribute(new Float32Array(count*2).fill(.5),2));
  const o=nothing(),u={pbGrid:{value:o.grid},pbStones:{value:o.stones},pbFar:{value:o.far},pbContact:{value:o.contact},
    pbSize:{value:new Vector4(width,depth,tile?1:0,0)},pbCells:{value:new Vector3(1,1,0)},pbShade:{value:new Vector4(wet,polish,indoor,0)},pbSpan:{value:new Vector4(width/2,depth/2,0,0)}};
  const m=declareFinish(new MeshStandardMaterial({name:'pebble floor',color:tint,roughness:.6,metalness:0}),{kind:'stone'});
  m.userData.keepShader=true;m.customProgramCacheKey=()=>pieces?'pebble-floor-5':'pebble-floor-4';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${pieces?'attribute vec2 pbAt;attribute vec2 pbDir;':''}attribute vec2 pbContactUv;uniform vec4 pbSpan;varying vec2 vPb;varying vec3 vPbEye;varying vec3 vPbU;varying vec3 vPbV;varying vec3 vPbN;varying vec2 vPbC;`)
      .replace('#include <project_vertex>',`#include <project_vertex>
      vPb=${pieces?'pbAt':'position.xz+pbSpan.xy'};vPbC=pbContactUv;
      vPbU=normalize((modelViewMatrix*vec4(${pieces?'pbDir.x,0.,pbDir.y':'1.,0.,0.'},0.)).xyz);vPbN=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);vPbV=normalize((modelViewMatrix*vec4(${pieces?'-pbDir.y,0.,pbDir.x':'0.,0.,1.'},0.)).xyz);
      vPbEye=vec3(dot(-mvPosition.xyz,vPbU),dot(-mvPosition.xyz,vPbN),dot(-mvPosition.xyz,vPbV));`);
    s.fragmentShader=s.fragmentShader.replace('void main() {',HEAD+'void main() {')
      .replace('#include <color_fragment>',COLOUR)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=pbRough;')
      .replace('#include <normal_fragment_maps>','normal=normalize(vPbU*pbNrm.x+vPbN*pbNrm.y+vPbV*pbNrm.z);')
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      float pbAo=texture2D(pbContact,vPbC).r*pbOcc;reflectedLight.indirectDiffuse*=pbAo;
      reflectedLight.indirectSpecular*=mix(vec3(1.),vec3(.30,.245,.18),pbShade.z)*clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+pbAo,exp2(-16.*material.roughness-1.))-1.+pbAo,0.,1.);
      reflectedLight.directDiffuse*=pbSunk;reflectedLight.directSpecular*=pbSunk;`);
  };
  const mesh=new Mesh(geometry,m);
  mesh.name=name;
  mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;
  Object.assign(mesh.userData,{noMerge:true,...pieces&&{walkable:true,walkableMaxLift:1.4},pebbles:file,interpretation:'Design conjectural; craft after pebble floors of the later fifth century.'});
  const eye=new Vector3(),here=new Vector3();let own=null;
  // Nothing is drawn until the stones have come: the plain floor below shows.
  const full=geometry.index?.count??count;geometry.setDrawRange(0,0);
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    if(own?.ready){own.seen=performance.now();if(u.pbGrid.value===own.ready.grid)return}
    // Its tables were given up: let go of them here too, or they return to the card.
    else if(u.pbGrid.value!==o.grid){u.pbGrid.value=o.grid;u.pbStones.value=o.stones;u.pbFar.value=o.far;geometry.setDrawRange(0,0)}
    eye.setFromMatrixPosition(camera.matrixWorld);
    if(pieces)here.copy(geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);else here.setFromMatrixPosition(mesh.matrixWorld);
    if(eye.distanceTo(here)>reach+far)return;
    own=want(file,tile);
    const t=own.ready;if(!t)return;
    u.pbGrid.value=t.grid;u.pbStones.value=t.stones;u.pbFar.value=t.far;u.pbCells.value.set(...t.cells);
    u.pbSize.value.set(t.size[0],t.size[1],tile?1:0,0);u.pbSpan.value.set(...(tile?[0,0]:[t.size[0]/2,t.size[1]/2]),0,0);u.pbShade.value.w=1;
    if(under){const map=inherit(mesh,under);if(map)u.pbContact.value=map}
    geometry.setDrawRange(0,full);
  };
  return mesh;
}
