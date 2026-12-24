// What the live city keeps in memory, and what a walk throws away.
//   node tools/heap-lab.mjs OUT_DIR [--root COPY] [--minutes 5] [--size 1440x810] [--q 'a=1']
// It lists the owners of all array buffers, the functions whose objects are
// still alive, and the functions that allocate most during a walk of 60 s.
import fs from 'node:fs';
import path from 'node:path';
import {startServer} from './serve.mjs';
import {takePages} from './page-slots.mjs';
import {routes} from './speed-routes.mjs';
import puppeteer from 'puppeteer-core';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]};
const root=opt('root'),minutes=+opt('minutes',5),[W,H]=opt('size','1440x810').split('x').map(Number),q=opt('q','');
const out=path.resolve(a[0]??'shots/heap');fs.mkdirSync(out,{recursive:true});
await takePages(1);
const server=await startServer(0,root&&path.resolve(root));
const chrome=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--enable-precise-memory-info']});
const quit=c=>{try{chrome.process()?.kill('SIGKILL')}catch{}process.exit(c)};
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>quit(1));
setTimeout(()=>{console.log('STOPPED after 9 minutes');quit(1)},54e4);
const top=(profile,n)=>{
  const own=new Map();let all=0;
  const walk=(f,chain)=>{
    const c=f.callFrame,name=(c.functionName||'(anon)')+' '+c.url.split('/').slice(-1)+':'+(c.lineNumber+1),size=f.selfSize,next=[name,...chain];
    all+=size;if(size){const e=own.get(name)??{size:0,from:new Map()};e.size+=size;const k=chain.slice(0,3).join(' < ');e.from.set(k,(e.from.get(k)??0)+size);own.set(name,e)}
    for(const x of f.children)walk(x,next);
  };walk(profile.head,[]);
  return 'total '+(all/1e6).toFixed(0)+' MB\n'+[...own].sort((a,b)=>b[1].size-a[1].size).slice(0,n).map(([k,e])=>`${(e.size/1e6).toFixed(1).padStart(8)} ${k}\n`+
    [...e.from].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>`              ${(v/1e6).toFixed(1)} < ${k}`).join('\n')).join('\n');
};
try{
  const page=await (await chrome.createBrowserContext()).newPage(),errors=new Set();await page.setViewport({width:W,height:H});
  page.on('pageerror',e=>errors.add(e.message.slice(0,300)));
  const cdp=await page.createCDPSession();await cdp.send('HeapProfiler.enable');await cdp.send('Runtime.enable');
  await cdp.send('HeapProfiler.startSampling',{samplingInterval:262144});
  await page.goto(`http://127.0.0.1:${server.port}/?title=0&walk=1&people=1&animals=1&${q}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__READY===true',{timeout:300000,polling:200});
  const t0=Date.now();
  const usage=async name=>{
    const before=await cdp.send('Runtime.getHeapUsage');await cdp.send('HeapProfiler.collectGarbage');const u=await cdp.send('Runtime.getHeapUsage');
    const mb=v=>Math.round((v??0)/1e6);
    console.log(`\n## ${name}, ${((Date.now()-t0)/1000).toFixed(0)} s after ready: objects ${mb(before.usedSize)} MB, ${mb(u.usedSize)} after collection · buffers ${mb(before.backingStorageSize)}, ${mb(u.backingStorageSize)} · page's own reading ${mb((await page.evaluate(()=>performance.memory.usedJSHeapSize)))}`);
  };
  const owners=async name=>{
    const find=async expression=>{const {result}=await cdp.send('Runtime.evaluate',{expression});const {objects}=await cdp.send('Runtime.queryObjects',{prototypeObjectId:result.objectId});return objects.objectId};
    const geometry=`(()=>{let g;window.__ATHENS.scene.traverse(o=>{g??=o.geometry});let p=g;while(!Object.hasOwn(p,'setAttribute'))p=Object.getPrototypeOf(p);return p})()`;
    const texture=`(()=>{let t;window.__ATHENS.scene.traverse(o=>{t??=o.material?.map});let p=t;while(!Object.hasOwn(p,'updateMatrix'))p=Object.getPrototypeOf(p);return p})()`;
    const ids=[await find('ArrayBuffer.prototype'),await find(geometry),await find(texture)];
    const {result,exceptionDetails}=await cdp.send('Runtime.callFunctionOn',{functionDeclaration:`function(buffers,geometries,textures){
      const seen=new Map(),scene=new Set(),groups=new Map(),drawn=new Set();
      // A list that rests with the graphics card is not here, and asking would fetch it.
      const here=a=>Object.getOwnPropertyDescriptor(a,'array')?.get?null:a.array;
      const put=(b,k)=>{b=b?.buffer??b;if(!(b instanceof ArrayBuffer)||seen.has(b))return;seen.set(b,k);const g=groups.get(k)??[0,0];g[0]+=b.byteLength;g[1]++;groups.set(k,g)};
      const inv=window.__ATHENS.renderer.info;
      window.__ATHENS.scene.traverse(o=>{
        const path=[];for(let a=o;a?.parent;a=a.parent)path.unshift(a.name||a.type);const k=path.slice(1,3).join('/').slice(0,60);
        if(o.instanceMatrix)put(o.instanceMatrix.array,'instances '+k);if(o.instanceColor)put(o.instanceColor.array,'instances '+k);
        const g=o.geometry;if(!g)return;scene.add(g);
        for(const n in g.attributes)put(here(g.attributes[n].data??g.attributes[n]),'geometry '+k);if(g.index)put(here(g.index),'geometry '+k);
        for(const l of Object.values(g.morphAttributes??{}))for(const q of l)put(q.array,'morph '+k);
      });
      let loose=0;for(const g of geometries){if(scene.has(g))continue;loose++;
        for(const n in g.attributes)put(here(g.attributes[n].data??g.attributes[n]),'geometry outside the scene '+(g.name||g.type)+' '+Object.keys(g.attributes).join());if(g.index)put(here(g.index),'geometry outside the scene '+(g.name||g.type)+' '+Object.keys(g.attributes).join())}
      const pix={};for(const t of textures){if(!t.source)continue;const i=t.image;for(const m of [i,...t.mipmaps??[]])if(m?.data)put(m.data,'texture '+(t.name||t.constructor.name));
        if(i?.width&&!i.data){const k=i.constructor.name;const e=pix[k]??=[0,0];e[0]+=i.width*i.height*4;e[1]++}}
      const rest=new Map();let sum=0;for(const b of buffers){sum+=b.byteLength;if(!seen.has(b))rest.set(b.byteLength,(rest.get(b.byteLength)??0)+1)}
      const f=m=>[...m].map(([k,v])=>[k,+(v[0]/1e6).toFixed(1),v[1]]).sort((a,b)=>b[1]-a[1]);
      return {buffers:buffers.length,mb:sum/1e6,geometries:geometries.length,outside:loose,textures:textures.length,pictures:pix,groups:f(groups).slice(0,70),owned:[...groups.values()].reduce((a,v)=>a+v[0],0)/1e6,
        rest:[...rest].sort((a,b)=>b[0]*b[1]-a[0]*a[1]).slice(0,40)}}`,objectId:ids[0],arguments:ids.map(objectId=>({objectId})),returnByValue:true});
    if(exceptionDetails)throw Error(JSON.stringify(exceptionDetails).slice(0,600));
    const v=result.value;fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(v));
    console.log(`buffers ${v.buffers}, ${v.mb.toFixed(0)} MB, with a known owner ${v.owned.toFixed(0)} · geometries ${v.geometries}, outside the scene ${v.outside} · textures ${v.textures}, pictures ${JSON.stringify(v.pictures)}`);
    console.log(v.groups.map(r=>`${String(r[1]).padStart(8)} ${r[2]} ${r[0]}`).join('\n'));console.log('no known owner, size x count: '+v.rest.map(r=>r.join('x')).join(' '));
    for(const objectId of ids)await cdp.send('Runtime.releaseObject',{objectId});
  };
  await usage('ready');console.log(top((await cdp.send('HeapProfiler.getSamplingProfile')).profile,45));await cdp.send('HeapProfiler.stopSampling');
  await owners('ready');
  const walk=(list,seconds)=>page.evaluate(async(list,seconds)=>{
    const W=window.__WALKER,next=()=>new Promise(requestAnimationFrame),slow=[];window.__setLoopPaused(false);let frames=0;
    for(const r of list){W.enterAt(r.x,r.z,r.yaw,0);const from=performance.now();let last=from;W.keys.add('w');if(r.run)W.keys.add('shift');
      while(last-from<seconds*1000){await next();const n=performance.now(),d=n-last;last=n;frames++;if(d>100&&n-from>2500)slow.push([r.id,Math.round(n-from),Math.round(d)]);if(r.turn)W.yaw+=r.turn*d/1000}W.keys.clear()}
    return {frames,slow};
  },list,seconds);
  // Fixed shapes that rest with the graphics card must come back as they were.
  const rest=async()=>console.log('cold store',JSON.stringify(await page.evaluate(()=>{const s=window.__ATHENS.coldStore?.stats;
    if(s?.wrong!==undefined){let n=0;window.__ATHENS.scene.traverse(o=>{for(const a of [...Object.values(o.geometry?.attributes??{}),o.geometry?.index])if(a&&n<4000&&Object.getOwnPropertyDescriptor(a,'array')?.get){n++;a.array}})}
    return s&&{...s,bytes:Math.round(s.bytes/1e6)+' MB',backMs:Math.round(s.backMs)}})));
  // Which materials make three.js look up their program again and again.
  const again=async()=>console.log('programs looked up again in 120 frames: '+JSON.stringify(await page.evaluate(async()=>{
    const R=window.__ATHENS.renderer,n=new Map(),undo=[],flags=['batching','batchingColor','instancing','instancingColor','skinning','morphTargets','vertexAlphas','toneMapping','lightsStateVersion','__version','fog','environment'],seen=new Set();
    window.__ATHENS.scene.traverse(o=>{for(const m of [o.material,o.customDepthMaterial].flat())if(m&&!seen.has(m)){seen.add(m);const p=R.properties.get(m);if(!Object.hasOwn(p,'uniformsList'))continue;let v=p.uniformsList,was=flags.map(f=>p[f]);
      Object.defineProperty(p,'uniformsList',{configurable:true,get:()=>v,set(x){if(x===null){const now=flags.map(f=>p[f]),why=flags.filter((f,i)=>now[i]!==was[i]).join('+');was=now;const k=(m.name||m.type)+' < '+(o.name||o.parent?.name)+' : '+why;n.set(k,(n.get(k)??0)+1)}v=x}});
      undo.push(()=>Object.defineProperty(p,'uniformsList',{configurable:true,writable:true,enumerable:true,value:v}))}});
    window.__WALKER.keys.add('w');for(let i=0;i<120;i++)await new Promise(requestAnimationFrame);window.__WALKER.keys.clear();undo.forEach(f=>f());
    return [...n].sort((a,b)=>b[1]-a[1]).slice(0,25)})));
  // Warm the first route, so that arrival is not counted as walking.
  const agora=routes.find(r=>r.id==='agora');await walk([agora],10);await again();
  await cdp.send('HeapProfiler.startSampling',{samplingInterval:65536,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
  const w=await page.evaluate(async()=>{const W=window.__WALKER,next=()=>new Promise(requestAnimationFrame);let last=performance.now(),from=last,n=0;W.keys.add('w');while(last-from<50000){await next();const t=performance.now();W.yaw+=.10*(t-last)/1000;last=t;n++}W.keys.clear();return n});
  console.log("");  console.log('\n## thrown away or kept in a walk of 50 s, '+w+' frames\n'+top((await cdp.send('HeapProfiler.stopSampling')).profile,60));
  await usage('after the first walk');await rest();
  for(let i=0;Date.now()-t0<minutes*6e4;i++){const r=routes[i%routes.length],v=await walk([r],20);console.log(r.id,JSON.stringify(v))}
  await usage('at the end');await rest();await owners('end');
  await page.screenshot({path:path.join(out,'end.jpg'),type:'jpeg'});
  if(errors.size)console.log('PAGE ERRORS\n'+[...errors].join('\n'));
}catch(e){console.log('FAILED',e.stack.slice(0,1500));quit(1)}
quit(0);
