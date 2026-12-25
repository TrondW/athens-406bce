// Five nested volumes (city, summit, tripods, theatre, agora). Pack the four signed
// polynomial coefficients along Y to use just two sampler slots for all fields.
import {at as addressOf} from './address.js';
import {Color,Data3DTexture,DataArrayTexture,LinearFilter,HalfFloatType,Vector2,Vector3,Vector4} from 'three';
import {decodeRegion} from './irradiance-data.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {councilFloor} from '../arch/council.js';
import {chamber} from '../arch/council-chamber.js';
import {heightAt} from '../world/athens_heightfield.js';
import {parthenonBase,plan as parthenon} from '../arch/parthenon.js';
import {cellaFunctions,cellaUniforms,openingFunctions} from './cella-light.js';
import {createPorchLight,porchFunctions,shadeFront} from './porch-light.js';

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

// The round hall of the fifty: middle, square of the radius to the middle of its wall, and floor.
function hallOfFifty(ground){const [x,z]=MONUMENTS_406BCE.tholos.enu;return new Vector4(x,z,8.8*8.8,ground(x,z)-.4)}

// The field was traced while the ceiling of the Parthenon's colonnade lay lower. The probes above it stood in
// the dark of the roof. Up there a face takes the light 10.2 m over the stylobate instead.
export function colonnade(ground){
  const site=MONUMENTS_406BCE.parthenon,a=bearingToRotY(site.bearingDeg),y=parthenonBase(ground),{ax,az,cw,z1,t,outer}=parthenon;
  const reach=outer.fA-outer.dA+.05;
  return {place:new Vector4(...site.enu,Math.cos(a),Math.sin(a)),
    half:new Vector4(ax+reach,az+reach,cw/2-t/2,z1-t/2),height:new Vector2(y+10.2,y+13.98)};
}

const lightFunctions=/* glsl */`
uniform highp sampler3D agVolume;
uniform highp sampler2DArray agFloor;
struct AgGrid { vec3 size; vec3 origin; vec3 spacing; vec3 lm; float base; float bias; };
uniform AgGrid agGrid[5];
uniform vec3 agDay;
uniform vec3 agRoot;
uniform vec4 agRoom,agRoomHalf;
uniform vec2 agRoomInset;
uniform vec4 agAisle,agAisleHalf;
uniform vec2 agAisleTop;
uniform vec4 agRound;
// How far this surface stands in the council chamber or the round hall, where no sky is overhead.
float agIn=0.;
vec3 agUnder(vec3 p){
  if(p.y<agAisleTop.x||p.y>agAisleTop.y)return p;
  vec2 q=abs(mat2(agAisle.z,agAisle.w,-agAisle.w,agAisle.z)*(p.xz-agAisle.xy));
  if(all(lessThan(q,agAisleHalf.xy))&&any(greaterThan(q,agAisleHalf.zw)))p.y=agAisleTop.x;
  return p;
}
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
  // Ground that lay inside a solid when the light was traced holds exactly
  // zero. That is no measurement, so a floor laid there later must not read
  // it. Leave such texels to the probes in the air above.
  weight*=smoothstep(.001,.02,max(l.r,max(l.g,l.b)));
  return vec4(l.rgb*weight,weight);
}
vec3 agLight(AgGrid g,vec3 p,vec3 n,vec2 slope){
  // With probes closer together than a wall is deep, the nearest sample can
  // sit inside the stone. Look up the air in front of the face instead.
  vec3 s=p+n*g.bias;
  // Only the Agora field covers the room; a field without a bias need not ask.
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
  // A texel of the city's chart is eight metres wide. Beside a house it holds the dark at the foot of the wall for
  // the whole yard, and ends hard where the ground begins to climb. The air above says how dark it can be.
  if(g.spacing.x>10.)filtered.rgb=max(filtered.rgb,probes*filtered.a*.72);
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
  // One loop, not five calls: each call puts the whole of agLight into the program again, and the card translates it again.
  float share[5];
  share[0]=summit<1. && street<1. && theatre<1. && agora<1.?agEdge(agGrid[0],p.xz):0.;
  share[1]=summit;share[2]=street;share[3]=theatre;share[4]=agora;
  for(int k=0;k<5;k++)if(share[k]>0.)ambient=mix(ambient,agLight(agGrid[k],k==1?agUnder(p):p,n,slope),share[k]);
  if(agora>0.){
    // The field was traced with these two rooms closed and holds no light at all in them. By day it comes from the
    // windows and the door, falls on the floor and the benches and goes from clay to limewash to timber: warm,
    // strongest low down, weakest under the ceiling. The amounts are judged by eye, not traced.
    vec2 q=p.xz-agRound.xy;vec3 s=p;float up=p.y-agRound.w;
    bool fifty=dot(q,q)<agRound.z&&up>0.&&up<9.&&(up<3.6||n.y<.3);
    if(fifty||agIndoors(p,s)){
      float high=clamp(fifty?up/6.:(p.y-agRoomHalf.z)/(agRoomHalf.w-agRoomHalf.z),0.,1.);
      ambient=ambient*.5+vec3(.213,.186,.150)*mix(1.12,.62,high)*(1.+.24*n.y);
      agIn=1.;
    }
  }
  return ambient;
}
// The field at one place without a face: its mean, and how it leans along each axis.
vec3 agAround(AgGrid g,vec3 p,out vec3 x,out vec3 y,out vec3 z){
  vec2 q=(p.xz-g.origin.xz)/g.spacing.xz;
  vec3 pixel=1./vec3(textureSize(agVolume,0)),at=vec3(q.x,g.base,q.y)+.5;
  float terrain=textureLod(agVolume,at*pixel,0.).a;
  at.y+=clamp((p.y-terrain-g.origin.y)/g.spacing.y,0.,g.size.y-1.);
  at*=pixel;
  vec3 k=vec3(0.,pixel.y*g.size.y,0.);
  x=textureLod(agVolume,at+k,0.).rgb;y=textureLod(agVolume,at+2.*k,0.).rgb;z=textureLod(agVolume,at+3.*k,0.).rgb;
  return textureLod(agVolume,at,0.).rgb;
}
`+openingFunctions;
const hook='#include <lights_fragment_end>';
export function attachBouncedLight(material,uniforms) {
  if(!material.isMeshStandardMaterial)return;
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  // The light of closed rooms is a long piece of program. Merely to carry it, a surface out in the street costs
  // the graphics card twice the time, so only what stands in such a room has it (room-reach.js).
  const rooms=()=>material.userData.litRoom!==false;
  material.customProgramCacheKey=()=>key+'/athens-gi-15'+(rooms()?'/rooms':'');
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    // vViewPosition includes batching, instancing, local animation and rebasing.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+lightFunctions+(rooms()?cellaFunctions:'')+porchFunctions)
      .replace(hook,hook+`
      {
        vec3 enu=cameraPosition-agRoot-vViewPosition*mat3(viewMatrix);
        vec3 N=normalize(normal*mat3(viewMatrix));
        vec3 gi=agBounce(enu,N);
        vec3 sunward=vec3(0.,1.,0.),sunlight=vec3(0.);
        #if NUM_DIR_LIGHTS > 0
          sunward=directionalLights[0].direction*mat3(viewMatrix);sunlight=directionalLights[0].color;
        #endif
        // Under roofs the light comes through their openings: porches and stoas, and the rooms of the Erechtheion.
        vec3 lamp,back=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
        float outside,roofed=plLight(enu,N,back,material.roughness,sunward,sunlight,agDay,gi,outside);
        ${shadeFront}
        float escape=1.,before=dot(gi,vec3(.2126,.7152,.0722)),cella=0.;
        ${rooms()?'cella=ecLight(enu,N,back,material.roughness,sunward,sunlight,agDay,gi,lamp,escape);':'lamp=vec3(0.);'}
        float agSeen=dot(gi,vec3(.2126,.7152,.0722));
        // Metal has no diffuse light. Its colour comes from reflections.
        reflectedLight.indirectDiffuse=(reflectedLight.indirectDiffuse*.095*(1.-cella)*(1.-.85*agIn)*min(1.,agSeen/max(before,1e-4))
          +material.diffuseContribution*(gi*agDay+lamp));
        // The sky map does not know about roofs. Where the baked field says
        // the sky is hidden, reflect the light of the surroundings instead.
        float agOpen=smoothstep(.04,.34,before)*escape*roofed*(1.-.9*agIn);
        reflectedLight.indirectSpecular=mix(gi*agDay*material.specularColorBlended*.8,reflectedLight.indirectSpecular,agOpen);
        ${rooms()?`if(cella>0.){
          reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,
            ecMirror(enu,back,material.roughness,sunward,sunlight,agDay,gi,lamp)*material.specularColorBlended,cella);
        }`:''}
      }`);
  };
}

// Probes in the depth of a porch, traced again for the sun and sky that are seen
// (pipeline/bake-porch-light.mjs). They replace those of the Agora field.
export function layPorches(region,bytes){
  const [magic,count,total,version]=new Uint32Array(bytes,0,4),{nx,ny,nz,probes}=region;
  if(magic!==0x48435250||version!==1||total!==nx*ny*nz||bytes.byteLength!==16+28*count)throw Error('Invalid porch light');
  for(let at=16;at<bytes.byteLength;at+=28){
    const probe=16*new Uint32Array(bytes,at,1)[0],light=new Uint16Array(bytes,at+4,12);
    for(let k=0;k<4;k++)probes.set(light.subarray(3*k,3*k+3),probe+4*k);
  }
  return region;
}

async function readFields(){
  const specs=[
    ['city',768,5],
    // The bias keeps probes inside the Parthenon's masonry from darkening its
    // outer wall and architrave.
    ['summit',768,5,.75],
    // So do the street's house walls: samples stand 1.33 m apart (B177).
    ['tripods',768,5,1.35],
    ['theatre',3072,6,1.5],
    ['agora-bounce',768,5,1.5],
  ];
  const porches=fetch(addressOf(new URL('../data/irradiance/porches.bin',import.meta.url)));
  const regions=await Promise.all(specs.map(async ([name,spp,bounces,bias=0])=>{
    const response=await fetch(addressOf(new URL('../data/irradiance/'+name+'.bin',import.meta.url)));
    if(!response.ok)throw Error('Cannot load '+name+' irradiance. Run npm run bake:gi.');
    const r=decodeRegion(await response.arrayBuffer());
    if(r.samples!==spp||r.bounces!==bounces)throw Error('Unexpected lighting quality for '+name);
    return {...r,bias};
  }));
  const porch=await porches;
  if(!porch.ok)throw Error('Cannot load the light of the porches. Run node pipeline/bake-porch-light.mjs.');
  layPorches(regions[4],await porch.arrayBuffer());
  return {...packFields(regions),stats:regions.map(({w,h,nx,ny,nz,samples,bounces,faces})=>({texels:w*h,probes:nx*ny*nz,samples,bounces,faces}))};
}
// The light is there at once, dark, and `ready` says when the files have come. Everything read
// from them is asked for at the first drawing, not before.
export function loadIrradiance(origin) {
  let come=null;
  const ready=readFields().then(fields=>{come=fields});
  // The terrain loads alongside this file. Read the floor at the first draw.
  let room;
  const fromRoom=key=>({get value(){return (room??=chamberLight(heightAt,come.meta[4].spacing))[key]}});
  let aisle,fifty;
  const fromAisle=key=>({get value(){return (aisle??=colonnade(heightAt))[key]}});
  const porchLight=createPorchLight(heightAt);
  const uniforms={...cellaUniforms(heightAt),...porchLight.uniforms,agRoom:fromRoom('place'),agRoomHalf:fromRoom('half'),agRoomInset:fromRoom('inset'),
    agAisle:fromAisle('place'),agAisleHalf:fromAisle('half'),agAisleTop:fromAisle('height'),agRound:{get value(){return fifty??=hallOfFifty(heightAt)}},agVolume:{get value(){return come?.field??null}},agFloor:{get value(){return come?.surface??null}},agGrid:{get value(){return come?.meta}},
    agDay:{value:new Color(1,1,1)},agRoot:origin};
  return {uniforms,ready,get stats(){return come?.stats??[]},
    attach:material=>attachBouncedLight(material,uniforms),porchLight,
    dispose(){come?.field.dispose();come?.surface.dispose()}};
}
