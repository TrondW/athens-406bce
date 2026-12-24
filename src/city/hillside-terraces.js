// The contour line runs under the houses. Cut the exposed lengths of
// retaining wall between the solved foundations, stairs and streets.
import {ANCIENT_ROADS} from './athens_master_plan.js';
import {districtStreets} from './district-streets.js';
import {fantasy} from '../data/period.js';
import {streetSegments} from './house-approaches.js';
import {clearDoorsteps} from './threshold-crafts.js';

// Redistribute the run at the turn. The lower edge must stay where
// the terrain solver measured it, beside the original worn landing.
export function turningLanding(n,landing=.36,tread=.31){
  const extra=Math.min(.38,.032*(n-1));
  return {landing:landing+extra,tread:tread-extra/Math.max(1,n-1)};
}

// Same section as the battered faces of buildSteppedTerracePlatformGeo.
// A plumb jamb meets the wall at the sill. Its deeper headstones key
// back into the sloping masonry above the closed timber door.
export const terraceSection={top:.50,bottom:.54,head:-.24,foot:-7.6};

// Signed reductions of the outer coping at steep party walls, in
// metres along the local X axis. Retain the opposite edge and both
// stair landings. Splayed corners pass the windows by the stair cheek.
const returns=new Map([
  ['535,-472','splay'],
  ['-509,-364',-0.19],
  ['-239,-352','splay'],
  ['408,-316',0.15],
  ['-229,-310',-0.5],
  ['-925,-296',0.37],
  ['-20,-255',0.59],
  ['-566,-228',0.09],
  ['-525,-228',-0.24],
  ['107,-203',-0.51],
  ['-259,-198',0.31],
  ['-132,-188',0.21],
  ['-239,-185',-0.43],
  ['-632,-162',-0.09],
  ['380,-157','splay'],
  ['-425,-102',-0.08],
  ['-684,-88',-0.04],
  ['-713,66',0.67],
  ['-320,105',0.19],
  ['-677,165',-0.22],
  ['-834,187',0.46],
  ['-742,228',-0.18],
  ['-731,371','splay'],
  ['-489,436',0.08],
  ['-271,481',0.115],
]);

export function fitTerraceReturns(terraces){
  for(const t of terraces){
    const trim=returns.get(Math.round(t.x)+','+Math.round(t.z));
    if(trim==='splay')t.splay=true;
    else if(trim){
      t.x-=Math.cos(t.rotY)*trim*.5;
      t.z+=Math.sin(t.rotY)*trim*.5;
      t.scaleX-=Math.abs(trim)/1.036;
    }
  }
}

// A platform reaches ninety centimetres past its house. Where a yard wall
// runs that close, the coping would come out through the plaster: set that
// edge back behind the wall. Edges that carry a flight or a door stay.
export function clearTerracesOfWalls(terraces,walls,keep){
  const cells=new Map(),cell=v=>Math.floor(v/16);
  for(const w of walls){
    const c=Math.cos(w.rotY),s=Math.sin(w.rotY),r=w.halfW+12;
    for(let i=cell(w.cx-r);i<=cell(w.cx+r);i++)for(let j=cell(w.cz-r);j<=cell(w.cz+r);j++){const k=i+4096*j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push({...w,c,s})}
  }
  // Of the thousands of flights and doors only those count that can touch this platform.
  const reachOf=q=>Math.max(q.halfW??.8,q.halfD??.8),widest=keep.reduce((r,q)=>Math.max(r,reachOf(q)),0),near=new Map(),STEP=8;
  for(const q of keep){const k=Math.floor((q.cx??q.x)/STEP)+8192*Math.floor((q.cz??q.z)/STEP);if(!near.has(k))near.set(k,[]);near.get(k).push(q)}
  const around=t=>{
    const r=Math.hypot(t.scaleX,t.scaleZ)*.545+Math.SQRT2*(widest+.6)+.1,list=[];
    for(let i=Math.floor((t.x-r)/STEP);i<=Math.floor((t.x+r)/STEP);i++)for(let j=Math.floor((t.z-r)/STEP);j<=Math.floor((t.z+r)/STEP);j++){const l=near.get(i+8192*j);if(l)list.push(...l)}
    return list;
  };
  let n=0;
  for(const t of terraces){
    if(t.splay)continue;
    const doors=around(t);
    const c=Math.cos(t.rotY),s=Math.sin(t.rotY),into=(x,z)=>[(x-t.x)*c-(z-t.z)*s,(x-t.x)*s+(z-t.z)*c];
    for(const w of cells.get(cell(t.x)+4096*cell(t.z))??[]){
      const a=t.scaleX*.54,b=t.scaleZ*.54;
      let poly=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>into(w.cx+i*w.halfW*w.c+j*w.halfD*w.s,w.cz-i*w.halfW*w.s+j*w.halfD*w.c));
      for(const [k,e,lim] of [[0,1,a],[0,-1,a],[1,1,b],[1,-1,b]]){
        const out=[];poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],u=lim-e*p[k],v=lim-e*q[k];
          if(u>=0)out.push(p);if(u*v<0){const f=u/(u-v);out.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])])}});
        poly=out;if(!poly.length)break;
      }
      if(poly.length<3)continue;
      const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
      // Fitted walls touch the edge everywhere. Only a real crossing counts.
      const [k,e,cut]=[[0,1,a-Math.min(...xs)],[0,-1,a+Math.max(...xs)],[1,1,b-Math.min(...zs)],[1,-1,b+Math.max(...zs)]].sort((p,q)=>p[2]-q[2])[0];
      if(cut<.02||cut>.8)continue;
      const mid=k?[0,e*b]:[e*a,0],X=t.x+mid[0]*c+mid[1]*s,Z=t.z-mid[0]*s+mid[1]*c,reach=k?a:b;
      if(doors.some(q=>{const [u,v]=into(q.cx??q.x,q.cz??q.z),r=Math.max(q.halfW??.8,q.halfD??.8);return k?Math.abs(v-e*b)<r+.5&&Math.abs(u)<reach+r:Math.abs(u-e*a)<r+.5&&Math.abs(v)<reach+r}))continue;
      const move=-e*(cut+.02)/2;
      if(k){t.x+=move*s;t.z+=move*c;t.scaleZ-=(cut+.02)/1.08}else{t.x+=move*c;t.z-=move*s;t.scaleX-=(cut+.02)/1.08}
      n++;
    }
    // A corner may key into a wall that runs past it at an angle, but not come
    // out on the other side. The opposite corner stays where it is.
    for(const w of cells.get(cell(t.x)+4096*cell(t.z))??[]){
      const side=(t.x-w.cx)*w.s+(t.z-w.cz)*w.c>0?1:-1;
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const u=i*t.scaleX*.545,v=j*t.scaleZ*.545,x=t.x+u*c+v*s-w.cx,z=t.z-u*s+v*c-w.cz;
        const over=.08-w.halfD-side*(x*w.s+z*w.c);
        if(over<.05||over>.7||Math.abs(x*w.c-z*w.s)>w.halfW+.1)continue;
        if(doors.some(q=>{const [a,b]=into(q.cx??q.x,q.cz??q.z);return Math.hypot(a-u,b-v)<Math.max(q.halfW??.8,q.halfD??.8)+.6}))continue;
        // The wall's normal, towards the terrace's own side, along its two axes.
        const a=Math.min(over,Math.max(0,-i*side*(w.s*c-w.c*s))*over),b=Math.min(over,Math.max(0,-j*side*(w.s*s+w.c*c))*over);
        t.scaleX-=a/1.09;t.scaleZ-=b/1.09;
        t.x-=(i*a*c+j*b*s)/2;t.z-=(j*b*c-i*a*s)/2;n++;
      }
    }
  }
  return n;
}

export function fitCellars(candidates,socles,terraces,stairs,soil){
  const {top,bottom,head,foot}=terraceSection;
  const options=[];
  for(const {support:t,localX,woodHex} of candidates){
    const c=Math.cos(t.rotY),s=Math.sin(t.rotY);
    const face=y=>t.scaleZ*(top+(bottom-top)*(t.y+head-y)/(head-foot));
    for(const along of [localX,localX-.75,localX+.75,localX-1.5,localX+1.5,-localX]){
      if(Math.abs(along)>t.scaleX*.5-1.24)continue;
      const X=t.x+along*c,Z=t.z-along*s;
      const grade=(u,v)=>soil(X+u*c+v*s,Z-u*s+v*c);
      // Follow the batter down to the soil, then set the dressed stone
      // step a single rise above the low edge. Reject steep crossfalls.
      let d=face(t.y-2);
      for(let j=0;j<2;j++)d=face(grade(0,d+.325)+.14);
      let low=Infinity,high=-Infinity;
      for(const u of [-.76,-.38,0,.38,.76])for(const v of [.04,.325]){
        const y=grade(u,d+v);
        low=Math.min(low,y);
        high=Math.max(high,y);
      }
      if(high-low>.16)continue;
      const sill=Math.min(low+.195,(low+high)*.5+.14);
      const scaleY=Math.min(1.06,(t.y-.3-sill)/1.86);
      if(scaleY<.92)continue;
      d=face(sill);
      const x=X+d*s,z=Z+d*c;
      options.push({x:x+.64*s,z:z+.64*c,radius:.84,support:t,
        door:{x,y:sill+1.86*scaleY,z,rotY:t.rotY,scaleY,woodHex}});
    }
  }
  const used=new Set(),doors=[];
  for(const {support,door} of clearDoorsteps(options,socles,terraces,ANCIENT_ROADS,stairs)){
    if(used.has(support))continue;
    used.add(support);
    doors.push(door);
  }
  return doors;
}

// Project a rectangular obstacle onto the wall axis after clipping its
// corners and edges to the strip swept by the wall (or stair flight).
function crossing(b,x,z,c,s,near,far){
  const u=(b.x-x)*c-(b.z-z)*s,v=(b.x-x)*s+(b.z-z)*c;
  const co=b.c*c+b.s*s,si=b.s*c-b.c*s;
  if(v-Math.abs(si)*b.w-Math.abs(co)*b.d>far||
     v+Math.abs(si)*b.w+Math.abs(co)*b.d<near)return;
  let lo=Infinity,hi=-Infinity;
  const record=a=>{lo=Math.min(lo,a);hi=Math.max(hi,a)};
  for(const side of [-1,1]){
    const a=u+side*b.w*co,h=v-side*b.w*si;
    const p=u+side*b.d*si,q=v+side*b.d*co;
    for(const sign of [-1,1]){
      const t=h+sign*b.d*co;
      if(t>=near&&t<=far)record(a+sign*b.d*si);
    }
    for(const edge of [near,far]){
      if(Math.abs(co)>1e-8&&Math.abs(edge-h)<=Math.abs(co)*b.d)record(a+(edge-h)*si/co);
      if(Math.abs(si)>1e-8&&Math.abs(edge-q)<=Math.abs(si)*b.w)record(p-(edge-q)*co/si);
    }
  }
  if(hi>=lo)return [lo,hi];
}

function remaining(blocked,start,end){
  const open=[];
  for(const [a,b] of blocked.sort((a,b)=>a[0]-b[0])){
    if(b<start||a>end)continue;
    if(a>start)open.push([start,a]);
    start=Math.max(start,b);
  }
  if(start<end)open.push([start,end]);
  return open;
}

// Which of the fitted lengths were worth a mason's work: those that hold a bank
// behind them and run up to a house, a stair or the next length, and those that
// hold a high bank even alone. A length on an even slope that touches nothing is
// left out. The plan still keeps its place, so nothing else moves into it.
const HOLDS=.45,HIGH=.80,TIED=1.1;
export function builtContours(walls,flights,solid,soil){
  const G=24,cells=new Map(),none=[];
  for(const b of solid){
    const r=Math.hypot(b.halfW,b.halfD)+TIED+.1,s=Math.sin(b.rotY),c=Math.cos(b.rotY);
    const o=(x,z)=>Math.hypot(Math.max(0,Math.abs((x-b.cx)*c-(z-b.cz)*s)-b.halfW),Math.max(0,Math.abs((x-b.cx)*s+(z-b.cz)*c)-b.halfD))<TIED;
    for(let i=Math.floor((b.cx-r)/G);i<=Math.floor((b.cx+r)/G);i++)for(let j=Math.floor((b.cz-r)/G);j<=Math.floor((b.cz+r)/G);j++){const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)}
  }
  const list=walls.map(w=>{
    const c=Math.cos(w.rotY),s=Math.sin(w.rotY),at=(u,v)=>[w.x+u*c+v*s,w.z-u*s+v*c],h=w.len*.52;
    const bank=[-.35,-.12,.12,.35].reduce((n,t)=>n+soil(...at(t*w.len,-1.3))/4,0)-w.y,ends=[at(-h,0),at(h,0)];
    return {w,bank,ends,tied:ends.some(p=>(cells.get(Math.floor(p[0]/G)+','+Math.floor(p[1]/G))??none).some(o=>o(...p)))};
  });
  let left=list.filter(q=>q.bank>HOLDS);
  for(let n;n!==left.length;){n=left.length;left=left.filter(q=>q.tied||q.bank>HIGH||left.some(o=>o!==q&&Math.abs(o.w.y-q.w.y)<.6&&o.ends.some(a=>q.ends.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<TIED))))}
  const kept=left.map(q=>q.w);
  return {walls:kept,flights:flights.filter(f=>kept.some(w=>Math.abs(w.rotY-f.rotY)<1e-6&&Math.abs((f.x-w.x)*Math.sin(w.rotY)+(f.z-w.z)*Math.cos(w.rotY))<.3&&Math.abs((f.x-w.x)*Math.cos(w.rotY)-(f.z-w.z)*Math.sin(w.rotY))<w.len*.52))};
}

export function fitContours(bases,terraces,stairs,soil){
  const cells=new Map(),cell=v=>Math.floor(v/32);
  function reserve(x,z,angle,w,d){
    const c=Math.cos(angle),s=Math.sin(angle);
    // Include the longest half span and the approach to a stair.
    const dx=Math.abs(c)*w+Math.abs(s)*d+15,dz=Math.abs(s)*w+Math.abs(c)*d+15;
    const b={x,z,c,s,w,d};
    for(let i=cell(x-dx);i<=cell(x+dx);i++)for(let j=cell(z-dz);j<=cell(z+dz);j++){
      const key=i+256*j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(b);
    }
  }
  for(const b of bases)reserve(b.cx,b.cz,b.rotY,b.halfW+.18,b.halfD+.18);
  for(const b of terraces)reserve(b.x,b.z,b.rotY,b.scaleX*.54+.18,b.scaleZ*.54+.18);
  // Leave a step-and-a-half beyond the lower tread for the approach.
  for(const b of stairs)reserve(b.cx+.45*Math.sin(b.rotY),b.cz+.45*Math.cos(b.rotY),
    b.rotY,b.halfW+.31,b.halfD+.83);
  for(const {x,z,dx,dz,radius,road} of streetSegments(fantasy?ANCIENT_ROADS:[...ANCIENT_ROADS,...districtStreets])){
    reserve(x+dx/2,z+dz/2,-Math.atan2(dz,dx),Math.hypot(dx,dz)/2+.68,
      radius+.68+(road.widening?.extra??0)/2);
  }

  const walls=[],flights=[];
  function add(x,y,z,rotY,len,steps){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const nearby=cells.get(cell(x)+256*cell(z))??[];
    const cut=(a,b)=>nearby.map(box=>crossing(box,x,z,c,s,a,b)).filter(Boolean);
    // The upper lip projects two percent past each end of the shaft.
    const runs=remaining(cut(-.48,.58),-.52*len,.52*len);
    // The wall is level and the hill is not. Where the slope rises over its cap
    // only a stub would look out of the ground: it stops where it goes under.
    const holds=u=>soil(x+u*c+.62*s,z-u*s+.62*c)<y+.95-.45&&soil(x+u*c-.5*s,z-u*s-.5*c)<y+.95+.05;
    for(let [a,b] of runs){
      while(b-a>=1.88&&!holds(a))a+=.2;
      while(b-a>=1.88&&!holds(b))b-=.2;
      if(b-a<1.88)continue;
      const t=(a+b)/2;
      walls.push({x:x+t*c,y,z:z-t*s,rotY,len:(b-a)/1.04});
    }
    if(!steps)return;
    for(const [a,b] of remaining(cut(-.48,5.45),-.52*len,.52*len)){
      if(b-a<3.1)continue;
      const t=(a+b)/2;
      const X=x+t*c,Z=z-t*s;
      // Start one step below the wall cap. Both terminal treads need
      // firm footing across the full walking width on a side slope.
      const grade=(u,v)=>soil(X+u*c+v*s,Z-u*s+v*c);
      const foot=[-1,0,1].map(u=>grade(u,4.74));
      const lower=Math.min(...foot),rise=(y+.95-lower)/15;
      if(rise<.105||rise>.21||Math.max(...foot)-lower>rise-.022)continue;
      const top=y+.95-rise;
      let free=true;
      for(let i=0;i<14&&free;i++)for(const u of [-1,0,1]){
        if(grade(u,.54+i*.30)>top-i*rise-.012){free=false;break}
      }
      if(!free)continue;
      flights.push({x:X,y:top,z:Z,rotY,scaleY:rise*14/2.65});
      break;
    }
  }
  return {add,walls,flights};
}
