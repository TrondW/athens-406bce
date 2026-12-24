// Every fire, lamp and wisp of smoke in the city comes through this door.
//
//   fires([['altar',{x,y,z,bowl:.3}],['wick',{x,y,z}]],'name')   a mesh of them
//   fire('brazier',{x,y,z,bowl:.2})                              one, to merge or copy
//   fireMaterial()                                               the material both wear
//
// y is the top of the fuel, or the mouth of the lamp. bowl is the inner radius
// of the vessel in metres; the flame, its embers, smoke and light follow from
// it. A fire may be merged, copied, turned, scaled and carried about like any
// other geometry. The renderer never draws the mesh itself: it reads the seats
// from whatever is in view and draws all of them together (gl-fires.js), and
// night-lights.js reads the same seats for the light they throw.
import {BufferGeometry,Float32BufferAttribute,Matrix4,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {declareFinish} from './finish.js';

// Heights in bowl radii (a wick: in metres). power is the light at night, in
// the measure of night-lights.js; smoke 0 to 1 with its colour from blue-grey
// (0, wood and incense) to brown soot (1, fat and pitch).
//   fuel: 1 split wood, 2 charcoal, 0 none of its own. flue: smoke from a vent
export const FIRES=Object.freeze({
  wick:    {id:0,tall:.027,power:.34,smoke:0,soot:0,fuel:0},
  torch:   {id:1,tall:6.2,power:1.5,smoke:.45,soot:.9,fuel:0},
  brazier: {id:2,tall:2.1,power:1.5,smoke:.22,soot:.25,fuel:2},
  altar:   {id:3,tall:2.0,power:1.9,smoke:1,soot:.45,fuel:1},
  hearth:  {id:4,tall:1.7,power:1.6,smoke:.6,soot:.15,fuel:1},
  coals:   {id:5,tall:.42,power:.7,smoke:.12,soot:0,fuel:2},
  oven:    {id:6,tall:1.25,power:1.0,smoke:0,soot:.4,fuel:2},
  incense: {id:7,tall:0,power:0,smoke:.5,soot:0,fuel:0},
  flue:    {id:8,tall:0,power:0,smoke:.85,soot:.55,fuel:0},
});
export const KINDS=Object.keys(FIRES);

// One small triangle: foot, tip, and a point on the rim. uv carries the kind
// and the smoke, so the seat survives merging, copying and any transform.
export function fire(kind,{x=0,y=0,z=0,bowl=.2,height,smoke}={}){
  const k=FIRES[kind];if(!k)throw Error('Unknown fire '+kind);
  const h=height??(kind==='wick'?k.tall:kind==='incense'||kind==='flue'?bowl:k.tall*bowl),r=kind==='wick'?h*.2:bowl,s=smoke??k.smoke,g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute([x,y,z,x,y+h,z,x+r,y,z],3));
  g.setAttribute('normal',new Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  g.setAttribute('uv',new Float32BufferAttribute([k.id,s,k.id,s,k.id,s],2));
  return g;
}
// 0 by day, 1 at night. gl-fires.js sets it.
export const fireNight={value:0};
// How far night has come, 0..1, for flames that light nothing themselves. It stands here and not
// in night-lights.js, which asks for the ground: the plan of the city needs the rooms before that.
export const lampNight={value:0};
// 0 by day, .5 at night, whether or not the eye is in a room.
export const wallLight={value:0};
/** For light painted on a wall: by day the window outshines the lamp. */
export function firelight(material){
  material.onBeforeCompile=shader=>{
    shader.uniforms.wallLight=wallLight;
    shader.fragmentShader='uniform float wallLight;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n  { float lit=.05+wallLight; diffuseColor.rgb*=lit; if(diffuseColor.a>1.)diffuseColor.a=mix(1.,diffuseColor.a,min(lit*2.,1.)); }');
  };
  material.customProgramCacheKey=()=>'athens/firelight-v3';
  return material;
}
let shared;
export function fireMaterial(){
  if(shared)return shared;
  // Only its seats are drawn. A renderer without gl-fires.js shows nothing.
  shared=new MeshBasicMaterial({name:'fire',transparent:true,opacity:0,depthWrite:false,colorWrite:false,visible:false});
  shared.userData.fire=true;
  return declareFinish(shared,{kind:'flame'});
}
export function fires(list,name='fires'){
  const at=[],n=[],uv=[];
  for(const [kind,where] of list){
    const g=kind.isBufferGeometry?kind:fire(kind,where);
    at.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(at,3));g.setAttribute('normal',new Float32BufferAttribute(n,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const mesh=new Mesh(g,fireMaterial());mesh.name=name;mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=false;
  return mesh;
}

export const isFire=mesh=>mesh.material?.userData?.fire===true;

// Seats of a mesh in its own frame: {kind, at, tip, rim, smoke}.
const known=new WeakMap();
export function seats(geometry){
  const p=geometry.attributes.position,uv=geometry.attributes.uv,old=known.get(geometry);
  if(old&&old.p===p&&old.v===p.version)return old.list;
  const list=[];
  for(let i=0;i+2<p.count;i+=3){
    const k=geometry.index?geometry.index.getX(i):i;
    const kind=KINDS[Math.round(uv.getX(k))];if(!kind)continue;
    const v=j=>new Vector3().fromBufferAttribute(p,geometry.index?geometry.index.getX(i+j):i+j);
    list.push({kind,smoke:uv.getY(k),at:v(0),tip:v(1),rim:v(2)});
  }
  known.set(geometry,{p,v:p.version,list});
  return list;
}

// Calls out(kind,foot,height,bowl,smoke) for each fire of a mesh, in the frame
// `into` (or the world). The vector is reused. mesh.userData.fireSmoke scales
// the smoke of all of them, for a vent that is opened and shut.
const m=new Matrix4(),own=new Matrix4(),foot=new Vector3(),tip=new Vector3(),rim=new Vector3();
export function eachFire(mesh,out,into){
  const list=seats(mesh.geometry),copies=mesh.isInstancedMesh?mesh.count:1;
  for(let i=0;i<copies;i++){
    if(into)m.multiplyMatrices(into,mesh.matrixWorld);else m.copy(mesh.matrixWorld);
    if(mesh.isInstancedMesh){mesh.getMatrixAt(i,own);m.multiply(own)}
    for(const s of list){
      foot.copy(s.at).applyMatrix4(m);tip.copy(s.tip).applyMatrix4(m);rim.copy(s.rim).applyMatrix4(m);
      const h=tip.distanceTo(foot);
      // A copy scaled to nothing is not there.
      if(h>1e-4)out(s.kind,foot,h,rim.distanceTo(foot),s.smoke*(mesh.userData.fireSmoke??1));
    }
  }
}
