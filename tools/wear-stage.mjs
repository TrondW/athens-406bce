// Pictures of the pages about his clothes, with himself in them, on the floor of the studio.
//   node tools/wear-stage.mjs SCRIPT.mjs OUTDIR [--root COPY]
// SCRIPT exports default async ({page,shot,run,size}) => …: page is puppeteer's, run(f,...a) runs in the page (window.WEAR,
// see wear-stage-page.js), size(w,h,{touch,light,still}) opens it anew, shot(name) writes OUTDIR/name.jpg.
// Stands in the same line as tools/hero-stage.mjs: at most three pages of the studio on this Mac.
import http from 'node:http';
import {createReadStream,existsSync,mkdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {standInLine} from './hero-stage.mjs';
const HERE=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),argv=process.argv.slice(2),r=argv.indexOf('--root'),ROOT=path.resolve(r>=0?argv.splice(r,2)[1]:HERE),[script,out]=argv;
const WORK='/Volumes/Loadstar/Code/athens-work/hero10',MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml'};
const server=http.createServer((q,a)=>{
  if(q.method==='POST'){q.resume();return a.end('0')}
  const p=decodeURIComponent(new URL(q.url,'http://x').pathname),base=/^\/tools\/(wear|hero)-stage/.test(p)?HERE:ROOT,file=path.normalize(path.join(base,p));
  if(!file.startsWith(base+path.sep)||!existsSync(file)||!statSync(file).isFile())return a.writeHead(404).end();
  a.writeHead(200,{'Content-Type':MIME[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});createReadStream(file).pipe(a);
});
await new Promise(d=>server.listen(0,'127.0.0.1',d));mkdirSync(out,{recursive:true});
const {default:puppeteer}=await import(pathToFileURL(path.join(HERE,'node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js'))),{place,leave}=await standInLine();let browser=null,code=0;
const end=async()=>{const p=browser?.process();try{await Promise.race([browser?.close(),new Promise(r=>setTimeout(r,5000))])}catch{}if(p&&p.exitCode===null&&p.signalCode===null)p.kill('SIGKILL');leave();server.close();server.closeAllConnections?.()};
for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>end().then(()=>process.exit(130)));
setTimeout(()=>{console.error('over nine minutes: closed');end().then(()=>process.exit(2))},54e4).unref();
try{
  browser=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',userDataDir:(process.env.STAGE_LINE??WORK+'/stage-line')+'/browser-'+place,protocolTimeout:3e5,timeout:180000,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio']});
  const page=await browser.newPage();page.on('pageerror',e=>console.error('page: '+(e.stack??e.message)));page.on('console',m=>{if(['error','warn'].includes(m.type())&&!/Failed to load/.test(m.text()))console.error(m.type()+': '+m.text().slice(0,400))});
  page.on('response',r=>{if(r.status()===404&&!/favicon/.test(r.url()))console.error('missing: '+new URL(r.url()).pathname)});
  const size=async(w,h,{touch=false,light='high',still=false,scale=1}={})=>{await page.setViewport({width:w,height:h,deviceScaleFactor:scale,hasTouch:touch,isMobile:touch});await page.goto(`http://127.0.0.1:${server.address().port}/tools/wear-stage.html?dynamic=0&light=${light}${touch?'&touch=1':''}${still?'&still=1':''}`,{waitUntil:'domcontentloaded',timeout:240000});await Promise.race([page.waitForFunction('window.__WEAR',{timeout:240000,polling:100}),new Promise((_,no)=>page.once('pageerror',()=>setTimeout(no,300,Error('the page did not open'))))])};
  const run=(f,...a)=>page.evaluate(f,...a),shot=async name=>{
    // A picture that does not come within ten seconds is asked for again.
    for(let i=0;i<4;i++)if(await Promise.race([page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:88,captureBeyondViewport:false}).then(()=>1,()=>0),new Promise(r=>setTimeout(r,10000,0))]))return console.log(path.join(out,name+'.jpg'));
    console.error('no picture '+name)};
  await (await import(pathToFileURL(path.resolve(script)))).default({page,shot,run,size});
}catch(e){console.error(e.stack??e);code=1}finally{await end()}
process.exit(code);
