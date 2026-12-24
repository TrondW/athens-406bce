// Local Athens olive comparison. Run from the repository root, e.g.
// node tools/olive-walk.mjs first-pass 16   or   node tools/olive-walk.mjs dusk 9 inhabited
// BEFORE should point at a private snapshot containing world/, materials/ and core/.
// Use a fresh slug per pass. No regular studio or saved-game state is shared.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import puppeteer from 'puppeteer-core';
import {startServer} from './serve.mjs';
import {cameras} from './city-views.mjs';

import {PerspectiveCamera,Vector3} from 'three';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {prepareWorld} from './city-geometry.mjs';
import {followGateRoute} from './west-gates-route.js';
import {erechtheionPlan} from '../src/arch/erechtheion-plan.js';
import {offlineMonument,maidenGeometry} from '../pipeline/monument-models.mjs';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

// node tools/olive-walk.mjs --probe [turn radius in metres]
// Offline check of a real controller with keyboard steering, both ways.
// Clearance samples vertices near the walker's body. This is no substitute for
// triangle contact or a visual inspection of branches.
async function probe(tolerance){
  const {world}=await prepareWorld();
  const caryatidScan=await maidenGeometry();
  const hall=offlineMonument(()=>buildErechtheion({caryatidScan}));
  hall.updateMatrixWorld(true);
  const {court,north}=erechtheionPlan();
  const at=([x,z])=>{const p=hall.localToWorld(new Vector3(x,north.floor,z));return [p.x,p.z]};
  const path=[[0,court.gate],[2.6,-18.2],[2.6,north.passage],[6.5,north.passage],[6.5,-9.76],[9.5,-9.76],[9.5,-4.07]].map(at);
  const walk=buildAthensCrowds(null,{monuments:hall},{people:false,animals:false}).walkableHeightAt;
  class Walker extends StreetWalkerController{_bindEvents(){}}
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  const walker=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:walk,showAvatar:false});
  const {record,targets,advance}=followGateRoute(walker,path,tolerance);
  const tree=hall.getObjectByName('Pandroseion:sacred-olive');
  const [ox,oz]=at(court.olive);
  const p=tree.geometry.attributes.position;
  const v=new Vector3();
  const base=hall.position.y+north.floor;
  const points=[];
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(tree.matrixWorld);
   if(v.y>base+.1&&v.y<base+1.93)points.push([v.x,v.z]);
  }
  let clearance=Infinity;
  for(let step=0;step<2800;step++){
   walker.update(1/60);
   const {x,z}=walker.worldPos;
   if(Math.hypot(x-ox,z-oz)<6)for(const [a,b] of points)clearance=Math.min(clearance,Math.hypot(x-a,z-b)-.42);
   if(advance())break;
  }
  // The shared walker helper also records proximity to the Eridanos. That
  // signal has no meaning at the sanctuary.
  delete record.near;
  delete record.margin;
  console.log(JSON.stringify({path,tolerance,record,targets,clearance,points:points.length},null,2));
  if(targets.length||record.air||!Number.isFinite(clearance)||clearance<=0||record.finish>tolerance)process.exitCode=1;
}

const [slug,h='16',mode='architecture']=process.argv.slice(2);
if(slug==='--probe'){
  const tolerance=Number(process.argv[3]??.13);
  if(!(tolerance>0&&tolerance<=.2))throw Error('Choose a radius between 0 and 0.2 metres');
  await probe(tolerance);
}else{
  await capture();
}

async function capture(){

  const hour=Number(h);
  if(!/^[a-z0-9-]+$/.test(slug??'')||!['architecture','inhabited'].includes(mode)||!(hour>0&&hour<24))
    throw Error('Use a new lowercase slug, solar hour and optional inhabited flag');
  const people=Number(mode==='inhabited');
  const root='out/olive-field-406', out=path.join(root,slug);
  fs.mkdirSync(root,{recursive:true});
  fs.mkdirSync(out);
  const snapshot=process.env.BEFORE;
  const executablePath=process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const sha=b=>createHash('sha256').update(b).digest('hex');
  const sources={},errors=[],views={};
  const report={slug,hour,mode,viewport:[1440,810],sources,errors,views};
  const save=()=>fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n');
  let server,browser;
  try{
    server=await startServer(0);
    browser=await puppeteer.launch({executablePath,headless:true,args:[
      ...(process.platform==='darwin'?['--use-angle=metal']:[]),
      '--disable-background-timer-throttling','--disable-renderer-backgrounding'
    ]});
    report.browser=await browser.version();
    const page=await (await browser.createBrowserContext()).newPage();
    await page.setViewport({width:1440,height:810,deviceScaleFactor:1});
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}});
    page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
    page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
    await page.setRequestInterception(true);
    page.on('request',r=>{
      const name=new URL(r.url()).pathname;
      if(/^\/src\/(world|materials|core)\/[\w/-]+\.js$/.test(name)){
        const file=path.join(snapshot||'src',name.slice(5));
        if(fs.existsSync(file)){
          const body=fs.readFileSync(file);
          if(/olive|tree-|athens_flora/.test(name))sources[name]=sha(body);
          if(snapshot)return r.respond({contentType:'text/javascript',body});
        }
      }
      return r.continue();
    });
    const url='http://127.0.0.1:'+server.port+'/?review=city-olea-field&people='+people+'&animals='+people+'&hour='+hour+'&spot='+cameras.olive.join(',');
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.__READY,{timeout:240000});
    console.log('Ready',report.browser);
    const grove=await page.evaluate(()=>{
      window.__setHudVisible(false);
      let candidate,score=Infinity;
      window.__ATHENS.worldRoot.traverse(o=>{
        const {treeColliders:trees,crowns}=o.userData;
        if(!trees||!crowns)return;
        for(let i=0;i<trees.length;i++){
          const {x,z}=trees[i];
          const s=Math.hypot(x+738,z+842);
          const radius=crowns[i*7+3],height=crowns[i*7+4];
          if(s<score&&radius>2.1&&radius/height>1.25&&radius/height<1.7){
            candidate=[x-7,z,-Math.PI/2,.16];
            score=s;
          }
        }
      });
      return candidate;
    });
    const shots={olive:cameras.olive,gateway:cameras.gateway,tree:cameras.tree,shade:cameras.shade,grove};
    for(const [key,pose] of Object.entries(shots)){
      if(!pose){errors.push('Missing '+key);continue}
      await page.evaluate(p=>window.__enterWalk(...p),pose);
      const sample=async ms=>page.evaluate(async ms=>{
        const start=performance.now(),pos=()=>window.__WALKER.worldPos.toArray();
        const frames=[],a=pos();let last=start;
        do{
          const t=await new Promise(requestAnimationFrame);
          if(t>last)frames.push(t-last);
          last=t;
        }while(last-start<ms||frames.length<20);
        const b=pos();
        frames.sort((a,b)=>a-b);
        return {a,b,travel:Math.hypot(b[0]-a[0],b[2]-a[2]),frames:frames.length,
          seconds:(last-start)/1000,fps:1000*frames.length/(last-start),
          p95:frames[Math.floor(frames.length*.95)],max:frames.at(-1)};
      },ms);
      const v=views[key]={pose};
      v.still=await sample(3500);
      const snap=async suffix=>sha(await page.screenshot({path:out+'/'+key+suffix+'.jpg',type:'jpeg',quality:95}));
      v.sha256=await snap('');
      save();
      if(key!=='shade'){
        await page.keyboard.down('w');
        try{v.forward=await sample(850)}finally{await page.keyboard.up('w')}
        v.close=await snap('-close');
        await page.keyboard.down('s');
        try{v.reverse=await sample(850)}finally{await page.keyboard.up('s')}
      }
      report.gpuErrors=await page.evaluate(()=>[...window.__REVIEW_GPU_ERRORS]);
      save();
      console.log(key,pose,v.still.fps,v.forward?.travel,v.reverse?.travel,errors.length,report.gpuErrors.length);
    }
    if(errors.length||report.gpuErrors.length)process.exitCode=1;
  }catch(e){errors.push(String(e));throw e}
  finally{save();await browser?.close();await server?.close()}
}
