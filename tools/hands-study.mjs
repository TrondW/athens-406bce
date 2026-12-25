// Close-ups of hands: node tools/hands-study.mjs OUT [--root COPY] [--who hero|folk] [--list FILE]
// The list is a module: export const people={...}; export const sheets={name:{cells:[[who,view,side],...],columns,cell}}.
import {mkdirSync,writeFileSync,rmSync} from 'node:fs';import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';
import {takePages} from './page-slots.mjs';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]},root=resolve(opt('root','.')),who=opt('who',''),file=resolve(opt('list','tools/hands-study-list.mjs')),only=opt('only','')?.split(',').filter(Boolean),out=resolve(a[0]);mkdirSync(out,{recursive:true});
const {people,sheets}=await import(pathToFileURL(file));await takePages(1);
const pp=(await import('puppeteer-core')).default,{startServer}=await import(join(root,'tools/serve.mjs')),server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:3e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio']});
const stop=async c=>{try{await Promise.race([b.close(),new Promise(r=>setTimeout(r,4000))])}catch{}try{b.process()?.kill('SIGKILL')}catch{}process.exit(c)};
for(const s of ['SIGTERM','SIGINT','SIGHUP'])process.on(s,()=>stop(1));setTimeout(()=>{console.log('STOPPED after 8 minutes');stop(1)},48e4);
try{
  const p=await b.newPage();await p.setViewport({width:800,height:800});p.on('pageerror',e=>console.log('PAGE ERROR '+(e.stack??e.message).slice(0,900)));p.on('console',m=>{if(/error|warn/.test(m.type())&&!/404/.test(m.text()))console.log(m.type(),m.text().slice(0,500))});
  await p.goto(`http://127.0.0.1:${port}/tools/hands-study.html?who=${who}`,{waitUntil:'domcontentloaded'});await p.waitForFunction('window.__READY===true',{timeout:240000,polling:300});
  await p.evaluate(o=>window.__define(o),people);
  for(const [name,s] of Object.entries(sheets)){
    if(only?.length&&!only.includes(name))continue;
    const cells=s.cells.filter(c=>who==='hero'?people[c[0]].hero:who==='folk'?!people[c[0]].hero:true);if(!cells.length)continue;
    try{const d=await p.evaluate((c,n,z,o)=>window.__sheet(c,n,z,o),cells,s.columns??4,s.cell??[360,360],s.options??{});writeFileSync(join(out,name+'.jpg'),Buffer.from(d.split(',')[1],'base64'));console.log(join(out,name+'.jpg'))}catch(e){console.log('FAILED',name,e.message.slice(0,600))}
  }
}catch(e){console.log('FAILED',e.message.slice(0,1500));await stop(1)}
void rmSync;await stop(0);
