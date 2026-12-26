// Local diagnostic. The ordinary city runs in the frame, with the same
// browser lock as city-review. No studio uploads or shared scene records.
const params=new URLSearchParams(location.search);
const round=params.get('round')||'fire-study', living=params.has('living');
if(!/^[a-z0-9-]+$/.test(round))throw Error('Invalid study name');
const visits=[
  ['summit',15,13.6,-47.18,.423,.052],
  ['blue',19.25,10.82,-48.5,-1.10,.08],
  ['incense',15,14.13,-53.18,1.20,.17],
  ['temple',14,-1.1795,3.0087,1.79664,.085],
  ['altar',17.8,16.27,-56.99,1.46,.23],
  ['terrace',17.8,16.75,-55.85,1.36,-.265],
  ['heph',15,-435.10,-458.6,1.35,.17],
  ['torch',19,-160.85,-878.13,-2.82,.3],
  ['pot',18.9,-1034.7,-189.28,.082,-.46],
  ['roof',15,276.9,-153.68,.04,.63],
  ['shrine',18.3,108.64,153.81,.73,.024],
  ['kilns',16,292.2,-184.4,.03,.47],
  ['theatre',18.6,69.15,148.56,.51,.084],
  ['oven',14,217.4,45.8,.56,.22],
  ['lamp',19,212.85,4.44,1.72,-.59],
  ['stew',15,215.31,5.04,2.01,-.65],
  ['kiln',16,285,-127,0,.34],
  ['bronze',18.7,225.82,47.87,-1.42,.68],
  ['cense',15,-367.8,-468.95,0,.155],
  ['scent',16,83.50,145.3,0,.16],
  ['ashes',15,11.26,-56.1,.72,-.12],
  ['camp',18.5,-1033.41,-190.4,.57,-.53],
];
const output=document.querySelector('output'),frame=document.querySelector('iframe');
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function save(id,blob,ext){
  const a=document.createElement('a');
  a.download='athens-'+round+'-'+id+'.'+ext;
  a.textContent=id;
  a.href=URL.createObjectURL(blob);
  document.querySelector('span').append(a);
}
// Separate replay evidence. Never use frames from an encoder-on walk for
// frame budget numbers. Capture the real canvas, without filters or edits.
async function replay(game,source,id,pose){
  game.__enterWalk(...pose);
  await pause(550);
  const stream=source.captureStream(30);
  const chunks=[];
  const writer=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8500000});
  const complete=new Promise(resolve=>writer.onstop=resolve);
  writer.ondataavailable=e=>chunks.push(e.data);
  try{
    writer.start();
    await pause(1300);
    await walk(game,3300,590);
    writer.stop();
    await complete;
    save(id+'-motion',new Blob(chunks,{type:writer.mimeType}),'webm');
  }finally{
    for(const track of stream.getTracks())track.stop();
  }
}
async function walk(game,ms,stride=680){
  const walker=game.__WALKER, rows=[];
  const start=await tick();
  walker.keys.add('alt');
  try{
    for(let t=start; ;t=await tick()){
      walker.keys.delete('d'); walker.keys.delete('a');
      if(t-start<stride)walker.keys.add('d');
      else if(t-start<2*stride)walker.keys.add('a');
      const {x,y,z}=walker.worldPos;
      rows.push({ms:t-start,x,y,z,scale:game.__ATHENS.post?.renderScale??1,
        feet:walker._feetY,ground:walker._isGrounded,hit:walker.lastCollision?.hitTag??null});
      if(t-start>=ms&&rows.length>=21)break;
    }
  }finally{
    for(const k of ['alt','a','d'])walker.keys.delete(k);
  }
  const dt=rows.slice(1).map((v,i)=>v.ms-rows[i].ms).sort((a,b)=>a-b);
  const p95=dt[Math.ceil(dt.length*.95)-1];
  return {fps:dt.length*1000/rows.at(-1).ms,p95,peak:dt.at(-1),over100:dt.filter(v=>v>100).length,
    air:rows.filter(v=>!v.ground).length,
    metres:rows.slice(1).reduce((n,v,i)=>n+Math.hypot(v.x-rows[i].x,v.z-rows[i].z),0),rows};
}
// Architecture-only cost control. Mask only the volume draws and restore
// the exact layer assignment even if capture fails. This control has no
// bearing on scene acceptance or normal field timing.
async function isolate(game,pose,id,canvas){
  const engine=game.__ATHENS, sources=new Map(),runs=[];
  engine.scene.traverse(mesh=>{
    if(mesh.geometry?.attributes.fireSeat)sources.set(mesh,mesh.layers.mask);
  });
  if(!sources.size)throw Error('No fire volumes found');
  try{
    for(const fire of [false,true]){
      for(const [mesh,mask] of sources)mesh.layers.mask=fire?mask:0;
      game.__enterWalk(...pose);
      await pause(750);
      await tick();
      engine.renderFrame(0,null);
      canvas.getContext('2d').drawImage(engine.renderer.domElement,0,0);
      save(id+(fire?'-on':'-off'),await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'png');
      const result=await walk(game,2600,620);
      const unchanged=[...sources].every(([mesh,mask])=>mesh.layers.mask===(fire?mask:0));
      runs.push({fire,batches:sources.size,unchanged,...result});
    }
  }finally{
    for(const [mesh,mask] of sources)mesh.layers.mask=mask;
  }
  return runs;
}
// Record actual world-space batches, including unnamed and merged meshes.
function inventory(engine){
  const result=[];
  engine.scene.traverse(mesh=>{
    const m=mesh.material;
    if(!mesh.geometry||!m||!/brazier|incense|hearth|wick|flame|smoke|ember|fire|lamp/i.test(mesh.name+' '+m.name))return;
    const g=mesh.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    const box=g.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    const sites=[];
    for(let i=0;mesh.isInstancedMesh&&i<Math.min(8,mesh.count);i++){
      const local=mesh.matrixWorld.clone();
      mesh.getMatrixAt(i,local);
      sites.push(g.boundingBox.getCenter(box.min.clone()).applyMatrix4(local).applyMatrix4(mesh.matrixWorld).toArray());
    }
    result.push({name:mesh.name,material:m.name,vertices:g.attributes.position.count,box,sites});
  });
  return result;
}

async function run(lock){
  if(!lock)throw Error('Another field capture is in progress');
  const mode=living?'1':'0';
  frame.src='/?'+new URLSearchParams({review:'olea-'+round,people:mode,animals:mode,sound:'0'});
  const start=performance.now(),game=frame.contentWindow;
  try{
    while(!game.__READY){
      await pause(300);
      const msg=game.document.getElementById('loading-text')?.textContent||'Loading Athens';
      output.value=msg;
      if(msg.startsWith('The city did not load')||performance.now()-start>420000)throw Error(msg);
    }
    const engine=game.__ATHENS, renderer=engine.renderer;
    renderer.setPixelRatio(1);renderer.setSize(1440,810);
    game.__setLoopPaused(false);game.__setHudVisible(false);
    const canvas=document.createElement('canvas');
    canvas.width=1440;canvas.height=810;
    const ctx=canvas.getContext('2d');
    const record={round,at:new Date().toISOString(),backend:engine.backendName,city:engine.cityStats,
      boot:performance.now()-start,views:[]};
    if(record.city.people!==living||record.city.animals!==living)throw Error('Population mismatch');
    for(const [id,hour,...pose] of visits){
      if(params.has('only')&&!params.get('only').split(',').includes(id))continue;
      output.value='Approaching '+id;
      const t=performance.now();
      game.__setHour(hour);
      game.__enterWalk(...pose);
      await tick();
      const cut=performance.now()-t;
      await pause(950);
      await tick();
      engine.renderFrame(0,null);
      const source=renderer.domElement;
      if(source.width!==1440||source.height!==810)throw Error('Resolution changed');
      ctx.drawImage(source,0,0);
      const view={id,hour:engine.getHour(),pose,cut,eye:game.__WALKER.worldPos.toArray(),
        visible:document.visibilityState,scale:engine.post?.renderScale??1};
      save(id,await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'png');
      output.value='Walking past '+id;
      view.walk=await walk(game,params.has('scout')?1200:3500,420);
      if(params.has('sequence')){
        game.__enterWalk(...pose);
        await pause(500);
        view.sequence=[];
        for(let i=0;i<6;i++){
          await tick();
          engine.renderFrame(0,null);
          ctx.drawImage(source,0,0);
          view.sequence.push(performance.now());
          save(id+'-'+i,await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'png');
          await pause(113);
        }
      }
      if(params.has('warm')){
        game.__enterWalk(...pose);
        await pause(500);
        view.still=await walk(game,2250,0);
        // The longer stride at the original altar mark crosses the edge
        // of the terrace. Preserve that observation in run F, use the
        // short grounded route there for subsequent captures.
        view.returnWalk=await walk(game,2350,['altar','terrace'].includes(id)?420:1175);
      }
      if(!record.batches)record.batches=inventory(engine);
      if(params.get('clips')?.split(',').includes(id)){
        output.value='Recording '+id;
        await replay(game,source,id,pose);
      }
      if(!living&&params.get('isolate')?.split(',').includes(id)){
        output.value='Checking the volume draw cost at '+id;
        view.control=await isolate(game,pose,id,canvas);
      }
      record.views.push(view);
    }
    if(params.has('sky')){
      output.value='Inspecting distant smoke above the roofline';
      game.__setHour(16);
      const pos=[272,108,-116],target=[300,105,-180];
      game.__setCamera(pos,target,40);
      await pause(1100);
      await tick();
      engine.renderFrame(0,null);
      ctx.drawImage(renderer.domElement,0,0);
      save('sky',await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'png');
      record.roofDiagnostic={pos,target};
    }
    record.gpuErrors=[...(game.__REVIEW_GPU_ERRORS??[])];
    record.failed=game.performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400).map(r=>r.name);
    save('walk',new Blob([JSON.stringify(record)],{type:'application/json'}),'json');
    output.value='Complete · '+record.backend;
  }finally{game.__setLoopPaused?.(true)}
}
navigator.locks.request('athens-city-review',{ifAvailable:true},run).catch(e=>{output.value=e.message;console.error(e)});
