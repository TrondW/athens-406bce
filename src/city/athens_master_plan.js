import {corridors} from '../geo/port-roads.js';
import {sacredReach} from './sacred-reach.js';
// Master Urban Plan for Golden Age Athens (Summer 406 BCE)
// Single source of truth for an approximate Themistoclean City Wall circuit, 9 modelled gates,
// Long Walls corridor to Piraeus, archaeological road network, deme zoning, and protected civic zones.
// All coordinates in Local Acropolis ENU meters (+X East, -Z North; origin = Parthenon).

/**
 * Themistoclean Wall (scene polygon ~5.15 km enclosing ~202 ha, see docs/ROAD_EVIDENCE.md) in clockwise ENU order.
 * Anchored to verified OSM Dipylon Gate [-678, -781], Pnyx/Mouseion western ridge,
 * Itonian Gate (S), Olympieion/Diomeian flank (SE), Diochares Gate (E), Acharnian Gate (N).
 */
export const THEMISTOCLEAN_WALL_RING = [
  [-678, -781], // 0: Dipylon (Thriasian) Gate (verified OSM node/6222942407)
  [-510, -845], // 1: Eriai Gate (NW)
  [-330, -875], // 2: North curve
  [-155, -865], // 3: Acharnian Gate (N)
  [90, -825],   // 4: NE curve toward Lycabettus foothills
  [335, -735],  // 5: NE wall
  [540, -565],  // 6: E-NE curve
  [670, -355],  // 7: East wall
  [700, -145],  // 8: Diochares Gate (E — road to Lyceum)
  [673.25, 283], // 9: approximate bend east and south of the Olympieion, clear of the precinct
  [545, 295],   // 10: Diomeian / Olympieion Gate (SE)
  [345, 485],   // 11: South wall overlooking Ilissos
  [125, 615],   // 12: Itonian Gate (S — road to Phaleron & Cynosarges)
  [-145, 665],  // 13: SW curve
  [-425, 650],  // 14: South flank of Mouseion Hill
  [-665, 535],  // 15: Mouseion Hill crest fortification
  [-835, 310],  // 16: Koile / Melite Gate (SW)
  [-895, 75],   // 17: West flank of Pnyx Hill
  [-935, -175], // 18: West wall (Hill of the Nymphs)
  [-945, -355], // 19: Peiraic Gate (road north of the Long Walls)
  [-855, -575], // 20: NW Kerameikos wall
  [-725, -732], // 21: Sacred Gate (NW — Eridanos exit & Sacred Way to Eleusis)
];

// Leave the open ground beside the sanctuary free of dense houses. The
// parcel generator is sequentially seeded, so extending its limit with
// the wall would also move unrelated houses further south.
export const HOUSING_LIMIT = THEMISTOCLEAN_WALL_RING.map((point,i)=>i===9?[685,95]:point);

export const HISTORIC_GATES = [
  { id: 'dipylon', name: 'Dipylon (Thriasian) Gate', idx: 0, width: 12.0, major: true },
  { id: 'eriai', name: 'Eriai Gate', idx: 1, width: 6.5, major: false },
  { id: 'acharnian', name: 'Acharnian Gate', idx: 3, width: 8.5, major: true },
  { id: 'diochares', name: 'Diochares Gate (to Lyceum)', idx: 8, width: 8.0, major: true },
  { id: 'diomeian', name: 'Diomeian Gate (Olympieion)', idx: 10, width: 7.5, major: false },
  { id: 'itonian', name: 'Itonian Gate (to Phaleron)', idx: 12, width: 8.0, major: true },
  { id: 'koile', name: 'Koile / Melite Gate', idx: 16, width: 7.0, major: false },
  { id: 'piraeus', name: 'Peiraic Gate', idx: 19, width: 10.0, major: true },
  { id: 'sacred', name: 'Sacred Gate (Eridanos & Eleusis)', idx: 21, width: 9.0, major: true },
];

// Local dimensions shared by the rendered gateways and player collisions.
export function gatePlan(gate) {
  const tw=gate.major?8.2:6.2, td=gate.major?9.6:7.5;
  const cut=gate.width*.5+(gate.major?2.6:1.8);
  // Set the west gate towers back enough for the oblique street approach.
  // The outgoing northeastern curtain starts on the far bank of the Eridanos.
  const sacred=gate.id==='sacred';
  const offset=gate.width*.5+(sacred?tw*.5+.15:tw*.45);
  return {tw,td,offset,cut:sacred?23.1:cut,incoming:cut};
}

// The two Piraeus curtains are fitted to excavated sections in Tavros
// and Moschato. The earlier Phaleric alignment and state are conjectural.
export const LONG_WALLS = {north:corridors.north,south:corridors.south,phaleric:corridors.phaleric};

// Instancing, foot traffic and the irradiance proxy use the same square
// towers. Their positions follow the former 14 m sampling interval.
// Spacing, windows and the modest variation in height are hypothetical.
export function wallTowers(pts,i,start,end){
  const a=pts[i],b=pts[(i+1)%pts.length];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const u=(b[0]-a[0])/length,v=(b[1]-a[1])/length;
  const spacing=pts===THEMISTOCLEAN_WALL_RING?56:pts===LONG_WALLS.phaleric?120:95;
  let previous=.55*spacing;
  const towers=[];
  const frac=n=>n-Math.floor(n);
  for(let at=Math.max(0,start)+22;at<length-Math.max(0,end)-22;at+=14){
    previous+=14;
    if(previous<spacing)continue;
    previous=0;
    const x=a[0]+at*u,z=a[1]+at*v;
    const scale=.93+.16*frac(Math.sin(x*.13+z*.17)*43758.5453);
    const sy=1+.084*frac(Math.sin(x*.092-z*.16)*43758.5453);
    towers.push({at,x,z,rotY:-Math.atan2(v,u),scale,half:3.5*scale,sy});
  }
  return towers;
}

// The east descent runs behind the Tripods workshops. Keep the road,
// drain and moving carts on one centreline. Its bend is an interpretation.
// Both ends rejoin the previous tangents before the next intersections.
const northRim=[[-195,-50],[-145,-115],[-40,-135],[85,-115]];
const eastApproach=[185,-55], eastBend=[203.4,45.5];
const southRim=[[175,165],[60,195],[-75,165],[-175,105]];
const westRim=[[-225,25],[-195,-50]];
// The travelled course passes through the level court at the foot of the
// great ramp. Building lots keep the older line above.
const westCourse=[[-225,25],[-222.6,19],[-221.6,11],[-221.2,3],[-224.6,-12],[-222.6,-27],[-212.5,-42],[-195,-50]];
const eastRim=[
  eastApproach,[198.5,-10],[201.1,1],[201.55,9],
  [200.55,22],[200.3,31],[201.2,38],eastBend,
  [206.4,51],[208.5,56],[209.35,60],[209,63],
];
// Interpreted course outside the Odeion precinct. The south stair
// projects beyond the hall and ends below the parapet at z = 185.
// Swing round its foot before rejoining the theatre approach.
export const odeionBypass=[
  eastRim.at(-1),[208.1,68.2],[208.5,75.5],[212,88],[221,114],
  [227.7,134.2],[228.6,141.2],[227.2,147.5],[223,154],[215,161],
  [210.2,171.2],[209,182.5],[205.5,188.4],[198.4,191.5],
  [190.4,190],[177,182],[161,175.9],[149,174],[137,174.91],
];
export const LOWER_PERIPATOS=[
  ...eastRim,...odeionBypass.slice(1),...southRim.slice(1),
];

// Retain the original survey stations for seeded lot and stall placement.
// Shear's 1970 excavation report places the Royal Stoa at the junction
// with the western street. Pass north of both western stoas, retaining
// the existing Eridanos crossing. Hesperia Supplement 8, p. 112 places
// the way north and east of the Altar of the Twelve Gods. The exact bends
// and the separation from the stalls are inferred.
const panathenaicFrontages=[
  [-678,-781],[-575,-670],[-465,-565],[-368,-482],[-310,-405],
  [-255,-320],[-210,-220],[-215,-120],[-235,-45],[-185,-18],
];
const northwestEntrance=[
  [-449,-551.31],[-435,-539.6],[-425,-533.5],[-412,-531.1],
  [-394,-530.5],[-384,-530],[-376,-527.5],[-366,-521],[-356,-510],
  [-345,-497],[-339,-485],[-336,-473],[-334,-460],[-331,-444],
  [-326,-430],[-319,-418],
];

// Turn north of the Mint's projecting stair and take its east flank.
// This local bend is inferred from the occupied footprints. Preserve the
// original frontage stations so it does not move the surrounding markets.
const southeastExit=[
  [-248,-307],[-242,-299],[-234,-294.6],[-226.5,-289.8],[-222,-281.5],
  [-221.3,-273],[-221.5,-264],[-221.8,-258],[-220,-252],[-216,-245],[-214,-236],
];

// Retain the original seed stations for lots and stalls. The travelled
// route keeps the north-west side of the wedge of small buildings below the
// Tholos (Agora XIV, pl. 5), then passes west of the Poros Building.
// Its bends are fitted between the actual stair feet on the opposite side.
const marbleLots=[[-418,-365],[-445,-315],[-462,-245],[-495,-170],
  [-555,-105],[-645,-80],[-765,-170],[-945,-355]];
const marbleApproach=[
  // It opens below the south corner of the Tholos yard (Hesperia Suppl. 4, fig. 62).
  [-413.65,-355.74],[-419.5,-353.4],[-426.4,-344.6],[-433.6,-337.6],[-437.6,-320.6],
  [-445,-315],[-456,-284],[-462,-277],[-469,-273],[-482,-269.65],
  [-486.1,-268.8],[-487.2,-267.45],[-486.94,-257.1],[-489,-236.5],
  [-489.6,-230.2],[-489.55,-227],[-488.1,-225.3],[-478,-219],
  [-476.7,-215],[-477,-211],
];

// Keep the parcel and planting seeds independent of the conjectural
// Agrai bend. The old alignment went through the Ionic temple chamber.
const sanctuaryLots=[[175,165],[355,215],[545,295],[735,415],[980,560]];
const agraiBend=[
  [739.6,420.6],[742.4,430],[744.7,443.6],[747.5,452.2],[752,458],
  [759.5,461.2],[772,462.1],[789,461.3],[801,461.4],[810,462.5],
  [819,465.4],[827,469.45],
];

/** Base network with inferred secondary streets. See district-streets.js for the excavation-based additions. */
export const ANCIENT_ROADS = [
  {
    id: 'panathenaic_way',
    name: 'Panathenaic Way',
    width: 11.0,
    style: 'ceremonial',
    frontages:panathenaicFrontages,
    pts:[...panathenaicFrontages.slice(0,3),...northwestEntrance,
      ...panathenaicFrontages.slice(4,6),...southeastExit,...panathenaicFrontages.slice(6,-1),[-225.8,-24]],
  },
  {
    id: 'demosion_sema',
    name: 'Demosion Sema (Road to the Academy)',
    width: 16.0,
    style: 'ceremonial',
    pts: [[-678, -781], [-830, -935], [-1020, -1120], [-1280, -1380]],
  },
  {
    id: 'sacred_way',
    name: 'Sacred Way (to Eleusis)',
    width: 7.5,
    style: 'arterial',
    pts: [[-415, -515], [-580, -610], [-725, -732], [-960, -835], [-1350, -980]],
  },
  {
    id: 'peripatos',
    name: 'Peripatos (Acropolis Slope Ring Road)',
    width: 4.5,
    style: 'arterial',
    pts: [...northRim,...LOWER_PERIPATOS,...westCourse],
    // Keep one dressing run per frontage, independent of bend resolution.
    frontages: [...northRim,eastApproach,eastBend,...southRim,...westRim],
  },
  {
    id: 'street_of_marble_workers',
    name: 'Street of the Marble Workers (Industrial District)',
    // Young, Hesperia 20 (1951), pp. 163–164. The 32 m transition
    // at the north end is an interpolation, not an excavated length.
    width: 4, northNeck: {width:2.8, length:32, toward:[-437.6,-320.6]}, parcelWidth:4.8,
    // Young describes a widening before the southwest-to-west turn.
    // Its amount and site on this reconstructed alignment are estimates.
    widening:{segment:marbleApproach.length, centre:59, halfLength:21, extra:.72},
    style: 'arterial',
    frontages:marbleLots,
    // Keep to the gap between the stair foot and the opposing house
    // on the westward run. The steps reach up to 3.3 m beyond the facade.
    pts:[...marbleApproach,[-495,-170],[-555,-105],[-579,-97.25],[-585,-96.5],
      [-597,-93.32],[-600,-93.32],[-603.7,-96.25],[-609,-94.2],[-620,-89],[-627,-87.9],[-630,-85],
      [-645,-84],[-669,-98],[-765,-170],[-945,-355]],
  },
  {
    id: 'koile_road',
    name: 'Koile Valley Road (Melite to Koile Gate)',
    width: 4.6,
    style: 'arterial',
    pts: [[-495, -170], [-525, -35], [-565, 120], [-695, 230],
      [-815, 298.57], [-829, 308.47], [-835, 310], [-857, 315.62]],
  },
  {
    id: 'piraeus_highway',
    name: 'Piraeus Highway (Inside Long Walls)',
    width: 9.0, northNeck: {width:4.6, length:45},
    style: 'arterial', interurban: true,
    pts: [
      [-845, 312.55], [-872, 319.45], [-976, 280], [-1100, 224], [-1200, 187], [-1300, 167],
      ...corridors.protected,
    ],
  },
  {
    id: 'street_of_tripods',
    name: 'Street of the Tripods',
    width: 5.5,
    style: 'ceremonial',
    pts: [[140, 145], [225, 55], [245, -85], [165, -215], [20, -295], [-185, -335]],
  },
  {
    id: 'acharnian_road',
    name: 'Acharnian Road',
    width: 6.0,
    style: 'arterial',
    pts: [[-345, -530], [-265, -665], [-155, -865], [-75, -1180]],
  },
  {
    id: 'lyceum_road',
    name: 'Road to the Lyceum',
    width: 6.0,
    style: 'arterial',
    pts: [[245, -85], [445, -125], [700, -145], [1120, -175]],
  },
  {
    id: 'olympieion_road',
    name: 'Southern Sanctuary Road (Olympieion & Ilissos)',
    width: 6.0,
    style: 'arterial',
    // Branch below the bend. The old first segment passed through the
    // two side walls of the south stair before reaching the open lane.
    pts:[odeionBypass[10], [226,179.17],...sanctuaryLots.slice(1,-1),...agraiBend,sanctuaryLots.at(-1)],
  },
  {
    id: 'itonian_road',
    name: 'Road to Itonian Gate & Phaleron',
    width: 6.0,
    style: 'arterial',
    pts: [[-75, 165], [25, 365], [125, 615], [220, 960]],
  },
  // Secondary urban collector streets giving realistic neighborhood blocks
  {
    id: 'north_ring_street',
    name: 'Skambonidai Collector Street',
    width: 3.8,
    style: 'lane',
    pts: [[-610, -540], [-360, -610], [-60, -580], [240, -520], [490, -340], [540, -135]],
  },
  {
    id: 'east_kydathenaion_street',
    name: 'Kydathenaion Street',
    width: 3.6,
    style: 'lane',
    pts: [[20, -295], [240, -340], [450, -240], [495, 20], [360, 215]],
  },
  {
    id: 'south_kollytos_street',
    name: 'Kollytos Street',
    width: 3.6,
    style: 'lane',
    pts: [[-465, 210], [-235, 315], [25, 365], [255, 390], [440, 290]],
  },
  {
    id: 'west_melite_street',
    name: 'Melite Terrace Street',
    width: 3.6,
    style: 'lane',
    pts: [[-760, -455], [-660, -295], [-555, -105], [-365, -220], [-210, -220]],
  },
  {
    // Young, https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=15
    // The exact course outside the northern curtain is interpretive.
    id: 'peiraic_road',
    name: 'Peiraic Road (outside the Long Walls)',
    width: 7, style: 'arterial', interurban: true,
    pts: [
      [-945, -355], [-972, -366], [-1046, -341], ...corridors.external,
    ],
  },
];

// Theocharaki, Hesperia 80 (2011), p. 106 attests internal courts at
// both gates. Their extent and the open channel are interpretations
// fitted to the surviving street directions in this reconstruction.
function gateFrame(gate){
  const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx];
  const [a,b]=THEMISTOCLEAN_WALL_RING[(gate.idx+1)%THEMISTOCLEAN_WALL_RING.length];
  const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length;
  return (u,v)=>[x+u*dx-v*dz,z+u*dz+v*dx];
}

// Osborne describes an open country end and two pairs of doors on the
// city side. Keep the road reservation intact. Set the inner pair across
// the street, which crosses the wall obliquely. All sizes here are fitted.
function innerGatePlan(){
  const gate=HISTORIC_GATES.find(g=>g.id==='dipylon');
  const [[x,z],[u,v]]=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way').pts;
  const rotY=Math.atan2(u-x,v-z),s=Math.sin(rotY),c=Math.cos(rotY);
  const distance=17.9,offset=7.84,towerW=3.98,towerD=4.48;
  const point=(a,b)=>[x+a*c+(distance+b)*s,z-a*s+(distance+b)*c];
  const [cx,cz]=point(0,0);
  const jamb=offset-towerW/2,pier=.68,depth=1.88;
  const lane=(jamb+pier)/2,leaf=(jamb-pier)/2;
  const towers=[-offset,offset].map(x=>({x,z:0,w:towerW,d:towerD}));
  const doors=[],sides=[];
  const outer=gateFrame(gate);
  const [fx,fz]=outer(1,0);
  const cosine=(fx-x)*c-(fz-z)*s;
  for(const side of [-1,1]){
    // Terminate the two walls at the inner tower faces. The outer
    // junction seats into the back of the stone footing at each side.
    const end=point(side*offset,-towerD/2);
    const startDepth=gatePlan(gate).td/2-.28;
    const startX=(side*offset+((fz-z)*c+(fx-x)*s)*startDepth)/cosine;
    sides.push({a:outer(startX,startDepth),b:end,width:1.38});
    for(const edge of [-1,1]){
      const x=side*(lane+edge*(leaf-.18));
      doors.push({x,z:-.67+leaf/2,w:.34,d:leaf,opens:side*-edge});
    }
  }
  const supports=[...towers,{x:0,z:0,w:2*pier,d:depth},...doors];
  // Gruben and Müller, Das Dipylon, ch. 4. Fit the early inlet against
  // the east return in this compressed court. The case is conjectural.
  const outlet={x:offset+.50,z:towerD/2,w:1.02,d:.28,lip:.44,axis:.49};
  return {id:gate.id,x:cx,z:cz,rotY,distance,point,towers,doors,sides,supports,outlet,pier,depth,jamb,lane,head:5.76};
}
export const DIPYLON=innerGatePlan();

// Shift an individual walking line around the centre pier. Blend in
// before the threshold and back out into the Panathenaic Way.
export function dipylonLane(distance,offset){
  const d=Math.abs(distance-DIPYLON.distance);
  if(distance>DIPYLON.distance+12)return offset;
  const a=Math.max(0,Math.min(1,(12-d)/8.5)),f=a*a*(3-2*a);
  // The oblique outer approach passes close to the eastern plinth.
  const approach=distance<DIPYLON.distance?offset*.55:offset;
  const target=(offset<0?-1:1)*(DIPYLON.lane-1.26+Math.min(2.52,Math.abs(offset)*.82));
  return approach+(target-approach)*f;
}

// Kuhn's Sacred Gate also opens towards the country, with the
// closure recessed on the city side. Its riverbank has its own return.
function sacredGatePlan(){
  const gate=HISTORIC_GATES.find(g=>g.id==='sacred');
  const frame=gateFrame(gate);
  const [x,z]=frame(0,0),[u,v]=frame(1,0);
  const road=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
  const [a,b]=road.pts[1];
  const slope=((a-x)*(u-x)+(b-z)*(v-z))/((b-z)*(u-x)-(a-x)*(v-z));
  const start=gatePlan(gate).td*.5-.56, end=16;
  const jamb=4.16,thick=1.65,depth=1.88;
  const parts=[],doors=[],pillars=[];
  const point=(i,j)=>frame(i+slope*end,j+end);
  for(const sign of [-1,1]){
    const flank=sign*(sign>0?11.15:7.65);
    const corner=point(flank,0);
    const foot=frame(flank+slope*start,start);
    const cheek=point(sign*(jamb+thick),0);
    pillars.push({x:sign*(jamb+thick/2),z:0,w:thick,d:depth});
    doors.push({x:sign*(jamb-.18),z:-.67+jamb/2,w:.34,d:jamb,opens:-sign});
    parts.push({a:foot,b:corner,width:1.38},{a:corner,b:cheek,width:1.38});
  }
  // A separate open outlet beside the north tower, with its own bank.
  parts.push({a:frame(22.83,-.55),b:frame(22.78,9.35),width:1.44});
  const [cx,cz]=point(0,0);
  return {id:gate.id,x:cx,z:cz,rotY:-Math.atan2(v-z,u-x),point,towers:[],doors,sides:parts,
    supports:[...pillars,...doors],pillars,pier:0,depth,jamb,head:5.29};
}
export const SACRED_GATE=sacredGatePlan();

export function gateClosure(gate){
  return gate.id==='dipylon'?DIPYLON:gate.id==='sacred'?SACRED_GATE:null;
}

export function gateCourt(gate){
  return gateClosure(gate)?.sides.slice()??[];
}

const sacredPoint=gateFrame(HISTORIC_GATES.find(g=>g.id==='sacred'));
export const SACRED_REACH=sacredReach(sacredPoint);
const upperEridanos=[[1180,-920],[780,-760],[420,-640],[140,-565],[-68,-523],[-290,-535],[-490,-560]];
// Keep the seed draw order. The final footprints clear the fitted river.
const lotBuffer=[...upperEridanos,[-690,-670],[-890,-760],[-1180,-860]];

// The stream crosses the collector before running beside the Sacred Way.
function riverCrossing(road,x,gradient,ramps){
  const {pts:[[ax,az],[bx,bz]],width}=ANCIENT_ROADS.find(r=>r.id===road);
  const z=az+(bz-az)*(x-ax)/(bx-ax);
  const yaw=-Math.atan(gradient),c=Math.cos(yaw),s=Math.sin(yaw);
  const skew=((ax-bx)*c-(az-bz)*s)/((ax-bx)*s+(az-bz)*c);
  // u follows the river, v measures across the channel. Shear the deck
  // along the street, leaving the landings parallel to the two banks.
  const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  return {road,x,z,yaw,point,skew,half:width*.5*Math.hypot(1,skew),ramps};
}
export const RING_CROSSING=riverCrossing('north_ring_street',-486,1.07625,[6,6]);
const sacredBend=[
  [-470,-557.5],[-472,-557.3],[-476,-559.5],RING_CROSSING.point(9,0),RING_CROSSING.point(-11,0),
  [-504,-589],[-538,-603],[-580,-624],[-628,-664.2],
];
const lowerEridanos=[...sacredBend,...SACRED_REACH];

export function reservesSacredChannel(x,z,halfW,halfL){
  if(x< -750||x> -440||z< -800||z> -530)return false;
  // Allow for the continuous 3.4 m half-width, stairs and platform edges.
  return distToPolylineWithTangent(x,z,lowerEridanos).dist<5.6+Math.hypot(halfW,halfL);
}

/** Ancient open water channels in Summer 406 BCE (unculverted Eridanos & Ilissos). */
export const ANCIENT_STREAMS = {
  eridanos: {
    width: 5.0,
    pts:[...upperEridanos.slice(0,-1),...lowerEridanos],
  },
  ilissos: {
    width: 8.5,
    pts: [
      [1180, 140], [960, 290], [740, 395], [540, 480],
      [310, 595], [60, 730], [-240, 900], [-640, 1180],
    ],
  },
  greatDrain: {
    width: 1.8,
    pts: [[-395, -260], [-405, -345], [-400, -430], [-380, -520]],
  },
};

/** Protected civic/monument exclusion zones where residential houses MUST NOT spawn. */
export const CIVIC_EXCLUSIONS = [
  // Acropolis plateau & steep rock flanks (tightened so terraced houses press right up to Pelargikon/Peripatos skirts)
  { cx: -35, cz: -15, rx: 182, rz: 102, label: 'Acropolis' },
  // Classical Agora open civic square + flanking monuments (tightened so dense urban blocks press right up to Panathenaic Way & NW/NE borders)
  { cx: -356, cz: -386, rx: 86, rz: 94, label: 'Classical Agora' },
  { cx: -402, cz: -488, rx: 34, rz: 38, label: 'Stoa of Zeus & Royal Stoa' },
  { cx: -346, cz: -522, rx: 28, rz: 18, label: 'Stoa Poikile' },
  // Hephaisteion hill
  { cx: -465, cz: -456, rx: 34, rz: 30, label: 'Hephaisteion' },
  // Areopagus rocky summit
  { cx: -310, cz: -108, rx: 52, rz: 40, label: 'Areopagus' },
  // Pnyx Phase I democratic auditorium
  { cx: -639, cz: -7, rx: 58, rz: 50, label: 'Pnyx Phase I' },
  // Theatre of Dionysus & Sanctuary
  { cx: 98, cz: 125, rx: 46, rz: 58, label: 'Theatre of Dionysus' },
  // Odeion of Pericles
  { cx: 178, cz: 121, rx: 42, rz: 44, label: 'Odeion of Pericles' },
  // Asclepieion
  { cx: -31, cz: 71, rx: 24, rz: 20, label: 'Asclepieion' },
  // State Prison & Simon's shop
  { cx: -477, cz: -247, rx: 22, rz: 20, label: 'State Prison' },
  { cx: -436, cz: -335, rx: 12, rz: 12, label: 'Reserved plot, Street of the Marble Workers' },
  // Unfinished Peisistratid Olympieion & Delphinion
  { cx: 579, cz: 242, rx: 72, rz: 44, label: 'Unfinished Olympieion' },
  { cx: 552, cz: 325, rx: 28, rz: 22, label: 'Delphinion' },
  { cx: 768, cz: 436, rx: 24, rz: 24, label: 'Artemis Agrotera' },
  // Mouseion Hill bare summit
  { cx: -610, cz: 480, rx: 55, rz: 50, label: 'Mouseion Summit' },
];

export const isInsideThemistocleanWall = (x,z)=>insideRing(x,z,THEMISTOCLEAN_WALL_RING);
export const isInsideHousingLimit = (x,z)=>insideRing(x,z,HOUSING_LIMIT);

function insideRing(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = (zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Distance from (x, z) to a polyline plus unit tangent vector of the closest segment. */
export function distToPolylineWithTangent(x, z, pts, closed = false) {
  let bestD = Infinity;
  let tx = 1, tz = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    const dx = x1 - x0, dz = z1 - z0;
    const len2 = dx * dx + dz * dz;
    if (len2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / len2));
    const px = x0 + t * dx, pz = z0 + t * dz;
    const d = Math.hypot(x - px, z - pz);
    if (d < bestD) {
      bestD = d;
      const inv = 1 / Math.sqrt(len2);
      tx = dx * inv;
      tz = dz * inv;
    }
  }
  return { dist: bestD, tx, tz };
}

// The Tripods approach starts beyond the theatre. Its longer parcel
// reserve is still needed to reproduce the surrounding lots.
export function roadTrace(road){
  return road.id==='street_of_tripods'?[[218,62],...road.pts.slice(1)]:road.pts;
}

/** Width of the travelled way, measured normal to its centre line. */
export function roadWidthAt(road,x,z) {
  // Narrow to a single cart file on the approach to the harbour gates.
  // This clearance is a design choice, not a recovered ancient width.
  if(road.interurban&&x< -5840){
    const t=Math.min(1,(-5840-x)/320);
    return road.width+(Math.min(road.width,4.8)-road.width)*t*t*(3-2*t);
  }
  if(!road.northNeck)return road.width;
  // Measure a bent neck along its chord.
  const [ax,az]=road.pts[0],[bx,bz]=road.northNeck.toward??road.pts[1];
  const dx=bx-ax,dz=bz-az;
  const {width,length}=road.northNeck;
  const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(Math.hypot(dx,dz)*length)));
  const nominal=width+(road.width-width)*t*t*(3-2*t);
  if(!road.widening)return nominal;
  const {segment,centre,halfLength,extra}=road.widening;
  const [u,v]=road.pts[segment], [u1,v1]=road.pts[segment+1];
  const a=u1-u,b=v1-v,len=Math.hypot(a,b);
  // Measure along the tangent so opposite verges share one station.
  // Exclude distant segments whose projections fall in the same span.
  if(Math.abs((z-v)*a-(x-u)*b)>len*12)return nominal;
  const f=Math.max(0,1-Math.abs(((x-u)*a+(z-v)*b)/len-centre)/halfLength);
  return nominal+extra*f*f*(3-2*f);
}

// Building lots retain the original model’s reserve, with room for gutters
// and shoulders. Changing wear or carriageway width must not reseed Athens.
// The lot generator is sequential. Keep its original western parcel
// boundaries independent of the alignment of the two extramural roads.
const parcelRoads=ANCIENT_ROADS.filter(r=>r.id!=='peiraic_road').map(r=>{
  if(r.id==='peripatos')return {...r,pts:[...northRim,...eastRim,...southRim,...westRim]};
  if(r.id==='olympieion_road')return {...r,pts:sanctuaryLots};
  if(r.id==='street_of_marble_workers')return {...r,pts:marbleLots};
  if(r.id==='panathenaic_way')return {...r,pts:r.frontages};
  if(r.id==='koile_road')return {...r,pts:[...r.pts.slice(0,4),r.pts.at(-2),[-1050,410]]};
  if(r.id==='piraeus_highway')return {...r,pts:[[-945,-355],[-1380,160],[-2030,680],[-2830,1350],[-3730,2110],[-4580,2850],[-5380,3550]]};
  return r;
});
export function queryRoadReserve(x,z){return queryNearestRoad(x,z,true)}

export function queryNearestRoad(x, z, reserve=false) {
  let best = { dist: Infinity, clearance: Infinity, tx: 1, tz: 0, road: null };
  for (const road of reserve ? parcelRoads : ANCIENT_ROADS) {
    const r = distToPolylineWithTangent(x, z, road.pts, false);
    const clearance = r.dist - (reserve ? (road.parcelWidth ?? road.width) : roadWidthAt(road,x,z)) * 0.5;
    if (r.dist < best.dist) {
      best = { dist: r.dist, clearance, tx: r.tx, tz: r.tz, road };
    }
  }
  return best;
}

/** Check if (x, z) falls inside any protected monument/civic exclusion zone or stream bed. */
export const isParcelExcluded=(x,z,pad=0)=>isCivicOrWaterExcluded(x,z,pad,lotBuffer);
export function isCivicOrWaterExcluded(x, z, pad = 0, river=ANCIENT_STREAMS.eridanos.pts) {
  for (const e of CIVIC_EXCLUSIONS) {
    const dx = (x - e.cx) / (e.rx + pad);
    const dz = (z - e.cz) / (e.rz + pad);
    if (dx * dx + dz * dz < 1.0) return true;
  }
  if (distToPolylineWithTangent(x, z, river).dist < 14 + pad) return true;
  if (distToPolylineWithTangent(x, z, ANCIENT_STREAMS.ilissos.pts).dist < 22 + pad) return true;
  return false;
}

/** Classify an ENU coordinate into its authentic 406 BCE Athenian Deme / Urban Zone. */
export function classifyDeme(x, z) {
  if (!isInsideThemistocleanWall(x, z)) {
    if (x < -580 && z < -620) return 'outer_kerameikos'; // Demosion Sema & Street of the Tombs
    if (x > 650 && z > -350 && z < 150) return 'lyceum_suburb';
    return 'attica_suburb';
  }
  if (x < -380 && z > -360 && z < -40) return 'industrial_district'; // Marble workers, bronzesmiths, Simon's shop
  if (x < -420 && z >= -40) return 'melite_koile';                   // Terraced hillside & aristocratic houses
  if (x < -420 && z <= -360) return 'inner_kerameikos';              // Potters, kilns, gate yards
  if (z < -420) return 'skambonidai';                                // Bustling northern residential/trade deme
  if (x > 160 && z < 260) return 'kydathenaion';                     // Dense central-east deme
  return 'kollytos';                                                 // Dense inner-south residential lanes
}
