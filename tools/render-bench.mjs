// Times whole frames of the live city, and saves a still of each view.
//   node tools/render-bench.mjs OUT_DIR [--query 'a=1&b=2'] [--sets base,all] [--frames 40] [--hour 16.2]
// Every frame waits for the GPU, so the times are real cost, slightly higher
// than play. Columns are mean, median and 95th percentile ms. A set is a name from SETS or optics settings such as taa:0+ssr:0.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';
import puppeteer from 'puppeteer-core';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [,,out,...rest]=process.argv;
if(!out)throw new Error('usage: render-bench.mjs OUT_DIR');
const option=(n,d)=>{const i=rest.indexOf('--'+n);return i<0?d:rest[i+1]};
const frames=+option('frames',40),hour=+option('hour',16.2),only=option('only','').split(',').filter(Boolean);
const sets=option('sets','default').split(',');
// City coordinates. Height is above the ground at each point.
const views=JSON.parse(fs.readFileSync(option('views',path.join(root,'tools/render-bench-views.json')))).filter(v=>!only.length||only.includes(v.id));
fs.mkdirSync(out,{recursive:true});
const server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const chrome=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:3e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars']});
const quit=code=>{chrome.process()?.kill('SIGKILL');process.exit(code)};
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>quit(1));
try{
  const page=await (await chrome.createBrowserContext()).newPage(),errors=new Set();
  await page.setViewport({width:1920,height:1080});
  page.on('pageerror',e=>errors.add(e.message.slice(0,400)));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL:/.test(m.text()))errors.add(m.text().slice(0,400))});
  await page.goto(`http://127.0.0.1:${port}/?people=1&animals=1&walk=0&view=7&${option('query','')}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__READY===true',{timeout:240000,polling:500});
  await page.evaluate(h=>{window.__setLoopPaused(true);window.__setHudVisible(false);window.__setHour(h)},hour);
  const rows=[];
  for(const view of views)for(const set of sets){
    const r=await page.evaluate(async(v,set,frames)=>{
      const A=window.__ATHENS,gl=A.renderer.getContext(),g=window.__heightAt,px=new Uint8Array(4);
      A._benchBase??={...A.post.settings};
      Object.assign(A.post.settings,A._benchBase);
      A.setViewMode(v.orbit?'lookout':'street');
      if(set!=='default')for(const p of set.split('+')){const[k,n]=p.split(':');A.post.settings[k]=+n}
      const at=(p,o)=>[p[0]+o*(v.move?.[0]??0),p[1]+(v.abs?0:g(p[0],p[2])),p[2]+o*(v.move?.[1]??0)];
      const step=(i,dt)=>{window.__filmStep(dt,at(v.pos,i),at(v.target,i),v.fov??52,0);};
      for(let i=0;i<24;i++){step(0,1/60);if(i%4===3)await new Promise(q=>setTimeout(q,30))}
      // The film step asks for new shadows every frame. Play redraws them on
      // its own schedule, so measure that.
      const draw=A.renderFrame;
      A.renderFrame=function(...a){this._shadowsDirty=false;return draw.apply(this,a)};
      const t=[];
      for(let i=0;i<frames;i++){
        const a=performance.now();
        step(i/60*1.4,1/60);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
        t.push(performance.now()-a);
        if(i%8===7)await new Promise(q=>setTimeout(q,1));
      }
      A.renderFrame=draw;
      const c=A.renderer.domElement,o=new OffscreenCanvas(1920,1080);
      step(frames/60*1.4,1/60);o.getContext('2d').drawImage(c,0,0,1920,1080);
      const u=new Uint8Array(await(await o.convertToBlob({type:'image/jpeg',quality:.92})).arrayBuffer());
      let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));
      t.sort((a,b)=>a-b);
      return{mean:t.reduce((a,b)=>a+b)/t.length,median:t[t.length>>1],p95:t[Math.floor(t.length*.95)],image:btoa(s),size:[c.width,c.height],calls:A.renderer.info.render.calls};
    },view,set,frames);
    fs.writeFileSync(path.join(out,`${view.id}--${set.replace(/[:+]/g,'_')}.jpg`),Buffer.from(r.image,'base64'));
    delete r.image;rows.push({view:view.id,set,...r});
    console.log(view.id.padEnd(12),set.padEnd(24),r.mean.toFixed(1).padStart(6),r.median.toFixed(1).padStart(6),r.p95.toFixed(1).padStart(6),r.size.join('x'));
  }
  fs.writeFileSync(path.join(out,'times.json'),JSON.stringify({hour,rows,errors:[...errors]},null,1));
  console.log(errors.size?'ERRORS\n'+[...errors].join('\n'):'no page errors');
}catch(e){console.error(e);quit(1)}
quit(0);
