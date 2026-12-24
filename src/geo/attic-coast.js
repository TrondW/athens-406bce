// Summer 406 BCE. ENU metres from the Parthenon, east +x, south +z.
// Gazetteer points constrain, but do not survey, a shoreline. See
// docs/ATTIC_COAST.md for the sources, residuals and rejected phases.
import {wgs84ToENU} from './enu.js';

export const ATTIC_WALK_LIMITS={west:-9400,east:3800,south:5800,north:-3800};
export const ATTIC_RIVER_MOUTHS={kephisos:[-3550,3910],ilissos:[-3100,3960]};
export const PORT_GATES={asty:[-6634,2664],middle:[-6589,2754]};
export const PORT_WALL_ENDS={north:[-6612,2708],south:[-6530,2872],phaleric:[-2840,4140]};
// Centers and mouths are water positions, viewpoints stand on land.
// Phaleron is an open roadstead. Its mouth is an approach bearing.
export const ATTIC_PORTS={
  kantharos:{center:[-7760,3060],mouth:[-8290,3450],viewpoint:[-7293,3035]},
  zea:{center:[-6890,3840],mouth:[-6785,4160],viewpoint:[-6658.8,3859.4]},
  mounichia:{center:[-5850,3780],mouth:[-5700,3920],viewpoint:[-5909,4002]},
  phaleron:{center:[-3150,4410],mouth:[-3600,5080],viewpoint:[-2875,4337]},
};

function control(lat,lon,source,note){
  const [x,,z]=wgs84ToENU(lat,lon);
  return {lat,lon,point:[x,z],source:source.startsWith('https:')?source:'https://topostext.org/place/'+source,note};
}
export const ATTIC_COAST_CONTROLS={
  cityGate:control(37.9475,23.6512,'379237FCit','Piraeus city gate complex'),
  eetioneia:control(37.9465,23.6344,'379236XEet','Fortified headland west of the still harbour'),
  kantharos:control(37.942,23.642,'379236UKan','Gazetteer position in the eastern harbour district'),
  zea:control(37.9384,23.6504,'379237HZea','Northeast shore of Zea'),
  zeus:control(37.9351,23.6508,'379237SZMe','Coastal cult near the eastern shipsheds'),
  grotto:control(37.93616,23.65285,'379237BSer','Rocky shore at the Serangeion'),
  mounichia:control(37.938,23.658,'379237HMou','West shore of Mikrolimano'),
  artemis:control(37.9356,23.6592,'379237SMou','Sanctuary on the southern headland'),
  kastella:control(37.94065,23.65589,'https://mapcarta.com/es/29634048','Modern crest of Mounichia'),
  koumoundourou:control(37.9344,23.65745,'https://mapcarta.com/12852286','Rock across the channel south of the headland'),
  phaleron:control(37.9373,23.7062,'379237DPha','Deme locator inland of the harbour'),
  delta:control(37.93362,23.69362,'https://mapcarta.com/N3131565722','Agia Skepi stop near the Delta excavation, approximate control only'),
  kolias:control(37.8945,23.717,'379236LKol','Agios Kosmas promontory'),
};

// Traces run off the edge of the 30 km DEM. No artificial closing
// segment across the Gulf. The northernmost point of each x-column
// starts on the mainland. Successive crossings alternate sea and land.
export const ATTIC_SHORE=[
  // Keratsini. Omit modern container piers and dredged basins.
  [-15100,750],[-14560,916],[-14130,966],[-13720,944],[-13040,1190],
  [-12640,1230],[-12350,1175],[-11800,1320],[-11430,1280],[-10840,1090],
  [-10530,1140],[-10310,1060],[-10050,1210],[-9860,1500],[-9960,1730],
  [-10250,1860],[-10220,2010],[-10400,2370],[-10520,2580],[-10270,2720],
  [-9980,2700],[-9820,2620],[-9730,2840],[-9560,2910],[-9710,3090],
  [-9640,3350],[-9400,3320],[-9240,3300],[-9080,3160],[-8870,3170],
  // Eetioneia and the shallow head of the great harbour. Its inner
  // basin precedes the angular works of the modern passenger port.
  [-8570,3100],[-8480,3190],[-8390,3340],[-8260,3360],[-8150,3190],
  [-8100,3010],[-8010,2850],[-7950,2770],[-7930,2630],[-7810,2520],
  [-7700,2510],[-7580,2570],[-7460,2600],[-7340,2700],[-7320,2860],
  [-7270,2960],[-7320,3110],[-7440,3240],[-7530,3380],[-7680,3430],
  [-7820,3430],[-7950,3390],[-8090,3490],[-8210,3560],[-8450,3570],
  // Akte peninsula, including the headlands and small inlets.
  [-8580,3640],[-8690,3660],[-8840,3890],[-8970,3870],[-9040,4010],
  [-9160,4140],[-9010,4250],[-8770,4270],[-8690,4370],[-8730,4610],
  [-8610,4770],[-8490,4730],[-8320,4970],[-8120,5000],[-7950,4990],
  [-7790,4890],[-7570,4920],[-7310,4810],[-7140,4620],[-7040,4510],
  [-7090,4330],[-7030,4240],[-6890,4240],
  // Zea, an almost circular basin and a short neck open to the south.
  [-6840,4150],[-6870,4080],[-6960,4058],[-7060,3990],[-7112,3910],
  [-7115,3800],[-7080,3710],[-6990,3640],[-6900,3614],[-6800,3630],
  [-6720,3690],[-6670,3770],[-6664,3860],[-6688,3950],[-6735,4025],
  [-6735,4160],[-6640,4135],[-6570,4020],[-6440,3960],[-6380,4010],
  // The Serangeion rocks and the Artemis headland shelter Mounichia.
  [-6300,3985],[-6210,4030],[-6090,4000],[-5980,4050],[-5900,4050],
  [-5810,3990],[-5815,3930],[-5900,3900],[-5980,3855],[-6015,3785],
  [-5990,3725],[-5910,3670],[-5800,3665],[-5705,3730],[-5660,3810],
  [-5590,3770],[-5550,3640],[-5610,3450],[-5500,3280],[-5320,3170],
  // Halipedon and the low Phaleric strand, with two seasonal outlets.
  [-5150,3130],[-4900,3170],[-4590,3290],[-4270,3500],[-3990,3710],
  [-3740,3860],ATTIC_RIVER_MOUTHS.kephisos,[-3410,3980],[-3230,4000],
  ATTIC_RIVER_MOUTHS.ilissos,[-3010,4110],[-2920,4260],[-2870,4440],
  [-2920,4610],[-3070,4740],[-3270,4840],[-3080,5010],[-2780,5300],
  [-2460,5560],[-2280,5790],[-2170,6030],[-1880,6260],[-1510,6550],
  // The southern coast toward Kolias. Modern marinas are excluded.
  [-1020,7050],[-805,7390],[-720,7750],[-810,8120],[-765,8350],
  [-940,8450],[-920,8600],[-620,8690],[-610,8930],[-310,9230],
  [-130,9800],[50,10260],[350,10660],[565,11070],[890,11470],
  [1250,11750],[1380,12080],[1670,12150],[2070,12560],[1900,12860],
  [1680,12800],[1480,12910],[1430,13440],[1800,13470],[2080,13370],
  [2430,13900],[2630,14250],[3030,14520],[3390,14810],[3760,15100],
];

// Peripheral silhouettes simplified from the project's macro DEM.
// Psyttaleia and the rock south of Mounichia close on themselves.
const closed=points=>points.concat([points[0]]);
export const ATTIC_SHORES=[ATTIC_SHORE,
  [[-15100,-8300],[-14120,-8260],[-13760,-8320],[-12760,-7890],
    [-12360,-7210],[-11970,-7190],[-11350,-6340],[-11230,-5680],
    [-11250,-5100],[-11650,-4710],[-11200,-4060],[-11540,-3820],
    [-11820,-3400],[-12480,-2820],[-12810,-2710],[-13120,-3020],
    [-13740,-3090],[-14030,-2760],[-13610,-2340],[-13790,-1810],
    [-14400,-1520],[-15100,-1160]],
  [[-15100,2740],[-14530,2750],[-14100,2830],[-13790,3020],
    [-13390,3040],[-13030,3180],[-13810,3190],[-14560,3100],[-15100,3180]],
  closed([[-12820,3830],[-12740,3620],[-12530,3390],[-11850,2960],
    [-11640,2980],[-11490,3070],[-11550,3230],[-12060,3620],[-12570,3910]]),
  closed([[-6125,4110],[-6090,4080],[-6038,4096],[-6025,4132],[-6065,4160],[-6110,4152]]),
];

// Static AABB tree for closest-point queries plus narrow x columns for
// parity. No per-sample temporary arrays in a terrain / bathymetry pass.
const segments=[],columns=new Map(),column=x=>Math.floor(x/160);
for(const line of ATTIC_SHORES)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],a=u-x,b=v-z;
  const l=Math.min(x,u),r=Math.max(x,u);
  const edge={x,z,a,b,l,r,t:Math.min(z,v),d:Math.max(z,v),inv:1/(a*a+b*b)};
  segments.push(edge);
  for(let k=column(l);k<=column(r);k++){
    if(!columns.has(k))columns.set(k,[]);
    columns.get(k).push(edge);
  }
}

function bounds(edges){
  const l=Math.min(...edges.map(e=>e.l)),r=Math.max(...edges.map(e=>e.r));
  const t=Math.min(...edges.map(e=>e.t)),d=Math.max(...edges.map(e=>e.d));
  if(edges.length<=5)return {l,r,t,d,edges};
  const byX=r-l>d-t;
  edges.sort((a,b)=>byX?a.l+a.r-b.l-b.r:a.t+a.d-b.t-b.d);
  const half=edges.length>>1;
  return {l,r,t,d,first:bounds(edges.slice(0,half)),last:bounds(edges.slice(half))};
}
const tree=bounds(segments);
function gap(node,x,z){
  const u=Math.max(0,node.l-x,x-node.r),v=Math.max(0,node.t-z,z-node.d);
  return u*u+v*v;
}
function nearest(node,x,z,best){
  if(node.edges){
    for(const e of node.edges){
      const u=x-e.x,v=z-e.z;
      const t=Math.max(0,Math.min(1,(u*e.a+v*e.b)*e.inv));
      const dx=u-t*e.a,dz=v-t*e.b;
      best=Math.min(best,dx*dx+dz*dz);
    }
  }else{
    const a=gap(node.first,x,z),b=gap(node.last,x,z);
    if(a<=b){
      if(a<best)best=nearest(node.first,x,z,best);
      if(b<best)best=nearest(node.last,x,z,best);
    }else{
      if(b<best)best=nearest(node.last,x,z,best);
      if(a<best)best=nearest(node.first,x,z,best);
    }
  }
  return best;
}

/** Signed metres within the 30 km terrain grid. Positive inland. */
export function coastDistance(x,z){
  const section=columns.get(column(x));
  let land=true;
  if(section)for(const e of section){
    if(e.l<=x&&x<e.r&&z>e.z+(x-e.x)*e.b/e.a)land=!land;
  }
  const d=Math.sqrt(nearest(tree,x,z,Infinity));
  return land?d:-d;
}

// Cull the large upland interior before calling the distance index.
// This is a coverage box for the terrain pass, not a land/sea test.
export function inCoastalZone(x,z){
  return (x< -10100&&z> -9650)||(x< -9000&&z> -300)||
    (x< -5400&&z>1300)||(x< -900&&z>2200)||(x<4600&&z>5300);
}
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const blend=(a,b,t)=>a+(b-a)*t;
function bump(x,z,u,v,r,s){
  return Math.max(0,1-((x-u)/r)**2-((z-v)/s)**2)**2;
}

/** Vertices and water depths share exactly the same zero. The third
 * argument is the unmodified, conditioned DEM elevation at this point.
 * Positive dry land, negative seafloor. Depths are illustrative. */
export function coastElevation(x,z,raw){
  if(!inCoastalZone(x,z))return raw;
  const d=coastDistance(x,z);
  if(d<=0){
    // Shallow water at the strand. The rocky harbours deepen faster.
    const bay=ease((x+5700)/550)*ease((-x-1700)/600)*ease((5600-z)/750);
    const slope=blend(.079,.024,bay);
    return -Math.min(-d*slope,6.2-d*.013,48);
  }
  // Recover the low isthmus crossing the former lagoon. Retain dry
  // ground with marshy margins, even where the old DEM is below zero.
  const flats=bump(x,z,-4200,3190,2440,1230)*ease((x+5870)/640);
  const ridge=bump(x,z,-6222,3424,490,515);
  const akte=bump(x,z,-7790,4570,600,430);
  const shoreSlope=blend(.113,.022,ease((x+5650)/500)*ease((-x-1550)/450));
  const minimum=Math.min(.013*d,3.6);
  const land=Math.max(raw,minimum);
  const summit=blend(blend(land,86.5,ridge),58,akte);
  const target=blend(summit,Math.min(summit,2.1+.007*d),flats);
  // A low shore profile lets the working ramps fall towards the water
  // without being buried by the DEM's present port buildings.
  const ports=ease((x+8750)/380)*ease((-x-5380)/230)*ease((4430-z)/260);
  const apron=blend(shoreSlope,1/12,ports);
  const bank=blend(apron*d,target,ease((d-54*ports)/(176-54*ports)));
  return Math.max(minimum,bank);
}

// Breakwater centrelines are distinct from the natural shore. The
// masonry is built above the sea bed in world/port-model.js. Keep a
// passable gap on either side of each estimated harbour approach.
export const ATTIC_MOLES={
  kantharos:[
    [[-8430,3235],[-8360,3375],[-8292,3401]],
    [[-8350,3608],[-8340,3545],[-8300,3500]],
  ],
  zea:[
    [[-6880,4190],[-6838,4185],[-6818,4160]],
    [[-6710,4135],[-6740,4143],[-6756,4160]],
  ],
  mounichia:[
    [[-5610,3740],[-5618,3838],[-5665,3885]],
    [[-5868,3950],[-5786,3980],[-5735,3955]],
  ],
};
const {kantharos,zea,mounichia,phaleron}=ATTIC_PORTS;
export const ATTIC_CHANNELS={
  kantharos:[kantharos.center,[-7910,3190],kantharos.mouth,[-8680,3405],[-9230,3500],[-10050,4120]],
  zea:[zea.center,[-6792,4050],zea.mouth,[-6680,4780]],
  mounichia:[mounichia.center,mounichia.mouth,[-5130,4540]],
  phaleron:[phaleron.center,phaleron.mouth,[-3900,5730]],
};
