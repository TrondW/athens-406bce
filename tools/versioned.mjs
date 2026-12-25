// Gives every file of the hosted copy an address with its fingerprint in it, /v/FINGERPRINT/path.
// Such an address never means anything else, so a browser keeps the file for good and never asks again,
// and a page that is open while a new version goes up stays with its own files.
//
// The code (src, node_modules) moves as one: its modules, workers and style sheets name each other by relative path and go
// on doing so. Every other file, a picture, a model, a sound, a table, has a fingerprint of its own. Where the code writes
// its address in full, the address is changed here. Where the code puts it together from a folder and a name, it asks
// src/core/address.js, and the table in there is filled here.
import {createHash} from 'node:crypto';
import {posix} from 'node:path';
import {sumOf} from '../src/core/baked.js';

export const isCode=f=>f.startsWith('node_modules/')||f.startsWith('src/')&&!(f.startsWith('src/data/')&&!/\.(js|css)$/.test(f));
const HERE='~~~~~~~~~~',TABLE='src/core/address.js',EMPTY='const marks={};';
const roots='external_assets|assets|generated|media|data|src|node_modules';
// An address begins right after a quote, a bracket or the end of a ${…}. Prose in comments does not count.
const whole=new RegExp(String.raw`(?<=['"\`}(])\/(?:${roots})\/[\w./-]*`,'g'),near=/(?<=['"`(])\.{1,2}\/[\w./-]*/g;
const print=parts=>{const h=createHash('sha256');for(const p of parts)h.update(p).update('\0');return h.digest('hex').slice(0,HERE.length)};

/**
 * `files`: path -> Buffer. Returns `out`, the same files at their new addresses, with `page` rewritten at its old one.
 * `plain` lists the files that nothing in the code names: licences, notes. They keep their old address.
 */
export function versioned(files,{page='index.html'}={}){
  const names=[...files.keys()].filter(f=>f!==page).sort(),data=names.filter(f=>!isCode(f)),code=names.filter(isCode),has=new Set(names);
  const under=(list,p)=>list.some(f=>f.startsWith(p));
  const out=new Map(),marks=new Map(),doing=new Set(),wide=new Set(),faults=[];
  const place=(mark,f)=>'/v/'+mark+'/'+f;
  /** The fingerprint of a data file. A table that names other files carries their new addresses. */
  const mark=f=>{
    if(marks.has(f))return marks.get(f);
    if(doing.has(f))throw new Error('files that name each other in a circle: '+[...doing].join(', '));
    doing.add(f);
    const body=f.endsWith('.json')?Buffer.from(files.get(f).toString('utf8').replace(whole,at=>{
      const p=at.slice(1);if(!has.has(p))return at;
      if(isCode(p))throw new Error(`${f} names ${at}. A table cannot name code, whose address depends on the table.`);
      return place(mark(p),p);
    })):files.get(f);
    const m=print([f,body]);doing.delete(f);marks.set(f,m);out.set(place(m,f).slice(1),body);
    return m;
  };
  const rewrite=(from,own)=>{
    const text=files.get(from).toString('utf8'),asks=/\baddress\.js['"]/.test(text);
    const put=at=>{
      const step=at[0]==='.',p=step?posix.join(posix.dirname(from),at):at.slice(1);
      if(has.has(p))return isCode(p)?(step?at:place(own,p)):place(mark(p),p);
      // The beginning of an address: the code adds the rest.
      const inData=under(data,p),inCode=under(code,p);
      if(!inData)return inCode&&!step?place(own,p):at;
      if(!asks){faults.push(`${from} puts an address together from ${at}. Let it ask at() of ${TABLE}.`);return at}
      wide.add(p);return at;
    };
    return from===page?text.replace(whole,put):text.replace(whole,put).replace(near,put);
  };
  const texts=new Map(code.filter(f=>/\.(js|css|html)$/.test(f)).map(f=>[f,rewrite(f,HERE)]));
  if(faults.length)throw new Error(faults.join('\n'));
  if(wide.size){
    const table=Object.fromEntries(data.filter(f=>[...wide].some(p=>f.startsWith(p))).map(f=>['/'+f,mark(f)])),t=texts.get(TABLE);
    if(!t?.includes(EMPTY))throw new Error('no empty table in '+TABLE);
    texts.set(TABLE,t.replace(EMPTY,()=>'const marks='+JSON.stringify(table)+';'));
  }
  const own=print(code.flatMap(f=>[f,texts.get(f)??files.get(f)]));
  for(const f of code)out.set(place(own,f).slice(1),texts.has(f)?Buffer.from(texts.get(f).replaceAll('/v/'+HERE+'/','/v/'+own+'/')):files.get(f));
  if(files.has(page))out.set(page,Buffer.from(rewrite(page,own)));
  const plain=data.filter(f=>!marks.has(f));for(const f of plain)out.set(f,files.get(f));
  return {out,plain,code:own,marks,address:f=>isCode(f)?place(own,f):marks.has(f)?place(marks.get(f),f):'/'+f};
}

/**
 * Prepared results (src/core/baked.js) name the source files they came from, and the page reads all of those again to see
 * whether they have changed. In the hosted copy they cannot: compared here once, the list is emptied.
 */
export function settled(files){
  const all=new Map(files);
  for(const [f,b] of files){
    if(!/^src\/data\/baked\/[\w-]+\.json$/.test(f))continue;
    const text=b.toString('utf8'),{inputs,sum}=JSON.parse(text);
    if(sumOf(inputs.map(i=>files.get(i.slice(1)).toString('utf8')))!==sum)throw new Error(f+' is out of date: node tools/bake-city.mjs');
    const now=text.replace(/"inputs":\s*\[[^\]]*\]/,'"inputs":[]').replace(/"sum":\s*"\w+"/,'"sum":'+JSON.stringify(sumOf([])));
    const got=JSON.parse(now);if(got.inputs.length||got.sum!==sumOf([]))throw new Error(f+': its list of sources is not where it was');
    all.set(f,Buffer.from(now));
  }
  return all;
}
