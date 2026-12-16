// The western edge of the 2.4 km core crosses the road between the Long
// Walls. On the basin grid, one face can span the road and both verges
// several times over. Resample just this corridor from the same heightfield.
import {BufferAttribute} from 'three/webgpu';
import {terrainSurface} from './ground-dressing.js';
import {heightAt} from './athens_heightfield.js';

export function refineLongWallTerrain(geo){
  const {position,uv}=geo.attributes;
  const sample=terrainSurface(position,heightAt);
  const n=Math.sqrt(position.count),spacing=position.getX(1)-position.getX(0);
  // Eight coarse cells on a side. The east edge falls under the core.
  const i0=(n-1)/2-23,j0=(n-1)/2,cells=8,divisions=cells*16;
  const origin=i0+j0*n,x0=position.getX(origin),z0=position.getZ(origin);
  const width=cells*spacing,pitch=width/divisions;
  const base=position.count,total=base+(divisions+1)**2;
  const vertices=new Float32Array(total*3),texcoords=new Float32Array(total*2);
  vertices.set(position.array);
  texcoords.set(uv.array);
  const old=geo.index.array;
  const indices=new Uint32Array(old.length+6*(divisions**2-cells**2));
  let offset=0;
  for(let k=0;k<old.length;k+=6){
    const i=old[k]%n-i0,j=Math.floor(old[k]/n)-j0;
    if(i>=0&&i<cells&&j>=0&&j<cells)continue;
    for(let t=0;t<6;t++)indices[offset++]=old[k+t];
  }
  for(let j=0;j<=divisions;j++)for(let i=0;i<=divisions;i++){
    const x=x0+i*pitch,z=z0+j*pitch;
    const a=base+i+j*(divisions+1),b=a+1,c=a+divisions+1,d=c+1;
    // Match the original edges exactly and blend over the outer strip.
    // At the eastern cutout tuck under the core for the final 28 metres.
    const fade=Math.min(1,Math.min(i,j,divisions-j)/9);
    const weight=fade*fade*(3-2*fade);
    const overlap=.042*Math.max(0,(x+1200)/(x0+width+1200));
    vertices[a*3]=x;
    vertices[a*3+1]=(1-weight)*sample(x,z)+weight*(heightAt(x,z)-overlap);
    vertices[a*3+2]=z;
    texcoords[2*a]=(i0+i/16)/(n-1);
    texcoords[2*a+1]=(j0+j/16)/(n-1);
    if(i===divisions||j===divisions)continue;
    indices.set([a,c,b,b,c,d],offset);
    offset+=6;
  }
  if(offset!==indices.length)throw Error('Long Walls patch must replace exactly eight by eight basin cells');
  geo.setAttribute('position',new BufferAttribute(vertices,3));
  geo.setAttribute('uv',new BufferAttribute(texcoords,2));
  geo.setIndex(new BufferAttribute(indices,1));
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  geo.userData.refinedTerrainVertices=total-base;
  return geo;
}
