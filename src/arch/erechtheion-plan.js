// Local metres. +Z is east, +X north. The upper east stylobate is Y=0.
// Order measurements follow the Perseus aa_44 catalogue, except the thickness of
// the east columns. Its .60 m is their head: the necking of one of them measures
// .673 m across (British Museum, Smith 1892, no. 420), and their lower torus,
// .464 of the spacing (Coulton, JHS 99, 1979), is .98 m wide. North projection,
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
  // Place, lower diameter, turn, and whether it stands at a corner of the porch.
  const east=Array.from({length:6},(_,i)=>[(i-2.5)*2.11,L/2-.55,.692,i?0:-Math.PI/2,i===0||i===5]);
  // Match the difference between the bottom treads with our 19 cm
  // east steps and 30 cm north steps. Four and three courses respectively.
  const floor=-3.24-.57+.60;
  const outerZ=cella.back-3.714;
  const z=outerZ+12.033/2,half=3.15+3.09/2;
  const wall=cella.w/2,front=wall+5.81;
  const columns=[];
  for(const side of [-1,1]){
    columns.push([front,z+side*half,.824,side<0?Math.PI/2:0,true],[front,z+side*3.09/2,.817,Math.PI/2,false],
      [front-3.067,z+side*half,.817,0,false]);
  }
  const north={x:wall+3.215,z,w:6.43,d:10.72,floor,height:7.64,columns,
    portal:1.318,passage:cella.back-1.81,wall,end:z+12.033/2};
  // Lesk, pp. 20–21, places the opening at the southeast corner.
  // Offset it within the second bay to clear the main roof overhang.
  north.well={x:wall+1.51,z:z+(north.d-1.33)/5,roofHalf:.40,floorHalf:.565,rim:.655};
  const court={z:west,olive:[-.8,west+.4],gate:west-6,floor};
  const south={x:-W/2-2.05,z:-4.2,w:4.35,d:5.95,top:2.34,capital:.231};
  // The podium runs back to the wall behind the roofed part of the porch.
  const outer=south.x-south.w/2,inner=-cella.w/2-.03;
  south.podium={x:(outer+inner)/2,w:inner-outer};
  south.supports=[[-1.67,-2.43],[-1.67,-.81],[-1.67,.81],[-1.67,2.43],
    [.11,-2.43],[.11,2.43]].map(([x,z])=>[x+south.x,z+south.z,z<0?'west':'east']);
  return {cella,east,north,south,court,room:eastRoom(cella)};
}

/** Heights of the joints of the cella wall: base, orthostates, nine courses up to the crown. */
export const wallLines=Object.freeze([0,.30,...Array.from({length:10},(_,i)=>1.38+i*.4995)]);

// The eastern cella, from Stevens in Paton, The Erechtheum (1927), pp. 3, 33-47 and 146-150. Its cross-wall
// stood 7.318 m behind the front, the walls are .639 and .675 m thick, and its floor lay .087 m below the top
// of the sill. The opening of the door is 2.60 m wide, its lintel two courses high under the crown of the wall. A
// window opens one and a half wall units from each side of the door: one unit of 1.30 m wide, six courses high
// with its sill of .221 m, under a lintel of one course. The clear width between their linings, the level of
// the windows (their lintel is set level with the top of the lintel of the door) and the height of the ceiling are ours.
function eastRoom(cella){
  return {half:4.475,back:cella.front-7.318,front:cella.front-.639,face:cella.front+.012,floor:.213,beam:6.10,top:6.47,
    door:{half:1.30,sill:wallLines[1],head:wallLines[9],lining:.15},
    windows:[-2.60,2.60].map(x=>({x,half:.655,sill:wallLines[4],ledge:wallLines[4]+.221,head:wallLines[10],jamb:.165}))};
}

/** Size of a leaf of the east door, measured from its hinge; it shuts against the inner edge of the lining. */
export const leafPlan=Object.freeze({width:1.19,height:4.545,thick:.084,open:98*Math.PI/180});
/** Places of its two leaves standing open: hinge, turn, and hand. */
export const leaves=({room})=>[-1,1].map(s=>({x:s*leafPlan.width,z:room.front-leafPlan.thick/2-.012,y:room.floor+.012,turn:-s*leafPlan.open,hand:-s}));

/** Lower torus in diameters of the shaft: Coulton's .464 and .398 of the spacing. */
export const baseSpread=Object.freeze({east:.464*2.113/.692,north:.398*3.097/.817});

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
