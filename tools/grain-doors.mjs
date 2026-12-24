import {serviceAtlasMatches} from '../docs/coordination/evidence/service-atlas-binding.mjs';
// Door-to-door additions to the grain withdrawal study. No teleports
// between a landing, the route, the next flight and the return trip.
import assert from 'node:assert/strict';
import {routedLandings,residentialPaths,routedCenters} from '../src/city/residential-paths.js';
import {frontagePlan} from '../src/city/frontage-life.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {servicePath} from './household-routes.mjs';
import {scenario,grainRegister} from './service-alternatives.mjs';
import {followGateRoute} from './west-gates-route.js';
import {pedestrianLine} from './pedestrian-line.mjs';

export function landingAt(layout,i,endpoint){
  const {x:cx,z:cz}=layout.lots[i].house;
  const hits=[];
  for(const [j,[x,z]] of routedCenters.entries()){
    if(Math.hypot(x-cx,z-cz)>.001)continue;
    const [u,v]=residentialPaths[j].pts[0];
    if(Math.hypot(endpoint[0]-u,endpoint[1]-v)<.00001)hits.push(routedLandings[j]);
  }
  assert.equal(hits.length,1,'Expect one known routed landing per end');
  const id=hits[0],{x,z,rotY,front}=layout.landings[id];
  const s=Math.sin(rotY),c=Math.cos(rotY);
  const stair=layout.stairBases.find(b=>Math.hypot(b.cx+b.halfD*s-x,b.cz+b.halfD*c-z)<.001);
  const run=stair?stair.halfD*2:0,steps=[[x,z]];
  if(run)steps.push([x-(run-.12)*s,z-(run-.12)*c]);
  return {id,front,run,steps};
}
// Unversioned evidence belongs to an earlier street network. Require the
// reviewed lane export and the matching withdrawal before driving any route.
export function currentGrainRegister({read,signature}){
  const paths='src/city/residential-paths.js',atlas='docs/Reconstruction.html';
  const revision=signature('/'+paths),tag=revision.slice(0,8);
  const evidence=kind=>JSON.parse(read('/docs/coordination/evidence/'+kind+'-'+tag+'.json'));
  const {sources}=evidence('lanes');
  assert.equal(sources[paths],revision,'Street network differs from the lane register');
  assert.ok(serviceAtlasMatches(sources[atlas],signature('/'+atlas)),'Atlas differs from the lane register');
  const register=evidence('grain-alternatives');
  return register;
}
export function probes(layout,life,register){
  const {lots}=layout;
  const withdrawal=scenario(lots,layout,life,2);
  const {result,after,store}=withdrawal;
  assert.equal(result.digest,register.digest,'Recheck the withdrawal with service-alternatives.mjs --grain');
  assert.deepEqual(grainRegister(layout,life,withdrawal),register,'Grain origins, boards or entrances differ');
  const boards=frontagePlan(lots,{...layout,atticaGround});
  const homes=register.entries.filter(t=>t[1]==='home');
  const ids=new Set(homes.filter(t=>t[9]).map(t=>t[0]));
  for(const {id} of result.destinations){
    const nearest=homes.filter(t=>t[8]===id).sort((a,b)=>a[6]-b[6])[0];
    ids.add(nearest[0]);
  }
  const trials=[];
  for(const id of ids){
    const i=lots.findIndex(l=>l.id===id);
    for(const alt of [false,true]){
      const [j,length]=alt?after[i]:life.parcels[i][14][2];
      const path=pedestrianLine(servicePath(alt?store:life.network,i,2));
      const from=landingAt(layout,i,path[0]),to=landingAt(layout,j,path.at(-1));
      const line=[...from.steps.toReversed(),...path],vendor=lots[j].id;
      const meta={id,vendor,alt,length,from,to,first:path[0],last:path.at(-1)};
      trials.push({...meta,goal:'landing',points:[...line,...to.steps]});
      const b=boards.find(b=>b.id===vendor);
      if(!b)continue;
      const stop=[b.x+.87*Math.sin(b.rotY),b.z+.87*Math.cos(b.rotY)];
      trials.push({...meta,goal:'board',stop,points:[...line,stop]});
    }
  }
  return trials;
}

export function walkDoors({walker,traffic,print,signature,layout,life,read}){
  assert.equal(traffic?.cartCount,6,'Run with --carts');
  const register=currentGrainRegister({read,signature});
  const trials=probes(layout,life,register);
  // The upper targets at both short flights overlap the closed lower
  // wall. Keep the full control set and append separate foot approaches.
  if(process.argv.includes('--foot'))for(const trial of trials.slice()){
    if(trial.goal==='landing'&&[9070,7428].includes(trial.to.id))
      trials.push({...trial,goal:'foot',points:trial.points.slice(0,-1)});
  }
  let tick=0;
  print({rig:signature('/tools/grain-doors.mjs'),digest:register.digest,trials:trials.length,tolerance:.08});
  for(const {points,...meta} of trials){
    walker.keys.clear();
    const {targets,advance,record}=followGateRoute(walker,points,.08);
    let stuck=0,arrival;
    for(let frame=0;frame<60*(2*meta.length/walker.strollSpeed+60);frame++){
      const [x,z]=targets[0],before=record.moved;
      if(Math.hypot(x-walker.worldPos.x,z-walker.worldPos.z)<1)walker.keys.add('alt');
      else walker.keys.delete('alt');
      walker.update(1/60);
      traffic.update(++tick/60,1/60,walker.worldPos,walker.active);
      if(advance())break;
      if(record.turn===record.ticks)arrival=[walker.worldPos.x,walker.worldPos.z];
      stuck=record.moved-before<.0002?stuck+1:0;
      if(stuck>480)break;
    }
    const {turn,finish,spawn,moved,ticks,air,contacts,step}=record;
    const clean=turn>0&&finish<=.08&&spawn===0&&air===0&&!Object.keys(contacts).length;
    print({...meta,turn,arrival,finish,spawn,moved,ticks,air,contacts,step,clean,
      stopAt:targets.length?{x:walker.worldPos.x,z:walker.worldPos.z,next:targets[0]}:undefined});
  }
}
