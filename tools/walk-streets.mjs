// node tools/walk-streets.mjs [PART PARTS]
// Walks every planned street both ways in the running page and lists the ones a
// person cannot get along. Needs Chrome. About four minutes whole; run three
// parts at once (0 3, 1 3, 2 3) to finish in about ninety seconds.
const ROOT=new URL('..',import.meta.url).pathname.replace(/\/$/,''),part=+(process.argv[2]??0),parts=+(process.argv[3]??1);
const puppeteer=(await import(ROOT+'/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')).default;
const {startServer}=await import(ROOT+'/tools/serve.mjs');const server=await startServer(0,ROOT);const port=server.port??server.address?.().port??server.server?.address().port;
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:560000,args:['--use-angle=metal','--ignore-gpu-blocklist','--disable-background-timer-throttling','--window-size=800,450']});
let res;try{const p=await (await b.createBrowserContext()).newPage();await p.setViewport({width:800,height:450});
await p.goto(`http://127.0.0.1:${port}/`,{waitUntil:'domcontentloaded'});await p.waitForFunction('window.__READY===true',{timeout:120000});
res=await p.evaluate(async(part,parts)=>{const {cityPlan}=await import('/src/city/city-plan.js');const W=window.__WALKER;window.__setLoopPaused(true);const out=[];let n=0;
const L=cityPlan().streets.flatMap(s=>s.pts.slice(1).map((q,i)=>({id:s.id+(s.pts.length>2?'.'+i:''),w:s.width,a:s.pts[i],b:q}))).filter((s,i)=>i%parts===part);
for(const s of L){n++;for(const [a,b,dir] of [[s.a,s.b,'ab'],[s.b,s.a,'ba']]){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),u=[dx/l,dz/l];if(l<7)continue;let far=0,stop,hit;
 for(const off of [0,-.3,.3,-.6,.6]){const o=off*Math.max(.4,s.w-1),at=k=>[a[0]+u[0]*k-u[1]*o,a[1]+u[1]*k+u[0]*o];
  window.__enterWalk(...at(2.5),Math.atan2(-u[0],-u[1]),0);await new Promise(r=>setTimeout(r,0));W.keys.add('w');let best=0,stall=0;
  for(let i=0;i<4500;i++){const x=W.worldPos.x,z=W.worldPos.z,prog=(x-a[0])*u[0]+(z-a[1])*u[1],t=at(Math.min(l,prog+2.5));
   W.yaw=Math.atan2(-(t[0]-x),-(t[1]-z));W.update(1/30);if(prog>best+.05){best=prog;stall=0}else stall++;if(prog>l-3||stall>45)break}
  W.keys.clear();if(best>far||!stop){far=best;stop=[+W.worldPos.x.toFixed(1),+W.worldPos.z.toFixed(1)];hit=W.lastCollision?.hitTag}
  if(far>=l-4)break}
 if(far<l-4){const h=[];for(let k=far-1;k<far+2.6;k+=.5)h.push(+W._groundYAt(a[0]+u[0]*k,a[1]+u[1]*k).toFixed(2));
  out.push({id:s.id,dir,w:+s.w.toFixed(1),got:+far.toFixed(1),len:+l.toFixed(1),stop,hit,h,yaw:+Math.atan2(-u[0],-u[1]).toFixed(2)})}}}
return {n,out}},part,parts);
}catch(e){console.log('ERR',e.message)}await b.close();for(const o of res?.out??[])console.log(JSON.stringify(o));console.log('part',part,'streets',res?.n,'fails',res?.out.length);process.exit(res&&!res.out.length?0:1);
