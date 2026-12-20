// Additional walking controls for two constrained routes. Preserve both
// exterior endpoints, the cart track and the underlying service graph.
import {pedestrianLine} from './pedestrian-line.mjs';
const northWest=[-546.129483,-590.498793],fork=[-508.016997,-568.555241],well=[-474.88614,-577.831881];
const axis=Math.hypot(95,165),nx=95/axis,nz=-165/axis;
const verge=3.10;
const shoulder=([x,z])=>[x+verge*nx,z+verge*nz];
const dx=well[0]-fork[0],dz=well[1]-fork[1];
const join=verge/(dx*nx+dz*nz);
const same=(a,b)=>a?.[0]===b[0]&&a[1]===b[1];
export function carrierLine(points){
  const out=pedestrianLine(points);
  for(let j=1;j<points.length-1;j++){
    if(same(points[j],[-224,623])&&[points[j-1],points[j+1]].some(p=>same(p,[-231.5,621.75]))){
      out[j]=[-224,622.83];
    }
    if(!same(points[j],fork))continue;
    for(const d of [-1,1]){
      if(!same(points[j+d],northWest)||!same(points[j-d],well))continue;
      out[j]=[fork[0]+dx*join,fork[1]+dz*join];
      for(let k=j+d;k>0&&k<points.length-1;k+=d){
        const p=points[k];
        if(p[0]<-579||Math.abs((p[0]-fork[0])*nx+(p[1]-fork[1])*nz)>1e-5)break;
        out[k]=shoulder(p);
      }
    }
  }
  return out;
}
