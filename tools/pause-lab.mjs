// What stops the picture once the visitor has control: 20 s standing at the
// Dipylon Gate, then along the Panathenaic Way towards the Agora.
//   node tools/pause-lab.mjs OUT_DIR [--root COPY] [--q 'a=1'] [--stand 20] [--go 45] [--plain] [--cold]
// --cold gives every shader a number of its own, so that the Mac cannot take it from
// its store of finished shaders: what a first visit meets. Later runs are too kind.
// Lists the pauses, the calls that waited for the graphics card, late shader
// programs, and with the profiler (not with --plain) the work in each pause.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {startServer} from './serve.mjs';
import {takePages} from './page-slots.mjs';
import puppeteer from 'puppeteer-core';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]},flag=n=>{const i=a.indexOf('--'+n);return i>=0&&!!a.splice(i,1)};
const cold=flag('cold')?1000+Math.floor(Math.random()*1e6):0,plain=flag('plain'),root=opt('root'),q=opt('q',''),stand=+opt('stand',20),go=+opt('go',45),out=path.resolve(a[0]??'shots/pause');fs.mkdirSync(out,{recursive:true});
await takePages(1);
const server=await startServer(0,root&&path.resolve(root));
const chrome=await puppeteer.launch({timeout:120000,executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio']});
const quit=c=>{try{chrome.process()?.kill('SIGKILL')}catch{}process.exit(c)};
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>quit(1));
setTimeout(()=>{console.log('STOPPED after 9 minutes');quit(1)},54e4);
try{
  const page=await (await chrome.createBrowserContext()).newPage(),errors=new Set(),load=[os.loadavg()[0]];await page.setViewport({width:1440,height:810});
  page.on('pageerror',e=>errors.add(e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error')errors.add(m.text().slice(0,200))});
  await page.evaluateOnNewDocument(cold=>{
    if(cold){const P=WebGL2RenderingContext.prototype,f=P.shaderSource;P.shaderSource=function(s,t){if(this.getShaderParameter(s,this.SHADER_TYPE)===this.FRAGMENT_SHADER){const i=t.lastIndexOf('}');t=t.slice(0,i)+`if(gl_FragCoord.x<-${cold}.5)discard;`+t.slice(i)}return f.call(this,s,t)}}
    const L=window.__LAB={long:[],waits:[],links:[],clock:null},G=WebGL2RenderingContext.prototype,names=new WeakMap();
    new PerformanceObserver(l=>{for(const e of l.getEntries())L.long.push([e.startTime,e.duration])}).observe({type:'longtask',buffered:true});
    const name=(g,p)=>{if(!names.has(p)){let n='';for(const s of g.getAttachedShaders(p)??[])n=(g.getShaderSource(s)??'').match(/#define SHADER_NAME (.*)/)?.[1]??n;names.set(p,n||'(no name)')}return names.get(p)};
    const link=G.linkProgram;G.linkProgram=function(p){L.links.push([performance.now(),name(this,p),p,window.__PLAYABLE_AT?new Error().stack.split('\n').slice(2).map(l=>l.trim().split(' ')[1]?.split('.').at(-1)).filter(n=>n&&!/^http|^(getProgram|setProgram|renderBufferDirect|renderObject|renderObjects|renderScene|acquireProgram|WebGLProgram)$/.test(n)).slice(0,6).join('<'):'']);return link.call(this,p)};
    for(const k of ['getProgramInfoLog','getProgramParameter','getActiveUniform','getUniformLocation','finish','readPixels','getBufferSubData','texSubImage2D','texImage2D','texStorage2D','compressedTexSubImage2D','bufferData','bufferSubData','generateMipmap','drawElements','drawElementsInstanced','clientWaitSync','getError','checkFramebufferStatus','getParameter']){
      const f=G[k];G[k]=function(...x){const at=performance.now(),r=f.apply(this,x),ms=performance.now()-at;if(ms>25)L.waits.push([at,ms,k,x[0] instanceof WebGLProgram?name(this,x[0]):'']);return r};
    }
    window.pauseLabClock=()=>{const t=performance.now();while(performance.now()-t<40);return t};
  },cold);
  const cdp=await page.createCDPSession();
  await page.goto(`http://127.0.0.1:${server.port}/?${q}`,{waitUntil:'domcontentloaded',timeout:120000});
  let zero;if(!plain){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');zero=await page.evaluate(()=>pauseLabClock())}
  await page.waitForFunction(()=>window.__PLAYABLE_AT,{timeout:300000,polling:100});load.push(os.loadavg()[0]);
  const walk=await page.evaluate(async(stand,go)=>{
    const L=window.__LAB,rest=ms=>new Promise(r=>setTimeout(r,ms)),PANATHENAIC_WAY=(await import('/src/city/athens_master_plan.js')).ANCIENT_ROADS.find(r=>r.id==='panathenaic_way').pts.map(([x,z],k,l)=>{const [a,b]=l[Math.max(0,k-1)],[c,d]=l[Math.min(l.length-1,k+1)],n=Math.hypot(c-a,d-b);return [x-4*(d-b)/n,z+4*(c-a)/n]}); // in the right-hand gateway, beside the pier
    [...document.querySelectorAll('.title-actions button')].find(b=>/^Free roam/.test(b.textContent))?.click();
    await rest(2500);for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{key:'Enter',code:'Enter',bubbles:true}));
    await rest(Math.max(0,window.__PLAYABLE_AT+stand*1000-performance.now()));
    const W=window.__WALKER,from=performance.now(),start=[W.worldPos.x,W.worldPos.z];let i=PANATHENAIC_WAY.map((p,k)=>[Math.hypot(p[0]-start[0],p[1]-start[1]),k]).sort((p,q)=>p[0]-q[0])[0][1];
    W.keys.add('w');let far=0,last=[...start],run=0;
    await new Promise(done=>{const step=()=>{
      const x=W.worldPos.x,z=W.worldPos.z;far+=Math.hypot(x-last[0],z-last[1]);last=[x,z];if(far>60&&!run){run=1;W.keys.add('shift')}
      while(i<PANATHENAIC_WAY.length-1&&Math.hypot(PANATHENAIC_WAY[i][0]-x,PANATHENAIC_WAY[i][1]-z)<9)i++;
      const [u,v]=PANATHENAIC_WAY[i];W.yaw=Math.atan2(x-u,z-v);
      if(performance.now()-from>go*1000){W.keys.clear();done()}else requestAnimationFrame(step)};step()});
    return {control:window.__PLAYABLE_AT,ready:window.__READY_AT??null,from,end:performance.now(),start:start.map(Math.round),stop:last.map(Math.round),far:Math.round(far),long:L.long,waits:L.waits,links:(()=>{
      // A late program beside the most similar one that was there before control.
      const list=window.__ATHENS.renderer.info.programs,of=new Map(list.map(p=>[p.program,p])),c=window.__PLAYABLE_AT,early=L.links.filter(l=>l[0]<c).map(l=>of.get(l[2])).filter(Boolean),cut=p=>p.cacheKey.split(',');
      return L.links.map(([t,n,p,by])=>{if(t<c)return [t,n];const me=of.get(p);if(!me)return [t,n,by,'gone'];const k=cut(me);let best=null,least=1e9;
        for(const e of early){const q=cut(e);if(Math.abs(q.length-k.length)>40)continue;let d=0;for(let i=0;i<Math.max(k.length,q.length);i++)if(k[i]!==q[i])d++;if(d<least){least=d;best=q}}
        return [t,n,by,me.name+' '+least+' differ: '+k.map((v,i)=>v!==best?.[i]?`[${i}/${k.length}] ${String(best?.[i]).slice(0,60)} -> ${v.slice(0,60)}`:'').filter(Boolean).slice(0,8).join('; ')]});
    })(),programs:window.__ATHENS.renderer.info.programs.length};
  },stand,go);load.push(os.loadavg()[0]);
  await page.screenshot({path:path.join(out,'end.jpg'),type:'jpeg'});
  fs.writeFileSync(path.join(out,'pauses.json'),JSON.stringify(walk));
  const c=walk.control,long=walk.long.filter(([t,d])=>t+d>c&&t<walk.end),over=(l,n)=>l.filter(x=>x[1]>n).length;
  console.log(`control ${(c/1000).toFixed(1)} s, ready ${walk.ready&&((walk.ready-c)/1000).toFixed(1)} s later, load ${load.map(l=>l.toFixed(0)).join(' ')}, ran ${walk.far} m from ${walk.start} to ${walk.stop}, programs ${walk.programs}`);
  for(const [name,l] of [['standing',long.filter(x=>x[0]<walk.from)],['walking',long.filter(x=>x[0]>=walk.from)]])console.log(`${name}: over 50 ms ${over(l,50)}, over 100 ${over(l,100)}, over 250 ${over(l,250)}, longest ${Math.round(Math.max(0,...l.map(x=>x[1])))}, middle ${Math.round(l.map(x=>x[1]).sort((x,y)=>x-y)[l.length>>1]??0)}, together ${Math.round(l.reduce((n,x)=>n+x[1],0))} ms`);
  console.log('waits for the card (ms after control, length, call, program):\n  '+walk.waits.filter(w=>w[0]+w[1]>c).map(w=>[Math.round(w[0]-c),Math.round(w[1]),w[2],w[3]].join(' ')).join('\n  '));
  console.log('programs linked after control: '+walk.links.filter(l=>l[0]>c).map(l=>'\n  '+[Math.round(l[0]-c),l[1],l[2],l[3]].join(' | ')).join(''));
  if(!plain){
    const {profile}=await cdp.send('Profiler.stop'),nodes=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();fs.writeFileSync(path.join(out,'pauses.cpuprofile'),JSON.stringify(profile));
    for(const n of profile.nodes)for(const k of n.children??[])up.set(k,n.id);
    const name=id=>{const f=nodes.get(id).callFrame;return (f.functionName||'(anon)')+' '+f.url.split('/').at(-1)+':'+(f.lineNumber+1)},at=[];let t=0;for(const d of profile.timeDeltas)at.push(t+=d/1000);
    zero-=at[profile.samples.findIndex(id=>nodes.get(id).callFrame.functionName.endsWith('pauseLabClock'))];
    for(const [s,ms] of long.filter(x=>x[1]>100).sort((x,y)=>y[1]-x[1]).slice(0,30)){
      const own=new Map(),all=new Map(),b=s-zero;
      profile.samples.forEach((id,i)=>{if(at[i]<b||at[i]>b+ms)return;const d=profile.timeDeltas[i]/1000;own.set(name(id),(own.get(name(id))??0)+d);const seen=new Set();for(let k=id;k!=null;k=up.get(k))seen.add(name(k));for(const n of seen)all.set(n,(all.get(n)??0)+d)});
      const top=(m,k)=>[...m].sort((x,y)=>y[1]-x[1]).slice(0,k).map(([n,v])=>v.toFixed(0)+' '+n).join(' | ');
      console.log(`\n${Math.round(s-c)} ms after control, for ${Math.round(ms)}\n  own: ${top(own,6)}\n  in:  ${top(all,20)}`);
    }
  }
  if(errors.size)console.log('PAGE ERRORS\n'+[...errors].join('\n'));
}catch(e){console.log('FAILED',e.stack.slice(0,1500));quit(1)}
quit(0);
