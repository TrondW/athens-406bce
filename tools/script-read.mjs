// Reads the talks of the game as a screenplay: who, what he says, the pauses, each choice with its branches.
//   node tools/script-read.mjs FILE                 all scenes of a file, e.g. src/game/pack-two.js (or just pack-two)
//   node tools/script-read.mjs FILE SCENE…          only these
//   node tools/script-read.mjs FILE --list          names and lengths of the scenes
//   node tools/script-read.mjs FILE --words         everything else that is shown: tasks, notes, barks, things
//   node tools/script-read.mjs --voice WHO [FILE…]  every line of one person, scene by scene
import {readdirSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';

const root=fileURLToPath(new URL('..',import.meta.url)),args=process.argv.slice(2);
const flag=f=>{const i=args.indexOf(f);if(i<0)return false;args.splice(i,1);return true};
const find=n=>[n,join(root,n),join(root,'src/game',n),join(root,'src/game',n+'.js')].map(p=>resolve(p)).find(p=>existsSync(p)&&/\.m?js$/.test(p));
const load=async n=>{const p=find(n);if(!p)throw Error('no such file: '+n);return import(pathToFileURL(p))};
const isScene=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Array.isArray(o.beats);
/** All scenes of a module, wherever they stand in it: id → scene. */
export function scenesOf(m){
  const out=new Map(),seen=new Set(),walk=(o,k)=>{if(!o||typeof o!=='object'||seen.has(o)||ArrayBuffer.isView(o))return;seen.add(o);if(isScene(o)){out.set(k,o);return}for(const [n,v] of Object.entries(o))walk(v,n)};
  for(const [k,v] of Object.entries(m))walk(v,k);return out;
}
const cond=c=>typeof c==='function'?'(asked by code)':Object.entries(c).map(([k,v])=>k+(v===true?'':' = '+JSON.stringify(v))).join(', ');
const extras=b=>['feel','thing','clip','sit','stage','bag','look'].filter(k=>b[k]!=null).map(k=>k==='feel'?b[k]:k+' '+(typeof b[k]==='string'?b[k]:JSON.stringify(b[k]))).join(', ');
export function print(beats,names,ind='',out=[]){
  if(typeof beats==='function'){try{beats=beats()}catch{out.push(ind+'[made by code]');return out}}
  for(const b of beats??[]){
    if(Array.isArray(b)){const e=extras(b[2]??{});out.push(`${ind}${names(b[0]).toUpperCase()}${e?' ('+e+')':''}: ${b[1]}`)}
    else if(b.choose){out.push(`${ind}CHOICE ${b.choose}`);for(const o of b.options){out.push(`${ind}  > ${o.say}   [${o.value}]${o.if?' if '+cond(o.if):''}`);print(o.then,names,ind+'      ',out)}}
    else if(b.if){out.push(`${ind}IF ${cond(b.if)}`);print(b.then,names,ind+'    ',out);if(b.else){out.push(ind+'ELSE');print(b.else,names,ind+'    ',out)}}
    else if(b.set)out.push(`${ind}{set ${cond(b.set)}}`);
    else{const e=extras(b);out.push(ind+(b.say?`* ${b.say} *`:`(${b.pause??''})`)+(e?` (${e})`:''))}
  }
  return out;
}
const peopleOf=async m=>{const p={};for(const f of ['story-text.js','packs.js']){try{const x=await load(f);Object.assign(p,x.people,x.all?.people)}catch{}}return Object.assign(p,m?.people)};
const short=(p,id)=>p[id]?.name?.length<44?p[id].name:id;
const words=s=>s.split(/\s+/).filter(Boolean).length;

if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(flag('--voice')){
    const who=args.shift(),files=args.length?args:['story-text.js',...readdirSync(join(root,'src/game')).filter(f=>/^(pack-|story-side)/.test(f))];
    for(const f of files){const m=await load(f);for(const [id,s] of scenesOf(m)){const l=[],walk=o=>{if(Array.isArray(o)&&typeof o[0]==='string'&&typeof o[1]==='string'){if(o[0]===who)l.push(o[1]);return}if(o&&typeof o==='object')for(const v of Object.values(o))walk(v)};walk(s.beats);if(l.length)console.log(`-- ${f} ${id}\n   `+l.join('\n   '))}}
  }else{
    const list=flag('--list'),rest=flag('--words'),file=args.shift(),m=await load(file),all=scenesOf(m),p=await peopleOf(m);
    if(rest){
      const seen=new Set(),walk=(o,path)=>{if(typeof o==='string'){if(/\s/.test(o.trim())&&/[a-z]/.test(o))console.log(path+': '+o);return}if(!o||typeof o!=='object'||seen.has(o)||ArrayBuffer.isView(o)||isScene(o))return;seen.add(o);const n=Array.isArray(o);for(const [k,v] of Object.entries(o))walk(v,n&&v?.id?path+'.'+v.id:path+'.'+k)};
      for(const [k,v] of Object.entries(m))walk(v,k);
    }else for(const [id,s] of all){
      if(args.length&&!args.includes(id))continue;const t=print(s.beats,x=>short(p,x));
      if(list)console.log(id.padEnd(24),String(words(t.join(' '))).padStart(5),' ',(s.who??[]).join(', '));else console.log(`\n=== ${id} === (${(s.who??[]).join(', ')})\n`+t.join('\n'));
    }
  }
}
