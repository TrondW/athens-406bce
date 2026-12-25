// Loading, frame time and hitches at fifteen places, in one table.
//   node tools/city-bench.mjs OUT_DIR                     this copy
//   node tools/city-bench.mjs OUT_DIR --against COPY      COPY first, then this one
//   node tools/city-bench.mjs OUT_DIR --table             print the table again
// It opens the city as a player does, jumps to each place and walks there in
// real time. "still" is one whole frame with the graphics card waited for.
// "max" includes the jump itself. Takes about three minutes a copy.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)),a=process.argv.slice(2),k=a.indexOf('--against'),other=k<0?null:path.resolve(a.splice(k,2)[1]);
const again=a.includes('--table'),out=path.resolve(a.find(x=>!x.startsWith('--'))??'shots/bench');
const sets=[['before',other],['after',path.resolve(here,'..')]].filter(([n,r])=>r||(again&&fs.existsSync(path.join(out,n,'walk.json'))));
if(!again)for(const [name,root] of sets){
  const r=spawnSync(process.execPath,[path.join(here,'speed-lab.mjs'),path.join(out,name),'--root',root,'--walk','--alone'],{encoding:'utf8',maxBuffer:1e8});
  fs.mkdirSync(path.join(out,name),{recursive:true});fs.writeFileSync(path.join(out,name,'log.txt'),r.stdout+r.stderr);
  if(r.status){console.error(r.stdout.slice(-1500)+r.stderr);process.exit(1)}
  if(/PAGE ERRORS/.test(r.stdout))console.log(name+' '+r.stdout.slice(r.stdout.indexOf('PAGE ERRORS')));
}
const read=(n,f)=>JSON.parse(fs.readFileSync(path.join(out,n,f))),names=sets.map(s=>s[0]);
const load=names.map(n=>read(n,'load.json')),walk=names.map(n=>read(n,'walk.json'));
const line=(label,values)=>console.log(label.padEnd(26)+values.map(v=>String(v).padStart(10)).join(''));
line('',names);
line('first control, s',load.map(l=>((l.playable??l.ready)/1000).toFixed(1)));
line('everything ready, s',load.map(l=>(l.ready/1000).toFixed(1)));
line('memory at start, MB',load.map(l=>l.heap));
line('memory after the walks, MB',walk.map(w=>w.at(-1).heap));
line('shader programs',load.map(l=>l.programs));
const cols=['still','calls','median','p95','max','over50'];
console.log('\n'+'place'.padEnd(14)+cols.map(c=>c.padStart(sets.length*9)).join(''));
walk.at(-1).forEach((r,i)=>console.log(r.id.padEnd(14)+cols.map(c=>walk.map(w=>String(w[i]?.[c]??'-').padStart(9)).join('')).join('')));
console.log('\nMilliseconds. over50 counts frames longer than 50 ms.'+(sets.length>1?' Each pair is before, after.':''));
