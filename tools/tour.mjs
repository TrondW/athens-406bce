// Walk the city and photograph it on the way, many small pictures in one page load.
//   node tools/tour.mjs COPY OUT [--q '&key=val'] [--every 25] [--start 0] LEG…
// Legs:
//   walk:ID[@hour]             a guided walk of src/data/places.js, on the visitor's own route
//   gate:ID[@hour]             in through a city gate: 45 m outside to 30 m inside
//   road:ID[,from,to][@hour]   along a road of the plan, metres from its start
//   way:x,z;x,z;…[@hour]       a route between points, found by the visitor's wayfinder
//   at:NAME;x,z;x,z[@hour]     one picture from the first point towards the second
// Every stop gives one picture ahead (A) and one to a side (S). Also prints
// where no way was found, where a body is stopped, and steps over 0.3 m.
// It takes one of the three shared page slots and stops after nine minutes;
// sheets are written for whatever was done.
import {mkdirSync,rmSync,readdirSync,writeFileSync,readFileSync} from 'node:fs';import {join,resolve} from 'node:path';import {execFileSync,spawn} from 'node:child_process';
if(!process.env.ATHENS_FAST){
  const kid=spawn('taskpolicy',['-a',process.execPath,...process.argv.slice(1)],{stdio:'inherit',env:{...process.env,ATHENS_FAST:'1'}});
  for(const s of ['SIGTERM','SIGINT','SIGHUP'])process.on(s,()=>kid.kill(s));
  process.exit(await new Promise(r=>kid.on('exit',c=>r(c??1))));
}
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]};
const q=opt('q',''),every=+opt('every',25),root=resolve(a.shift()),out=resolve(a.shift());mkdirSync(out,{recursive:true});
const L=process.env.ATHENS_LOCKS??'/Volumes/Loadstar/Code/athens-work/locks';let slot,b;
const alive=p=>{try{process.kill(p,0);return true}catch{return false}};
const line=join(L,'line');mkdirSync(line,{recursive:true});const mine=Date.now()+'-'+process.pid,ticket=join(line,mine);writeFileSync(ticket,'');
process.on('exit',()=>rmSync(ticket,{force:true}));
const ahead=()=>readdirSync(line).filter(f=>alive(+f.split('-')[1])&&f<mine).length;
while(!slot){
  if(ahead()>2){await new Promise(r=>setTimeout(r,1500));continue}
  for(const s of ['a','b']){const d=join(L,'page-'+s);
    try{mkdirSync(d);writeFileSync(d+'/pid',''+process.pid);slot=d;break}
    catch{try{if(!alive(+readFileSync(d+'/pid','utf8')))rmSync(d,{recursive:true,force:true})}catch{}}}
  if(!slot)await new Promise(r=>setTimeout(r,1500+Math.random()*1500));
}
rmSync(ticket,{force:true});
const files=new Map(),log=new Set();
const sheets=()=>{for(const [leg,list] of files)for(let i=0;i<list.length;i+=20)
  execFileSync('/opt/homebrew/bin/montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize','13','-label','%t',...list.slice(i,i+20),'-tile','4x','-geometry','390x219+3+2',join(out,`sheet-${leg}-${i/20}.jpg`)])};
const stop=c=>{try{b?.process()?.kill('SIGKILL')}catch{}rmSync(slot,{recursive:true,force:true});
  try{sheets()}catch(e){console.log(e.message.slice(0,200))}if(log.size)console.log('PAGE ERRORS:\n'+[...log].join('\n'));process.exit(c)};
for(const s of ['SIGTERM','SIGINT','SIGHUP'])process.on(s,()=>stop(1));setTimeout(()=>{console.log('STOPPED after 9 minutes');stop(1)},54e4);
try{
  const pp=(await import('puppeteer-core')).default;
  const {startServer}=await import(join(root,'tools/serve.mjs')),server=await startServer(0,root);
  const port=server.port??server.address?.().port??server.server?.address().port;
  b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:6e5,timeout:18e4,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--autoplay-policy=no-user-gesture-required']});
  const p=await (await b.createBrowserContext()).newPage();await p.setViewport({width:1280,height:720});
  p.on('pageerror',e=>log.add('ERR '+e.message.slice(0,400)));
  p.on('console',m=>{if(m.type()==='error'||/GL_INV|WebGL:/.test(m.text()))log.add(m.text().slice(0,500))});
  const t0=Date.now();await p.goto(`http://127.0.0.1:${port}/?walk=1&title=0&people=1&animals=1${q}`,{waitUntil:'domcontentloaded'});
  await p.waitForFunction('window.__READY===true',{timeout:300000,polling:300});console.log('city open after',((Date.now()-t0)/1000).toFixed(0)+' s');
  await p.evaluate(async()=>{
    window.__setLoopPaused(true);window.__setHudVisible(false);
    const plan=await import('/src/city/athens_master_plan.js'),{walks,placeById}=await import('/src/data/places.js');
    const V=window.__VISIT,W=V.wayfinder,E=window.__ATHENS,place=id=>placeById.get?.(id)??placeById[id]??placeById(id);
    const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
    const find=(p,q)=>{W.cell=len(p,q)<180?1:2;const s=W.search(p,q);for(;;){const r=s.next();if(r.done)return r.value}};
    const notes=[];
    const join=(pts)=>{const out=[pts[0]];for(let i=1;i<pts.length;i++){const r=find(out.at(-1),pts[i]);
      if(!r||!r.reached){notes.push(`NO WAY ${pts[i-1].map(v=>v.toFixed(0))} to ${pts[i].map(v=>v.toFixed(0))}${r?' (stops at '+r.at(-1).map(v=>v.toFixed(1))+')':''}`);if(r)out.push(...r.slice(1));out.push(pts[i])}else out.push(...r.slice(1))}return out};
    const cut=(pts,from,to)=>{const o=[];let s=0;for(let i=1;i<pts.length;i++){const l=len(pts[i-1],pts[i]);for(const e of [from,to])if(e>=s&&e<s+l){const t=(e-s)/l;o.push([pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t])}s+=l;if(s>from&&s<to)o.push(pts[i])}return o};
    window.__leg=(kind,v)=>{notes.length=0;let pts;
      if(kind==='walk')pts=join(walks.find(w=>w.id===v).stops.map(([id])=>place(id).view.slice(0,2)));
      else if(kind==='gate'){const g=plan.HISTORIC_GATES.find(g=>g.id===v),p=plan.THEMISTOCLEAN_WALL_RING[g.idx],[x,z]=plan.gateOutward(v);
        pts=join([45,18,0,-18,-34].map(d=>[p[0]+x*d,p[1]+z*d]))}
      else if(kind==='road'){const [id,f=0,t=1e9]=v.split(','),r=plan.ANCIENT_ROADS.find(r=>r.id===id);pts=cut(r.pts,+f,+t===1e9?1e9:+t);if(+t===1e9)pts=cut(r.pts,+f,1e8).concat([r.pts.at(-1)])}
      else pts=join(v.split(';').map(s=>s.split(',').map(Number)));
      // How a body fares along the line.
      let y=null,s=0;const C=window.__COLLISIONS,K=window.__WALKER,seen=[];
      for(let i=1;i<pts.length;i++){const l=len(pts[i-1],pts[i]),n=Math.max(1,Math.ceil(l/.15));for(let k=0;k<n;k++){const t=k/n,x=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,z=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t,g=K._groundYAt(x,z);
        const say=m=>{if(!seen.some(q=>q[2]===m.slice(0,5)&&len(q,[x,z])<3)){seen.push([x,z,m.slice(0,5)]);notes.push(m+' at '+x.toFixed(1)+','+z.toFixed(1))}};
        if(y!==null&&Math.abs(g-y)>.3)say('STEP '+(g-y).toFixed(2));y=g;
        const h=C.resolveCapsule(x,z,g,K.playerRadius,K.playerHeight,null);if(h.hitCount)say('SOLID '+h.hitTag);}s+=l}
      return {pts,length:s,notes:notes.slice(0,60)}};
    const g=(x,z)=>window.__WALKER._groundYAt(x,z);
    const step=(x,z,tx,tz,lift=0)=>window.__filmStep(1/30,[x,g(x,z)+1.65,z],[tx,g(x,z)+1.62+lift,tz],62,0);
    window.__go=async(x,z,tx,tz,n)=>{for(let i=0;i<n;i++){step(x,z,tx,tz);if(i%4===3)await new Promise(r=>setTimeout(r,12))}};
    window.__snap=async(x,z,tx,tz)=>{const c=E.renderer.domElement,o=new OffscreenCanvas(1280,720);step(x,z,tx,tz);o.getContext('2d').drawImage(c,0,0,1280,720);
      const u=new Uint8Array(await(await o.convertToBlob({type:'image/jpeg',quality:.88})).arrayBuffer());let q='';for(let i=0;i<u.length;i+=32768)q+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(q)};
  });
  let hour=null;
  for(const leg of a){
    const [body,h]=leg.split('@'),i=body.indexOf(':'),kind=body.slice(0,i),v=body.slice(i+1),name=(kind==='way'?'way'+v.split(';')[0]:kind==='at'?'at':v).replace(/[,.]/g,'_')+(h?'h'+h:'');
    const H=+(h??16);if(H!==hour){await p.evaluate(h=>window.__setHour(h),H);hour=H}
    if(!files.has(name))files.set(name,[]);
    const save=(id,data)=>{const f=join(out,id+'.jpg');writeFileSync(f,Buffer.from(data,'base64'));files.get(name).push(f)};
    if(kind==='at'){const [id,p1,p2]=v.split(';'),[x,z]=p1.split(',').map(Number),[u,w]=p2.split(',').map(Number);
      save(id,await p.evaluate(async(x,z,u,w)=>{await __go(x,z,u,w,40);return __snap(x,z,u,w)},x,z,u,w));continue}
    const r=await p.evaluate((k,v)=>window.__leg(k,v),kind,v);
    console.log(leg,r.length.toFixed(0)+' m',r.notes.length?'\n  '+r.notes.join('\n  '):'clear');
    // Stops along the line, with the direction a walker faces: 9 m further on.
    const at=d=>{for(let i=1;i<r.pts.length;i++){const l=Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]);if(d<=l||i===r.pts.length-1){const t=l?Math.min(1.2,d/l):0;return [r.pts[i-1][0]+(r.pts[i][0]-r.pts[i-1][0])*t,r.pts[i-1][1]+(r.pts[i][1]-r.pts[i-1][1])*t]}d-=l}};
    let n=0;for(let d=0;d<r.length;d+=kind==='gate'?16:every,n++){
      const [x,z]=at(d),[u,w]=at(Math.min(r.length,d+9)),l=Math.hypot(u-x,w-z)||1,fx=(u-x)/l,fz=(w-z)/l,s=n%2?1:-1,id=name+'-'+String(n).padStart(2,'0');
      const tag='_'+x.toFixed(0)+'_'+z.toFixed(0);
      const near=[];for(let e=Math.max(0,d-15);e<d;e+=5)near.push(at(e));
      const two=await p.evaluate(async(near,x,z,fx,fz,s)=>{for(const [a,b] of near)await __go(a,b,a+fx*9,b+fz*9,2);await __go(x,z,x+fx*9,z+fz*9,14);const A=await __snap(x,z,x+fx*9,z+fz*9);
        const sx=fx*.35-fz*s,sz=fz*.35+fx*s;await __go(x,z,x+sx*9,z+sz*9,12);return [A,await __snap(x,z,x+sx*9,z+sz*9)]},near,x,z,fx,fz,s);
      save(id+'A'+tag,two[0]);save(id+'S'+tag,two[1]);
    }
    console.log('  ',n*2,'pictures,',((Date.now()-t0)/1000).toFixed(0)+' s');
  }
}catch(e){console.log('FAILED',e.message.slice(0,1500));stop(1)}
stop(0);
