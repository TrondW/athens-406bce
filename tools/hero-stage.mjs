// The studio: Lykos alone on a marked floor, drawn by the game's own engine and moved by
// the game's own controller and keys. Pictures, strips, films, numbers, comparisons.
//
//   node tools/hero-stage.mjs views   [names]    --out sheet.jpg    named views on one sheet
//   node tools/hero-stage.mjs strip   [scripts]  --out sheet.jpg    moments of a movement, a row for each lens
//   node tools/hero-stage.mjs film    [scripts]  --out film.mp4     60 pictures a second (needs ffmpeg)
//   node tools/hero-stage.mjs ab A B  views|strip [names] --out sheet.jpg   two copies of the repository, side by side
//   node tools/hero-stage.mjs numbers [scripts]  --out numbers.json movement in numbers, no picture
//   node tools/hero-stage.mjs time               --out time.json    milliseconds, triangles, MB
//   node tools/hero-stage.mjs change  ID,ID      changes his clothes while he walks: the longest picture before, during, after
//                                                --profile also says which functions took the time
//   node tools/hero-stage.mjs birth                             makes him once more between pictures, as when he is called into a running
//                                                              game: the longest steps, and the functions that stayed longest
//   node tools/hero-stage.mjs list               all names of views, scripts, sets and garments
//   node tools/hero-stage.mjs open               serves the page for a browser of your own: WASD, Shift, Alt, Space, V
//
// names    views: face-front face-three-quarter face-side eyes mouth hairline ear nape hand-left hand-right feet cloth
//          shoulder body-front body-three-quarter body-side body-back game (the camera of the game)
//                 talk talk-behind (the lens of a talk, its soft background and all). Sets: face body parts all like (the sides of the owner's five pictures)
//          scripts: walk jog run sprint setoff stop turn45-jog turn90-run turn180-sprint … spin90 spin180 stairs-up stairs-down
//          slope-up slope-down vault climb idle (20 s), act-NAME for a gesture. Sets: gaits starts turns ground over short all
//          Several with commas. Without names: views all, strip short, film short, numbers short
// options  --root COPY        the copy of the repository that is shown (this one)
//          --wear ID,ID       garments of src/life/wear/catalogue.js, or `picture`, or `start`
//          --light high,low,shade,lamp   (high) one sheet with all of them. shade: a wall between him and the sun; lamp: at night;
//                              far: at night, the lamp seven metres off, where his eye takes the colour out of what he sees
//          --lens side,behind,front,high,feet,game,talk   strip: (side,behind,game), film: one (side)
//          --frames 12        strip: moments in a row
//          --span 1.5-1.9     strip: from second to second, instead of the part that matters
//          --every 2          strip: only every second step gets a picture, as on a busy Mac
//          --between .5       strip: the picture halfway between two finished ones, which the city shows when it makes fewer than the screen refreshes
//          --coarse 2         strip: the scene drawn at .79 (1) or two thirds (2) of the size, as the city does while a slow machine moves
//          --tall 420         height of a tile on the sheet
//          --act NAME         views: held in the middle of a gesture
//          --face jawOpen=.6,mouthSmileLeft=.4   his face held so, by the ARKit names of hero-head.js
//          --yaw 30           views: he is turned so many degrees out of the light that suits him
//          --wind 1.8         strength of the wind (1 a normal day, 1.85 a storm)
//          --against COPY     numbers, time: the same for another copy, printed beside
//          --query a=0&b=1    more for the address of the page, for switches of the engine (taa=0, ssao=0 …)
//
// At most three studio pages run at once on this Mac. The line for them is in STAGE_LINE (athens-work/hero10/stage-line):
// a ticket for each who waits, a folder for each place, both with the process number of their owner; what a dead process left is
// taken away. The browser is closed at the end, after an error and on Ctrl-C, and only the one that was started here.
// Errors of the page and shaders that fail are printed, and then the exit code is 1: look at them, a part may be missing.
// Numbers of time are only worth something while the Mac is not busy: the load is printed with them.
import http from 'node:http';
import {createReadStream,existsSync,mkdirSync,readdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {loadavg} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url)),HOME=path.resolve(HERE,'..'),CHROME=process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WORK='/Volumes/Loadstar/Code/athens-work/hero10',LINE=process.env.STAGE_LINE??(existsSync(WORK)?WORK+'/stage-line':path.join(process.env.TMPDIR??'/tmp','athens-stage-line'));

// ---- the waiting line ----
const alive=p=>{if(!(p>0))return false;try{process.kill(p,0);return true}catch(e){return e.code==='EPERM'}},gone=d=>rmSync(d,{recursive:true,force:true}),pidIn=f=>{try{return +readFileSync(f,'utf8')}catch{return 0}};
/** Waits for one of `places` places. Gives {place, leave()}. Only whoever is first in the line may take one, so no two reach for the same. */
export async function standInLine(folder=LINE,{places=3,every=700,say=console.error,pid=process.pid}={}){
  const line=path.join(folder,'line'),name=String(Date.now()).padStart(15,'0')+'-'+pid+'-'+Math.random().toString(36).slice(2,8),ticket=path.join(line,name);mkdirSync(line,{recursive:true});writeFileSync(ticket,String(pid));
  let mine=null,told=false;const leave=()=>{gone(ticket);if(mine&&pidIn(path.join(mine,'pid'))===pid)gone(mine);mine=null};process.on('exit',leave);
  for(;;){
    const first=readdirSync(line).sort().find(f=>{const p=+f.split('-')[1];if(alive(p))return true;gone(path.join(line,f));return false});
    if(first===name)for(let i=1;i<=places;i++){
      const d=path.join(folder,'place-'+i),owner=path.join(d,'pid');
      // Its owner is dead: we are first, nobody else reaches for it. One without a number yet was taken this moment.
      if(existsSync(d)&&!alive(pidIn(owner))){let age=0;try{age=pidIn(owner)?1e9:Date.now()-statSync(d).mtimeMs}catch{}if(age>5000)gone(d)}
      let got=false;try{mkdirSync(d);got=true}catch(e){if(e.code!=='EEXIST')throw e}
      if(got){writeFileSync(owner,String(pid));mine=d;gone(ticket);return {place:i,leave}}
    }
    if(!told){told=true;say('[studio] waiting for a place, three pages are open')}
    await new Promise(r=>setTimeout(r,every));
  }
}

// ---- the server: the copy that is shown, with the page of this tool ----
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.wasm':'application/wasm','.css':'text/css','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.woff2':'font/woff2','.svg':'image/svg+xml'};
function serve(root,tiles,port=0){
  const base=path.resolve(root),state={frame:null,saved:[],files:[],mark:null},body=q=>new Promise((done,fail)=>{const l=[];q.on('data',d=>l.push(d));q.on('end',()=>done(Buffer.concat(l)));q.on('error',fail)});
  const server=http.createServer(async(q,r)=>{
    try{
      const url=new URL(q.url,'http://x'),p=decodeURIComponent(url.pathname);
      if(q.method==='POST'){
        const data=await body(q);
        if(p==='/tile'){tiles.push(data);r.end(String(tiles.length-1))}
        else if(p==='/frame'){await state.frame?.(data);r.end('ok')}
        else if(p==='/save'){const f=path.resolve(url.searchParams.get('as'));mkdirSync(path.dirname(f),{recursive:true});writeFileSync(f,data);state.saved.push(f);r.end('ok')}
        else if(p.startsWith('/mark/')){state.mark=p.slice(6);r.end('ok')}
        else r.writeHead(404).end();
        return;
      }
      if(p.startsWith('/tile/')){const t=tiles[+p.slice(6)];r.writeHead(t?200:404,{'Content-Type':'image/jpeg'}).end(t);return}
      const file=/^\/tools\/hero-stage/.test(p)?path.join(HOME,p):path.normalize(path.join(base,p));
      if(!file.startsWith(base+path.sep)&&!file.startsWith(HERE+path.sep)||!existsSync(file)||!statSync(file).isFile()){r.writeHead(404).end('not found: '+p);return}
      const s=statSync(file);if(state.mark==='hero')state.files.push([p,s.size]);
      r.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]??'application/octet-stream','Content-Length':s.size,'Cache-Control':'no-store'});createReadStream(file).pipe(r);
    }catch(e){console.error('[studio] server',e.message);try{r.writeHead(500).end()}catch{}}
  });
  return new Promise(done=>server.listen(port,'127.0.0.1',()=>done({port:server.address().port,state,close:()=>{server.closeAllConnections?.();server.close()}})));
}

// ---- one page with one copy ----
/** Opens the studio for `root` in `browser`. Gives {run(function, ...arguments), state, problems, close()}. */
async function open(browser,root,tiles,{query='',wear=null,quick=false}={}){
  const t=performance.now(),server=await serve(root,tiles),page=await browser.newPage(),problems=[];await page.setViewport({width:1440,height:810});
  const note=t=>{if(!problems.includes(t))problems.push(t)};
  page.on('pageerror',e=>note('page: '+(e.stack??e.message??String(e)).slice(0,900)));
  page.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/^Failed to load resource/.test(t)||/THREE\.WebGLProgram|failed to link|\[hero\]|\[wear\]/.test(t))note(m.type()+': '+t.slice(0,1500))});
  page.on('response',r=>{if(r.status()===404&&!/favicon/.test(r.url()))note('missing: '+new URL(r.url()).pathname)});
  await page.goto(`http://127.0.0.1:${server.port}/tools/hero-stage.html?dynamic=0&${quick?'':'shaders=1&'}${query}`,{waitUntil:'domcontentloaded'});
  // A page that cannot even be read says so at once and is not waited for.
  const broken=new Promise((_,no)=>page.on('pageerror',e=>{if(/SyntaxError/.test(e.stack??e.message??''))no(e)}));broken.catch(()=>{});
  try{await Promise.race([page.waitForFunction('window.__READY',{timeout:240000,polling:100}),broken])}catch(e){for(const p of problems)console.error('[studio] '+p);throw Error('The studio did not open: '+e.message)}
  console.error(`[studio] ${path.basename(path.resolve(root))} is open after ${((performance.now()-t)/1000).toFixed(1)} s`);
  if(wear)console.error('[studio] wears '+await page.evaluate(w=>window.stage.wear(w),wear));
  return {page,state:server.state,problems,run:(f,...a)=>page.evaluate(f,...a),close:async()=>{await page.close().catch(()=>{});server.close()}};
}

/** Where the script of a page spends its time from now on. Gives a function that ends it and names the ten dearest functions, longest single stay first. */
async function watchScript(page){
  const c=await page.createCDPSession();await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start');
  return async()=>{
    const {profile:p}=await c.send('Profiler.stop'),at=new Map(p.nodes.map(n=>[n.id,n])),up=new Map();for(const n of p.nodes)for(const k of n.children??[])up.set(k,n);
    const name=n=>`${n.callFrame.functionName||'?'} ${n.callFrame.url.split('/').slice(-1)[0]}:${n.callFrame.lineNumber+1}`,all=new Map();let last=null;
    p.samples.forEach((id,i)=>{const n=at.get(id),ms=(p.timeDeltas[i+1]??0)/1000;if(/^\((idle|program|root)\)/.test(n.callFrame.functionName)){last=null;return}const k=name(n),a=all.get(k)??{ms:0,longest:0,stay:0,by:''};a.stay=last===id?a.stay+ms:ms;a.ms+=ms;if(a.stay>a.longest){a.longest=a.stay;const l=[];for(let q=up.get(id);q&&l.length<5;q=up.get(q.id))l.push(q.callFrame.functionName||'?');a.by=l.join(' < ')}all.set(k,a);last=id});
    return [...all].sort((a,b)=>b[1].longest-a[1].longest).slice(0,10).map(([k,a])=>`${a.longest.toFixed(1).padStart(8)} ms in one go ${a.ms.toFixed(0).padStart(6)} ms in all  ${k}  < ${a.by}`).join('\n');
  };
}

// ---- commands ----
const table=rows=>{const w=rows[0].map((_,i)=>Math.max(...rows.map(r=>String(r[i]??'').length)));return rows.map(r=>r.map((c,i)=>i?String(c??'–').padStart(w[i]):String(c??'').padEnd(w[i])).join('  ')).join('\n')};
const COLUMNS=[['slideCm','slide cm'],['slipPerMetreCm','slip cm/m'],['soleUnderMm','under mm'],['bothFeetOverMm','over mm'],['pelvisP95','pelvis p95'],['pelvisMax','max m/s2'],['headP95','head p95'],['headMax','max m/s2'],['jointMax','joint deg/s'],['bareThighPercent','bare %'],['answerMs','answer ms'],['joint','which joint']];

async function main(){
  const argv=process.argv.slice(2),o={},words=[];for(let i=0;i<argv.length;i++)argv[i].startsWith('--')?o[argv[i].slice(2)]=argv[i+1]===undefined||argv[i+1].startsWith('--')?true:argv[++i]:words.push(argv[i]);
  const cmd=words.shift();if(!cmd||cmd==='help'){console.log(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\n').filter((l,i,a)=>i<a.findIndex(l=>!l.startsWith('//'))).map(l=>l.slice(3)).join('\n'));return 0}
  const root=path.resolve(o.root??HOME),lights=(o.light??'high').split(','),query=[o.query,o.wind&&'wind='+o.wind,o.face&&'face='+encodeURIComponent(o.face)].filter(Boolean).join('&'),out=path.resolve(o.out??path.join(existsSync(WORK)?WORK:'.','studio',`${cmd}-${Date.now().toString(36)}.${cmd==='film'?'mp4':/numbers|time/.test(cmd)?'json':'jpg'}`));
  if(cmd==='open'){const s=await serve(root,[],+(o.port??0));console.log(`http://127.0.0.1:${s.port}/tools/hero-stage.html?run=1&${query}   (Ctrl-C ends it)`);return new Promise(()=>{})}
  const {default:puppeteer}=await import(pathToFileURL(path.join(HOME,'node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')));
  const began=Date.now(),{place,leave}=await standInLine(),waited=Date.now()-began,profile=path.join(LINE,'browser-'+place);let browser=null,code=0;
  const end=async()=>{const p=browser?.process();try{await Promise.race([browser?.close(),new Promise(r=>setTimeout(r,5000))])}catch{}if(p&&p.exitCode===null&&p.signalCode===null)p.kill('SIGKILL');browser=null;leave()};
  for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>end().then(()=>process.exit(130)));
  const late=setTimeout(()=>{console.error('[studio] over ten minutes: closed');end().then(()=>process.exit(2))},6e5);late.unref();
  try{
    // The folder of the place keeps the driver's translated shaders, so the next page opens sooner.
    browser=await puppeteer.launch({executablePath:CHROME,headless:'new',userDataDir:profile,protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--enable-precise-memory-info','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
    const tiles=[],names=d=>words.length?words.join(','):d,both=async(roots,f)=>{const r=[];for(const c of roots){const s=await open(browser,c,tiles,{query,wear:o.wear,quick:cmd==='time'});try{r.push(await f(s,c))}finally{if(s.problems.length){code=1;for(const p of s.problems)console.error('[studio] '+(roots.length>1?path.basename(c)+' ':'')+p)}await s.close()}}return r};
    const bench=async(s,f)=>f(s),tall=+(o.tall??0),asked={lights,act:o.act??null,yaw:+(o.yaw??0)},stripAsked={lights,lenses:(o.lens??'side,behind,game').split(','),frames:+(o.frames??12),tall:+(o.tall??300),every:+(o.every??1),coarse:+(o.coarse??0),between:o.between===undefined?null:+o.between,span:o.span?String(o.span).split('-').map(Number):null};
    const paste=(s,rows,title)=>s.run((rows,p)=>window.stage.compose(rows,p),rows,{tall,as:out,title,wide:+(o.wide??2400)});
    if(cmd==='views')await both([root],async s=>{const l=await s.run((n,p)=>window.stage.shoot(n,p),names('all'),asked);const rows=[];for(const light of lights){const mine=l.filter(t=>t.label.includes('· '+light));rows.push(tall?mine:mine.map(t=>({...t,w:t.w*620/t.h|0,h:620})))}await paste(s,rows,o.title??'')});
    else if(cmd==='strip')await both([root],async s=>{await paste(s,await s.run((n,p)=>window.stage.strip(n,p),names('short'),stripAsked),o.title??'')});
    else if(cmd==='ab'){
      const [A,B]=words.splice(0,2).map(p=>path.resolve(p)),kind=words.shift()??'views';if(!A||!B)throw Error('ab needs two copies');const made=[],roots=[A,B];
      for(const [k,c] of roots.entries())await both([c],async s=>{
        made.push(kind==='strip'?(await s.run((n,p)=>window.stage.strip(n,p),names('short'),stripAsked)).flat():await s.run((n,p)=>window.stage.shoot(n,p),names('all'),asked));
        if(k===1){const mark=(t,i)=>({...t,label:'AB'[i]+' · '+t.label}),pairs=made[0].map((t,i)=>[mark(t,0),mark(made[1][i],1)]);await paste(s,kind==='strip'?pairs.flatMap(([a,b])=>[[a],[b]]):pairs.reduce((l,p)=>{const H=tall||620,mine=p.map(t=>({...t,w:Math.round(t.w*H/t.h),h:H})),last=l.at(-1),wide=r=>r.reduce((s,t)=>s+t.w+6,0);if(last&&wide(last)+wide(mine)<=+(o.wide??2400))last.push(...mine);else l.push(mine);return l},[]),`A ${A}      B ${B}`)}
      });
    }
    else if(cmd==='film'){
      const ff=['/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg','/usr/bin/ffmpeg'].find(existsSync);if(!ff)throw Error('No ffmpeg on this Mac: use strip');mkdirSync(path.dirname(out),{recursive:true});
      await both([root],async s=>{const f=spawn(ff,['-y','-loglevel','error','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']}),ended=new Promise(r=>f.on('close',r));s.state.frame=d=>new Promise(r=>f.stdin.write(d,r));const n=await s.run((n,p)=>window.stage.film(n,p),names('short'),{lights,lens:(o.lens??'side').split(',')[0]});f.stdin.end();if(await ended)throw Error('ffmpeg failed');s.state.saved.push(out);console.log(`${n} pictures, ${(n/60).toFixed(1)} s`)});
    }
    else if(cmd==='numbers'||cmd==='time'){
      const roots=[root,...o.against?[path.resolve(o.against)]:[]],before=loadavg()[0],r=await both(roots,s=>bench(s,async s=>cmd==='numbers'?s.run(n=>window.stage.measure(n),names('short')):{...await s.run(()=>window.stage.cost()),files:s.state.files.filter(f=>!f[0].endsWith('.js')).sort((a,b)=>b[1]-a[1]).map(([p,n])=>[p,Math.round(n/1024)]),filesMB:Math.round(s.state.files.reduce((a,f)=>a+f[1],0)/10485.76)/100}));
      if(cmd==='numbers'){const head=['',...COLUMNS.map(c=>c[1])],line=(n,m)=>[n,...COLUMNS.map(([k])=>m[k])];console.log(table([head,...Object.keys(r[0]).flatMap(n=>r.map((all,i)=>line((roots.length>1?'AB'[i]+' ':'')+n,all[n]??{})))]))}
      else for(const [i,m] of r.entries())console.log((roots.length>1?'AB'[i]+' '+roots[i]+'\n':'')+JSON.stringify({...m,files:m.files.slice(0,12)},null,1));
      const load=[before,loadavg()[0]].map(v=>v.toFixed(0));console.log(`load of the Mac ${load.join(' to ')}`);mkdirSync(path.dirname(out),{recursive:true});writeFileSync(out,JSON.stringify({when:new Date().toISOString(),load,wear:o.wear??'start',...Object.fromEntries(r.map((m,i)=>[roots[i],m]))},null,1));console.log(out);
    }
    else if(cmd==='birth')await both([root],async s=>{const stop=await watchScript(s.page);console.log(JSON.stringify(await s.run(()=>window.stage.birth())));console.log(await stop())});
    else if(cmd==='change')await both([root],async s=>{const stop=o.profile?await watchScript(s.page):null;for(const [k,v] of Object.entries(await s.run(l=>window.stage.change(l,true),names('t-cream').split(','))))console.log(k.padEnd(6),JSON.stringify(v));if(stop)console.log(await stop())});
    else if(cmd==='list')await both([root],async s=>{const l=await s.run(async()=>({views:Object.keys(window.stage.views),viewSets:window.stage.sets,scripts:Object.keys(window.stage.scripts),scriptSets:window.stage.scriptSets,wear:window.stage.body.dress?[...(await import('/src/life/wear/catalogue.js')).byId.keys()]:null}));console.log(JSON.stringify(l,null,1))});
    else throw Error('Unknown command '+cmd);
    if(/views|strip|ab|film/.test(cmd))console.log(out);
    console.error(`[studio] ${((Date.now()-began-waited)/1000).toFixed(1)} s${waited>1500?`, after ${(waited/1000).toFixed(0)} s in the line`:''}`);
  }catch(e){console.error('[studio] '+(e.stack??e));code=1}
  finally{clearTimeout(late);await end()}
  return code;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))process.exit(await main());
