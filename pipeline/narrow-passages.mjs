// A grid can break a diagonal passage into disconnected fragments.
// Accept an edge only if the complete swept disc clears every footprint.
import {walkerRadius} from '../src/city/access-paths.js';
import {nearIndex} from './side-entries.mjs';

export function crossesFootprint(x,z,u,v,{cx,cz,rotY,halfW:w,halfD:d},radius=walkerRadius){
  const c=Math.cos(rotY),s=Math.sin(rotY);
  const a=c*(x-cx)-s*(z-cz),b=s*(x-cx)+c*(z-cz);
  const dx=c*(u-x)-s*(v-z),dz=s*(u-x)+c*(v-z);
  // Clip against the two rectangular strips of a rounded offset box.
  function intersects(rx,rz){
    if(!dx&&Math.abs(a)>rx||!dz&&Math.abs(b)>rz)return false;
    const lo=Math.max(0,dx?(-Math.sign(dx)*rx-a)/dx:0,dz?(-Math.sign(dz)*rz-b)/dz:0);
    const hi=Math.min(1,dx?(Math.sign(dx)*rx-a)/dx:1,dz?(Math.sign(dz)*rz-b)/dz:1);
    return lo<=hi;
  }
  if(intersects(w+radius,d)||intersects(w,d+radius))return true;
  const length2=dx*dx+dz*dz||1;
  for(const i of [-w,w])for(const j of [-d,d]){
    const t=Math.min(1,Math.max(0,((i-a)*dx+(j-b)*dz)/length2));
    if((a+t*dx-i)**2+(b+t*dz-j)**2<=radius**2)return true;
  }
  return false;
}

export function narrowPassages({cells,cost,X,Z,step,cols,obstacles,valid,ground,gradeLimit,connect,spread}){
  const range=1.75,near=nearIndex(obstacles,range/2+.01);
  const reach=Math.ceil(range/step),directions=[];
  for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
    const distance=Math.hypot(i,j)*step;
    if(distance>range||distance<=step*Math.SQRT2)continue;
    directions.push({off:i+cols*j,distance});
  }
  directions.sort((a,b)=>a.distance-b.distance);
  let boundary=[];
  for(let a=0;a<cells.length;a++){
    if(!cells[a]||Number.isFinite(cost[a]))continue;
    // Only an empty cell near a boundary can rescue a missed gap.
    if(cells[a]===1)continue;
    boundary.push(a);
  }
  function clear(a,b,length){
    const x=X(a),z=Z(a),u=X(b),v=Z(b);
    for(const box of near((x+u)/2,(z+v)/2))
      if(crossesFootprint(x,z,u,v,box))return false;
    const count=Math.ceil(length/.09);
    let h=ground(x,z);
    for(let j=1;j<=count;j++){
      const ax=x+(u-x)*j/count,az=z+(v-z)*j/count;
      if(!valid(ax,az))return false;
      const y=ground(ax,az);
      if(Math.abs(y-h)>gradeLimit*length/count)return false;
      h=y;
    }
    return true;
  }
  for(let phase=0;phase<8;phase++){
    const starts=[];
    for(const a of boundary){
      if(Number.isFinite(cost[a]))continue;
      for(const {off,distance} of directions){
        const b=a+off;
        if(!Number.isFinite(cost[b])||!clear(a,b,distance))continue;
        starts.push({a,b,distance});
        break;
      }
    }
    if(!starts.length)break;
    for(const {a,b,distance} of starts)connect(a,b,distance);
    spread();
    boundary=boundary.filter(a=>!Number.isFinite(cost[a]));
  }
}
