// Trial B. Preserve both service endpoints and round the inside of
// the western corner on the same side as the well branch.
import {carrierLine} from './carrier-approach.mjs';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
const [east,corner,west]=ANCIENT_ROADS.find(r=>r.id==='sacred_way').pts;
const offset=3.1;
function normal(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  return [-dz/len,dx/len];
}
const a=normal(east,corner),b=normal(corner,west);
const t=offset/(1+a[0]*b[0]+a[1]*b[1]);
export function vergeLine(points){
  const out=carrierLine(points);
  for(let i=1;i<points.length-1;i++){
    const [x,z]=points[i];
    if(x!==corner[0]||z!==corner[1])continue;
    for(const d of [-1,1]){
      const prior=points[i-d];
      if(prior[0]!==-575.152414||Math.abs(prior[0]-out[i-d][0])<1)continue;
      out[i]=[x+t*(a[0]+b[0]),z+t*(a[1]+b[1])];
      for(let j=i+d;j>0&&j<points.length-1;j+=d){
        const [u,v]=points[j];
        if(u>=x||u< -709.1||Math.abs((u-x)*b[0]+(v-z)*b[1])>1e-5)break;
        out[j]=[u+offset*b[0],v+offset*b[1]];
      }
    }
  }
  return out;
}
