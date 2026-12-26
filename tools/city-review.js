import {openCheckpoints,reusable} from './city-checkpoints.js';
import {forwardReviewWeather,captureWeather,captureBuild,requireRequestedWeather,canResumeCapture} from './city-capture-metadata.js';
import {watchCart} from './cart-passage.js';
import { walkToMarket,walkToMyrto,ascendParthenon,visitEast } from './market-walk.js';
import { profileFrame,stageTimes } from './city-profile.js';
import { stillCamera } from './market-camera.js';
import { reviewRoute,roomCamera } from './city-scenes.mjs';

const frame=document.querySelector('iframe'), label=document.querySelector('output');
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
const download=document.querySelector('a'), nav=document.querySelector('nav');
const params=new URLSearchParams(location.search);
const scout=params.get('scout')==='1';
const {first,route,people,animals}=reviewRoute(params);
let scene=route[0];
const round=params.get('round') || 'baseline';
const hours=params.has('series')?params.get('series').split(',').map(Number):
  [params.has('hour') ? Number(params.get('hour')) : null];
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const reports=[],errors=[];
const status=text=>label.textContent=(route.length>1?(route.indexOf(scene)+1)+' of '+route.length+' · ':'')+scene.title+'   /   '+round+'   /   '+text;

function addStill(scene,photo){
  const button=document.createElement('button');
  button.textContent=(route.length>1?scene.title+' / ':'')+(hours.length>1?photo.hour+' / ':'')+
    (photo.subject||photo.id)+' · '+(photo.fps?photo.fps.toFixed(1)+' fps':'reference');
  button.onclick=()=>{const image=new Image();image.onload=()=>ctx.drawImage(image,0,0);image.src=photo.data;};
  nav.append(button);
}

async function foreground(){
  while(document.hidden){
    status('Waiting for a visible tab');
    await new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true}));
  }
}

async function run(){
  if(!/^[a-z0-9-]{1,38}$/.test(round)) throw Error('Invalid round');
  if(hours.length>5 || hours.some(h=>h!==null&&!(h>=0&&h<24)))throw Error('Invalid solar hour');
  if(hours.length>1 && round.length>36)throw Error('Series name too long');
  if(route.length>1&&(hours.length>1||params.has('motion')))throw Error('Use one lighting pass for a survey');
  if(scout&&params.has('motion'))throw Error('Scout captures stills only');
  const start=performance.now();
  const opts=new URLSearchParams({review:'city-'+round});
  for(const flag of ['precompile','async','fantasy','profile']){
    if(params.has(flag))opts.set(flag,params.get(flag)==='1'?'1':'0');
  }
  for(const flag of ['renderer','hdr','gi','horizon','talus','post','debris','quality','taa','ssao','contact','shafts','bloom','adaptive','distortion','air','contrast','clouds','cascade','dynamic']){
    if(params.has(flag))opts.set(flag,params.get(flag));
  }
  forwardReviewWeather(params,opts);
  if(first==='parthenon')opts.set('start','parthenon');
  // The copyist exercise explicitly measures conversation and eye contact.
  if(people)opts.set('people','1');
  opts.set('animals',animals?'1':'0');
  if(params.get('gait')==='1')opts.set('gait','1');
  frame.src='/?'+opts;
  await new Promise(resolve=>frame.onload=resolve);
  const game=frame.contentWindow;
  const issue=message=>{
    errors.push(message);
    const note=document.createElement('span');
    note.textContent=scene.id+' · '+message;
    nav.append(note);
  };
  game.addEventListener('error',e=>issue((e.message || 'Page error')+' at '+e.filename+':'+e.lineno));
  game.addEventListener('unhandledrejection',e=>issue(String(e.reason)));
  while(!game.__READY) {
    const message=game.document.getElementById('loading-text')?.textContent;
    status(message || 'Loading');
    if(message?.startsWith('The city did not load') || performance.now()-start>420000) throw Error(message);
    await new Promise(r=>setTimeout(r,250));
  }
  const engine=game.__ATHENS, source=engine.renderer.domElement;
  requireRequestedWeather(captureWeather(game,params));
  if(engine.cityStats.people!==people||engine.cityStats.animals!==animals)
    throw Error('Unexpected population settings');
  if(!animals){
    const live=/^(?:animals:|athens-living-traffic-and-fauna|athens-living:soaring-mediterranean-birds|Market:goat)/;
    engine.worldRoot.traverse(o=>{
      if(live.test(o.name))throw Error('Unexpected animal object '+o.name);
    });
  }
  game.__setHudVisible(false);
  engine.renderer.setPixelRatio(1);
  engine.renderer.setSize(canvas.width,canvas.height);
  const survey=route.length>1;
  const bootErrors=errors.slice(),skipped=[];
  const filename=scout?'scout':survey?'survey':scene.id;
  if(scout)download.textContent='Save visual survey';
  // Store completed locations as independent records. A failed or
  // interrupted camera never qualifies the remaining part of the route.
  function saveRecords(){
    if(!reports.length)return;
    const records=reports.length===1?reports[0]:reports;
    if(download.href.startsWith('blob:'))URL.revokeObjectURL(download.href);
    download.href=URL.createObjectURL(new Blob([JSON.stringify(records)],{type:'application/json'}));
    download.download='athens-'+filename+'-'+round+'.json';
    download.hidden=false;
  }
  let checkpoints;
  const unavailable=error=>{
    checkpoints?.close();checkpoints=null;
    const note=document.createElement('span');
    note.textContent='Browser storage unavailable · save this survey before closing';
    nav.append(note);console.warn('Survey storage',error.message);
  };
  const context=()=>({...captureBuild(params),weather:captureWeather(game,params)});
  if(canResumeCapture(context())){
    try{checkpoints=await openCheckpoints(params,route)}catch(error){unavailable(error)}
  }else if(params.get('resume')==='1'){
    const note=document.createElement('span');
    note.textContent='Controlled capture cannot resume without a verified build and weather state · save with a unique round';
    nav.append(note);
  }
  try {
    for(const stop of route){
      scene=stop;
      if(checkpoints){
        const saved=await checkpoints.get(scene.id).catch(unavailable);
        const current=context();
        if(reusable(saved,scene,round,people,engine.backendName,animals,scout,current)){
          // Retain the original measurements including any performance flags.
          reports.push(saved);
          const note=document.createElement('span');
          note.textContent='Restored '+scene.title+' · '+new Date(saved.date).toLocaleString();
          nav.append(note);
          for(const photo of saved.frames)addStill(scene,photo);
          continue;
        }
      }
      const room=scene.views[0].room;
      const firstError=errors.length;
      try{
        for(const [i,clock] of hours.entries()){
          const name=hours.length===1?round:round+'-'+(i+1);
          const interrupted=[];
          let report;
          for(;;){
            if(params.get('retryHidden')==='1')await foreground();
            report={scene:scene.id,round:name,frames:[],errors};
            if(scout)report.scout=true;
            await capture(game,engine,source,report,clock);
            // Only a visibility interruption can cause a retry. Preserve
            // the original timings. A retry is never a cold measurement.
            if(report.visible||params.get('retryHidden')!=='1'||interrupted.length===2)break;
            interrupted.push({...report,errors:errors.slice(),frames:report.frames.map(({data,...pose})=>pose)});
            const note=document.createElement('span');
            note.textContent='Interrupted · repeating '+name;
            nav.append(note);
          }
          if(interrupted.length)report.interrupted=interrupted;
          if(survey)report.errors=bootErrors.concat(errors.slice(firstError));
          reports.push(report);
          if(checkpoints)await checkpoints.save(report).catch(unavailable);
          // Downloadable checkpoints let the earlier locations be inspected
          // while a long survey proceeds, without rebuilding the full JSON.
          if(survey&&params.get('checkpoints')==='1'&&reports.length%8===0){
            const link=document.createElement('a');
            const subset=reports.slice(-8);
            link.textContent='Save locations '+(reports.length-7)+'–'+reports.length;
            link.download='athens-survey-'+round+'-to-'+reports.length+'.json';
            link.href=URL.createObjectURL(new Blob([JSON.stringify(subset)],{type:'application/json'}));
            download.after(link);
          }
        }
      }catch(error){
        if(!survey)throw error;
        skipped.push(scene.id);
        const note=document.createElement('span');
        note.textContent=scene.title+' · retry required · '+error.message;
        nav.append(note);
        console.error(scene.id,error);
        game.__SONG?.close?.();
        game.__setLoopPaused(false);
      }finally{
        if(room)game.__INTERIORS.setDoorOpen(room,false,true);
      }
    }
  }finally{checkpoints?.close();saveRecords()}
  const walk=scene.id==='parthenon'?(params.get('film')==='east'?visitEast:ascendParthenon):people&&scene.id==='copyist'?walkToMyrto:scene.id==='market'?walkToMarket:null;
  if(walk&&params.get('motion')==='1'){
    const {recordWalk}=await import('./city-motion.js');
    await recordWalk(source,walk,game,tick,status,scene.id+'-'+round,params.get('sound')==='1');
  }
  game.__setLoopPaused(true);
  // Release the city's GPU resources after the last movie is encoded.
  // The report, stills and movie download all belong to this parent.
  const backend=engine.backendName;
  if(typeof engine.dispose==='function')engine.dispose();
  else engine.renderer.dispose();
  if(engine.renderer.isWebGLRenderer)engine.renderer.forceContextLoss();
  frame.remove();
  canvas.style.display='block';
  if(nav.querySelector('button'))nav.querySelector('button').click();
  status(backend+' · '+reports.reduce((n,r)=>n+r.frames.length,0)+' frames · '+errors.length+' captured errors'+(skipped.length?' · retry '+skipped.join(', '):''));
}

async function capture(game,engine,source,report,clock){
  report.backend=engine.backendName;
  Object.assign(report,captureBuild(params));
  report.weather=captureWeather(game,params);
  report.dynamic=!!engine.post?.settings?.dynamic;
  report.timings=game.__BOOT_TIMINGS;
  report.width=source.width; report.height=source.height;
  report.date=new Date().toISOString();
  report.title=scene.title;
  report.people=engine.cityStats.people;
  report.animals=engine.cityStats.animals;
  if(!people&&scene.id==='copyist')report.architectureOnly=true;
  report.citizens=engine.cityStats.citizenCount;
  if(scene.id==='parthenon')report.film=params.get('film')==='east'?'east':'west';
  report.visible=document.visibilityState==='visible';
  if(report.width!==1440 || report.height!==810) throw Error('Unexpected render resolution');
  const hidden=()=>{if(document.hidden)report.visible=false};
  document.addEventListener('visibilitychange',hidden);
  try{
    await captureViews(game,engine,source,report,clock);
  }finally{
    report.weatherEnd=captureWeather(game,params);
    if([report.weather,...report.frames.map(f=>f.weather),report.weatherEnd].some(w=>
      w.requested!==null&&w.requested!==w.mode))
      errors.push('Requested weather changed during capture');
    document.removeEventListener('visibilitychange',hidden);
  }
}

async function captureViews(game,engine,source,report,clock){
  const views=scene.views;
  for(const v of views){
    status('Framing '+v.id);
    let began=performance.now();
    const hour=clock??v.hour;
    game.__setHour(hour);
    if(v.room){
      const entry=game.__openInterior(v.room);
      if(!entry)throw Error('Missing interior '+v.room);
      await game.__INTERIORS.waitForAssets();
      game.__enterWalk(...roomCamera(entry,v.id));
    }else if(v.walk){
      game.__enterWalk(...v.walk);
      if(v.id==='hydria'||(people&&v.id==='conversation')){
        await tick();
        if(!game.__SONG.talk() || !(v.id==='hydria'?game.__SONG.inspecting:game.__SONG.actor?.id==='damon'))
          throw Error('Could not open '+v.id);
      }
    }else{
      const at=([x,z],dy)=>[x,game.__heightAt(x,z)+dy,z];
      game.__setCamera(at(v.posXZ,v.dy),at(v.targetXZ,v.tdy),v.fov);
    }
    let passage;
    if(animals&&v.id==='v070'&&params.get('cart')==='1'){
      passage=await watchCart(engine,v,tick,status);
      began=performance.now();
      status('Framing the Acharnian cart');
    }
    const warm=await tick();
    // A cold shader or streaming pause may precede the steady sample.
    // Record both the time to the next animation tick and the largest
    // gap while settling. Include callbacks after the camera change.
    let last=warm,settlePeak=0,settled=0;
    // Scouts have a minimum temporal history and time for the inspection
    // animation, but never provide a benchmark or a traversal result.
    while(scout?(settled<12||last-warm<(v.id==='hydria'?1200:350)):last-warm<1250){
      const current=await tick();
      settled++;
      settlePeak=Math.max(settlePeak,current-last);
      last=current;
    }
    if(!scout)status('Measuring '+v.id);
    // Separate CPU-side simulation and command submission from display
    // intervals. This includes driver stalls and is not a GPU timestamp.
    const cpu=[],stalls=[];
    const timed=!scout&&params.has('profile') && v.id!=='study';
    const stages=timed&&engine.stats?.stages?stageTimes():null;
    const draw=engine.renderFrame;
    const own=Object.hasOwn(engine,'renderFrame');
    const times=[await tick()];
    if(timed)engine.renderFrame=function(...args){
      const start=performance.now();
      const result=draw.apply(this,args);
      const ms=performance.now()-start;
      cpu.push(ms);
      stages?.sample(this.stats.stages);
      if(ms>50 && this.stats?.stages)stalls.push({ms,...this.stats.stages});
      return result;
    };
    try{
      while(!scout&&times.at(-1)-times[0]<2000) times.push(await tick());
    }finally{
      if(timed){
        if(own)engine.renderFrame=draw;
        else delete engine.renderFrame;
      }
    }
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    const fps=scout?null:gaps.length*1000/(times.at(-1)-times[0]);
    const p95=gaps[Math.ceil(gaps.length*.95)-1];
    const camera=engine.camera;
    if(v.id==='study'){
      // Same optical centre and horizontal field as pipeline/market_study.py.
      game.__setLoopPaused(true);
      await tick();
      const origin=game.__SONG.jar.position.clone().add(engine.worldRoot.position);
      const {eye,target,lens,sensor}=stillCamera;
      camera.position.fromArray(eye).add(origin);
      camera.lookAt(origin.clone().add(camera.position.clone().fromArray(target)));
      camera.fov=360/Math.PI*Math.atan(sensor/(2*lens*camera.aspect));
      camera.updateProjectionMatrix();
      for(let i=0;i<4;i++){
        engine.renderFrame(0,null);
        await tick();
      }
    }
    if(!engine.post?.presentLast?.())engine.renderFrame(0,null);
    ctx.drawImage(source,0,0);
    const data=canvas.toDataURL('image/jpeg',.96);
    const photo={id:v.id,hour,firstTick:Math.max(0,warm-began),settlePeak,sun:engine.skyState.sun.dir,fps:v.id==='study'?null:fps,p95:v.id==='study'?null:p95,
      worst:v.id==='study'?null:gaps.at(-1),frames:gaps.length,ms:times.at(-1)-times[0],fov:camera.fov,
      eye:camera.position.clone().sub(engine.worldRoot.position).toArray(),
      direction:camera.quaternion.toArray(),post:!!engine.post?.enabled&&!engine.post.failed,data};
    if(v.id==='study'){
      photo.origin=game.__SONG.jar.position.toArray();
      photo.supports=game.__MARKET_LEVELS;
    }
    if(people&&scene.id==='copyist'&&['conversation','portrait','damon','myrto'].includes(v.id)){
      const actor=game.__SONG.residents.get(v.id==='myrto'?'myrto':'damon');
      const {id,x,y,z,yaw,scale,lookYaw,lookPitch,phase}=actor;
      photo.actor={id,x,y,z,yaw,scale,lookYaw,lookPitch,phase};
      photo.origin=game.__SONG.jar.position.toArray();
    }
    photo.renderScale=engine.post?.renderScale??1;
    photo.weather=captureWeather(game,params);
    if(scout)Object.assign(photo,{p95:null,worst:null,settled});
    if(!scout&&params.has('profile')){
      photo.work=profileFrame(engine);
      if(engine.post?.surveyDepth)photo.depth=engine.post.surveyDepth();
      if(engine.stats?.visibility)photo.work.terrain={...engine.stats.visibility};
    }
    if(cpu.length){
      cpu.sort((a,b)=>a-b);
      photo.submission={frames:cpu.length,median:cpu[Math.floor(cpu.length/2)],
        p95:cpu[Math.ceil(cpu.length*.95)-1],worst:cpu.at(-1)};
      if(stages)photo.submission.stages=stages.summary();
      if(stalls.length)photo.submission.stalls=stalls;
    }
    if(passage)photo.cart={...passage.arrival,end:passage.location()};
    if(v.subject)photo.subject=v.subject;
    report.frames.push(photo);
    if(v.id==='study') game.__setLoopPaused(false);
    if(v.id==='hydria'||(people&&v.id==='conversation')) game.__SONG.close();
    addStill(scene,photo);
  }
  if (!scout&&people&&scene.id==='copyist') {
    report.visit=await walkToMyrto(game,tick,status);
    const summary=document.createElement('span');
    const {damon,myrto,outbound,inbound,passed}=report.visit;
    const conversations=[damon,myrto].every(t=>t.found&&t.focused&&t.restored);
    summary.textContent=(conversations?'Both conversations passed':'Check conversations')+
      ' · '+(passed?'walk passed':'check walk')+' · '+outbound.fps.toFixed(1)+' / '+inbound.fps.toFixed(1)+' fps';
    nav.append(summary);
  }
  if (!scout&&scene.id==='parthenon'){
    report.ascent=await ascendParthenon(game,tick,status);
    const {passed,climb,rise}=report.ascent;
    const line=document.createElement('span');
    line.textContent='West climb '+(passed?'passed':'needs review')+' · '+rise.toFixed(2)+' m up · '+climb.fps.toFixed(1)+' fps';
    nav.append(line);
    report.east=await visitEast(game,tick,status);
    const east=document.createElement('span');
    const {inward,outward}=report.east;
    east.textContent='East chamber '+(report.east.passed?'passed':'needs review')+
      ' · '+inward.fps.toFixed(1)+' / '+outward.fps.toFixed(1)+' fps';
    nav.append(east);
  }
  if (!scout&&scene.id==='market') {
    report.walk=await walkToMarket(game,tick,status);
    const {passed,approach,retreat}=report.walk;
    const summary=document.createElement('span');
    summary.textContent='Walk '+(passed?'passed':'needs review')+' · '+approach.fps.toFixed(1)+' / '+retreat.fps.toFixed(1)+' fps';
    nav.append(summary);
  }
  for(const issue of game.__REVIEW_GPU_ERRORS||[]){
    if(!errors.includes(issue))errors.push(issue);
  }
  report.visible=report.visible&&document.visibilityState==='visible';
  const resources=game.performance.getEntriesByType('resource');
  // Track which maps actually reached the browser, including requests
  // served from cache. Encoded length does not measure GPU residency.
  if(params.has('profile')){
    report.surfaceMaps=resources.flatMap(({name})=>{
      const match=name.match(/\/external_assets\/pbr\/([a-z0-9_]+\/(?:diff|arm|nor_gl)\.jpg)$/);
      return match?[match[1]]:[];
    }).sort();
  }
  if(!report.people){
    const scans=resources.filter(r=>r.name.includes('/scans/citizens/'));
    const bronze=/\/scans\/citizens\/citizen_(?:hoplite|seated_hestia)\.glb\?cast=bronze$/;
    report.votives=scans.filter(r=>bronze.test(r.name)).map(r=>r.name);
    const loads=scans.filter(r=>!bronze.test(r.name));
    if(loads.length||report.citizens||game.__SONG.residents.size)
      errors.push('Unexpected people in architecture pass '+loads.map(r=>r.name).join(', '));
  }
  if(!report.animals&&resources.some(r=>/\/(?:models\/animals\/|market\/kid\.glb|data\/rock-dove\.bin)/.test(r.name)))
    errors.push('Unexpected animal assets in architecture pass');
  report.failedResources=resources
    .filter(r=>r.responseStatus>=400).map(r=>[r.responseStatus,r.name]);
}
// Multiple review windows on the same origin otherwise benchmark one
// another's GPU traffic. Only serialize captures, never ordinary gameplay.
async function captureAlone(){
  if(!navigator.locks)return run();
  status('Waiting for the previous city capture to finish');
  await navigator.locks.request('athens-city-review',run);
}
captureAlone().catch(error=>{frame.contentWindow?.__setLoopPaused?.(true);status(error.message);console.error(error);});
