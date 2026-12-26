// Freeze an immutable prefix of the existing measurement without changing it.
// node docs/coordination/evidence/provision-census.mjs out/reconstruction/provision-... 150
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {coverageQueue,classify} from '../../../tools/household-census.mjs';
const [dir,raw]=process.argv.slice(2),n=Number(raw);
assert.ok(dir && Number.isSafeInteger(n) && n>0);
const sha=x=>createHash('sha256').update(x).digest('hex');
const file=p=>readFileSync(dir+'/'+p,'utf8');
const env=JSON.parse(file('manifest.json')),status=JSON.parse(file('progress.json'));
assert.ok(status.checked>=n && n<=env.scheduled);
assert.equal(status.started,env.started);
for(const [p,h] of Object.entries(env.inputs))assert.equal(sha(readFileSync(p)),h,p);
const life=JSON.parse(readFileSync('docs/Reconstruction.html','utf8').split('id="data">')[1].split('</script>')[0]).scene.life;
const {queue,same,omitted}=coverageQueue(life);
assert.equal(sha(JSON.stringify(queue)),env.queueHash);
assert.deepEqual(same,env.same);
assert.deepEqual(omitted,env.omitted);
const prefix=file('walks.jsonl').split('\n').slice(0,n);
assert.equal(prefix.length,n);
const rows=prefix.map(JSON.parse);
let ticks=0,walked=0;
const pairs=rr=>new Set(rr.map(x=>x.i+'/'+x.j)).size;
const unique=rr=>new Set(rr.map(x=>x.i)).size;
for(const [i,row] of rows.entries()){
  for(const [key,v] of Object.entries(queue[i]))assert.equal(row[key],v);
  assert.equal(row.startTick,ticks);
  assert.ok(Number.isSafeInteger(row.ticks) && row.ticks>=0);
  if(row.status==='shared endpoint')assert.equal(row.ticks,0);
  else{
    assert.ok(row.ticks>0);
    assert.equal(classify(row),row.status);
    assert.ok(Number.isFinite(row.moved) && row.moved>=0);
    walked+=row.moved;
  }
  ticks+=row.ticks;
}
const group=(rr,key)=>Object.fromEntries(Object.entries(Object.groupBy(rr,key)).map(([k,subset])=>[k,{
  rows:subset.length,pairs:pairs(subset),origins:unique(subset),...Object.fromEntries(Object.entries(Object.groupBy(subset,r=>r.status)).map(([k,v])=>[k,v.length]))
}]));
const summary={rows:n,pairs:pairs(rows),origins:unique(rows),ticks,walked,above200mm:rows.filter(r=>r.jump>.2).length,
  contactRecords:rows.filter(r=>Object.keys(r.contacts??{}).length).length,
  byStatus:group(rows,r=>r.status),byService:group(rows,r=>env.classes[r.k]),byOrigin:group(rows,r=>r.district)};
const manifest={...env,same:same.length,omitted:omitted.length};
console.log(JSON.stringify({dir,manifest,manifestSha:sha(file('manifest.json')),prefixSha:sha(prefix.join('\n')+'\n'),summary,rows},null,1));
