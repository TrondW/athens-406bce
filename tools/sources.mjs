// Every source that the game names, as a table, so that nobody has to trust it.
//   node tools/sources.mjs OUT.tsv
// One row for each claim: id, where it stands, the claim, its source, its mark,
// and what became of it when somebody opened the source. That last part is kept
// in data/history/sources-opened.tsv (id, state, what was opened, note). A row whose
// words or source have changed since then is shown as "changed since".
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('..',import.meta.url),out=process.argv[2],from=p=>import(new URL(p,root)),read=p=>readFileSync(new URL(p,root),'utf8');
export const rows=[];
const add=(id,kind,claim,source,mark='')=>rows.push({id,kind,claim:String(claim??''),source:Array.isArray(source)?source.join(' | '):String(source??''),mark});
// The story first, then the errands, the days, the places, and small remarks last.
const {packs}=await from('src/game/packs.js'),acts=await from('src/game/story-acts.js');
const names=['one','side','home','market','trades','people','two','three','four','five','book','gates','cella'];
for(const [act,e] of Object.entries(acts.evidence)){e.known.forEach(([a,b,s],i)=>add(`act/${act}#${i}`,'story',a+': '+b,s,'known'));add(`act/${act}#ours`,'story',e.ours,'','ours')}
packs.forEach((p,n)=>{
  for(const [id,l] of Object.entries(p.lessons??{}))add(`lesson/${names[n]}/${id}`,'lesson',l.title+': '+l.text,l.source,l.sure);
  for(const [id,e] of Object.entries(p.evidence??{})){(e.known??[]).forEach(([a,b,s],i)=>add(`known/${names[n]}/${id}#${i}`,'story',s==null?a:a+': '+b,s??b,'known'));if(e.ours)add(`known/${names[n]}/${id}#ours`,'story',e.ours,'','ours')}
});
const {voices}=await from('src/game/story-voices.js');
for(const v of voices)if(v.fact)add('voice/'+v.id,'voice',v.fact[1],v.fact[2],v.fact[0]);
const {festivals}=await from('src/life/days/festivals.js'),{deck}=await from('src/life/days/deck.js');
for(const f of festivals)add('feast/'+f.id,'day',[f.eve,...f.text,f.lost??''].join(' '),f.source,'');
for(const d of deck)if(d.source)add('day/'+d.id,'day',d.text,d.source,'');
const {areas}=await from('src/data/learn/index.js');
for(const a of areas){const m=await a.load();
  for(const [p,list] of Object.entries(m.places))for(const s of list)s.facts.forEach(([mark,w,src],i)=>add(`spot/${p}/${s.id}#${i}`,'place',w,src,mark));}
const {roads}=await from('src/data/learn/roads.js');
for(const r of roads)for(const [k,v] of Object.entries(r))if(/facts|source/.test(k))add('road/'+r.id,'place',JSON.stringify(v),'','');
const {places,walks}=await from('src/data/places.js'),{outlooks}=await from('src/data/outlooks.js'),{objects}=await from('src/data/objects.js');
for(const p of places)add('label/'+p.id,'label',[p.line,p.known].filter(Boolean).join(' '),p.cite??'','known');
for(const o of objects)add('object/'+o.id,'label',[o.is,o.now].filter(Boolean).join(' '),[...(o.cite??[]),...(o.links??[]).map(l=>'link: '+l[1])],'known');
for(const w of walks)add('walk/'+w.id,'label',[w.text,...w.stops.map(s=>s[1])].join(' '),w.cite??'as the labels of its stops','known');
for(const o of outlooks)if(o.cite)add('outlook/'+o.id,'label',o.words.join(' '),o.cite,'known');
// What the carved slabs follow. The game does not show these words; whoever carves reads them.
const {reliefTypes}=await from('src/data/relief-types.js'),{reliefPlaces}=await from('src/data/relief-places.js');
for(const [k,t] of Object.entries(reliefTypes))if(t.state!=='ours')add('relief/'+k,'remark',t.title,[t.after,...(t.web?['link: '+t.web]:[])],t.state);
for(const p of reliefPlaces)if(/\bIG |Demosth|Plato/.test(p.why))add('slabs/'+p.id,'remark',p.why,p.why.match(/\([^)]*\d[^)]*\)/)?.[0]??p.why,'known');
// Notes that builders left in the code: authors named in a comment, or in a `real:` field.
const who=/Aristoph|Xenoph|Thucyd|Thukyd|Plutarch|Pausanias|\bIG I|Herodot|Lysias|Demosth|Aischin|Aeschin|Ath\. ?Pol|Constitution of|Hesiod|Theophr|Plato\b|Platon,|Athenaios|Diodor|Homer\b|Isokr|Andok|Pollux|Harpokr|Strabo|Vitruv/;
const skip=new Set(['src/data/objects.js','src/data/places.js','src/data/shrines.js','src/data/outlooks.js','src/life/days/festivals.js','src/life/days/deck.js']);
const walk=d=>readdirSync(new URL(d,root),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):e.name.endsWith('.js')?[d+'/'+e.name]:[]);
for(const f of [...walk('src/game'),...walk('src/life'),...walk('src/data')]){
  if(skip.has(f))continue;
  read(f).split('\n').forEach((l,i)=>{const c=l.match(/(^|\s)\/\/.*$|^\s*\*.*$/),r=l.match(/real:'([^']+)'/);
    if(r)add(`real/${f.slice(4)}/${l.match(/id:'([^']+)'/)?.[1]??i}`,'remark',(l.match(/said:'([^']+)'/)?.[1]??'').slice(0,200),r[1],'');
    else if(c&&who.test(c[0]))add(`note/${f.slice(4)}/${createHash('md5').update(c[0].trim()).digest('hex').slice(0,6)}`,'remark',c[0].trim(),c[0].match(who)[0]+' …','')})}
export const print=r=>createHash('md5').update(r.claim+'\u0000'+r.source+'\u0000'+r.mark).digest('hex').slice(0,8);
const kept=new Map(),K='data/history/sources-opened.tsv';
if(existsSync(new URL(K,root)))for(const l of read(K).split('\n').slice(1))if(l){const [id,mark,state,opened,note]=l.split('\t');kept.set(id,{mark,state,opened,note})}
const flat=s=>s.replace(/\s+/g,' ').trim();
if(out){
  const lines=['id\tkind\tclaim\tsource\tmark\tstate\topened\tnote'],n={};
  for(const r of rows){const k=kept.get(r.id),state=!k?(!r.source&&/ours|likely|inferred|invented|^$/.test(r.mark)?'no source named':'OPEN'):k.mark!==print(r)?'changed since: '+k.state:k.state;n[state]=(n[state]??0)+1;
    lines.push([r.id,r.kind,flat(r.claim),flat(r.source),r.mark,state,k?.opened??'',k?.note??''].join('\t'))}
  writeFileSync(out,lines.join('\n')+'\n');console.log(rows.length,'claims',JSON.stringify(n));
}
