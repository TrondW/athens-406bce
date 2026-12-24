// Rebuild inferred pedestrian wear in the *currently fitted* neighbourhoods.
// Distances, clearances and gradients are modelling choices, not survey data.
import {routeDistances,startOnLanding,walkerRadius,pinchMask} from '../src/city/access-paths.js';
import {accessBases,joinAccessDoors} from '../src/city/access-doors.js';
import {proposeEntries} from './side-entries.mjs';
import {refineCentrelines} from './walking-clearance.mjs';
import {clearanceLinks,northBankReserve} from './clearance-links.mjs';
import {facingAprons,apronReserves} from './facing-aprons.mjs';
import {narrowPassages} from './narrow-passages.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,CIVIC_EXCLUSIONS,ANCIENT_STREAMS,THEMISTOCLEAN_WALL_RING,
  isInsideThemistocleanWall,roadTrace,roadWidthAt,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {districtStreets} from '../src/city/district-streets.js';
import {curtainBases} from '../src/city/wall-margin.js';
import {burialFootprints} from '../src/city/kerameikos-plots.js';
import {kilnFootprints} from '../src/city/kiln-plots.js';
import {openDrain} from '../src/world/agora-drain.js';

import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';

export const streets=[...ANCIENT_ROADS.map(r=>({...r,pts:roadTrace(r)})),...districtStreets];

export async function cityLayout(includeEntries=true){
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const {lots,archetypes,landings,houseColliders,basementSpots,stairBases,hillsideBases,yardBases,siteBases=[]}=prepareNeighborhoodPlan();
  const world=new AthensCollisionWorld();
  world.populateFortificationWalls();
  world.populateMonumentsAndProps({animals:false});
  world.populateStreetObstacles();
  const fixed=new Set([...world.grid.values()].flat());
  const posts=[...fixed].map(b=>b.kind==='cyl'
    ?{cx:b.cx,cz:b.cz,halfW:b.radius,halfD:b.radius,rotY:0}
    :{...b,rotY:Math.atan2(b.sinR,b.cosR)});
  const controllers=new Set([...houseColliders,...houseColliders.flatMap(b=>b.fixtures??[]),...siteBases,...posts]);
  const obstacles=[
    ...houseColliders,...houseColliders.flatMap(b=>b.fixtures??[]),
    ...basementSpots.map(b=>({cx:b.x,cz:b.z,halfW:b.scaleX*.518,halfD:b.scaleZ*.518,rotY:b.rotY})),
    ...stairBases,...hillsideBases,...yardBases,...siteBases,
    ...curtainBases(),...burialFootprints(),...kilnFootprints(),
    ...posts,
    ...HERO_ENTERABLE_BUILDINGS.map(b=>({cx:b.x,cz:b.z,halfW:b.w/2,halfD:b.d/2,rotY:b.rotY})),
    // Leave the fitted block's stair landings clear.
    {cx:-315,cz:-264,halfW:20,halfD:20,rotY:0},
  ];
  if(includeEntries)return {controllers,obstacles:obstacles.concat(accessBases(),northBankReserve(streets)),landings:joinAccessDoors(landings)};
  return {controllers,obstacles,landings,lots,archetypes,houseColliders,basementSpots};
}

// Indexed heap allows a route to shorten another pending branch without
// keeping a second copy in the queue.
function queue(cost){
  const position=new Int32Array(cost.length),heap=new Int32Array(cost.length+1);
  let n=0;
  const set=(i,id)=>{heap[i]=id;position[id]=i};
  return {
    lower(id,value){
      cost[id]=value;
      let i=position[id]||++n;
      while(i>1&&cost[heap[i>>1]]>value){set(i,heap[i>>1]);i>>=1}
      set(i,id);
    },
    pop(){
      if(!n)return -1;
      const first=heap[1],last=heap[n--];
      position[first]=0;
      if(n){
        let i=1;
        while(2*i<=n){
          let j=2*i;
          if(j<n&&cost[heap[j+1]]<cost[heap[j]])j++;
          if(cost[last]<=cost[heap[j]])break;
          set(i,heap[j]);i=j;
        }
        set(i,last);
      }
      return first;
    },
  };
}

const step=.25, gradeLimit=.46;
const ground=(x,z)=>atticaGround(x,z,heightAt);
const bounds=THEMISTOCLEAN_WALL_RING;
const east=bounds.map(v=>v[0]),south=bounds.map(v=>v[1]);
const left=Math.floor(Math.min(...east))-2,top=Math.floor(Math.min(...south))-2;
const cols=1+(Math.ceil(Math.max(...east))+2-left)/step;
const rows=1+(Math.ceil(Math.max(...south))+2-top)/step,n=cols*rows;
const X=id=>left+step*(id%cols),Z=id=>top+step*Math.floor(id/cols);
const at=(x,z)=>Math.round((z-top)/step)*cols+Math.round((x-left)/step);

function rectangle(cx,cz,w,d,visit){
  const x0=Math.max(0,Math.ceil((cx-w-left)/step)),x1=Math.min(cols-1,Math.floor((cx+w-left)/step));
  const z0=Math.max(0,Math.ceil((cz-d-top)/step)),z1=Math.min(rows-1,Math.floor((cz+d-top)/step));
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++)visit(j*cols+i,left+i*step,top+j*step);
}
function corridor(pts,r,visit){
  for(let i=1;i<pts.length;i++){
    const [ax,az]=pts[i-1],[bx,bz]=pts[i],dx=bx-ax,dz=bz-az;
    const inv=1/(dx*dx+dz*dz||1);
    rectangle((ax+bx)*.5,(az+bz)*.5,Math.abs(dx)*.5+r,Math.abs(dz)*.5+r,(id,x,z)=>{
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)*inv));
      const dist2=(x-ax-t*dx)**2+(z-az-t*dz)**2;
      if(dist2<=r*r)visit(id,x,z,dist2);
    });
  }
}

function raster(obstacles){
  // 0 = blocked, 1 = open, 2 = close, 3 = pinch. Penalise hugging walls.
  const forbid=new Uint8Array(n),cells=new Uint8Array(n),height=new Float32Array(n);
  for(let id=0;id<n;id++){
    const x=X(id),z=Z(id);
    if(isInsideThemistocleanWall(x,z)&&(height[id]=heightAt(x,z))>0)cells[id]=1;
  }
  for(const {cx,cz,rx,rz} of CIVIC_EXCLUSIONS){
    rectangle(cx,cz,rx+1,rz+1,(id,x,z)=>{
      if(((x-cx)/(rx+1))**2+((z-cz)/(rz+1))**2<=1)cells[id]=0;
    });
  }
  const block=id=>cells[id]=0;
  // Permit a walking path on dry ground beside the Eridanos. The wider
  // 14 m parcel setback is for buildings. Keep 1.4 m beyond the
  // masonry and use the actual river-cut terrain throughout this strip.
  const river=ANCIENT_STREAMS.eridanos;
  corridor(river.pts,18,(id,x,z)=>{height[id]=ground(x,z)});
  corridor(river.pts,river.width/2+.9+1.4,block);
  corridor(ANCIENT_STREAMS.ilissos.pts,23,block);
  corridor(openDrain.pts,2,block);
  for(const {cx,cz,halfW,halfD,rotY} of obstacles){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    if(!Number.isFinite(cx+cz+halfW+halfD+c+s))throw new Error('Invalid obstacle');
    const r=Math.hypot(halfW,halfD)+1.4;
    rectangle(cx,cz,r,r,(id,x,z)=>{
      if(!cells[id])return;
      const u=Math.abs(c*(x-cx)-s*(z-cz))-halfW;
      const v=Math.abs(s*(x-cx)+c*(z-cz))-halfD;
      const gap2=Math.max(u,0)**2+Math.max(v,0)**2;
      // Even a diagonal between two .42 m offsets clears a .38 m
      // walker at the middle of a rounded corner on this .25 m grid.
      if(gap2<walkerRadius**2)cells[id]=0;
      else if(gap2<.42**2){
        cells[id]=4;
        forbid[id]|=pinchMask(c*(x-cx)-s*(z-cz),s*(x-cx)+c*(z-cz),c,s,halfW,halfD,step);
      }
      else if(gap2<.66**2&&cells[id]<3)cells[id]=3;
      else if(gap2<1.35**2&&cells[id]===1)cells[id]=2;
    });
  }
  return {cells,height,forbid};
}

// Dijkstra first reaches every clear cell from a road. Once a path is
// accepted its cost drops, favouring common runs between nearby households.
// Settled trunks are frozen to keep the final graph acyclic.
export function tracePaths(layout,propose=false){
  const {landings,controllers}=layout;
  const obstacles=layout.obstacles.concat(apronReserves);
  const {cells,height,forbid}=raster(obstacles);
  const cost=new Float64Array(n).fill(Infinity),next=new Int32Array(n);
  const trunk=new Uint8Array(n),traffic=new Uint16Array(n);
  const q=queue(cost);
  for(const road of streets) corridor(road.pts,road.width/2+4,(id,x,z,d2)=>{
    if(cells[id]&&!trunk[id]&&d2<=(roadWidthAt(road,x,z)/2)**2){
      trunk[id]=1;q.lower(id,0);
    }
  });
  const dx=[-1,1,0,0,-1,-1,1,1],dz=[0,0,-cols,cols,-cols,cols,-cols,cols];
  const reverse=[1,0,3,2,7,6,5,4];
  function spread(){
    for(let a=q.pop();a>=0;a=q.pop())for(let j=0;j<8;j++){
      const b=a+dx[j]+dz[j];
      if(!cells[b]||trunk[b]||cost[b]<=cost[a]+step)continue;
      if((forbid[a]&(1<<j))||(forbid[b]&(1<<reverse[j])))continue;
      const length=j<4?step:step*Math.SQRT2;
      const slope=(height[b]-height[a])/length;
      if(Math.abs(slope)>gradeLimit)continue;
      const value=cost[a]+length*(1+7*slope*slope+.48*(cells[b]-1));
      if(value<cost[b]){next[b]=a;q.lower(b,value)}
    }
  }
  spread();
  const routing={cells,cost,X,Z,at,step,cols,obstacles,ground,gradeLimit,spread,
    connect(a,b,d){
      next[a]=b;
      q.lower(a,cost[b]+d*2.5);
    },
    valid(x,z){
      return isInsideThemistocleanWall(x,z)&&
        !CIVIC_EXCLUSIONS.some(({cx,cz,rx,rz})=>((x-cx)/(rx+1))**2+((z-cz)/(rz+1))**2<=1)&&
        distToPolylineWithTangent(x,z,ANCIENT_STREAMS.eridanos.pts).dist>ANCIENT_STREAMS.eridanos.width/2+2.3&&
        distToPolylineWithTangent(x,z,ANCIENT_STREAMS.ilissos.pts).dist>23&&
        distToPolylineWithTangent(x,z,openDrain.pts).dist>2;
    },
  };
  narrowPassages(routing);
  // Keep a work list of isolated plots grouped by reachable patch of
  // ground. An adjustment at one blocked exit may serve a whole block.
  // Negative labels use only untouched back pointers outside the network.
  const pockets=[];
  function pocket(seed){
    if(next[seed]<0)return pockets[-next[seed]-1];
    const group={id:pockets.length+1,areaM2:0,fronts:[]};
    pockets.push(group);
    const stack=[seed];
    next[seed]=-group.id;
    while(stack.length){
      const a=stack.pop();
      group.areaM2+=step*step;
      for(let j=0;j<8;j++){
        const b=a+dx[j]+dz[j];
        if(!cells[b]||next[b]||trunk[b])continue;
        if((forbid[a]&(1<<j))||(forbid[b]&(1<<reverse[j])))continue;
        if(Math.abs(height[b]-height[a])>gradeLimit*(j<4?step:step*Math.SQRT2))continue;
        next[b]=-group.id;
        stack.push(b);
      }
    }
    return group;
  }
  const gaps=new Map(),starts=[],unresolved=[],direct=[],directPoints=[],isolated=[],rear=[];
  function onNetwork(i,id){
    direct.push(i);
    directPoints.push([X(id),Z(id)]);
  }
  const servedPlots=new Set(),frontPlots=new Set();
  const plotKey=d=>d.plotX+','+d.plotZ;
  const grid={cells,height,cost,rectangle,at};
  // Check fitted approaches against the physical stairs. They can use
  // their own reserved turning space, with the normal .548 m test.
  const fitted=propose?null:facingAprons(landings,{...routing,obstacles:layout.obstacles});
  const findStart=i=>{
    const local=fitted?.matches.get(i);
    return local?{id:local.start}:startOnLanding(landings[i],grid,ground,gradeLimit);
  };
  for(const [i,d] of landings.entries()){
    if(!d.front||!isInsideThemistocleanWall(d.x,d.z))continue;
    const key=plotKey(d);
    frontPlots.add(key);
    const {id,accessible}=findStart(i);
    if(id===undefined){
      unresolved.push(i);
      if(accessible&&!propose)gaps.set(i,accessible);
      continue;
    }
    servedPlots.add(key);
    if(fitted?.matches.get(i)?.pts)continue;
    if(trunk[id])onNetwork(i,id);
    else starts.push({i,id});
  }
  // Only consider a rear exit after every front on the same plot failed.
  // Keep the cheaper of multiple service entries.
  function rearEntries(){
    const alternatives=new Map();
    for(const [i,d] of landings.entries()){
      const key=plotKey(d);
      if(d.front!==false||!frontPlots.has(key)||servedPlots.has(key)||!isInsideThemistocleanWall(d.x,d.z))continue;
      const {id}=findStart(i);
      if(id===undefined)continue;
      if(!alternatives.has(key)||cost[id]<cost[alternatives.get(key).id])alternatives.set(key,{i,id});
    }
    for(const {i,id} of alternatives.values()){
      servedPlots.add(plotKey(landings[i]));
      rear.push(i);
      if(trunk[id])onNetwork(i,id);
      else starts.push({i,id});
    }
  }
  rearEntries();
  if(propose){
    const missing=new Set([...frontPlots].filter(key=>!servedPlots.has(key)));
    // Keep the initial route from every already-served threshold free.
    // A new flight must leave both these chains and its own exit usable.
    const occupied=new Set();
    function reserve(id){
      for(;id&&!occupied.has(id);id=next[id])occupied.add(id);
    }
    for(const {id} of starts)reserve(id);
    for(const [x,z] of directPoints)reserve(at(x,z));
    grid.reserve=reserve;
    grid.obstructs=(x,z,sx,sz,depth,finish)=>{
      if(!depth)return false;
      const overlaps=id=>{
        const dx=X(id)-x,dz=Z(id)-z;
        return Math.abs(sx*dz-sz*dx)<1.06&&Math.abs(sx*dx+sz*dz+depth/2)<depth/2+.41;
      };
      let closed=false;
      rectangle(x,z,depth+1.5,depth+1.5,id=>{if(occupied.has(id)&&overlaps(id))closed=true});
      if(closed)return true;
      for(let id=finish;id&&!occupied.has(id);id=next[id])if(overlaps(id))return true;
      return false;
    };
    return proposeEntries(layout,grid,ground,missing);
  }
  // Only consider a precise link after ordinary access has been decided.
  // Preserve valid side and rear assignments when a narrow line opens.
  const links=clearanceLinks(routing);
  if(links.size){
    const prior=new Set(servedPlots);
    let keep=0;
    for(const i of unresolved){
      const key=plotKey(landings[i]);
      if(!prior.has(key)){
        const {id}=findStart(i);
        if(id!==undefined){
          servedPlots.add(key);
          starts.push({i,id});
          continue;
        }
      }
      unresolved[keep++]=i;
    }
    unresolved.length=keep;
    rearEntries();
  }
  // Flood inaccessible pockets last so negative labels cannot overwrite
  // the newly reachable back pointers or misreport the recovered plots.
  for(const i of unresolved){
    const a=gaps.get(i);
    if(a&&!Number.isFinite(cost[a])){isolated.push(i);pocket(a).fronts.push(i)}
  }
  starts.sort((a,b)=>cost[b.id]-cost[a.id]||a.i-b.i);
  const paths=[];
  for(const {i,id} of starts){
    const run=[];
    let a=id;
    while(!trunk[a]){run.push(a);a=next[a]}
    for(let b=a;b;b=next[b])traffic[b]++;
    if(!run.length){onNetwork(i,id);continue}
    for(const b of run){
      trunk[b]=1;traffic[b]=1;
      q.lower(b,cost[a]+(cost[b]-cost[a])*.25);
    }
    run.push(a);
    paths.push({i,run});
    spread();
  }

  // Straighten grid steps only along verified open ground. Pin every
  // junction so a connecting path always ends on its receiving line.
  function clear(a,b){
    const x=X(a),z=Z(a),u=X(b)-x,v=Z(b)-z;
    const length=Math.hypot(u,v),count=Math.ceil(length/.2);
    let h=height[a];
    for(let j=1;j<=count;j++){
      const m=x+u*j/count,k=z+v*j/count;
      const cell=cells[at(m,k)];
      if(!cell)return false;
      if(cell===4)return false;
      if(cell===3){
        const k0=Math.floor((m-left)/step)+cols*Math.floor((k-top)/step);
        // A line may nick the rounded corner between two open grid
        // points. Preserve the exact tested grid edge at every pinch.
        if(!cells[k0]||!cells[k0+1]||!cells[k0+cols]||!cells[k0+cols+1]||
           cells[k0]===4||cells[k0+1]===4||cells[k0+cols]===4||cells[k0+cols+1]===4)return false;
      }
      const y=ground(m,k);
      if(Math.abs(y-h)>gradeLimit*length/count)return false;
      h=y;
    }
    return true;
  }
  const routedLandings=[],residentialPaths=[];
  for(const {i,run} of paths.sort((a,b)=>a.i-b.i)){
    const pts=[[X(run[0]),Z(run[0])]];
    for(let j=0;j<run.length-1;){
      const link=links.get(run[j]);
      if(link&&link.to===run[j+1]){pts.push(...link.pts);j++;continue}
      let end=j+1;
      while(end<run.length-1&&end<j+32&&!links.has(run[end])&&traffic[run[end]]===traffic[run[end-1]])end++;
      while(end>j+1&&!clear(run[j],run[end]))end--;
      pts.push([X(run[end]),Z(run[end])]);j=end;
    }
    const width=traffic[run.at(-2)]>1?1.38:1.08;
    residentialPaths.push({width,pts});routedLandings.push(i);
  }
  const result={residentialPaths,routedLandings,unresolved,direct,directPoints,isolated,rear,pockets};
  refineCentrelines(result,{...routing,controllers,landings,street:(x,z)=>streets.some(r=>
    distToPolylineWithTangent(x,z,r.pts).dist<=roadWidthAt(r,x,z)/2)});
  fitted?.attach(result);
  return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const layout=await cityLayout(false),baseLandings=layout.landings.length;
  const {entries,reasons}=tracePaths(layout,true);
  console.log('Side entries proposed',entries.length);
  // Keep the fitted service entries. The upper road remains a valid
  // destination from its own elevation, approached at its junction.
  layout.obstacles.push(...accessBases(entries),...northBankReserve(streets));
  layout.landings=layout.landings.concat(entries);
  const {residentialPaths,routedLandings,unresolved,direct,directPoints,isolated,rear,pockets}=tracePaths(layout);
  const file=new URL('../src/city/residential-paths.js',import.meta.url);
  const lines=residentialPaths.map(p=>'  '+JSON.stringify(p)+',').join('\n');
  const reportURL=new URL('../out/reconstruction/',import.meta.url);
  mkdirSync(reportURL,{recursive:true});
  const lengths=routeDistances([...residentialPaths,...directPoints.map(p=>({pts:[p]}))]);
  const routeLengths=lengths.slice(0,residentialPaths.length),directLengths=lengths.slice(residentialPaths.length);
  const center=i=>[layout.landings[i].plotX,layout.landings[i].plotZ].map(x=>Math.round(x*1000)/1000);
  const routedCenters=routedLandings.map(center),directCenters=direct.map(center);
  const routes=new Map(routedLandings.map((i,k)=>[i,k]));
  const isolatedSet=new Set(isolated),unserved=new Set(unresolved),cells=new Map(),plots=new Map();
  const round=v=>Math.round(v*1000)/1000;
  for(const i of [...routedLandings,...direct,...unresolved].sort((a,b)=>a-b)){
    const {x,z,plotX,plotZ,front}=layout.landings[i],key=plotX+','+plotZ;
    const cx=Math.floor(plotX/50)*50,cz=Math.floor(plotZ/50)*50,cell=cx+','+cz;
    if(!cells.has(cell))cells.set(cell,{cx,cz,served:0,isolated:0,blocked:0});
    if(!plots.has(key))plots.set(key,{center:[round(plotX),round(plotZ)],cell,fronts:[]});
    if(!front){
      plots.get(key).rear={index:i,landing:[round(x),round(z)],path:routes.get(i),side:i>=baseLandings};
      continue;
    }
    const status=!unserved.has(i)?'served':isolatedSet.has(i)?'isolated':'blocked';
    cells.get(cell)[status]++;
    plots.get(key).fronts.push({index:i,landing:[round(x),round(z)],status,path:routes.get(i)});
  }
  const unservedPlots=[...plots.values()].filter(p=>!p.rear&&p.fronts.every(f=>f.status!=='served'));
  const byFront=new Map(pockets.flatMap(g=>g.fronts.map(i=>[i,g.id])));
  for(const plot of unservedPlots){
    const d=layout.landings[plot.fronts[0].index];
    for(const f of plot.fronts)f.pocket=byFront.get(f.index);
    const start=plot.fronts.some(f=>f.pocket)
      ?'Landing opens into ground without a connection to a street.'
      :'No walker clearance and safe grade around the foot of the landing.';
    plot.reason=start+' '+(reasons.get(d.plotX+','+d.plotZ)??'The final approach fails after fitting the stair footprints.');
  }
  const unservedCenters=unservedPlots.map(p=>p.center);
  const blockedCenters=unservedPlots.filter(p=>p.fronts.every(f=>f.status==='blocked')).map(p=>p.center);
  // Keep the browser payload compact. A shared reason string and the
  // pocket index can still be inspected independently for every plot.
  const legend=[],access=[];
  for(const p of plots.values()){
    const fronts=p.fronts.filter(f=>f.status==='served');
    const rear=p.rear,side=rear?.side?layout.landings[rear.index]:null;
    const pocket=p.fronts.find(f=>f.pocket)?.pocket;
    const type=fronts.length?'front':side?'side':rear?'rear':pocket?'isolated':'blocked';
    const reason=p.reason??(
      side?side.existing?'An existing courtyard gate opens onto a clear side route.':
        side.n?'A fitted side stair connects a secondary service door to the network.':
        'A low sill at a secondary side entrance reaches the network.':
      rear?'A rear landing reaches the network where no front approach is clear.':
      fronts.length>1?'Several front landings reach the street network.':
      fronts[0].path===undefined?'The front landing already meets a street or shared lane.':
      'A route from the front landing joins a street directly or by a shared lane.');
    if(!legend.includes(reason))legend.push(reason);
    access.push([...p.center,type,legend.indexOf(reason),...(pocket?[pocket]:[])]);
  }
  // The offline atlas needs these plot counts even in a checkout without out/.
  // A blocked centre is always a subset of the plots without a route.
  writeFileSync(file,'// Inferred foot traffic, generated by node pipeline/residential-paths.mjs\n'+
    'export const residentialPaths=[\n'+lines+'\n];\nexport const routedLandings='+JSON.stringify(routedLandings)+';\n'+
    'export const routedDoors='+JSON.stringify(routedLandings.map(i=>layout.landings[i].door))+';\nresidentialPaths.forEach((path,i)=>{path.door=routedDoors[i]});\n'+
    'export const routedCenters='+JSON.stringify(routedCenters)+';\n'+
    'export const routeLengths='+JSON.stringify(routeLengths)+';\n'+
    'export const directCenters='+JSON.stringify(directCenters)+';\n'+
    'export const directPoints='+JSON.stringify(directPoints)+';\n'+
    'export const directLengths='+JSON.stringify(directLengths)+';\n'+
    'export const baseLandings='+baseLandings+';\n'+
    'export const accessDoors='+JSON.stringify(entries)+';\n'+
    'const accessReasons='+JSON.stringify(legend)+';\n'+
    'export const plotAccess='+JSON.stringify(access)+'.map(([x,z,type,i,pocket])=>({center:[x,z],type,reason:accessReasons[i],pocket}));\n'+
    'export const auditedPlots='+plots.size+';\n'+
    'export const unservedCenters='+JSON.stringify(unservedCenters)+';\n'+
    'export const blockedCenters='+JSON.stringify(blockedCenters)+';\n');
  const unservedByDoor=new Map();
  for(const p of unservedPlots)for(const f of p.fronts)unservedByDoor.set(f.index,p.center);
  for(const group of pockets){
    group.unservedCenters=[...new Set(group.fronts.map(i=>unservedByDoor.get(i)).filter(Boolean))];
  }
  pockets.sort((a,b)=>b.unservedCenters.length-a.unservedCenters.length||a.id-b.id);
  const summary={plots:plots.size,unservedPlots:unservedPlots.length,
    fronts:routedLandings.length+direct.length+unresolved.length-rear.length,
    frontAccess:plots.size-unservedPlots.length-rear.length,rearAccess:rear.length,routed:routedLandings.length,
    alreadyOnRoute:direct.length,isolated:isolated.length,blocked:unresolved.length-isolated.length,
    allFrontsBlocked:blockedCenters.length,
    sideAccess:rear.filter(i=>i>=baseLandings).length,
    isolatedPockets:pockets.length,shared:residentialPaths.filter(p=>p.width>1.3).length};
  writeFileSync(new URL('residential-paths.json',reportURL),JSON.stringify({
    basis:'Plots with front landings inside the wall. A rear or side entry serves only a plot without a viable front. The side count is included in the alternate entry total (rearAccess). Pockets group isolated fronts by contiguous eligible terrain near the landing. A plot can border multiple pockets. Cells are 50 m squares identified by their minimum east and south coordinates. Cell counts cover fronts alone. Served means ground wear reaches a mapped street via the fitted static plan. Isolated means clear landing space without a street connection. Blocked means no acceptable start. Dynamic obstacles and trunk positions are outside this audit.',
    summary,pockets,cells:[...cells.values()],unservedCenters,plots:[...plots.values()],
  },null,2)+'\n');
  console.log(summary);
}
