// Scenic court outside the theatre. Share the three graded paths and
// the actual pitched outline of the oval between the floor and kerbs.
// The stonework and offering table are proposals for this lost precinct.
import * as T from 'three/webgpu';
import {MeshBuilder,lathe,quadOut,triOut} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {mulberry32} from '../core/rng.js';
import {courtPrizes,dedications} from './dionysos-court.js';
import {festivalStalls,supplyTables} from './festival-stalls.js';
import {dionysosTerrace} from './dionysos-plan.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {theatreSeats} from '../city/civic-fixtures.js';

export const festivalPaths=[
  {pts:[[146,130],[124,130],[104,128],[86,125],[78,120],[77,113]],width:4},
  // Keep the theatre spur outside the Archaic temple's north footing.
  {pts:[[112,114],[102,126],[103,146],[104.5,154.15]],width:4},
  {pts:[[116.4,160.77],[122,160.77],[129,162.1]],width:3.05},
  {pts:[[72,142],[88,146],[104,148],[124,146],[144,142]],width:3.6}
];
export const festivalSeats=[
  [64,124,.24],[70,136,.20],[124,124,-.22],[131,138,-.26],
  [91,133,.30],[107,133,-.30],[96.7,151.8,.18],[115,150,-.18],
  [127,118,-.52],[131.5,134,.10],
];
export const festivalJars=[
  [61.5,122.5],[62.8,121.8],[67.5,136.5],[73.5,150.5],
  [126.5,122.2],[127.8,123.4],[133.5,136.8],[139.5,150.2],
  [93.8,130.05],[104.2,126.5],[101.2,146.5],[107.8,146.2],
  [72.5,117.83],[116.2,118.75],
];
export const courtOval={x:99,z:136,rx:14.2,rz:11.4,sides:40};
export function courtRim(a){
  return 1+.035*Math.sin(3*a+.6)+.022*Math.cos(5*a-.4);
}

// Split the low sill at gateways, canopy posts, cart bays and steps.
// Carry the same spacing round the storage jars and their companions.
const bays=[
  ...courtPrizes.map(([x,z])=>[x,z,1.18]),
  ...dedications.map(([x,z])=>[x,z,1.22]),
  ...festivalJars.flatMap(([x,z])=>[[x,z,.5],[x+.85,z+.45,.31]]),
  ...festivalSeats.map(([x,z])=>[x,z,1.36]),
  ...theatreSeats.map(({x,z})=>[x,z,1.36]),
  ...festivalStalls.map(({x,z})=>[x,z,2.38]),
  ...supplyTables.map(({x,z})=>[x,z,1.41]),
  [107.6,143.8,.66],[109.05,141.7,1.42],
  [83.75,139.79,1.61],[111.14,148,1.61],[92,148,1.93],[144,132,1.95],
  // Leave breaks beside the trader's produce, grain and street pottery.
  [73.15,140,.85],[78.4,141.1,1.04],[139.93,127.96,1.13],
  [83.5,143,.29],[107,152,.77],
  // South aisle, and the two pairs of posts on the eastern arbour.
  [117.3,148.95,1.12],[119.4,144.8,.41],
  [122.91,148.94,.61],[128.91,147.06,.61],
];
// Stop the kerb before the solid fill of the stage. Keep the long
// paving ribbons under the wall so the sloping courts meet the stone.
const {enu:[stageX,stageZ],bearingDeg}=MONUMENTS_406BCE.theatre_dionysus;
const stageYaw=bearingToRotY(bearingDeg),cs=Math.cos(stageYaw),sn=Math.sin(stageYaw);
function clear(x,z,path){
  const u=(x-stageX)*cs-(z-stageZ)*sn,v=(x-stageX)*sn+(z-stageZ)*cs;
  const {half,front,rear}=dionysosTerrace;
  if(Math.abs(u)<half+.51&&v>front-.51&&v<rear+.51)return false;
  const {x:cx,z:cz,rx,rz}=courtOval;
  const dx=(x-cx)/rx,dz=(z-cz)/rz;
  if(path&&Math.hypot(dx,dz)<courtRim(Math.atan2(dz,dx))+.045)return false;
  for(const other of festivalPaths)if(other!==path&&
      distToPolylineWithTangent(x,z,other.pts).dist<other.width/2+.56)return false;
  return !bays.some(([u,v,r])=>(u-x)**2+(v-z)**2<(r+.26)**2);
}

export function courtKerbs(ground){
  const m=new MeshBuilder(),colours=[],rand=mulberry32(406286);
  function tint(tone){
    while(colours.length<m.count*3)colours.push(tone,tone*.988,tone*.952);
  }
  // One pair of mitres per change of direction. Adjacent stones
  // share the same slope at their ends, even on the downhill side.
  function run(pts,loop,offset,hw,path){
    const n=pts.length;
    const normals=pts.map(([x,z],i)=>{
      const [u,v]=pts[(i+1)%n],r=Math.hypot(u-x,v-z);
      return [(z-v)/r,(u-x)/r];
    });
    const sections=pts.map(([x,z],i)=>{
      const [px,pz]=normals[!loop&&i===0?0:(i+n-1)%n];
      const [qx,qz]=normals[!loop&&i===n-1?n-2:i];
      const k=1/(1+px*qx+pz*qz),nx=(px+qx)*k,nz=(pz+qz)*k;
      return [x+nx*offset,z+nz*offset,nx,nz];
    });
    for(let i=0;i<(loop?n:n-1);i++){
      const a=sections[i],b=sections[(i+1)%n];
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      // Use shorter stones on the runs beside the cut-off pathways.
      // Leave the mitres around the oval on the longer module.
      const count=Math.max(1,Math.round(len/(loop?1.27:1.04)));
      const section=t=>{
        const x=a[0]+t*dx,z=a[1]+t*dz;
        const nx=a[2]+t*(b[2]-a[2]),nz=a[3]+t*(b[3]-a[3]);
        const h=ground(x,z)+(loop?.137:.106);
        return [[-hw,-.46],[-hw,-.013],[.013-hw,0],[hw-.013,0],[hw,-.013],[hw,-.46]]
          .map(([w,y])=>[x+nx*w,h+y,z+nz*w]);
      };
      for(let j=0;j<count;j++){
        if(![0,.25,.5,.75,1].every(v=>clear(a[0]+dx*(j+v)/count,a[1]+dz*(j+v)/count,path)))continue;
        const l=section(j/count+.003/len),r=section((j+1)/count-.003/len);
        const tone=.82+.21*rand();
        for(let k=0;k<5;k++){
          m.quadP(l[k],l[k+1],r[k+1],r[k]);
          tint(k===2?tone:tone*(k===1||k===3?.89:.72));
        }
        for(const [points,sign] of [[l,-1],[r,1]]){
          const dir=[sign*dx,0,sign*dz],p=points;
          quadOut(m,p[0],p[1],p[4],p[5],dir);
          triOut(m,p[1],p[2],p[4],dir);
          triOut(m,p[2],p[3],p[4],dir);
          tint(.59*tone);
        }
      }
    }
  }
  for(const path of festivalPaths)for(const side of [-1,1])
    run(path.pts,false,side*(path.width/2+.22),.18,path);
  const {x,z,rx,rz,sides}=courtOval;
  const rim=Array.from({length:sides},(_,i)=>{
    const a=i*2*Math.PI/sides,r=courtRim(a);
    return [x+rx*Math.cos(a)*r,z+rz*Math.sin(a)*r];
  });
  run(rim,true,-.18,.231);
  const g=m.geometry();
  ensureStoneUV(g);
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  return g;
}

// Keep at least 50 mm of the top step exposed on the uphill edge.
export function altarSeatY(ground){
  const {x,z}=courtOval;
  let y=ground(x,z);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    y=Math.max(y,ground(x+1.56*Math.sin(a),z+1.56*Math.cos(a))-.19);
  }
  return y;
}

// A broad buried plinth retains the fitted top step below the altar.
// The upper drum, projecting lip and open spun bowl meet at their feet.
export function festivalAltar(){
  const step=new MeshBuilder(),drum=new MeshBuilder(),bowl=new MeshBuilder();
  lathe(step,[[1.56,-.68],[1.56,.153],[1.55,.179],[1.485,.192],
    [1.485,.225],[1.469,.24]],48,{capTop:true});
  lathe(drum,[[.812,.24],[.812,.303],[.8,.319],[.774,.319],
    [.774,.35],[.75,.363],[.75,.397],[.718,.397],[.689,1.012],
    [.715,1.031],[.717,1.064],[.766,1.068],[.775,1.095],[.842,1.133],
    [.852,1.142],[.852,1.211],[.843,1.22]],48,{capTop:true,capBottom:true});
  lathe(bowl,[[.195,1.22],[.196,1.237],[.189,1.243],[.151,1.247],
    [.156,1.263],[.224,1.275],[.29,1.309],[.345,1.352],[.386,1.406],
    [.401,1.447],[.421,1.451],[.425,1.462],[.42,1.473],[.404,1.475],
    [.39,1.468],[.376,1.423],[.338,1.372],[.284,1.328],
    [.22,1.296],[.143,1.281],[.061,1.281],[.043,1.29],[.027,1.311],[.008,1.32]],
    40,{capTop:true,capBottom:true});
  return [step,drum,bowl].map(m=>{
    const g=m.geometry();
    ensureStoneUV(g);
    return g;
  });
}
