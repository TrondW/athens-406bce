// A 48 m moving contact map, snapped to world texels. Draw only fitted
// plants. Frustum compaction later rewrites the live instance buffers.
import {DataTexture,RedFormat,LinearFilter,Vector2} from 'three';
const size=480,scale=10,half=size/2;
export function rootShade(){
  const data=new Uint8Array(size*size),origin=new Vector2();
  const map=new DataTexture(data,size,size,RedFormat);
  map.minFilter=map.magFilter=LinearFilter;
  map.name='Attica · grass shadows';
  map.needsUpdate=true;
  let cx=Infinity,cz=Infinity;
  const pockets=new Map();
  function stamp(x,z,radius){
    const u=(x-cx)*scale+half-.5,v=(z-cz)*scale+half-.5;
    const r=scale*radius,inv=1/(r*r);
    if(u< -r||u>size+r||v< -r||v>size+r)return;
    const a=Math.max(0,Math.ceil(u-r)),b=Math.min(size-1,Math.floor(u+r));
    for(let j=Math.max(0,Math.ceil(v-r));j<Math.min(size,v+r);j++){
      const row=j*size,d=(j-v)**2;
      for(let i=a;i<=b;i++){
        const f=1-((i-u)**2+d)*inv;
        if(f>0)data[row+i]=Math.max(data[row+i],229*f*f);
      }
    }
  }
  function roots(mesh,emit){
    const a=mesh.instanceMatrix.array;
    for(let i=0;i<mesh.count*16;i+=16)
      if(a[i+5])emit(mesh.position.x+a[i+12],mesh.position.z+a[i+14],.16+.21*Math.hypot(a[i],a[i+2]));
  }
  function collect(group){
    for(const mesh of group?.children??[]){
      if(!mesh.isInstancedMesh||!mesh.material.userData.groundFlora)continue;
      roots(mesh,(x,z,r)=>{
        const key=Math.floor(x/16)*65536+Math.floor(z/16);
        if(!pockets.has(key))pockets.set(key,[]);
        pockets.get(key).push(x,z,1.45*r);
      });
    }
  }
  function draw(points){
    for(let i=0;i<points.length;i+=3)stamp(points[i],points[i+1],points[i+2]);
  }
  function add(tile){
    const points=[];
    for(const mesh of [tile.spring,tile.field])if(mesh)roots(mesh,(x,z,r)=>points.push(x,z,r));
    if(!points.length)return;
    tile.roots=new Float32Array(points);
    draw(tile.roots);
    map.needsUpdate=true;
  }
  function move(x,z,tiles){
    if(Math.max(Math.abs(x-cx),Math.abs(z-cz))<2)return;
    cx=Math.round(x);cz=Math.round(z);
    origin.set(cx,cz);
    data.fill(0);
    for(let i=Math.floor((cx-25)/16);i<=Math.floor((cx+25)/16);i++){
      for(let j=Math.floor((cz-25)/16);j<=Math.floor((cz+25)/16);j++){
        const patch=pockets.get(i*65536+j);
        if(patch)draw(patch);
      }
    }
    for(const t of tiles)if(t.roots)draw(t.roots);
    map.needsUpdate=true;
  }
  // Fixed plants from another planner. They stay in their pockets for the
  // whole visit, like the terrace margins above.
  function plant(points){
    for(const [x,z,r] of points){
      const key=Math.floor(x/16)*65536+Math.floor(z/16);
      if(!pockets.has(key))pockets.set(key,[]);
      pockets.get(key).push(x,z,r);
      stamp(x,z,r);
    }
    if(points.length)map.needsUpdate=true;
  }
  return {map,origin,add,move,collect,plant};
}
