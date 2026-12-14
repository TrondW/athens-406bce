const el = selector => document.querySelector(selector);
function add(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);
  return node;
}
const dimensions=['People','Motion','Light & materials','Street life','Play & sound','Historical evidence','Frame pacing'];
const number=r=>String(r.number).padStart(2,'0');
const url=(r,key,thumb=false)=>'rounds/'+r.id+'/'+key+(thumb?'-sm':'')+'.jpg';
let rounds=window.athensRounds;
let selected, pose;
const wipe=el('#wipe'), toggle=el('#toggle'), comparison=el('.compare');
wipe.oninput=()=>comparison.style.setProperty('--cut',wipe.value+'%');
wipe.oninput();
function compare(on){
  comparison.hidden=!on;
  toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent=on?'Hide comparison':toggle.dataset.label;
}
toggle.onclick=()=>compare(comparison.hidden);
const video=el('video'), play=el('#motion');
function movie(open){
  video.hidden=!open;
  el('.stage').hidden=open;
  toggle.hidden=open || !toggle.dataset.label;
  play.textContent=open?'Show still':'Play clip ▷';
  if(open){
    video.src='rounds/'+selected.id+'/motion.mp4';
    video.play().catch(()=>{});
  }else{
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
}
play.onclick=()=>{
  if (selected.movie && selected.movie!==pose) choose(selected.movie);
  movie(video.hidden);
};
function choose(id){
  play.hidden=!selected.movie;
  movie(false);
  delete toggle.dataset.label;
  pose=id;
  const [name,rate]=selected.frames[id];
  const layout=r=>r.format||(r.archive?'wide':'native');
  const prior=rounds.slice(0,selected.number).reverse().find(r=>r.frames[id] && layout(r)===layout(selected));
  el('#scene').textContent=name;
  el('#fps').textContent=rate?rate.toFixed(1)+' fps':'';
  el('#after').src=el('.full').href=url(selected,id);
  el('#after').alt=name+' • '+selected.title;
  toggle.hidden=!prior;
  if(prior){
    el('#before').src=url(prior,id);
    el('#before').alt=name+' • '+prior.title;
    toggle.dataset.label='Compare with '+number(prior);
    wipe.setAttribute('aria-label','Reveal round '+number(prior)+' on the left');
  }
  compare(false);
  for(const b of el('.strip').children)b.setAttribute('aria-pressed',String(id===b.dataset.pose));
}
function show(){
  const r=rounds.find(r=>r.id===location.hash.slice(1))||rounds.at(-1);
  const nav=el('nav');
  nav.replaceChildren();
  let current;
  for(const item of [...rounds].reverse()){
    const a=add(nav,'a');
    a.href='#'+item.id;
    add(a,'b',number(item));
    a.append(' '+item.title);
    if(item===r){a.setAttribute('aria-current','page');current=a}
  }
  nav.scrollLeft=Math.max(0,current.offsetLeft-nav.offsetLeft-15);
  if(r===selected)return;
  selected=r;
  el('#dateline').textContent=(r.number?'Round '+number(r):'Baseline')+'   /   Chrome   /   '+new Date(r.published).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});
  el('h1').textContent=r.title;
  document.title='Athens • '+r.title;
  for(const key of ['summary','method','next'])el('#'+key).textContent=r[key];
  const detail=el('#detail');
  detail.hidden=!r.detail;
  if(r.detail){
    const image=detail.querySelector('img');
    image.src='rounds/'+r.id+'/detail.jpg';
    image.alt=r.detail;
    detail.querySelector('p').textContent=r.detail;
  }
  for(const key of ['issues','highlights']){
    const list=el('#'+key);
    list.replaceChildren();
    for(const entry of r[key])add(list,'li',entry);
  }
  const strip=el('.strip');
  strip.replaceChildren();
  for(const [id,[label]] of Object.entries(r.frames)){
    const b=add(strip,'button');
    b.type='button';b.dataset.pose=id;b.onclick=()=>choose(id);
    const img=add(b,'img');
    img.src=url(r,id,true);img.alt='';
    b.append(label);
  }
  choose(location.hash&&r.frames[pose]?pose:Object.keys(r.frames)[0]);
  const card=el('#scores');card.replaceChildren();
  r.scores.forEach(([value,reason],i)=>{
    const row=add(card,'div',undefined,'row'), line=add(row,'div',undefined,'score');
    add(line,'strong',dimensions[i]);
    add(line,'i').style.setProperty('--v',(value||0)*20+'%');
    add(line,'b',value===null?'—':value.toFixed(1));
    add(row,'p',reason);
  });
  const verdict=el('#verdict');verdict.replaceChildren();
  for(const [name,note] of [['Assassin’s Creed Odyssey',r.odyssey],['GTA VI',r.gta]]){
    add(verdict,'h3',name);add(verdict,'p',note);
  }
}
show();
window.addEventListener('hashchange',show);
// Stay on an explicitly selected review. The unpinned page follows the latest.
if(location.protocol.startsWith('http'))setInterval(async()=>{
  if(document.hidden)return;
  const script=add(document.head,'script');
  script.onload=()=>{
    if(window.athensRounds.length>rounds.length){
      const known=new Map(rounds.map(r=>[r.id,r]));
      rounds=window.athensRounds.map(r=>known.get(r.id)||r);
      show();
    }
    script.remove();
  };
  script.onerror=()=>script.remove();
  script.src='rounds.js?t='+Date.now();
},12000);
