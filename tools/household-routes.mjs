import {approachPath,eastBankWalk} from './bridge-approaches.mjs';
// Offline access distances for the atlas. Keep individual landings in the
// network: a house with two doors is never a cut-through for its neighbours.
import {pathToFileURL} from 'node:url';
import * as routes from '../src/city/residential-paths.js';
import {ANCIENT_ROADS,roadTrace,roadWidthAt,DIPYLON,dipylonLane} from '../src/city/athens_master_plan.js';
import {districtStreets,industrialApproaches} from '../src/city/district-streets.js';
import {quarterApproaches} from '../src/city/agora-layout.js';
import {hillApproaches} from '../src/city/hill-sites.js';
import {zApproaches} from '../src/city/kerameikos-z.js';
import {curtainBases} from '../src/city/wall-margin.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {crossesFootprint} from '../pipeline/narrow-passages.mjs';
import {accessBases} from '../src/city/access-doors.js';
import {kilnFootprints} from '../src/city/kiln-plots.js';
import {burialFootprints} from '../src/city/kerameikos-plots.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';
import {routeDistances,walkerRadius} from '../src/city/access-paths.js';
import {slopeWalks} from '../src/city/peripatos-route.js';

export const serviceGroups=[
  ['well'],['shrine'],['grain'],['bread','produce'],['pottery','stone','smith','leather','textiles'],
];

// House keys use the same rounding as the generated landing register.
// The extra resolution in graph keys only removes floating point noise.
const plotKey=([x,z])=>Math.round(x*1000)+','+Math.round(z*1000);
const graphKey=(x,z)=>Math.round(x*1e6)+','+Math.round(z*1e6);
const eps=1e-8;

function section([x,z],[u,v],road){
  const dx=u-x,dz=v-z;
  return {x,z,dx,dz,road,length2:dx*dx+dz*dz,marks:[0,1],
    west:Math.min(x,u),east:Math.max(x,u),north:Math.min(z,v),south:Math.max(z,v)};
}
function project(s,x,z){
  return ((x-s.x)*s.dx+(z-s.z)*s.dz)/s.length2;
}
function mark(s,t){
  if(t>eps&&t<1-eps)s.marks.push(t);
}

// Includes T junctions and partially overlapping collinear segments.
function cross(a,b){
  const det=a.dx*b.dz-a.dz*b.dx,x=b.x-a.x,z=b.z-a.z;
  if(Math.abs(det)<eps){
    if(Math.abs(x*a.dz-z*a.dx)>eps)return;
    mark(a,project(a,b.x,b.z));mark(a,project(a,b.x+b.dx,b.z+b.dz));
    mark(b,project(b,a.x,a.z));mark(b,project(b,a.x+a.dx,a.z+a.dz));
    return;
  }
  const t=(x*b.dz-z*b.dx)/det,u=(x*a.dz-z*a.dx)/det;
  if(t< -eps||t>1+eps||u< -eps||u>1+eps)return;
  mark(a,t);mark(b,u);
}

function splitCrossings(sections){
  sections.sort((a,b)=>a.west-b.west);
  const active=[];
  for(const a of sections){
    let n=0;
    for(const b of active){
      if(b.east<a.west-eps)continue;
      active[n++]=b;
      if(b.south<a.north-eps||b.north>a.south+eps)continue;
      cross(a,b);
    }
    active.length=n;
    active.push(a);
  }
}

// Test each line against the actual yawed footprint, including thin
// returns between sampled vertices. The broad phase is a conservative
// rectangle. Re-use the landing audit's rounded capsule at corners.
function obstacleCheck(boxes){
  const cells=new Map(),cell=v=>Math.floor(v/16);
  for(const {cx,cz,rotY=0,halfW,halfD} of boxes){
    const c=Math.cos(rotY),s=Math.sin(rotY),b={cx,cz,c,s,halfW,halfD,rotY};
    const w=Math.abs(c)*halfW+Math.abs(s)*halfD+walkerRadius;
    const d=Math.abs(s)*halfW+Math.abs(c)*halfD+walkerRadius;
    for(let i=cell(cx-w);i<=cell(cx+w);i++)for(let j=cell(cz-d);j<=cell(cz+d);j++){
      const key=i*1048576+j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(b);
    }
  }
  return (x,z,u,v)=>{
    const dx=(u-x)/2,dz=(v-z)/2;
    const x1=cell(Math.max(x,u)),z1=cell(Math.max(z,v));
    for(let i=cell(Math.min(x,u));i<=x1;i++)for(let j=cell(Math.min(z,v));j<=z1;j++){
      const nearby=cells.get(i*1048576+j);
      if(!nearby)continue;
      for(const b of nearby){
        const c=b.c,s=b.s,w=b.halfW+walkerRadius,d=b.halfD+walkerRadius;
        const a=x+dx-b.cx,r=z+dz-b.cz;
        const p=a*c-r*s,q=a*s+r*c,m=dx*c-dz*s,n=dx*s+dz*c;
        if(Math.abs(p)>w+Math.abs(m)||Math.abs(q)>d+Math.abs(n))continue;
        if(Math.abs(p*n-q*m)<=Math.abs(n)*w+Math.abs(m)*d&&crossesFootprint(x,z,u,v,b))return true;
      }
    }
    return false;
  };
}

function walkingGraph(network){
  const {streets,directPoints,extra=[],obstacles=[]}=network;
  const residentialPaths=network.turnAtBridges?eastBankWalk(network.residentialPaths):network.residentialPaths;
  const sections=[],outgoing=new Set(),roadSections=[];
  function append(path,road){
    const {pts}=network.turnAtBridges?approachPath(path):path;
    for(let i=1;i<pts.length;i++){
      const s=section(pts[i-1],pts[i],road);
      if(s.length2<eps*eps)continue;
      sections.push(s);
      if(road)roadSections.push(s);
      else outgoing.add(graphKey(...pts[i-1]));
    }
  }
  for(const road of streets)append(road,road);
  for(const path of residentialPaths)append(path,null);
  for(const path of extra)append(path,false);

  // The route raster terminates at a street EDGE. Split the receiving
  // centreline at the exact projection and pay for the transverse walk.
  // There is no radius search for another plot or neighbouring lane.
  function join(p,own){
    const [x,z]=p,nearest=new Map();
    for(const s of roadSections){
      if(s.road===own)continue;
      const t=Math.max(0,Math.min(1,project(s,x,z)));
      const u=s.x+t*s.dx,v=s.z+t*s.dz,d2=(x-u)**2+(z-v)**2;
      if(d2>(roadWidthAt(s.road,x,z)/2)**2+eps||d2>=(nearest.get(s.road)?.d2??Infinity))continue;
      nearest.set(s.road,{s,t,u,v,d2});
    }
    for(const {s,t,u,v,d2} of nearest.values()){
      mark(s,t);
      if(d2>eps*eps)sections.push(section(p,[u,v],false));
    }
  }
  const ends=new Map();
  for(const {pts} of residentialPaths){
    const p=pts.at(-1);
    ends.set(graphKey(...p),p);
  }
  for(const p of directPoints)ends.set(graphKey(...p),p);
  for(const [key,p] of ends)if(!outgoing.has(key))join(p);
  for(const path of [...streets,...extra]){
    join(path.pts[0],path);join(path.pts.at(-1),path);
  }
  splitCrossings(sections);

  const blocked=obstacleCheck(obstacles),nodes=new Map(),edges=[];
  function node(x,z){
    const key=graphKey(x,z);
    if(!nodes.has(key)){nodes.set(key,edges.length);edges.push([])}
    return nodes.get(key);
  }
  for(const s of sections){
    let x=s.x,z=s.z,a=node(x,z);
    if(s.marks.length>2)s.marks.sort((a,b)=>a-b);
    for(let j=1;j<s.marks.length;j++){
      const t=s.marks[j],u=s.x+t*s.dx,v=s.z+t*s.dz,b=node(u,v);
      if(a===b)continue;
      if(!blocked(x,z,u,v)){
        const d=Math.hypot(x-u,z-v);
        edges[a].push(b,d);edges[b].push(a,d);
      }
      x=u;z=v;a=b;
    }
  }
  return {nodes,edges};
}

// One multi-source Dijkstra per class of destination. Break equal costs by
// parcel index, so source order and segment traversal order cannot bias ties.
function closest(edges,entrances,lots,roles,store){
  const onward=store?new Int32Array(edges.length).fill(-1):null;
  const dist=new Float64Array(edges.length).fill(Infinity);
  const owner=new Int32Array(edges.length).fill(-1),heap=[];
  const before=(a,b)=>a.cost<b.cost||(a.cost===b.cost&&a.id<b.id);
  function put(n,id,cost,next=-1){
    if(cost>dist[n]||cost===dist[n]&&id>=owner[n])return;
    dist[n]=cost;owner[n]=id;
    if(onward)onward[n]=next;
    const item={n,id,cost};
    let i=heap.length;
    while(i){
      const p=(i-1)>>1;
      if(!before(item,heap[p]))break;
      heap[i]=heap[p];i=p;
    }
    heap[i]=item;
  }
  for(let i=0;i<lots.length;i++)if(roles.includes(lots[i].role))
    for(const n of entrances[i])put(n,i,0);
  while(heap.length){
    const {n,id,cost}=heap[0],last=heap.pop();
    if(heap.length){
      let i=0;
      while(i*2+1<heap.length){
        let p=i*2+1;
        if(p+1<heap.length&&before(heap[p+1],heap[p]))p++;
        if(!before(heap[p],last))break;
        heap[i]=heap[p];i=p;
      }
      heap[i]=last;
    }
    if(cost!==dist[n]||id!==owner[n])continue;
    const adj=edges[n];
    for(let j=0;j<adj.length;j+=2)put(adj[j],id,cost+adj[j+1],n);
  }
  if(store)store.onward.push(Array.from(onward));
  const starts=[];
  if(store)store.starts.push(starts);
  return entrances.map(options=>{
    let chosen=-1,best=Infinity,entry=-1;
    for(const n of options)if(dist[n]<best||dist[n]===best&&owner[n]<chosen){
      chosen=owner[n];best=dist[n];entry=n;
    }
    if(store)starts.push(entry);
    return [chosen,chosen<0?null:Math.round(best)];
  });
}

export function routesOnNetwork(lots,network,store){
  const {residentialPaths,routedCenters,directCenters,directPoints,routeLengths,directLengths}=network;
  if(residentialPaths.length!==routedCenters.length||directPoints.length!==directCenters.length)
    throw Error('Misaligned household access register');
  if(routeLengths||directLengths){
    if(routeLengths?.length!==routedCenters.length||directLengths?.length!==directCenters.length)
      throw Error('Misaligned household distances');
    const lengths=routeDistances([...residentialPaths,...directPoints.map(p=>({pts:[p]}))]);
    if([...routeLengths,...directLengths].some((d,i)=>d!==lengths[i]))
      throw Error('Stale household path distances');
  }
  const {nodes,edges}=walkingGraph(network);
  const landings=new Map();
  function attach(p,center){
    const n=nodes.get(graphKey(...p)),k=plotKey(center);
    if(n===undefined||!edges[n].length)return;
    if(!landings.has(k))landings.set(k,[]);
    landings.get(k).push(n);
  }
  residentialPaths.forEach(({pts},i)=>attach(pts[0],routedCenters[i]));
  directPoints.forEach((p,i)=>attach(p,directCenters[i]));
  const entrances=lots.map(({house})=>landings.get(plotKey([house.x,house.z]))??[]);
  if(store){
    store.points=Array.from(nodes.keys(),k=>k.split(',').map(v=>Number(v)/1e6));
    store.starts=[];store.onward=[];
  }
  const tables=serviceGroups.map(roles=>closest(edges,entrances,lots,roles,store));
  // Retain the earlier five-category comparison for continuity. Atlas
  // shoppers also need to distinguish produce from an actual bread seller.
  if(store)store.goods=[['bread'],['produce']].map(roles=>
    closest(edges,entrances,lots,roles,store));
  return lots.map((_,i)=>tables.map(table=>table[i]));
}

// Preserve the nominal street ribbon to attach landings on either side.
// The central pier severs its centreline, with a walking file on each side.
function dipylonPassages(){
  return [-1,1].map(sign=>({pts:[6,10,14,18,22,26,30].map(d=>
    DIPYLON.point(sign*dipylonLane(d,0),d-DIPYLON.distance))}));
}
function cityStreets(){
  return [...ANCIENT_ROADS,...districtStreets].map(road=>({...road,pts:roadTrace(road)}));
}
function cityObstacles(lots,layout){
  const world=new AthensCollisionWorld();
  world.populateFortificationWalls();
  // Reserve the stationary pack animal's loading bay even in an empty
  // architecture view. A route through the panniers fails with traffic on.
  world.populateMonumentsAndProps({animals:true});
  world.populateStreetObstacles();
  // Errands are run by day, when the gates stand open.
  const fixed=new Set([...world.grid.values()].flat().filter(b=>!b.isPassable?.()));
  const houses=layout.houseColliders??lots.filter(l=>l.spec).map(({house:h,spec})=>({
    cx:h.x,cz:h.z,rotY:h.rotY,halfW:h.scaleX*spec.W/2,halfD:h.scaleZ*spec.L/2}));
  return [
    ...curtainBases(),...kilnFootprints(),...burialFootprints(),...accessBases(),
    ...houses,...houses.flatMap(b=>b.fixtures??[]),
    ...(layout.siteBases??[]),...(layout.yardBases??[]),...(layout.stairBases??[]),...(layout.hillsideBases??[]),
    ...(layout.basementSpots??[]).map(b=>({cx:b.x,cz:b.z,halfW:b.scaleX*.518,halfD:b.scaleZ*.518,rotY:b.rotY})),
    ...HERO_ENTERABLE_BUILDINGS.map(b=>({cx:b.x,cz:b.z,halfW:b.w/2,halfD:b.d/2,rotY:b.rotY})),
    ...[...fixed].map(b=>b.kind==='cyl'?{cx:b.cx,cz:b.cz,halfW:b.radius,halfD:b.radius,rotY:0}:
      {cx:b.cx,cz:b.cz,halfW:b.halfW,halfD:b.halfD,rotY:Math.atan2(b.sinR,b.cosR)}),
  ];
}
// This function is also serialized into the standalone atlas.
export function servicePath(store,i,k){
  const pts=[];
  for(let n=store.starts[k][i];n>=0;n=store.onward[k][n]){
    if(!store.points[n]||pts.length>=store.points.length)throw Error('Broken service path');
    pts.push(store.points[n]);
  }
  return pts;
}

// The street axis crosses the barrow, wares and restored house corners.
// Use only the last slope-walk segment, where the built landing meets
// the lower ring at grade. Do not join the two terraces farther west.
// These are walking controls around the market, not ancient street ties.
export const tripodsMarketWalk={
  pts:[...slopeWalks.find(s=>s.upper).pts.slice(-2),[223.5,51.75],
    [225,53],[230.25,50.5],[231.25,51.5],[232.5,53.75]],
};

export function serviceRoutes(lots,layout={},store){
  return routesOnNetwork(lots,{...routes,turnAtBridges:true,streets:cityStreets(),obstacles:cityObstacles(lots,layout),
    extra:[tripodsMarketWalk,...dipylonPassages(),...zApproaches,...quarterApproaches,...industrialApproaches,...hillApproaches]},store);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {cityLayout}=await import('../pipeline/residential-paths.mjs');
  const {prepareNeighborhoodPlan}=await import('../src/city/athens_neighborhoods.js');
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan(),{lots}=layout;
  const result=serviceRoutes(lots,layout);
  const plots=new Set([...routes.routedCenters,...routes.directCenters].map(plotKey));
  const measures=serviceGroups.map((roles,k)=>{
    const entries=result.map(t=>t[k]).filter(([j])=>j>=0);
    const lengths=entries.map(([,d])=>d).sort((a,b)=>a-b);
    const percentile=p=>lengths[Math.ceil(p*lengths.length)-1]??null;
    return {roles,destinations:new Set(entries.map(([j])=>j)).size,
      reachable:lengths.length,medianM:percentile(.5),p95M:percentile(.95),maximumM:percentile(1)};
  });
  console.log(JSON.stringify({lots:lots.length,accessPlots:plots.size,
    anyService:result.filter(t=>t.some(([j])=>j>=0)).length,
    everyService:result.filter(t=>t.every(([j])=>j>=0)).length,measures},null,2));
}
