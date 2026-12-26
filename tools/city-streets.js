import {streetPlan,quarterTurns} from './street-grid.mjs';
const params=new URLSearchParams(location.search), round=params.get('round')||'patrol';
const frame=document.querySelector('iframe'),output=document.querySelector('output');
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const status=text=>output.textContent=text;
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const errors=[],shots=[];
const hour=Number(params.get('hour')??9);
function save(link,name,data){
  link.download='athens-streets-'+round+name+'.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  link.hidden=false;
}
function checkpoint(label,name,data){
  const link=document.createElement('a');
  link.textContent=label;
  save(link,name,data);
  document.querySelector('nav').append(link);
}

async function survey(){
  if(!/^[a-z0-9-]{1,32}$/.test(round)||!(hour>=0&&hour<24))throw Error('Invalid round or solar hour');
  const start=performance.now();
  frame.src='/?review=city-'+round+'&people=0&animals=0';
  await new Promise(resolve=>frame.onload=resolve);
  const game=frame.contentWindow;
  game.addEventListener('error',e=>errors.push(e.message));
  game.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
  while(!game.__READY){
    const label=game.document.getElementById('loading-text')?.textContent;
    if(label?.startsWith('The city did not load')||performance.now()-start>420000)throw Error(label||'Boot timed out');
    status(label||'Loading');
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  const engine=game.__ATHENS,walker=game.__WALKER;
  if(engine.cityStats.people||engine.cityStats.animals)throw Error('Unexpected population');
  game.__setHudVisible(false);
  game.__setLoopPaused(true);
  engine.renderer.setPixelRatio(1);
  engine.renderer.setSize(canvas.width,canvas.height);
  game.__setHour(hour);
  const plan=await streetPlan(walker,async id=>{status('Sampling the walking surface · '+id);await tick()});
  const roads=plan.roads.flatMap(r=>r.poses),sectors=plan.sectors.flatMap(t=>t.pose?[t.pose]:[]);
  const special=[{id:'shop',area:'industrial_district',x:-456,z:-306,yaw:Math.atan2(9,-5),pitch:-.096}];
  const turns=params.get('turns')==='1';
  const extra=turns?quarterTurns([...roads,...sectors]):[];
  const choices={all:[...special,...roads,...sectors,...extra],roads:[...special,...roads],sectors,plan:[]};
  const group=params.get('group')||'all';
  if(!Object.hasOwn(choices,group))throw Error('Unknown route');
  let poses=choices[group];
  if(params.has('only')||params.has('list')){
    let selected=params.get('only');
    if(params.has('list')){
      const list=params.get('list');
      if(selected!==null||!/^[a-z0-9-]{1,32}$/.test(list))throw Error('Invalid view list');
      const response=await fetch('../out/street-review/'+list+'.txt',{cache:'no-store'});
      if(!response.ok)throw Error('Missing view list '+list);
      selected=await response.text();
    }
    const ids=new Set(selected.trim().split(/[\s,]+/));
    poses=poses.filter(v=>ids.has(v.id));
    if(poses.length!==ids.size)throw Error('Unknown viewpoint');
  }
  const index={round,hour,group,turns,plan,expected:poses.map(v=>v.id)};
  checkpoint('Save walking surface','-plan',index);
  game.__setLoopPaused(false);
  let partition=0;
  for(const p of poses){
    while(document.hidden)await new Promise(r=>document.addEventListener('visibilitychange',r,{once:true}));
    status((shots.length+1)+' of '+poses.length+' · '+p.area+' · '+p.id);
    game.__enterWalk(p.x,p.z,p.yaw,p.pitch);
    for(let n=0;n<9;n++)await tick();
    if(!engine.post?.presentLast?.())engine.renderFrame(0,null);
    ctx.drawImage(engine.renderer.domElement,0,0,canvas.width,canvas.height);
    const {x,y,z}=walker.worldPos;
    const feet=y-walker.eyeHeight;
    const surface=feet< -1.30?'afloat':feet<0?'wading':'land';
    shots.push({id:p.id,area:p.area,x,y,z,yaw:p.yaw,pitch:p.pitch,surface,
      shift:Math.hypot(x-p.x,z-p.z),data:canvas.toDataURL('image/jpeg',.91)});
    if(shots.length%150===0||shots.length===roads.length+1||p.id==='shop'){
      checkpoint('Views '+(partition+1)+'–'+shots.length,'-to-'+shots.length,
        {round,hour,shots:shots.slice(partition),errors:errors.slice()});
      partition=shots.length;
    }
  }
  game.__setLoopPaused(true);
  errors.push(...(game.__REVIEW_GPU_ERRORS||[]));
  const failed=game.performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400);
  for(const r of failed)errors.push(r.responseStatus+' '+r.name);
  save(document.querySelector('header a'),'',{...index,shots,errors});
  status(shots.length+' views · '+plan.roads.length+' roads · '+plan.sectors.length+' sectors · '+errors.length+' errors');
}

(navigator.locks?navigator.locks.request('athens-city-review',survey):survey()).catch(e=>{
  frame.contentWindow?.__setLoopPaused?.(true);
  status('Error · '+e.message);
  console.error(e);
});
