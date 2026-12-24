// The bug list of the city: what a visitor would find wrong, where, with a picture.
//   node tools/bugs.mjs add '{"title":"…","place":"Agora, north side","at":[x,z],"yaw":0.5,"severity":"high|medium|low","kind":"geometry|people|material|plants|light|sound|planning|animation|text","problem":"…","better":"…"}' PICTURE.jpg
//   node tools/bugs.mjs list [open|working|fixed|rejected|all]      node tools/bugs.mjs show B012
//   node tools/bugs.mjs take|fixed|reopen|reject B012 "what was done or why" [PICTURE_AFTER.jpg]
// Data: docs/coordination/bugs/bugs.json. Page to read: docs/coordination/bugs/index.html
import {copyFileSync,existsSync,mkdirSync,readFileSync,renameSync,rmdirSync,writeFileSync} from 'node:fs';
import {dirname,extname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=join(dirname(dirname(fileURLToPath(import.meta.url))),'docs/coordination/bugs'),file=join(dir,'bugs.json');
mkdirSync(join(dir,'pictures'),{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),fail=t=>{console.error(t);process.exit(1)};
const read=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];
const save=(path,text)=>{const t=path+'.'+process.pid;writeFileSync(t,text);renameSync(t,path)};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kinds=['geometry','people','material','plants','light','sound','planning','animation','text'],levels=['high','medium','low'];
const after={take:'working',fixed:'fixed',reopen:'open',reject:'rejected'},names={open:'Open',working:'Being fixed',fixed:'Fixed',rejected:'Not a fault'};
function page(list){
  const card=b=>`<article id="${b.id}" class="${b.state}"><header><b>${b.id}</b> <span class="s ${b.severity}">${b.severity}</span> <span>${names[b.state]}</span></header>
<h3>${esc(b.title)}</h3><p class="at">${esc(b.place)} · ${b.at.map(v=>Math.round(v*10)/10).join(', ')} · ${b.kind}</p>
<div class="p"><a href="${b.picture}"><img loading="lazy" src="${b.picture}" alt="${esc(b.title)}"></a>${b.after?`<a href="${b.after}"><img loading="lazy" src="${b.after}" alt="After the repair"></a>`:''}</div>
<p>${esc(b.problem)}</p>${b.better?`<p><i>Better:</i> ${esc(b.better)}</p>`:''}${b.log.map(l=>`<p class="l">${l.when.slice(0,16).replace('T',' ')} ${names[l.state]}: ${esc(l.note)}</p>`).join('')}</article>`;
  const n=s=>list.filter(b=>b.state===s).length,order=['open','working','fixed','rejected'];
  const sorted=[...list].sort((a,b)=>order.indexOf(a.state)-order.indexOf(b.state)||levels.indexOf(a.severity)-levels.indexOf(b.severity));
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Athens bug list</title><style>
body{font:16px/1.45 system-ui;margin:0;padding:24px;background:#f4efe6;color:#2a2420}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:18px}article{background:#fff;border-radius:8px;padding:14px;box-shadow:0 1px 4px #0002}
img{width:100%;border-radius:5px;display:block}.p{display:grid;gap:6px}.at,.l{color:#6b5f55;font-size:14px}h3{margin:.4em 0 .2em}.s{padding:1px 8px;border-radius:9px;background:#ddd}.high{background:#c8452f;color:#fff}.medium{background:#e2b04a}.fixed,.rejected{opacity:.75}</style>
<h1>Athens bug list</h1><p>${n('open')} open · ${n('working')} being fixed · ${n('fixed')} fixed · ${n('rejected')} not a fault</p><main>${sorted.map(card).join('\n')}</main></html>`;
}
async function change(work){
  const lock=join(dir,'.lock');
  for(let i=0;;i++)try{mkdirSync(lock);break}catch{if(i>100)fail('The list is locked: '+lock);await wait(100)}
  try{const list=read(),r=work(list);save(file,JSON.stringify(list,null,1));save(join(dir,'index.html'),page(list));return r}finally{rmdirSync(lock)}
}
const keep=(path,name)=>{const p=resolve(path);if(!existsSync(p))fail('No picture '+p);const to='pictures/'+name+extname(p).toLowerCase();copyFileSync(p,join(dir,to));return to};
const [verb,...a]=process.argv.slice(2);
if(verb==='add'){
  const b=JSON.parse(a[0]);
  for(const k of ['title','place','problem'])if(!b[k]?.trim())fail('Say the '+k);
  if(!Array.isArray(b.at)||b.at.length!==2||!b.at.every(Number.isFinite))fail('at: [x,z] in metres');
  if(!levels.includes(b.severity))fail('severity: '+levels.join(', '));
  if(!kinds.includes(b.kind))fail('kind: '+kinds.join(', '));
  if(!a[1])fail('A picture is needed');
  console.log(await change(list=>{const id='B'+String(list.length+1).padStart(3,'0');
    list.push({id,...b,state:'open',picture:keep(a[1],id),found:new Date().toISOString(),log:[]});return id}));
}else if(after[verb]){
  if(!a[1])fail('Say what was done, or why');
  console.log(await change(list=>{const b=list.find(b=>b.id===a[0]);if(!b)fail('No bug '+a[0]);
    b.state=after[verb];if(a[2])b.after=keep(a[2],b.id+'-after');b.log.push({state:b.state,when:new Date().toISOString(),note:a[1]});return b.id+' '+b.state}));
}else if(verb==='show')console.log(JSON.stringify(read().find(b=>b.id===a[0]),null,1),'\n',dir);
else if(verb==='list'){const s=a[0]??'open';for(const b of read())if(s==='all'||b.state===s)console.log([b.id,b.state,b.severity,b.kind,b.at.map(Math.round),b.title].join('\t'))}
else console.log(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\nimport')[0]);
