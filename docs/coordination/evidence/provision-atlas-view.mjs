import {serviceAtlasMatches} from './service-atlas-binding.mjs';
// The frozen measurement list must refer to the same register as the base map.
const el=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US');
const make=(p,tag,s,cls)=>{let n=document.createElement(tag);n.textContent=s;if(cls)n.className=cls;p.append(n);return n};
function title(s){return s.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())}
const impact={clear:'Clear comparison',stopped:'Stopped',contact:'Contact or air time',support:'Floor change','shared endpoint':'Same endpoint'};
const group={works:['gate','wall','curtain'],street:['street'],house:['house','workshop','block','context'],water:['water','landing','shipsheds','harbour','mole','quay']};
const views={city:[-110,-175,2150,1920],agora:[-370,-360,490,490],road:[-3810,1460,9500,6900],port:[-6900,3520,3850,3000],all:[-3820,100,24600,32400]};
const caveats={
 'east-peiraios-78':['The excavation separates five pottery kilns from a bronze casting pit. Preserve the separate activities and later dates.','EAST-LOCATOR-20261219.md'],
 'hills-koile-basin':['Burnouf places the hollow north of the road and nearby. The distance to the road is unknown.','HILL-LOCATOR-20261219.md'],
 'east-prophetou':['The excavation describes kiln supports and moulds. A kiln foundation and operation here in 406 remain unverified.','EAST-LOCATOR-20261219.md'],
 'east-palamediou':['A deposit supports a possible workshop nearby. Its premises and the date of discard remain uncertain.','EAST-LOCATOR-20261219.md'],
 'agora-industrial-k-well':['The fill may already have closed this well by 406. Withhold active drawing.','K-WITNESS-20261219.md'],
 'agora-industrial-k':['The divided water outlet needs review. The present wall is solid.','WASTE-PATH-20261219.md'],
 'agora-north-sw':['The two grills and nine loomweights need separate phase review.','PHASE-FILTER-20261219.md'],
 'agora-north-block':['The transverse walls disagree with the current placement by about 8–9 m.','PROVISION-OFFSET-20261219.md']
};
const related={
 'agora-gamma-shaft':'agora-gamma-court','agora-melite-line':'roads-f043',
 'east-z1':'east-z2','east-z3':'east-z2','east-y2':'east-y',
 'east-nma-iii':'east-nma-i','east-nma-iv':'east-nma-ii',
 'hills-heptachalkon-55':'roads-f055','hills-heptachalkon-56':'roads-f056'
};
async function load(){
 const response=await fetch('../Reconstruction.html',{cache:'no-cache'}),raw=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),v=>v.toString(16).padStart(2,'0')).join('');
 const records=await (await fetch(el('receipt').href)).json();
 if(!serviceAtlasMatches(records.digest,digest))throw Error('The atlas has changed since the measurements. Recheck the routes before overlaying them.');
 const atlas=JSON.parse(new TextDecoder().decode(raw).split('id="data">')[1].split('</script>')[0]);
 show(atlas,records);
}
// The register stores half-extents in local axes and a three.js rotation.
// X points east and positive Z is south on this north-up plan.
export function boxSize([,,a,b],scale){
 return [-a*scale,-b*scale,2*a*scale,2*b*scale];
}
export function insideBox([x,z,a,b,r],[u,v]){
 const c=Math.cos(r),s=Math.sin(r),dx=u-x,dz=v-z;
 return Math.abs(c*dx-s*dz)<=a&&Math.abs(s*dx+c*dz)<=b;
}
export function route(network,i,k){
 const out=[];
 for(let n=network.starts[k][i];n>=0;n=network.onward[k][n]){
  if(!network.points[n]||out.length>=network.points.length)throw Error('Broken assignment');
  out.push(network.points[n]);
 }
 return out;
}
function show({scene:s,finds,sources},data){
 const {network,parcels}=s.life,source=new Map(sources.map(r=>[r.id,r]));
 const roads=new Map(s.roads.map(r=>[r.id,r]));
 const changed=new Map(data.changed.flatMap(arr=>arr.map(e=>[e.seq,arr])));
 const sites=finds.map(f=>({key:f.id,name:f.name,sub:[f.area,f.kind,f.marker?.precision??'unplaced'].join(' · '),site:f,
  xy:f.marker?.point,search:[f.id,f.name,f.area,f.kind,f.evidence,f.location,f.locator,f.period,f.fit].join(' ').toLowerCase()}));
 const controls=data.changed.flat().filter(e=>e.status==='clear').map(e=>{
  const pair=e.k<5?parcels[e.i][14][e.k]:network.goods[e.k-5][e.i];
  if(pair[0]!==e.j)throw Error('Different comparison destination');
  return {...e,marks:[],m:pair[1]};
 });
 const events=data.events.concat(controls).map(e=>{
  const a=parcels[e.i],b=parcels[e.j],name='#'+e.seq+' · '+title(data.classes[e.k])+' · '+impact[e.status];
  const sub=title(a[1])+' · '+a[2]+' → '+b[2];
  return {key:'walk-'+e.seq,name,sub,event:e,xy:e.marks[0]?.xz,line:route(network,e.i,e.k),
   search:[name,sub,a[0],b[0],e.i,e.j,...e.marks.flatMap(m=>[m.what,roads.get(m.road)?.name])].join(' ').toLowerCase()};
 });
 const plots=parcels.map((p,i)=>({
  plot:i,key:'plot-'+i,xy:s.houses[i].slice(0,2),
  name:'Plot '+i+' · '+s.life.roleText[p[2]][0],
  sub:title(p[1])+' · '+(p[12]||'outside audit')+' · inferred',
  search:[p[0],p[1],title(p[1]),p[2],p[12],s.life.roleText[p[2]][0],roads.get(p[4])?.name,s.life.activityText[p[8]]].join(' ').toLowerCase()
 }));
 function journey(i,k){
  const [j,m]=k<5?parcels[i][14][k]:network.goods[k-5][i];
  if(j<0||m==null||i===j)return null;
  return {...plots[i],key:'plot-'+i+'-'+data.classes[k],trip:{j,k,m},line:route(network,i,k)};
 }
 const rows=[...sites,...events],index=new Map(rows.map(r=>[r.key,r]));
 const lookup=(p,url,text)=>{const a=make(p,'a',text);a.href=url;return a};
 const atlasLink=(p,k,text)=>lookup(p,'../Reconstruction.html#'+encodeURIComponent(k),text);
 const canvas=el('map'),c=canvas.getContext('2d');
 let width,height,scale,x,z,selected=null,visible=rows,cluster=null,drag=null,markers=[],frame=null;
 el('meta').textContent=data.records.located+' mapped · '+data.records.missing.length+' unplaced · '+fmt(data.totals.rows)+' walks · '+fmt(plots.length)+' model plots';
 for(const [k,name] of data.classes.entries()){let opt=make(el('service'),'option',title(name));opt.value=String(k)}
 const screen=([u,v])=>[(u-x)*scale+width/2,(v-z)*scale+height/2];
 const world=(u,v)=>[x+(u-width/2)/scale,z+(v-height/2)/scale];
 function stroke(pts,color,w,fill,dash=[]){
  if(!pts?.length)return;
  c.beginPath();c.setLineDash(dash);c.moveTo(...screen(pts[0]));for(let i=1;i<pts.length;i++)c.lineTo(...screen(pts[i]));
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  c.strokeStyle=color;c.lineWidth=w;c.stroke();c.setLineDash([]);
 }
 function circle(pos,r,color,fill,w=1.5){
  c.beginPath();c.arc(...screen(pos),r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 function symbol(pos,r,fill){
  const [u,v]=screen(pos);
  c.save();c.translate(u,v);c.rotate(Math.PI/4);c.fillStyle=fill;c.fillRect(-r,-r,2*r,2*r);c.strokeStyle='#fff9ed';c.lineWidth=1;c.strokeRect(-r,-r,2*r,2*r);c.restore();
 }
 function label(pos,text,dx=0,dy=0,size=12,color='#26483d'){
  const [u,v]=screen(pos);if(u<-30||u>width+30||v<0||v>height)return;
  c.font='600 '+size+'px Helvetica, sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#f5f1e3';c.strokeText(text,u+dx,v+dy);
  c.fillStyle=color;c.fillText(text,u+dx,v+dy);
 }
 function draw(){
  frame=null;
  c.fillStyle='#f2eddf';c.fillRect(0,0,width,height);c.lineJoin='round';c.lineCap='round';markers=[];
  if(!scale)return;
  // Close the mainland below the southern map limit only for the sea fill.
  // Draw only the original linework. Avoid a visible chord across the gulf.
  const [main,...islands]=data.coast.shores;
  c.beginPath();c.moveTo(...screen(main[0]));
  for(const p of main.slice(1))c.lineTo(...screen(p));
  c.lineTo(...screen([main[0][0],main.at(-1)[1]]));c.closePath();
  c.fillStyle='#c8e0e2';c.fill('evenodd');stroke(main,'#65959a',1.5);
  for(const shore of islands)stroke(shore,'#65959a',1.3,'#f2eddf');
  if(el('buildings').checked&&scale>.13){
   c.fillStyle='#ded4bf';
   for(const h of s.houses){
    const [a,b,,,r]=h;
    const [u,v]=screen([a,b]);if(u< -30*scale||v< -30*scale||u>width+30*scale||v>height+30*scale)continue;
    c.save();c.translate(u,v);c.rotate(-r);c.fillRect(...boxSize(h,scale));c.restore();
   }
   for(const b of [...s.fitted,...s.quarters])stroke(b.outline,'#ae9776',1,'#d6c29e');
   if(scale>1)for(const p of s.paths)stroke(p.pts,'#d1c6b2',Math.max(.55,p.width*scale));
  }
  for(const p of s.streams)stroke(p.pts,'#7cb0ba',Math.max(1.3,p.width*scale));
  for(const p of s.roads)stroke(p.pts,'#b5a78b',Math.max(.85,p.width*scale));
  for(const p of s.walls)stroke(p,'#856e58',Math.max(2,2.4*scale));
  for(const r of sites){
   const m=r.site.marker;if(!m||m.shape==='point')continue;
   if(m.shape==='line'&&r.site.kind==='water')stroke(m.geometry,'#5397a5',1.5);
   else if(r.site.id.startsWith('long-')||r.site.id.startsWith('port-'))stroke(m.geometry,'#93765f',1.2);
  }
  if(selected?.plot!=null){
   for(const i of new Set([selected.plot,selected.trip?.j])){
    if(i==null)continue;
    const h=s.houses[i];
    c.save();c.translate(...screen(h));c.rotate(-h[4]);
    c.fillStyle=i===selected.plot?'#eec369':'#79b9a5';c.strokeStyle='#3e584b';c.lineWidth=1.5;
    c.fillRect(...boxSize(h,scale));c.strokeRect(...boxSize(h,scale));c.restore();
   }
  }
  if(selected?.line)stroke(selected.line,'#244f85',3.5);
  const pin=(r,p,issue)=>{
   const [u,v]=screen(p);if(u< -8||v< -8||u>width+8||v>height+8)return;
   markers.push([u,v,r]);
   if(issue)symbol(p,scale<.35?2.9:4,'#b23c1c');
   else circle(p,scale<.25?2.6:4,r.site.marker.precision==='model'?'#688377':'#fff9ec',r.site.marker.precision==='model'?'#eee8d8':'#006a58',1);
  };
  for(const r of visible){
   if(r.event){if(el('issues').checked)for(const m of r.event.marks)pin(r,m.xz,true)}
   else if(r.site&&r.xy)pin(r,r.xy,false);
  }
  if(scale>.17&&scale<1.7)for(const gate of s.gates){
   if(scale<.37&&!['Dipylon','Acharnian Gate','Koile / Melite Gate','Diochares Gate'].includes(gate.name))continue;
   label(gate.point,gate.name,0,18);
  }
  if(scale>.17&&scale<5){
   label([-25,-7],'Acropolis',0,0,15);
   label([-345,-440],'Agora',0,0,15);
   label([-715,-650],'Kerameikos',0,0,13);
  }
  if(scale<=.17){label([-315,-170],'Athens',0,-17,16);label([-6700,3210],'Piraeus',0,-16,16)}
  if(scale>.08&&scale<1)for(const k of ['harbour-kantharos','harbour-zea','harbour-mounichia','harbour-phaleron']){
   const r=index.get(k);if(r?.xy)label(r.xy,r.name,0,23,14,'#285861');
  }
  if(selected?.site?.marker){
   const m=selected.site.marker;
   if(m.uncertainty){c.setLineDash([5,4]);circle(m.point,m.uncertainty*scale,'#185f59',null,1.3);c.setLineDash([])}
   if(m.shape!=='point')stroke(m.geometry,'#004c48',3,m.shape==='polygon'?'#00897038':null);
   if(m.offset>0&&m.scene){stroke([m.point,m.scene],'#693d21',2,null,[4,5]);const [u,v]=screen(m.scene);c.fillStyle='#693d21';c.fillRect(u-4,v-4,8,8)}
   circle(m.point,9,'#0c403c','#fffcf1',3);circle(m.point,3,'#0c403c','#0c403c');
  }
  if(selected?.event||selected?.trip){
   const path=selected.line;
   for(const [pt,t] of [[path[0],'Origin'],[path.at(-1),'Goal']]){
    circle(pt,5,'white','#214e87');if(path.length>1)label(pt,t,0,-10,12,'#214e87');
   }
   for(const m of selected.event?.marks??[]){circle(m.xz,10,'#912e12','#fff9eb',2.5);symbol(m.xz,4.5,'#a72f13')}
  }
  const metres=[.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(n=>n*scale<Math.min(width*.23,135)).at(-1)??.5;
  c.fillStyle='#fffff2de';c.fillRect(8,height-54,metres*scale+36,46);c.fillStyle='#143d38';c.fillRect(20,height-22,metres*scale,3);
  c.font='bold 13px Helvetica';c.textAlign='left';c.fillText(metres>=1000?metres/1000+' km':metres+' m',20,height-30);
  c.fillText('N ↑',17,26);
 }
 function redraw(){if(frame===null)frame=requestAnimationFrame(draw)}
 function frameView([u,v,w,h]){
  x=u;z=v;scale=Math.min(width/w,height/h);redraw();
 }
 function locate(r){
  if(!r)return;
  if(!r.xy&&!r.line){redraw();return}
  const pts=r.plot!=null?[r.xy,...(r.line||[]),...(r.trip?[plots[r.trip.j].xy]:[])]:r.line?[...r.line,...r.event.marks.map(q=>q.xz)]:[r.xy,...r.site.marker.geometry,...(r.site.marker.scene?[r.site.marker.scene]:[])];
  const axes=[0,1].map(i=>pts.map(p=>p[i])),ext=axes.map(arr=>[Math.min(...arr),Math.max(...arr)]);
  const dims=ext.map(([a,b])=>Math.max(85,(b-a)*1.4,(r.site?.marker?.uncertainty??0)*2.5));
  frameView([...ext.map(([a,b])=>(a+b)/2),...dims]);
 }
 function resize(){
  const ratio=window.devicePixelRatio||1;width=canvas.clientWidth;height=canvas.clientHeight;
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);c.setTransform(ratio,0,0,ratio,0,0);redraw();
 }
 function zoom(f,u=width/2,v=height/2){
  const [a,b]=world(u,v);scale=Math.max(.014,Math.min(44,scale*f));const [d,e]=world(u,v);x+=a-d;z+=b-e;redraw();
 }
 function describe(r){
  const info=el('detail');info.replaceChildren();
  const note=(text,kind)=>make(info,'p',text,kind),head=t=>make(info,'h3',t);
  if(!r){
   head('Evidence and movement');make(info,'h2','Read a street in context');
   note('Select a register mark, walk issue or house. Search by plot number to trace a household’s errands. Blue lines follow the assigned street route.');
   const t=data.totals;
   note(fmt(t.byStatus.clear.rows)+' clean returns and '+fmt(data.events.length)+' other outcomes in the first '+fmt(t.rows)+' checks. '+t.changed+' repeated pairs gave different results.');
   for(const [id,name] of [['agora-industrial-k-well','House K well'],['agora-north-sw','Southwest store'],['walk-944','Cart 5'],['walk-345','Cart, ledge and crossing'],['plot-2190-food','Bread errand']]){
    make(info,'button',name).onclick=()=>choose(resolveKey(id));
   }
   return;
  }
  head(r.sub);make(info,'h2',r.name);
  if(r.plot!=null){
   const i=r.plot,p=parcels[i],h=s.houses[i];
   atlasLink(info,p[0],'Open plot record ↗');
   make(info,'small','Model envelope · '+(2*h[2]).toFixed(2)+' × '+(2*h[3]).toFixed(2)+' m · '+p[3]+' m² gross');
   note(p[13]||'Outside the residential street audit.',p[7]==null||p[7]<0?'attention':'');
   head('Why here');
   note(s.life.roleText[p[2]][1]+(p[4]?' '+(roads.get(p[4])?.name||title(p[4]))+' is about '+p[5]+' m from the front threshold.':''));
   if(p[8]||p[9])make(info,'small',[p[8]&&s.life.activityText[p[8]],p[9]&&'Street display'].filter(Boolean).join(' · '));
   head('Routes to daily needs');
   if(r.trip){
    const {j,k,m}=r.trip;
    note('Gold start to green destination · '+fmt(m)+' m one way by the model network.');
    make(info,'button','Visit '+plots[j].name).onclick=()=>choose(plots[j]);
    if(!parcels[j][6])note('No public frontage is recorded for this destination.','attention');
    if(k===4)note('The nearest workshop does not establish a job or permission to enter.','attention');
   }
   for(const [k,name] of data.classes.entries()){
    const [j,m]=k<5?p[14][k]:network.goods[k-5][i];
    if(j<0||m==null||i===j){make(info,'small',title(name)+' · '+(i===j?'on site':'no route'));continue}
    const b=make(info,'button',title(name)+' · '+fmt(m)+' m');b.setAttribute('aria-pressed',String(k===r.trip?.k));
    b.onclick=()=>choose(k===r.trip?.k?plots[i]:journey(i,k));
   }
   const seen=events.filter(t=>t.event.i===i&&(r.trip==null||t.event.k===r.trip.k));
   if(seen.length){
    head('Walk observations');
    for(const t of seen)make(info,'button',t.name).onclick=()=>choose(t);
   }
   head('Nearby plots');
   for(const [j,m] of s.life.neighbors[i])make(info,'button',plots[j].name+' · '+m+' m').onclick=()=>choose(plots[j]);
   make(info,'small','Neighbour distances run between centres. Routes stop at landings. Access, work, household status and waste disposal remain uncertain.');
   return;
  }
  if(r.site){
   const f=r.site,m=f.marker;
   atlasLink(info,f.id,'Open register ↗');
   if(f.id==='agora-north-sw')lookup(info,'RoomA-20261219.html','Explore Room A ↗');
   if(!m){
    note('No defensible map position is recorded. The previous map extent is unchanged.','attention');
    const area={agora:'PLOT',east:'EAST',hills:'HILL'}[f.id.split('-')[0]];
    if(area)lookup(info,area+'-LOCATOR-20261219.md','Location and dating review ↗');
    const ref=index.get(related[f.id]);
    if(ref){
     make(info,'small','Separate record for context. Its position and uncertainty apply only to that record.');
     make(info,'button','View '+ref.name).onclick=()=>choose(ref);
    }
   }
   else{
    const precision=m.uncertainty!=null?' · '+m.uncertainty+' m stated uncertainty':' · No numeric uncertainty';
    make(info,'small',title(m.precision)+' '+m.shape+precision);
    make(info,'small','Register point · '+m.wgs84[1].toFixed(5)+'° N, '+m.wgs84[0].toFixed(5)+'° E');
    if(m.offset>0)make(info,'small','Scene point differs by '+m.offset.toFixed(1)+' m');
   }
   if(caveats[f.id]){const [c,url]=caveats[f.id];const n=note(c+' ','attention');lookup(n,url,'Review evidence')}
   head(title(f.fit)+' · '+f.period);
   note(f.evidence);if(f.limits)note(f.limits);
   if(f.location){head('Location');note(f.location)}
   head('References');make(info,'small',f.locator||'See register for the full record');
   for(const id of f.sources){
    const a=source.get(id);if(!a)continue;
    if(/^https?:/.test(a.url))lookup(info,a.url,a.title);else make(info,'small',a.title);
   }
   return;
  }
  const e=r.event,origin=parcels[e.i],goal=parcels[e.j];
  
  make(info,'small',fmt(e.m)+' m assigned one way · Tick '+fmt(e.tick)+' · 60 Hz');
  atlasLink(info,origin[0],'Origin '+e.i+' ↗');atlasLink(info,goal[0],'Destination '+e.j+' ↗');
  if(!goal[6])note('The destination lacks a street frontage flag. Access remains unverified.','attention');
  make(info,'button','Explore origin plot').onclick=()=>choose(journey(e.i,e.k)??plots[e.i]);
  if(e.status==='clear')note('This departure completed the circuit without a recorded issue. Other departure times can differ.');
  else if(!e.marks.length)note('These two plots share a routing point. No movement was measured.');
  if(e.air)note('Airborne for '+e.air+' frames.');
  if(e.spawn)note('The starting position moved by '+e.spawn.toFixed(3)+' m.');
  if(changed.has(e.seq))note('Same pair at another departure. '+changed.get(e.seq).map(t=>'#'+t.seq+' '+data.classes[t.k]+' · '+t.status).join(' / '),'attention');
  for(const t of changed.get(e.seq)??[])if(t.seq!==e.seq){
   make(info,'button','Compare #'+t.seq+' · '+impact[t.status]).onclick=()=>choose(index.get('walk-'+t.seq));
  }
  for(const m of e.marks){
   const unit=m.kind==='ground'?' mm':m.kind==='touch'?' frames':'';
   const desc=m.what+(m.value==null?'':' · '+m.value+unit);
   make(info,'button',desc).onclick=()=>frameView([...m.xz,56,56]);
   make(info,'small','X '+m.xz[0].toFixed(2)+' m · Z '+m.xz[1].toFixed(2)+' m');
   const road=roads.get(m.road);
   if(road){make(info,'small',road.name+' axis · '+m.fromAxis.toFixed(1)+' m away');
    for(const id of road.refs??[])if(index.has(id))make(info,'button',index.get(id).name).onclick=()=>choose(index.get(id));
   }
  }
  const nearby=sites.filter(f=>f.xy).map(f=>[f,Math.min(...e.marks.map(m=>Math.hypot(m.xz[0]-f.xy[0],m.xz[1]-f.xy[1])))])
   .filter(([,d])=>d<=60).sort((a,b)=>a[1]-b[1]).slice(0,4);
  if(nearby.length){head('Nearby register points');make(info,'small','Map proximity only. No attribution to a ruin or cause.');
   for(const [f,d] of nearby)make(info,'button',f.name+' · '+Math.round(d)+' m').onclick=()=>choose(f)}
 }
 function renderList(){
  const results=el('results');results.replaceChildren();
  const list=cluster??visible;
  el('matches').textContent=fmt(list.length)+(cluster?' nearby · Select a record':list.length===1?' result':' results');
  if(cluster)make(el('matches'),'button','Show all matches').onclick=()=>{cluster=null;renderList()};
  const frag=document.createDocumentFragment();
  // Keep long model searches out of the DOM until explicitly requested.
  const shown=list.length>1000?list.slice(0,200):list;
  if(shown!==list)el('matches').textContent+=' · first 200 shown, narrow the search';
  for(const r of shown){
   const b=make(frag,'button',r.name,'item');make(b,'small',r.sub);
   b.dataset.id=r.key;if(selected===r)b.setAttribute('aria-current','true');
   b.onclick=()=>choose(r);
  }
  results.append(frag);
  if(!list.length)make(results,'p','No matches. Clear the search or change the group.');
 }
 function choose(r,historyEntry=true){
  selected=r;describe(r);
  for(const b of el('results').querySelectorAll('button.item'))if(b.dataset.id===r?.key)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
  if(historyEntry)history.pushState(null,'','#'+(r?.key??''));
  if(r?.event)el('issues').checked=true;
  locate(r);redraw();
 }
 function filter(){
  if(selected){selected=null;describe(null);history.replaceState(null,'',location.pathname+location.search)}
  const g=el('group').value,k=el('service').value,q=el('search').value.trim().toLowerCase();
  const id=q.match(/^(?:plot[ -]?)?(\d+)$/);
  const exact=id?plots[Number(id[1])]:null;
  const results=g==='plots'?plots:rows;
  visible=results.filter(r=>{
   if(g==='plots')return id?r===exact:r.search.includes(q)||r.key===q;
   if(!r.search.includes(q)&&r.key!==q)return false;
   if(k&&String(r.event?.k)!==k)return false;
   if(g==='all')return true;
   if(g==='change')return changed.has(r.event?.seq);
   if(g==='walk')return !!r.event;
   if(g==='held')return r.site&&!r.xy;
   return group[g].includes(r.site?.kind);
  });
  if(g==='all'&&exact&&!k)visible.unshift(exact);
  cluster=null;renderList();redraw();
 }
 const coords=e=>{let b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 const nearby=([u,v])=>Array.from(new Set(markers.map(([m,n,r])=>[r,Math.hypot(m-u,n-v)]).filter(t=>t[1]<12).sort((a,b)=>a[1]-b[1]).map(t=>t[0])));
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);const [u,v]=coords(e);drag={u,v,x,z}};
 canvas.onpointermove=e=>{
  const [u,v]=coords(e);
  if(drag){x=drag.x-(u-drag.u)/scale;z=drag.z-(v-drag.v)/scale;redraw();return}
  const [a,b]=world(u,v),hits=nearby([u,v]);
  el('readout').textContent=hits.length?hits[0].name+(hits.length>1?' · '+(hits.length-1)+' nearby':''):'X '+a.toFixed(1)+' m · Z '+b.toFixed(1)+' m';
 };
 canvas.onpointercancel=()=>{drag=null};
 canvas.onpointerup=e=>{
  if(!drag)return;
  const pos=coords(e),delta=Math.hypot(pos[0]-drag.u,pos[1]-drag.v);drag=null;
  if(delta>=5)return;
  const hits=nearby(pos);
  if(!hits.length&&el('buildings').checked&&scale>.13){
   const cursor=world(...pos);
   for(const [i,h] of s.houses.entries())if(insideBox(h,cursor))hits.push(plots[i]);
  }
  if(!hits.length){cluster=null;renderList();return}
  cluster=hits;renderList();el('results').scrollTop=0;choose(hits[0]);
 };
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.24),...coords(e))},{passive:false});
 canvas.onkeydown=e=>{
  const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
  if(dir){x+=dir[0]*65/scale;z+=dir[1]*65/scale;redraw()}
  else if(['=','+','-'].includes(e.key))zoom(e.key==='-'?.65:1.5);
  else return;
  e.preventDefault();
 };
 el('plus').onclick=()=>zoom(1.65);el('minus').onclick=()=>zoom(1/1.65);el('focus').onclick=()=>selected?locate(selected):frameView(views.city);
 for(const b of el('views').children)b.onclick=()=>{
  el('search').value='';el('group').value='all';el('service').value='';filter();
  frameView(views[b.dataset.view]);
 };
 for(const k of ['issues','buildings'])el(k).onchange=redraw;
 el('search').oninput=filter;el('service').onchange=()=>{el('group').value='walk';filter()};
 el('group').onchange=()=>{if(!['walk','change'].includes(el('group').value))el('service').value='';filter()};
 el('layout').hidden=false;el('loading').hidden=true;
 resize();frameView(views.city);filter();new ResizeObserver(resize).observe(canvas);
 function resolveKey(key){
  const m=key.match(/^plot-(\d+)(?:-([a-z]+))?$/);
  if(!m)return index.get(key)??null;
  const i=Number(m[1]),k=data.classes.indexOf(m[2]);
  if(!plots[i])return null;
  return k>=0?journey(i,k)??plots[i]:plots[i];
 }
 function openHash(){const r=resolveKey(location.hash.slice(1));choose(r,false);if(!r)frameView(views.city)}
 window.addEventListener('popstate',openHash);openHash();
 el('readout').textContent='Select a mark for evidence. Drag to pan or use the arrow keys.';
}
if(typeof document!=='undefined')load().catch(e=>{
 el('layout').hidden=true;el('loading').hidden=false;
 el('loading').textContent=e.message+' Open the local Athens server or use the Historical bible link above.';
});
