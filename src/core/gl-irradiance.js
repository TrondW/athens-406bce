// Five nested volumes (city, summit, tripods, theatre, agora). Pack the four signed
// polynomial coefficients along Y to use just two sampler slots for all fields.
import {Data3DTexture,DataArrayTexture,LinearFilter,HalfFloatType,Vector2,Vector3,Vector4} from 'three';
import {decodeRegion} from './irradiance-data.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {councilFloor} from '../arch/council.js';
import {chamber} from '../arch/council-chamber.js';
import {heightAt} from '../world/athens_heightfield.js';

export function packFields(regions) {
  const mx=k=>Math.max(...regions.map(r=>r[k]));
  const [W,H,X,Z]=['w','h','nx','nz'].map(mx), Y=regions.reduce((sum,r)=>sum+4*r.ny,0);
  const data=new Uint16Array(4*X*Y*Z),ground=new Uint16Array(4*W*H*regions.length);
  let start=0;
  const meta=regions.map(({light,probes,w,h,nx,ny,nz,step,origin,bias=0},layer)=>{
    for(let z=0;z<h;z++)ground.set(light.subarray(z*w*4,(z+1)*w*4),4*W*(z+layer*H));
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const src=16*(x+nx*(y+z*ny));
      for(let k=0;k<4;k++){
        const dest=4*(x+X*(start+y+k*ny+Y*z));
        for(let j=0;j<4;j++)data[dest+j]=probes[src+4*k+j];
      }
    }
    const row={size:new Vector3(nx,ny,nz),origin:new Vector3(...origin),spacing:new Vector3(...step),
      lm:new Vector3(w,h,layer),base:start,bias};
    start+=ny*4;
    return row;
  });
  const field=new Data3DTexture(data,X,Y,Z),surface=new DataArrayTexture(ground,W,H,regions.length);
  for(const t of [field,surface]){
    t.type=HalfFloatType;
    t.magFilter=t.minFilter=LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
  }
  return {field,surface,meta};
}

// The council chamber. A lookup made in it stays a full cell inside its walls,
// so the sunlit street outside never mixes into its corners or under its ceiling.
export function chamberLight(ground,spacing){
  const site=MONUMENTS_406BCE.new_bouleuterion,a=bearingToRotY(site.bearingDeg),y=councilFloor(site,ground);
  return {place:new Vector4(...site.enu,Math.cos(a),Math.sin(a)),
    half:new Vector4(chamber.inner.x+.15,chamber.inner.z+.15,y-.1,y+site.H-.02),
    inset:new Vector2(.15+Math.hypot(spacing.x,spacing.z),spacing.y+.35)};
}

const lightFunctions=/* glsl */`
uniform highp sampler3D agVolume;
uniform highp sampler2DArray agFloor;
struct AgGrid { vec3 size; vec3 origin; vec3 spacing; vec3 lm; float base; float bias; };
uniform AgGrid agGrid[5];
uniform float agDay;
uniform vec3 agRoot;
uniform vec4 agRoom,agRoomHalf;
uniform vec2 agRoomInset;
// Returns true in the room, and moves the lookup s clear of its walls.
bool agIndoors(vec3 p,inout vec3 s){
  if(p.y<agRoomHalf.z||p.y>agRoomHalf.w)return false;
  mat2 turn=mat2(agRoom.z,agRoom.w,-agRoom.w,agRoom.z);
  if(any(greaterThan(abs(turn*(p.xz-agRoom.xy)),agRoomHalf.xy)))return false;
  vec2 most=agRoomHalf.xy-agRoomInset.x;
  s.xz=agRoom.xy+clamp(turn*(s.xz-agRoom.xy),-most,most)*turn;
  s.y=min(s.y,agRoomHalf.w-agRoomInset.y);
  return true;
}
// Apply the height test before bilinear filtering. Interpolating an
// upper terrace and lower court first invents a fictitious receiver at
// every height between them. Keep the missing energy in the probe field.
vec4 agReceiver(ivec3 ij,vec2 cell,float y,vec2 rise){
  vec4 l=texelFetch(agFloor,ij,0);
  float planeY=y+dot(vec2(ij.xy)-cell,rise);
  float weight=1.-smoothstep(.065,.42,abs(planeY-l.a));
  return vec4(l.rgb*weight,weight);
}
vec3 agLight(AgGrid g,vec3 p,vec3 n,vec2 slope){
  // With probes closer together than a wall is deep, the nearest sample can
  // sit inside the stone. Look up the air in front of the face instead.
  vec3 s=p+n*g.bias;
  // Only the Agora field covers the room, and only it has a bias.
  bool indoors=g.bias>0.&&agIndoors(p,s);
  vec2 q=(s.xz-g.origin.xz)/g.spacing.xz;
  vec3 pixel=1./vec3(textureSize(agVolume,0));
  vec3 at=vec3(q.x,g.base,q.y)+.5;
  // Look up local grade from the first probe, since the DEM is not flat.
  float terrain=textureLod(agVolume,at*pixel,0.).a;
  at.y+=clamp((s.y-terrain-g.origin.y)/g.spacing.y,0.,g.size.y-1.);
  at*=pixel;
  vec3 k=vec3(0.,pixel.y*g.size.y,0.);
  vec3 c=textureLod(agVolume,at,0.).rgb;
  vec3 rad=c+n.x*textureLod(agVolume,at+k,0.).rgb+n.y*textureLod(agVolume,at+2.*k,0.).rgb+n.z*textureLod(agVolume,at+3.*k,0.).rgb;
  vec3 probes=max(vec3(.009),rad);
  if(indoors||n.y<=.68)return probes;
  vec2 scale=(g.size.xz-1.)/g.lm.xy;
  vec2 cell=(p.xz-g.origin.xz)/g.spacing.xz/scale-.5;
  vec2 atEdge=clamp(cell,vec2(0.),g.lm.xy-1.);
  ivec2 a=ivec2(atEdge),b=min(a+1,ivec2(g.lm.xy)-1);
  int layer=int(g.lm.z);
  vec2 f=fract(atEdge),rise=slope*g.spacing.xz*scale;
  vec4 lo=mix(agReceiver(ivec3(a,layer),cell,p.y,rise),
              agReceiver(ivec3(b.x,a.y,layer),cell,p.y,rise),f.x);
  vec4 hi=mix(agReceiver(ivec3(a.x,b.y,layer),cell,p.y,rise),
              agReceiver(ivec3(b,layer),cell,p.y,rise),f.x);
  vec4 filtered=mix(lo,hi,f.y);
  return probes+smoothstep(.68,.97,n.y)*(filtered.rgb-probes*filtered.a);
}
float agEdge(AgGrid g,vec2 p){
  vec2 t=(p-g.origin.xz)/g.spacing.xz;
  vec2 e=min(t,g.size.xz-1.-t);
  return smoothstep(0.,2.,min(e.x,e.y));
}
vec3 agBounce(vec3 p,vec3 n){
  // A continuous hillside can change several metres per city texel.
  // Project its geometric tangent plane onto the four texel centres.
  // Evaluate derivatives before branching and ignore bump-map ripples.
  vec3 face=cross(dFdx(p),dFdy(p));
  vec2 slope=clamp(-face.xz*sign(face.y)/max(abs(face.y),1e-12),vec2(-1.),vec2(1.));
  float summit=agEdge(agGrid[1],p.xz),street=agEdge(agGrid[2],p.xz),theatre=agEdge(agGrid[3],p.xz),agora=agEdge(agGrid[4],p.xz);
  vec3 ambient=vec3(.27,.31,.38)*(.76+.24*n.y);
  if(summit<1. && street<1. && theatre<1. && agora<1.){
    float city=agEdge(agGrid[0],p.xz);
    if(city>0.)ambient=mix(ambient,agLight(agGrid[0],p,n,slope),city);
  }
  if(summit>0.)ambient=mix(ambient,agLight(agGrid[1],p,n,slope),summit);
  if(street>0.)ambient=mix(ambient,agLight(agGrid[2],p,n,slope),street);
  if(theatre>0.)ambient=mix(ambient,agLight(agGrid[3],p,n,slope),theatre);
  if(agora>0.)ambient=mix(ambient,agLight(agGrid[4],p,n,slope),agora);
  return ambient;
}`;
const hook='#include <lights_fragment_end>';
export function attachBouncedLight(material,uniforms) {
  if(!material.isMeshStandardMaterial)return;
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'/athens-gi-7';
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    // vViewPosition includes batching, instancing, local animation and rebasing.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+lightFunctions)
      .replace(hook,hook+`
      {
        vec3 enu=cameraPosition-agRoot-vViewPosition*mat3(viewMatrix);
        vec3 N=normalize(normal*mat3(viewMatrix));
        vec3 gi=agBounce(enu,N);
        reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*.18+material.diffuseColor*gi*agDay;
      }`);
  };
}

export async function loadIrradiance(origin) {
  const specs=[
    ['city',768,5],
    ['summit',768,5],
    ['tripods',768,5],
    ['theatre',3072,6],
    ['agora-bounce',768,5,1.5],
  ];
  const regions=await Promise.all(specs.map(async ([name,spp,bounces,bias=0])=>{
    const response=await fetch(new URL('../data/irradiance/'+name+'.bin',import.meta.url));
    if(!response.ok)throw Error('Cannot load '+name+' irradiance. Run npm run bake:gi.');
    const r=decodeRegion(await response.arrayBuffer());
    if(r.samples!==spp||r.bounces!==bounces)throw Error('Unexpected lighting quality for '+name);
    return {...r,bias};
  }));
  const {field,surface,meta}=packFields(regions);
  // The terrain loads alongside this file. Read the floor at the first draw.
  let room;
  const fromRoom=key=>({get value(){return (room??=chamberLight(heightAt,meta[4].spacing))[key]}});
  const uniforms={agRoom:fromRoom('place'),agRoomHalf:fromRoom('half'),agRoomInset:fromRoom('inset'),agVolume:{value:field},agFloor:{value:surface},agGrid:{value:meta},
    agDay:{value:1},agRoot:origin};
  return {uniforms,stats:regions.map(({w,h,nx,ny,nz,samples,bounces,faces})=>({texels:w*h,probes:nx*ny*nz,samples,bounces,faces})),
    attach:material=>attachBouncedLight(material,uniforms),
    dispose(){field.dispose();surface.dispose()}};
}
