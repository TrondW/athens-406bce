// One plain walk of some minutes, for comparing two settings: how many frames
// were late, what the page keeps, and what came back from the graphics card.
// Settings divided by | are walked one after another in one page place, so that
// they meet much the same load: --minutes 1.3 --q 'cold=0||cold=0'.
//   node tools/walk-lab.mjs OUT_DIR [--root COPY] [--minutes 3] [--q 'cold=0'] [--alone] [--lose]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {startServer} from './serve.mjs';
import {takePages} from './page-slots.mjs';
import {routes} from './speed-routes.mjs';
import puppeteer from 'puppeteer-core';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]},flag=n=>{const i=a.indexOf('--'+n);return i>=0&&!!a.splice(i,1)};
const lose=flag('lose'),alone=flag('alone'),root=opt('root'),minutes=+opt('minutes',3),all=opt('q',''),out=path.resolve(a[0]??'shots/walk');fs.mkdirSync(out,{recursive:true});
try{await takePages(alone?'all':1)}catch(e){console.log(e.message);process.exit(2)}
const server=await startServer(0,root&&path.resolve(root));
const chrome=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--enable-precise-memory-info']});
const quit=c=>{try{chrome.process()?.kill('SIGKILL')}catch{}process.exit(c)};
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>quit(1));
setTimeout(()=>{console.log('STOPPED after 9 minutes');quit(1)},54e4);
try{
  for(const q of all.split('|')){
  const page=await (await chrome.createBrowserContext()).newPage(),errors=new Set();await page.setViewport({width:1440,height:810});
  page.on('pageerror',e=>errors.add(e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error')errors.add(m.text().slice(0,300))});
  const go=()=>page.waitForFunction('window.__READY===true',{timeout:300000,polling:200});
  await page.goto(`http://127.0.0.1:${server.port}/?${lose?'title=1':'title=0&walk=1'}&people=1&animals=1&${q}`,{waitUntil:'domcontentloaded'});await go();
  if(lose){
    await page.evaluate(async()=>{[...document.querySelectorAll('.title-actions button')].find(b=>/^Free roam/.test(b.textContent)).click();await new Promise(r=>setTimeout(r,3000));document.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}));await new Promise(r=>setTimeout(r,14000));window.__WALKER.enterAt(-335,-435,.94,0);await new Promise(r=>setTimeout(r,4000))});
    const before=await page.evaluate(()=>[window.__WALKER.worldPos.x,window.__WALKER.worldPos.z]);
    await page.evaluate(()=>{window.__OLD=1;const x=window.__ATHENS.renderer.getContext().getExtension('WEBGL_lose_context');x.loseContext();setTimeout(()=>x.restoreContext(),2500)});
    await new Promise(r=>setTimeout(r,1200));await page.screenshot({path:path.join(out,'lost.jpg'),type:'jpeg'});
    await page.waitForFunction('!window.__OLD',{timeout:60000,polling:200});await go();await new Promise(r=>setTimeout(r,6000));
    console.log('stood at',before,'opens at',await page.evaluate(()=>[window.__WALKER.worldPos.x,window.__WALKER.worldPos.z,document.body.className]));
    await page.screenshot({path:path.join(out,'again.jpg'),type:'jpeg'});
  }else{
    const load0=os.loadavg()[0],rows=await page.evaluate(async(list,ms)=>{
      const W=window.__WALKER,next=()=>new Promise(requestAnimationFrame),cold=()=>({...window.__ATHENS.coldStore?.stats}),rows=[],t0=performance.now();let minute=null;window.__setLoopPaused(false);
      for(let i=0;performance.now()-t0<ms;i++){
        const r=list[i%list.length];W.enterAt(r.x,r.z,r.yaw,0);const from=performance.now(),b0=cold().back;let last=from,n=0,o50=0,o100=0,most=0,blocked=0;const slow=[];W.keys.add('w');if(r.run)W.keys.add('shift');
        // The first 2.5 s after a jump are an arrival and not counted.
        while(last-from<18000){await next();const t=performance.now(),d=t-last;last=t;if(t-from<2500)continue;n++;if(d>50){o50++;blocked+=d-50}if(d>100){o100++;slow.push(Math.round(d))}if(d>most)most=d;if(r.turn)W.yaw+=r.turn*d/1000}
        W.keys.clear();if(!minute&&performance.now()-t0>60000)minute=cold();
        rows.push({id:r.id,frames:n,over50:o50,over100:o100,most:Math.round(most),slow,back:(cold().back??0)-(b0??0)});
      }
      return {rows,minute,end:cold(),heap:Math.round(performance.memory.usedJSHeapSize/1e6)};
    },routes,minutes*6e4);
    const s=k=>rows.rows.reduce((n,r)=>n+r[k],0);
    for(const r of rows.rows)console.log(r.id.padEnd(13),'frames',r.frames,'over 50',r.over50,'over 100',r.over100,'most',r.most,'back',r.back,JSON.stringify(r.slow));
    console.log(`TOTAL ${q||'default'}: frames ${s('frames')} over50 ${s('over50')} over100 ${s('over100')} most ${Math.max(...rows.rows.map(r=>r.most))} heap ${rows.heap} · load ${load0.toFixed(0)} to ${os.loadavg()[0].toFixed(0)}`);
    console.log('back after the first minute',(rows.end.back??0)-(rows.minute?.back??0),JSON.stringify(rows.end));
  }
  if(errors.size)console.log('PAGE ERRORS\n'+[...errors].join('\n'));
  await page.close();
  }
}catch(e){console.log('FAILED',e.stack.slice(0,1500));quit(1)}
quit(0);
