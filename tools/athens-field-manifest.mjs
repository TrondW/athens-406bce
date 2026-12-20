// Read-only boundary fingerprinting. This does not observe or certify GPU/runtime bytes.
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {realpath,stat,readFile} from 'node:fs/promises';
import http from 'node:http';
import {resolve,dirname,isAbsolute,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const hex=/^[0-9a-f]{64}$/;
const LIMITATION='Explicit local and current HTTP byte comparison at capture boundaries only. Resource timing records describe requests, not their earlier response bytes, GPU use or build identity. No history, movement, visual, or performance acceptance.';
const hash=value=>createHash('sha256').update(value).digest('hex');
const assert=(value,message)=>{if(!value)throw Error(message)};
const control=/[\u0000-\u001f\u007f]/;
const iso=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;

export function localOrigin(raw){
  assert(typeof raw==='string'&&!control.test(raw),'Invalid origin');
  let url;try{url=new URL(raw)}catch{throw Error('Invalid origin')}
  assert(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&!url.username&&!url.password&&raw===url.origin,
    'Origin must be a canonical local HTTP loopback origin, with no path, credentials, query or fragment');
  return url.origin;
}
export function localPath(value){
  assert(typeof value==='string'&&value.length>0&&value.length<=4096&&!isAbsolute(value)&&!/[\\%?#]/.test(value)&&!control.test(value)&&
    value.split('/').every(part=>part&&part!=='.'&&part!=='..'),'Invalid repository-relative file path');
  return value;
}
const pathURL=(origin,path)=>origin+'/'+localPath(path).split('/').map(encodeURIComponent).join('/');
export function observedResourceURL(raw,origin){
  localOrigin(origin);
  assert(typeof raw==='string'&&!control.test(raw)&&!raw.includes('\\')&&!raw.includes('#')&&raw.startsWith(origin+'/'),
    'Resource must use the exact loopback origin and no fragment or credentials');
  // Validate raw path before URL parsing (WHATWG normalizes dot segments).
  const rawPath=raw.slice(origin.length).split('?')[0];
  assert(rawPath.length>1,'Navigation root is not a resource-file path; record index.html as boundary-only');
  const decoded=rawPath.slice(1).split('/').map(part=>{
    let value;try{value=decodeURIComponent(part)}catch{throw Error('Invalid encoded resource path')}
    assert(!value.includes('/'),'Encoded path separator is forbidden');return value;
  }).join('/');
  const path=localPath(decoded),url=new URL(raw);
  assert(url.origin===origin&&url.pathname.slice(1).split('/').map(decodeURIComponent).join('/')===path,
    'Resource path changes on parsing');
  // Reject raw whitespace or URL normalization (including a trailing naked query).
  assert(url.href===raw&&!(raw.endsWith('?')&&!url.search),'Resource URL is not canonical (including empty query)');
  return {path,url:url.href};
}
const fingerprint=async iterable=>{
  const digest=createHash('sha256');let bytes=0;
  for await(const chunk of iterable){bytes+=chunk.length;digest.update(chunk)}
  return {sha256:digest.digest('hex'),bytes};
};
const same=(a,b)=>a?.sha256===b?.sha256&&a?.bytes===b?.bytes;
export async function localFingerprint(base,path){
  localPath(path);const parent=await realpath(base),file=await realpath(resolve(parent,path)),inside=relative(parent,file);
  assert(inside!==''&&inside!=='..'&&!inside.startsWith('..'+sep)&&!isAbsolute(inside),'Local path escapes checkout (including symlink)');
  assert((await stat(file)).isFile(),'Local path is not a file');
  return fingerprint(createReadStream(file));
}
export async function servedFingerprint(url,origin,{timeout=120_000}={}){
  const checked=observedResourceURL(url,origin),parsed=new URL(checked.url);
  // Pin localhost to the loopback address; no DNS or redirects to other hosts.
  const host=parsed.hostname==='[::1]'?'::1':'127.0.0.1';
  return new Promise((res,rej)=>{
    let timer;
    const req=http.request({hostname:host,port:parsed.port||80,path:parsed.pathname+parsed.search,method:'GET',
      agent:false,headers:{Host:parsed.host,'Accept-Encoding':'identity','Cache-Control':'no-cache',Connection:'close'}},async response=>{
      try{
        assert(response.statusCode===200,'Current HTTP status '+response.statusCode+' (only complete 200 accepted; no redirects)');
        assert(!response.headers['content-encoding']||response.headers['content-encoding']==='identity','Current HTTP body encoding is not identity');
        const result=await fingerprint(response);
        assert(response.complete,'Incomplete HTTP body');
        if(response.headers['content-length']!==undefined)assert(Number(response.headers['content-length'])===result.bytes,'HTTP body length mismatch');
        res({...result,status:200,cacheControl:response.headers['cache-control']??null});
      }catch(error){response.destroy();rej(error)}finally{clearTimeout(timer)}
    });
    req.on('error',error=>{clearTimeout(timer);rej(error)});
    timer=setTimeout(()=>req.destroy(Error('HTTP fingerprint timed out')),timeout);
    req.end();
  });
}
const order=(a,b)=>a.path<b.path?-1:a.path>b.path?1:0;
function validEntries(entries){
  assert(Array.isArray(entries)&&entries.length>0,'Manifest has no file entries');
  const seen=new Set();
  for(const e of entries){
    assert(e&&typeof e==='object'&&['observed','boundary-only'].includes(e.role),'Invalid manifest entry role');
    localPath(e.path);assert(!seen.has(e.path),'Duplicate manifest file');seen.add(e.path);
  }
  assert(entries.some(e=>e.role==='observed'),'Manifest must require at least one observed resource');
}
const bodyOf=m=>({schema:m.schema,createdAt:m.createdAt,origin:m.origin,entries:m.entries,limitation:m.limitation});
const manifestSeal=m=>hash(JSON.stringify(bodyOf(m)));
export async function freezeManifest({base=root,origin,entries,now=()=>new Date().toISOString()}){
  origin=localOrigin(origin);validEntries(entries);const files=[];
  for(const {path,role} of [...entries].sort(order)){
    const local=await localFingerprint(base,path),served=await servedFingerprint(pathURL(origin,path),origin);
    assert(same(local,served),'Pre-capture local/HTTP bytes disagree: '+path);
    files.push({path,role,bytes:local.bytes,sha256:local.sha256});
  }
  const manifest={schema:1,createdAt:now(),origin,entries:files,limitation:LIMITATION};
  assert(iso(manifest.createdAt),'Invalid manifest timestamp');
  return {...manifest,manifestBodySha256:manifestSeal(manifest)};
}
export function validateManifest(m){
  assert(m&&m.schema===1&&iso(m.createdAt)&&m.limitation===LIMITATION,'Invalid boundary manifest');localOrigin(m.origin);
  validEntries(m.entries);
  for(const e of m.entries)assert(Number.isSafeInteger(e.bytes)&&e.bytes>=0&&typeof e.sha256==='string'&&hex.test(e.sha256)&&Object.keys(e).sort().join(',')==='bytes,path,role,sha256','Invalid boundary entry');
  assert(m.entries.every((e,i)=>!i||order(m.entries[i-1],e)<0),'Manifest entries not sorted');
  assert(typeof m.manifestBodySha256==='string'&&m.manifestBodySha256===manifestSeal(m),'Manifest body digest mismatch');
  return m;
}
export async function reconcileManifest({base=root,manifest,report,manifestFileSha256=null,reportFileSha256=null,expectedManifestFileSha256=null,now=()=>new Date().toISOString()}){
  validateManifest(manifest);
  const issues=[],issue=(kind,message,path=null)=>issues.push({kind,path,message});
  const byPath=new Map(manifest.entries.map(e=>[e.path,e])),observed=new Map(),current=[];
  if(expectedManifestFileSha256===null)issue('manifest-unpinned','An independently recorded pre-capture manifest file SHA-256 is required for a matching boundary receipt');
  else{
    assert(typeof expectedManifestFileSha256==='string'&&hex.test(expectedManifestFileSha256),'Invalid expected manifest file SHA-256');
    if(manifestFileSha256!==expectedManifestFileSha256)issue('manifest-file-mismatch','Actual manifest file does not match externally held SHA-256');
  }
  if(!report||typeof report!=='object'||Array.isArray(report))issue('invalid-report','Expected a browser resource-report object');
  if(report?.origin!==manifest.origin)issue('report-origin','Archived report origin is missing or differs from manifest origin');
  const checkedAt=now();assert(iso(checkedAt),'Invalid verification timestamp');
  if(!iso(report?.startedAt)||!iso(report?.finishedAt)||report.startedAt<manifest.createdAt||report.finishedAt<report.startedAt||report.finishedAt>checkedAt)issue('capture-time','Missing or inconsistent capture times: manifest must precede run and receipt must follow it');
  if(!Array.isArray(report?.resources)||report.resources.length===0)issue('missing-resource-list','Saved report has no nonempty resources array; failedResources alone cannot establish coverage');
  if(report?.resourceTimingTruncationSuspected!==false)issue('resource-list-truncated','ResourceTiming completeness flag is missing or reports suspected truncation');
  const runFlags=['complete','cancelled','hiddenDuring','bookingStable','fingerprintStable'];
  if(runFlags.some(flag=>Object.hasOwn(report??{},flag)&&typeof report[flag]!=='boolean'))issue('capture-partial','Optional run completeness/interrupt/stability flags must be boolean when present');
  if(report?.complete===false||report?.cancelled===true||report?.hiddenDuring===true||report?.bookingStable===false||report?.fingerprintStable===false)issue('capture-partial','Saved capture is explicitly incomplete, interrupted or has unstable booking/fingerprint evidence');
  if(report?.resourceTimingBufferLimit!==undefined&&(!Number.isSafeInteger(report.resourceTimingBufferLimit)||report.resourceTimingBufferLimit<=0||report.resources?.length>=report.resourceTimingBufferLimit))issue('resource-list-truncated','ResourceTiming report reached its declared buffer limit or the limit is invalid');
  for(const field of ['errors','failedResources']){
    if(!Array.isArray(report?.[field])||report[field].length)issue('capture-errors','Saved report has errors or absent/invalid '+field);
  }
  const records=Array.isArray(report?.resources)?report.resources:[];
  for(let i=0;i<records.length;i++){
    const r=records[i];let item;
    try{
      assert(r&&typeof r==='object'&&!Array.isArray(r),'Invalid resource record');
      assert(r.url===undefined||r.name===undefined||r.url===r.name,'Conflicting resource URL fields');
      item=observedResourceURL(r.url??r.name,manifest.origin);
    }catch(error){issue('invalid-resource',`Record ${i}: ${error.message}`);continue}
    const entry=byPath.get(item.path);
    if(!entry){issue('excess-resource','Observed resource was not in frozen file list',item.path);continue}
    if(entry.role!=='observed'){issue('boundary-became-resource','Boundary-only file observed as resource; plan requires explicit observed role',item.path);continue}
    const known=observed.get(item.path)??new Set();observed.set(item.path,known);
    const status=r.status??r.responseStatus;
    if((r.status!=null&&r.responseStatus!=null&&r.status!==r.responseStatus)||status!==200){issue('resource-status',`Record ${i}: expected observed complete HTTP 200, received ${String(status)}`,item.path);continue}
    if(r.decodedBodySize!==undefined&&(!Number.isSafeInteger(r.decodedBodySize)||r.decodedBodySize<0||r.decodedBodySize>0&&r.decodedBodySize!==entry.bytes))issue('resource-size','Observed decoded byte count invalid or disagrees with expected file',item.path);
    known.add(item.url);
  }
  for(const e of manifest.entries){
    const urls=[...(observed.get(e.path)??[])].sort(),result={path:e.path,role:e.role,expected:{bytes:e.bytes,sha256:e.sha256},local:null,served:[]};
    if(e.role==='observed'&&!urls.length)issue('missing-resource','No successful observed request for required file',e.path);
    if(e.role==='boundary-only')urls.push(pathURL(manifest.origin,e.path));
    try{result.local=await localFingerprint(base,e.path);if(!same(result.local,e))issue('local-changed','Current local bytes differ from expected manifest',e.path)}
    catch(error){issue('local-unavailable',error.message,e.path)}
    // An invalid current local file (including an escaping symlink) must not be fetched
    // through a static server that might follow the same unsafe path outside the root.
    for(const url of result.local?urls:[]){
      try{const actual=await servedFingerprint(url,manifest.origin);result.served.push({url,...actual});if(!same(actual,e))issue('served-changed','Current served bytes differ from expected manifest',e.path)}
      catch(error){result.served.push({url,error:error.message});issue('served-unavailable',error.message,e.path)}
    }
    current.push(result);
  }
  return {schema:1,checkedAt,boundaryReconciliationPass:issues.length===0,manifestOrigin:manifest.origin,manifestBodySha256:manifest.manifestBodySha256,
    manifestFileSha256,expectedManifestFileSha256,externallyPinnedManifest:expectedManifestFileSha256!==null&&manifestFileSha256===expectedManifestFileSha256,
    reportFileSha256,recordCount:records.length,requiredObserved:manifest.entries.filter(e=>e.role==='observed').length,
    successfulObserved:current.filter(e=>e.role==='observed'&&e.served.some(r=>r.status===200)).length,
    boundaryOnly:manifest.entries.filter(e=>e.role==='boundary-only').length,current,issues,limitation:LIMITATION};
}
const usage=`node tools/athens-field-manifest.mjs freeze --origin ORIGIN FILE... [--boundary FILE] [--list FILE]\nnode tools/athens-field-manifest.mjs verify MANIFEST REPORT [--expected-sha256 SHA256]\nUse a new dated stdout file for each run. FILE is required as an observed resource; --boundary marks a file not expected in ResourceTiming (e.g. index.html). --list reads explicit observed paths, one per line. No browser operation.`;
async function main(args){
  const [cmd,...rest]=args;
  if(cmd==='freeze'){
    let origin;const entries=[];
    for(let i=0;i<rest.length;i++){
      const token=rest[i];
      if(token==='--origin'){assert(!origin&&rest[i+1],'Specify exactly one --origin');origin=rest[++i]}
      else if(token==='--boundary'){assert(rest[i+1],'Missing boundary path');entries.push({path:rest[++i],role:'boundary-only'})}
      else if(token==='--list'){assert(rest[i+1],'Missing explicit path-list file');const list=await readFile(rest[++i],'utf8');for(const path of list.split(/\r?\n/).filter(Boolean))entries.push({path,role:'observed'})}
      else {assert(!token.startsWith('--'),'Unknown option '+token);entries.push({path:token,role:'observed'})}
    }
    console.log(JSON.stringify(await freezeManifest({origin,entries}),null,2));return;
  }
  if(cmd==='verify'&&(rest.length===2||rest.length===4&&rest[2]==='--expected-sha256')){
    const manifestBytes=await readFile(rest[0]),reportBytes=await readFile(rest[1]);
    const receipt=await reconcileManifest({manifest:JSON.parse(manifestBytes),report:JSON.parse(reportBytes),manifestFileSha256:hash(manifestBytes),reportFileSha256:hash(reportBytes),expectedManifestFileSha256:rest[3]??null});
    console.log(JSON.stringify(receipt,null,2));if(!receipt.boundaryReconciliationPass)process.exitCode=1;return;
  }
  throw Error(usage);
}
if(process.argv[1]){
  const launched=await realpath(process.argv[1]).catch(()=>null);
  if(launched===fileURLToPath(import.meta.url))try{await main(process.argv.slice(2))}catch(error){console.error(error.message);process.exitCode=1}
}
