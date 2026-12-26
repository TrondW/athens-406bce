// Renders a film of the city offline, one exact step at a time.
//   node tools/film.mjs SHOTS.json OUT_DIR [--size 3840x2160] [--fps 30] [--blur 4] [--only id,id] [--every 1] [--town]
// --town films the game as it is played, with its own people and look.
// A shot with "ride" or "walk" has Lykos in it, and "with" takes the camera along with him: see src/game/film-lykos.js.
// Each shot becomes OUT_DIR/ID.mp4. Finished shots are kept, so a stopped run
// can be started again. Needs Chrome and ffmpeg on this computer.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';
import puppeteer from 'puppeteer-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [,,list,out,...rest]=process.argv;
const option=(n,d)=>{const i=rest.indexOf('--'+n);return i<0?d:rest[i+1]};
if(!list||!out)throw new Error('usage: film.mjs SHOTS.json OUT_DIR');
const [W,H]=option('size','3840x2160').split('x').map(Number);
const fps=+option('fps',30),blur=+option('blur',4),every=+option('every',1),only=option('only','')?.split(',').filter(Boolean);
const town=rest.includes('--town');
const shots=JSON.parse(fs.readFileSync(list)).filter(s=>!only.length||only.includes(s.id));
fs.mkdirSync(out,{recursive:true});
const server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const chrome=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars',`--window-size=${W},${H}`]});
for(const s of ['SIGINT','SIGTERM','SIGALRM'])process.on(s,()=>{chrome.process()?.kill('SIGKILL');process.exit(1)});
const page=await (await chrome.createBrowserContext()).newPage(),errors=new Set();
await page.setViewport({width:W,height:H});
page.on('pageerror',e=>errors.add(e.message.slice(0,300)));
page.on('console',m=>{const t=m.text().slice(0,300);if(m.type()==='error')errors.add(t);else if(t.startsWith('[film]'))console.log(t)});
let frame=null;
await page.exposeFunction('__frame',data=>frame(Buffer.from(data,'base64')));
await page.goto(`http://127.0.0.1:${port}/?people=1&animals=1&walk=0&view=7&quality=ultra&${town?'film=1':'crowd=film'}`,{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.__READY===true',{timeout:180000,polling:500});
await page.evaluate(()=>{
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
  let haze=0;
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
    const frames=Math.round(length*fps);
    for(let f=0;f<frames;f+=every){
      const open=.5/fps/blur;
      for(let i=0;i<blur;i++){
        // Half of each frame's time is exposed, as in a film camera.
        // Lykos starts on his mark, also in a preview that leaves frames out.
        step(him&&!f&&!i?1/fps:blur===1?every/fps:i?open:every/fps-open*(blur-1),f/fps+i*open);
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
for(const s of shots){
  const file=path.join(out,s.id+'.mp4'),part=path.join(out,s.id+'.part.mp4');
  if(fs.existsSync(file)){console.log(s.id,'kept');continue}
  const began=Date.now();
  const coder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps/every),'-c:v','mjpeg','-i','-',
    '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','11',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',part],{stdio:['pipe','inherit','inherit']});
  const closed=new Promise((done,fail)=>coder.on('close',c=>c?fail(new Error('ffmpeg '+c)):done()));
  let count=0;
  frame=async b=>{count++;if(!coder.stdin.write(b))await new Promise(r=>coder.stdin.once('drain',r))};
  const info=await page.evaluate((s,o)=>window.__film(s,o),s,{fps,blur,every,town});
  coder.stdin.end();await closed;fs.renameSync(part,file);
  console.log(s.id,count,'frames',info.size.join('x'),info.cast,'people',((Date.now()-began)/1000).toFixed(0)+' s');
}
console.log('errors',JSON.stringify([...errors]));
await chrome.close();process.exit(0);
