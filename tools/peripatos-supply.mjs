// Offline R-0039 study only. All offsets are hypotheses in the display's
// frame, in metres. No claim that a dealer or this lane existed here.
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {frontagePlan} from '../src/city/frontage-life.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {queryNearestRoad,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {residentialPaths,routedLandings} from '../src/city/residential-paths.js';
import {followGateRoute} from './west-gates-route.js';

const id='lot--88-1942',unladen=.42,loaded=.54,tolerance=.05;
const halfW=.37,halfD=.1905; // plank outline, not just the legs
const patchRadius=Math.hypot(.3,.2);
const stations={parcel:[0,-.65],seller:[1,0],buyer:[0,.87],first:[0,2.1],second:[0,3.3],supplier:[2.12,0]};
const radius=name=>name==='parcel'?patchRadius:name==='supplier'?loaded:unladen;

export function supplyPlan(layout){
  const board=frontagePlan(layout.lots,{...layout,atticaGround}).find(b=>b.id===id);
  assert.equal(board?.role,'grain');
  const {house:h,arch}=layout.lots.find(l=>l.id===id);
  assert.equal(arch,7);
  assert.equal(h.rotY,board.rotY);
  const c=Math.cos(board.rotY),s=Math.sin(board.rotY);
  const point=([u,v])=>[board.x+c*u+s*v,board.z-s*u+c*v];
  const local=([x,z])=>[(x-board.x)*c-(z-board.z)*s,(x-board.x)*s+(z-board.z)*c];
  const lines=[7428,7429,7427,7531].map(landing=>{
    const {width,pts}=residentialPaths[routedLandings.indexOf(landing)];
    return {landing,width,pts:pts.map(local)};
  });
  const {buyer,first,supplier}=stations;
  const [approach,other,,through]=lines;
  const stairs=layout.stairBases.map(({cx,cz,halfW,halfD,rotY})=>({
    uv:local([cx,cz]),halfW,halfD,delta:rotY-board.rotY,
  })).filter(({uv:[u,v]})=>Math.hypot(u,v)<6);
  const lane=through.pts.slice(-2);
  const tail=[0,4.75],flank=[tail,[2.2,4.45],[2.2,1.65]];
  const left=[[-1.4,1.35],buyer];
  // The last point of 7531 reaches into the road. Join the frontage
  // before that point to test a crossing outside the cart line.
  const near=lane[0].map((v,i)=>v+.75*(lane[1][i]-v));
  const link=[near,[-2.1,4.82],tail];
  const relay=[stations.seller,[.98,-.65]];
  const occupied=Object.keys(stations);
  const except=(...absent)=>occupied.filter(n=>!absent.includes(n));
  const routes=[
    {name:'through line',r:loaded,fixed:except('supplier'),path:[tail,[0,1.1],supplier]},
    {name:'beside line',r:loaded,fixed:except('supplier'),path:[...flank,supplier]},
    {name:'lane delivery',r:loaded,fixed:except('supplier'),path:[...link,...flank.slice(1),supplier]},
    {name:'relay',r:loaded,fixed:except('seller'),path:relay},
    {name:'relay after',r:loaded,fixed:except('seller','supplier'),path:relay},
    {name:'join',r:unladen,fixed:except('second'),path:[tail,stations.second]},
    {name:'cross',r:loaded,fixed:occupied,path:[lane[1],[-2.1,4.82],tail,flank[1],lines[2].pts[0]]},
    {name:'cross short',r:loaded,fixed:occupied,path:[...link,flank[1],lines[2].pts[0]]},
    {name:'buyer',r:unladen,fixed:except('buyer'),path:[approach.pts[0],...left]},
    {name:'buyer wide',r:loaded,fixed:except('buyer'),path:[approach.pts[0],...left]},
    {name:'advance',r:unladen,fixed:except('buyer','first'),path:[first,buyer]},
    {name:'door 7428',r:unladen,fixed:occupied,path:approach.pts.toReversed()},
    {name:'door 7429',r:unladen,fixed:occupied,path:other.pts.toReversed()},
    {name:'lane',r:loaded,fixed:occupied,path:lane},
  ];
  const {road,clearance}=queryNearestRoad(board.x,board.z);
  assert.equal(road.id,'peripatos');
  const street={id:road.id,clearance,width:road.width,pts:road.pts.map(local)};
  const origin=local([h.x,h.z]);
  return {board,point,local,stairs,lines,routes,street,origin,h,geometry:layout.archetypes[arch]};
}

// Clearances to the staged figures and plank footprint. Use circles for
// standing bodies, a swept clearance radius for a moving person or parcel.
export function stagingGap([u,v],r,fixed){
  let gap=Math.hypot(Math.max(0,Math.abs(u)-halfW),Math.max(0,Math.abs(v)-halfD))-r;
  for(const name of fixed){
    const [x,z]=stations[name];
    gap=Math.min(gap,Math.hypot(u-x,v-z)-r-radius(name));
  }
  return gap;
}

function laneGap(plan,p,r){
  return Math.min(...plan.lines.map(l=>distToPolylineWithTangent(...p,l.pts,false).dist-l.width/2-r));
}

// Vertical intersections are a necessary condition for cover. An overhead
// tile alone cannot certify a rainproof room, access, drainage or ownership.
export function coverStudy(plan,floor){
  const {geometry,h,origin:[u0,v0],point}=plan;
  const material=new MeshBasicMaterial({side:DoubleSide});
  const roof=new Mesh(geometry.roof,material),wall=new Mesh(geometry.wall,material);
  const ray=(m,from,dir)=>new Raycaster(new Vector3(...from),new Vector3(...dir)).intersectObject(m,false)[0]?.point;
  const wallFace=[-1.628,1.628].map(x=>ray(wall,[x,1.6,9],[0,0,-1])?.z);
  const places={delivery:[2.12,-1.1],behind:stations.parcel,door:[-1.64,-.59],between:[-3.15,-.65]};
  const patches=Object.entries(places).map(([name,[u,v]])=>{
    const heights=[];
    let hits=0;
    for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
      const p=[u+i/10,v+j/10],y=floor(...point(p));
      heights.push(y);
      const x=(p[0]-u0)/h.scaleX,z=(p[1]-v0)/h.scaleZ;
      if(ray(roof,[x,(y+.5-h.y)/h.scaleY,z],[0,1,0]))hits++;
    }
    const stairGap=Math.min(...plan.stairs.map(({uv:[x,z],halfW,halfD,delta})=>{
      const c=Math.cos(delta),s=Math.sin(delta);
      return Math.hypot(Math.max(0,Math.abs((u-x)*c-(v-z)*s)-halfW),
        Math.max(0,Math.abs((u-x)*s+(v-z)*c)-halfD))-patchRadius;
    }));
    return {name,uv:[u,v],hits,total:heights.length,relief:Math.max(...heights)-Math.min(...heights),
      stairGap,laneGap:laneGap(plan,[u,v],patchRadius),
      stagedGap:stagingGap([u,v],patchRadius,Object.keys(stations).filter(n=>n!=='parcel'))};
  });
  material.dispose();
  return {wallFace,patches};
}

export function walkSupply({walker,traffic,world,walkableHeightAt:floor,print,signature,layout}){
  assert.equal(traffic?.cartCount,6,'Run with --carts');
  const plan=supplyPlan(layout),{board,local,point,lines,origin,routes}=plan;
  const oldRadius=walker.playerRadius;
  const table={kind:'obb',cx:board.x,cz:board.z,halfW,halfD,cosR:Math.cos(board.rotY),sinR:Math.sin(board.rotY),
    minY:Math.min(...board.feet)-.04,maxY:board.y+.22,tag:'trial:planks'};
  const figures=Object.keys(stations).map(name=>{
    const uv=stations[name],[cx,cz]=point(uv),minY=floor(cx,cz),r=radius(name);
    const body={kind:'cyl',cx,cz,minY,maxY:minY+(name==='parcel' ? .50 : walker.playerHeight),radius:r,tag:'trial:'+name};
    return {name,body,uv,laneGap:laneGap(plan,uv,r),roadGap:queryNearestRoad(cx,cz).clearance-r,
      stagedGap:stagingGap(uv,r,Object.keys(stations).filter(n=>n!==name))};
  });
  let active=[],elapsed=0;
  const provider=()=>active;
  world.addDynamicProvider(provider);
  try{
    for(const f of figures){
      active=[table,...figures.filter(g=>f!==g).map(g=>g.body)];
      const {cx,cz,minY,maxY,radius}=f.body;
      const {hitTag,hitCount}=world.resolveCapsule(cx,cz,minY,radius,maxY-minY);
      Object.assign(f,{hitTag,hitCount});
    }
    const cover=coverStudy(plan,floor);
    print({study:'R-0039, model diagnostic only',rig:signature('/tools/peripatos-supply.mjs'),builder:signature('/src/city/athens_neighborhoods.js'),
      frontage:signature('/src/city/frontage-life.js'),board,origin,street:plan.street,lines,stairs:plan.stairs,table,figures,cover,tolerance});
    for(const hz of [60,30,90])for(const {name,r,path,fixed} of routes){
      const standing=figures.filter(f=>fixed.includes(f.name));
      active=[table,...standing.map(f=>f.body)];
      walker.playerRadius=r;
      walker.keys.clear();
      const {targets,advance,record}=followGateRoute(walker,path.map(point),tolerance);
      walker.keys.add('alt');
      const here=()=>local([walker.worldPos.x,walker.worldPos.z]);
      let stalled=0,arrival,gap=stagingGap(here(),r,fixed);
      const roadMargin=()=>distToPolylineWithTangent(...here(),plan.street.pts,false).dist-plan.street.width/2-r;
      let roadGap=roadMargin();
      for(let frame=0;frame<60*hz;frame++){
        const before=record.moved;
        walker.update(1/hz);
        traffic.update(elapsed+=1/hz,1/hz,walker.worldPos,walker.active);
        gap=Math.min(gap,stagingGap(here(),r,fixed));
        roadGap=Math.min(roadGap,roadMargin());
        if(advance())break;
        if(record.turn===record.ticks)arrival=here();
        stalled=record.moved-before<.0002?stalled+1:0;
        if(stalled>4*hz)break;
      }
      const {turn,finish,spawn,moved,ticks,air,contacts,step}=record;
      const clean=turn>0&&finish<=tolerance&&!spawn&&!air&&!Object.keys(contacts).length&&
        gap>0&&standing.every(f=>!f.hitCount&&f.stagedGap>0);
      print({name,hz,r,fixed,path,turn,finish,spawn,moved,ticks,air,contacts,step,arrival,gap,roadGap,clean,
        stop:targets.length?here():undefined});
    }
  }finally{
    world.dynamicProviders.splice(world.dynamicProviders.indexOf(provider),1);
    walker.playerRadius=oldRadius;
    walker.keys.clear();
  }
}
