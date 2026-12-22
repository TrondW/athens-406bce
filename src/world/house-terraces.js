// Lower only the buried, uphill portion of a fitted block. Do not change
// the underlying DEM that determines floor datums and parcel locations.
import {BufferAttribute} from 'three/webgpu';
import {terrainSurface} from './ground-dressing.js';
import {fantasy} from '../data/period.js';
import {northBases} from '../city/areopagus-block.js';
import {industrialBases,industrialPlans,industrialPoint} from '../city/industrial-houses.js';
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

// Append a fine block of triangles over coarse cells [i0,i0+cx) x [j0,j0+cz)
// and drop the coarse pair beneath each. Coarse vertex IDs never change, for
// tiled renderers, horizon and light bake.
function refineBlock(geo,sample,stride,{i0,j0,cx,cz,cut}){
  const {position,uv}=geo.attributes,sub=24,nx=cx*sub,nz=cz*sub;
  const spacing=position.getX(1)-position.getX(0);
  const x0=position.getX(i0),z0=position.getZ(j0*stride);
  const base=position.count,total=base+(nx+1)*(nz+1);
  const xyz=new Float32Array(3*total),st=new Float32Array(2*total);
  xyz.set(position.array);st.set(uv.array);
  const old=geo.index.array,indices=new Uint32Array(old.length+6*(nx*nz-cx*cz));
  let k=0,low=Infinity;
  for(let i=0;i<old.length;i+=6){
    const u=old[i]%stride-i0,v=Math.floor(old[i]/stride)-j0;
    if(old[i]<stride*stride&&u>=0&&u<cx&&v>=0&&v<cz)continue;
    for(let j=0;j<6;j++)indices[k++]=old[i+j];
  }
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const a=base+i+j*(nx+1),b=a+1,c=a+nx+1,d=c+1;
    const x=x0+i*spacing/sub,z=z0+j*spacing/sub;
    const y=cut(x,z,sample(x,z));
    low=Math.min(low,y);
    xyz[3*a]=x;xyz[3*a+1]=y;xyz[3*a+2]=z;
    st[2*a]=(i0+i/sub)/(stride-1);st[2*a+1]=(j0+j/sub)/(stride-1);
    if(i===nx||j===nz)continue;
    indices.set([a,c,b,b,c,d],k);
    k+=6;
  }
  if(k!==indices.length||!Number.isFinite(low))throw Error('Invalid terrain patch');
  geo.setAttribute('position',new BufferAttribute(xyz,3));
  geo.setAttribute('uv',new BufferAttribute(st,2));
  geo.setIndex(new BufferAttribute(indices,1));
  return {base,low,x0,z0,width:cx*spacing};
}

function inside(x,z,outline){
  let odd=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [a,b]=outline[i],[c,d]=outline[j];
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))odd=!odd;
  }
  return odd;
}

// Houses C and D stand against the rising hill. Within their outer walls,
// and nowhere else, the soil is taken down beneath the floors. The change of
// grade falls inside the wall thickness, so no trench shows outside.
function industrialBlock(position,stride){
  const outlines=industrialPlans.map(p=>p.outline.map(q=>industrialPoint(...q)));
  const all=outlines.flat(),x=all.map(p=>p[0]),z=all.map(p=>p[1]);
  const spacing=position.getX(1)-position.getX(0),left=position.getX(0),top=position.getZ(0);
  const i0=Math.floor((Math.min(...x)-left)/spacing),j0=Math.floor((Math.min(...z)-top)/spacing);
  const datums=industrialBases(heightAt).slice(0,2).map(b=>b.floorY);
  return {i0,j0,cx:Math.ceil((Math.max(...x)-left)/spacing)-i0,cz:Math.ceil((Math.max(...z)-top)/spacing)-j0,
    cut(x,z,y){
      const i=outlines.findIndex(o=>inside(x,z,o));
      // Below the lowest room floor of each house and the clay pan recesses.
      return i<0?y:Math.min(y,datums[i]-.55);
    }};
}

// A coarse cell spans the 3 m side lane and both walls. Subdivide its
// original pair of triangles, then remove material only under the rooms.
// The 19.5 cm spacing keeps the change of grade inside the perimeter walls.
export function refineNorthTerrain(geo){
  if(fantasy||!getCoreGrid().data)return geo;
  const coarse=geo.attributes.position.count,stride=Math.sqrt(coarse);
  const sample=terrainSurface(geo.attributes.position,heightAt);
  const plots=northBases(heightAt).map(b=>({...b,c:Math.cos(b.rotY),s:Math.sin(b.rotY)}));
  const i0=184,j0=196,cells=8;
  const patch=refineBlock(geo,sample,stride,{i0,j0,cx:cells,cz:cells,cut(x,z,y){
    for(const p of plots){
      const dx=x-p.cx,dz=z-p.cz;
      if(Math.abs(dx*p.c-dz*p.s)<=p.halfW&&Math.abs(dx*p.s+dz*p.c)<=p.halfD)
        y=Math.min(y,p.floorY-.16);
    }
    return y;
  }});
  const count=geo.attributes.position.count-patch.base;
  refineBlock(geo,sample,stride,industrialBlock(geo.attributes.position,stride));
  const points=geo.attributes.position;
  points.corePatch={stride,x0:patch.x0,z0:patch.z0,width:patch.width,offset:patch.base,count,
    low:patch.low,i0,j0,cells};
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  geo.userData.refinedTerrainVertices=points.count-coarse;
  return geo;
}
