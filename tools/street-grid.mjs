// Probe the walking surface and the standing capsule, including the live tree,
// street and door colliders. A clear probe is not a pathfinding guarantee.
import {ANCIENT_ROADS,roadTrace,roadWidthAt,classifyDeme} from '../src/city/athens_master_plan.js';
import {districtStreets,industrialApproaches} from '../src/city/district-streets.js';
import {zApproaches} from '../src/city/kerameikos-z.js';
import {quarterApproaches} from '../src/city/agora-layout.js';
import {hillApproaches} from '../src/city/hill-sites.js';
import {sacredWayExtension} from '../src/city/survey-fortifications.js';
import {fieldWidths} from '../src/city/field-paths.js';
import {earthWalkways,stoneWalkways,marketPaths} from '../src/city/road-sections.js';

// Appended IDs preserve the existing road and sector camera namespace.
// These are modeled wear/approach lines, never newly surveyed antiquity.
const localGroup=(group,paths)=>paths.map((path,i)=>({
  ...path,id:'approach-'+group+'-'+String(i+1).padStart(2,'0'),
  alignment:'inferred',poseSpacing:8,
}));
const fieldTails=['sacred_way','acharnian_road','demosion_sema','lyceum_road'].map(id=>{
  const road=ANCIENT_ROADS.find(r=>r.id===id),pts=[],halfWidths=fieldWidths(pts,road);
  return {id:'field-'+id,pts:[road.pts.at(-1),...pts],width:road.width,
    widths:[road.width,...halfWidths.map(w=>w*2)],alignment:'inferred',poseSpacing:24};
});
export const addedSurveyRoads=[
  ...localGroup('z',zApproaches),
  ...localGroup('industry',industrialApproaches),
  ...localGroup('agora',quarterApproaches),
  ...localGroup('hills',hillApproaches),
  ...fieldTails,
  {...sacredWayExtension,alignment:'inferred',poseSpacing:80},
  // Append public rendered ribbons; never include terrace-curb reserves.
  ...localGroup('earth',earthWalkways),
  ...localGroup('stone',stoneWalkways),
  ...localGroup('market',marketPaths),
];

// Keep the base route order and camera IDs stable. A walkable inferred
// street has the same collision requirements as any other route.
export const surveyRoads=[...ANCIENT_ROADS,
  ...districtStreets.map(road=>({...road,alignment:'inferred'})),
  ...addedSurveyRoads];

export const limit=3800;
export const inWorld=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=limit;
const finite=n=>{if(!Number.isFinite(n))throw Error('Invalid ground sample');return n};
const distance=(x,z)=>Math.hypot(x,z);
const num=n=>String(n).padStart(3,'0');

// A long collision ray can still look straight into a stair cheek, cliff
// or foliage. Preserve the original frame and inspect the other headings
// from the same eye. These are the obstructed points from the first walks.
const crossChecks=new Set(['s167','s173','s192','s208','s212','s288','s308','s476',
  's210','s211','s227','s311','peripatos-007','panathenaic_way-017']);
export function quarterTurns(poses){
  return poses.flatMap(p=>crossChecks.has(p.id)||p.routeEnd||p.availableEnd?[1,2,3].map(n=>({
    ...p,id:p.id+'-q'+n,yaw:p.yaw+Math.PI*n/2
  })):[]);
}

// Split each playable square metre into exactly one sector. Use finer
// spacing in and around the walls, and larger tiles in the countryside.
export function* districts(){
  let id=0;
  for(const [inside,outside,size,step] of [[0,1000,100,2],[1000,1800,200,5],[1800,3800,500,10]]){
    const edges=sign=>Array.from({length:(outside-inside)/size+1},(_,i)=>sign*(inside+size*i));
    const mid=inside===0?[]:Array.from({length:Math.ceil(2*inside/size)-1},(_,i)=>-inside+size*(i+1));
    const axis=[...new Set([...edges(-1).reverse(),...mid,...edges(1)])];
    for(let j=1;j<axis.length;j++)for(let i=1;i<axis.length;i++){
      const x=axis[i-1],z=axis[j-1],w=axis[i]-x,d=axis[j]-z;
      if(Math.max(Math.abs(x+w/2),Math.abs(z+d/2))<inside)continue;
      yield {id:'s'+num(++id),x,z,w,d,step};
    }
  }
}

export function surveySector(tile,probe,clearance){
  const {x,z,w,d,step}=tile;
  const mx=x+w/2,mz=z+d/2;
  let nearby=Infinity,best=null,open=0,samples=0,water=0;
  for(let b=z+step/2;b<z+d;b+=step)for(let a=x+step/2;a<x+w;a+=step){
    samples++;
    const y=probe(a,b);
    if(y===null)continue;
    finite(y);
    open++;
    if(y<0)water++;
    const r=distance(a-mx,b-mz);
    if(r<nearby){nearby=r;best=[a,b,y]}
  }
  if(!best)return {...tile,open,water,samples,pose:null};
  const [a,b,y]=best;
  // Aim down the widest sightline near the centre. Prefer the cityward
  // direction on open land. Do not shift a camera out of a cramped court.
  const start=Math.atan2(a,b);
  let score=-Infinity,pose;
  for(let i=0;i<16;i++){
    const yaw=start+i*Math.PI/8;
    const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
    const length=clearance(a,y,b,dx,dz,18);
    const q=length+Math.cos(yaw-start)*.8;
    if(q>score){
      score=q;
      pose={id:tile.id,x:a,z:b,y,yaw,pitch:-.09,area:classifyDeme(a,b),length};
    }
  }
  return {...tile,open,water,samples,pose};
}

// Build a separate, bidirectional chain of standing positions. A nearest
// clear position at every station is insufficient when the nearest side
// alternates across a stall. Keep these results separate from raw gaps.
function checkPassage(points,probe,canMove){
  const detours=[],failures=[],path=[];
  let probes=0;
  const sample=(x,z)=>{
    if(!inWorld(x,z))return null;
    probes++;
    const y=probe(x,z);
    return y===null?null:{x,z,y:finite(y)};
  };
  const clear=(a,b)=>{
    if(!a||!b||Math.abs(a.y-b.y)>.72)return false;
    const mid=sample((a.x+b.x)/2,(a.z+b.z)/2);
    return mid!==null&&Math.abs(a.y-mid.y)<=.72&&Math.abs(b.y-mid.y)<=.72&&
      (!canMove||canMove(a,b)&&canMove(b,a));
  };
  // Search only within six metres of the original stations. Use an
  // independent world grid to allow moves along the curb and backtracking.
  // Diagonal steps are sqrt(2)/6 m. Check the last link to the exact
  // endpoint separately, even when the target misses a grid intersection.
  function detour(first,last){
    const a=points[first].open,b=points[last].open;
    if(!a||!b)return null;
    const bins=new Map();
    const cell=(x,z)=>Math.floor(x/6)*4096+Math.floor(z/6);
    for(let i=first;i<=last;i++){
      const p=points[i],id=cell(p.x,p.z);
      if(!bins.has(id))bins.set(id,[]);
      bins.get(id).push(p);
    }
    function inside(x,z){
      const id=cell(x,z);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const block=bins.get(id+4096*i+j);
        if(block)for(const p of block)if((x-p.x)**2+(z-p.z)**2<=36)return true;
      }
      return false;
    }
    const queue=[{i:0,j:0,p:a,parent:null}],seen=new Map([[0,null]]);
    for(let k=0;k<queue.length;k++){
      const node=queue[k],{i,j,p}=node;
      const tail=distance(b.x-p.x,b.z-p.z);
      if(tail<=.24&&clear(p,b)){
        const route=tail>1e-8?[b]:[];
        for(let q=node;q;q=q.parent)route.push(q.p);
        return route.reverse();
      }
      for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
        const key=u*100000+v;
        if(!seen.has(key)){
          const x=a.x+u/6,z=a.z+v/6;
          seen.set(key,inside(x,z)?sample(x,z):null);
        }
        const next=seen.get(key);
        // A blocked edge must not invalidate the same vertex when
        // approached from another side or from a different elevation.
        if(next&&clear(p,next)){
          seen.set(key,null);
          queue.push({i:u,j:v,p:next,parent:node});
        }
      }
    }
    return null;
  }
  // Combine nearby obstructions, so a route never has to return to a
  // centreline trapped inside a yard. Terminate a few strides beyond
  // each obstruction to allow room for a change of direction.
  const spans=[];
  for(let i=0;i<points.length;i++){
    const p=points[i];
    if(p.open?.offset===0&&(!i||clear(points[i-1].open,p.open)))continue;
    let first=i,last=i;
    while(first>0&&p.at-points[first].at<5)first--;
    while(last+1<points.length&&points[last].at-p.at<5)last++;
    if(spans.length&&spans.at(-1).last>=first)spans.at(-1).last=last;
    else spans.push({first,last});
  }
  let cursor=0;
  for(const {first,last} of spans){
    while(cursor<first)path.push(points[cursor++].open);
    const route=detour(first,last);
    const span={from:points[first].at,to:points[last].at};
    if(route){
      detours.push({...span,points:route.map(p=>[p.x,p.z,p.y])});
      for(const point of route)path.push(point);
    }else{
      failures.push(span);
      path.push(null);
    }
    cursor=last+1;
  }
  while(cursor<points.length)path.push(points[cursor++].open);
  let length=0,maxEdge=0,maxStep=0,maxGrade=0,edges=0,start=0,run=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(!a||!b){start=i;run=0;continue}
    const step=distance(a.x-b.x,a.z-b.z);
    if(step>.24000001)failures.push({x:a.x,z:a.z,gap:step});
    length+=step;
    edges++;
    maxEdge=Math.max(maxEdge,step);
    maxStep=Math.max(maxStep,Math.abs(a.y-b.y));
    // Compare rises over at least one metre. The instantaneous ratio
    // across a single stair nosing is not a meaningful walking grade.
    run+=step;
    while(run>=1){
      const first=distance(path[start].x-path[start+1].x,path[start].z-path[start+1].z);
      if(run-first<1)maxGrade=Math.max(maxGrade,Math.abs(path[start].y-b.y)/run);
      run-=first;
      start++;
    }
  }
  return {connected:failures.length===0&&edges>0,edges,length,maxEdge,maxStep,maxGrade,probes,detours,failures};
}

// Identical cadence for producer and verifier; actual open/closed states
// determine which camera stations can exist.
export const roadPoseSpacing=(road,x,z)=>road.poseSpacing??(Math.max(Math.abs(x),Math.abs(z))>1400?160:58);

export function surveyRoad(road,probe,radius=.42,canMove,inspectStation){
  const trace=roadTrace(road);
  const poses=[],spans=[],steps=[],breaks=[],points=[];
  let samples=0,offsets=0,closed=0,length=0,next=0,last=null,clipped=false;
  const reentries=[],stationMask=[];
  let lastOpen=null;
  for(let i=1;i<trace.length;i++){
    const [x,z]=trace[i-1],[u,v]=trace[i];
    const len=distance(u-x,v-z);
    if(!len)continue;
    const dx=(u-x)/len,dz=(v-z)/len;
    const count=Math.ceil(len/.24);
    for(let j=i===1?0:1;j<=count;j++){
      const a=x+(u-x)*j/count,b=z+(v-z)*j/count;
      if(!inWorld(a,b)){last=null;clipped=true;continue}
      if(clipped&&points.length)reentries.push({x:a,z:b,at:length,reason:'outside world'});
      clipped=false;
      if(j)length+=len/count;
      samples++;
      // Use actual modeled taper for field paths and the extension.
      // For existing roads retain the original width rules unchanged.
      let width=roadWidthAt(road,a,b);
      if(road.widths)width=road.widths[i-1]+(road.widths[i]-road.widths[i-1])*j/count;
      if(road.entryWidth){
        const t=Math.min(length/38,1);
        width=road.entryWidth+(road.width-road.entryWidth)*t*t*(3-2*t);
      }
      const side=Math.max(0,width/2-radius);
      const n=Math.ceil(side/.4);
      const routeEnd=Boolean(road.poseSpacing&&(i===1&&j===0||i===trace.length-1&&j===count));
      const station=samples-1;
      if(inspectStation)inspectStation({station,x:a,z:b,dx,dz,at:length,side,routeEnd});
      let p=null;
      for(let k=0;k<=n*2;k++){
        const t=k===0?0:Math.ceil(k/2)*side/n*(k%2?1:-1);
        const ax=a+t*dz,bz=b-t*dx;
        if(!inWorld(ax,bz))continue;
        const y=probe(ax,bz);
        if(y!==null){
          p={x:ax,z:bz,y:finite(y),offset:t,at:length};
          if(k)offsets++;
          break;
        }
      }
      stationMask.push(p?'1':'0');
      points.push({x:a,z:b,at:length,open:p});
      if(!p){
        if(last||!spans.length)spans.push({x:a,z:b,from:length});
        spans.at(-1).to=length;
        closed++;
      }else{
        lastOpen={p,station,dx,dz,routeEnd};
        if(last){
          // A free point on either side of a wall can hide an impassable
          // jump. Check the actual connector on every change of lane.
          const gap=distance(p.x-last.x,p.z-last.z);
          const checks=Math.ceil(gap/.24);
          let previous=last.y;
          for(let k=1;k<=checks;k++){
            const x=last.x+(p.x-last.x)*k/checks,z=last.z+(p.z-last.z)*k/checks;
            const y=k===checks?p.y:probe(x,z);
            if(y===null){breaks.push({x,z,at:length,gap});break}
            if(Math.abs(finite(y)-previous)>.72)steps.push({x,z,at:length,delta:y-previous});
            previous=y;
          }
        }
        if(length>=next||routeEnd){
          const reverse=poses.length%2;
          poses.push({...p,station,id:road.id+'-'+num(poses.length+1),area:road.id,
            yaw:Math.atan2(-dx,-dz)+reverse*Math.PI,pitch:-.07,
            ...(routeEnd?{routeEnd:true}:{})});
          next=length+roadPoseSpacing(road,a,b);
        }
      }
      last=p;
    }
  }
  // The closest available open sample is not an actual route endpoint.
  // Still capture it and its reverse views when the true end is blocked.
  if(road.poseSpacing&&lastOpen){
    if(poses.at(-1)?.station!==lastOpen.station){
      const {p,station,dx,dz,routeEnd}=lastOpen;
      poses.push({...p,station,id:road.id+'-'+num(poses.length+1),area:road.id,
        yaw:Math.atan2(-dx,-dz)+(poses.length%2)*Math.PI,pitch:-.07,
        ...(routeEnd?{routeEnd:true}:{})});
    }
    poses[0].availableEnd=poses.at(-1).availableEnd=true;
  }
  const continuity=checkPassage(points,probe,canMove);
  if(reentries.length){
    continuity.connected=false;
    continuity.failures.push(...reentries);
  }
  const result={id:road.id,length,samples,offsets,closed,spans,steps,breaks,poses,continuity,stationMask:stationMask.join('')};
  // Keep the original fitted line so a translation or change in width
  // cannot validate against an earlier capture with the same length.
  Object.assign(result,{
    alignment:road.alignment,width:road.width,trace:trace.map(p=>[...p]),
    ...(road.poseSpacing?{poseSpacing:road.poseSpacing}:{}),
    ...(road.entryWidth?{entryWidth:road.entryWidth}:{}),
    ...(road.widths?{widths:[...road.widths]}:{}),
    widthProfile:{interurban:!!road.interurban,northNeck:road.northNeck??null,widening:road.widening??null},
  });
  return result;
}

export async function streetPlan(walker,progress){
  const {collisionWorld:world,playerRadius:r,playerHeight:h}=walker;
  const probe=(x,z)=>{
    const y=finite(walker._groundYAt(x,z));
    return world.resolveCapsule(x,z,y,r,h).hitCount?null:y;
  };
  const clearance=(x,y,z,dx,dz,d)=>{
    const eye=y+walker.standEyeHeight;
    return d*world.raycastCameraArm(x,eye,z,x+dx*d,eye,z+dz*d,.12);
  };
  const sectors=[],roads=[];
  // Like the walker, resolve the destination at the current foot height
  // and check the forward rim before stepping. Dynamic inputs, changing
  // doors and obstructions between samples still require motion tests.
  const canMove=(a,b)=>{
    if(world.resolveCapsule(b.x,b.z,a.y,r,h).hitCount)return false;
    const dx=b.x-a.x,dz=b.z-a.z,d=distance(dx,dz);
    if(d<1e-8)return true;
    const x=b.x+.26*dx/d,z=b.z+.26*dz/d;
    return !inWorld(x,z)||finite(walker._groundYAt(x,z))<=Math.max(a.y,b.y)+.78;
  };
  for(const road of surveyRoads){
    roads.push(surveyRoad(road,probe,r,canMove));
    await progress(road.id);
  }
  for(const tile of districts()){
    sectors.push(surveySector(tile,probe,clearance));
    if(sectors.length%8===0)await progress(tile.id);
  }
  return {limit,radius:r,height:h,sectors,roads};
}
