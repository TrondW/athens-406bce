import {summitPoint,summitLocal,westYaw,westBay} from '../src/world/parthenon-axis.js';
// Walk using the same input flags, acceleration, ground following and
// collision resolution as the game. Collect frames outside the timing sample.
import {marketArrival} from '../src/living/market-arrival.js';
function movement(game,tick){
  const walker=game.__WALKER, song=game.__SONG;
  const at=()=>walker.worldPos.clone();
  const stage=song.stage;
  const result={entered:false,returned:false,footsteps:[]};
  const dwell=async ms=>{ const t=await tick(); while(await tick()-t<ms){} };
  async function move(key,limit,finished) {
    const start=at(), times=[await tick()], path=[];
    const collisions=new Set(),audio=game.__AUDIO,original=audio.playFootstep;
    audio.playFootstep=function(...args){
      result.footsteps.push([key,...args]);
      return original.apply(this,args);
    };
    const info=game.__ATHENS?.renderer?.info, memory=info?.memory;
    const allocations=[],stages=[];
    // Limit instrumentation to the walk. Keep labels and sizes, never
    // shader text or renderer objects, in the archived profile.
    const create=info?.createProgram,own=info&&Object.hasOwn(info,'createProgram');
    if(create)info.createProgram=function(program){
      stages.push([program.name||'unnamed',program.stage,program.code.length]);
      return create.call(this,program);
    };
    let programs=memory?.programs, textures=memory?.textures;
    let inputLost=false;
    walker.keys.add(key);
    try {
      while(times.at(-1)-times[0]<limit){
        const t=await tick(), p=at();
        if(!walker.keys.has(key))inputLost=true;
        if(walker.lastCollision.hitTag)collisions.add(walker.lastCollision.hitTag);
        if(memory && (stages.length||memory.programs!==programs||memory.textures!==textures)){
          allocations.push({ms:t-times[0],yaw:walker.yaw,stages:stages.splice(0),
            programs:memory.programs-programs,textures:memory.textures-textures});
          programs=memory.programs;
          textures=memory.textures;
        }
        times.push(t);
        path.push([t-times[0],p.x,p.y,p.z]);
        if(finished()) break;
      }
    }finally{
      walker.keys.delete(key);
      audio.playFootstep=original;
      if(create){
        if(own)info.createProgram=create;
        else delete info.createProgram;
      }
    }
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    const ms=times.at(-1)-times[0];
    await dwell(350);
    return {key,path,allocations,inputLost,collisions:[...collisions],displacement:at().distanceTo(start),ms,fps:gaps.length*1000/ms,
      p95:gaps[Math.ceil(gaps.length*.95)-1],worst:gaps.at(-1)};
  }
  return {walker,song,stage,result,at,dwell,move};
}

export async function walkToMarket(game,tick,status,filming=false){
  const {walker,song,stage,result,at,dwell,move}=movement(game,tick);
  const aim=()=>{
    const p=at(), delta=song.jar.position.clone().sub(p);
    delta.y+=.225;
    walker.yaw=Math.atan2(-delta.x,-delta.z);
    walker.pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
    return Math.hypot(delta.x,delta.z);
  };
  game.__enterWalk(217.15,60.04,-Math.PI/2,-.12);
  if(filming)await dwell(540);
  status('Walking to the seller');
  await dwell(750);
  result.approach=await move('w',5000,()=>aim()<1.52);
  result.distance=aim();
  await dwell(250);
  result.entered=!!(song.talk() && song.inspecting);
  if (song.open) {
    await dwell(1100);
    song.close();
    await dwell(450);
  }
  status('Leaving the seller');
  result.returned=!song.open&&!song.inspecting&&stage===song.stage;
  result.retreat=await move('s',2400,()=>aim()>4.2);
  status('Turning back toward the avenue');
  const yaw=walker.yaw;
  result.turn=await move('arrowleft',1750,()=>Math.abs(walker.yaw-yaw)>1.35);
  result.turn.rotation=walker.yaw-yaw;
  result.passed=Math.abs(result.turn.rotation)>1.2&&result.footsteps.length>=2&&result.entered&&result.returned&&result.approach.displacement>2.4&&
    result.retreat.displacement>2.3&&[result.approach,result.retreat,result.turn].every(m=>m.fps>=30&&!m.inputLost&&m.worst<=100);
  return result;
}


// Stay in the unblocked lane west of the cart. Look across at each
// resident and close without choosing a response or advancing a save.
export async function walkToMyrto(game,tick,status,filming=false) {
  const {walker,song,stage,result,at,dwell,move}=movement(game,tick);
  const camera=game.__ATHENS.camera;
  async function turnTo(yaw,pitch,duration) {
    const from=walker.yaw, delta=Math.atan2(Math.sin(yaw-from),Math.cos(yaw-from));
    const start=walker.pitch;
    const t=await tick();
    for(let k=0;k<1;){
      k=Math.min(1,(await tick()-t)/duration);
      const fraction=filming?k*k*(3-2*k):k;
      walker.yaw=from+fraction*delta;
      walker.pitch=filming?start+(pitch-start)*fraction:pitch*k;
    }
  }
  async function talk(id) {
    const r=song.residents.get(id), p=at();
    const yaw=Math.atan2(p.x-r.x,p.z-r.z);
    const pitch=Math.atan2(r.y+r.head-p.y,Math.hypot(r.x-p.x,r.z-p.z));
    if(filming){
      await turnTo(yaw,pitch-.154,830);
      await dwell(880);
    }
    await turnTo(yaw,pitch,620);
    await dwell(250);
    const initial=camera.fov;
    const found=song.talk()&&song.actor?.id===id;
    await dwell(filming?2280:1050);
    const focused=camera.fov<initial&&game.__ATHENS.post?.uniforms.inspectionLens.value>0;
    const yawChange=Math.abs(Math.atan2(Math.sin(r.yaw-r.baseYaw),Math.cos(r.yaw-r.baseYaw)));
    const faceYaw=r.yaw+(r.lookYaw||0);
    const gazeError=Math.abs(Math.atan2(Math.sin(yaw-faceYaw),Math.cos(yaw-faceYaw)));
    const headTurn=r.lookYaw, headPitch=r.lookPitch;
    if(song.open)song.close();
    await dwell(500);
    const restored=!song.open&&stage===song.stage&&camera.fov===initial&&
      game.__ATHENS.post?.uniforms.inspectionLens.value===0;
    return {id,found,focused,yawChange,headTurn,headPitch,gazeError,restored};
  }
  async function faceLane(){
    if(filming)await turnTo(-.218,-.07,970);
    walker.yaw=-.218;
    walker.pitch=-.07;
  }
  game.__enterWalk(...marketArrival());
  await dwell(650);
  status('Greeting Damon');
  result.damon=await talk('damon');
  await faceLane();
  status('Walking past the cart');
  await dwell(450);
  result.outbound=await move('w',4600,()=>at().z<57.85);
  status('Speaking with Myrto');
  result.myrto=await talk('myrto');
  await faceLane();
  await dwell(450);
  status('Returning to Damon');
  result.inbound=await move('s',4600,()=>at().z>62.46);
  result.passed=result.footsteps.length>=4&&[result.damon,result.myrto].every(t=>t.found&&t.focused&&t.restored)&&
    [result.outbound,result.inbound].every(m=>m.fps>=30&&!m.inputLost&&m.worst<=100&&m.displacement>4.3);
  return result;
}

// Keep the original approach sample comparable. Time the trip through the
// bronze doors and back to the porch separately, without resetting position.
export async function ascendParthenon(game,tick,status,filming=false){
  const {walker,at,dwell,move,result}=movement(game,tick);
  game.__enterWalk(...summitPoint(westBay,-64),westYaw,.303);
  await dwell(1500);
  status('West forecourt');
  if(filming)await dwell(1050);
  const start=at();
  let phase=0;
  // Pass between the two rows on a diagonal, the same W+D turn
  // a player can make. Release the side key before the inner threshold.
  try{
    result.climb=await move('w',16500,()=>{
      const p=at(), [x,z]=summitLocal(p.x,p.z);
      if(!phase&&z>-49){phase=1;status('Marble stairs')}
      if(phase===1&&z>-35){phase=2;status('Under the west portico')}
      if(z>-33.93 && x>.15)walker.keys.add('d');
      else walker.keys.delete('d');
      const t=Math.max(0,Math.min(1,(z+46)/13));
      walker.pitch=.303-.256*t*t*(3-2*t);
      return z>=-27.55;
    });
  }finally{walker.keys.delete('d')}
  const end=at();
  [result.offset,result.station]=summitLocal(end.x,end.z);
  result.rise=end.y-start.y;
  const m=result.climb;
  result.passed=result.station>-28.1&&result.station<-25.3&&Math.abs(result.offset)<.4&&
    result.rise>6&&result.footsteps.length>7&&!m.inputLost&&!m.collisions.length&&m.fps>=30&&m.worst<=100;
  result.climbSteps=result.footsteps.length;
  const station=()=>{const p=at();return summitLocal(p.x,p.z)[1]};
  status('Entering the west chamber');
  result.inward=await move('w',6500,()=>{
    const z=station(), t=Math.min(1,Math.max(0,(z+24)/10));
    walker.pitch=.047+.087*t*t*(3-2*t);
    return z>=-14.75;
  });
  result.inside=station();
  if(filming){
    const t0=await tick();
    for(let k=0;k<1;){
      k=Math.min(1,((await tick())-t0)/2450);
      const eased=k*k*(3-2*k);
      walker.pitch=.134+.12*eased;
    }
    await dwell(850);
  } else {
    status('Returning to the west porch');
    result.outward=await move('s',6500,()=>station()<=-26.93);
    result.outside=station();
    result.passed&&=result.inside>-15&&result.outside<-26.7&&
      [result.inward,result.outward].every(m=>m.displacement>11&&m.fps>=30&&!m.inputLost&&!m.collisions.length&&m.worst<=100);
  }
  return result;
}

// A separate take from the east colonnade. Both legs follow the real floor
// and the collision hulls. Only aim is directed, using distance to the dais.
export async function visitEast(game,tick,status,filming=false){
  const {walker,at,dwell,move,result}=movement(game,tick);
  const station=()=>{const p=at();return summitLocal(p.x,p.z)[1]};
  const pitch=z=>Math.atan2(2.65,z-.6);
  game.__enterWalk(...summitPoint(0,34),westYaw+Math.PI,pitch(34));
  await dwell(1350);
  status('East porch');
  if(filming)await dwell(930);
  let entered=false;
  const look=()=>{
    const z=station();
    walker.pitch=pitch(z);
    if(!entered&&z<24){entered=true;status('Approaching Athena')}
    return z;
  };
  result.inward=await move('w',11500,()=>look()<=9.75);
  result.inside=station();
  if(filming){
    const initial=walker.pitch,t=await tick();
    for(let k=0;k<1;){
      k=Math.min(1,(await tick()-t)/2270);
      walker.pitch=initial+(.491-initial)*k*k*(3-2*k);
    }
    await dwell(1520);
  }else{
    status('Back to the east porch');
    result.outward=await move('s',9800,()=>look()>=28.9);
    result.outside=station();
    result.passed=result.inside>8.5&&result.inside<10&&result.outside>28.5&&result.outside<30.5&&result.footsteps.length>=8&&
      [result.inward,result.outward].every(m=>m.displacement>18&&m.fps>=30&&!m.inputLost&&!m.collisions.length&&m.worst<=100);
  }
  return result;
}
