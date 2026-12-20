import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm,symlink,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import http from 'node:http';
import {localOrigin,localPath,observedResourceURL,localFingerprint,servedFingerprint,freezeManifest,validateManifest,reconcileManifest} from '../tools/athens-field-manifest.mjs';
const before='2026-12-18T18:00:00.000Z',startedAt='2026-12-18T18:01:00.000Z',finishedAt='2026-12-18T18:02:00.000Z',after='2026-12-18T18:03:00.000Z';
const pin='1'.repeat(64);
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),'athens-field-manifest-'));
 await writeFile(join(dir,'main.js'),'ABC');await writeFile(join(dir,'index.html'),'PAGE');await writeFile(join(dir,'a b.js'),'DEF');
 const state={requests:[],paths:new Map(),hang:false};
 const server=http.createServer(async(req,res)=>{
  state.requests.push(req.url);
  if(state.hang)return;
  if(state.paths.has(req.url)){
   const other=state.paths.get(req.url);res.writeHead(other.code??200,other.headers??{});res.end(other.body??'');return;
  }
  try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));const body=await readFile(join(dir,path));res.writeHead(200,{'Content-Length':body.length,'Cache-Control':'no-store'});res.end(body)}
  catch{res.writeHead(404);res.end('missing')}
 });
 try{await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)})}
 catch(error){await rm(dir,{recursive:true,force:true});throw error}
 t.after(async()=>{server.closeAllConnections();await new Promise(res=>server.close(res));await rm(dir,{recursive:true,force:true})});
 const origin='http://127.0.0.1:'+server.address().port;
 const entries=[{path:'main.js',role:'observed'},{path:'index.html',role:'boundary-only'}];
 const manifest=await freezeManifest({base:dir,origin,entries,now:()=>before});
 const report={origin,startedAt,finishedAt,resourceTimingTruncationSuspected:false,errors:[],failedResources:[],resources:[{url:origin+'/main.js?mode=arch',status:200,decodedBodySize:3}]};
 const reconcile=over=>reconcileManifest({base:dir,manifest,report,manifestFileSha256:pin,expectedManifestFileSha256:pin,reportFileSha256:'2'.repeat(64),now:()=>after,...over});
 return {dir,state,origin,entries,manifest,report,reconcile};
}
const kinds=r=>r.issues.map(x=>x.kind);
test('exact loopback origin only; reject aliases, external origins, paths and credentials',()=>{
 for(const origin of ['http://localhost:8899','http://127.0.0.1:8899','http://[::1]:8899'])assert.equal(localOrigin(origin),origin);
 for(const bad of ['https://localhost:8899','http://example.com','http://127.1:8899','http://localhost:8899/','http://localhost:8899/a','http://a@localhost:8899','http://127.0.0.2','http://localhost:8899?q=x','http://localhost:8899#x'])assert.throws(()=>localOrigin(bad));
});
test('reject raw/encoded traversal, separators, double encoding and origin confusion before URL normalization',()=>{
 const origin='http://127.0.0.1:8899';
 for(const p of ['../x','a/../x','a/%2e%2e/x','a/%252e%252e/x','a/%2f/x','a/%5c/x','a//x','a/./x','a/%00','a/%3f','a/%23','','a b.js','foo#secret','a\\b','main.js?'])assert.throws(()=>observedResourceURL(origin+'/'+p,origin),p);
 for(const u of ['http://127.0.0.1:8898/main.js','http://localhost:8899/main.js','http://127.0.0.1:8899@bad.test/main.js','data:text/plain,xx','file:///a'])assert.throws(()=>observedResourceURL(u,origin));
 assert.deepEqual(observedResourceURL(origin+'/a%20b.js?variant=2',origin),{path:'a b.js',url:origin+'/a%20b.js?variant=2'});
 for(const p of ['/absolute','../a','a/../b','a\\b','a/%2e','a//b'])assert.throws(()=>localPath(p));
});
test('matching frozen manifest, actual recorded URL, local and served bytes',async t=>{
 const f=await fixture(t);const r=await f.reconcile();assert.equal(r.boundaryReconciliationPass,true);assert.equal(r.externallyPinnedManifest,true);assert.equal(r.recordCount,1);
 assert.equal(r.requiredObserved,1);assert.equal(r.successfulObserved,1);assert.equal(r.boundaryOnly,1);
 assert.deepEqual(f.state.requests,['/index.html','/main.js','/index.html','/main.js?mode=arch']);assert.equal(r.current[1].served[0].url,f.report.resources[0].url);
 assert.match(r.limitation,/not their earlier response bytes/);
});
test('local and served bytes changed since freeze even if they still agree with each other',async t=>{
 const f=await fixture(t);await writeFile(join(f.dir,'main.js'),'GHI');const r=await f.reconcile();assert.equal(r.boundaryReconciliationPass,false);assert.deepEqual(kinds(r),['local-changed','served-changed']);
});
test('actual query returns different bytes; freeze canonical path cannot certify it',async t=>{
 const f=await fixture(t);f.state.paths.set('/main.js?mode=arch',{body:'BAD'});const r=await f.reconcile();assert.equal(r.boundaryReconciliationPass,false);assert.deepEqual(kinds(r),['served-changed']);
});
test('naked query cannot be silently re-fetched as a different request target',async t=>{
 const f=await fixture(t);const report={...f.report,resources:[{url:f.origin+'/main.js?',status:200}]};
 const beforeCount=f.state.requests.filter(p=>p==='/main.js').length;
 const r=await f.reconcile({report});assert.ok(kinds(r).includes('invalid-resource'));assert.ok(kinds(r).includes('missing-resource'));
 assert.equal(f.state.requests.filter(p=>p==='/main.js').length,beforeCount);assert.ok(!f.state.requests.includes('/main.js?'));
});
test('pre-capture freeze refuses missing or different HTTP bytes',async t=>{
 const f=await fixture(t);f.state.paths.set('/main.js',{body:'BAD'});await assert.rejects(freezeManifest({base:f.dir,origin:f.origin,entries:f.entries}),/local\/HTTP bytes disagree/);
 await assert.rejects(freezeManifest({base:f.dir,origin:f.origin,entries:[{path:'absent.js',role:'observed'}]}));
});
test('missing full resource list and missing success for required file are rejected',async t=>{
 const f=await fixture(t);const {resources,...report}=f.report;const r=await f.reconcile({report});assert.ok(kinds(r).includes('missing-resource-list'));assert.ok(kinds(r).includes('missing-resource'));assert.equal(r.boundaryReconciliationPass,false);
});
test('excess/nonloopback/traversal requests rejected without fetching unexpected URLs',async t=>{
 const f=await fixture(t);const report={...f.report,resources:[...f.report.resources,{url:f.origin+'/a%20b.js',status:200},{url:'http://example.test/foreign.js',status:200},{url:f.origin+'/x/%2e%2e/main.js',status:200}]};
 const r=await f.reconcile({report});assert.equal(r.boundaryReconciliationPass,false);assert.equal(kinds(r).filter(x=>x==='invalid-resource').length,2);assert.ok(kinds(r).includes('excess-resource'));assert.ok(!f.state.requests.includes('/a%20b.js'));
});
test('unobserved navigation boundary is checked but cannot count as observed; scope mismatch rejected',async t=>{
 const f=await fixture(t);const r=await f.reconcile({report:{...f.report,resources:[...f.report.resources,{url:f.origin+'/index.html',status:200}]}});assert.ok(kinds(r).includes('boundary-became-resource'));
 await assert.rejects(freezeManifest({base:f.dir,origin:f.origin,entries:[{path:'index.html',role:'boundary-only'}]}),/at least one observed/);
});
test('unknown, failed, partial and conflicting resource status fail closed',async t=>{
 const f=await fixture(t);
 for(const status of [null,0,206,302,404,500]){const r=await f.reconcile({report:{...f.report,resources:[{url:f.origin+'/main.js',status}]}});assert.ok(kinds(r).includes('resource-status'));assert.ok(kinds(r).includes('missing-resource'));assert.equal(r.boundaryReconciliationPass,false)}
 const r=await f.reconcile({report:{...f.report,resources:[{url:f.origin+'/main.js',status:200,responseStatus:404}]}});assert.ok(kinds(r).includes('resource-status'));
});
test('capture errors, missing arrays, wrong origin and stale capture dates cannot pass',async t=>{
 const f=await fixture(t);const r=await f.reconcile({report:{...f.report,origin:'http://localhost:9999',startedAt:'2026-12-18T17:00:00.000Z',errors:['gpu error'],failedResources:undefined}});
 assert.ok(kinds(r).includes('report-origin'));assert.ok(kinds(r).includes('capture-time'));assert.equal(kinds(r).filter(x=>x==='capture-errors').length,2);
});
test('decoded size mismatch is explicit; duplicate query variants verified individually',async t=>{
 const f=await fixture(t);const r=await f.reconcile({report:{...f.report,resources:[...f.report.resources,{url:f.origin+'/main.js?variant=2',status:200,decodedBodySize:4}]}});
 assert.ok(kinds(r).includes('resource-size'));assert.equal(r.current[1].served.length,2);assert.ok(f.state.requests.includes('/main.js?variant=2'));
});
test('external symlink is rejected and missing local/served paths show receipt issues',async t=>{
 const f=await fixture(t);const outside=await mkdtemp(join(tmpdir(),'athens-field-outside-'));t.after(()=>rm(outside,{recursive:true,force:true}));await writeFile(join(outside,'forbidden'),'hidden');await symlink(join(outside,'forbidden'),join(f.dir,'escape'));
 await assert.rejects(localFingerprint(f.dir,'escape'),/escapes checkout/);
 await rm(join(f.dir,'main.js'));const r=await f.reconcile();assert.ok(kinds(r).includes('local-unavailable'));assert.equal(r.current[1].served.length,0);
});
test('flagged truncation, interrupted or unstable captures cannot reconcile',async t=>{
 const f=await fixture(t);for(const over of [{resourceTimingTruncationSuspected:true},{resourceTimingTruncationSuspected:undefined},{resourceTimingBufferLimit:1},{complete:false},{cancelled:true},{hiddenDuring:true},{bookingStable:false},{fingerprintStable:false},{complete:'false'},{cancelled:'true'},{hiddenDuring:0},{bookingStable:null},{fingerprintStable:1}]){
 const r=await f.reconcile({report:{...f.report,...over}});assert.equal(r.boundaryReconciliationPass,false);assert.ok(kinds(r).some(k=>k==='resource-list-truncated'||k==='capture-partial'));}
});
test('replaced outside symlink is not retrieved through the HTTP server',async t=>{
 const f=await fixture(t),outside=await mkdtemp(join(tmpdir(),'athens-field-outside-'));t.after(()=>rm(outside,{recursive:true,force:true}));
 await writeFile(join(outside,'secret'),'external');await rm(join(f.dir,'main.js'));await symlink(join(outside,'secret'),join(f.dir,'main.js'));
 const count=f.state.requests.length;const r=await f.reconcile();assert.ok(kinds(r).includes('local-unavailable'));assert.deepEqual(f.state.requests.slice(count),['/index.html']);
});
test('redirect is never followed, compression rejected, HTTP request timeout bounded',async t=>{
 const f=await fixture(t);f.state.paths.set('/main.js?mode=arch',{code:302,headers:{Location:f.origin+'/a%20b.js'}});const r=await f.reconcile();assert.ok(kinds(r).includes('served-unavailable'));assert.ok(!f.state.requests.includes('/a%20b.js'));
 f.state.paths.set('/main.js',{headers:{'Content-Encoding':'gzip'},body:'BAD'});await assert.rejects(servedFingerprint(f.origin+'/main.js',f.origin),/encoding/);
 f.state.hang=true;await assert.rejects(servedFingerprint(f.origin+'/main.js',f.origin,{timeout:30}),/timed out/);
});
test('manifest integrity check, external pin and duplicate path enforcement',async t=>{
 const f=await fixture(t);const changed=structuredClone(f.manifest);changed.entries[0].bytes++;assert.throws(()=>validateManifest(changed),/digest mismatch/);
 assert.ok(kinds(await f.reconcile({expectedManifestFileSha256:null})).includes('manifest-unpinned'));
 assert.ok(kinds(await f.reconcile({expectedManifestFileSha256:'4'.repeat(64)})).includes('manifest-file-mismatch'));
 await assert.rejects(freezeManifest({base:f.dir,origin:f.origin,entries:[...f.entries,f.entries[0]]}),/Duplicate/);
});
