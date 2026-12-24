// Local fitting of Thompson 1959 pls. 16–17 and Ficuciello 2008, §§2.27–28,
// 2.59–62. Coordinates are hypotheses, including every intermediate bend.
// Keep current routes separate from the old sequential seed reservations.
import {areopagusPass,southFoot} from '../world/way-grading.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {peiraicStreets,formerPeiraic} from './peiraic-street.js';
import {cityPlan,oldPlan} from './city-plan.js';

const hall=MONUMENTS_406BCE.south_stoa_i;
export const blockYaw=-hall.bearingDeg*Math.PI/180;
const c=Math.cos(blockYaw),s=Math.sin(blockYaw);
export function stoaFrame(u,v){
  return [hall.enu[0]+u*c+v*s,hall.enu[1]-u*s+v*c];
}
const junction=[-388,-284],east=stoaFrame(2.5,13),west=stoaFrame(-22.5,13);
const crossing=[-201,-257.5],fork=[-525,-35],pass=[-353,98];
const fitted=[
  {id:'south_road',name:'South Road',width:6,pts:[
    junction,[-366,-284],stoaFrame(-45,13),west,east,stoaFrame(38,13),[-253,-263],[-236,-258.5],[-221.8,-258],crossing]},
  {id:'stoa_return',name:'West end of South Stoa I',width:3.25,
    pts:[stoaFrame(-45,13),stoaFrame(-45,-8),[-350,-319],[-347,-342]]},
  {id:'areopagus_east',name:'East lane',width:3,foot:true,
    pts:[east,stoaFrame(2.5,40),[-312,-220]]},
  {id:'areopagus_west',name:'West lane',width:3,foot:true,
    pts:[west,stoaFrame(-22.5,40),[-346.5,-220]]},
  {id:'apollodorou',name:'North foot of the Areopagus',width:3.7,
    pts:[junction,[-378,-267],[-371,-248],[-365,-220]]},
  {id:'aqueduct_road',name:'North of the Eleusinion',width:5.2,
    pts:[crossing,[-174,-267],[-152,-288],[-137,-312],[-127,-329.3414634146341]]},
  {id:'areopagus_road',name:'Areopagus Street',width:4,
    pts:[junction,[-388,-264],[-392,-251],[-407,-224],[-432,-183],[-474,-114],[-509,-64],fork]},
  {id:'stenopos',name:'Kollytos valley',width:3.8,
    pts:[fork,[-494,-11],[-466,16],[-427,60],[-395,82],pass]},
  {id:'koile_approach',name:'Koile approach',width:4.4,
    pts:[pass,[-404,112],[-490,121],[-565,120]]},
  {id:'south_slope',name:'Southern foot of the Acropolis',width:4.1,
    pts:[pass,[-311,99],[-262,93],...southFoot]},
  {id:'areopagus_pass',name:'Pass west of the Acropolis',width:2.7,foot:true,
    pts:[pass,[-321,69],...areopagusPass]},
  {id:'southern_fork',name:'Road towards the southern quarter',width:3.7,
    pts:[pass,[-329,115],[-300,144],[-260,198],[-235,249],[-235,315]]},
];
const surveyed=[...fitted,...peiraicStreets].map(r=>({style:'lane',...r}));
// The laid-out quarters come last, so the older streets keep their order.
const planned=cityPlan().streets.map(s=>({style:'lane',planned:true,id:s.id,name:s.name??'Side street',width:s.width,basis:s.basis,pts:s.pts}));
export const districtStreets=[...surveyed,...planned];

// Exact separating axes of a rectangular street section and a rotated lot.
// The adjoining rectangles meet at each bend. Margins also protect the joins.
const sections=(oldPlan?[...fitted,formerPeiraic]:surveyed).flatMap(({pts,width})=>pts.slice(1).map(([x,z],i)=>{
  const [u,v]=pts[i],h=Math.hypot(x-u,z-v);
  return {x:(u+x)/2,z:(v+z)/2,dx:(x-u)/h,dz:(z-v)/h,l:h/2,r:width/2};
}));
export function reservesDistrict(x,z,yaw,w,d){
  if(x< -975||x> -95||z< -520||z>345)return false;
  const a=Math.cos(yaw),b=Math.sin(yaw);
  const u=(x-hall.enu[0])*c-(z-hall.enu[1])*s,v=(x-hall.enu[0])*s+(z-hall.enu[1])*c;
  const m=Math.abs(a*c+b*s),n=Math.abs(a*s-b*c);
  if(Math.abs(u+10)<12.5+w*m+d*n && Math.abs(v-28.75)<13+w*n+d*m)return true;
  // Allow for battered terrace edges, projecting roofs and access stairs.
  const slope=z>0&&z<110;
  w+=slope?1.7:1.45;d+=slope?3.25:2.35;
  for(const t of sections){
    const X=x-t.x,Z=z-t.z;
    if(Math.abs(X)>t.l+22||Math.abs(Z)>t.l+22)continue;
    const along=X*t.dx+Z*t.dz,across=Z*t.dx-X*t.dz;
    const p=Math.abs(t.dx*a-t.dz*b),q=Math.abs(t.dx*b+t.dz*a);
    if(Math.abs(across)>t.r+w*q+d*p||Math.abs(along)>t.l+w*p+d*q)continue;
    if(Math.abs(X*a-Z*b)>w+t.l*p+t.r*q||Math.abs(X*b+Z*a)>d+t.l*q+t.r*p)continue;
    return true;
  }
  return false;
}

// Foot-worn approaches from the street bend, ending just beyond the
// lowest tread. Their branching and eastern limit are conjectural.
const firstTurn=[-470.6,-211.2],secondTurn=[-468.6,-211.4];
export const industrialApproaches=[
  {width:1.64,pts:[[-477,-211],firstTurn,secondTurn,[-465,-211.72],[-463.564,-210.948]]},
  {width:1.16,pts:[firstTurn,[-470.413,-210.249]]},
  {width:1.26,pts:[secondTurn,[-468.96,-209.04],[-468.63,-207.14]]},
];
