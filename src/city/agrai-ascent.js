// Keep the sanctuary footway clear of the ox-cart tracks. On the
// ascent at Agrai the high side of the road changes twice. Cut each
// course against the finished gravel at its own position on the bend.
import {atticaGround} from '../world/attica-ground.js';
import {agoraSurface} from './procession-dressing.js';
import {contourStairs} from './way-ascent.js';

export function sanctuaryStairs(roads,road,audit){
  const name='road-'+road.id;
  const floor=agoraSurface(roads,atticaGround,[name]);
  const {position:p,uv}=roads.getObjectByName(name).geometry.attributes;
  const mix=(a,b,t)=>a+(b-a)*t;
  // The middle and left edge of each five-vertex row bound the stair.
  // Traverse both runs uphill. Reverse the order of the stones on
  // the western descent to keep their bevels facing out.
  function climb(from,to,levels){
    const sign=Math.sign(to-from),rows=[];
    for(let i=2;i<p.count;i+=5){
      const x=p.getX(i);
      if((x-from)*sign<0||(to-x)*sign<0)continue;
      rows.push({x,z:p.getZ(i),dx:p.getX(i-1)-x,dz:p.getZ(i-1)-p.getZ(i),s:sign*uv.getY(i)*10});
    }
    if(sign<0)rows.reverse();
    const start=rows[0].s,full=rows.at(-1).s-start;
    function at(s,w,y){
      const q=start+s,u=-sign*w*2/road.width;
      let k=1;
      while(k+1<rows.length&&rows[k].s<q)k++;
      const a=rows[k-1],b=rows[k],t=(q-a.s)/(b.s-a.s);
      return [mix(a.x+u*a.dx,b.x+u*b.dx,t),y,mix(a.z+u*a.dz,b.z+u*b.dz,t)];
    }
    const bed=(s,w)=>{
      const [x,,z]=at(s,w,0);
      return floor(x,z);
    };
    const stair=contourStairs(audit,sign>0?[-2.41,-1.43,-.45]:[.45,1.43,2.41]);
    for(const [low,high,rise] of levels)stair.run(full,at,bed,low,high,rise);
    return stair.geometry();
  }
  return road.id==='delphinion_road'?[climb(430,394,[[79.21,83.28,.175]])]:
    [climb(731,770,[[69.44,71.32,.177],[71.54,79.99,.195],[80.12,83.68,.176]])];
}
