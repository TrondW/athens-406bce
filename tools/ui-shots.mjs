// Photograph the interface (HTML and city together) through a list of steps in one page load.
//   node tools/ui-shots.mjs COPY OUT [--q '&walk=1'] [--size 1440x900] STEP…
// Steps, in order. Without a "ready" step the tool waits for the city first.
//   ready            wait until the city has opened
//   shot:NAME        write OUT/NAME.jpg
//   click:SELECTOR   click the middle of the first match (a real mouse click)
//   tap:SELECTOR     touch the middle of the first match
//   drag:x1,y1,x2,y2,seconds   one-finger drag
//   key:CODE         press a key, e.g. KeyN, Escape, Tab, Enter
//   hold:CODE,2.5    hold a key for that many seconds
//   wait:1.5         seconds
//   size:390x844     change the window; add "t" (390x844t) for a touch screen
//   js:CODE          run in the page and print the result
//   file:PATH        run a script file in the page and print the result
//   reload           open the same address again, keeping saved progress
// It holds one of the three shared page slots while it runs, stops after nine
// minutes and only ever closes the Chrome it opened itself.
import {mkdirSync,rmSync,readdirSync,writeFileSync,readFileSync} from 'node:fs';import {join,resolve} from 'node:path';import {execFileSync} from 'node:child_process';
const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]};
const q=opt('q',''),size=opt('size','1440x900'),root=resolve(a.shift()),out=resolve(a.shift());mkdirSync(out,{recursive:true});
const L=process.env.ATHENS_LOCKS??'/Volumes/Loadstar/Code/athens-work/locks';let slot,b;
const alive=p=>{try{process.kill(p,0);return true}catch{return false}};
// Wait in the same line as bin/shoot.mjs, first come, first served.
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
const stop=c=>{try{b?.process()?.kill('SIGKILL')}catch{}rmSync(slot,{recursive:true,force:true});process.exit(c)};
for(const s of ['SIGTERM','SIGINT','SIGHUP'])process.on(s,()=>stop(1));setTimeout(()=>{console.log('STOPPED after 9 minutes');stop(1)},54e4);
const log=new Set(),files=[];
try{
  const pp=(await import('puppeteer-core')).default;
  const {startServer}=await import(join(root,'tools/serve.mjs')),server=await startServer(0,root);
  const port=server.port??server.address?.().port??server.server?.address().port;
  b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:6e5,timeout:18e4,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--autoplay-policy=no-user-gesture-required']});
  const p=await (await b.createBrowserContext()).newPage(),cdp=await p.createCDPSession();
  const resize=async s=>{const touch=s.endsWith('t'),[width,height]=s.replace('t','').split('x').map(Number);
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
    await p.setViewport({width,height})};
  await resize(size);
  p.on('pageerror',e=>log.add('ERR '+e.message.slice(0,400)));
  p.on('console',m=>{if(m.type()==='error'||/GL_INV|WebGL:/.test(m.text()))log.add(m.text().slice(0,500))});
  let t0=Date.now();await p.goto(`http://127.0.0.1:${port}/?${q.replace(/^&/,'')}`,{waitUntil:'domcontentloaded'});
  const wait=s=>new Promise(r=>setTimeout(r,s*1000));
  const ready=async()=>{await p.waitForFunction('window.__READY===true',{timeout:300000,polling:300});console.log('city open after',((Date.now()-t0)/1000).toFixed(0)+' s')};
  const middle=async s=>{const r=await p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},s);if(!r)throw Error('nothing visible matches '+s);return r};
  if(!a.includes('ready'))a.unshift('ready');
  for(const step of a){const i=step.indexOf(':'),k=i<0?step:step.slice(0,i),v=step.slice(i+1);
    try{
      if(k==='ready')await ready();
      else if(k==='wait')await wait(+v);
      else if(k==='size')await resize(v);
      else if(k==='click')await p.mouse.click(...await middle(v));
      else if(k==='tap')await p.touchscreen.tap(...await middle(v));
      else if(k==='key')await p.keyboard.press(v);
      else if(k==='hold'){const [c,s]=v.split(',');await p.keyboard.down(c);await wait(+(s??1));await p.keyboard.up(c)}
      else if(k==='drag'){const [x,y,u,w,s=1]=v.split(',').map(Number);await p.touchscreen.touchStart(x,y);for(let n=1;n<=10;n++)await p.touchscreen.touchMove(x+(u-x)*n/10,y+(w-y)*n/10);await wait(s);await p.touchscreen.touchEnd()}
      else if(k==='js'||k==='file')console.log(k==='js'?v.slice(0,60):v,'→',JSON.stringify(await p.evaluate('(async()=>{'+(k==='js'?'return ('+v+')':readFileSync(v,'utf8'))+'\n})()')));
      else if(k==='reload'){t0=Date.now();await p.reload({waitUntil:'domcontentloaded'})}
      else if(k==='shot'){const f=join(out,v+'.jpg');await p.screenshot({path:f,type:'jpeg',quality:90});files.push(f)}
      else throw Error('unknown step');
    }catch(e){console.log('STEP FAILED',step.slice(0,80),'|',e.message.slice(0,300))}}
  if(files.length)execFileSync('/opt/homebrew/bin/montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf','-label','%t',...files,'-tile',files.length>1?'3x':'1x','-geometry','720x500+4+4',join(out,'sheet.jpg')]);
}catch(e){console.log('FAILED',e.message.slice(0,1500));if(log.size)console.log([...log].join('\n'));stop(1)}
if(log.size)console.log('PAGE ERRORS:\n'+[...log].join('\n'));console.log('pictures in',out);stop(0);
