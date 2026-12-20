// A hypothetical customer and a filled household bag, never an official
// standard. Follow the seller-withdrawal route with a continuous controller.
// node tools/service-walk.mjs --grain-carry --carts
import assert from 'node:assert/strict';
import {courtRoute,courtId,courtPoint,courtFloor,quern} from '../src/city/kollytos-court.js';
import {frontagePlan} from '../src/city/frontage-life.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {probes,currentGrainRegister} from './grain-doors.mjs';
import {followGateRoute} from './west-gates-route.js';

// Soft parcel held at the front, with headroom above the equivalent
// cylindrical fill. Include a hand and sway in the swept radius.
export const bag={litres:3.2,innerRadius:.094,radius:.136,height:.26,offset:.365};
export function sweep(world,x,z,y,yaw,previous){
  const angle=Math.atan2(Math.sin(yaw-previous.yaw),Math.cos(yaw-previous.yaw));
  const count=Math.max(1,Math.ceil((Math.hypot(x-previous.x,z-previous.z)+Math.abs(angle)*bag.offset)/.035));
  for(let j=1;j<=count;j++){
    const a=j/count,t=previous.yaw+angle*a;
    const u=previous.x+(x-previous.x)*a-bag.offset*Math.sin(t);
    const v=previous.z+(z-previous.z)*a-bag.offset*Math.cos(t);
    const hit=world.resolveCapsule(u,v,previous.y+(y-previous.y)*a+.81,bag.radius,bag.height);
    if(hit.hitCount)return {hit:hit.hitTag,u,v};
  }
  return {count};
}

export function walkCarry({walker,traffic,print,signature,read,layout,life,world}){
  assert.equal(traffic?.cartCount,6,'Run with --carts');
  const baseline=currentGrainRegister({read,signature});
  const trial=probes(layout,life,baseline).find(t=>t.id===courtId&&t.goal==='board'&&t.alt);
  const {house:p}=layout.lots.find(l=>l.id===courtId);
  const board=frontagePlan(layout.lots,{...layout,atticaGround}).find(b=>b.id===trial.vendor);
  const boardYaw=board.rotY;
  const route=courtRoute.map(([u,v])=>courtPoint(p,u,v)).concat(trial.points);
  const floor=p.y+courtFloor*p.scaleY,home=courtPoint(p,...quern);
  const rig=Object.fromEntries(['src/city/athens_neighborhoods.js','src/city/kollytos-court.js',
    'tools/grain-carry.mjs','tools/service-walk.mjs','tools/grain-doors.mjs','tools/west-gates-route.js',
    'src/city/frontage-life.js','src/core/walker_controller.js','src/core/collision_world.js'].map(path=>[path,signature('/'+path)]));
  print({rig,digest:baseline.digest,home:courtId,from:trial.from.id,seller:trial.vendor,to:trial.to.id,board,bag,
    fill:bag.litres*.001/(Math.PI*bag.innerRadius**2),floor,route:route.slice(0,8),stops:route.length});
  let clock=0;
  for(const hz of [30,60,90]){
    const dt=1/hz;
    walker.keys.clear();
    const {targets,advance,record}=followGateRoute(walker,route,.04);
    let pause=0,still=0,loaded=false,transfer,previous,firstHit,hitFrames=0,samples=0;
    let interiorFrames=0,interiorError=0,loadFrames=0;
    const trace=[];
    for(let frame=0;frame<hz*1000;frame++){
      if(pause){
        walker.keys.delete('w');
        walker.yaw=boardYaw;
      }
      const before=record.moved;
      walker.keys.add('alt');
      walker.update(dt);
      traffic.update(clock+=dt,dt,walker.worldPos,walker.active);
      const {x,z}=walker.worldPos,y=walker._feetY,yaw=walker.yaw;
      const finish=advance();
      if(record.turn===record.ticks)pause=hz*3;
      else if(pause&&!--pause){
        const dx=x-board.x,dz=z-board.z,s=Math.sin(boardYaw),c=Math.cos(boardYaw);
        const across=dx*c-dz*s,out=dx*s+dz*c;
        // Hold the opening level with the display. A server reaches over
        // the near edge. This checks space, not a particular ancient sale.
        transfer={x,z,y,across,out,bodyGap:out-.1905-walker.playerRadius,
          bagGap:out-.1905-bag.offset-bag.radius,
          lipAboveBoard:y+.81+bag.height-board.y,
          handoffGap:Math.hypot(across-.15,out-bag.offset-.011)};
        loaded=true;
      }
      if(loaded){
        loadFrames++;
        const check=sweep(world,x,z,y,yaw,previous);
        if(check.hit){firstHit??=check;hitFrames++;}
        else samples+=check.count;
      }
      const u=((x-p.x)*Math.cos(p.rotY)-(z-p.z)*Math.sin(p.rotY))/p.scaleX;
      const v=((x-p.x)*Math.sin(p.rotY)+(z-p.z)*Math.cos(p.rotY))/p.scaleZ;
      if(v>=-8.5&&v<=5.25&&Math.abs(u)<5.34){
        interiorError=Math.max(interiorError,Math.abs(y-floor));
        interiorFrames++;
        if(frame%Math.max(1,Math.round(hz/5))===0)trace.push([u,v,y,loaded?1:0]);
      }
      previous={x,z,y,yaw};
      if(finish)break;
      still=record.moved-before<.0002&&!pause?still+1:0;
      if(still>hz*8)break;
    }
    const {turn,finish,spawn,moved,ticks,air,contacts,step}=record;
    const clean=loaded&&transfer.bodyGap>0&&transfer.bagGap>0&&hitFrames===0&&finish<=.04&&spawn===0&&
      !air&&!Object.keys(contacts).length&&interiorError<.018;
    print({hz,ticks,turn,finish,spawn,contacts,moved,step,air,interiorFrames,interiorError,loadFrames,
      samples,hitFrames,firstHit,transfer,workDistance:Math.hypot(home[0]-previous.x,home[1]-previous.z),clean,
      stuck:targets.length?{at:previous,next:targets[0]}:undefined,trace:hz===60?trace:undefined});
  }
}
