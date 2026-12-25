// Opens the live city as a player would and measures loading, walking and memory.
//   node tools/speed-lab.mjs OUT_DIR [--q 'a=1&b=2'] [--cpu] [--walk] [--js file.js] [--alone] [--size 1440x810] [--root COPY]
// --cpu saves a CPU profile of loading and prints the most costly functions and files.
// --walk walks fifteen routes in real time and lists the slow frames.
// --visit opens the title as a visitor sees it; otherwise the walk starts at once.
// --slow walks too, and names the functions that ran in each slow frame.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';
import {takePages} from './page-slots.mjs';
import puppeteer from 'puppeteer-core';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]},flag=n=>{const i=a.indexOf('--'+n);if(i<0)return false;a.splice(i,1);return true};
const visit=flag('visit'),q=(visit?'':'title=0&walk=1&people=1&animals=1&')+opt('q',''),js=opt('js'),init=opt('init'),slots=flag('alone')?'all':+opt('slots',1),[W,H]=opt('size','1440x810').split('x').map(Number),cpu=flag('cpu'),slowcpu=flag('slow'),walk=flag('walk')||slowcpu,stay=+opt('stay',0),root=path.resolve(opt('root',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const out=path.resolve(a[0]??'shots/lab');fs.mkdirSync(out,{recursive:true});
await takePages(slots);
const server=await startServer(0,root);
const chrome=await puppeteer.launch({timeout:120000,executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
const quit=c=>{try{chrome.process()?.kill('SIGKILL')}catch{}process.exit(c)};
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>quit(1));
setTimeout(()=>{console.log('STOPPED after 9 minutes');quit(1)},54e4);
export function summarise(profile,top=45){
  const nodes=new Map(profile.nodes.map(n=>[n.id,n])),self=new Map();
  const parent=new Map();for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id);
  profile.samples.forEach((id,i)=>self.set(id,(self.get(id)??0)+profile.timeDeltas[i]/1000));
  const fn=new Map(),incl=new Map(),file=new Map();
  for(const [id,ms] of self){
    const n=nodes.get(id),f=n.callFrame,u=f.url.replace(/^.*?:\d+\//,'').replace(/\?.*/,'');
    const k=(f.functionName||'(anon)')+' '+u+':'+(f.lineNumber+1);fn.set(k,(fn.get(k)??0)+ms);file.set(u||f.functionName,(file.get(u||f.functionName)??0)+ms);
    const seen=new Set();for(let p=id;p!=null;p=parent.get(p)){const g=nodes.get(p).callFrame,kk=(g.functionName||'(anon)')+' '+g.url.replace(/^.*?:\d+\//,'')+':'+(g.lineNumber+1);if(!seen.has(kk)){seen.add(kk);incl.set(kk,(incl.get(kk)??0)+ms)}}
  }
  const show=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,top).map(([k,v])=>v.toFixed(0).padStart(7)+' '+k).join('\n');
  return 'SELF ms\n'+show(fn)+'\n\nFILES ms\n'+show(file)+'\n\nINCLUSIVE ms\n'+[...incl].sort((a,b)=>b[1]-a[1]).slice(0,top*3).map(([k,v])=>v.toFixed(0).padStart(7)+' '+k).join('\n');
}
try{
  const page=await (await chrome.createBrowserContext()).newPage(),errors=globalThis.errors=new Set();
  await page.setViewport({width:W,height:H});
  page.on('pageerror',e=>errors.add('ERR '+e.message.slice(0,400)));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL:/.test(m.text()))errors.add(m.text().slice(0,400))});
  await page.evaluateOnNewDocument(()=>{
    window.__LAB={t0:performance.now(),long:[]};
    new PerformanceObserver(l=>{for(const e of l.getEntries())window.__LAB.long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});
    performance.setResourceTimingBufferSize(6000);
  });
  if(init)await page.evaluateOnNewDocument(fs.readFileSync(init,'utf8'));
  const cdp=await page.createCDPSession();
  if(cpu){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start')}
  await page.goto(`http://127.0.0.1:${server.port}/?${q}`,{waitUntil:'domcontentloaded',timeout:120000});
  const shot=async n=>fs.writeFileSync(path.join(out,n+'.jpg'),await page.screenshot({type:'jpeg',quality:88}));
  const first=await page.waitForFunction(()=>window.__PLAYABLE||window.__READY,{timeout:300000,polling:50}).then(()=>page.evaluate(()=>Math.round(performance.now())));
  await shot('first');
  await page.waitForFunction('window.__READY===true',{timeout:300000,polling:100});
  if(cpu){const {profile}=await cdp.send('Profiler.stop');fs.writeFileSync(path.join(out,'load.cpuprofile'),JSON.stringify(profile));const s=summarise(profile);fs.writeFileSync(path.join(out,'load.txt'),s);console.log(s.split('\n').slice(0,95).join('\n'))}
  const load=await page.evaluate(()=>{const r=performance.getEntriesByType('resource');return{playable:window.__PLAYABLE_AT??null,ready:window.__READY_AT??Math.round(performance.now()),stages:window.__BOOT_TIMINGS,waits:window.__BOOT_WAITS,after:window.__LAB.long.filter(x=>x[0]>(window.__PLAYABLE_AT??1e9)-20),
    requests:r.length,mb:+(r.reduce((n,e)=>n+e.decodedBodySize,0)/1e6).toFixed(1),lastByte:Math.round(Math.max(...r.map(e=>e.responseEnd))),
    long:window.__LAB.long.filter(x=>x[1]>400).length,heap:Math.round(performance.memory.usedJSHeapSize/1e6),
    geometries:window.__ATHENS.renderer.info.memory,programs:window.__ATHENS.renderer.info.programs.length}});
  fs.writeFileSync(path.join(out,'load.json'),JSON.stringify(load));
  console.log('first control seen',first,JSON.stringify(load,null,1));
  await shot('ready');
  if(stay)await new Promise(r=>setTimeout(r,stay*1000));
  if(js)console.log('js:',JSON.stringify(await page.evaluate('(async()=>{'+fs.readFileSync(js,'utf8')+'\n})()'),null,1));
  if(walk){
    const {routes}=await import('./speed-routes.mjs');
    let zero;if(slowcpu){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start');
      // A function that can be found in the profile ties its clock to the page's.
      zero=await page.evaluate(()=>{const speedLabClock=()=>{const t=performance.now();while(performance.now()-t<40);return t};return speedLabClock()})}
    const rows=await page.evaluate(async routes=>{
      const W=window.__WALKER,A=window.__ATHENS,rows=[];window.__setLoopPaused(false);
      const next=()=>new Promise(requestAnimationFrame);
      for(const r of routes){
        // Let the readings of the last place drain, so they do not count here.
        for(let i=0;i<20;i++)await next();
        const t0=performance.now();W.enterAt(r.x,r.z,r.yaw,0);const jump=performance.now()-t0;
        let last=performance.now();const t=[],slow=[],from=last;
        W.keys.add('w');if(r.run)W.keys.add('shift');
        while(last-from<r.seconds*1000){await next();const n=performance.now(),d=n-last;last=n;t.push(d);if(d>50)slow.push([Math.round(n-from),Math.round(d)]);if(r.turn)W.yaw+=r.turn*d/1000}
        W.keys.clear();
        // The whole cost of a frame, standing at the end of the walk.
        window.__setLoopPaused(true);
        const gl=A.renderer.getContext(),px=new Uint8Array(4),whole=[];
        A.renderer.info.autoReset=false;let drawn;for(let i=0;i<36;i++){A.renderer.info.reset();const n=performance.now();window.__STREAMER.update(W.worldPos,W.velocity,W.lookDir,A.time,1/60);A.renderFrame(1/60);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);whole.push(performance.now()-n);drawn={calls:A.renderer.info.render.calls,tris:A.renderer.info.render.triangles};if(i%8===7)await next()}
        A.renderer.info.autoReset=true;window.__setLoopPaused(false);whole.sort((a,b)=>a-b);
        const s=t.slice(30).sort((a,b)=>a-b);
        rows.push({id:r.id,from:Math.round(from),still:+whole[18].toFixed(1),tris:drawn.tris,over50:slow.length,jump:Math.round(jump),frames:t.length,median:+s[s.length>>1].toFixed(1),p95:+s[Math.floor(s.length*.95)].toFixed(1),max:+Math.max(...t).toFixed(0),slow,at:[Math.round(W.worldPos.x),Math.round(W.worldPos.z)],calls:drawn.calls,heap:Math.round(performance.memory.usedJSHeapSize/1e6),geo:A.renderer.info.memory.geometries,tex:A.renderer.info.memory.textures});
      }return rows},routes);
    for(const r of rows)console.log(r.id.padEnd(12),'still',r.still,'calls',r.calls,'tris',r.tris,'median',r.median,'p95',r.p95,'max',r.max,'jump',r.jump,'heap',r.heap,'geo',r.geo,'tex',r.tex,'end',r.at.join(),'slow',JSON.stringify(r.slow));
    if(slowcpu){
      const {profile}=await cdp.send('Profiler.stop'),nodes=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();
      for(const n of profile.nodes)for(const c of n.children??[])up.set(c,n.id);
      const name=id=>{const f=nodes.get(id).callFrame;return (f.functionName||'(anon)')+' '+f.url.split('/').slice(-1)+':'+(f.lineNumber+1)};
      const at=[];let t=0;for(const d of profile.timeDeltas)at.push(t+=d/1000);
      const mark=profile.samples.findIndex(id=>nodes.get(id).callFrame.functionName==='speedLabClock');if(mark<0)throw Error('clock mark not in the profile');
      zero-=at[mark];
      for(const r of rows)for(const [end,ms] of r.slow){
        const b=r.from+end-zero,own=new Map(),all=new Map();
        profile.samples.forEach((id,i)=>{if(at[i]<b-ms-2||at[i]>b)return;const d=profile.timeDeltas[i]/1000;own.set(name(id),(own.get(name(id))??0)+d);const s=new Set();for(let q=id;q!=null;q=up.get(q))s.add(name(q));for(const n of s)all.set(n,(all.get(n)??0)+d)});
        const top=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([n,v])=>v.toFixed(0)+' '+n).join(' | ');
        console.log('\n'+r.id+' at '+end+' for '+ms+'\n  own: '+top(own,7)+'\n  in:  '+top(all,22));
      }
    }
    fs.writeFileSync(path.join(out,'walk.json'),JSON.stringify(rows,null,1));
  }
  if(errors.size)console.log('PAGE ERRORS\n'+[...errors].join('\n'));
}catch(e){console.log('FAILED',e.message.slice(0,1500),[...globalThis.errors??[]].join('\n'));quit(1)}
quit(0);
