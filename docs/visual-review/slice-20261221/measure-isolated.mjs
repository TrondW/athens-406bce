import {createRequire} from 'node:module';import fs from 'node:fs';
const ROOT='/Volumes/Loadstar/Code/athens';const require=createRequire(ROOT+'/package.json');
const puppeteer=(await import(ROOT+'/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')).default;
const {startServer}=await import(ROOT+'/tools/serve.mjs');
const [,,tag,query,stopsArg,modulePath]=process.argv;const {createHash}=await import('node:crypto');const body=fs.readFileSync(modulePath,'utf8');const OUT=new URL('./cap/',import.meta.url).pathname;
const server=await startServer(0,ROOT);const port=server.port??server.address?.().port??server.server?.address().port;
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:240000,
 args:['--use-angle=metal','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-frame-rate-limit','--disable-gpu-vsync','--window-size=1440,810']});
const res={module:createHash('sha256').update(body).digest('hex').slice(0,12),at:new Date().toISOString(),tag,query,errors:[],stops:[]};
try{
 const p=await b.newPage();await p.setViewport({width:1440,height:810,deviceScaleFactor:1});
 const c=await p.createCDPSession();await c.send('Network.enable');const reqs={};
 c.on('Network.responseReceived',e=>{reqs[e.requestId]={url:e.response.url,status:e.response.status,n:0}});
 c.on('Network.loadingFinished',e=>{if(reqs[e.requestId])reqs[e.requestId].n=e.encodedDataLength});
 p.on('console',m=>{if(['error','warn','warning'].includes(m.type())&&res.errors.length<25)res.errors.push(m.text().slice(0,300))});
 p.on('pageerror',e=>res.errors.push('PAGE '+e.message));
 await p.setRequestInterception(true);p.on('request',q=>q.url().split('?')[0].endsWith('/src/core/gl-irradiance.js')?q.respond({status:200,contentType:'text/javascript',body}):q.continue());
 const t0=Date.now();await p.goto(`http://127.0.0.1:${port}/?${query}`,{waitUntil:'domcontentloaded'});
 await p.waitForFunction('window.__READY===true',{timeout:200000,polling:250});
 res.readyMs=Date.now()-t0;res.boot=await p.evaluate(()=>window.__BOOT_TIMINGS);
 const all=Object.values(reqs);res.requests=all.length;res.MB=+(all.reduce((a,r)=>a+r.n,0)/1e6).toFixed(1);
 const ext={};for(const r of all){const k=(r.url.split('?')[0].match(/\.([a-z0-9]+)$/i)||[,'?'])[1];ext[k]??={n:0,MB:0};ext[k].n++;ext[k].MB+=r.n/1e6}
 res.ext=Object.fromEntries(Object.entries(ext).map(([k,v])=>[k,[v.n,+v.MB.toFixed(1)]]));
 res.big=all.sort((a,b)=>b.n-a.n).slice(0,12).map(r=>[+(r.n/1e6).toFixed(1),r.url.replace(/^.*?\d+\//,'')]);
 res.bad=all.filter(r=>r.status>=400).map(r=>r.url);
 res.heap=await p.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1e6));
 res.gpu=await p.evaluate(()=>{const g=window.__ATHENS.renderer.getContext();const e=g.getExtension('WEBGL_debug_renderer_info');return e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL)});
 for(const s of JSON.parse(stopsArg)){
  const r=await p.evaluate(async s=>{
   const R=window.__ATHENS.renderer;window.__setHudVisible(false);if(s.h!=null)window.__setHour(s.h);
   window.__enterWalk(s.x,s.z,s.yaw,s.pitch??0);
   const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(1500);
   const samp=async(ms,step)=>{const d=[];let prev=await new Promise(requestAnimationFrame);const t=prev;while(prev-t<ms){step?.(prev-t);const n=await new Promise(requestAnimationFrame);d.push(n-prev);prev=n}
     const q=[...d].sort((a,b)=>a-b);return{n:d.length,p50:+q[q.length>>1].toFixed(1),p95:+q[Math.floor(q.length*.95)].toFixed(1),max:+q.at(-1).toFixed(1),over33:d.filter(x=>x>33).length}};
   R.info.autoReset=false;R.info.reset();await new Promise(requestAnimationFrame);R.info.reset();await new Promise(requestAnimationFrame);
   const info={hour:window.__ATHENS.dateSpec?.localSolarHour,gl:R.getContext().getParameter(R.getContext().VERSION),scale:R.getPixelRatio(),size:[R.domElement.width,R.domElement.height],calls:R.info.render.calls,tris:R.info.render.triangles,geos:R.info.memory.geometries,tex:R.info.memory.textures,progs:R.info.programs?.length};R.info.autoReset=true;
   const still=await samp(1200);return{info,still};
  },s);
  await p.screenshot({path:`${OUT}${tag}-${s.id}.jpg`,type:'jpeg',quality:88});
  const spin=await p.evaluate(async s=>{const w=window.__WALKER;const d=[];let prev=await new Promise(requestAnimationFrame);const t=prev,y=w.yaw;while(prev-t<2500){w.yaw=y+(prev-t)/2500*Math.PI*2;const n=await new Promise(requestAnimationFrame);d.push(n-prev);prev=n}w.yaw=y;
    const q=[...d].sort((a,b)=>a-b);return{n:d.length,p50:+q[q.length>>1].toFixed(1),p95:+q[Math.floor(q.length*.95)].toFixed(1),max:+q.at(-1).toFixed(1),over33:d.filter(x=>x>33).length}},s);
  let walk;if(s.walk){const pos=()=>p.evaluate(()=>window.__WALKER.worldPos.toArray().map(v=>+v.toFixed(1)));
    await p.evaluate(s=>window.__enterWalk(s.x,s.z,s.yaw,0),s);const from=await pos();await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW');
    walk=await p.evaluate(async()=>{const d=[];let prev=await new Promise(requestAnimationFrame);const t=prev;while(prev-t<6000){const n=await new Promise(requestAnimationFrame);d.push(n-prev);prev=n}
     const q=[...d].sort((a,b)=>a-b);return{n:d.length,p50:+q[q.length>>1].toFixed(1),p95:+q[Math.floor(q.length*.95)].toFixed(1),max:+q.at(-1).toFixed(1),long:d.map((v,i)=>[i,+v.toFixed(1)]).filter(v=>v[1]>33)}});
    await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');walk.from=from;walk.to=await pos()}
  res.stops.push({id:s.id,...r,spin,...(walk&&{walk})});
 }
}catch(e){res.fail=String(e.stack||e)}finally{await b.close();(server.server??server).close?.()}
fs.writeFileSync(`${OUT}${tag}.json`,JSON.stringify(res,null,1));console.log(JSON.stringify(res));process.exit(0);
