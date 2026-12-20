// Counterfactual only. Read the existing paths as destinations and change
// the trial flights only in memory, before constructing the collision world.
// node tools/lane-probe.mjs [--control|--rejected|--installed] [--walk --carts] [--source=path] [--out=path]
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';


const host=new URL('../src/city/athens_neighborhoods.js',import.meta.url);
const service=new URL('service-walk.mjs',import.meta.url);
const sha=s=>createHash('sha256').update(s).digest('hex');
const control=process.argv.includes('--control');
const rejected=process.argv.includes('--rejected');
const installed=process.argv.includes('--installed');
assert.ok([control,rejected,installed].filter(Boolean).length<=1,'Pick one variant');
const variant=control?'control':rejected?'rejected':installed?'installed':'candidate';
const source=process.argv.find(x=>x.startsWith('--source='))?.slice(9)??host;
const baseline=readFileSync(source,'utf8');
const rows=[
  // upper x, z, old steps, trial steps, rear, side, depth factor, width
  [-642.349,-603.775,9,9,false,0,.8,1.72],
  [-637.232,-605.336,9,6,false,0,.85,1.72],
  [121.03,274.889,6,6,false,0,.83],
  [123.073,270.981,12,12,false,0,.83],
  [-671.136,144.269,12,12,false,-1,.83],
];
const routes=[
  // landing, existing receiving landing, junction index, additions before junction
  [1458,1460,0,[[-639.58,-604.385],[-639.76,-605.32]]],
  [1460,1460,0,[]],
  [8122,8028,0,[[122.646973,273.133801],[123.8,274.8]]],
  [8028,8028,0,[]],
  [6978,7069,1,[[-673.9,140.95],[-674.35,142.2],[-674.25,143.75]]],
];
// Keep the first unsuccessful flight pair repeatable. Its neighbour had
// support gaps at the top, even though the lane footprint was clear.
if(rejected){
  rows[0][7]=rows[1][7]=1.88;
  rows[1][6]=.8;
  routes[0][3]=[[-639.575,-604.37],[-639.79,-605.46]];
}
function trialSource(text){
  const edits=[
    ['const facingFlights = [','const facingFlights = [\n  '+rows.map(r=>JSON.stringify(r)+',').join('\n  ')],
    ['!sideAccess&&facingFlights.find(([x,z,n,,rear])=>','facingFlights.find(([x,z,n,,rear,side=0])=>side===sideAccess&&'],
    ['const scaleZ=fitted ? .83 : 1;','const scaleZ=fitted ? fitted[6]??.83 : 1;\n    if(fitted?.[7])stairW=fitted[7];'],
  ];
  for(const [a,b] of edits){
    assert.equal(text.split(a).length,2,'Recheck trial hook '+a);
    text=text.replace(a,b);
  }
  return text;
}
const result={variant,flights:[],walks:[]};
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const trials=new Map();
async function inspect(){
  const {cityLayout}=await import('../pipeline/residential-paths.mjs');
  const {prepareNeighborhoodPlan}=await import(host);
  const {residentialPaths,routedLandings}=await import('../src/city/residential-paths.js');
  const {crossesFootprint}=await import('../pipeline/narrow-passages.mjs');
  const {atticaGround}=await import('../src/world/attica-ground.js');
  const {isInsideThemistocleanWall,CIVIC_EXCLUSIONS,ANCIENT_STREAMS,distToPolylineWithTangent}=await import('../src/city/athens_master_plan.js');
  const {openDrain}=await import('../src/world/agora-drain.js');
  function valid(x,z){
    return isInsideThemistocleanWall(x,z)&&
      !CIVIC_EXCLUSIONS.some(({cx,cz,rx,rz})=>((x-cx)/(rx+1))**2+((z-cz)/(rz+1))**2<=1)&&
      distToPolylineWithTangent(x,z,ANCIENT_STREAMS.eridanos.pts).dist>ANCIENT_STREAMS.eridanos.width/2+2.3&&
      distToPolylineWithTangent(x,z,ANCIENT_STREAMS.ilissos.pts).dist>23&&
      distToPolylineWithTangent(x,z,openDrain.pts).dist>2;
  }
  const {obstacles,landings}=await cityLayout(),{stairTiers,stairBases}=prepareNeighborhoodPlan();
  for(const [k,[id,receiver,j,addons]] of routes.entries()){
    const name=routedLandings.indexOf(receiver),mouth=residentialPaths[name].pts;
    if(installed&&addons.length)assert.deepEqual(residentialPaths[routedLandings.indexOf(id)].pts,[...addons,mouth[j]]);
    const {x,z,rotY,width}=landings[id],s=Math.sin(rotY),c=Math.cos(rotY),foot=[x,z];
    const at=(t,a=0)=>[x+s*t+c*a,z+c*t-s*a];
    const stair=stairBases.find(b=>dist([b.cx+s*b.halfD,b.cz+c*b.halfD],foot)<.001);
    const run=2*stair.halfD,origin=at(-run);
    const [u,v,n,m,,side,ratio,w]=rows[k];
    assert.ok(dist([u,v],origin)<.001,'Shifted head '+id);
    const tier=stairTiers.find(t=>t.nSteps===(control?n:m)&&t.sideAccess===side&&
        t.placements.some(p=>dist([p.x,p.z],origin)<.001));
    const p=tier.placements.find(p=>dist([p.x,p.z],origin)<.001);
    assert.equal(p.scaleZ,control?1:ratio);
    if(!control&&w)assert.equal(width,w);
    const rise=.185*p.scaleY,step=tier.nSteps;
    const low=Math.min(...[[0,0],[0,-.31],[0,.31],[.18,0]].map(([t,a])=>atticaGround(...at(t,a))));
    const first=p.y-(step-1)*rise-low;
    const lane=[...(control?[]:addons),mouth[j]];
    const near=obstacles.filter(box=>dist(foot,[box.cx,box.cz])<9+Math.hypot(box.halfW,box.halfD));
    const geometry=[];
    for(let i=0;i<lane.length;i++){
      const start=i?lane[i-1]:foot,target=lane[i],length=dist(start,target),count=Math.ceil(length/.01);
      let lo=0,hi=3,h=atticaGround(...start),grade=0;
      // Omit only the traveller's own flight on the transfer from the
      // last tread. Every segment of new wear must clear every flight.
      const blockers=i?near:near.filter(b=>b!==stair);
      while(hi-lo>1e-7){
        const r=(lo+hi)/2;
        if(blockers.some(b=>crossesFootprint(...start,...target,b,r)))hi=r;else lo=r;
      }
      for(let j=0;j<=count;j++){
        const [a,b]=target.map((u,k)=>start[k]+(u-start[k])*j/count),y=atticaGround(a,b);
        assert.ok(valid(a,b)&&y>0);
        grade=Math.max(grade,Math.abs(y-h)*count/length);h=y;
      }
      geometry.push({length,clear:lo,grade});
    }
    const turn=mouth[j+1];
    trials.set(id,{id,at,run,lane,turn});
    const transfer=geometry.shift();
    const yaw=rotY;
    const going=(side ? .278 : .31)*p.scaleZ;
    const box=({cx,cz,halfW,halfD,rotY})=>({cx,cz,halfW,halfD,rotY});
    result.flights.push({id,origin,foot,yaw,run,step,going,width,rise,first,receiver,name,lane,turn,transfer,geometry,
      stair:box(stair),near:near.filter(b=>b!==stair).map(box)});
  }
}

function walk({walker,traffic,followGateRoute,walkableHeightAt}){
  result.speed=walker.strollSpeed;
  let clock=0;
  for(const {id,at,run,lane,turn} of trials.values()){
    for(const hz of [30,60,90])for(const side of [0,-.12,.12]){
      const pts=[at(.12-run,side),at(0,side),...lane,turn];
      walker.keys.clear();
      const {record,advance,targets}=followGateRoute(walker,pts,.08);
      walker.keys.add('alt');
      let firstAir,paused=0,deviation=0;
      function offLine(x,z){
        let min=Infinity;
        for(let k=1;k<pts.length;k++){
          const [a,b]=pts[k-1],dx=pts[k][0]-a,dz=pts[k][1]-b;
          const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
          min=Math.min(min,Math.hypot(x-a-u*dx,z-b-u*dz));
        }
        return min;
      }
      for(let f=0;f<hz*45;f++){
        const last=record.moved;
        walker.update(1/hz);
        traffic?.update(clock+=1/hz,1/hz,walker.worldPos,walker.active);
        deviation=Math.max(deviation,offLine(walker.worldPos.x,walker.worldPos.z));
        if(!walker._isGrounded&&!firstAir)firstAir=[walker.worldPos.x,walker.worldPos.z];
        if(advance())break;
        paused=record.moved-last<.0002?paused+1:0;
        if(paused>=3*hz)break;
      }
      const {ticks,spawn,moved,turn:reversal,air,step,contacts,finish}=record;
      const clean=spawn===0&&finish<=.08&&reversal>0&&!air&&!Object.keys(contacts).length;
      const stop=targets.length?[walker.worldPos.x,walker.worldPos.z,targets[0]]:undefined;
      result.walks.push({id,hz,side,deviation,ticks,spawn,moved,reversal,air,firstAir,step,contacts,finish,clean,stop});
    }
  }
  // Sample only after all returns, keeping the live cache order unaltered.
  for(const {id,at,run} of trials.values()){
    const scan=[];
    for(const side of [0,-.12,.12]){
      let peak=0,atPeak=0,last=walkableHeightAt(...at(-run+.12,side));
      for(let t=.121;t<=run+.03;t+=.001){
        const y=walkableHeightAt(...at(t-run,side));
        if(Math.abs(y-last)>peak){peak=Math.abs(y-last);atPeak=t;}
        last=y;
      }
      scan.push({side,peak,atPeak});
    }
    result.flights.find(f=>f.id===id).scan=scan;
  }
}
{
  const text=control||installed?baseline:trialSource(baseline);
  result.hashes={baseline:sha(baseline),trial:sha(text),rig:sha(readFileSync(new URL(import.meta.url))),world:sha(readFileSync(service))};
  registerHooks({load(url,ctx,next){
    if(url===host.href)return {format:'module',shortCircuit:true,source:text};
    if(url===service.href){
      const prelude=readFileSync(service,'utf8').match(/^[\s\S]*?\nprint\(\{utc:[^\n]+?\}\);\n/)?.[0];
      assert.ok(prelude,'Recheck service walk metadata');
      result.hashes.worldSetup=sha(prelude);
      const setup=prelude.replace('print({utc:', 'const metadata=({utc:');
      return {format:'module',shortCircuit:true,source:setup+
        "export {walker,traffic,followGateRoute,walkableHeightAt,metadata};"};
    }
    return next(url,ctx);
  }});
  await inspect();
  if(process.argv.includes('--walk')){
    const world=await import(service);
    result.world=world.metadata;
    walk(world);
  }
  const json=JSON.stringify(result,(k,v)=>typeof v==='number'?+v.toFixed(7):v);
  const output=process.argv.find(x=>x.startsWith('--out='))?.slice(6);
  if(output)writeFileSync(output,json+'\n',{flag:'wx'});else console.log(json);
  if(!control&&!rejected){
    for(const flight of result.flights){
      assert.ok(flight.rise<=.22&&flight.first<=.22);
      for(const edge of [flight.transfer,...flight.geometry])
        assert.ok(edge.clear>=.548&&edge.grade<=.46,'Recheck approach '+flight.id);
      for(const scan of flight.scan??[])assert.ok(scan.peak<=.22,'Tread support '+flight.id);
    }
    for(const t of result.walks)assert.ok(t.clean&&t.deviation<.08,'Recheck walk '+t.id);
  }
}
