// The Lyceum stands outside the fine city grid, where one face of the drawn
// ground is 78 metres wide. Refine the twelve faces under it and lay level ground
// for the sanctuary, the gymnasium, the track and the drill ground. Outside
// the banks every new vertex lies exactly in the old faces, and nothing within
// five metres of the middle of the Ilissos moves.
import {BufferAttribute} from 'three/webgpu';
import {gradedAt,lyceumLocal,toRiver} from '../city/lyceum-plan.js';
import {harbourPatch} from './harbour-terrain.js';

const stride=385,spacing=30000/(stride-1),divisions=32,left=210,top=187,right=214,bottom=190;
const cols=(right-left)*divisions+1,rows=(bottom-top)*divisions+1,x0=(left-192)*spacing,z0=(top-192)*spacing,pitch=spacing/divisions;
export const lyceumPatch={x0,z0,x1:x0+(cols-1)*pitch,z1:z0+(rows-1)*pitch,pitch};

/** The soil at a point, from the older surface under it. */
export function lyceumSoil(x,z,base){
  const [u,v]=lyceumLocal(x,z),y=gradedAt(u,v,base);if(y===base)return base;
  const t=Math.min(1,Math.max(0,(toRiver(u,v)-5)/3));
  return base+(y-base)*t*t*(3-2*t);
}
export function refineLyceum(geo,surface){
  const {position,uv}=geo.attributes,base=position.count,total=base+cols*rows;
  const vertices=new Float32Array(3*total),uvs=new Float32Array(2*total);
  vertices.set(position.array);uvs.set(uv.array);
  const old=geo.index.array,indices=new Uint32Array(old.length+6*((cols-1)*(rows-1)-(right-left)*(bottom-top)));
  let cursor=0;
  for(let k=0;k<old.length;k+=6){
    const a=old[k],i=a%stride,j=Math.floor(a/stride);
    if(a<stride**2&&i>=left&&i<right&&j>=top&&j<bottom)continue;
    for(let q=0;q<6;q++)indices[cursor++]=old[k+q];
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=x0+i*pitch,z=z0+j*pitch,a=base+j*cols+i,c=a+cols,rim=!i||!j||i===cols-1||j===rows-1;
    // A hair inside, so a corner on the rim reads the faces it belongs to.
    const y=surface(x,z);
    vertices[3*a]=x;vertices[3*a+1]=rim?y:lyceumSoil(x,z,y);vertices[3*a+2]=z;
    uvs[2*a]=x/30000+.5;uvs[2*a+1]=z/30000+.5;
    if(i===cols-1||j===rows-1)continue;
    indices.set([a,c,a+1,a+1,c,c+1],cursor);cursor+=6;
  }
  if(cursor!==indices.length)throw Error('Unexpected basin grid layout under the Lyceum');
  geo.setAttribute('position',new BufferAttribute(vertices,3));
  geo.setAttribute('uv',new BufferAttribute(uvs,2));
  geo.setIndex(new BufferAttribute(indices,1));
  geo.userData.refinedTerrainVertices+=total-base;
  geo.deleteAttribute('normal');geo.computeVertexNormals();
  return harbourPatch({position:geo.attributes.position,offset:base,cols,rows,x0,z0,pitch},surface);
}
