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
cpSync('docs/coordination/evidence/bank79-unfiltered.js',root+'/src/world/old-bank.js');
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
 const {hardRush}=await import('/src/world/old-bank.js');
 const old=hardRush(),batches=[];
 e.scene.traverse(b=>{if(/^(ilissos|eridanos)-rushes:/.test(b.name))batches.push({b,g:b.geometry})});
 log.batches=batches.length;
 if(!batches.length)throw Error('Missing rushes');
 for(const [name,hour,x,z,yaw,pitch] of [
 ['bank',16.2,634.04,449.15,-.7,-.51],['bend',17.75,-670.93,-711.30,-1.55,-.49]]){
 __setHour(hour);
 for(const modern of [false,true]){
 for(const {b,g} of batches)b.geometry=modern?g:old;
 __enterWalk(x,z,yaw,pitch);await wait(24);
 const view={name,modern,frames:[]};log.views.push(view);
 const frames=[];
 // Identical retreat positions in metres. Record the actual pose each tick.
 for(let i=0;i<8;i++){
 const d=.195*i;
 __enterWalk(x+d*Math.sin(yaw),z+d*Math.cos(yaw),yaw+.018*i,pitch);
 const t=await tick();
 view.frames.push([t,w.worldPos.x,w.worldPos.z,w.yaw]);
 if(!e.post?.presentLast?.())e.renderFrame(0,null);
 const canvas=document.createElement('canvas');canvas.width=c.width;canvas.height=c.height;
 canvas.getContext('2d').drawImage(c,0,0);frames.push(canvas);
 }
 for(const [i,canvas] of frames.entries())await send(name+(modern?'-new-':'-old-')+'abcdefgh'[i]+'.png',await new Promise(r=>canvas.toBlob(r,'image/png')));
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
