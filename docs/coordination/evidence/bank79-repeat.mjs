// Live Chrome comparison. Run at the repo root, open the logged /walk.html once.
import {writeFileSync as write,readFileSync as read,cpSync,symlinkSync,mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {startServer} from '../../../tools/serve.mjs';
const tag=process.argv[2],out='docs/coordination/evidence/bank79-'+tag;
if(!/^[a-z]+$/.test(tag))throw Error('unique label required');
const root=mkdtempSync('/tmp/bank79-');
process.on('exit',()=>rmSync(root,{force:true,recursive:true}));
const source='.';
for(const p of ['index.html','src','data'])cpSync(source+'/'+p,root+'/'+p,{recursive:true});
import {execFileSync} from 'node:child_process';
const old=execFileSync('git',['show','6d03eaa:src/world/riparian-growth.js'],{encoding:'utf8'});
write(root+'/src/world/old-bank.js',old.replace('function fan(bloom)','export function fan(bloom)'));
for(const p of ['node_modules','tools','external_assets','generated','media','generated_images'])symlinkSync(resolve(p),root+'/'+p);
const hash=data=>createHash('sha256').update(data).digest('hex');
const files=['index.html',...readdirSync(root+'/src',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.parentPath.slice(root.length+1)+'/'+f.name)].sort();
const inputs=Object.fromEntries(files.map(p=>[p,hash(read(root+'/'+p))]));
const revision=hash(JSON.stringify(inputs));
write(out+'.json',JSON.stringify({revision,inputs,harness:hash(read(import.meta.filename))},null,1),{flag:'wx'});
async function survey({mode,revision}){
 const log={revision,mode,errors:[],warnings:[],views:[],hidden:[]};
 const tick=()=>new Promise(requestAnimationFrame),wait=async n=>{while(n--)await tick()};
 const send=async(name,body)=>{if(!(await fetch('/p'+mode+'-'+name,{method:'POST',body})).ok)throw Error(name)};
 document.addEventListener('visibilitychange',()=>log.hidden.push([performance.now(),document.hidden]));
 for(const key of ['warn','error']){
 const fn=console[key]; console[key]=(...args)=>{const a=key==='warn'?log.warnings:log.errors;if(a.length<16)a.push(args.join(' ').slice(0,220));fn(...args)};
 }
 addEventListener('error',e=>log.errors.push(e.message||e.target.src),true);
 addEventListener('unhandledrejection',e=>log.errors.push(String(e.reason)));
 try{
 while(!window.__READY){if(performance.now()>220000)throw Error('startup');await tick()}
 const e=__ATHENS,w=__WALKER,c=e.renderer.domElement,gl=e.renderer.getContext();
 log.size=[c.width,c.height];log.gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 log.people=!!e.cityStats.people;
 if(log.people!==!!mode||c.width!==1024||c.height!==576)throw Error('mode or resolution');
 __setHudVisible(false);
 const {fan}=await import('/src/world/old-bank.js');
 const shapes=[fan(false),fan(true)],batches=[];
 e.scene.traverse(b=>{if(/^(ilissos|eridanos)-(rushes|loosestrife):/.test(b.name))
 batches.push({b,g:b.geometry,m:b.material,flower:b.name.includes('loosestrife')})});
 const plain=batches.find(v=>!v.flower).m;log.batches=batches.length;
 const select=modern=>{for(const {b,g,m,flower} of batches){b.geometry=modern?g:shapes[+flower];b.material=modern?m:plain}};
 for(const [name,hour,x,z,yaw,pitch] of [
 ['ilissos',9,546.95,472.31,-.115,-.61],['bank',16.2,634.04,449.15,-.7,-.51],
 ['bend',17.75,-670.93,-711.30,-1.55,-.49],['ford',12,558,468,-.4,-.21],
 ['shade',15,214.45,57.87,-2.5,-.38],['lane',8,495.23,243.37,1.41,-1.09]]){ __setHour(hour);__enterWalk(x,z,yaw,pitch);await wait(14);
 const pos=()=>[w.worldPos.x,w.worldPos.z,w.yaw];
 for(const modern of [false,true,true,false]){
 select(modern);__enterWalk(x,z,yaw,pitch);await wait(22);
 const view={name,modern,hour:__getHour(),start:pos(),frames:[]};log.views.push(view);
 let t=await tick();w.keys.add('w');
 try{for(let i=0;i<24;i++){
 w.yaw=yaw+.21*Math.sin(i*Math.PI/12);
 const now=await tick();view.frames.push([now-t,...pos()]);t=now;
 }}finally{w.keys.delete('w')}
 view.end=pos();
 }
 if(name==='bank'||name==='bend'){
 select(true);__enterWalk(x,z,yaw,pitch);await wait(18);
 const frames=[];w.keys.add('s');
 try{for(let i=0;i<8;i++){
 w.yaw=yaw+.018*i;await tick();if(!e.post?.presentLast?.())e.renderFrame(0,null);
 const canvas=document.createElement('canvas');canvas.width=c.width;canvas.height=c.height;
 canvas.getContext('2d').drawImage(c,0,0);
 frames.push(canvas);
 }}finally{w.keys.delete('s')}
 for(const [i,canvas] of frames.entries())await send(name+'-abcdefgh'[i+1]+'.png',await new Promise(r=>canvas.toBlob(r,'image/png')));
 }
 }
 log.failed=performance.getEntriesByType('resource').filter(p=>p.responseStatus>=400).map(p=>p.name);
 }catch(e){log.errors.push(String(e.stack||e))}
 await send('report.json',JSON.stringify(log));
 if(!mode&&!log.errors.length)location.replace('/1.html?review=city-bank79&weather=clear&profile=1&sound=0&people=1&animals=1&hour=9');
 else{parent.document.title='Bank79 done '+log.errors.length;window.__setLoopPaused?.(true)}
}
const server=await startServer(0,root,async(req,res)=>{
 if(req.headers.origin!==origin||!/^\/p[01]-[a-z-]+\.(png|json)$/.test(req.url))return res.writeHead(403).end();
 const chunks=[];let n=0;for await(const b of req){if((n+=b.length)>8000000)return res.writeHead(413).end();chunks.push(b)}
 write(out+'-'+req.url.slice(1),Buffer.concat(chunks),{flag:'wx'});res.end('ok');console.log(req.url);
 if(req.url==='/p1-report.json')setTimeout(stop,1500);
});
const origin='http://127.0.0.1:'+server.port;
for(const mode of [0,1])write(root+'/'+mode+'.html',read('index.html','utf8').replace('</head>',()=>'<script>('+survey.toString()+')('+JSON.stringify({mode,revision})+')</script></head>'));
write(root+'/walk.html','<!doctype html><title>Bank79</title><body style="margin:0"><iframe style="border:0" src="/0.html?review=city-bank79&weather=clear&profile=1&sound=0&people=0&animals=0&hour=9"></iframe><script>const f=document.querySelector("iframe");f.width=1024/devicePixelRatio;f.height=576/devicePixelRatio</script>');
function stop(){server.close();process.exit()}
process.on('SIGTERM',stop);process.on('SIGINT',stop);setTimeout(stop,780000);
console.log(revision,origin+'/walk.html',root);
