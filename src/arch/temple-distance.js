// The fine fluting on a 1.9 m shaft is subpixel in the lower city. Keep
// the number and position of flutes and preserve the capital's silhouette.
import {BufferAttribute} from 'three';
import {columnGeometry} from './orders.js';

// Use the same projection before precompilation and after an LOD swap.
// The WebGPU pipeline keeps its original set of vertex inputs.
export function ensureStoneUV(geometry) {
  const {position,uv}=geometry.attributes;
  if(uv || !position)return;
  const coords=new Float32Array(position.count*2);
  const p=position.isBufferAttribute&&!position.normalized&&position.itemSize===3?position.array:null;
  if(p)for(let i=0;i<position.count;i++){coords[2*i]=(p[3*i]+p[3*i+2])*.5;coords[2*i+1]=p[3*i+1]*.5}
  else for(let i=0;i<position.count;i++){
    coords[2*i]=(position.getX(i)+position.getZ(i))*.5;
    coords[2*i+1]=position.getY(i)*.5;
  }
  geometry.setAttribute('uv',new BufferAttribute(coords,2));
}

// Only geometry produced here can substitute for an authored shaft in
// the WebGL batch pass. Clones and unrelated replacement meshes stay out.
const shaftSources=new WeakMap();
export const shaftSource=geometry=>shaftSources.get(geometry)??geometry;

export function distantShaft(near,height,diameter) {
  const low=columnGeometry({order:'doric',height,diameter,detail:0,decorated:false}).geometry.clone();
  shaftSources.set(low,near);
  const source=near.attributes;
  if(!source.color){
    if(source.uv)ensureStoneUV(low);
    return low;
  }
  // Reuse the Blender bake. Transfer the mean visibility by height band
  // and normal slope, retaining the dark undersides of the capital.
  const sums=new Map();
  function band(attr,i){
    return Math.round(attr.position.getY(i)*32)*8+Math.round(attr.normal.getY(i)*3);
  }
  for(let i=0;i<source.position.count;i++){
    const k=band(source,i);
    const row=sums.get(k)??[0,0,0,0];
    for(let a=0;a<3;a++)row[a]+=source.color.array[i*3+a];
    row[3]++;
    sums.set(k,row);
  }
  const keys=[...sums.keys()], count=low.attributes.position.count;
  const rgb=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const k=band(low.attributes,i);
    const row=sums.get(k)??sums.get(keys.reduce((a,b)=>Math.abs(k-a)<Math.abs(k-b)?a:b));
    for(let a=0;a<3;a++)rgb[i*3+a]=row[a]/row[3];
  }
  low.setAttribute('color',new BufferAttribute(rgb,3));
  if(source.uv)ensureStoneUV(low);
  return low;
}

export function templeDistance(get,plan){
  const columns=[];
  for(const [name,h,d] of [['columns',plan.colH,plan.D],['porchColumns',plan.colH-plan.floorY,plan.pD]]){
    const obj=get(name);
    if(obj?.geometry)columns.push({obj,near:obj.geometry,far:distantShaft(obj.geometry,h,d)});
  }
  const panels=get('stone-reliefs')?.children??[];
  let reduced=false;
  return (x,y,z,projection)=>{
    const distance=Math.hypot(x,y-plan.colH*.5,z);
    // Use the vertical focal length in pixels for zoomed lookout views.
    const diameter=plan.D*projection/Math.max(1,distance-plan.L*.5);
    const far=diameter<(reduced?10:8);
    if(far!==reduced){
      for(const row of columns)row.obj.geometry=far?row.far:row.near;
      reduced=far;
    }
    // A relief lies against an opaque backing. Leave grazing angles
    // visible and keep the whole row for views above the architrave.
    for(const obj of panels){
      const {axis,face}=obj.userData;
      if(!axis)continue;
      const eye=axis==='x'?x:z;
      obj.visible=y>plan.colH||eye*Math.sign(face)>Math.abs(face)-.65;
    }
  };
}
