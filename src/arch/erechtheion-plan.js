// Local metres. +Z is east, +X north. The upper east stylobate is Y=0.
// Order measurements follow the Perseus aa_44 catalogue, except the thickness of
// the east columns. Its .60 m is their head: the necking of one of them measures
// .673 m across (British Museum, Smith 1892, no. 420), and their lower torus,
// .464 of the spacing (Coulton, JHS 99, 1979), is .98 m wide. North projection,
// door widths and difference in level follow Lesk, p. 20. The grading
// outside the paving and the interior behind the grille are conjectural.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {rimDistance} from '../data/summit-survey.js';

export const maidenHeight=2.317;
export const northWellEnabled=new URLSearchParams(globalThis.location?.search).get('northPorch')!=='closed';

// Arrivals on the upper south approach and beyond the lower west jambs.
// The tour and its walk review use the same eye lines.
export const porchVisit=Object.freeze([-21.817,-49.728,.5823,.27]);
export const oliveGateVisit=Object.freeze([-49.5,-63.41,-1.65,.075]);

export function erechtheionPlan({W,L,mid=0}=MONUMENTS_406BCE.erechtheion){
  const west=mid-L/2-6;
  const cella={w:W-1.2,d:L-4.8,z:mid-1.4};
  cella.back=cella.z-cella.d/2;
  cella.front=cella.z+cella.d/2;
  // Place, lower diameter, turn, and whether it stands at a corner of the porch.
  const east=Array.from({length:6},(_,i)=>[(i-2.5)*2.11,mid+L/2-.55,.692,i?0:-Math.PI/2,i===0||i===5]);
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
  const court={z:west,olive:[-.8,west+.4],gate:west-13,floor,half:5.5,
    // The southern wall springs from the south-west corner of the temple and holds up the terrace of the old
    // one. Its trace on the corner stands high (Elderkin, Problems in Periclean Buildings, 1912); the height is ours.
    top:floor+2.17,southTop:.46};
  const south={x:-W/2-2.05,z:cella.back+5.05,w:4.35,d:5.95,top:2.34,capital:.231};
  // The podium runs back to the wall behind the roofed part of the porch.
  const outer=south.x-south.w/2,inner=-cella.w/2-.03;
  south.podium={x:(outer+inner)/2,w:inner-outer};
  south.supports=[[-1.67,-2.43],[-1.67,-.81],[-1.67,.81],[-1.67,2.43],
    [.11,-2.43],[.11,2.43]].map(([x,z])=>[x+south.x,z+south.z,z<0?'west':'east']);
  // The entablature lies over the columns of both fronts, and its ends stand out from their axes alike.
  const ends=[cella.back-.55,mid+L/2],order={z:(ends[0]+ends[1])/2,L:ends[1]-ends[0]};
  // The stoa, the altar and the enclosure of Kekrops in the court. Their places and sizes are ours.
  Object.assign(court,{
    stoa:{x0:-5.26,x1:-2.45,z0:court.gate+.24,z1:court.gate+7.7,front:-2.85,step:.20,height:2.30,back:3.36,eave:2.80,columns:3},
    altar:{x:-.95,z:court.olive[1]-4.1,w:1.24,d:.86,h:1.02},
    kekropion:{x1:-2.30,z0:cella.back-4.0,z1:cella.back-.45,thick:.38,h:1.20,door:[-3.60,-2.68]},
    terrace:-12.9});
  return {cella,east,north,south,court,order,room:eastRoom(cella),west:westRoom(cella,floor),yard:northYard(north,wall)};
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

// The room behind the west front, on the level of the north porch. Its doors to the porch and to the precinct
// are attested, and the stair to the maidens' porch. The two inner rooms stay shut. Where the partition stood
// is read from its traces (Paton 1927); the flight of the stair and the ceiling are ours.
function westRoom(cella,floor){
  const back=cella.back+.63,front=cella.back+4.9,half=cella.w/2-.65,stair={
    rise:3.56/17,foot:-.75,going:.28,first:9,wide:1.02,turn:back+1.02,second:7,tread:.30,sill:floor+3.56};
  return {back,front,half,floor,ceiling:6.50,stair,ledge:.45,
    // u of the middle, half width, height
    door:{x:2.4,half:.56,h:2.26},
    // the door at the head of the stair, along v
    maidens:{z:front-.70,half:.42,h:2.02}};
}

// The small paved court east of the north porch, with banks of steps on its east side and on the north against the
// wall of the Acropolis (Hollinshead, AJA 119, 2015, 177-190). The eastern flight had twelve marble steps. Their
// going, the size of the court and the three steps on the north are fitted to our level and to the surveyed wall.
function northYard(north,wall){
  const floor=north.floor-.85,top=-.76,count=12,going=.36,foot=2.14;
  return {floor,top,count,going,foot,head:foot+(count-1)*going,rise:(top-floor)/count,
    west:north.end,wall,bank:10.9,tread:.35,deep:14.4,terrace:13.6};
}

/** Size of a leaf of the east door, measured from its hinge; it shuts against the inner edge of the lining. */
export const leafPlan=Object.freeze({width:1.19,height:4.545,thick:.084,open:98*Math.PI/180});
/** Places of its two leaves standing open: hinge, turn, and hand. */
export const leaves=({room})=>[-1,1].map(s=>({x:s*leafPlan.width,z:room.front-leafPlan.thick/2-.012,y:room.floor+.012,turn:-s*leafPlan.open,hand:-s}));

/** Lower torus in diameters of the shaft: Coulton's .464 and .398 of the spacing. */
export const baseSpread=Object.freeze({east:.464*2.113/.692,north:.398*3.097/.817});

/** Level of the east stylobate. It once followed the ground; now the ground is levelled to it. */
export const erechtheionBase=()=>MONUMENTS_406BCE.erechtheion.level;

/** Turn between the city and the metres of the building: local(x,z) gives [north, east]. */
export function erechtheionFrame(){
  const {enu:[x,z],bearingDeg}=MONUMENTS_406BCE.erechtheion,yaw=bearingToRotY(bearingDeg),c=Math.cos(yaw),s=Math.sin(yaw);
  return {yaw,local:(a,b)=>[c*(a-x)-s*(b-z),s*(a-x)+c*(b-z)],world:(u,v)=>[x+u*c+v*s,z-u*s+v*c]};
}

// High ground on the south and east, level with the foot of the east steps; low courts on the north and west.
// Every face between the two is stonework in erechtheion-terrace.js and pandroseion.js. The grid of heights is
// 2.3 m wide, so the earth rises only well behind those faces.
export function cutErechtheionTerrace(data,N,half,ground){
  const {enu:[x,z]}=MONUMENTS_406BCE.erechtheion,{local}=erechtheionFrame();
  const {north,court,west:room,yard}=erechtheionPlan(),base=erechtheionBase();
  const low=base+north.floor-.14,high=base-.80,deep=base+yard.floor-.34;
  const step=2*half/(N-1),smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  for(let j=Math.floor((z+half-46)/step);j<=Math.ceil((z+half+46)/step);j++){
    for(let i=Math.floor((x+half-52)/step);i<=Math.ceil((x+half+46)/step);i++){
      const a=i*step-half,b=j*step-half,[u,v]=local(a,b),k=j*N+i;
      const west=Math.max(Math.abs(u)-5.54,court.gate-v,v-room.front);
      const porch=Math.max(north.wall-u,u-11.7,north.z-north.d/2-v,v-north.end);
      const d=Math.min(west,porch);
      if(d<=6){
        const fade=Math.min(1,Math.max(0,(6-d)/2.2));
        data[k]+=Math.min(0,low-data[k])*smooth(fade);
      }
      const inside=-rimDistance(a,b).d;
      // The paved court on the north side lies a step below the porch.
      if(u>3&&u<16&&v>north.end-1.2&&v<yard.head-.6&&inside>1)data[k]=Math.min(data[k],deep);
      const terrace=Math.min(1-smooth((-u-15)/9),1-smooth((v-22)/12),smooth((v-court.gate+3)/5));
      if(terrace>0&&inside>1&&(u<-7.4||v>yard.head+1.9))data[k]+=(high-data[k])*terrace;
    }
  }
}
