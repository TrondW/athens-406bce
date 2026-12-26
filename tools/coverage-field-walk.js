// Reserved field diagnostics only. Explicit manual start; no runtime source
// changes, story interaction, checkpoint database, or existing archive writes.
import {Raycaster,Vector3} from 'three';
import {fieldOptions,fingerprintPaths,matchBooking,matchManifestSelection,cycleRoutes,heading,driveFieldLeg,fieldTurn,weatherConverged} from './coverage-field-route.mjs';
import {captureWeather,requireRequestedWeather} from './city-capture-metadata.js';
const frame=document.querySelector('iframe'),button=document.querySelector('#start'),stop=document.querySelector('#stop'),output=document.querySelector('output');
const nav=document.querySelector('nav'),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const status=text=>output.textContent=text;
const tick=()=>new Promise((resolve,reject)=>{const raf=requestAnimationFrame(t=>{clearTimeout(timer);resolve(t)});const timer=setTimeout(()=>{cancelAnimationFrame(raf);reject(Error('No visible animation frame for 12 seconds'))},12000)});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let cancelled=false,hiddenDuring=false;
stop.onclick=()=>{cancelled=true;stop.disabled=true};
function link(name,data,type='application/json'){
  const a=document.createElement('a');a.download=name;a.textContent='Save '+name;
  a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([JSON.stringify(data)],{type}));nav.append(a);
}
const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function fingerprints(){
  const list=[];
  for(const path of fingerprintPaths){
    const r=await fetch('/'+path.split('/').map(encodeURIComponent).join('/'),{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error('Missing fingerprint input '+path+' ('+r.status+')');
    const bytes=await r.arrayBuffer();list.push({path,bytes:bytes.byteLength,sha256:await hash(bytes),cacheControl:r.headers.get('Cache-Control')});
  }
  return {entries:list,sha256:await hash(new TextEncoder().encode(JSON.stringify(list)))};
}
async function readBytes(path){
  const r=await fetch('/'+path.split('/').map(encodeURIComponent).join('/'),{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw Error('Cannot verify '+path+' ('+r.status+')');return r.arrayBuffer();
}
async function verifyBooking(options,full=false,selection=null){
  const bytes=await readBytes('docs/coordination/field-slots.json');
  const booking=matchBooking(JSON.parse(new TextDecoder().decode(bytes)),options);
  const check={at:new Date().toISOString(),id:booking.id,task:booking.task,holder:booking.holder,profile:booking.profile,channel:booking.channel,
    purpose:booking.purpose,expectedBuild:booking.expectedBuild,ledgerSHA256:await hash(bytes)};
  if(full){
    const manifestBytes=await readBytes(options.manifest),manifest=JSON.parse(new TextDecoder().decode(manifestBytes));
    check.manifestSHA256=await hash(manifestBytes);
    check.clearanceSHA256=await hash(await readBytes(booking.receipt.path));
    if(check.manifestSHA256!==booking.expectedBuild||check.clearanceSHA256!==booking.receipt.sha256)
      throw Error('Active field booking manifest or clearance receipt hash mismatch');
    const body={schema:manifest.schema,createdAt:manifest.createdAt,origin:manifest.origin,entries:manifest.entries,limitation:manifest.limitation};
    if(await hash(new TextEncoder().encode(JSON.stringify(body)))!==manifest.manifestBodySha256||manifest.createdAt>booking.at)
      throw Error('Frozen manifest body seal or date is invalid');
    check.manifestSelection=matchManifestSelection(manifest,location.origin,selection);
  }
  return check;
}
const saveKeyPresent=()=>localStorage.getItem('athens.song.1')!==null;
function resources(game){
  return game.performance.getEntriesByType('resource').map(r=>({url:r.name,status:r.responseStatus??null,
    transferSize:r.transferSize,decodedBodySize:r.decodedBodySize,duration:r.duration,initiator:r.initiatorType}));
}
function viewport(game,engine){
  const rect=frame.getBoundingClientRect(),source=engine.renderer.domElement;
  return {outer:[innerWidth,innerHeight],inner:[game.innerWidth,game.innerHeight],canvas:[source.width,source.height],
    iframe:[rect.width,rect.height],fullyInViewport:rect.left>=0&&rect.top>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight,
    devicePixelRatio:game.devicePixelRatio,internalScale:engine.post?.renderScale??null};
}
const held=game=>!!game.__SONG?.open;
function currentGround(game,walker){const {x,z}=walker.worldPos;return {groundY:walker._groundYAt(x,z),samplerY:walker.getWalkableY(x,z),terrainY:game.__heightAt(x,z)}};
function meshGround(game,engine,walker,route){
  const {x,z}=walker.worldPos,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(x,z);
  const ray=new Raycaster(new Vector3(lx,walker._feetY+6,lz),new Vector3(0,-1,0),0,100);
  // Stairs and shelf overlaps are legitimate alternative surfaces. Preserve
  // each named hit, including absent/batched meshes, and their highest Y.
  const candidates=[...new Set(cycleRoutes().map(r=>r.mesh))].map(name=>{
    const mesh=engine.worldRoot.getObjectByName(name),hit=mesh?ray.intersectObject(mesh,true)[0]:null;
    return {name,y:hit&&Number.isFinite(hit.point.y)?hit.point.y:null,visible:mesh?.visible??null,
      reason:!mesh?'named live mesh missing (possible batching)':hit?null:'no vertical intersection'};
  });
  const specified=candidates.find(c=>c.name===route.mesh),highest=candidates.filter(c=>Number.isFinite(c.y)).sort((a,b)=>b.y-a.y)[0];
  return {name:route.mesh,namedY:specified?.y??null,y:highest?.y??null,highestName:highest?.name??null,candidates};
}
function checkpoint(game,engine,walker,route,label,params){
  if(!engine.post?.presentLast?.())engine.renderFrame(0,null);
  const source=engine.renderer.domElement;
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  return {label,at:new Date().toISOString(),x:walker.worldPos.x,z:walker.worldPos.z,feetY:walker._feetY,
    ...currentGround(game,walker),mesh:meshGround(game,engine,walker,route),yaw:walker.yaw,weather:captureWeather(game,params),
    jpeg:canvas.toDataURL('image/jpeg',.92)};
}
function recordClip(source){
  const mimeType=['video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>globalThis.MediaRecorder?.isTypeSupported(t));
  if(!mimeType||!source.captureStream)throw Error('Game canvas recorder unavailable; use unique round without clip=1');
  const stream=source.captureStream(),recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:14_000_000}),chunks=[];
  const done=new Promise((resolve,reject)=>{
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    recorder.onerror=e=>reject(e.error);recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType}));
  });
  // Avoid unhandled rejection if the encoder fails during movement.
  done.catch(()=>{});
  recorder.start();return {stop:async()=>{let timer;try{if(recorder.state!=='inactive')recorder.stop();
    return await Promise.race([done,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Canvas recorder stop timed out')),12000)})])}
    finally{clearTimeout(timer);stream.getTracks().forEach(t=>t.stop())}}};
}
async function run(options){
  const {route,round,mode}=options,params=new URLSearchParams({weather:options.weather});
  const report={schema:1,diagnostic:true,performanceVerdict:false,options,startedAt:new Date().toISOString(),
    origin:location.origin,userAgent:navigator.userAgent,limitations:[
      'Active booking, expected manifest and clearance bytes are checked against the local journal; operator/profile identity and host availability are not authenticated.',
      'Selected served source and terrain bytes must match frozen manifest before and after. Reconcile every actual resource with the CLI; no full verified build identity.',
      'Continuity here is actual controlled keyboard motion, not the missing city-wide acceptance; instrumentation and optional video invalidate performance comparisons.',
      'Mesh rays are geometric diagnostics, not independent pixel/foot placement, and named meshes may have batched away.',
      'Error listeners after iframe load cannot certify all boot-time console messages. Retain actual browser console.',
      'Fantasy/historical switch is read from the actual iframe URL, not a separate runtime mesh audit. No sound verification, story interaction or permission to close a task.'
    ],errors:[],checkpoints:[],legs:[],bookingChecks:[],complete:false,saveKeyBefore:null,saveKeyAfter:null};
  let game,walker,clip,bookingFailure=null,bookingTimer=null,pendingCheck=null;
  function recordBooking(check){
    const initial=report.bookingChecks[0];
    if(initial&&initial.ledgerSHA256!==check.ledgerSHA256)throw Error('Field reservation ledger changed during this booking');
    report.bookingChecks.push(check);
  }
  const poll=()=>{if(!pendingCheck)pendingCheck=verifyBooking(options).then(recordBooking).catch(e=>{bookingFailure=e.message;report.errors.push({kind:'reservation',message:e.message})}).finally(()=>{pendingCheck=null})};
  try{
    if(document.hidden)throw Error('Open the visible reserved tab before starting');
    report.saveKeyBefore=saveKeyPresent();
    if(report.saveKeyBefore)throw Error('Existing story save detected on this origin. Pick fresh isolated port/profile; do not clear storage.');
    status('Checking current booking and frozen manifest…');recordBooking(await verifyBooking(options,true));
    status('Fingerprinting selected source and terrain…');report.fingerprintBefore=await fingerprints();
    recordBooking(await verifyBooking(options,true,report.fingerprintBefore.entries));
    bookingTimer=setInterval(poll,1500);
    if(cancelled||hiddenDuring)throw Error('Interrupted before boot');
    const load=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Game iframe load timed out')),120000);
      frame.addEventListener('load',()=>{clearTimeout(timer);resolve()},{once:true});
    });
    frame.src=options.gamePath;await load;game=frame.contentWindow;
    game.addEventListener('error',e=>report.errors.push({kind:'error',message:e.message,file:e.filename,line:e.lineno}));
    game.addEventListener('unhandledrejection',e=>report.errors.push({kind:'rejection',message:String(e.reason)}));
    const bootStart=performance.now();
    while(!game.__READY){
      const message=game.document.getElementById('loading-text')?.textContent;
      status(message||'Loading game…');if(message?.startsWith('The city did not load')||performance.now()-bootStart>420000)throw Error(message||'Boot timed out');
      if(cancelled||hiddenDuring||bookingFailure)throw Error(bookingFailure||'Interrupted during boot');await wait(250);
    }
    const engine=game.__ATHENS;walker=game.__WALKER;
    const population=engine.cityStats;
    report.actualMode={people:population.people,animals:population.animals,fantasyClaim:new URL(game.location.href).searchParams.get('fantasy')};
    if(population.people!==(mode==='inhabited')||population.animals!==(mode==='inhabited'))throw Error('Unexpected population');
    if(engine.backendName!=='WebGL 2')throw Error('Unexpected backend '+engine.backendName);
    if(held(game))throw Error('Story modal open');
    if(walker.gamepadConnected||walker._codes?.size||walker.keys.size)throw Error('External controller/keyboard active in this isolated probe');
    recordBooking(await verifyBooking(options,true,report.fingerprintBefore.entries));
    if(bookingFailure)throw Error(bookingFailure);
    report.backend=engine.backendName;
    game.__setHudVisible(false);game.__setLoopPaused(false);
    const [p,q]=route.pts;
    // Only allowed position relocation; every waypoint and the return use the
    // production controller, a visible animation loop and keyboard flags.
    game.__enterWalk(...p,heading(p,q),-.08);
    await wait(500);
    report.startError=Math.hypot(walker.worldPos.x-p[0],walker.worldPos.z-p[1]);
    report.actualHour=engine.dateSpec?.localSolarHour??null;
    if(!Number.isFinite(report.actualHour)||Math.abs(report.actualHour-options.hour)>.01||report.actualMode.fantasyClaim!=='0')throw Error('Requested hour not observed: '+report.actualHour);
    report.weatherStart=requireRequestedWeather(captureWeather(game,params));
    report.viewportStart=viewport(game,engine);
    if(report.viewportStart.canvas[0]!==1440||report.viewportStart.canvas[1]!==810){
      engine.renderer.setPixelRatio(1);engine.renderer.setSize(1440,810);
      report.viewportStart=viewport(game,engine);
    }
    report.checkpoints.push(checkpoint(game,engine,walker,route,'start',params));
    if(!Number.isFinite(report.startError)||report.startError>.35)throw Error('Actual spawn offset '+report.startError.toFixed(3)+' m exceeds diagnostic limit');
    if(options.clip)clip=recordClip(engine.renderer.domElement);
    const live={walker,tick,visible:()=>!document.hidden&&!game.document.hidden&&!hiddenDuring,
      cancelled:()=>cancelled||!!bookingFailure||held(game),sampleGround:w=>currentGround(game,w),sampleGeometry:w=>meshGround(game,engine,w,route),
      maxOffset:Math.max(.23,route.width/2-walker.playerRadius),status};
    const out=await driveFieldLeg({...live,pts:route.pts,phase:'outward'});
    report.legs.push(out);report.checkpoints.push(checkpoint(game,engine,walker,route,'far end or outward stop',params));
    if(out.complete){
      report.turn=await fieldTurn({...live,target:route.pts.at(-2)});
      report.checkpoints.push(checkpoint(game,engine,walker,route,'reverse heading',params));
      if(report.turn.complete){
        const back=await driveFieldLeg({...live,pts:[...route.pts].reverse(),phase:'return'});
        report.legs.push(back);report.checkpoints.push(checkpoint(game,engine,walker,route,'return or stopped',params));
      }
    }
    report.weatherEnd=requireRequestedWeather(captureWeather(game,params));
    report.actualHourEnd=engine.dateSpec?.localSolarHour??null;
    report.actualModeEnd={people:engine.cityStats.people,animals:engine.cityStats.animals,fantasyClaim:new URL(game.location.href).searchParams.get('fantasy')};
    if(!Number.isFinite(report.actualHourEnd)||Math.abs(report.actualHourEnd-options.hour)>.01||report.actualModeEnd.people!==report.actualMode.people||report.actualModeEnd.animals!==report.actualMode.animals||report.actualModeEnd.fantasyClaim!==report.actualMode.fantasyClaim)
      report.errors.push({kind:'mode',message:'Actual mode/hour changed within the diagnostic'});
    report.viewportEnd=viewport(game,engine);
    report.motionReachedBothEnds=report.legs.length===2&&report.legs.every(l=>l.complete)&&report.turn?.complete===true;
    report.motionUnobstructed=report.motionReachedBothEnds&&report.legs.every(l=>!Object.keys(l.contacts).length&&l.airFrames===0)&&report.turn.samples.every(s=>!s.contact&&s.grounded===true);
    report.weatherConverged=[report.weatherStart,report.weatherEnd,...report.checkpoints.map(c=>c.weather)].every(w=>weatherConverged(w));
    report.namedSurfacesCompared=report.legs.length===2&&report.legs.every(l=>l.meshAvailable&&l.meshMaxGap<=.45)&&report.checkpoints.every(c=>Number.isFinite(c.mesh.y)&&Math.abs(c.mesh.y-c.feetY)<=.45);
    report.hiddenDuring=hiddenDuring;
    report.cancelled=cancelled;
    game.__setLoopPaused(true);
  }catch(e){report.errors.push({kind:'probe',message:e.message});}
  finally{
    if(bookingTimer!==null)clearInterval(bookingTimer);if(pendingCheck)await pendingCheck;
    if(walker)['w','alt','arrowleft','arrowright'].forEach(k=>walker.keys.delete(k));
    try{game?.__setLoopPaused?.(true)}catch(e){report.errors.push({kind:'cleanup',message:e.message})}
    if(clip){try{const blob=await clip.stop();if(!blob.size)throw Error('Empty clip');const file='athens-cov-'+round+(blob.type.includes('mp4')?'.mp4':'.webm');
      report.clip={file,bytes:blob.size,sha256:await hash(await blob.arrayBuffer())};link(file,blob)}catch(e){report.errors.push({kind:'clip',message:e.message})}}
    try{if(game?.performance){report.resources=resources(game);report.failedResources=report.resources.filter(r=>r.status>=400);
      report.resourceTimingBufferLimit=2048;report.resourceTimingTruncationSuspected=report.resources.length>=2048;
      const navEntry=game.performance.getEntriesByType('navigation')[0];
      report.navigation=navEntry?{url:navEntry.name,status:navEntry.responseStatus??null,decodedBodySize:navEntry.decodedBodySize}:null;
      report.errors.push(...[...(game.__REVIEW_GPU_ERRORS??[])].map(message=>({kind:'GPU',message})));}}
    catch(e){report.errors.push({kind:'resources',message:e.message})}
    try{report.saveKeyAfter=saveKeyPresent();if(report.saveKeyBefore===false&&report.saveKeyAfter)report.errors.push({kind:'save',message:'Unexpected story save appeared. No storage cleared.'})}
    catch(e){report.errors.push({kind:'storage',message:e.message})}
    try{report.fingerprintAfter=await fingerprints();report.fingerprintStable=report.fingerprintBefore?.sha256===report.fingerprintAfter.sha256;
      if(!report.fingerprintStable)report.errors.push({kind:'fingerprint',message:'Selected served inputs changed or preflight failed'})}
    catch(e){report.errors.push({kind:'fingerprint',message:e.message})}
    try{recordBooking(await verifyBooking(options,true,report.fingerprintAfter?.entries??[]));report.bookingStable=!bookingFailure}
    catch(e){report.bookingStable=false;report.errors.push({kind:'reservation',message:e.message})}
    report.finishedAt=new Date().toISOString();report.hiddenDuring=hiddenDuring;report.cancelled=cancelled;
    report.complete=report.motionReachedBothEnds===true&&!report.hiddenDuring&&!report.cancelled&&report.fingerprintStable&&report.bookingStable&&report.namedSurfacesCompared&&report.motionUnobstructed&&report.weatherConverged&&!report.resourceTimingTruncationSuspected&&report.saveKeyBefore===false&&report.saveKeyAfter===false&&report.errors.length===0&&report.failedResources?.length===0;
    link('athens-cov-'+round+'.json',report);
    report.checkpoints.forEach((c,i)=>{const a=document.createElement('a');a.href=c.jpeg;a.download='athens-cov-'+round+'-view-'+(i+1)+'.jpg';a.textContent='Save '+c.label;nav.append(a)});
    frame.src='about:blank';
    stop.disabled=true;button.disabled=true;
    status(report.complete?'Both ends reached and named mesh samples compared; diagnostic saved. Field/cinema gate still open.':'Partial or failed diagnostic preserved; save the report. No approval.');
  }
}
let options;
try{options=fieldOptions(location.href);status(`${options.route.id} · ${options.route.length.toFixed(2)} m each way · ${options.mode} · ${options.hour}h · ${options.weather} · reservation ${options.reservation}`);button.disabled=false;}
catch(e){status(e.message)}
button.onclick=async()=>{
  button.disabled=true;stop.disabled=false;
  hiddenDuring=document.hidden;
  const markHidden=()=>{if(document.hidden)hiddenDuring=true};
  document.addEventListener('visibilitychange',markHidden);
  try{
    if(!navigator.locks)throw Error('Web Locks unavailable; do not run this probe on an uncoordinated browser');
    await navigator.locks.request('athens-city-review',{ifAvailable:true},async lock=>{
      if(!lock)throw Error('Another review on this browser origin holds the lock');await run(options);
    });
  }catch(e){status(e.message);stop.disabled=true}
  finally{document.removeEventListener('visibilitychange',markHidden)}
};
