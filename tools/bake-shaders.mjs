// The shader programs of a first visit, and how they are drawn, for browsers that have not been here before:
//   node tools/bake-shaders.mjs       writes src/data/baked/shaders.bin (three starts one after the other, five minutes or so)
//   node tools/bake-shaders.mjs --check   says whether it belongs to this version of the city
// Run after tools/preload.mjs, last of all. An old file does no harm and no good: the page
// sees another version and translates its shaders as they come. See src/core/shader-store.js.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {shadersVersion} from './preload.mjs';
import {join,pack,unpack} from '../src/core/shader-store.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'src/data/baked/shaders.bin'),version=shadersVersion();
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
  // Three starts: free roam at the gate, the first landing at Zea, and a life going on by the homestead at dusk.
  const save={v:1,begun:true,act:2,acts:[1],hour:19.8,at:{x:-1045.6,z:-474.1,yaw:-1.4},life:{v:1,open:true}},starts=[];
  try{
    for(const [name,button] of [['gate','Walk freely'],['Zea','New story'],['homestead','Continue']]){
      const context=await chrome.createBrowserContext(),page=await context.newPage();await page.setViewport({width:1440,height:810});
      await page.evaluateOnNewDocument((button,save)=>{
        if(save)localStorage.setItem('athens.game.1',JSON.stringify(save));
        const t=setInterval(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith(button));if(b){clearInterval(t);b.click()}},50);
      },button,button==='Continue'?save:null);
      await page.goto(`http://127.0.0.1:${server.port}/?shaderlog=1`,{waitUntil:'domcontentloaded',timeout:120000});
      // Whoever has read the first cards presses a key.
      const keys=setInterval(()=>page.keyboard.press('Enter').catch(()=>{}),1500);
      await page.waitForFunction('window.__SHADERS&&window.__VISIT?.mode===null&&!window.__VISIT.cover',{timeout:400000,polling:500}).finally(()=>clearInterval(keys));
      // The first look round, and what comes near in it.
      await new Promise(done=>setTimeout(done,12000));
      // A program that the card refuses leaves its thing out of the picture without a word.
      const refused=await page.evaluate(()=>{const {renderer}=window.__ATHENS,gl=renderer.getContext();return renderer.info.programs.filter(p=>p.program&&!gl.getProgramParameter(p.program,gl.LINK_STATUS)).map(p=>(p.name||'?')+': '+gl.getProgramInfoLog(p.program).trim())});
      if(refused.length)throw Error(refused.length+' shaders do not link. '+refused.slice(0,4).join(' · '));
      const text=await page.evaluate(async()=>{const b=new Uint8Array(await window.__SHADERS.pack());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)});
      const b=Buffer.from(text,'base64');starts.push(unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)));
      console.log(name+': '+starts.at(-1).length+' programs, '+starts.at(-1).draws.draws.length+' ways of drawing');await context.close();
    }
    const all=join(starts),file=wrap(version,Buffer.from(pack(all)));fs.writeFileSync(out,file);
    console.log('shaders: '+all.length+' programs, '+all.draws.gate+' of '+all.draws.draws.length+' at the gate, '+(file.length/1e6).toFixed(2)+' MB');
  }finally{chrome.process()?.kill('SIGKILL');await server.close()}
  process.exit(0);
}
