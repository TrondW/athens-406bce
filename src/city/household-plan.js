// A spatial hypothesis for infill in summer 406. No names, precise deme
// boundaries, occupations or household incomes can be read off the ruins.
// Goods, building use and access tests are described in docs/DAILY_LIFE.md.
import {ANCIENT_ROADS,classifyDeme,roadTrace,roadWidthAt} from './athens_master_plan.js';
import {districtStreets} from './district-streets.js';
import {plotAccess} from './residential-paths.js';
import {kilnPlots} from './kiln-plots.js';
import {streetSegments} from './house-approaches.js';

const workBays=new Set([2,6,7,8]);
const courts=new Set([0,1,4,5,12,14,15,16,17]);
function mix(x,z,salt){
  let h=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(salt,83492791);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}
const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
function nearest(p,items){
  let min=Infinity,best;
  for(const b of items){
    const d=sq(p,b.house??b);
    if(d<min){best=b;min=d}
  }
  return {distance:Math.sqrt(min),id:best?.id};
}
function frontage(h,spec,segments){
  const s=Math.sin(h.rotY),c=Math.cos(h.rotY);
  let best=Infinity,result;
  // Use a real front entrance and the closest point on a polyline,
  // including the final half-width of its carriageway.
  for(const door of spec.frontDoors){
    const a=door.x*h.scaleX,b=(spec.L*.5+(door.zOff||0))*h.scaleZ;
    const x=h.x+c*a+s*b,z=h.z-s*a+c*b;
    for(const seg of segments){
      if(x<seg.minX-90||x>seg.maxX+90||z<seg.minZ-90||z>seg.maxZ+90)continue;
      const t=Math.max(0,Math.min(1,((x-seg.x)*seg.dx+(z-seg.z)*seg.dz)*seg.inv));
      const dx=seg.x+t*seg.dx-x,dz=seg.z+t*seg.dz-z,d=Math.hypot(dx,dz);
      const facing=(s*dx+c*dz)/(d||1);
      const gap=Math.max(0,d-roadWidthAt(seg.road,x,z)/2);
      const penalty=gap+Math.max(0,.75-facing)*12;
      if(penalty>=best)continue;
      best=penalty;
      result={street:seg.road.id,gap,facing,front:[x,z],public:gap<=14&&facing>.18};
    }
  }
  return result??{gap:null,street:null,public:false};
}
function trade(lot,r){
  const {arch,house:h,kiln,access:a,district,waterGap}=lot;
  if(arch===10)return 'shrine';
  if(arch===11)return 'well';
  // Most streets are lined with homes. Shops keep to the wider streets, and
  // one baker serves a good many of them.
  if(h.planned){
    if(arch===13&&r<.13&&waterGap<155)return 'bread';
    if(arch===13&&r<.2)return 'oven';
    if(!workBays.has(arch)||!h.busy&&r>.12||h.busy&&r>.62)return 'home';
    r=(r*7.3)%1;
  }
  if(arch===13){
    if(a.public&&waterGap<155)return 'bread';
    return r<.22?'oven':r<.36?'textiles':'home';
  }
  if(!workBays.has(arch))return 'home';
  // A light craft can be run from a private yard. A produce counter
  // needs passing trade. Fired ceramics follow actual furnace yards.
  if(kiln<42&&arch!==6&&r<.78)return 'pottery';
  const industrial=district==='industrial_district';
  if(industrial&&arch===8&&waterGap<115&&r<.56)return 'smith';
  if(industrial&&(arch===8||arch===2)&&r<.77)return 'stone';
  if(!a.public)return arch===6||arch===7?'home':r<.56?'textiles':'leather';
  const portage=/peiraic|piraeus|acharnian|koile|panathenaic/.test(a.street);
  if(portage&&r<.45)return 'grain';
  // Adjacent pitches sometimes deal in the same commodity. This is
  // a street-scale approximation to the literary "circles" of trade.
  const block=mix(Math.floor(h.x/68),Math.floor(h.z/68),17);
  const roll=r<.58?block:mix(h.x*10,h.z*10,108);
  return ['produce','wine','grain','leather','textiles','retail'][Math.floor(roll*6)];
}

export function householdPlan(placements,specs){
  const segments=streetSegments([...ANCIENT_ROADS,...districtStreets].map(r=>({...r,pts:roadTrace(r)})));
  const lots=placements.flatMap((list,arch)=>list.map(house=>{
    const {x,z,scaleX,scaleZ}=house,spec=specs[arch];
    const area=spec.W*spec.L*scaleX*scaleZ;
    return {id:'lot-'+Math.round(10*x)+'-'+Math.round(10*z),arch,house,spec,
      district:classifyDeme(x,z),area,access:frontage(house,spec,segments),
      activity:null,water:null};
  }));
  // A front can be near a street yet unreachable from it. Rear and side
  // approaches support a household or a private workshop, but cannot
  // supply a public sales counter on the opposite face of the house.
  // Use the placement centre rather than the asymmetric collider centre.
  const doorKey=(x,z)=>x.toFixed(3)+','+z.toFixed(3);
  const fronts=new Set(plotAccess.filter(p=>p.type==='front').map(p=>doorKey(...p.center)));
  for(const {house,access} of lots)
    access.public=access.public&&(house.planned||fronts.has(doorKey(house.x,house.z)));
  const wells=lots.filter(l=>l.arch===11);
  for(const lot of lots){
    const {house:h,arch}=lot;
    lot.waterGap=nearest(h,wells).distance;
    lot.kiln=nearest(h,kilnPlots).distance;
    const roll=seed=>mix(h.x*10,h.z*10,seed);
    lot.role=trade(lot,roll(1));
    if(!courts.has(arch))continue;
    const r=roll(2);
    // One vignette at most, leaving most courts clear for ordinary use.
    // Washing is more likely close to a water source. Farther from shared
    // wells prefer storage. An occasional bucket can indicate a private well.
    if(r<.085){
      const u=roll(3);
      lot.water=u<.23?'pot':u<.49&&lot.waterGap<90?'wash':
        u>.77&&lot.area>=110?'draw':'store';
    }else if(r<.245){
      const jobs=['play','food','weave','bake','worship','weave','food','play'];
      lot.activity=lot.area>126&&roll(4)<.15?'study':jobs[Math.floor(roll(5)*jobs.length)];
    }
  }
  // Give frontages on undersupplied streets a reason to be there.
  // Only use shells capable of serving a customer from the lane.
  for(const [role,range] of [['grain',185],['produce',120]]){
    const shops=lots.filter(l=>l.role===role);
    const bays=lots.filter(l=>l.access.public&&['retail','wine','textiles','leather'].includes(l.role))
      .sort((a,b)=>a.access.gap-b.access.gap);
    for(const l of bays)if(nearest(l.house,shops).distance>range){
      l.role=role;shops.push(l);
    }
  }
  return lots;
}
