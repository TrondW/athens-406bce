// Writes the hosted copy of the game to dist/: what a visitor's browser can ask for, and nothing else.
//   node tools/dist.mjs            build and list
// It uploads nothing. Raw scans, downloads, review pictures, notes and tools stay behind.
import {readFileSync,readdirSync,statSync,existsSync,mkdirSync,copyFileSync,writeFileSync} from 'node:fs';
import {join,dirname,basename,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'dist');
const at=p=>join(root,p),walk=p=>statSync(at(p)).isDirectory()?readdirSync(at(p)).filter(n=>n!=='.DS_Store').flatMap(n=>walk(p+'/'+n)):[p];
const files=new Set(['index.html','LICENSE','ATTRIBUTIONS.md','tools/openember/LICENSE','docs/HISTORICAL_BIBLE.md','docs/ROAD_EVIDENCE.md','docs/Reconstruction.html','docs/Athens.geojson'].filter(p=>existsSync(at(p))));
const add=(p,keep=()=>true)=>{for(const f of walk(p))if(keep(f))files.add(f)};
for(const p of ['src','assets'])add(p);
add('generated',f=>!f.startsWith('generated/cast/'));
add('external_assets/people-web');add('external_assets/pbr-web');
for(const p of ['build/three.core.js','build/three.module.js','build/three.webgpu.js','build/three.tsl.js','LICENSE'])files.add('node_modules/three/'+p);
add('node_modules/three/examples/jsm');
add('node_modules/astronomy-engine',f=>/\/(esm\/astronomy\.js|LICENSE)$/.test(f));

for(const p of ['media/sound','data/survey'])if(existsSync(at(p)))add(p);

// Models, scans, pictures and records: only those the source names.
const text=[...files].filter(f=>/^(src|index).*\.(js|html|json|css)$/.test(f)).map(f=>readFileSync(at(f),'utf8')).join('\n');
for(const m of text.matchAll(/external_assets\/[\w./-]+\.\w+|(?<=['"(=]\/)(?:data|media|docs|tools)\/[\w./-]+\.\w+/g))if(existsSync(at(m[0]))&&statSync(at(m[0])).isFile())files.add(m[0]);
const named=new Set([...text.matchAll(/['"`]([\w-]+)['"`]/g)].map(m=>m[1]));
if(existsSync(at('external_assets/pbr/models')))add('external_assets/pbr/models',f=>/\.glb$/.test(f)&&named.has(basename(f,'.glb')));

// The older crowd's models: one of their hair pieces is marked AGPL in its own file. The game does not need them.
const kept=f=>!f.startsWith('external_assets/scans/citizens/')&&!f.startsWith('external_assets/scans/_raw/')&&!f.startsWith('external_assets/pbr/textures/');
const LIMIT=25*2**20,problems=[];
const written=new Set(['.assetsignore','_headers','404.html']);
const sum={};let bytes=0,count=0;
for(const f of [...files].filter(kept).sort()){
  if(/(^|\/)(\.env|\.git)|\.(pem|key)$/.test(f)){problems.push('must not be public: '+f);continue}
  if(!existsSync(at(f))){problems.push('missing: '+f);continue}
  const size=statSync(at(f)).size;if(size>LIMIT)problems.push('over 25 MiB: '+f);
  mkdirSync(dirname(join(out,f)),{recursive:true});copyFileSync(at(f),join(out,f));written.add(f);
  const k=f.split('/').slice(0,f.startsWith('ext')?2:1).join('/');sum[k]=(sum[k]??0)+size;bytes+=size;count++;
}
writeFileSync(join(out,'.assetsignore'),['.vercel','.vercel/**','vercel.json','.env','.env.*','*.pem','*.key','.git','.gitignore','.DS_Store',''].join('\n'));
writeFileSync(join(out,'_headers'),`/*
  Cache-Control: public, max-age=0, must-revalidate
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), geolocation=(), microphone=()
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  X-Robots-Tag: noindex

/external_assets/*
  ! Cache-Control
  Cache-Control: public, max-age=86400

/node_modules/*
  ! Cache-Control
  Cache-Control: public, max-age=86400
`);
writeFileSync(join(out,'404.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>No such road · Athens, 406 BCE</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:1rem;text-align:center;padding:1.5rem;background:#1c1915;color:#f1e6d0;font:18px/1.5 Georgia,serif}h1{font-weight:400;margin:0}a{justify-self:center;padding:.8rem 1.4rem;background:#e2c079;color:#1c1915;text-decoration:none;border-radius:3px}</style>
<h1>No road leads here</h1><p>This page does not exist.</p><a href="/">Back to the city</a></html>
`);
for(const [k,v] of Object.entries(sum).sort((a,b)=>b[1]-a[1]))console.log((v/1e6).toFixed(1).padStart(8)+' MB  '+k);
console.log(`${count} files, ${(bytes/1e6).toFixed(0)} MB in dist/`);
const old=(d='')=>readdirSync(join(out,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?old(d+e.name+'/'):[d+e.name]).filter(f=>!written.has(f));
for(const f of old())problems.push('left from an earlier build, empty dist/ first: '+f);
if(count>20000)problems.push('over 20,000 files');
if(problems.length){console.log(problems.join('\n'));process.exitCode=1}
