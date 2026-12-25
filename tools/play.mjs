// Plays the game with real keys and the mouse, a command at a time, in one page.
//   node tools/play.mjs serve COPY DIR [--q '&k=v'] [--size 1280x720] [--minutes 9] [--phone]
//       --phone: a touch screen from the first moment, as on a telephone (size:… ,touch comes too late for the start)
//   node tools/play.mjs do DIR 'command' ['command' …]     sends commands and prints what came of them
// Commands:
//   key:CODE  hold:CODE,s  wait:s  click:SELECTOR  shot:NAME  js:EXPR  state
//   size:390x844[,touch]  another window size, as on a telephone
//   look:x,z            turn with the mouse towards a point
//   go:x,z[,r[,run]]    walk there with W and the mouse along the visitor's own route
//   straight:x,z[,r]    the same without a route
//   follow[:r[,run]]    ask the way (Z) and walk to the goal of the tracked errand
//   talk[:n]            read a conversation to its end; at a choice take answer n (1 is first)
//   trace:NAME … trace:  records the graphics process in between
//   quit
// The save (localStorage) is kept in DIR/save.json and put back at the next start.
// Logged by itself: every text shown, falls, places where he is stuck, the lens
// inside a wall, people inside him, and frames over 120 ms.
import {mkdirSync,rmSync,readdirSync,writeFileSync,readFileSync,existsSync,appendFileSync} from 'node:fs';import {join,resolve} from 'node:path';
const [mode,...a]=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]};
const sleep=s=>new Promise(r=>setTimeout(r,s*1000));
if(mode==='do'){
  const dir=resolve(a.shift()),id=Date.now(),out=join(dir,'out-'+id);writeFileSync(join(dir,'in-'+id+'.tmp'),JSON.stringify(a));
  (await import('node:fs')).renameSync(join(dir,'in-'+id+'.tmp'),join(dir,'in-'+id));
  while(!existsSync(out)){if(!existsSync(join(dir,'up'))){console.log('no player is running');process.exit(1)}await sleep(.2)}
  await sleep(.05);console.log(readFileSync(out,'utf8'));rmSync(out);process.exit(0);
}
const phone=a.includes('--phone');if(phone)a.splice(a.indexOf('--phone'),1);
const q=opt('q',''),size=opt('size','1280x720').split('x').map(Number),minutes=+opt('minutes',9),root=resolve(a.shift()),dir=resolve(a.shift());mkdirSync(dir,{recursive:true});
for(const f of readdirSync(dir))if(/^(in|out)-/.test(f)||f==='up')rmSync(join(dir,f),{force:true});writeFileSync(join(dir,'up'),'waiting');
const L=process.env.ATHENS_LOCKS??'/Volumes/Loadstar/Code/athens-work/locks';let slot,b,p;
const alive=p=>{try{process.kill(p,0);return true}catch{return false}};
const line=join(L,'line');mkdirSync(line,{recursive:true});const mine=Date.now()+'-'+process.pid,ticket=join(line,mine);writeFileSync(ticket,'');
process.on('exit',()=>{rmSync(ticket,{force:true});rmSync(join(dir,'up'),{force:true})});
const stop=c=>{try{b?.process()?.kill('SIGKILL')}catch{}if(slot)rmSync(slot,{recursive:true,force:true});process.exit(c)};
for(const s of ['SIGTERM','SIGINT','SIGHUP'])process.on(s,()=>stop(1));
const ahead=()=>readdirSync(line).filter(f=>alive(+f.split('-')[1])&&f<mine).length;
while(!slot){
  if(ahead()>2){await sleep(1.5);continue}
  for(const s of ['a','b']){const d=join(L,'page-'+s);
    try{mkdirSync(d);writeFileSync(d+'/pid',''+process.pid);slot=d;break}
    catch{try{if(!alive(+readFileSync(d+'/pid','utf8')))rmSync(d,{recursive:true,force:true})}catch{}}}
  if(!slot)await sleep(1.5+Math.random()*1.5);
}
rmSync(ticket,{force:true});
let notes=[];const T0=Date.now(),note=s=>{const l=((Date.now()-T0)/1000).toFixed(1)+' '+s;notes.push(l);appendFileSync(join(dir,'log.txt'),l+'\n')};
const saveFile=join(dir,'save.json');
const keep=async()=>{try{const s=await p.evaluate(()=>JSON.stringify(localStorage));if(s&&s!=='{}')writeFileSync(saveFile,s)}catch{}};
let over=false;setTimeout(async()=>{over=true;note('TIME is up');await keep();stop(0)},minutes*6e4);
appendFileSync(join(dir,'log.txt'),'==== '+new Date().toISOString()+'\n');
const pp=(await import('puppeteer-core')).default;
const {startServer}=await import(join(root,'tools/serve.mjs')),server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:6e5,timeout:18e4,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--autoplay-policy=no-user-gesture-required']});
p=await (await b.createBrowserContext()).newPage();await p.setViewport({width:size[0],height:size[1],...(phone?{isMobile:true,hasTouch:true}:{})});
p.on('pageerror',e=>note('PAGE ERROR '+(e.stack??e.message).slice(0,700)));
p.on('console',m=>{if(m.type()==='error'||/GL_INV|WebGL:|\[story\]/.test(m.text()))note('CONSOLE '+m.text().slice(0,400))});
const old=existsSync(saveFile)?readFileSync(saveFile,'utf8'):null;
await p.evaluateOnNewDocument(s=>{
  try{if(s&&!localStorage.length)for(const [k,v] of Object.entries(JSON.parse(s)))localStorage.setItem(k,v)}catch{}
  const S=globalThis.__PLAY={notes:[],worst:0,frames:0,slow:0,t0:performance.now()};let last=performance.now(),said={},y=null,tick=0,seen=new Map();
  const say=(k,t,gap=4000)=>{const n=performance.now();if(n-(seen.get(k)??-1e9)<gap)return;seen.set(k,n);S.notes.push(t)};
  S.at=()=>{const w=__VISIT?.walker?.worldPos;return w?`(${w.x.toFixed(1)},${w.z.toFixed(1)})`:''};
  // What a halt was spent on: long calls to the graphics chip and who made them, our own script, the last job too big for its share.
  const calls=[],G=WebGL2RenderingContext.prototype;
  for(const n of Object.getOwnPropertyNames(G)){let f;try{f=G[n]}catch{continue}if(typeof f!=='function')continue;
    G[n]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(d>12){calls.push([t,d,n,a.map(x=>typeof x==='number'?x:x?.width?x.width+'x'+x.height:x?.byteLength?x.byteLength+' B':'').filter(x=>x!=='').join(','),(new Error().stack??'').split('\n').slice(2,6).map(l=>l.replace(/^.*\/([^/]+:\d+):\d+\)?$/,'$1').trim()).join(' < '),a[0]]);if(calls.length>60)calls.shift()}return r}}
  const frames=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries()){frames.push(e);if(frames.length>40)frames.shift()}}).observe({type:'long-animation-frame'})}catch{}
  // The shader a call waited for, and what is drawn with it.
  const whose=w=>{try{const r=__ATHENS.renderer,q=w instanceof WebGLProgram&&r.info.programs.find(q=>q.program===w);if(!q)return '';const on=[];
    __ATHENS.scene.traverse(o=>{if(on.length<4&&o.material)for(const m of [o.material].flat())if(r.properties.get(m).currentProgram===q||r.properties.get(m).programs?.has?.(q.cacheKey)){let s=o.name||o.type;for(let u=o.parent,i=0;u&&i<3;u=u.parent,i++)s=(u.name||u.type)+'/'+s;on.push(s+' ['+(m.name||m.type)+', layer '+o.layers.mask+']');break}});return ` SHADER ${q.name} on ${on.join(' ; ')||'nothing in the scene'}`}catch(e){return ' ? '+e.message}};
  const why=(from,to)=>setTimeout(()=>{const c=calls.filter(c=>c[0]>=from-20&&c[0]<=to),e=frames.filter(f=>f.startTime<to&&f.startTime+f.duration>from),own=e.flatMap(f=>f.scripts).reduce((s,x)=>s+x.duration,0),j=globalThis.__SHARE?.long;
    S.notes.push(`  WHY script ${own.toFixed(0)} ms, graphics calls ${c.reduce((s,x)=>s+x[1],0).toFixed(0)} ms${j&&j.at>=from-20&&j.at<=to?`, job ${j.who} ${j.ms.toFixed(0)} ms`:''}${c.sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>`; ${x[2]}(${x[3].slice(0,60)}) ${x[1].toFixed(0)} ms ${x[4]}${whose(x[5])}`).join('')}`)},400);
  const loop=()=>{requestAnimationFrame(loop);const n=performance.now(),d=n-last;last=n;S.frames++;S.worst=Math.max(S.worst,d);if(d>120)S.slow++;
    if(globalThis.__READY!==true||!globalThis.__VISIT)return;
    try{
      if(d>250&&n-(seen.get('halt')??-1e9)>1500){say('halt',`HALT ${d.toFixed(0)} ms at ${S.at()}`,1500);why(n-d,n)}
      const x=__VISIT,w=x.walker,o=w.worldPos,st=x.story&&x.game;
      if(y&&w.active&&!w.hero?.vault){const drop=y[1]-o.y;if(Math.hypot(o.x-y[0],o.z-y[2])<3&&Math.abs(drop)>.45)say('drop',`DROP ${drop.toFixed(2)} m in one frame at ${S.at()}`,800)}
      y=[o.x,o.y,o.z];
      if(++tick%10)return;
      for(const [k,s] of [['task','.notice'],['prompt','.prompt'],['aside','.aside'],['card','.card'],['hint','.hint'],['toast','.toast'],['arrival','.arrival'],['talk','.talk'],['reader','.reader'],['view','.view-words']])
        for(const e of document.querySelectorAll(s)){if(e.hidden||!e.getClientRects().length||+getComputedStyle(e).opacity<.05)continue;const t=e.innerText.replace(/\s+/g,' ').trim();if(t&&said[k]!==t){said[k]=t;S.notes.push(k.toUpperCase()+': '+t.slice(0,420))}}
      if(!w.active||x.modal)return;
      const c=x.engine?.camera?.position,W=w.collisionWorld,ro=__ATHENS?.renderOrigin??x.engine?.origin;
      if(w.thirdPerson&&w.hero?.camera?.dist<.75)say('lens',`LENS only ${w.hero.camera.dist.toFixed(2)} m behind his head at ${S.at()}`);
      for(const q of x.game?.cast?.life?.people??[]){const D=Math.hypot(q.x-o.x,q.z-o.z);if(D<.3)say('body',`PERSON inside him (${D.toFixed(2)} m) at ${S.at()} ${q.post?.story??q.id??''}`)}
    }catch(e){say('mon','MONITOR '+e.message,1e9)}
  };requestAnimationFrame(loop);
},old);
await p.goto(`http://127.0.0.1:${port}/?${q.replace(/^&/,'')}`,{waitUntil:'domcontentloaded',timeout:18e4});
writeFileSync(join(dir,'up'),'open');
setInterval(async()=>{if(over)return;try{for(const s of await p.evaluate(()=>globalThis.__PLAY.notes.splice(0)))note(s)}catch{}},700);setInterval(keep,6000);
const read=()=>p.evaluate(()=>{const x=globalThis.__VISIT,w=x?.walker;if(!w)return {ready:globalThis.__READY,mode:x?.mode};const g=x.game,q=g?.on?g.quests.tracked:null,s=q&&g.quests.step(q),h=w.hero;
  const el=[...document.querySelectorAll('.nav *,.prompt,.interact,.act-hint')].filter(e=>e.getClientRects().length).map(e=>e.innerText).filter(Boolean);
  return {x:+w.worldPos.x.toFixed(2),y:+w.worldPos.y.toFixed(2),z:+w.worldPos.z.toFixed(2),yaw:w.yaw,pitch:w.pitch,active:w.active,mode:x.mode,modal:!!x.modal,map:x.map?.isOpen,hour:+x.getHour().toFixed(2),lock:w.pointerLocked,third:w.thirdPerson,scale:w.lookScale,
    kind:h?.kind,speed:+(h?.speed??0).toFixed(2),on:!!g?.on,act:g?.state?.act,quest:q?.id,step:s?.id,do:s?.do,at:s?.at,offer:g?.on?(o=>o&&o.text+' '+o.name)(g.offer?.()):null,holds:[...(g?.holds??[])],talk:g?.talk?.open,choices:g?.talk?.beat?.kind==='choice'?[...g.talk.options.children].map(e=>e.innerText):null,
    way:g?.on&&g.way?[g.way.x,g.way.z]:null,done:g?.state?.done}});
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let mx=size[0]/2,my=size[1]/2;
// Turning is a drag with the right button, as somebody without pointer lock does it.
const turn=async(d,pitch=0)=>{const s=await p.evaluate(()=>[__VISIT.walker.pointerLocked,__VISIT.walker.lookScale]),px=Math.max(-420,Math.min(420,-d/((s[0]?.0022:.0027)*s[1]))),py=-pitch/(.0027*s[1]);
  if(s[0]){await p.keyboard.press('Escape').catch(()=>{});return}
  await p.mouse.move(size[0]/2,size[1]/2);await p.mouse.down({button:'right'});await p.mouse.move(size[0]/2+px,size[1]/2+py,{steps:Math.max(1,Math.ceil(Math.abs(px)/90))});await p.mouse.up({button:'right'})};
const face=async(x,z)=>{for(let i=0;i<5;i++){const s=await read(),d=wrap(Math.atan2(s.x-x,s.z-z)-s.yaw);if(Math.abs(d)<.05)break;await turn(d,i?0:-s.pitch*.8)}};
const route=(x,z)=>p.evaluate((x,z)=>{const V=__VISIT,W=V.wayfinder,w=V.walker.worldPos;W.cell=Math.hypot(x-w.x,z-w.z)<180?1:2;const s=W.search([w.x,w.z],[x,z]);for(;;){const r=s.next();if(r.done)return r.value&&{pts:[...r.value],reached:r.value.reached}}},x,z);
async function go(x,z,r=2,run=false,straight=false,story=false){
  const began=Date.now();let s=await read(),pts=[[x,z]],i=0,last=[s.x,s.z],still=Date.now(),tries=0,len=0;
  if(!straight&&!story){const w=await route(x,z);if(!w){note(`NO WAY from (${s.x},${s.z}) to (${x},${z})`)}else{pts=w.pts;if(!w.reached)note(`ROUTE stops short at ${pts.at(-1).map(v=>v.toFixed(1))}`)}}
  const kd=async()=>{await p.keyboard.down('KeyW');if(run)await p.keyboard.down('ShiftLeft')},ku=async()=>{await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft')};
  await kd();let away=[s.x,s.z],res='';
  while(!over){
    s=await read();
    if(s.modal||!s.active||s.talk||s.holds?.length){res='something opened: '+[s.mode,...(s.holds??[]),s.talk?'talk':''].join(' ');break}
    if(Math.hypot(x-s.x,z-s.z)<r){res='there';break}
    let to;
    if(story){to=s.way??[x,z];if(!s.way&&Date.now()-began>1500&&Math.hypot(x-s.x,z-s.z)>12){await ku();await p.keyboard.press('KeyZ');await sleep(1.5);await kd();s=await read();to=s.way??to}}
    else{while(i<pts.length-1&&Math.hypot(pts[i][0]-s.x,pts[i][1]-s.z)<(run?2.6:1.5))i++;to=pts[i];if(i===pts.length-1&&Math.hypot(to[0]-s.x,to[1]-s.z)<1.2){res='end of the route';break}}
    const d=wrap(Math.atan2(s.x-to[0],s.z-to[1])-s.yaw);if(Math.abs(d)>.06){if(Math.abs(d)>1.2)await ku();await turn(d*.9,Math.abs(s.pitch)>.25?-s.pitch*.5:0);if(Math.abs(d)>1.2)await kd()}
    const m=Math.hypot(s.x-last[0],s.z-last[1]);len+=m>.02?m:0;last=[s.x,s.z];
    if(Math.hypot(s.x-away[0],s.z-away[1])>.7){away=[s.x,s.z];still=Date.now()}
    else if(Date.now()-still>4000){tries++;note(`STUCK at (${s.x},${s.y},${s.z}) going to (${to.map(v=>v.toFixed(1))}), try ${tries}`);await p.screenshot({path:join(dir,`stuck-${Date.now()%1e7}.jpg`),type:'jpeg',quality:80});
      if(story){await ku();return 'off the marker, on by the route; '+await go(x,z,r,run)}
      if(tries>5){res='STUCK for good';break}
      if(tries%2)await p.keyboard.press('Space');else{const k=tries%4?'KeyA':'KeyD';await p.keyboard.down(k);await sleep(1.1);await p.keyboard.up(k)}
      if(tries===3&&!straight&&!story){const w=await route(x,z);if(w){pts=w.pts;i=0}}still=Date.now()}
    if(Date.now()-began>24e4){res='gave up after four minutes';break}
    if((globalThis.beat=(globalThis.beat??0)+1)%400===0)await p.screenshot({path:join(dir,`walk-${Date.now()%1e7}.jpg`),type:'jpeg',quality:80});
    await sleep(.06);
  }
  await ku();if(Math.hypot(x-s.x,z-s.z)<4&&!s.talk&&!s.modal){await face(x,z);await sleep(.35)}s=await read();return `${res}: (${s.x},${s.y},${s.z}), ${len.toFixed(0)} m in ${((Date.now()-began)/1000).toFixed(0)} s, offer ${s.offer}`;
}
async function talk(n){
  let s=await read(),k=0,lines=0;const t=Date.now();while(s.talk&&!over&&lines<90){
    if(s.choices?.length){if(!n){return 'CHOICE '+s.choices.map((c,i)=>(i+1)+') '+c).join('  ')}
      for(let i=0;i<n-1;i++){await p.keyboard.press('ArrowDown');await sleep(.15)}
      note('CHOSE '+s.choices[n-1]);await p.keyboard.press('Enter');n=0;await sleep(.5)}
    else{await sleep(.75);s=await read();if(s.talk&&!s.choices){await p.keyboard.press('KeyE');lines++}}
    await sleep(.25);s=await read()}
  return `talk over after ${lines} lines, ${((Date.now()-t)/1000).toFixed(0)} s`;
}
const act=async step=>{const i=step.indexOf(':'),k=i<0?step:step.slice(0,i),v=i<0?'':step.slice(i+1),n=v.split(',').map(Number);
  if(k==='ready'){await p.waitForFunction('window.__READY===true',{timeout:3e5,polling:300});return 'ready'}
  if(k==='wait')return void await sleep(+v);
  if(k==='key')return void await p.keyboard.press(v);
  if(k==='hold'){const [c,s=1]=v.split(',');await p.keyboard.down(c);await sleep(+s);await p.keyboard.up(c);return}
  if(k==='click'){const r=await p.evaluate(s=>{const m=s.match(/^(.*)\|(.*)$/),e=[...document.querySelectorAll(m?m[1]:s)].find(e=>e.getClientRects().length&&(!m||e.innerText.includes(m[2])));if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},v);if(!r)return 'nothing visible matches '+v;await p.mouse.click(...r);return}
  if(k==='size'){const [,w,h,t]=v.match(/^(\d+)x(\d+)(,touch)?$/);await p.setViewport({width:+w,height:+h,deviceScaleFactor:1,...(phone?{isMobile:true,hasTouch:true}:{})});const c=await p.createCDPSession();await c.send('Emulation.setTouchEmulationEnabled',{enabled:!!t,maxTouchPoints:t?5:1});await sleep(.6);return w+'x'+h}
  if(k==='shot'){await p.screenshot({path:join(dir,v+'.jpg'),type:'jpeg',quality:86});return}
  // trace:NAME starts a recording of what the browser and its graphics process do, trace: ends it. Big: a minute at most.
  if(k==='trace'){if(v){await p.tracing.start({path:join(dir,v+'.json'),categories:['gpu','gpu.angle','viz','toplevel','blink.user_timing','disabled-by-default-gpu.service','disabled-by-default-gpu.angle']});return}await p.tracing.stop();return}
  if(k==='js')return JSON.stringify(await p.evaluate('(async()=>('+v+'))()'));
  if(k==='look')return void await face(...n);
  if(k==='go'||k==='straight')return go(n[0],n[1],n[2]||2,!!n[3],k==='straight');
  if(k==='follow'){const s=await read();if(!s.at)return 'this errand has no place: '+s.step;await p.keyboard.press('KeyZ');await sleep(1.8);return go(s.at[0],s.at[1],n[0]||2,!!n[1],false,true)}
  if(k==='talk')return talk(n[0]);
  if(k==='state')return JSON.stringify(await read());
  if(k==='frames')return JSON.stringify(await p.evaluate(()=>{const S=__PLAY,r={fps:+(S.frames/(performance.now()-S.t0)*1000).toFixed(1),worst:+S.worst.toFixed(0),over120:S.slow};S.frames=S.slow=S.worst=0;S.t0=performance.now();return r}));
  if(k==='quit'){await keep();return 'bye'}
  return 'unknown '+k};
// Between commands the city stands still, or it would heat the machine for nothing.
const rest=on=>p.evaluate(on=>{if(globalThis.__READY===true)globalThis.__setLoopPaused?.(on)},on).catch(()=>{});
note('page slot taken');
while(!over){
  const f=readdirSync(dir).filter(f=>/^in-\d+$/.test(f)).sort()[0];if(!f){await sleep(.12);continue}
  const list=JSON.parse(readFileSync(join(dir,f),'utf8'));rmSync(join(dir,f));notes=[];const res=[];await rest(false);
  for(const s of list){try{const r=await act(s);if(r!==undefined)res.push('> '+s.slice(0,60)+' → '+r);if(/^talk/.test(s)&&/^CHOICE/.test(r??''))break}catch(e){res.push('> '+s.slice(0,60)+' FAILED '+e.message.slice(0,300))}}
  await sleep(.8);writeFileSync(join(dir,'out-'+f.slice(3)+'.t'),res.join('\n')+'\n'+notes.join('\n'));(await import('node:fs')).renameSync(join(dir,'out-'+f.slice(3)+'.t'),join(dir,'out-'+f.slice(3)));await rest(true);
  if(list.includes('quit')){await sleep(.5);stop(0)}
}
