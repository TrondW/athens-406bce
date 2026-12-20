// Resolve a local *exterior* errand after the street graph ends. No change to
// the road graph, walking speed, terrain, collision tolerances or house access.
import assert from 'node:assert/strict';
import {frontagePlan} from '../src/city/frontage-life.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {servicePath} from './household-routes.mjs';
import {landingAt} from './grain-doors.mjs';
import {directCenters,directPoints} from '../src/city/residential-paths.js';
import {followGateRoute} from './west-gates-route.js';

const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const length=points=>points.slice(1).reduce((s,p,i)=>s+distance(p,points[i]),0);
export function arrivals(layout,life,k=2){
  assert.ok([2,5,6].includes(k),'Choose grain, bread or produce');
  const boards=new Map(frontagePlan(layout.lots,{...layout,atticaGround}).map(b=>[b.id,b]));
  const unique=new Map();
  for(const [i,p] of life.parcels.entries()){
    const [j]=k===2?p[14][2]:life.network.goods[k-5][i];
    if(j<0||i===j)continue;
    const start=servicePath(life.network,i,k).at(-1);
    const id=life.parcels[j][0],key=id+'/'+start;
    if(!unique.has(key)){
      assert.equal(layout.lots[j].id,id);
      const {x,z}=layout.lots[j].house;
      const direct=directPoints.some((p,n)=>distance(start,p)<1e-5&&distance([x,z],directCenters[n])<.001);
      const landing=direct?null:landingAt(layout,j,start).id;
      const board=boards.get(id),foot=direct?null:layout.landings[landing];
      unique.set(key,{id,landing,start,choices:0,board,foot});
    }
    unique.get(key).choices++;
  }
  return [...unique.values()].sort((a,b)=>a.landing-b.landing);
}

export function localFrame({x,z,rotY}){
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return {
    point:(u,v)=>[x+c*u+s*v,z-s*u+c*v],
    local:([a,b])=>[(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c],
  };
}

// Try the shortest walk past the *outside* of the stair rather than
// cutting across upper treads. Reject a sudden floor change in either
// direction, even on walks where there is sufficient headroom.
export function approachChoices({start,foot,board},clear,stance=[0,.87]){
  const {point,local}=localFrame(foot??board);
  const [u,v]=local(start);
  const options=[];
  function add(goal,points){
    if(points.slice(1).some((p,i)=>distance(p,points[i])<.13||!clear(points[i],p)))return;
    options.push({goal,points,metres:length(points)});
  }
  if(!board){
    // These are positions in front of a shut leaf, never inside.
    for(const d of [.64,.75,.85,.95])add('exterior',[start,point(0,d)]);
  }else{
    const end=localFrame(board).point(...stance),[t]=local(end);
    for(const offset of [0,.25,.55,.85,1.2]){
      const z=Math.max(v,.4)+offset;
      for(const across of [0,-.55,.55,-1,1,-1.5,1.5]){
        const x=t+across;
        if(Math.abs(x-u)<.3)continue;
        add('display',[start,point(x,z),end]);
        if(offset>.25)add('display',[start,point(u,z),point(x,z),end]);
      }
    }
  }
  return options.sort((a,b)=>a.metres-b.metres);
}

export function floorSegment(floor,blocked,limit=.2){
  return (a,b)=>{
    const n=Math.ceil(distance(a,b)/.055);
    let prev=floor(...a);
    if(!Number.isFinite(prev)||blocked(...a,prev))return false;
    for(let i=1;i<=n;i++){
      const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,y=floor(x,z);
      if(!Number.isFinite(y)||Math.abs(y-prev)>limit||blocked(x,z,y))return false;
      prev=y;
    }
    return true;
  };
}

export function inspectArrivals({layout,walker,traffic,world,walkableHeightAt:floor,life},k=2){
  assert.equal(traffic.cartCount,6);
  const rows=[],arr=arrivals(layout,life,k);
  let boxes=[],time=0;
  const provider=()=>boxes;
  world.addDynamicProvider(provider);
  const contact=(x,z,y)=>world.resolveCapsule(x,z,y,walker.playerRadius+.025,walker.playerHeight);
  const clear=floorSegment(floor,(x,z,y)=>contact(x,z,y).hitCount);
  function round(points,hz){
    walker.keys.clear();
    const {advance,record,targets}=followGateRoute(walker,points,.04);
    walker.keys.add('alt');
    let lastY=floor(...points[0]),jump=0,still=0;
    for(let i=0;i<hz*(length(points)*2+10);i++){
      const before=record.moved;
      walker.update(1/hz);
      traffic.update(time+=1/hz,1/hz,walker.worldPos,walker.active);
      const y=floor(walker.worldPos.x,walker.worldPos.z);
      jump=Math.max(jump,Math.abs(y-lastY));lastY=y;
      if(advance())break;
      still=record.moved-before<.0002?still+1:0;
      if(still>4*hz)break;
    }
    const {spawn,turn,finish,ticks,moved,air,contacts,step}=record;
    const clean=!!turn&&finish<=.04&&!spawn&&!air&&!Object.keys(contacts).length&&jump<=.20;
    return {hz,clean,turn,finish,spawn,ticks,moved,air,contacts,step,jump,remaining:targets.length};
  }
  const rates=[30,60,90],check=points=>[false,true].flatMap(reverse=>
    rates.map(hz=>({reverse,...round(reverse?points.toReversed():points,hz)})));
  try{
    for(const a of arr){
      const {id,landing,choices,start,board,foot}=a;
      if(!foot&&!board){
        rows.push({id,landing,choices,start,unresolved:'No mapped landing or display'});
        continue;
      }
      const goal=board?localFrame(board).point(0,.87):[foot.x,foot.z];
      boxes=board?[{kind:'obb',cx:board.x,cz:board.z,halfW:.37,halfD:.1905,
        cosR:Math.cos(board.rotY),sinR:Math.sin(board.rotY),minY:Math.min(...board.feet)-.04,maxY:board.y+.22,tag:'study:planks'}]:[];
      const original=check([start,goal]);
      const result={id,landing,choices,start,goal,display:!!board,original};
      if(board){
        const {point}=localFrame(board);
        result.top=board.y;
        result.footOffsets=[-.3,.3].flatMap(u=>[-.125,.125].map(v=>floor(...point(u,v)))).map((f,i)=>f-board.feet[i]);
        result.heightAtGoal=board.y-floor(...goal);
      }
      if(!original.every(t=>t.clean)){
        const crowded=pt=>contact(...pt,floor(...pt)).hitTag??null;
        result.extraClearance={start:crowded(start),goal:crowded(goal)};
        result.tested=0;
        // Keep the centre position as first choice even if a side position
        // would shorten the trip. A shifted customer is a separate finding.
        const stances=board?[[0,.87],[-.18,.87],[.18,.87],[0,.78],[0,.97]]:[null];
        result.candidates=0;
        search:for(const stance of stances){
          const options=approachChoices(a,clear,stance);
          result.candidates+=options.length;
          for(const candidate of options){
            const runs=check(candidate.points);
            result.tested++;
            if(runs.every(t=>t.clean)){
              result.alternative={...candidate,stance,runs};
              if(board)result.alternative.height=board.y-floor(...candidate.points.at(-1));
              break search;
            }
            (result.rejected??=[]).push({points:candidate.points,runs:runs.filter(t=>!t.clean)});
          }
        }
      }
      rows.push(result);
    }
  }finally{
    world.dynamicProviders.splice(world.dynamicProviders.indexOf(provider),1);
    walker.keys.clear();
  }
  return rows;
}
