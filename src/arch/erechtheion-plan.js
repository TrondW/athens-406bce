// Local metres. +Z is east, +X north. The upper east stylobate is Y=0.
// Order measurements follow the Perseus aa_44 catalogue. North projection,
// door widths and difference in level follow Lesk, p. 20. The grading
// outside the paving and the interior behind the grille are conjectural.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';

export const maidenHeight=2.317;
export const northWellEnabled=new URLSearchParams(globalThis.location?.search).get('northPorch')!=='closed';

// Arrivals on the upper south approach and beyond the lower west jambs.
// The tour and its walk review use the same eye lines.
export const porchVisit=Object.freeze([-21.817,-49.728,.5823,.27]);
export const oliveGateVisit=Object.freeze([-49.5,-63.41,-1.65,.075]);

export function erechtheionPlan({W,L}=MONUMENTS_406BCE.erechtheion){
  const west=-L/2-6;
  const cella={w:W-1.2,d:L-4.8,z:-1.4};
  cella.back=cella.z-cella.d/2;
  cella.front=cella.z+cella.d/2;
  const east=Array.from({length:6},(_,i)=>[(i-2.5)*2.11,L/2-.70,.60]);
  // Match the difference between the bottom treads with our 19 cm
  // east steps and 30 cm north steps. Four and three courses respectively.
  const floor=-3.24-.57+.60;
  const outerZ=cella.back-3.714;
  const z=outerZ+12.033/2,half=3.15+3.09/2;
  const wall=cella.w/2,front=wall+5.81;
  const columns=[];
  for(const side of [-1,1]){
    columns.push([front,z+side*half,.824],[front,z+side*3.09/2,.817],
      [front-3.067,z+side*half,.817]);
  }
  const north={x:wall+3.215,z,w:6.43,d:10.72,floor,height:7.64,columns,
    portal:1.318,passage:cella.back-1.81,wall,end:z+12.033/2};
  // Lesk, pp. 20–21, places the opening at the southeast corner.
  // Offset it within the second bay to clear the main roof overhang.
  north.well={x:wall+1.51,z:z+(north.d-1.33)/5,roofHalf:.40,floorHalf:.565,rim:.655};
  const court={z:west,olive:[-.8,west+.4],gate:west-6,floor};
  const south={x:-W/2-2.05,z:-4.2,w:4.35,d:5.95,top:2.34,capital:.231};
  south.supports=[[-1.67,-2.43],[-1.67,-.81],[-1.67,.81],[-1.67,2.43],
    [.11,-2.43],[.11,2.43]].map(([x,z])=>[x+south.x,z+south.z,z<0?'west':'east']);
  return {cella,east,north,south,court};
}

// Sample before cutting the north and west terraces, retaining the high
// point beneath the south-east corner that sets the building datum.
export function erechtheionBase(ground){
  const {enu:[x,z],W,L,bearingDeg}=MONUMENTS_406BCE.erechtheion;
  const yaw=bearingToRotY(bearingDeg),c=Math.cos(yaw),s=Math.sin(yaw);
  let y=ground(x,z)+.5;
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
    const a=u*(W+6.3),b=v*(L+3.3);
    y=Math.max(y,ground(x+a*c+b*s,z-a*s+b*c)+.42);
  }
  return y;
}

export function cutErechtheionTerrace(data,N,half,ground){
  const {enu:[x,z],bearingDeg}=MONUMENTS_406BCE.erechtheion;
  const yaw=bearingToRotY(bearingDeg),c=Math.cos(yaw),s=Math.sin(yaw);
  const {north,court,cella}=erechtheionPlan();
  const target=erechtheionBase(ground)+north.floor-.14;
  const step=2*half/(N-1);
  // The visual core grid samples every other DEM point. Lower the
  // adjoining nodes too, so no interpolated ground crosses the paving.
  for(let j=Math.floor((z+half-32)/step);j<=Math.ceil((z+half+32)/step);j++){
    for(let i=Math.floor((x+half-32)/step);i<=Math.ceil((x+half+32)/step);i++){
      const dx=i*step-half-x,dz=j*step-half-z;
      const u=c*dx-s*dz,v=s*dx+c*dz;
      const west=Math.max(Math.abs(u)-5.54,court.gate-v,v-cella.back);
      const porch=Math.max(north.wall-u,u-11.7,north.z-north.d/2-v,v-north.end);
      const d=Math.min(west,porch);
      if(d>6)continue;
      const fade=Math.min(1,Math.max(0,(6-d)/2.2));
      const k=j*N+i;
      data[k]+=Math.min(0,target-data[k])*fade*fade*(3-2*fade);
    }
  }
}
