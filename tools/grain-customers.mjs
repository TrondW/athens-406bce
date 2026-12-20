// Compare the proposed grain supply with a single changed use on the same
// streets. Writes only to stdout. No ancient trading addresses are implied.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {serviceRoutes,servicePath} from './household-routes.mjs';
const html=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8');
const {parcels,network}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]).scene.life;
await cityLayout(false);
const layout=prepareNeighborhoodPlan(),{lots}=layout;
assert.deepEqual(lots.map(l=>l.id),parcels.map(p=>p[0]));
const former=lots.findIndex(l=>l.id==='lot-4456--2207');
assert.equal(lots[former].access.public,false);
assert.equal(lots[former].role,'textiles');
const comparison=lots.map((lot,i)=>i===former?{...lot,role:'grain'}:lot);
const old=serviceRoutes(comparison,layout),customers=[];
for(const [i,groups] of old.entries()){
  const [k,prior]=groups[2];
  if(k!==former)continue;
  const [j,current]=parcels[i][14][2];
  assert.ok(j>=0&&j!==former&&lots[j].access.public&&lots[j].role==='grain');
  assert.equal(parcels[j][12],'front');
  const points=servicePath(network,i,2);
  const length=points.slice(1).reduce((a,[x,z],n)=>a+Math.hypot(x-points[n][0],z-points[n][1]),0);
  assert.ok(Math.abs(length-current)<=.501);
  customers.push({id:lots[i].id,prior,to:lots[j].id,current,end:points.at(-1)});
}
console.log(JSON.stringify(customers));
