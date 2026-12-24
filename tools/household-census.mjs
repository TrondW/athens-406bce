// Low priority, one scene, one controller. Check each *existing* assignment
// between points of wear. No new road, final seller step or access permission.
// node tools/household-census.mjs --carts --limit=24 --duty=.5
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,existsSync,mkdirSync,renameSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {pedestrianLine} from './pedestrian-line.mjs';
import {servicePath} from './household-routes.mjs';
import {followGateRoute} from './west-gates-route.js';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=o=>JSON.stringify(o);
const names=['water','worship','grain','food','craft','bread','produce'];
export function coverageQueue({network,parcels}){
  const buckets=new Map(),omitted=[],same=[],cut=[];
  const none=([j,m])=>j===-1&&m===null;
  for(const [i,p] of parcels.entries()){
    const pairs=[...p[14],...network.goods.map(g=>g[i])];
    assert.equal(pairs.length,names.length);
    if(pairs.every(none)){
      omitted.push({id:p[0],access:p[12]??'outside'});continue;
    }
    for(const [k,[j,m]] of pairs.entries()){
      // D34 moved the wall and its roads. A household can lose one errand and keep the rest.
      if(none([j,m])){cut.push([i,k]);continue}
      assert.ok(j>=0&&j<parcels.length&&Number.isInteger(m)&&m>=0);
      const q=parcels[j],entry={i,j,k,m,id:p[0],district:p[1],role:p[2],access:p[12],to:q[0],publicFront:q[6]};
      if(j===i){assert.equal(m,0);same.push([i,k]);continue}
      const key=[p[1],k,p[2]].join('/');
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(entry);
    }
  }
  // Start each district, errand type and occupation early. Alternate long
  // walks with short walks. Source indices make ties deterministic.
  for(const b of buckets.values())b.sort((a,b)=>a.m-b.m||a.i-b.i);
  const queue=[];
  for(let round=0;buckets.size;round++)for(const [key,b] of buckets){
    queue.push(round%2?b.shift():b.pop());
    if(!b.length)buckets.delete(key);
  }
  assert.equal(omitted.length*7+cut.length+same.length+queue.length,parcels.length*7);
  return {queue,same,omitted,cut};
}
export function idleRequired(events){
  const pacing=events.findLast(e=>e.id==='pacing'&&['claim','release','resume','block','submit','pass','return'].includes(e.action));
  return !!pacing&&['claim','resume'].includes(pacing.action);
}
export function classify(r){
  if(r.obstruction||!Number.isInteger(r.turn)||r.turn<=0||
      !Number.isFinite(r.finish)||r.finish<0||r.finish>.17)return 'stopped';
  if(r.spawn!==0||r.air!==0||!r.contacts||Object.keys(r.contacts).length)return 'contact';
  if(!Number.isFinite(r.jump)||r.jump<0||r.jump>.2)return 'support';
  return 'clear';
}
async function exercise({walker,traffic,read,signature,walkableHeightAt:floor}){
  assert.equal(traffic?.cartCount,6);
  const arg=(key,otherwise)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.split('=').slice(1).join('=')??otherwise;
  const limit=Number(arg('limit',24)),until=Date.parse(arg('until',new Date(Date.now()+3600_000).toISOString()));
  assert.ok(Number.isInteger(limit)&&limit>0&&until>Date.now());
  const duty=Number(arg('duty',.5));
  assert.ok(Number.isFinite(duty)&&duty>=.05&&duty<=1);
  const atlas='docs/Reconstruction.html',paths='src/city/residential-paths.js';
  const inputs=Object.fromEntries([atlas,paths,'tools/household-census.mjs','tools/service-walk.mjs','tools/household-routes.mjs',
    'tools/west-gates-route.js','tools/pedestrian-line.mjs','src/city/athens_neighborhoods.js','src/core/walker_controller.js',
    'src/core/collision_world.js','src/living/cart-motion.js','src/living/crowds.js','src/city/cart-routes.js',
    'src/world/athens_flora.js','src/city/athens_master_plan.js','src/city/athens_roads.js','src/city/access-doors.js',
    'src/living/living_traffic.js','src/city/street-supplies.js','tools/city-geometry.mjs','src/world/athens_heightfield.js',
    'src/data/doorway-herm.bin','src/city/athens_living_props.js','src/world/attica-ground.js','src/city/frontage-life.js']
    .map(p=>[p,signature('/'+p)]));
  const tag=inputs[paths].slice(0,8);
  const {sources}=JSON.parse(read('/docs/coordination/evidence/lanes-'+tag+'.json'));
  assert.equal(inputs[paths],sources[paths]);
  assert.equal(inputs[atlas],sources[atlas]);
  const {scene:{life}}=JSON.parse(read('/'+atlas).toString().split('id="data">')[1].split('</script>')[0]);
  const {queue,same,omitted,cut}=coverageQueue(life);
  const started=new Date().toISOString(),dir='out/reconstruction/provision-'+tag+'-'+started.replace(/[-:.]/g,'');
  mkdirSync(dir);
  const file=name=>dir+'/'+name;
  const total=Math.min(limit,queue.length);
  const env={started,until:new Date(until).toISOString(),duty,inputs,people:false,carts:traffic.cartCount,radius:walker.playerRadius,
    classes:names,available:queue.length,distinctPairs:new Set(queue.map(r=>r.i+'/'+r.j)).size,
    scheduled:total,same,omitted,cut,queueHash:sha(json(queue))};
  writeFileSync(file('manifest.json'),json(env)+'\n',{flag:'wx'});
  console.log('Measurements in '+dir);
  let ticks=0,checked=0,lastCheck=0,mode='running';
  const byService={},byDistrict={},statuses={},firstFailure={},pairs=new Set();
  const summary=()=>({started,updated:new Date().toISOString(),mode,dir,scheduled:total,available:queue.length,
    same:same.length,omitted:omitted.length,cut:cut.length,checked,distinctPairs:pairs.size,ticks,statuses,byService,byDistrict,firstFailure});
  function save(){
    writeFileSync(file('progress.tmp'),json(summary())+'\n');
    renameSync(file('progress.tmp'),file('progress.json'));
  }
  const inc=(a,k)=>a[k]=(a[k]??0)+1;
  const split=(obj,key,result)=>inc(obj[key]??={},result);
  save();
  for(const r of queue.slice(0,total)){
    if(Date.now()>=until){mode='time limit';break}
    if(existsSync(file('STOP'))){mode='stopped by owner';break}
    if(Date.now()-lastCheck>=15000){
      while(existsSync(file('PAUSE'))||idleRequired(JSON.parse(read('/docs/coordination/events.json')))){
        mode='paused';save();
        if(Date.now()>=until||existsSync(file('STOP')))break;
        await delay(15000);
      }
      if(Date.now()>=until||existsSync(file('STOP'))){mode='stopped while paused';break}
      mode='running';lastCheck=Date.now();
      const changed=Object.keys(inputs).filter(p=>signature('/'+p)!==inputs[p]);
      if(changed.length){mode='changed inputs '+changed.join(', ');break}
    }
    const began=performance.now();
    const points=servicePath(life.network,r.i,r.k);
    const metres=points.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-points[i][0],z-points[i][1]),0);
    assert.ok(Math.abs(metres-r.m)<.501&&points.length>=1);
    const startTick=ticks;
    let result;
    if(points.length===1)result={status:'shared endpoint'};
    else {
      const line=pedestrianLine(points);
      walker.keys.clear();
      const {record,advance,targets}=followGateRoute(walker,line,.17);
      let still=0,prev=floor(...line[0]),jump=0,at;
      for(let i=0;i<60*(2*metres/walker.strollSpeed+30);i++){
        const [u,v]=targets[0];
        if(Math.hypot(u-walker.worldPos.x,v-walker.worldPos.z)<1)walker.keys.add('alt');
        else walker.keys.delete('alt');
        const before=record.moved;
        walker.update(1/60);
        traffic.update(++ticks/60,1/60,walker.worldPos,walker.active);
        const {x,z}=walker.worldPos,y=floor(x,z);
        assert.ok([x,z,y,prev].every(Number.isFinite),'Invalid walking sample');
        if(Math.abs(y-prev)>jump){jump=Math.abs(y-prev);at=[x,z,prev,y,i+1]}
        prev=y;
        if(advance())break;
        still=record.moved-before<.0002?still+1:0;
        if(still>480)break;
      }
      const {turn,finish,moved,contacts,spawn,air,step}=record;
      const obstruction=targets.length?[walker.worldPos.x,walker.worldPos.z,...targets[0]]:undefined;
      result={turn,finish,moved,contacts,spawn,air,step,jump,at:jump>.2?at:undefined,obstruction};
      result.status=classify(result);
    }
    const row={...r,startTick,ticks:ticks-startTick,...result};
    appendFileSync(file('walks.jsonl'),json(row)+'\n');
    checked++;pairs.add(r.i+'/'+r.j);
    inc(statuses,result.status);
    split(byService,names[r.k],result.status);split(byDistrict,r.district,result.status);
    if(result.status!=='clear')firstFailure[result.status]??=row;
    save();
    // Yield the host between complete walks. Keep simulation time contiguous.
    if(checked<total&&duty<1)await delay(Math.max(0,Math.min(until-Date.now(),(performance.now()-began)*(1/duty-1))));
  }
  if(checked===total)mode=total===queue.length?'complete':'sample complete';
  save();
  console.log(json(summary()));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const entry=new URL('./service-walk.mjs',import.meta.url);
  const hook=registerHooks({load(url,ctx,next){
    const loaded=next(url,ctx);
    if(url!==entry.href)return loaded;
    const branch="if(process.argv.includes('--grain-carry')){",src=loaded.source.toString();
    assert.equal(src.split(branch).length,2);
    return {...loaded,source:src.replace(branch,'if(true){await globalThis.householdCensus({walker,traffic,read,signature,walkableHeightAt})}else '+branch)};
  }});
  globalThis.householdCensus=exercise;
  try{await import(entry.href)}finally{hook.deregister();delete globalThis.householdCensus;}
}
