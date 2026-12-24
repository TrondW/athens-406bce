// Photograph the plant library: node tools/plant-study.mjs OUT.jpg [vine,ivy] [pixels]
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import puppeteer from 'puppeteer-core';
import {startServer} from './serve.mjs';
const [,,out='plant-study.jpg',ids='',size='300']=process.argv,root=fileURLToPath(new URL('../',import.meta.url));
const server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const browser=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--use-angle=metal','--ignore-gpu-blocklist']});
let code=0;
try{
  const page=await (await browser.createBrowserContext()).newPage();await page.setViewport({width:1680,height:1000});
  page.on('pageerror',e=>console.log('page error',e.message));
  await page.goto(`http://127.0.0.1:${port}/pipeline/plant-study.html?size=${size}${ids?'&id='+ids:''}`);
  await page.waitForFunction('window.done',{timeout:120000});
  for(const f of await page.evaluate('window.done')){console.log('could not build',f);code=1}
  await page.screenshot({path:resolve(out),fullPage:true,type:'jpeg',quality:86});
  console.log(await page.evaluate("document.querySelectorAll('figure').length"),'plants →',resolve(out));
}catch(e){console.log(e.message);code=1}
await browser.close();process.exit(code);
