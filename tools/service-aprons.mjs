// Out and back with normal movement controls. Start on the actual upper
// tread, descend the flight and continue past the common lane mouth.
import assert from 'node:assert/strict';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {residentialPaths,routedLandings} from '../src/city/residential-paths.js';
import {followGateRoute} from './west-gates-route.js';

export function walkAprons({walker,traffic,print,signature,stairs}){
  const {landings}=prepareNeighborhoodPlan();
  const next=new Map();
  for(const {pts} of residentialPaths)for(let i=1;i<pts.length;i++)
    next.set(pts[i-1].join(),pts[i]);
  print({steps:signature('/src/city/athens_neighborhoods.js'),rig:signature('/tools/service-aprons.mjs'),
    tolerance:.08,speed:walker.strollSpeed});
  let clock=0,returns=0,trials=0;
  for(const id of [799,720,9625,9714,9715]){
    const {x,z,rotY}=landings[id],s=Math.sin(rotY),c=Math.cos(rotY);
    const stair=stairs.find(b=>Math.hypot(b.cx+b.halfD*s-x,b.cz+b.halfD*c-z)<.001);
    assert.ok(stair,'Unmatched flight '+id);
    const mouth=id<1000?[27.5,-701.5]:[-33,535.5];
    const lane=[residentialPaths[routedLandings.indexOf(id)].pts[0]];
    while(lane.at(-1).join()!==mouth.join()){
      assert.ok(lane.length<12&&next.has(lane.at(-1).join()),'Detached branch '+id);
      lane.push(next.get(lane.at(-1).join()));
    }
    lane.push(next.get(mouth.join()));
    const run=2*stair.halfD;
    for(const hz of [30,60])for(const side of [0,-.12,.12]){
      const foot=[x+c*side,z-s*side],head=[foot[0]-s*(run-.12),foot[1]-c*(run-.12)];
      const points=[head,foot,...lane];
      walker.keys.clear();
      const {advance,record,targets}=followGateRoute(walker,points,.08);
      walker.keys.add('alt');
      for(let t=0;t<hz*45;t++){
        walker.update(1/hz);
        traffic?.update(clock+=1/hz,1/hz,walker.worldPos,walker.active);
        if(advance())break;
      }
      const {ticks,spawn,finish,air,step,contacts,moved,turn}=record;
      const clean=spawn===0&&finish<=.08&&turn>0&&!air&&!Object.keys(contacts).length;
      trials++;if(clean)returns++;
      print({id,hz,side,run,head,foot,mouth,turnAt:lane.at(-1),ticks,spawn,finish,air,step,contacts,moved,turn,clean,
        stop:targets.length?{x:walker.worldPos.x,z:walker.worldPos.z,goal:targets[0]}:undefined});
    }
  }
  print({trials,returns});
  if(returns!==trials)process.exitCode=1;
}
