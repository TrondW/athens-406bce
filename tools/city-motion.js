// An optional second walk, outside the performance sample. Only the game
// canvas and its own Web Audio graph. No microphone or system loopback.
async function gameAudio(game,status){
  if(game.__AUDIO.initialized)throw Error('Use a fresh review for audio');
  const start=document.createElement('button');
  start.textContent='Record with game audio';
  game.__setLoopPaused(true);
  document.querySelector('header').append(start);
  status('Timed pass complete · ready to record');
  try{
    return await new Promise((resolve,reject)=>{
      start.onclick=async()=>{
        start.disabled=true;
        let ctx;
        try{
          ctx=new AudioContext();
          const out=ctx.createMediaStreamDestination();
          game.__AUDIO._initGraph(out);
          if(!game.__AUDIO.initialized)throw Error('Game audio unavailable');
          await ctx.resume();
          resolve(out);
        }catch(error){await ctx?.close();reject(error)}
      };
    });
  }finally{
    start.remove();
    game.__setLoopPaused(false);
  }
}

// Canvas capture can start much later than Web Audio when the tab is
// restored. Wait for the first actual video frame before starting both.
async function primeVideo(stream) {
  const preview=document.createElement('video');
  preview.muted=true;
  preview.playsInline=true;
  preview.srcObject=stream;
  let timer;
  try {
    const ready=new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Game canvas did not deliver video')),12000);
      if(preview.requestVideoFrameCallback)preview.requestVideoFrameCallback(resolve);
      else preview.onloadeddata=resolve;
    });
    await Promise.all([ready,preview.play()]);
  } finally {
    clearTimeout(timer);
    preview.pause();
    preview.srcObject=null;
  }
}

export async function recordWalk(source,walk,game,tick,status,name,sound=false) {
  const formats=sound?
    ['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm']:
    ['video/mp4;codecs=avc1.42001f','video/webm;codecs=vp9','video/webm'];
  const mimeType=formats.find(type=>MediaRecorder.isTypeSupported(type));
  if(!mimeType||!source.captureStream)throw Error('Canvas recorder unavailable');
  const output=sound?await gameAudio(game,status):null;
  let stream;
  let interrupted=document.hidden;
  const hidden=()=>{interrupted||=document.hidden};
  document.addEventListener('visibilitychange',hidden);
  try {
    // Follow delivered frames instead of imposing a second 30 Hz timer.
    stream=source.captureStream();
    if(output){
      status('Checking the game video stream');
      await primeVideo(stream);
      stream.addTrack(output.stream.getAudioTracks()[0]);
      await tick();
    }
    const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:14_000_000,audioBitsPerSecond:160_000});
    const chunks=[];
    const done=new Promise((resolve,reject)=>{
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
      recorder.onerror=e=>reject(e.error);
      recorder.onstop=resolve;
    });
    let started=false,visit;
    try {
      visit=await walk(game,tick,stage=>{
        if(!started){recorder.start();started=true}
        status('Recording · '+stage);
      },true);
    } finally {
      if(recorder.state!=='inactive')recorder.stop();
    }
    if(!started)throw Error('No walk recorded');
    await done;
    if(interrupted || Object.values(visit).some(section=>section?.inputLost))
      throw Error('Recording interrupted · timed results still available');
    const file=new Blob(chunks,{type:mimeType});
    if(!file.size)throw Error('Empty motion study');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='athens-'+name+(mimeType.startsWith('video/mp4')?'.mp4':'.webm');
    link.textContent='Save walk';
    document.querySelector('header').append(link);
  } finally {
    document.removeEventListener('visibilitychange',hidden);
    for(const track of stream?.getTracks()??[])track.stop();
    if(output)await output.context.close();
  }
}
