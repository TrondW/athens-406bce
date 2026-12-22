// Paint the four boards in Chrome and save them for the city.
//   node pipeline/stoa-paintings.mjs [name]
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import {startServer} from '../tools/serve.mjs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),only=process.argv[2];
const server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const browser=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
try{
  const page=await browser.newPage();page.on('pageerror',e=>console.log(e.message));
  await page.goto(`http://127.0.0.1:${port}/pipeline/people-study.html`,{waitUntil:'domcontentloaded'});
  fs.mkdirSync(root+'src/data/paintings',{recursive:true});
  for(const name of ['oinoe','amazons','troy','marathon'])if(!only||only===name){
    const url=await page.evaluate(async n=>{const {paint}=await import('/pipeline/stoa-paintings-scenes.js');const c=document.createElement('canvas');paint(c,n);return c.toDataURL('image/webp',.88)},name);
    const data=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(root+`src/data/paintings/${name}.webp`,data);console.log(name,(data.length/1024|0)+' KB');
  }
}catch(e){console.log(e.message);process.exitCode=1}finally{await browser.close();process.exit()}
