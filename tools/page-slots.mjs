// Several agents share this Mac. When the overnight lock folder exists, stand in
// line for page places before opening a browser, in the same way as bin/shoot.mjs.
// Ask for one place, or for `all` when timings must not be disturbed.
import {existsSync,mkdirSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const places=['a','b','c'];
export async function takePages(wanted=1,folder=process.env.ATHENS_LOCKS??'/Volumes/Loadstar/Code/athens-work/locks',patience=36e4){
  if(!existsSync(folder))return;
  // Browser profiles and video parts go beside the locks, not on the small system disk.
  const temporary=join(folder,'..','tmp');mkdirSync(temporary,{recursive:true});process.env.TMPDIR=temporary;
  if(wanted==='all'||wanted>places.length)wanted=places.length;
  const held=[],alive=p=>{try{process.kill(p,0);return true}catch{return false}},gone=d=>rmSync(d,{recursive:true,force:true});
  const line=join(folder,'line'),name=Date.now()+'-'+process.pid,ticket=join(line,name);
  mkdirSync(line,{recursive:true});writeFileSync(ticket,wanted>1?'alone':'');
  process.on('exit',()=>{held.forEach(gone);gone(ticket)});
  // One after another. A run that needs every place does not hold up the short ones.
  const kind=f=>{try{return readFileSync(join(line,f),'utf8')}catch{return ''}};
  const ahead=()=>readdirSync(line).filter(f=>{if(!alive(+f.split('-')[1])){gone(join(line,f));return false}return f<name&&(wanted>1||kind(f)!=='alone')}).length;
  const began=Date.now();
  while(held.length<wanted){
    if(wanted>1&&Date.now()-began>patience){gone(ticket);throw Error(`Not all ${wanted} page places came free within ${Math.round(patience/60000)} minutes. Nothing was measured. Compare inside one place, or ask for a quiet hour.`)}
    if(ahead()){await new Promise(r=>setTimeout(r,1500));continue}
    for(const s of places){
      if(held.length===wanted)break;
      const d=join(folder,'page-'+s);
      try{mkdirSync(d);writeFileSync(join(d,'pid'),String(process.pid));held.push(d)}
      catch{try{if(!alive(+readFileSync(join(d,'pid'),'utf8')))gone(d)}catch{}}
    }
    // All places or none. What one run holds while it waits, nobody can use. The
    // ticket keeps its place in the line meanwhile.
    if(held.length<wanted){held.splice(0).forEach(gone);await new Promise(r=>setTimeout(r,300+Math.random()*900))}
  }
  gone(ticket);
}
