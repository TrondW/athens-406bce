import {healingApproach} from '../arch/asclepieion.js';
import {upperDedications} from './choregic-sites.js';
import {boundaryStones,hillsideAltars,hillsideTripods,shadedSeats} from './peripatos-sites.js';

// Adjacent lengths share an end plane. Offsetting each length separately
// left holes at bends, most visible looking east from the upper terrace.
export function mitres(path,offset){
  const normals=path.slice(1).map(([x,z],i)=>{
    const [x0,z0]=path[i],length=Math.hypot(x-x0,z-z0);
    return [(z0-z)/length,(x-x0)/length];
  });
  return path.map(([x,z],i)=>{
    const [a,b]=normals[Math.max(0,i-1)], [c,d]=normals[Math.min(i,normals.length-1)];
    const s=1/(1+a*c+b*d),u=(a+c)*s,v=(b+d)*s;
    return [x+offset*u,z+offset*v,u,v];
  });
}

// The theatre cut rises over 3 m across the old straight descent.
// Follow the shoulder around its western edge. A broad bend at the
// second terrace keeps the inner and outer cheek stones in order.
export const westSteps=Array.from({length:37},(_,i)=>{
  const z=83+i;
  if(z<87){
    const s=z-82.2;
    return [50.636+.2*s-.22*s*s/4.8,z];
  }
  if(z<91)return [51.5-.24*i,z];
  if(z>=101)return [48.755+.075*(z-101),z];
  const t=(z-91)/10;
  return [49.58-2.4*t+1.575*t*t,z];
});

westSteps.unshift([50.52,81.62],[50.636,82.2]);
const peripatosMainPts = [
  [-172, 48], [-142, 72], [-104, 83], [-64, 85], [-31, 86],
  [4, 86], [34, 84], [54, 80], [72, 74], [94, 71],
  [118, 72], [138, 76], [162, 78], [185, 72.8], [196, 70.42], [207,67.077], [218, 62],
];
const saddleSteps=Array.from({length:45},(_,i)=>{
  const z=78+i;
  // The Odeion sits obliquely to the descent. Follow its parapet
  // around the northwest corner, then turn back towards the court.
  function arc(a,b){const t=Math.min(1,Math.max(0,(z-a)/(b-a)));return t*t*(3-2*t)}
  return [136.5-6.0*arc(78,97)+6.0*arc(97,121),z];
});
saddleSteps.unshift([136.5,77.73]);
const saddlePromenadePts=[[136.5,76],...saddleSteps,[136.5,128]];
const westTerraceWalkPts = [[50.32,80.62],...westSteps,[51.2,120.45],[53.5,121.3],[59.8,122.25],[64,128]];
// Keep the sanctuary apron between the stone returns at its doorway.
const asclepieionApronPts = [[-31,80],[-31,86]];

export const slopeWalks = [
  { name: 'road-peripatos-sacred-walkway', pts: peripatosMainPts, width: 5.2, upper:true },
  { name: 'road-peripatos-saddle-promenade', pts: saddlePromenadePts, width: 1.84 },
  { name: 'road-peripatos-west-terrace', pts: westTerraceWalkPts, width: 3.8 },
  { name: 'road-asclepieion-terrace-apron', pts: asclepieionApronPts, width: 6.28 },
];
export const slopeFlights=[
  {pts:saddleSteps,width:1.84,maxGrade:.483},
  {pts:westSteps,width:3.3,maxGrade:.458},
  {pts:[[-31,87.31],[-31,108]],width:3.8,maxGrade:.45},
];

// Break both the stonework and its gutter above the sanctuary stairs.
const runs=[
  [...peripatosMainPts.slice(0,3),...healingApproach.west],
  [...healingApproach.east,...peripatosMainPts.slice(6,-3)],
];
// Break the south parapet at each stair head.
const bank=mitres(peripatosMainPts,2.25);
function onBank(i,t=0){
  const [x,z]=bank[i],[u,v]=bank[i+1];
  return [x+(u-x)*t,z+(v-z)*t];
}
const downhillWallRuns = [
  [[-168, 52], [-140, 76], [-104, 87], [-64, 89], [-36, 90]],
  [[-26, 90], [-7,90], onBank(5), onBank(6), onBank(6,.714)],
  [onBank(6,.908), onBank(7), onBank(8), onBank(9), [118,75], [132, 78]],
  [[141, 79], [162, 81], [181, 77.6]],
];
// Stepped sanctuary and garden terraces flanking the theatre.
const slopeTerraceWalls = [
  // Western gardens
  [[12, 95], [29, 96], [45, 97]],
  [[16, 109], [33, 110], [46.7, 111]],
  [[22, 123], [39, 124], [55, 125]],
  // Either side of the saddle stairs, between the theatre and Odeion
  [[122, 85], [132.21, 85]],
  [[140.5, 85], [150, 85]],
  [[122, 99], [128.31, 99]],
  [[135.84, 91.32], [139.56, 91.32]],
  [[123, 113], [132.5, 113]],
  // Seat the short return square to the curved stair cheek.
  [[137.265,116.7],[138.54,116.429]],
  // Asclepieion lower sanctuary retaining wall
  [[-52, 98], [-35, 98]],
  [[-27, 98], [-8, 98]],
];

export const slopeWalls=[
  ...runs.map((line,i)=>({path:mitres(line,healingApproach.offset),width:healingApproach.width,
    height:healingApproach.height,drain:true,approachEnd:i===0?line.length-1:1})),
  ...downhillWallRuns.map((line,i)=>({path:mitres(line,0),width:.72,height:.62,bank:i===1||i===2})),
  ...slopeTerraceWalls.map(line=>({path:mitres(line,0),width:.78,height:.92})),
];

// Use the actual wall faces, stair cheeks and footpath, including the
// bends at the healing gate. The seeds are resolved after placement so a
// new curve here cannot change the RNG sequence of the rest of Attica.
const strips=[];
function reserve(points,half){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i];
    const length=Math.hypot(u-x,v-z);
    strips.push({x,z,c:(u-x)/length,s:(v-z)/length,length,half});
  }
}
for(const {pts,width} of slopeWalks)reserve(pts,width/2);
for(const {pts,width} of slopeFlights)reserve(pts,width/2+.36);
for(const {path,width,drain} of slopeWalls)reserve(path,width/2+(drain ? .46 : 0));
const plots=[];
for(const {x,z,yaw,kind} of upperDedications){
  if(z<39)continue;
  const half=kind==='shrine'?2.1:1.4;
  plots.push({x,z,c:Math.cos(yaw),s:Math.sin(yaw),w:half,d:half});
}
for(const [items,w,d,offset] of [[boundaryStones,.34,.21,0],[hillsideTripods,.88,.88,0],
  [hillsideAltars,1.45,1.515,.365],[shadedSeats,3.5,2.4,0]]){
  for(const {x,z,rotY,span} of items){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    plots.push({x:x+offset*s,z:z+offset*c,c,s,w:w*span,d:d*span});
  }
}
export function slopeReserve(x,z,r){
  if(x<-181||x>230||z<39||z>136)return false;
  for(const p of strips){
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx*p.s-dz*p.c)>p.half+r)continue;
    const t=dx*p.c+dz*p.s;
    if(t>=-r&&t<=p.length+r)return true;
  }
  for(const p of plots){
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx*p.c-dz*p.s)<p.w+r&&Math.abs(dx*p.s+dz*p.c)<p.d+r)return true;
  }
  return false;
}
