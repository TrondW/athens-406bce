// How long until the visitor has control. Opens the title in turn from two
// copies, in one page place, so that both meet much the same load.
//   node tools/load-lab.mjs OUT_DIR --roots A,B[,A…] [--q 'x=1'] [--ready] [--trace] [--list] [--after 60]
// --list writes src/data/early-files.json: what the visit reads before control.
// Run tools/preload.mjs afterwards.
// The files are read once before each run, so that the disk is alike for all; --cold leaves that out
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {startServer} from './serve.mjs';
import {takePages} from './page-slots.mjs';
import {listed} from './preload.mjs';
import puppeteer from 'puppeteer-core';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]},flag=n=>{const i=a.indexOf('--'+n);return i>=0&&!!a.splice(i,1)};
const ready=flag('ready'),trace=flag('trace'),after=+opt('after',0),list=flag('list'),cold=flag('cold'),roots=opt('roots','.').split(',').map(r=>path.resolve(r)),q=opt('q',''),out=path.resolve(a[0]??'shots/load');fs.mkdirSync(out,{recursive:true});
await takePages(1);
const servers=new Map();for(const r of roots)if(!servers.has(r))servers.set(r,await startServer(0,r));
let chrome;const quit=c=>{try{chrome?.process()?.kill('SIGKILL')}catch{}process.exit(c)};
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>quit(1));
setTimeout(()=>{console.log('STOPPED after 9 minutes');quit(1)},54e4);
let n=0;
const early=r=>{try{return JSON.parse(fs.readFileSync(path.join(r,'src/data/early-files.json')))}catch{return[]}};
for(const r of roots){
  if(!cold)for(const f of new Set([...listed(),...early(path.resolve('.')).map(f=>f.href)]))try{fs.readFileSync(r+f)}catch{}
  // A new browser each time: nothing is kept from the run before.
  chrome=await puppeteer.launch({timeout:120000,executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio']});
  try{
    // A private window keeps its cache and its storage in memory. The profile lies on
    // a slow disk, and waiting for that disk is not part of the city's loading time.
    const page=await (await chrome.createBrowserContext()).newPage(),errors=new Set();await page.setViewport({width:1440,height:810});
    page.on('pageerror',e=>errors.add(e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error')errors.add(m.text().slice(0,300))});
    const load=os.loadavg()[0];
    // Time the page itself was at work. Waiting for a busy Mac does not count.
    const cdp=await page.createCDPSession();await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
    if(after)await page.evaluateOnNewDocument(()=>{window.__LONG=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__LONG.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});
      // Which shader programs the page had to wait for once the visitor had control.
      window.__WAITED=[];const G=WebGL2RenderingContext.prototype;
      for(const k of ['getProgramInfoLog','getProgramParameter','getActiveUniform','finish','readPixels','getBufferSubData','texSubImage2D','texImage2D','bufferData']){
        const f=G[k];G[k]=function(...a){
          const at=performance.now(),r=f.apply(this,a),ms=performance.now()-at;
          if(ms>60&&window.__PLAYABLE_AT){let name='';if(a[0] instanceof WebGLProgram)for(const s of this.getAttachedShaders(a[0])??[])name=(this.getShaderSource(s)??'').match(/#define SHADER_NAME (.*)/)?.[1]??name;
            window.__WAITED.push([Math.round(at-window.__PLAYABLE_AT),Math.round(ms),k,name])}
          return r};
      }
    });
    if(list)await page.evaluateOnNewDocument(()=>performance.setResourceTimingBufferSize(6000));
    if(trace)await page.tracing.start({path:path.join(out,`${n}-trace.json`),categories:['toplevel','gpu','devtools.timeline','blink.user_timing','loading','disabled-by-default-gpu.service']});
    await page.goto(`http://127.0.0.1:${servers.get(r).port}/?${q}`,{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction('window.__PLAYABLE',{timeout:200000,polling:50});
    const work=(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value;
    if(list){
      const all=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.responseEnd>0&&e.responseEnd<window.__PLAYABLE_AT).map(e=>({href:new URL(e.name),as:e.initiatorType,at:e.startTime})).filter(e=>e.href.origin===location.origin&&!/\.(js|css)$/.test(e.href.pathname)).map(e=>({href:e.href.pathname,as:e.as==='img'?'image':'fetch',at:e.at})));
      const seen=new Set(['/media/title.jpg','/favicon.ico']),kept=all.sort((a,b)=>a.at-b.at).filter(e=>!seen.has(e.href)&&seen.add(e.href)&&fs.existsSync(r+e.href)).map(({href,as})=>({href,as}));
      fs.writeFileSync('src/data/early-files.json','[\n'+kept.map(e=>JSON.stringify(e)).join(',\n')+'\n]\n');console.log(kept.length+' files, '+(kept.reduce((a,e)=>a+fs.statSync(r+e.href).size,0)/1e6).toFixed(0)+' MB');
    }
    if(trace)await page.tracing.stop();
    await page.screenshot({path:path.join(out,`${n}-first.jpg`),type:'jpeg',quality:90});
    const d=await page.evaluate(()=>({control:window.__PLAYABLE_AT,stages:window.__BOOT_TIMINGS,programs:window.__ATHENS.renderer.info.programs.length,textures:window.__ATHENS.renderer.info.memory.textures,heap:Math.round(performance.memory.usedJSHeapSize/1e6)}));
    if(ready){await page.waitForFunction('window.__READY',{timeout:200000,polling:100});d.ready=await page.evaluate(()=>window.__READY_AT)}
    if(after){
      await new Promise(done=>setTimeout(done,after*1000));
      const [long,slow,waited]=await page.evaluate(s=>[window.__LONG.filter(([t])=>t>window.__PLAYABLE_AT&&t<window.__PLAYABLE_AT+s*1000).map(e=>e[1]),window.__SLOW_STEPS?.filter(s=>s[1]>30),window.__WAITED],after);
      const over=n=>long.filter(x=>x>n).length;console.log(`   in ${after} s after control: pauses over 50 ms ${over(50)}, over 100 ${over(100)}, over 250 ${over(250)}, longest ${Math.max(0,...long)}, together ${long.reduce((a,b)=>a+b,0)} ms; slow steps ${JSON.stringify(slow??[])}; waits for the graphics card ${JSON.stringify(waited)}`);
    }
    d.work=work;let p=0;const steps=Object.entries(d.stages??{}).map(([k,v])=>{const s=k+' '+((v-p)/1000).toFixed(1);p=v;return s});
    console.log(`${n} ${path.basename(r)}: control ${(d.control/1000).toFixed(1)} s, page at work ${d.work.toFixed(1)} s${d.ready?` ready ${(d.ready/1000).toFixed(1)} s`:''} · load ${load.toFixed(0)} · programs ${d.programs} textures ${d.textures} heap ${d.heap}\n   ${steps.join(' · ')}${errors.size?'\n   ERRORS '+[...errors].join('\n   '):''}`);
  }catch(e){console.log(n,path.basename(r),'FAILED',e.message.slice(0,300))}
  try{chrome.process()?.kill('SIGKILL')}catch{}
  n++;
}
quit(0);
