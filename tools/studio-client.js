const frame = document.querySelector('iframe');
const label = document.querySelector('output');
const token = location.hash.slice(1);
const channel = new URLSearchParams(location.search).get('channel');
const configUrl = channel && /^[a-z0-9-]{1,24}$/.test(channel)
  ? '/out/athens-review-'+channel+'.json' : '/out/athens-review.json';
const delay = ms => new Promise(r=>setTimeout(r,ms));
const tick = () => new Promise(r=>requestAnimationFrame(r));
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d',{willReadFrequently:true});
const shelf = document.querySelector('nav');
let last, game;
function reset() {
  for(const a of shelf.children)URL.revokeObjectURL(a.href);
  shelf.replaceChildren();
}
async function send(round,id,body) {
  if(!token){
    if(id==='info') {
      const info=JSON.parse(body);
      if (info.frameMs) {
        const rate=(1000/info.frameMs).toFixed(1)+' fps · '+info.frames+' frames · p95 '+info.p95.toFixed(1)+' ms · peak '+info.peak.toFixed(1)+' ms';
        label.textContent+='  ·  '+rate;
        const {move,stream,render,first}=info.cost;
        shelf.lastElementChild.title=rate+' · move '+move+' ms · first callback '+first+' ms · max stream '+stream+' ms · max render '+render+' ms';
      }
      if (info.error)label.textContent=info.error;
    } else {
      const link=document.createElement('a');
      link.href=URL.createObjectURL(body);
      link.download='athens-'+round+'-'+id+'.png';
      link.textContent=id;
      shelf.append(link);
    }
    return;
  }
  const r = await fetch('/review/'+round+'/'+id,{method:'POST',headers:{'X-Review-Key':token},body});
  if(!r.ok) throw Error(id+' could not be saved ('+r.status+')');
}
// Record only the game's rendered canvas. No microphone or desktop audio.
function startClip(source) {
  const stream=source.captureStream(30), chunks=[];
  const mimeType=['video/mp4;codecs=avc1.420028','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  const video=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:14000000});
  video.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const finished=new Promise((resolve,reject)=>{
    video.onstop=()=>resolve(new Blob(chunks,{type:mimeType}));
    video.onerror=e=>reject(e.error);
  });
  video.start();
  return async()=>{
    video.stop();
    try{return await finished}finally{stream.getTracks().forEach(t=>t.stop())}
  };
}
async function review({round,views,hour,movie,refresh=true}) {
  const status = (id,details={}) => {
    label.textContent = 'Athens   ·   '+round+'   /   '+id;
    return send(round,'info',JSON.stringify({id,...details}));
  };
  const start = performance.now();
  await status('Loading',{views});
  const ids=Object.keys(views);
  const people=ids.some(id=>['conversation','portrait','damon','myrto'].includes(id));
  const animals=people||ids.some(id=>['goat','kids','flock','takeoff'].includes(id));
  if (!game?.__READY || refresh || game.__ATHENS.cityStats.people!==people || game.__ATHENS.cityStats.animals!==animals) {
    if(game?.__READY) {
      game.__setLoopPaused(true);
      game.__ATHENS.renderer.dispose();
    }
    frame.style.width=movie?'1440px':'';
    frame.style.height=movie?'810px':'';
    await new Promise(resolve => {
      frame.onload=resolve;
      frame.src='/?'+new URLSearchParams({review:round,people:people?'1':'0',animals:animals?'1':'0'});
    });
    game=frame.contentWindow;
    let line='';
    while(!game.__READY) {
      const message=game.document.getElementById('loading-text')?.textContent;
      if(message && message!==line) {
        line=message;
        await status(line,{elapsed:Math.round(performance.now()-start)});
      }
      if(message?.startsWith('The city did not load') || performance.now()-start>420000) throw Error(line || 'Scene failed to load');
      await delay(300);
    }
  }
  const engine=game.__ATHENS;
  if(movie){
    engine.renderer.setPixelRatio(1);
    engine.renderer.setSize(1440,810);
  }
  const source=engine.renderer.domElement;
  await status(engine.backendName,{boot:game.__BOOT_TIMINGS,width:source.width,height:source.height});
  game.__setLoopPaused(false);
  game.__setHudVisible(false);
  frame.style.pointerEvents='none';
  if(Number.isFinite(hour))game.__setHour(hour);
  for(const [id,pose] of Object.entries(views)) {
    await status('Moving to '+id);
    const t=performance.now();
    // Track the move and the first callback separately. The interval sample
    // starts only after the first callback, so it can miss a long initial cut.
    const cost={render:0,stream:0};
    const track=(owner,method,key)=>{
      const original=owner[method];
      const own=Object.hasOwn(owner,method);
      owner[method]=function(...args){
        const start=performance.now();
        try{return original.apply(this,args)}
        finally{cost[key]=Math.max(cost[key],Math.round(performance.now()-start))}
      };
      return ()=>{if(own)owner[method]=original;else delete owner[method]};
    };
    const restoreRender=track(engine,'renderFrame','render');
    const restoreStream=track(game.__STREAMER,'update','stream');
    const closeup=id==='hydria' || id==='conversation';
    const times=[];
    let finish;
    try {
      game.__enterWalk(...pose);
      cost.move=Math.round(performance.now()-t);
      const first=await tick();
      cost.first=Math.round(performance.now()-t);
      if(closeup) {
        if(!game.__SONG.talk() || (id==='hydria' ? !game.__SONG.inspecting : game.__SONG.actor?.id!=='damon')) {
          game.__SONG.close();
          throw Error('Unavailable close-up: '+id);
        }
      }
      finish=!token && id===movie ? startClip(source) : null;
      times.push(closeup?await tick():first);
      while(times.length<21 || times.at(-1)-times[0]<3500) times.push(await tick());
    } finally {
      restoreRender();
      restoreStream();
    }
    const intervals=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);
    const frames=intervals.length;
    canvas.width=source.width;canvas.height=source.height;
    engine.renderFrame(0,null);
    ctx.drawImage(source,0,0);
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(finish) {
      await status('Recording '+id);
      while(performance.now()-t<9100)await tick();
      const blob=await finish();
      if (!blob.size) throw Error('Empty movie');
      const a=document.createElement('a');
      a.download='athens-'+round+'-'+id+(blob.type.startsWith('video/mp4')?'.mp4':'.webm');
      a.textContent='motion';
      a.href=URL.createObjectURL(blob);
      shelf.append(a);
    }
    if(closeup)game.__SONG.close();
    if(!png) throw Error('Empty frame');
    await send(round,id,png);
    await status('Saved '+id,{pose,position:game.__WALKER.worldPos.toArray(),elapsed:Math.round(performance.now()-t),
      frames,cost,frameMs:(times.at(-1)-times[0])/frames,p95:intervals[Math.ceil(.95*frames)-1],peak:intervals.at(-1),
      last20FrameMs:(times.at(-1)-times.at(-21))/20});
  }
  game.__setLoopPaused(true);
  await status('Complete. Waiting for the next update.',{total:performance.now()-start});
}
while(true) {
  try {
    const config=await fetch(configUrl,{cache:'no-store'});
    if(config.ok) {
      const next=await config.json();
      if(next.round!==last && /^[a-z0-9-]{1,40}$/.test(next.round)) {
        last=next.round;
        reset();
        if(next.play) {
          if (!game?.__READY) { location.replace('/'); break; }
          frame.style.pointerEvents='';
          frame.style.width=frame.style.height='';
          game?.__setHudVisible(true);
          game?.__setLoopPaused(false);
          label.hidden=true;
          frame.focus();
          break;
        }
        await review(next);
      }
    } else if (!last) {
      label.textContent='Waiting for a review. Run node tools/round.mjs market opening street jar';
    }
  }catch(e){
    label.textContent='Review paused. '+e.message;
    if(last)await send(last,'info',JSON.stringify({error:e.message})).catch(()=>{});
  }
  await delay(1800);
}
