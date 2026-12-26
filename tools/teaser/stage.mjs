// stage.mjs COPY DIR film|game [--save FILE]  keeps one city open and takes orders from DIR/jobs/*.json (teaser work tool)
// order: {"id","size":[w,h],"fps","blur","every","out","shot":{…}} films · {"js":"…"} evaluates · {"quit":1}
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const [copy,dir,mode,...rest]=process.argv.slice(2);const opt=n=>{const i=rest.indexOf('--'+n);return i<0?null:rest[i+1]};
const puppeteer=(await import(pathToFileURL(createRequire(path.resolve(copy)+'/x.js').resolve('puppeteer-core')))).default;
const {startServer}=await import(pathToFileURL(path.resolve(copy,'tools/serve.mjs')));
const jobs=path.join(dir,'jobs-'+mode),log=(...x)=>{const t=new Date().toTimeString().slice(0,8)+' '+x.join(' ');fs.appendFileSync(path.join(dir,mode+'.log'),t+'\n')};
fs.mkdirSync(jobs,{recursive:true});for(const f of fs.readdirSync(jobs))fs.rmSync(path.join(jobs,f));
const server=await startServer(0,path.resolve(copy)),port=server.port??server.address?.().port??server.server?.address().port;
const chrome=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:18e5,timeout:18e4,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--autoplay-policy=no-user-gesture-required']});
const bye=c=>{try{chrome.process()?.kill('SIGKILL')}catch{}process.exit(c)};for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>bye(1));
const page=await (await chrome.createBrowserContext()).newPage();let size=[1280,720];await page.setViewport({width:1280,height:720});
page.on('pageerror',e=>log('PAGE ERROR',e.message.slice(0,400)));page.on('console',m=>{const t=m.text().slice(0,300);if(m.type()==='error'||t.startsWith('[film]'))log(t)});
let frame=null;await page.exposeFunction('__frame',data=>frame(Buffer.from(data,'base64')));
// The whole page with its menus, as the player sees it.
await page.exposeFunction('__shot',async()=>{const b=await page.screenshot({type:'jpeg',quality:96,optimizeForSpeed:true});await frame(Buffer.from(b))});
if(mode==='film'){
  await page.goto(`http://127.0.0.1:${port}/?people=1&animals=1&walk=0&view=7&quality=ultra&film=1${opt('q')??''}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__READY===true',{timeout:400000,polling:500});
}else{
  const save=opt('save')?JSON.parse(fs.readFileSync(opt('save'))):null;
  await page.evaluateOnNewDocument(s=>{if(s&&!sessionStorage.__put){for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);sessionStorage.__put=1}},save);
  await page.goto(`http://127.0.0.1:${port}/?quality=ultra${opt('q')??''}`,{waitUntil:'domcontentloaded'});
  const button=opt('button')??'Walk freely';
  await page.waitForFunction(t=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes(t)&&b.offsetParent),{timeout:120000,polling:300},button);
  await page.evaluate(t=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes(t)&&b.offsetParent).click(),button);
  await page.waitForFunction(()=>window.__READY_AT&&window.__VISIT,{timeout:400000,polling:500});
}
const town=true;
if(mode==='film')await page.evaluate(()=>{
  window.__setLoopPaused(true);window.__setHudVisible(false);
  const mix=(a,b,t)=>a+(b-a)*t;
  // Cubic path through the keys at their own times. A camera on a cut keeps
  // moving, so the ends are only slowed when the shot asks for it.
  function along(keys,name,t){
    const n=keys.length,v=i=>keys[i][name];
    if(v(0)===undefined)return undefined;
    let i=0;while(i<n-2&&t>keys[i+1].t)i++;
    const h=keys[i+1].t-keys[i].t,u=Math.min(1,Math.max(0,(t-keys[i].t)/h)),many=Array.isArray(v(0));
    const at=(j,k)=>many?v(j)[k]:v(j);
    const slope=(j,k)=>{const a=Math.max(0,j-1),b=Math.min(n-1,j+1);return(at(b,k)-at(a,k))/(keys[b].t-keys[a].t)*h};
    const one=k=>{const u2=u*u,u3=u2*u;
      return(2*u3-3*u2+1)*at(i,k)+(u3-2*u2+u)*slope(i,k)+(3*u2-2*u3)*at(i+1,k)+(u3-u2)*slope(i+1,k)};
    return many?[0,1,2].map(one):one(0);
  }
  // The weather eases its mist towards the day's preset. A shot sets its own.
  let haze=0;window.__haze=v=>{haze=v};
  Object.defineProperty(window.__ATHENS.post.settings.weather.mistBoost,'value',{get:()=>haze,set(){},configurable:true});
  const own={...window.__ATHENS.post.settings};
  window.__film=async(s,{fps,blur,every,town})=>{
    const A=window.__ATHENS,po=A.post;
    const look={mist:0,air:1,bloom:.048,shafts:.68,exposure:1,contrast:1.7,punch:1,sun:1.2,fill:.8,lens:0,focus:3,
      ...(town?{air:own.air,bloom:own.bloom,shafts:own.shafts,exposure:own.exposure,contrast:own.contrast,punch:own.punch,sun:1,fill:1}:{}),...s.look};
    for(const k of ['air','bloom','shafts','exposure','contrast','punch'])po.settings[k]=look[k];
    const keys=s.keys.map(k=>({...k,pos:[...k.pos],target:[...k.target]}));
    if(s.rel)for(const k of keys)for(const p of [k.pos,k.target])p[1]+=window.__heightAt(p[0],p[2]);
    const length=keys.at(-1).t;
    const curve=u=>s.ease==='both'?u*u*(3-2*u):s.ease==='out'?1-(1-u)**2.2*(1-.0*u):s.ease==='in'?u**1.8:u;
    let hour=null;
    const step=(dt,time)=>{
      const t=curve(Math.min(1,time/length))*length;
      if(keys[0].hour!==undefined||hour===null){
        const h=along(keys,'hour',t)??s.hour;
        if(hour===null||Math.abs(h-hour)>1/600){
          window.__setHour(h);hour=h;
          // Stronger sun against less sky fill separates light from shade.
          A._baseDaySunIntensity*=look.sun;A.scene.environmentIntensity*=look.fill;A.hemiLight.intensity*=look.fill;
        }
      }
      haze=along(keys,'mist',t)??look.mist;
      for(const k of ['air','shafts'])if(keys[0][k]!==undefined)po.settings[k]=along(keys,k,t);
      const lens=po.uniforms;
      lens.focusBlend.value=look.lens?1:0;lens.inspectionLens.value=look.lens;lens.focusDistance.value=along(keys,'focus',t)??look.focus;
      const eye=along(keys,'pos',t),aim=along(keys,'target',t);if(s.with)him.points=[eye,aim];
      window.__filmStep(dt,eye,aim,along(keys,'fov',t)??s.fov??40,0);
    };
    // Close and wide views use different sun shadows, chosen by height. Hold one
    // for the whole shot, or the shadows jump as the camera passes 12 m.
    const engine=A,high=!s.with&&keys.some(k=>k.pos[1]-window.__heightAt(k.pos[0],k.pos[2])>=12)?'lookout':'street';
    delete engine.setViewMode;const choose=engine.setViewMode;
    engine.setViewMode=()=>choose.call(engine,high);
    const rest=ms=>new Promise(r=>setTimeout(r,ms));
    const him=s.ride||s.walk?await window.__filmLykos(s):null;
    if(window.__bare)window.__bare(!!s.bare);const layer=s.layer?window.__layer[s.layer]:null,first=Math.round((s.from??0)*fps);
    // Visit the whole path first so that nothing streams in on camera.
    for(let i=0;i<=6;i++){for(let k=0;k<3;k++)step(1/60,length*(1-i/6));await rest(60)}
    const path=[];
    for(let i=0;i<=24;i++){
      const t=curve(i/24)*length,[p,q]=s.with?[0,1].map(a=>{const [x,z]=him.way.at(him.way.length*i/24+a);return [x,window.__heightAt(x,z)+1.6,z]}):[along(keys,'pos',t),along(keys,'target',t)],d=Math.hypot(q[0]-p[0],q[2]-p[2])||1;
      path.push([p[0],p[2],(q[0]-p[0])/d,(q[2]-p[2])/d,p[1]-window.__heightAt(p[0],p[2])<3,i/24*length]);
    }
    const cast=town?window.__peopleNear?.(path)??'town':await window.__castFilm(path,s.id);
    for(let i=0;i<(town?150:40);i++){step(1/30,0);if(i%8===7)await rest(30)}
    if(him){him.go();for(let i=0;i<450&&!him.there;i++){step(1/30,0);if(i%8===7)await rest(30)}if(!him.there)console.log('[film] '+s.id+': he did not reach his mark')}
    const c=A.renderer.domElement,sheet=new OffscreenCanvas(c.width,c.height),pen=sheet.getContext('2d',{alpha:false});
    const frames=Math.min(Math.round(length*fps),Math.round((s.to??1e9)*fps));
    if(first)for(let i=0;i<24;i++){step(1/30,first/fps);if(i%8===7)await rest(30)}
    for(let f=first;f<frames;f+=every){
      const open=.5/fps/blur;
      for(let i=0;i<blur;i++){
        // Half of each frame's time is exposed, as in a film camera.
        // Lykos starts on his mark, also in a preview that leaves frames out.
        step(him&&f===first&&!i?1/fps:blur===1?every/fps:i?open:every/fps-open*(blur-1),f/fps+i*open);
        if(layer)layer((f/fps+i*open)-(s.zero??0));
        pen.globalAlpha=1/(i+1);pen.drawImage(c,0,0);
      }
      const b=new Uint8Array(await(await sheet.convertToBlob({type:'image/jpeg',quality:.97})).arrayBuffer());
      let text='';for(let i=0;i<b.length;i+=32768)text+=String.fromCharCode(...b.subarray(i,i+32768));
      await window.__frame(btoa(text));
    }
    if(him)await window.__filmLykos(null);
    return {cast,size:[c.width,c.height]};
  };
});

await page.evaluate(()=>{
  // One shot in the running game: the camera is ours, everything else is the game's own.
  window.__cam=null;const A=window.__ATHENS;if(!window.__steps0){window.__steps0=A.frameSteps.bind(A);
   const put=()=>{const k=window.__cam;if(!k)return;const p=A.floatingOrigin.worldToLocalXZ(k.pos[0],k.pos[2]),q=A.floatingOrigin.worldToLocalXZ(k.target[0],k.target[2]),m=A.camera;if(m.fov!==k.fov){m.fov=k.fov;m.updateProjectionMatrix()}m.up.set(0,1,0);m.position.set(p[0],k.pos[1],p[1]);m.lookAt(q[0],k.target[1],q[1]);if(k.roll)m.rotateZ(k.roll);m.updateMatrixWorld()};
   A.frameSteps=function*(dt,c){let early=true;put();const it=window.__steps0(dt,c);while(true){if(early)put();const r=it.next();if(r.done)return r.value;if(r.value==='sun')early=false;yield r.value}}}
    window.__pack=async sheet=>{const b=new Uint8Array(await(await sheet.convertToBlob({type:'image/jpeg',quality:.97})).arrayBuffer());let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode(...b.subarray(i,i+32768));await window.__frame(btoa(t))};
  window.__play=async(s,{fps,blur,every})=>{
    const c=A.renderer.domElement,sheet=new OffscreenCanvas(c.width,c.height),pen=sheet.getContext('2d',{alpha:false}),run=s.run?new Function('t','dt','return ('+s.run+')(t,dt)'):()=>{};
    const cam=s.cam?new Function('t','return ('+s.cam+')(t)'):()=>null,frames=Math.round(s.seconds*fps);window.__setLoopPaused(true);
    for(let i=0;i<(s.warm??20);i++){window.__cam=cam(0);window.__playStep(1/30);if(i%5===4)await new Promise(r=>setTimeout(r,20))}
    for(let f=0;f<frames;f+=every){for(let i=0;i<blur;i++){const open=.5/fps/blur,dt=blur===1?every/fps:i?open:every/fps-open*(blur-1),t=f/fps+i*open;await run(t,dt);window.__cam=cam(t);window.__playStep(dt);if(!s.ui){pen.globalAlpha=1/(i+1);pen.drawImage(c,0,0)}}if(s.ui){await new Promise(r=>requestAnimationFrame(()=>r()));await window.__shot()}else await window.__pack(sheet)}
    if(!s.keep){window.__cam=null;window.__setLoopPaused(false)}return {cast:'game',size:[c.width,c.height]};
  };
});
fs.writeFileSync(path.join(dir,mode+'.up'),String(process.pid));log('open');
while(true){
  const f=fs.readdirSync(jobs).filter(n=>n.endsWith('.json')).sort()[0];if(!f){await new Promise(r=>setTimeout(r,150));continue}
  const at=path.join(jobs,f),j=JSON.parse(fs.readFileSync(at));fs.rmSync(at);const done=path.join(jobs,f.replace(/\.json$/,'.done'));let say='';
  try{
    if(j.quit){fs.writeFileSync(done,'bye');fs.rmSync(path.join(dir,mode+'.up'),{force:true});bye(0)}
    const dsf=j.dsf??1;if((j.size||j.dsf)&&(!j.size||j.size[0]!==size[0]||j.size[1]!==size[1]||dsf!==(size[2]??1))){size=[...(j.size??size).slice(0,2),dsf];await page.setViewport({width:size[0],height:size[1],deviceScaleFactor:dsf});await new Promise(r=>setTimeout(r,600))}
    if(j.js){const v=await page.evaluate('(async()=>{'+j.js+'\n})()');say=JSON.stringify(v)??'undefined'}
    if(j.shot){
      const fps=j.fps??30,blur=j.blur??1,every=j.every??1,began=Date.now(),out=j.out,part=out.replace(/\.mp4$/,'.part.mp4');fs.mkdirSync(path.dirname(out),{recursive:true});
      const coder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps/every),'-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf',String(j.crf??11),'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',part],{stdio:['pipe','inherit','inherit']});
      const closed=new Promise((ok,no)=>coder.on('close',c=>c?no(new Error('ffmpeg '+c)):ok()));let count=0;
      frame=async b=>{count++;if(!coder.stdin.write(b))await new Promise(r=>coder.stdin.once('drain',r))};
      const info=await page.evaluate((s,o,play)=>(play?window.__play:window.__film)(s,o),j.shot,{fps,blur,every,town},!!j.play);
      coder.stdin.end();await closed;fs.renameSync(part,out);say+=` ${count} frames ${info.size.join('x')} ${info.cast} ${((Date.now()-began)/1000).toFixed(0)} s`;
    }
    if(j.png)await page.screenshot({path:j.png});
  }catch(e){say='FAILED '+(e.stack??e.message).slice(0,1200)}
  log(f,say.slice(0,600));fs.writeFileSync(done,say);
}
