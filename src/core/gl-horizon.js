// Conservative visibility against the *rendered* solid heightfield. Every
// terrain cell contributes its lowest vertex to each grid square that the
// cell can touch, including the shifted vertices along the Acropolis cliffs.
// A lower bound over an entire ray bundle is safe even at a narrow ridge.
import {Vector3,Sphere} from 'three';

export function terrainHorizon(points,root){
  const n=Math.sqrt(points.count)-1;
  if(!Number.isInteger(n)||n<2||(n&(n-1)))return null;
  const x0=points.getX(0),z0=points.getZ(0);
  const step=(points.getX(n)-x0)/n;
  if(!(step>0)||Math.abs((points.getZ(n*(n+1))-z0)/n-step)>.001)return null;
  const floor=new Float32Array(n*n).fill(Infinity);
  const ceil=new Float32Array(n*n).fill(-Infinity);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const v=i+j*(n+1);
    let minX=n,minZ=n,maxX=0,maxZ=0,low=Infinity,high=-Infinity;
    for(let k=0;k<4;k++){
      const id=v+(k&1)+(k>>1)*(n+1);
      const x=(points.getX(id)-x0)/step,z=(points.getZ(id)-z0)/step,y=points.getY(id);
      minX=Math.min(x,minX);maxX=Math.max(x,maxX);minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ);
      low=Math.min(low,y);high=Math.max(high,y);
    }
    for(let z=Math.max(0,Math.floor(minZ));z<Math.min(n,maxZ);z++)
      for(let x=Math.max(0,Math.floor(minX));x<Math.min(n,maxX);x++){
        const k=x+n*z;
        floor[k]=Math.min(floor[k],low);
        ceil[k]=Math.max(ceil[k],high);
      }
  }
  const levels=[floor];
  for(let i=0;i<floor.length;i++)if(!Number.isFinite(floor[i]))floor[i]=-Infinity;
  for(let w=n;w>1;w>>=1){
    const src=levels.at(-1),next=new Float32Array(w*w/4);
    for(let j=0;j<w;j+=2)for(let i=0;i<w;i+=2){
      const k=i+j*w;
      next[(j/2)*(w/2)+i/2]=Math.min(src[k],src[k+1],src[k+w],src[k+w+1]);
    }
    levels.push(next);
  }
  const eye=new Vector3(),sphere=new Sphere();
  let active=false;
  function begin(camera){
    eye.setFromMatrixPosition(camera.matrixWorld).sub(root.position);
    const x=Math.floor((eye.x-x0)/step),z=Math.floor((eye.z-z0)/step);
    // Inside a clipped slope or outside the domain there is no proof the
    // camera is above the terrain. Keep everything in these cases.
    active=x>=0&&x<n&&z>=0&&z<n&&eye.y>ceil[x+z*n]+.02;
    return active;
  }
  function occluded(localSphere,world){
    if(!active)return false;
    sphere.copy(localSphere).applyMatrix4(world);
    const p=sphere.center,r=sphere.radius;
    const x=p.x-root.position.x-eye.x,z=p.z-root.position.z-eye.z;
    const d=Math.max(Math.abs(x),Math.abs(z));
    if(d<36||d<2*r)return false;
    const dy=p.y-root.position.y+r-eye.y;
    // At fraction t every possible ray to the sphere lies inside a square
    // of edge 2*r*t. Choose a level that covers it with at most four cells.
    for(let dist=12;dist<d*.94;dist*=1.85){
      const t=dist/d,h=t*dy+eye.y+.24;
      const radius=t*r+.04;
      const level=Math.max(0,Math.ceil(Math.log2(2*radius/step)));
      if(level>=levels.length)break;
      const size=step*(1<<level),w=n>>level;
      const u=eye.x+x*t-x0,v=eye.z+z*t-z0;
      const a=Math.floor((u-radius)/size),b=Math.floor((u+radius)/size);
      const c=Math.floor((v-radius)/size),e=Math.floor((v+radius)/size);
      if(a<0||c<0||b>=w||e>=w)break;
      const layer=levels[level];
      if(h<layer[a+c*w]&&h<layer[b+c*w]&&h<layer[a+e*w]&&h<layer[b+e*w])return true;
    }
    return false;
  }
  return {begin,occluded};
}
