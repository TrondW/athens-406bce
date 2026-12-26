// Local diagnostic. The ordinary city runs in the frame, with the same
// browser lock as city-review. No studio uploads or shared scene records.
const params=new URLSearchParams(location.search);
const round=params.get('round')||'bank', living=params.has('living');
if(!/^[a-z0-9-]+$/.test(round))throw Error('Invalid study name');
const visits=[
  ['bank',15,548.43,467.62,2.378,-.295],
  ['spikes',9,546.69,469.37,-.810,-.19],
  ['river',16,378.43,572.23,.891,-.312],
  ['day',15,-228.10,27.42,.324,-.932],
  ['dawn',6.6,-228.10,27.42,.324,-.932],
  ['slope',18.75,-168.04,35.58,-2.42,-.907],
];
if(params.has('only'))visits.push(
  ['shade',14,214.45,57.87,-2.5,-.38],
  ['crossing',11,648.95,444.67,.402,-.22],
  ['lane',8,495.23,243.37,1.41,-1.09],
  ['evening',18.75,548.43,467.62,2.378,-.295],
  ['closed',15,-168.04,35.58,-2.42,-.907],
  ['opening',6.6,-168.04,35.58,-2.42,-.907],
  ['patch',6.6,-166.62,36.94,.915,-1.016],
  ['bankwide',14,549.33,466.24,2.478,-.21],
);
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
      rows.push({ms:t-start,x,y,z,feet:walker._feetY,ground:walker._isGrounded,hit:walker.lastCollision?.hitTag??null});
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
// Optional cost diagnostic after a normal full-scene capture. Suppress
// only these draw submissions for the middle two traversals, leaving all
// streaming, placement and controller updates on. Never use for a verdict.
async function compareDraws(game,pose){
  const engine=game.__ATHENS, layers=new Map(), runs=[];
  engine.scene.traverse(mesh=>{
    if(['ilissos-vitex','meadow-ilissos-vitex','meadow-caper'].includes(mesh.name))
      layers.set(mesh,mesh.layers.mask);
  });
  if(layers.size!==5)throw Error('Unexpected plant batch count '+layers.size);
  try{
    for(const plants of [true,false,false,true]){
      for(const [mesh,mask] of layers)mesh.layers.mask=plants?mask:0;
      game.__enterWalk(...pose);
      await pause(650);
      const leg=await walk(game,2450,1225);
      const {rows,...stats}=leg;
      if([...layers].some(([mesh,mask])=>mesh.layers.mask!==(plants?mask:0)))
        throw Error('Diagnostic layer mask changed during walk');
      runs.push({plants,...stats,frames:rows.length-1,ms:rows.at(-1).ms});
    }
  }finally{
    for(const [mesh,mask] of layers)mesh.layers.mask=mask;
  }
  return runs;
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
      const shrub=engine.scene?.getObjectByName('meadow-caper')?.geometry;
      const view={id,hour:engine.getHour(),pose,cut,eye:game.__WALKER.worldPos.toArray(),
        flowers:shrub?.userData.caperStages?.indexOf(shrub.drawRange.count),visible:document.visibilityState};
      save(id,await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'png');
      output.value='Walking past '+id;
      view.walk=await walk(game,3500);
      if(params.has('warm')){
        game.__enterWalk(...pose);
        await pause(500);
        view.still=await walk(game,2250,0);
        view.returnWalk=await walk(game,2350,1175);
      }
      if(params.has('compare')){
        output.value='Measuring shrub draw cost at '+id;
        view.diagnostic=await compareDraws(game,pose);
      }
      record.views.push(view);
    }
    record.gpuErrors=[...(game.__REVIEW_GPU_ERRORS??[])];
    record.failed=game.performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400).map(r=>r.name);
    save('walk',new Blob([JSON.stringify(record)],{type:'application/json'}),'json');
    output.value='Complete · '+record.backend;
  }finally{game.__setLoopPaused?.(true)}
}
navigator.locks.request('athens-city-review',{ifAvailable:true},run).catch(e=>{output.value=e.message;console.error(e)});
