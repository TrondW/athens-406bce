// Offline city bible companion. Edit the register and run node tools/plant-library.mjs.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,relative,resolve} from 'node:path';
import {library,plantFiles} from '../src/plants/library.js';

const file=path=>new URL('../'+path,import.meta.url);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function plants(){
  const [head,...lines]=readFileSync(file('data/history/plant-library.psv'),'utf8').trim().split(/\r?\n/);
  const columns=head.split('|'),ids=new Set();
  return lines.map(line=>{
    const fields=line.split('|');
    const row=Object.fromEntries(columns.map((k,i)=>[k,fields[i]]));
    if(fields.length!==columns.length||fields.some(v=>!v.trim())||ids.has(row.id)||!/^[a-z0-9-]+$/.test(row.id))
      throw Error('Invalid or duplicate plant record '+line);
    ids.add(row.id);
    row.forms=library[row.id]??[];
    row.notes=row.source+'.md';
    row.code=row.model==='–'?null:'../src/'+(row.model.includes('/')?'':'world/')+row.model+'.js';
    for(const link of [row.notes,row.code].filter(Boolean))
      if(!existsSync(file('docs/'+link)))throw Error(row.id+' missing '+link);
    return row;
  });
}

// Every module the city page loads, and which of them import each library file.
export function uses(){
  const root=fileURLToPath(file('src/')),seen=new Set(),queue=[resolve(root,'athens_main.js')],users={};
  while(queue.length){
    const from=queue.pop();if(seen.has(from))continue;seen.add(from);
    for(const [,path] of readFileSync(from,'utf8').matchAll(/(?:from\s*|import\s*\(?\s*|new URL\(\s*)['"](\.[^'"]+\.js)['"]/g)){
      const to=resolve(dirname(from),path);if(!existsSync(to))continue;
      queue.push(to);(users[relative(root,to)]??=new Set()).add(relative(root,from));
    }
  }
  return {live:[...seen].map(f=>relative(root,f)).sort(),users};
}

function controls(){
  const $=id=>document.getElementById(id);
  const rows=[...document.querySelectorAll('tbody tr')];
  function filter(){
    const terms=$('find').value.toLowerCase().trim().split(/\s+/);
    let n=0;
    for(const row of rows){
      row.hidden=!terms.every(t=>row.textContent.toLowerCase().includes(t))||
        ['setting','status'].some(k=>$(k).value&&row.dataset[k]!==$(k).value);
      if(!row.hidden)n++;
    }
    $('count').textContent=n+' of '+rows.length+' records';
    $('empty').hidden=n!==0;
  }
  function reset(){
    for(const k of ['find','setting','status'])$(k).value='';
    filter();
  }
  $('clear').onclick=reset;
  for(const k of ['find','setting','status'])$(k).oninput=filter;
  function jump(){
    const target=$(location.hash.slice(1));
    if(target?.tagName==='TR'){
      if(target.hidden)reset();
      target.scrollIntoView({block:'center'});
    }
  }
  window.addEventListener('hashchange',jump);
  filter();jump();
}

export function render(rows=plants()){
  const select=(key,label)=>'<select aria-label="'+key+'" id="'+key+'"><option value="">'+label+'</option>'+
    [...new Set(rows.map(r=>r[key]))].sort().map(v=>'<option>'+esc(v)+'</option>').join('')+'</select>';
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Plant library · Athens, summer 406 BCE</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f8f6ee;color:#20372e;font:16px/1.5 system-ui;max-width:1440px;padding:0 5vw 5em}
a{color:#295c48;text-underline-offset:3px}a:hover{color:#963e28}nav,section,form,footer{display:flex;gap:1em;align-items:center;flex-wrap:wrap}
nav{padding:22px 0;border-bottom:1px solid #b3b9a8;font-size:14px}nav a:first-child{margin-right:auto}
h1{font:normal clamp(44px,6vw,86px)/1 Georgia;margin:.25em 0;letter-spacing:-.04em}p{max-width:78ch}header{margin:2.2em 0 1.7em}
small,th,summary{font:bold 12px/1.5 system-ui;text-transform:uppercase;letter-spacing:.1em;color:#80502f}
figure{margin:0;flex:1;min-width:150px}figure img{width:100%;display:block;aspect-ratio:1.85;object-fit:cover;margin-bottom:.4em}
figcaption{font:italic 18px Georgia}details{margin:1.5em 0;padding:1em 0;border-block:1px solid #c3c7ba}summary{cursor:pointer}
form{gap:10px;margin:1.4em 0}input,select,button{font:inherit;color:inherit;border:1px solid #a3ab9e;padding:.65em;background:#fffef8;border-radius:4px;min-width:0}
input{flex:1;min-width:min(100%,17em)}button{background:#254838;color:white;cursor:pointer}output{font-size:14px}
table{border-collapse:collapse;width:100%;text-align:left}td,th{padding:1em .85em;vertical-align:top;border-bottom:1px solid #d6d7c9}
td{font-size:15px}td:first-child{width:22%}td:nth-child(2){width:25%}td:last-child{width:18%}tr:target{background:#f5e6bf}
td:first-child>a{font:bold 20px Georgia}td em,td span,td b{display:block;margin-top:.3em}td span,td em{font-size:14px;color:#546053}td b{font-size:13px;color:#844723}
footer{margin-top:2em;font-size:14px}code{overflow-wrap:anywhere}
@media(max-width:760px){section{display:grid;grid-template-columns:1fr 1fr}figure{min-width:0}thead{display:none}tr:not([hidden]){display:block;padding:1em 0;border-bottom:1px solid #b3b9a8}tr td:nth-child(n){display:block;width:100%;border:0;padding:.32em 0}form{align-items:stretch}select{flex:1}input{flex-basis:100%}}
</style>
<nav id="top"><a href="Reconstruction.html#bible">← Historical bible</a><a href="coordination/BOTANICAL-LIBRARY.md">Asset measurements</a><a href="coordination/plant-holds79.md">Review holds</a><a href="coordination/plant-holds79-roughness.md">Bark verification</a><a href="../ATTRIBUTIONS.md">Asset rights</a></nav>
<header><small>Athens · Late summer 406 BCE</small><h1>Plant library</h1>
<p>Find a plant by name or setting. Check its August appearance, where it belongs and what the evidence supports. Each plant name links directly to its record.</p></header>
<section aria-label="Field views">${[
  ['olive','olea-form-after-crown-side.jpg','Olive crown'],['caper','olea-caper406-after-20261219.png','Rock caper'],
  ['vine','botanical75-reader-vine-after.jpg','Vine support'],['loosestrife','bank79-after.png','Ilissos bank']
].map(([id,img,label])=>`<figure><a href="#${id}"><img src="coordination/visuals/${img}" alt=""><figcaption>${label} ↘</figcaption></a></figure>`).join('')}</section>
<details open><summary>How to use this register</summary>
<p><strong>Model</strong> links to an implementation. <strong>Proxy</strong> marks a shared or substitute form. <strong>Study</strong> gives a reference without a verified dedicated model. <strong>Review</strong> flags a specific open issue. <strong>Excluded</strong> bars placement. Every entry remains subject to the asset review and local clearance checks.</p>
<p>Dimensions are approximate references unless marked as model values. Individual roots and bloom density are conjectural. Follow the <a href="GARDEN_DRYNESS.md">water carrying limits</a>, preserve the walking route and verify seasonal colour in <a href="URBAN_FLORA.md">urban flora</a>. D20 ornamental colour is an artistic choice.</p></details>
<form onsubmit="return false"><input type="search" id="find" aria-label="Search plants" placeholder="Search names, places, models or traits">
${select('setting','All settings')}${select('status','All statuses')}<button type="button" id="clear">Reset</button><output id="count" aria-live="polite"></output></form>
<p id="empty" hidden>No matching plants. Reset the filters or try a shorter name.</p>
<table><thead><tr><th>Plant and identity</th><th>Scale and summer form</th><th>Where to use it</th><th>Evidence and model</th></tr></thead>
<tbody>${rows.map(r=>`<tr id="${r.id}" data-setting="${esc(r.setting)}" data-status="${esc(r.status)}">
<td><a href="#${r.id}">${esc(r.name)}</a><em>${esc(r.identity)}</em><b>${esc(r.status)}</b></td>
<td><strong>${esc(r.scale)}</strong><span>${esc(r.summer)}</span></td>
<td><strong>${esc(r.setting)}</strong> · ${esc(r.placement)}</td>
<td><a href="${esc(r.notes)}">${esc(r.evidence)}</a>${r.forms.length?`<span>${r.forms.length} form${r.forms.length>1?'s':''}: ${esc(r.forms.map(f=>f.form).join(', '))}</span>`:''}${r.code?`<span><a href="${esc(r.code)}"><code>${esc(r.model)}.js</code></a></span>`:''}</td></tr>`).join('\n')}</tbody></table>
<footer><a href="../data/history/plant-library.psv">Shared register</a><a href="PLANT_LIBRARY.md">Add or revise a plant</a><a href="HISTORICAL_BIBLE.md">Historical notes</a><a href="#top">Back to top ↑</a></footer>
<script>(${controls.toString()})();</script></html>\n`;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv[2]==='uses'){
    // node tools/plant-library.mjs uses [plant]
    const {users}=uses(),own=new Set(plantFiles);
    for(const [id,forms] of Object.entries(library))if(!process.argv[3]||id===process.argv[3]){
      console.log('\n'+id);
      for(const f of forms)console.log('  '+f.form.padEnd(34)+'src/'+f.file+(f.scan?'  '+f.scan.split('/').pop():'')+'\n'+' '.repeat(36)+'used by '+
        ([...users[f.file]??[]].filter(u=>!own.has(u)||u!=='plants/library.js').join(', ')||'nothing'));
    }
  }else writeFileSync(file('docs/PlantLibrary.html'),render());
}
