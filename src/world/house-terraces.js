// Lower only the buried, uphill portion of a fitted block. Do not change
// the underlying DEM that determines floor datums and parcel locations.
import {BufferAttribute} from 'three/webgpu';
import {terrainSurface} from './ground-dressing.js';
import {fantasy} from '../data/period.js';
import {northBases} from '../city/areopagus-block.js';
import {industrialBases} from '../city/industrial-houses.js';
import {getCoreGrid,heightAt} from './athens_heightfield.js';

const byGrid=new WeakMap();
export function terraceCut(x,z,y){
  if(fantasy||x< -510||x> -275||z< -300||z> -144)return y;
  const grid=getCoreGrid().data;
  if(!grid)return y;
  if(!byGrid.has(grid)){
    const blocks=industrialBases(heightAt);
    byGrid.set(grid,blocks.filter(b=>Number.isFinite(b.floorY))
      .map(b=>({...b,c:Math.cos(b.rotY),s:Math.sin(b.rotY)})));
  }
  for(const b of byGrid.get(grid)){
    const u=x-b.cx,v=z-b.cz;
    const xGap=b.halfW-Math.abs(u*b.c-v*b.s),zGap=b.halfD-Math.abs(u*b.s+v*b.c);
    if(xGap<0||zGap<0)continue;
    // Keep the outer faces at natural grade. On the steeper ground at
    // Houses C and D, taper the cut over one terrain cell beneath the
    // enclosed rooms to prevent a visible trench beyond the eaves.
    const weight=Math.min(1,xGap/4.6875,zGap/4.6875)**2;
    y-=Math.min(.84,weight*Math.max(0,y-b.floorY+.4));
  }
  return y;
}

// A coarse cell spans the 3 m side lane and both walls. Subdivide its
// original pair of triangles, then remove material only under the rooms.
// The 19.5 cm spacing keeps the change of grade inside the perimeter walls.
// Keep all original vertex IDs for tiled renderers, horizon and light bake.
export function refineNorthTerrain(geo){
  if(fantasy||!getCoreGrid().data)return geo;
  const {position,uv}=geo.attributes;
  const sample=terrainSurface(position,heightAt);
  const plots=northBases(heightAt).map(b=>({...b,c:Math.cos(b.rotY),s:Math.sin(b.rotY)}));
  const stride=Math.sqrt(position.count),spacing=position.getX(1)-position.getX(0);
  const i0=184,j0=196,cells=8,sub=24,divisions=cells*sub,width=cells*spacing;
  const x0=position.getX(i0),z0=position.getZ(j0*stride);
  const base=position.count,total=base+(divisions+1)**2;
  const xyz=new Float32Array(3*total),st=new Float32Array(2*total);
  xyz.set(position.array);st.set(uv.array);
  const old=geo.index.array,indices=new Uint32Array(old.length+6*(divisions**2-cells**2));
  let k=0,low=Infinity;
  for(let i=0;i<old.length;i+=6){
    const u=old[i]%stride-i0,v=Math.floor(old[i]/stride)-j0;
    if(u>=0&&u<cells&&v>=0&&v<cells)continue;
    for(let j=0;j<6;j++)indices[k++]=old[i+j];
  }
  for(let j=0;j<=divisions;j++)for(let i=0;i<=divisions;i++){
    const a=base+i+j*(divisions+1),b=a+1,c=a+divisions+1,d=c+1;
    const x=x0+i*spacing/sub,z=z0+j*spacing/sub;
    let y=sample(x,z);
    for(const p of plots){
      const dx=x-p.cx,dz=z-p.cz;
      if(Math.abs(dx*p.c-dz*p.s)<=p.halfW&&Math.abs(dx*p.s+dz*p.c)<=p.halfD)
        y=Math.min(y,p.floorY-.16);
    }
    low=Math.min(low,y);
    xyz[3*a]=x;xyz[3*a+1]=y;xyz[3*a+2]=z;
    st[2*a]=(i0+i/sub)/(stride-1);st[2*a+1]=(j0+j/sub)/(stride-1);
    if(i===divisions||j===divisions)continue;
    indices.set([a,c,b,b,c,d],k);
    k+=6;
  }
  if(k!==indices.length||!Number.isFinite(low))throw Error('Invalid north block terrain patch');
  const points=new BufferAttribute(xyz,3);
  points.corePatch={stride,x0,z0,width,offset:base,low,i0,j0,cells};
  geo.setAttribute('position',points);
  geo.setAttribute('uv',new BufferAttribute(st,2));
  geo.setIndex(new BufferAttribute(indices,1));
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  geo.userData.refinedTerrainVertices=total-base;
  return geo;
}
