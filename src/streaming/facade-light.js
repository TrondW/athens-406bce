// Sample actual shell faces against the roof, sill, door frame and steps.
// Only subdivide rectangular faces at the street front. Keep UVs in the
// original chart so the joint, weathering and rubbing masks stay aligned.
import {at as addressOf} from '../core/address.js';
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Vector3} from 'three/webgpu';
import {attribute,float,vec3,materialColor} from 'three/tsl';

export function facadeGrid(source,front,{detail=false}={}) {
  const {position,normal,uv}=source.attributes;
  if(source.index||position.count%3)throw Error('Expected triangle soup');
  const p=[],n=[],tex=[],ids=[];
  const point=i=>new Vector3().fromBufferAttribute(position,i);
  function copy(i){
    ids.push(p.length/3);
    p.push(position.getX(i),position.getY(i),position.getZ(i));
    n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    tex.push(uv.getX(i),uv.getY(i));
  }
  for(let i=0;i<position.count;){
    // BoxGeometry emits AB D, BC D in a non-indexed buffer.
    if(i+5>=position.count||position.getZ(i)<front-.48||
        (detail && position.getY(i)<-.04)||
        !point(i+1).equals(point(i+3))||!point(i+2).equals(point(i+5))){
      copy(i++);copy(i++);copy(i++);continue;
    }
    const a=point(i), b=point(i+1).sub(a),d=point(i+2).sub(a);
    const featured=detail&&Math.abs(a.z+.70)<.001&&Math.abs(normal.getZ(i)+1)<.001&&
      Math.min(a.y,a.y+b.y,a.y+d.y)>.80&&Math.max(a.y,a.y+b.y,a.y+d.y)<2.11;
    const step=featured?.017:detail?.116:.11;
    if(point(i+4).sub(a).sub(b).sub(d).lengthSq()>1e-9||
      Math.abs(b.dot(d))>1e-5||(detail && Math.max(b.length(),d.length())<step)||
      (detail&&Math.min(a.y+b.y,a.y+d.y)<-.04)||a.z+b.z<front-.48||a.z+d.z<front-.48){
      copy(i++);copy(i++);copy(i++);continue;
    }
    const rows=Math.max(2,Math.ceil(b.length()/step));
    const cols=Math.max(2,Math.ceil(d.length()/step));
    const spacing=t=>featured?t:t-.101*Math.sin(2*Math.PI*t);
    for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
      const u=spacing(x/cols),v=spacing(y/rows),index=p.length/3;
      p.push(a.x+b.x*v+d.x*u,a.y+b.y*v+d.y*u,a.z+b.z*v+d.z*u);
      n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      for(const axis of ['getX','getY']){
        const start=uv[axis](i);
        tex.push(start+(uv[axis](i+1)-start)*v+(uv[axis](i+2)-start)*u);
      }
      if(x<cols&&y<rows){
        const next=index+cols+1;
        ids.push(index,next,index+1,next,next+1,index+1);
      }
    }
    i+=6;
  }
  const g=new BufferGeometry();
  for(const [name,array,size] of [['position',p,3],['normal',n,3],['uv',tex,2]])
    g.setAttribute(name,new Float32BufferAttribute(array,size));
  g.setIndex(ids);
  return g;
}

export function surfaceKey(geo) {
  let h=2166136261;
  for(const value of geo.attributes.position.array)h=Math.imul(h^Math.round(value*10000),16777619);
  return h>>>0;
}

async function loadSurface(name){
  try{
    const response=await fetch(addressOf('/src/data/'+name+'.bin'));
    if(!response.ok)throw Error('Front light HTTP '+response.status);
    const buffer=await response.arrayBuffer();
    return readFrontLight(buffer);
  }catch(error){console.warn('Using ordinary facade lighting',error);return null}
}

export async function loadFrontLight(){
  const [house,prize]=await Promise.all([loadSurface('choragos'),loadSurface('prize')]);
  return new Map([...(house??[]),...(prize??[])]);
}

export function readFrontLight(buffer) {
  const data=new DataView(buffer),lookup=new Map();
  if(data.getUint32(0)!==0x4f494b31)throw Error('Invalid house light');
  for(let offset=4;offset<buffer.byteLength;){
    const key=data.getUint32(offset,true),count=data.getUint32(offset+4,true);
    if(!count||lookup.has(key))throw Error('Invalid surface');
    lookup.set(key,new Uint8Array(buffer,offset+8,2*count));
    offset+=8+2*count;
  }
  return lookup;
}

// The street transfer excludes loose interior fittings. Reuse a prior
// receiver chart only when every changed vertex is outside the sampled
// strip and has a completely neutral pair in the original field.
export function facadeValues(grid,lookup,previous){
  const values=lookup.get(surfaceKey(grid));
  if(values||!previous)return values;
  const {reference,front}=previous();
  const field=lookup.get(surfaceKey(reference));
  const a=grid.attributes.position,b=reference.attributes.position;
  if(!field||a.count!==b.count||field.length!==2*a.count)return;
  for(let i=0;i<a.count;i++){
    if(a.getX(i)===b.getX(i)&&a.getY(i)===b.getY(i)&&a.getZ(i)===b.getZ(i))continue;
    if(a.getZ(i)>=front-.48||b.getZ(i)>=front-.48||field[2*i]!==255||field[2*i+1]!==255)return;
  }
  return field;
}

export function lightFacade(mesh,grid,lookup,previous){
  const values=facadeValues(grid,lookup,previous);
  if(!values||values.length!==grid.attributes.position.count*2){
    console.warn('Stale house lighting',mesh.material.name);
    return;
  }
  grid.setAttribute('frontLight',new Uint8BufferAttribute(values,2,true));
  const mat=mesh.material.clone(), field=attribute('frontLight','vec2');
  // Short contacts modulate diffuse reflectance. Wider occlusion affects
  // the indirect component, with a warm return from the limestone.
  mat.colorNode=(mat.colorNode??materialColor.rgb).mul(vec3(.46,.415,.38).add(vec3(.54,.585,.62).mul(field.x)));
  mat.aoNode=(mat.aoNode??float(1)).mul(field.y.mul(.79).add(.21));
  mesh.material=mat;
  mesh.geometry=grid;
  mesh.userData.noMerge=true;
}
