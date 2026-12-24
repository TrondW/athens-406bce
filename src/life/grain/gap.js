// The gap in the south Long Wall on the day it comes down (Xenophon, Hellenika
// 2.2.23): where it is, how it steps down, and how the finished wall is cut to
// it. Pure numbers and lists; breach.js puts it into the city.
//
// The place is a flat piece between two towers, not far below the Koile gate.
// The excavated and literary evidence gives the Long Walls a stone foot with
// sun-dried brick above it. How the gangs went to work is not recorded: a
// staircase of courses, taken off from the top, is ours.
import {BufferAttribute,BufferGeometry} from 'three';
import {LONG_WALLS} from '../../city/athens_master_plan.js';
const [A,B]=LONG_WALLS.south,L=Math.hypot(B[0]-A[0],B[1]-A[1]),tx=(B[0]-A[0])/L,tz=(B[1]-A[1])/L;
/** d along the wall from its city end, v across it: the fields are at v > 0. */
export const place=(d,v)=>[A[0]+tx*d+tz*v,A[1]+tz*d-tx*v];
export const across=(x,z)=>{const a=x-A[0],b=z-A[1];return [a*tx+b*tz,a*tz-b*tx]};
/** The yaw of something that looks from one place to another, in metres of the wall. */
export const facing=(a,b)=>{const p=place(...a),q=place(...b);return Math.atan2(q[0]-p[0],q[1]-p[1])};
export const yaw=Math.atan2(tx,tz);
// Two whole bays of the wall's own shape: between them it is cut anew.
export const bays=[89.81,120.12];
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const STONE=[-6,.42,1.0,1.55,2.1,2.7,3.25,3.75,4.19],TOP=[11.36,11.86,12.74,16],n=15;
/** From the foot of the wall up: [low, high, what is left of the city side ends here, what is left of the far side begins here, stone]. */
export const steps=(()=>{
  const y=[...STONE,...Array.from({length:n-1},(_,i)=>4.19+(TOP[0]-4.19)*(i+1)/n),...TOP],out=[];let a=101.2,b=109.7;
  for(let i=0;i<y.length-1;i++){
    const stone=y[i+1]<=4.2,ledge=i===STONE.length-1;
    if(i){a-=ledge?2.3:stone?.16+.2*grain(i,3):.20+.32*grain(i,4);b+=ledge?1.5:stone?.2+.26*grain(i,5):.17+.34*grain(i,6)}
    out.push([y[i],y[i+1],a,b,stone]);
  }
  return out;
})();
export const ledge={y:4.19,from:steps[STONE.length-1][2],to:steps[STONE.length-2][2]};
/** The height of the wall's foot along these bays, read from its own shapes: the stone goes 4.8 m into the ground. */
export function footing(shapes){
  const marks=new Map();for(const g of shapes){const p=g.attributes.position.array;for(let i=0;i<p.length;i+=3){const a=p[i]-A[0],b=p[i+2]-A[1],d=a*tx+b*tz;if(d<bays[0]-.3||d>bays[1]+.3||Math.abs(a*tz-b*tx)>3)continue;const k=Math.round(d*5);const m=marks.get(k);if(!m||p[i+1]<m[1])marks.set(k,[d,p[i+1]])}}
  const all=[...marks.values()],deep=Math.min(...all.map(m=>m[1])),list=all.filter(m=>m[1]<deep+3).map(([d,y])=>[d,y+4.8]).sort((a,b)=>a[0]-b[0]);
  return d=>{let i=0;while(i<list.length-2&&d>list[i+1][0])i++;const [a,h]=list[i],[b,k]=list[i+1]??list[i];return b>a?h+(k-h)*(d-a)/(b-a):h};
}
/** Take what stands in the gap out of a shape and give back what is left: the triangles that stay, and the ones that were cut. Lists are shared, never written. */
export function cut(geometry,foot=()=>0,[lo,hi]=bays){
  const p=geometry.attributes.position,I=geometry.index,count=I?I.count:p.count,keep=[],names=Object.keys(geometry.attributes),src=names.map(k=>geometry.attributes[k]),out=names.map(()=>[]),P=p.array,at=[0,0,0],dv=[0,0,0,0,0,0];let cutting=0;
  const width=src.reduce((s,a)=>s+a.itemSize,0),read=i=>{const r=new Array(width+2);let o=0;for(const a of src)for(let k=0;k<a.itemSize;k++)r[o++]=a.array[i*a.itemSize+k];const j=i*3,d=across(P[j],P[j+2])[0];r[width]=d;r[width+1]=P[j+1]-foot(d);return r};
  // Everything beyond the line is dropped; new corners are mixed from the old ones.
  const side=(poly,axis,limit,sign)=>{const q=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=(limit-a[width+axis])*sign,w=(limit-b[width+axis])*sign;if(u>=0)q.push(a);if((u>0&&w<0)||(u<0&&w>0)){const k=u/(u-w);q.push(a.map((x,j)=>x+(b[j]-x)*k))}}return q};
  const add=poly=>{for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]]){let o=0;src.forEach((a,k)=>{for(let j=0;j<a.itemSize;j++)out[k].push(v[o++])})}};
  for(let i=0;i<count;i+=3){
    let near=false,lowest=Infinity,highest=-Infinity;
    for(let k=0;k<3;k++){const v=at[k]=I?I.getX(i+k):i+k,a=P[v*3]-A[0],b=P[v*3+2]-A[1],d=a*tx+b*tz;dv[k]=d;dv[k+3]=a*tz-b*tx;lowest=Math.min(lowest,d);highest=Math.max(highest,d)}
    near=highest>lo+.02&&lowest<hi-.02&&Math.abs(dv[3])<4&&Math.abs(dv[4])<4&&Math.abs(dv[5])<4;
    if(!near){keep.push(at[0],at[1],at[2]);continue}
    cutting++;const t=at.map(read),y0=Math.min(t[0][width+1],t[1][width+1],t[2][width+1]),y1=Math.max(t[0][width+1],t[1][width+1],t[2][width+1]);
    for(const [y,Y,a,b] of steps){if(y0>=Y||y1<y||(y1===y&&y0<y))continue;let q=y0<y?side(t,1,y,-1):t;if(y1>Y)q=side(q,1,Y,1);if(q.length<3)continue;for(const r of [side(q,0,a,1),side(q,0,b,-1)])if(r.length>2)add(r)}
  }
  if(!cutting)return null;
  const rest=new BufferGeometry(),ends=new BufferGeometry();names.forEach((k,i)=>{rest.setAttribute(k,src[i]);if(out[i].length)ends.setAttribute(k,new BufferAttribute(new src[i].array.constructor(out[i]),src[i].itemSize,src[i].normalized))});
  rest.setIndex(new BufferAttribute(p.count>65535?new Uint32Array(keep):new Uint16Array(keep),1));rest.boundingSphere=geometry.boundingSphere;rest.boundingBox=geometry.boundingBox;
  return {rest,ends:ends.attributes.position?ends:null,cutting};
}
/** Where one cannot walk while it is open: [d from, d to, v half, height]. */
export const solid=[[bays[0]-.4,steps[1][2],2.15,12],[steps[1][3],bays[1]+.4,2.15,12]];
/** The scene: where he works, who stands where. */
export const S={look:[94.5,-17],work:[102.6,-2.6],talk:[99.6,-8.6],piper:[106.4,-7.4],spartan:[112.6,-5.2],
  heap:[103.6,12.5],stones:[112.4,9.5],tiles:[95.4,-4.2],ladder:[98.9,-2.75]};
/** The way of the file with the baskets: out through the gap, round the heap and back in. */
export const file=[[104.6,-4.6],[104.9,-1.2],[104.4,2.6],[102.2,7.2],[100.6,11.2],[102.2,15.6],[105.6,15.8],[107.4,11.8],[107.6,6.4],[107.9,1.6],[108.0,-2.2],[107.0,-4.8]];
