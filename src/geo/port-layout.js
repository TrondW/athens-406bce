import {corridors} from './port-roads.js';
import {beachSurface,beachObstacles} from './zea-beach.js';
import {ATTIC_MOLES,ATTIC_SHORE,PORT_WALL_ENDS} from './attic-coast.js';

const papers='https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/';
const ZE=papers+'PiraeusSlipways-Loven2011.pdf#page=9';
const MO='https://en.unipress.dk/udgivelser/t/the-ancient-harbours-of-the-piraeus-volume-iii-1-2/';
const KA=papers+'Piraeus-Papadimitriou2021.pdf#page=2';
const PH='https://bomepo.project.uoi.gr/?page_id=1068';

// Local u follows the shoreline, v increases seaward. Express both map
// strokes and construction in the same frame to avoid detached slips.
export function frame([x,z],[x1,z1]){
  const dx=x1-x,dz=z1-z,len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len;
  return {len,yaw:Math.atan2(-tz,tx),
    point:(u,v)=>[x+dx*.5+tx*u-tz*v,z+dz*.5+tz*u+tx*v]};
}
export const bay=6.48,step=3.97,back=-11*step,front=3*step,run=front-back;
function frontage(id,port,label,kind,start,count,source){
  const i=ATTIC_SHORE.findIndex(([x,z])=>x===start[0]&&z===start[1]);
  const {point,yaw}=frame(ATTIC_SHORE[i],ATTIC_SHORE[i+1]);
  const [span,inland,seaward]=kind==='shipsheds'?[count*bay,back,front]:
    kind==='quay'?[count*6,-30,5]:[14,-20,-8];
  const v=(inland+seaward)/2;
  return {id,port,label,kind,pts:[point(-span/2,v),point(span/2,v)],width:seaward-inland,
    source,confidence:'inferred',count,span,shore:point(0,0),yaw};
}
// K. Psaraki, Attica 25 gives areas rather than measured side
// lengths. The Middle gate's 26 × 30 m envelope with a 15 × 19.8 m
// court preserves both areas. Asty is a separately scaled analogy.
const gateSource='https://piraeusarchwalks.gr/ktiria/astikes-piles-arxaiou-peiraia/';
function gateway(id,label,road,span,depth,court,length,gap){
  const [x,z]=road.at(-1),[u,v]=road.at(-2),yaw=Math.atan2(x-u,z-v);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(a,b)=>[x+c*a+s*b,z-s*a+c*b];
  return {id,port:'kantharos',label,kind:'gate',source:gateSource,confidence:'inferred',
    pts:[point(-span/2,0),point(span/2,0)],width:depth,shore:[x,z],yaw,span,court,length,gap};
}
const asty=gateway('asty-gate','Asty Gate',corridors.external,24,28,14,18,8.4);
const middle=gateway('middle-gate','Gate through the Long Walls',corridors.protected,26,30,15,19.8,10.2);
const returns=[
  [asty.pts[1],PORT_WALL_ENDS.north],
  [PORT_WALL_ENDS.north,middle.pts[0]],
  [middle.pts[1],PORT_WALL_ENDS.south],
].map((pts,i)=>{
  const {len,point,yaw}=frame(...pts);
  return {id:'landward-wall-'+i,kind:'curtain',label:'Piraeus · northern curtain',port:'kantharos',
    pts,width:5.6,span:len,shore:point(0,0),yaw,source:gateSource,confidence:'inferred'};
});

export const PORT_FEATURES=[
  asty,middle,...returns,
  // Excavated sheds stand in pairs under one gable, 6.5 m from ridge to eave
  // line. The dockyard lists of the next century count 82 at Mounichia, 196
  // at Zea and 94 in Kantharos (IG II2 1627-1631). A smaller number is shown
  // for 406 BCE, on the straight stretches of the inferred shore.
  frontage('zea-east','zea','Zea · eastern shipsheds','shipsheds',[-6670,3770],8,ZE),
  frontage('zea-west','zea','Zea · western shipsheds','shipsheds',[-7112,3910],14,ZE),
  frontage('zea-north','zea','Zea · northern shipsheds','shipsheds',[-6990,3640],8,ZE),
  frontage('zea-southwest','zea','Zea · southwest shipsheds','shipsheds',[-6960,4058],14,ZE),
  frontage('zea-south','zea','Zea · southern shipsheds','shipsheds',[-6870,4080],4,ZE),
  frontage('zea-bight','zea','Zea · sheds of the western bight','shipsheds',[-7060,3990],12,ZE),
  frontage('zea-northwest','zea','Zea · northwestern shipsheds','shipsheds',[-7115,3800],12,ZE),
  frontage('zea-upper','zea','Zea · upper western shipsheds','shipsheds',[-7080,3710],12,ZE),
  frontage('zea-head','zea','Zea · sheds at the head of the harbour','shipsheds',[-6900,3614],12,ZE),
  frontage('zea-northeast','zea','Zea · northeastern shipsheds','shipsheds',[-6800,3630],12,ZE),
  frontage('zea-upper-east','zea','Zea · upper eastern shipsheds','shipsheds',[-6720,3690],12,ZE),
  frontage('zea-lower-east','zea','Zea · lower eastern shipsheds','shipsheds',[-6664,3860],10,ZE),
  frontage('zea-southeast','zea','Zea · southeastern shipsheds','shipsheds',[-6688,3950],8,ZE),
  frontage('mounichia-north','mounichia','Mounichia · northern shipsheds','shipsheds',[-5910,3670],14,MO),
  frontage('mounichia-east','mounichia','Mounichia · eastern shipsheds','shipsheds',[-5800,3665],14,MO),
  frontage('mounichia-west','mounichia','Mounichia · western shipsheds','shipsheds',[-5990,3725],10,MO),
  frontage('mounichia-inner','mounichia','Mounichia · inner shipsheds','shipsheds',[-6015,3785],8,MO),
  frontage('mounichia-south','mounichia','Mounichia · southern shipsheds','shipsheds',[-5980,3855],8,MO),
  frontage('kantharos-navy','kantharos','Kantharos · naval slips','shipsheds',[-7680,3430],18,KA),
  frontage('kantharos-navy-west','kantharos','Kantharos · western naval slips','shipsheds',[-7820,3430],12,KA),
  frontage('kantharos-navy-east','kantharos','Kantharos · eastern naval slips','shipsheds',[-7530,3380],16,KA),
  frontage('emporion-north','kantharos','Emporion · northern wharf','quay',[-7340,2700],14,KA),
  frontage('emporion-centre','kantharos','Emporion · exchange','quay',[-7270,2960],16,KA),
  frontage('emporion-south','kantharos','Emporion · southern wharf','quay',[-7320,3110],12,KA),
  frontage('phaleron-delta','phaleron','Phaleron · clay working floor','landing',[-2920,4260],1,PH),
  ...Object.entries(ATTIC_MOLES).flatMap(([port,lines])=>lines.map((pts,i)=>({
    id:port+'-mole-'+(i+1),port,label:'Harbour mole '+(i+1),kind:'mole',pts,width:8,
    source:port==='mounichia'?MO:KA,confidence:'inferred',
  }))),
];

// Steinhauer 2021, map 16.1, p. 235. Grid bearing estimated from the
// land gates. Units below are local metres toward port and toward Zea.
// Only an access network is inferred here. Public sectors and parcels
// would need independent topographic ties before filling out the grid.
const planSource='https://doi.org/10.1017/9781108614054.017';
const axis=frame(asty.shore,middle.shore);
// Metres from the Asty Gate: in towards the harbours, and south along the wall.
export const grid=(inward,south)=>axis.point(south-axis.len/2,inward);
function local(id,u,v){
  const f=PORT_FEATURES.find(p=>p.id===id);
  const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
  return [f.shore[0]+u*c+v*s,f.shore[1]-u*s+v*c];
}
function access(id,label,width,pts,apron=false,port='kantharos'){
  return {id,port,label,kind:'street',pts,width,source:planSource,confidence:'inferred',apron};
}
const s=axis.len;
export const PORT_STREETS=[
  access('asty-mouth','Asty · inner approach',6,[local(asty.id,0,14),local(asty.id,0,21),grid(34,0)]),
  access('middle-mouth','Middle · inner approach',8.29,[local(middle.id,0,15),local(middle.id,0,22),grid(34,s)]),
  access('asty-avenue','Asty · principal avenue',15,[grid(34,0),grid(625,0)]),
  access('middle-avenue','Middle gate · principal avenue',15,[grid(34,s),grid(625,s)]),
  access('emporion-cross','Emporion · cross street',15,[grid(490,-150),grid(490,635)]),
  access('naval-cross','Zea · district street',8.29,[grid(625,0),grid(625,635)]),
  access('landward-link','Landward cross street',5,[grid(130,0),grid(130,s)]),
  access('central-link','Central cross street',5,[grid(310,0),grid(310,s)]),
  access('zean-link','Zea · access to northern sheds',5,[grid(490,635),grid(625,635),
    grid(661,635),local('zea-north',32,-36),local('zea-north',32,-9)],false,'zea'),
  access('northern-link','Emporion · northern wharf access',5,[grid(490,-150),
    grid(663,-150),local('emporion-north',58,-8),local('emporion-north',42,-8)],true),
  access('exchange-link','Emporion · central wharf access',5,[grid(625,0),
    grid(680,0),local('emporion-centre',-64,-8),local('emporion-centre',-48,-8)],true),
  access('southern-link','Emporion · southern wharf access',5,[grid(625,s),
    grid(785,s),local('emporion-south',-52,-8),local('emporion-south',-36,-8)],true),
];
PORT_FEATURES.push(...PORT_STREETS);
export const PORT_ACCESS=PORT_STREETS.flatMap((f,i)=>f.pts.slice(1).map((p,j)=>{
  const edge=frame(f.pts[j],p);
  const [x,z]=edge.point(0,0);
  return {x,z,tx:Math.cos(edge.yaw),tz:-Math.sin(edge.yaw),half:edge.len/2,
    r:f.width/2,lift:.082+i*.003,port:f.port,apron:f.apron&&j===f.pts.length-2};
}));
export function streetLevel(edge,along,y){
  const crown=y+edge.lift;
  return edge.apron?Math.max(crown,1.6-.069*(edge.half-along)):crown;
}

// Each stroke has two different uses. Its footprint informs the map,
// its uninterrupted surface supports sandals under colonnaded roofs.
export function platformY(f,ground){
  return ground(f.shore[0]-18*Math.sin(f.yaw),f.shore[1]-18*Math.cos(f.yaw))+.14;
}
const moles=PORT_FEATURES.filter(f=>f.kind==='mole').flatMap(f=>
  f.pts.slice(1).map((p,i)=>{
    const {point,yaw,len}=frame(f.pts[i],p);
    const [x,z]=point(0,0);
    return {x,z,yaw,len,port:f.port};
  }));
const stations=PORT_FEATURES.filter(f=>f.shore);

// port-town.js, which needs the gates and wharves above, supplies its streets.
let townStreet=()=>0;
export const layTownStreets=lift=>{townStreet=lift};
// And the steps before its doors.
let townStep=()=>null;
export const layTownSteps=step=>{townStep=step};
// Floors of the square and its halls, from port-places.js.
let townFloor=()=>null;
export const layTownFloors=floor=>{townFloor=floor};

// The water at the wharf is too shoal for a laden hull, so each berth has a
// timber jetty beside it. Landing steps go down the face of the wharf to the
// small boats. Both are conjectural; stepped quays are known elsewhere.
export const JETTY={from:5,to:25.5,width:2.2},LANDING={length:3,treads:10,from:5.29,to:6.75};
export const quayBay=(f,i)=>(i+.5-f.count/2)*6;
export const quayJetties=f=>Array.from({length:Math.ceil((f.count-2)/5)},(_,k)=>quayBay(f,2+5*k)+4.9);
export const quayLandings=f=>[0,5,10].filter(i=>i<f.count).map(i=>quayBay(f,i)-(i?0:-.4));

/** The harbour town with its northern streets begins here. */
export const PORT_NORTH=2390;
export function portSurface(x,z,ground){
  if(x> -2780||x< -8500||z<PORT_NORTH||z>4450)return null;
  for(const f of stations){
    const dx=x-f.shore[0],dz=z-f.shore[1];
    if(Math.abs(dx)>75||Math.abs(dz)>75)continue;
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw),u=dx*c-dz*s,v=dx*s+dz*c;
    if(Math.abs(u)>f.span/2)continue;
    if(f.kind==='gate'&&v>.005&&v<=f.width/2&&Math.abs(u)<f.court/2)return ground(x,z)+.082;
    if(f.kind==='shipsheds'&&v>=back&&v<=front){
      const along=Math.abs(u-bay*(Math.floor(u/bay)+.5));
      return (along<.76?.38:.21)-v/12;
    }
    if(f.kind==='quay'&&v>5){
      if(v<=JETTY.to&&quayJetties(f).some(a=>Math.abs(u-a)<=JETTY.width/2))return 1.6;
      if(v<=LANDING.to)for(const a of quayLandings(f)){
        const t=Math.floor((u-a+LANDING.length/2)/LANDING.length*LANDING.treads);
        if(t>=0&&t<LANDING.treads)return 1.6-.17*(t+1);
      }
    }
    if(f.kind==='quay'&&v>=-30&&v<=5){
      if(v< -14)return 2.6;
      if(v< -12.215)return 1.8+Math.min(4,Math.floor((-v-12.215)/.35))*.2;
      return 1.6;
    }
    if(f.kind==='landing'&&v>=-20&&v<=-8)return platformY(f,ground);
  }
  if(x> -7480&&x< -6550&&z<3700){
    let top=null;
    for(const e of PORT_ACCESS){
      const dx=x-e.x,dz=z-e.z,t=dx*e.tx+dz*e.tz;
      if(Math.abs(t)>e.half+.0001||Math.abs(dz*e.tx-dx*e.tz)>e.r+.0001)continue;
      const h=streetLevel(e,t,ground(x,z));
      if(top===null||top<h)top=h;
    }
    if(top!==null)return top;
  }
  const floor=townFloor(x,z,ground);
  if(floor!==null)return floor;
  const shore=beachSurface(x,z,ground);
  if(shore!==null)return shore;
  const lift=townStreet(x,z),step=townStep(x,z,ground);
  if(step!==null)return Math.max(step,ground(x,z)+lift);
  if(lift)return ground(x,z)+lift;
  for(const m of moles){
    const dx=x-m.x,dz=z-m.z,c=Math.cos(m.yaw),s=Math.sin(m.yaw);
    if(Math.abs(dx*c-dz*s)<=m.len/2&&Math.abs(dx*s+dz*c)<3.4)return 1.39;
  }
  return null;
}

// These activities illustrate circulation. No named vessel is assigned
// to a specific 406 BCE berth. Keep them clear of the navigation lanes.
export const PORT_VESSELS=[
  {port:'zea',type:'trireme',point:[-7019,3830],yaw:.24,sail:'none'},
  {port:'zea',type:'trireme',point:[-6753,3784],yaw:-.38,sail:'furled'},
  {port:'mounichia',type:'trireme',point:[-5936,3790],yaw:.42,sail:'none'},
  {port:'kantharos',type:'trireme',point:[-7595,3312],yaw:-1.86,sail:'none'},
  {port:'kantharos',type:'merchant',point:[-7888,2930],yaw:-.27,sail:'set'},
];
for(const f of stations){
  const {shore:[x,z],yaw,port}=f,c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  if(f.kind==='quay')for(let i=2;i<f.count;i+=5){
    const u=(i+.5-f.count/2)*6;
    PORT_VESSELS.push({port,type:'merchant',point:point(u,29),yaw,sail:'furled',post:point(u,4.27)});
  }
  if(f.kind==='landing'){
    PORT_VESSELS.push({port,type:'boat',point:point(10,31),yaw,sail:'none'},
      {port,type:'boat',point:point(-33,64),yaw:yaw-.46,sail:'set'});
  }
}

// Register only solids, keeping the inclined slips, work lanes and
// exchange walkable. The broadside of a hull blocks wading under the deck.
export function portObstacles(world){
  for(const f of stations){
    const [x,z]=f.shore,c=Math.cos(f.yaw),s=Math.sin(f.yaw);
    const center=(u,v)=>({cx:x+u*c+v*s,cz:z-u*s+v*c});
    const tag='port:'+f.id;
    const box=(u,v,w,d,minY=-2,maxY=9)=>world.addOBB({
      ...center(u,v),halfW:w/2,halfD:d/2,rotY:f.yaw,minY,maxY,tag});
    const column=(u,v,radius)=>world.addCylinder({...center(u,v),radius,minY:-1,maxY:9,tag});
    if(f.kind==='curtain')box(0,0,f.span+.8,f.width,0,55);
    if(f.kind==='gate')for(const side of [-1,1]){
      box(side*(f.span+f.court)/4,0,(f.span-f.court)/2,f.width,0,55);
      box(side*(f.span+f.court)/4,-f.width/2-1.22,6.52,4.32,0,55);
      for(const end of [-1,1])box(side*(f.court+f.gap)/4,end*(f.width+f.length)/4,
        (f.court-f.gap)/2,(f.width-f.length)/2,0,55);
    }
    if(f.kind==='shipsheds'){
      box(0,back-.64,f.span+1,1.22);
      for(let i=0;i<=f.count;i++)for(let j=0;j<=14;j++){
        const u=bay*i-f.span/2,v=back+step*j;
        column(u,v,.335);
      }
    }
    if(f.kind==='quay'){
      box(0,-29.48,f.span,.62);
      for(let j=0;j<=f.count;j++){
        const u=6*j-f.span/2;
        column(u,-14.6,.286);
        box(u,-24.88,.48,9);
        box(u,-20.39,2.66,.43);
        if(j===f.count)continue;
        column(u+3,-14.6,.286);
        if(j%3!==0)box(u+3,-20.54,3.36,.12);
        box(u+3,4.27,.34,.39,-1,2.32);
        if(j%2===1){
          for(const a of [-2,2])for(const b of [-1.5,1.5])column(u+3+a,-4+b,.065);
        }
      }
    }
    if(f.kind==='landing')for(const v of [-18,-16]){
      box(-1,v,8,.58,0,1.38);
      box(-5,v+1.25,.58,3.12,0,1.38);
    }
  }
  beachObstacles(world);
  for(const f of PORT_FEATURES)if(f.kind==='mole'){
    const [cx,cz]=f.pts.at(-1);
    world.addCylinder({cx,cz,radius:5.8,minY:-4,maxY:f.port==='mounichia'?9:2.4,tag:'port:'+f.id});
  }
  for(const m of moles)if(m.port==='mounichia')for(const side of [-2.86,2.86]){
    world.addOBB({cx:m.x+side*Math.sin(m.yaw),cz:m.z+side*Math.cos(m.yaw),rotY:m.yaw,
      halfW:m.len/2,halfD:.47,minY:-3,maxY:2.45,tag:'port:parapet'});
  }
  // Conservative proxies enclose the central part of each variable
  // hull, keeping oars, rigging and mooring lines passable.
  for(const {point:[cx,cz],type,yaw} of PORT_VESSELS){
    const [halfW,halfD]=type==='boat'?[1,3.3]:type==='trireme'?[1.9,16.5]:[2.2,8];
    world.addOBB({cx,cz,rotY:yaw,halfW,halfD,minY:-3,maxY:2.1,tag:'port:'+type});
  }
}
