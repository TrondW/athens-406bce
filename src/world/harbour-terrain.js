// Refine only the cells around the port and the delta. Match the four
// original grid edges exactly. Interpolate the same NE–SW triangles as
// the renderer for ground placement, walking, road strips and walls.
import {BufferAttribute} from 'three/webgpu';
import {terrainSurface} from './ground-dressing.js';

const stride=385,spacing=30000/(stride-1),divisions=5;
const left=69,top=211,right=178,bottom=273;
const cols=(right-left)*divisions+1,rows=(bottom-top)*divisions+1;
const x0=(left-192)*spacing,z0=(top-192)*spacing,pitch=spacing/divisions;
export const harbourSurface=(port,fallback)=>harbourPatch({...port,x0,z0,pitch},fallback);
/** The faces of a finer patch of the basin, laid out like the coarse ones. */
export function harbourPatch({position:p,offset,cols:w,rows:h,x0,z0,pitch},fallback){
  return (x,z)=>{
    const u=(x-x0)/pitch,v=(z-z0)/pitch,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=w-1||j>=h-1)return fallback(x,z);
    const a=offset+i+j*w,s=u-i,t=v-j;
    const b=p.getY(a+1),c=p.getY(a+w);
    return s+t<=1?(1-s-t)*p.getY(a)+s*b+t*c:
      (1-t)*b+(1-s)*c+(s+t-1)*p.getY(a+w+1);
  };
}

export function refineHarbours(geo,elevation){
  const {position,uv}=geo.attributes,base=position.count,total=base+cols*rows;
  const vertices=new Float32Array(3*total),uvs=new Float32Array(2*total);
  vertices.set(position.array);uvs.set(uv.array);
  const old=geo.index.array,indices=new Uint32Array(old.length+
    6*((cols-1)*(rows-1)-(right-left)*(bottom-top)));
  let cursor=0;
  for(let k=0;k<old.length;k+=6){
    const a=old[k],i=a%stride,j=Math.floor(a/stride);
    if(a<stride**2&&i>=left&&i<right&&j>=top&&j<bottom)continue;
    for(let q=0;q<6;q++)indices[cursor++]=old[k+q];
  }
  const coarse=terrainSurface(new BufferAttribute(position.array.subarray(0,3*stride**2),3),elevation);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=x0+i*pitch,z=z0+j*pitch;
    const a=base+j*cols+i,c=a+cols;
    const f=Math.min(1,i/5,j/5,(cols-1-i)/5,(rows-1-j)/5);
    const w=f*f*(3-2*f);
    const y=w===1?elevation(x,z):coarse(x,z)*(1-w)+w*elevation(x,z);
    vertices[3*a]=x;vertices[3*a+1]=y;vertices[3*a+2]=z;
    uvs[2*a]=x/30000+.5;uvs[2*a+1]=z/30000+.5;
    if(i===cols-1||j===rows-1)continue;
    indices.set([a,c,a+1,a+1,c,c+1],cursor);cursor+=6;
  }
  if(cursor!==indices.length)throw Error('Unexpected harbour grid layout');
  geo.setAttribute('position',new BufferAttribute(vertices,3));
  geo.setAttribute('uv',new BufferAttribute(uvs,2));
  geo.setIndex(new BufferAttribute(indices,1));
  geo.userData.refinedTerrainVertices=total-stride**2;
  geo.userData.port={offset:base,cols,rows};
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  return {position:geo.attributes.position,...geo.userData.port};
}

// Reconstruct the tile sampler from its retained vertex buffers.
export function basinSampler(geo,fallback){
  const {position}=geo.attributes,port=geo.userData.port;
  const cut=stride**2*3;
  const coarse=terrainSurface(new BufferAttribute(position.array.subarray(0,cut),3),fallback);
  const town=terrainSurface(new BufferAttribute(position.array.subarray(cut,port?.offset*3||undefined),3),coarse);
  return port?harbourSurface({position,...port},town):town;
}
