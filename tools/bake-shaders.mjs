// The shader programs of a first visit, and how they are drawn, for browsers that have not been here before:
//   node tools/bake-shaders.mjs       writes src/data/baked/shaders.bin (three starts and a tour one after the other, in the third all that Lykos can wear and do: fifteen minutes or so)
//   node tools/bake-shaders.mjs --check   says whether it belongs to this version of the city
//   node tools/bake-shaders.mjs --cover   goes to other places than the tour (speed-routes.mjs) and says how much of what is drawn there the file has
// Run after tools/preload.mjs, last of all. An old file does no harm and no good: the page
// sees another version and translates its shaders as they come. See src/core/shader-store.js.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {shadersVersion} from './preload.mjs';
import {join,pack,unpack} from '../src/core/shader-store.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'src/data/baked/shaders.bin'),version=shadersVersion();
/** Round the city for what no start shows: [x, z, yaw, hour, weather]. What is not on the list halts the picture when it is first drawn. */
export const tour=[
  [-341,-392,1.2],[-372,-352,-2],[-300,-330,.4],[-430,-450,1.4],[-352,-405,2.6,21.5],[-613,-740,2.2,21.5],[0,40,0,20.6],[-20,-34,1.6,12],[-190,-4,1.57],[95,150,.2],
  [-240,470,0],[-930,215,2.2],[-1080,130,.6],[-740,-240,-1.2],[-610,30,-1.4],[520,470,-1.5],[700,650,.9],[1464,-263,.4],[-395,700,1.2],[-900,-900,.7],[-60,-900,.3],
  [-1500,-1500,.8],[-3200,1900,1],[-6500,3700,2.4],[-6900,3500,-.6],[-7400,2900,.5],[-341,-392,1.2,15,'rain'],
];
/** One start of the page, its programs and the ways of drawing. steps: places like those of the tour. hero: he puts on and does everything there is (bake-hero.js). */
async function visit(chrome,port,button,{save=null,steps=[],hero=false}={}){
  const context=await chrome.createBrowserContext(),page=await context.newPage();await page.setViewport({width:1440,height:810});
  await page.evaluateOnNewDocument((button,save)=>{
    if(save)localStorage.setItem('athens.game.1',JSON.stringify(save));
    const t=setInterval(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith(button));if(b){clearInterval(t);b.click()}},50);
  },button,save);
  await page.goto(`http://127.0.0.1:${port}/?shaderlog=1`,{waitUntil:'domcontentloaded',timeout:120000});
  // Whoever has read the first cards presses a key.
  const keys=setInterval(()=>page.keyboard.press('Enter').catch(()=>{}),1500);
  await page.waitForFunction('window.__SHADERS&&window.__VISIT?.mode===null&&!window.__VISIT.cover',{timeout:400000,polling:500}).finally(()=>clearInterval(keys));
  // The first look round, and what comes near in it.
  await new Promise(done=>setTimeout(done,12000));
  if(steps.length)await page.evaluate(async steps=>{
    const wait=ms=>new Promise(done=>setTimeout(done,ms)),w=__VISIT.walker,e=__ATHENS;w.setThirdPerson(true);
    for(const [x,z,yaw,hour,weather] of steps){
      if(hour!==undefined)__setHour(hour);if(weather)__setWeather(weather);
      w.enterAt(x,z,yaw,0);await wait(2500);
      for(let i=0;i<40&&((e.lateShaders?.stats.waiting??0)+(e.streams?.pending??0));i++)await wait(250);
      for(let i=0;i<3;i++){w.yaw+=2.1;await wait(1100)}
      if(hour!==undefined)__setHour(17.75);
    }
  },steps);
  if(hero){
    // Ten minutes and more on a busy Mac, longer than one question to the page may take: so it is begun, and asked after.
    await page.evaluate(()=>{globalThis.__ROUND=null;import('/tools/bake-hero.js').then(m=>m.round()).then(r=>__ROUND=r,e=>__ROUND={failed:String(e.stack??e)})});
    await page.waitForFunction('globalThis.__ROUND',{timeout:24e5,polling:1000});const r=await page.evaluate(()=>__ROUND);
    if(r.failed){console.error('HIS ROUND FAILED, the shaders of his clothes are missing: '+r.failed);process.exitCode=1}
    else console.log(`his clothes, things and ways: ${r.stops} stops, the longest pictures ${r.slowest.slice(0,5).map(([ms,what])=>ms+' ms '+what).join(' · ')}`);
  }
  // A program that the card refuses leaves its thing out of the picture without a word.
  const refused=await page.evaluate(()=>{const {renderer}=window.__ATHENS,gl=renderer.getContext();return renderer.info.programs.filter(p=>p.program&&!gl.getProgramParameter(p.program,gl.LINK_STATUS)).map(p=>(p.name||'?')+': '+gl.getProgramInfoLog(p.program).trim())});
  if(refused.length)throw Error(refused.length+' shaders do not link. '+refused.slice(0,4).join(' · '));
  const text=await page.evaluate(async()=>{const b=new Uint8Array(await window.__SHADERS.pack());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)});
  const b=Buffer.from(text,'base64');await context.close();return unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
}
/** The ways of drawing of a list, each as one text. */
export const ways=rows=>new Set(rows.draws.draws.map(([r,l,t,...how])=>JSON.stringify([rows[r].slice(0,3),rows.draws.layouts[l],rows.draws.targets[t],how])));
export const read=file=>{const b=zlib.gunzipSync(fs.readFileSync(file).subarray(16));return unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
/** What the page packed, with its version in front. */
export const wrap=(version,bytes)=>Buffer.concat([Buffer.from(version,'latin1'),zlib.gzipSync(bytes,{level:9})]);
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--check')){
    const has=fs.existsSync(out)&&fs.readFileSync(out).subarray(0,16).toString('latin1');
    console.log(has===version?'shaders: up to date':'shaders: of another version, run tools/bake-shaders.mjs');process.exit(has===version?0:1);
  }
  const {startServer}=await import('./serve.mjs'),{takePages}=await import('./page-slots.mjs'),{default:puppeteer}=await import('puppeteer-core');
  await takePages(1);const server=await startServer(0,root);
  const chrome=await puppeteer.launch({timeout:120000,executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']});
  // Three starts: free roam at the gate, the first landing at Zea, and a life going on by the homestead at dusk. Then the tour.
  const save={v:1,begun:true,act:2,acts:[1],hour:19.8,at:{x:-1045.6,z:-474.1,yaw:-1.4},life:{v:1,open:true}},starts=[],say=(name,r)=>console.log(name+': '+r.length+' programs, '+r.draws.draws.length+' ways of drawing');
  try{
    if(process.argv.includes('--cover')){
      const {routes}=await import('./speed-routes.mjs'),seen=await visit(chrome,server.port,'Walk freely',{steps:routes.map(r=>[r.x,r.z,r.yaw])}),has=ways(read(out)),all=[...ways(seen)],miss=all.filter(w=>!has.has(w));
      say('other places',seen);console.log((all.length-miss.length)+' of them are in the file, '+miss.length+' would halt the picture');
      fs.mkdirSync(path.join(root,'shots'),{recursive:true});fs.writeFileSync(path.join(root,'shots/shader-miss.json'),JSON.stringify(miss.map(w=>JSON.parse(w))));
      chrome.process()?.kill('SIGKILL');await server.close();process.exit(0);
    }
    for(const [name,button,more] of [['gate','Walk freely'],['Zea','New story'],['homestead','Continue',{save,hero:true}],['tour','Walk freely',{steps:tour}]]){starts.push(await visit(chrome,server.port,button,more));say(name,starts.at(-1))}
    const all=join(starts),file=wrap(version,Buffer.from(pack(all)));fs.writeFileSync(out,file);
    console.log('shaders: '+all.length+' programs, '+all.draws.gate+' of '+all.draws.draws.length+' at the gate, '+(file.length/1e6).toFixed(2)+' MB');
  }finally{chrome.process()?.kill('SIGKILL');await server.close()}
  process.exit(process.exitCode??0);
}
