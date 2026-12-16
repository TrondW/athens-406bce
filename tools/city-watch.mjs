// A development watcher for a large photo archive on removable storage.
// Sample source metadata and one folder per stop. Indexed captures are
// immutable. Do not allocate an OS watcher for every JPEG in every round.
import {readdirSync,statSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {locations} from './city-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));

export function revision(base){
  const hash=createHash('sha256');
  const track=path=>{
    const stat=statSync(join(base,path),{throwIfNoEntry:false});
    if(stat)hash.update(JSON.stringify([path,stat.size,stat.mtimeMs]));
  };
  function scan(path,pattern){
    for(const item of readdirSync(join(base,path),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
      const sub=join(path,item.name);
      if(item.isDirectory()&&!item.name.startsWith('.'))scan(sub,pattern);
      else if(item.isFile()&&pattern.test(item.name))track(sub);
    }
  }
  for(const path of ['src','tools','docs/scene-reviews','pipeline']){
    if(statSync(join(base,path),{throwIfNoEntry:false})?.isDirectory())
      scan(path,/\.(?:m?js|json|glsl|bin|html|py|cpp|hpp|webp)$/);
  }
  // Blender writes several images per scene. Its atomic JSON receipt
  // marks the complete set. Do not subscribe to our own cursor, survey,
  // gallery or location reports, or a review would trigger itself.
  const passes='out/city-loop/passes';
  if(statSync(join(base,passes),{throwIfNoEntry:false})?.isDirectory())
    scan(passes,/\.json$/);
  track('docs/city-notes.json');
  for(const {id} of locations)track(join('out/city-review',id));
  return hash.digest('hex');
}

function watch(){
  let active,last,timer,pending;
  const args=['tools/city-loop.mjs'];
  if(process.argv.includes('--gallery'))args.push('--gallery');
  const schedule=()=>{timer=setTimeout(check,10000)};
  function check(){
    try{
      const state=revision(root);
      if(last===state)return schedule();
      // Coalesce a burst of edits or a multi-location import, while
      // starting the first circuit immediately.
      if(last&&pending!==state){pending=state;return schedule()}
      pending=null;
      last=state;
      console.log(new Date().toISOString(),'Reviewing',last.slice(0,10));
      active=spawn(process.execPath,args,{cwd:root,stdio:'inherit'});
      active.on('error',error=>{last=null;console.error(error.message)});
      active.on('close',code=>{
        active=null;
        console.log(code===0?'Circuit complete':'Check the circuit log','· watching for edits');
        schedule();
      });
    }catch(error){
      console.error(error.message);
      schedule();
    }
  }
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
    clearTimeout(timer);
    if(active){active.removeAllListeners('close');active.kill('SIGTERM')}
  });
  check();
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)watch();
