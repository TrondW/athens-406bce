// Hold location, landings, road and occupied footprint fixed. Only withdraw
// a destination from one search. Its owner can still set out from that lot.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {serviceRoutes,servicePath,serviceGroups} from './household-routes.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {frontagePlan} from '../src/city/frontage-life.js';
import {atticaGround} from '../src/world/attica-ground.js';

export function peak(rows){
  const counts=new Map();
  for(const [id] of rows)if(id>=0)counts.set(id,(counts.get(id)??0)+1);
  return [...counts].sort(([a,n],[b,m])=>m-n||a-b)[0]?.[0]??-1;
}
export function withdrawals(before,after,removed){
  assert.equal(before.length,after.length);
  assert.ok(removed>=0);
  const affected=[];
  for(const [i,[id,m]] of before.entries()){
    const [j,n]=after[i];
    if(id!==removed){assert.deepEqual(after[i],before[i]);continue}
    assert.ok(j!==removed&&(j===-1?n===null:j>=0&&Number.isFinite(n)&&n>=m));
    affected.push({i,j,old:m,now:n,extra:n===null?null:n-m});
  }
  return affected;
}
const groups=[...serviceGroups,['bread'],['produce']];
const hash=value=>createHash('sha256').update(value).digest('hex');
const pair=(p,i,k,network)=>k<5?p[14][k]:network.goods[k-5][i];
function stats(rows){
  const deltas=rows.filter(t=>t.extra!==null).map(t=>t.extra).sort((a,b)=>a-b);
  const q=p=>deltas[Math.ceil(p*deltas.length)-1]??null;
  return {starts:rows.length,unreachable:rows.length-deltas.length,extraMedian:q(.5),
    extra95:q(.95),extraMax:q(1),over500:deltas.filter(n=>n>500).length};
}
function by(rows,key,describe){
  const sets=Map.groupBy(rows,key);
  return [...sets].map(([id,rs])=>describe(id,rs)).sort((a,b)=>b.starts-a.starts);
}
export function scenario(lots,layout,life,k){
  const {parcels,network}=life;
  const before=parcels.map((p,i)=>pair(p,i,k,network));
  const removed=peak(before);
  const changed=lots.map((l,i)=>i===removed?{...l,role:null}:l);
  const store={},updated=serviceRoutes(changed,layout,store);
  const after=updated.map((row,i)=>k<5?row[k]:store.goods[k-5][i]);
  const rows=withdrawals(before,after,removed);
  const homes=rows.filter(t=>lots[t.i].role==='home');
  const destinations=by(rows,t=>t.j,(j,rs)=>({id:lots[j]?.id??null,role:lots[j]?.role??null,
    starts:rs.length,previous:before.filter(([id])=>id===j&&j>=0).length}));
  const districts=by(rows,t=>parcels[t.i][1],(area,rs)=>({area,...stats(rs),homes:rs.filter(t=>lots[t.i].role==='home').length}));
  const cases=by(homes.filter(t=>t.j>=0),t=>parcels[t.i][1],(area,rs)=>{
    const t=rs.toSorted((a,b)=>b.extra-a.extra||a.i-b.i)[0];
    return {area,starts:rs.length,id:lots[t.i].id,to:lots[t.j].id,old:t.old,now:t.now,extra:t.extra};
  });
  const result={roles:groups[k],removed:lots[removed].id,...stats(rows),homes:stats(homes),districts,destinations,cases,
    digest:hash(JSON.stringify(rows))};
  return {result,store,after,rows,removed};
}
export function grainRegister(layout,life,{result,store,rows,removed}){
  const {lots}=layout,{network}=life;
  const boards=new Map(frontagePlan(lots,{...layout,atticaGround}).map(b=>[b.id,b]));
  const vendors=[...new Set([removed,...rows.map(t=>t.j)])].filter(j=>j>=0).map(j=>{
    const l=lots[j],b=boards.get(l.id);
    return {id:l.id,street:l.access?.street,public:l.access?.public,board:b?[b.x,b.z]:null};
  });
  // Include the entrance actually selected each way. A different door at
  // the same property can change the first few metres of an errand.
  const entries=rows.map(({i,j,old,now,extra})=>{
    const l=lots[i];
    return [l.id,l.role,life.parcels[i][1],l.house.x,l.house.z,old,now,extra,
      lots[j]?.id??null,network.starts[2][i]!==store.starts[2][i]];
  });
  assert.deepEqual(network.points,store.points);
  return {digest:result.digest,vendors,
    columns:['lot','role','district','x','z','oldM','newM','addedM','destination','changedStart'],entries};
}
export async function study(grainOnly=false){
  const raw=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url));
  const life=JSON.parse(raw.toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan(),{lots}=layout;
  const store={},check=serviceRoutes(lots,layout,store);
  assert.deepEqual(lots.map(l=>l.id),life.parcels.map(p=>p[0]));
  assert.deepEqual(check,life.parcels.map(p=>p[14]));
  assert.deepEqual(store.goods,life.network.goods);
  // A changed start or turn can leave the rounded errand lengths intact.
  for(const key of ['points','starts','onward'])assert.deepEqual(store[key],life.network[key],key);
  if(grainOnly)return grainRegister(layout,life,scenario(lots,layout,life,2));
  const results=[];
  for(let k=0;k<groups.length;k++){
    const {result,store,after}=scenario(lots,layout,life,k);
    for(const c of result.cases){
      const i=lots.findIndex(l=>l.id===c.id),pts=servicePath(store,i,k);
      const m=pts.slice(1).reduce((sum,[x,z],j)=>sum+Math.hypot(x-pts[j][0],z-pts[j][1]),0);
      assert.ok(pts.length&&Math.abs(m-after[i][1])<.501);
    }
    results.push(result);
  }
  return {atlas:hash(raw),lots:lots.length,groups:results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const grain=process.argv.includes('--grain');
  console.log(JSON.stringify(await study(grain),null,grain?0:2));
}
