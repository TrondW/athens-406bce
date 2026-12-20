// Replay an isolated pair of generated files without installing either.
// node tools/lane-replay.mjs builder.js paths.js /tmp/fresh-result.json
// node tools/lane-replay.mjs --verify
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const hash=s=>createHash('sha256').update(s).digest('hex');
const archive=file=>new URL('../docs/coordination/evidence/'+file,import.meta.url);
const {candidate}=JSON.parse(readFileSync(archive('lane-probe-20261218.json')));
const self=hash(readFileSync(new URL(import.meta.url)));
const [source,paths,out]=process.argv.slice(2);
function compare({loaded,run,replay}){
  assert.equal(replay,self);
  assert.equal(run.variant,'installed');
  assert.equal(run.hashes.baseline,loaded.builder);
  assert.equal(run.hashes.trial,loaded.builder);
  assert.equal(run.hashes.rig,candidate.hashes.rig);
  assert.equal(run.hashes.worldSetup,candidate.hashes.worldSetup);
  assert.equal(run.speed,candidate.speed);
  for(const k of ['trunks','carts','radius','animals','people','playerBraking'])assert.equal(run.world[k],candidate.world[k]);
  assert.deepEqual(run.walks,candidate.walks);
  assert.equal(run.flights.length,5);
  for(const [k,{name,...f}] of run.flights.entries()){
    const {name:oldIndex,...old}=candidate.flights[k];
    assert.deepEqual(f,old);
    console.log(f.id,'receiving route',oldIndex,'->',name);
  }
  console.log('Matched',run.walks.length,'trial records and all five approaches.');
}
if(source==='--verify'){
  const data=JSON.parse(readFileSync(archive('lane-replay-20261218.json')));
  assert.match(data.loaded.builder,/^75a3e660/);
  assert.match(data.loaded.routes,/^e6c39a7b/);
  assert.match(data.run.world.routeHash,/^3a431cc0/);
  assert.deepEqual(data.run.flights.map(f=>f.name),[786,786,4036,4036,3578]);
  compare(data);
}else{
  assert.ok(source&&paths&&out&&!existsSync(out),'Supply builder, paths and a new output path');
  const code=readFileSync(paths,'utf8');
  const loaded={builder:hash(readFileSync(source)),routes:hash(code)};
  const route=new URL('../src/city/residential-paths.js',import.meta.url).href;
  const tmp=mkdtempSync(join(tmpdir(),'athens-replay-')),file=join(tmp,'walks.json');
  let calls=0;
  registerHooks({load(url,ctx,next){
    if(url!==route)return next(url,ctx);
    calls++;
    return {shortCircuit:true,format:'module',source:code};
  }});
  try{
    process.argv.splice(2,Infinity,'--installed','--source='+source,'--walk','--carts','--out='+file);
    await import('./lane-probe.mjs');
    assert.equal(calls,1);
    // The common service harness uses readFileSync to stamp the checkout.
    // Preserve its truthful disk identity separately from the injected bytes.
    const data={loaded,replay:self,run:JSON.parse(readFileSync(file))};
    compare(data);
    writeFileSync(out,JSON.stringify(data,null,1)+'\n',{flag:'wx'});
  }finally{
    rmSync(tmp,{recursive:true,force:true});
  }
}
