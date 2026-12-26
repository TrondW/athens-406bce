// Writes the hosted copy of the game to dist/: what a visitor's browser can ask for, and nothing else.
//   node tools/dist.mjs                     build and list
//   node tools/dist.mjs --after OLD_DIST    also keep the files of the version that is online now, for pages that are open
//   … --after OLD_DIST --first            the same with the page of the version that is online now
// Going online takes two uploads: first --first, which brings the new files while the old page is still served, and a
// minute later the build without it, which brings the new page. In one go, a visitor in those seconds could be given the new
// page by one machine and `not found` by another for a file that is not there yet, and his browser keeps that answer for a year.
// It uploads nothing. Raw scans, downloads, review pictures, notes and tools stay behind.
// Every file is served at /v/FINGERPRINT/path (tools/versioned.mjs), so a browser fetches it once and never asks again.
import {readFileSync,readdirSync,statSync,existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join,dirname,basename,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {settled,versioned} from './versioned.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'dist');
const at=p=>join(root,p),walk=p=>statSync(at(p)).isDirectory()?readdirSync(at(p)).filter(n=>n!=='.DS_Store').flatMap(n=>walk(p+'/'+n)):[p];
const files=new Set(['index.html','LICENSE','ATTRIBUTIONS.md','tools/openember/LICENSE','docs/HISTORICAL_BIBLE.md','docs/ROAD_EVIDENCE.md','docs/Reconstruction.html','docs/Athens.geojson'].filter(p=>existsSync(at(p))));
const add=(p,keep=()=>true)=>{for(const f of walk(p))if(keep(f))files.add(f)};
add('assets');add('src',f=>!/^src\/(bake|test)\/|^src\/data\/early-files\.json$/.test(f));
add('generated',f=>!f.startsWith('generated/cast/'));
add('external_assets/people-web');add('external_assets/pbr-web');
for(const p of ['build/three.core.js','build/three.module.js','build/three.webgpu.js','build/three.tsl.js','LICENSE'])files.add('node_modules/three/'+p);
add('node_modules/three/examples/jsm');
add('node_modules/astronomy-engine',f=>/\/(esm\/astronomy\.js|LICENSE)$/.test(f));

for(const p of ['media/sound','data/survey'])if(existsSync(at(p)))add(p);

// Models, scans, pictures and records: only those the source names.
const text=[...files].filter(f=>/^(src|index).*\.(js|html|json|css)$/.test(f)).map(f=>readFileSync(at(f),'utf8')).join('\n');
for(const m of text.matchAll(/external_assets\/[\w./-]+\.\w+|(?<=['"(=]\/)(?:data|media|docs|tools)\/[\w./-]+\.\w+/g))if(existsSync(at(m[0]))&&statSync(at(m[0])).isFile())files.add(m[0]);
// Statues named without their folder (src/world/sanctuary-statues.js).
for(const m of text.matchAll(/['"`]([\w-]+\.glb)['"`]/g))if(existsSync(at('external_assets/scans/'+m[1])))files.add('external_assets/scans/'+m[1]);
const named=new Set([...text.matchAll(/['"`]([\w-]+)['"`]/g)].map(m=>m[1]));
if(existsSync(at('external_assets/pbr/models')))add('external_assets/pbr/models',f=>/\.glb$/.test(f)&&named.has(basename(f,'.glb')));

// The older crowd's models: one of their hair pieces is marked AGPL in its own file. The game does not need them.
const kept=f=>!f.startsWith('external_assets/scans/citizens/')&&!f.startsWith('external_assets/scans/_raw/')&&!f.startsWith('external_assets/pbr/textures/');
const LIMIT=25*2**20,problems=[];
const sum={};let bytes=0,count=0;
// These have addresses of their own that people and licences refer to.
const open=f=>/^(docs|tools)\/|^(LICENSE|ATTRIBUTIONS\.md)$/.test(f),own=new Map(),same=new Map();
for(const f of [...files].filter(kept).sort()){
  if(/(^|\/)(\.env|\.git)|\.(pem|key)$/.test(f)){problems.push('must not be public: '+f);continue}
  if(!existsSync(at(f))){problems.push('missing: '+f);continue}
  const size=statSync(at(f)).size;if(size>LIMIT)problems.push('over 25 MiB: '+f);
  (open(f)?same:own).set(f,readFileSync(at(f)));
  const k=f.split('/').slice(0,f.startsWith('ext')?2:1).join('/');sum[k]=(sum[k]??0)+size;bytes+=size;count++;
}
// The pictures inside the models, packed for the web (tools/web-models.py). Without Python the models go as they are.
{
  const models=[...own.keys()].filter(f=>f.endsWith('.glb')),to=mkdtempSync(join(tmpdir(),'athens-models-'));
  const run=spawnSync('python3.11',[at('tools/web-models.py'),to,root],{input:models.join('\n'),encoding:'utf8',maxBuffer:2**26});
  if(run.status===0){for(const f of models)own.set(f,readFileSync(join(to,f)));console.log(run.stdout.trim())}
  else console.log('The models keep their large pictures: '+(run.error?.message??run.stderr.trim().split('\n').at(-1)));
  rmSync(to,{recursive:true});
}
const city=versioned(settled(own)),now=new Map([...same,...city.out]);
// What a page of the version before may still ask for: that version's own files, not what it had kept itself.
const after=process.argv.includes('--after')?resolve(process.argv[process.argv.indexOf('--after')+1]):null,RECORD='.build.json';let left=0;
if(after){
  const inside=(d='')=>readdirSync(join(after,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?inside(d+e.name+'/'):[d+e.name]);
  const theirs=existsSync(join(after,RECORD))?JSON.parse(readFileSync(join(after,RECORD),'utf8')):inside().filter(f=>!/^(\.|_|404\.html|index\.html)/.test(f));
  for(const f of theirs)if(!now.has(f)&&f!=='index.html'){now.set(f,readFileSync(join(after,f)));left++}
  if(process.argv.includes('--first'))now.set('index.html',readFileSync(join(after,'index.html')));
}
if(process.argv.includes('--first')&&!after)throw new Error('--first needs --after and the build that is online now');
if(existsSync(out)&&!existsSync(join(out,'_headers')))throw new Error(out+' is not a build of this tool. Move it away first.');
if(after===out)throw new Error('--after needs the earlier build in another folder');
if(existsSync(out))rmSync(out,{recursive:true});
for(const [f,b] of now){mkdirSync(dirname(join(out,f)),{recursive:true});writeFileSync(join(out,f),b)}
writeFileSync(join(out,RECORD),JSON.stringify([...same.keys(),...city.out.keys()]));
writeFileSync(join(out,'.assetsignore'),['.vercel','.vercel/**','vercel.json','.env','.env.*','*.pem','*.key','.git','.gitignore','.DS_Store',RECORD,''].join('\n'));
writeFileSync(join(out,'_headers'),`/*
  Cache-Control: public, max-age=0, must-revalidate
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), geolocation=(), microphone=()
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  X-Robots-Tag: noindex

/v/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
${['bin','dress','glb'].map(kind=>`
# Cloudflare packs a file on its way only if it knows the type, and this is the one for data it knows.
/v/*.${kind}
  ! Content-Type
  Content-Type: application/x-protobuf
`).join('')}`);
writeFileSync(join(out,'404.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>No such road · Athens, 406 BCE</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:1rem;text-align:center;padding:1.5rem;background:#1c1915;color:#f1e6d0;font:18px/1.5 Georgia,serif}h1{font-weight:400;margin:0}a{justify-self:center;padding:.8rem 1.4rem;background:#e2c079;color:#1c1915;text-decoration:none;border-radius:3px}</style>
<h1>No road leads here</h1><p>This page does not exist.</p><a href="/">Back to the city</a></html>
`);
for(const [k,v] of Object.entries(sum).sort((a,b)=>b[1]-a[1]))console.log((v/1e6).toFixed(1).padStart(8)+' MB  '+k);
console.log(`${count} files, ${(bytes/1e6).toFixed(0)} MB in dist/`);
if(left)console.log(left+' files of the version before are kept');
if(city.plain.length)console.log('nothing names, so without a fingerprint: '+city.plain.join(', '));
if(now.size>20000)problems.push('over 20,000 files');
if(problems.length){console.log(problems.join('\n'));process.exitCode=1}
