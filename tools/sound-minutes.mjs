// Render typical minutes of the game to sound files, without speakers and without the city:
//   node tools/sound-minutes.mjs OUT [--root COPY] [minute…]
// Writes OUT/<minute>.wav (32-bit) and OUT/minutes.json. See tools/sound-minutes.js.
import {mkdirSync,writeFileSync,rmSync,readFileSync,existsSync} from 'node:fs';import {join,resolve,dirname} from 'node:path';import {fileURLToPath} from 'node:url';import {tmpdir} from 'node:os';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]};
const here=resolve(dirname(fileURLToPath(import.meta.url)),'..'),root=resolve(opt('root',here)),out=resolve(a.shift()??'.');mkdirSync(out,{recursive:true});
const pp=(await import('puppeteer-core')).default,{startServer}=await import(join(root,'tools/serve.mjs')),server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const prof=join(tmpdir(),'athens-minutes-'+process.pid);let b;
const stop=async c=>{try{await Promise.race([b?.close(),new Promise(r=>setTimeout(r,3000))])}catch{}rmSync(prof,{recursive:true,force:true});process.exit(c)};
export function wav(u8,rate){const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+u8.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(3,20);h.writeUInt16LE(2,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*8,28);h.writeUInt16LE(8,32);h.writeUInt16LE(32,34);h.write('data',36);h.writeUInt32LE(u8.length,40);return Buffer.concat([h,u8])}
try{
  b=await pp.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',userDataDir:prof,protocolTimeout:600000,args:['--disable-gpu','--no-first-run','--mute-audio']});
  const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,400)));p.on('console',m=>{if(['error','warn'].includes(m.type()))console.log('page:',m.text().slice(0,400))});
  await p.goto('http://127.0.0.1:'+port+'/tools/sound-minutes.html',{waitUntil:'load'});await p.waitForFunction('window.__READY===true',{timeout:40000,polling:100});
  const all=await p.evaluate(()=>MINUTES.list()),file=join(out,'minutes.json'),notes=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
  for(const m of all.filter(m=>!a.length||a.includes(m.id))){
    const t=Date.now(),x=await p.evaluate(id=>MINUTES.render(id).catch(e=>({error:String(e?.stack??e)})),m.id);if(x.error){console.log(m.id,'FAILED',x.error);continue}
    writeFileSync(join(out,m.id+'.wav'),wav(Buffer.from(x.pcm,'base64'),x.rate));delete x.pcm;notes[m.id]={...m,...x};writeFileSync(file,JSON.stringify(notes));
    console.log(m.id.padEnd(22),((Date.now()-t)/1000).toFixed(1)+' s','channels',x.most,x.rooms.join(','),'MB',(x.bytes/1e6).toFixed(1),'ms/frame',x.cost.mean.toFixed(3),x.cost.p99.toFixed(2),x.cost.max.toFixed(2),x.errors.length?x.errors.slice(0,3):'');
  }
  await stop(0);
}catch(e){console.log('FAILED',e.message);await stop(1)}
