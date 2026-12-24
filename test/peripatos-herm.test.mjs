import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {servicePath} from '../tools/household-routes.mjs';
import {pedestrianLine} from '../tools/pedestrian-line.mjs';
import {evidence,needs,record} from './support/evidence.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const {network,parcels}=JSON.parse(read('docs/Reconstruction.html').split('id="data">')[1].split('</script>')[0]).scene.life;
const junction=([x,z])=>x===-75&&z===165;

// The city herm radius is 0.42 times the 1.65 m crowd exclusion radius.
// Project the centre onto the full line, not just its endpoints.
function gap(line){
  let min=Infinity;
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
    const u=Math.max(0,Math.min(1,((-72-x)*dx+(168-z)*dz)/(dx*dx+dz*dz||1)));
    min=Math.min(min,Math.hypot(x+dx*u+72,z+dz*u-168)-1.65*.42-.50);
  }
  return min;
}

test('all Peripatos approaches to the crossroads keep a metre-wide carrier clear',()=>{
  let active=0,offered=0,exposed=0;
  for(let i=0;i<parcels.length;i++)for(let k=0;k<7;k++){
    const path=servicePath(network,i,k);
    const [provider]=k<5?parcels[i][14][k]:network.goods[k-5][i];
    if(provider>=0)offered++;
    if(!path.length)continue;
    active++;
    const j=path.findIndex(junction);
    if(j<1||j===path.length-1)continue;
    const walked=pedestrianLine(path);
    const [x,z]=walked[j];
    assert.deepEqual(walked[0],path[0]);
    assert.deepEqual(walked.at(-1),path.at(-1));
    assert.ok(gap(walked)>.17);
    const reversed=pedestrianLine(path.toReversed()).reverse();
    assert.ok(Math.hypot(x-reversed[j][0],z-reversed[j][1])<1e-8);
    const near=path[j-1][0]>-72&&path[j-1][1]<190||path[j+1][0]>-72&&path[j+1][1]<190;
    if(!near){
      assert.ok(Math.hypot(x+75,z-165)>=1.11999);
      continue;
    }
    exposed++;
    const previous=walked.with(j,[-75+(x+75)*1.12/.90,165+(z-165)*1.12/.90]);
    assert.ok(gap(previous)<-.035&&gap(previous)>-.036);
  }
  assert.equal(active,offered);
  assert.ok(exposed>0);
  // Until D34 the Itonian road left from this corner, away from the herm. No
  // errand takes that turn now. It would still keep the full distance.
  const south=pedestrianLine([[-84.852941,159.088235],[-75,165],[-61.85,191.3]]);
  assert.ok(Math.hypot(south[1][0]+75,south[1][1]-165)>=1.11999);
});

const first=evidence('lane-reader-walk-20261218.json'),again=evidence('peripatos-returns-20261218.json');
test('the complete 8122 bread walk can be reversed with the wider carrying allowance',needs(first,again),()=>{
  const earlier=record(first),current=record(again);
  const key=t=>[t.id,t.k,t.that,t.provider,t.d,t.load];
  assert.deepEqual(current.trials.map(key),earlier.trials.map(key));
  assert.equal(earlier.trials.find(t=>t.id===8122&&t.k===5&&t.load).contacts['prop:herm-pedestal'].hits,25);
  assert.equal(current.trials.length,30);
  assert.equal(current.trials.filter(t=>t.load).length,9);
  for(const t of current.trials){
    assert.ok(t.clean&&t.turn>0&&t.finish<=.08);
    assert.deepEqual(t.contacts,{});
    assert.equal(t.spawn+t.air,0);
  }
});
