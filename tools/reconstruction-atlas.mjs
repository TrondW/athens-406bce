import {sacredWayExtension} from '../src/city/survey-fortifications.js';
import {register,publish} from './history.mjs';
import {servicePath} from './household-routes.mjs';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {householdAtlas} from './household-atlas.mjs';
import {quarterPlans,plotPoints,quarterApproaches} from '../src/city/agora-layout.js';
import {hillApproaches} from '../src/city/hill-sites.js';
import {ATTIC_WATER_REACHES} from '../src/geo/attic-waters.js';
// Standalone, read-only view of one schedule and the local scene at export.
// No general geocoder. A link below means "compare the scene", never a surveyed tie.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { briefs } from './reconstruct.mjs';
import { agoraDetails } from './reconstruction-details.mjs';
import { easternDetails } from './eastern-studies.mjs';
import { eastDetails } from './reconstruction-museum.mjs';
import { ANCIENT_ROADS, ANCIENT_STREAMS, HISTORIC_GATES, THEMISTOCLEAN_WALL_RING,
  LONG_WALLS, roadTrace } from '../src/city/athens_master_plan.js';
import { MONUMENTS_406BCE } from '../src/data/monuments_406bce.js';
import { districtStreets, industrialApproaches } from '../src/city/district-streets.js';
import { residentialPaths, auditedPlots, unservedCenters, blockedCenters } from '../src/city/residential-paths.js';
import { northHouses, housePoint } from '../src/city/areopagus-block.js';
import { industrialPlans, industrialPoint } from '../src/city/industrial-houses.js';
import { zBases, zApproaches } from '../src/city/kerameikos-z.js';
import { loadAthensTerrain, heightAt } from '../src/world/athens_heightfield.js';
import { prepareNeighborhoodPlan } from '../src/city/athens_neighborhoods.js';

const comparisons = {
  south_road: ['agora-south-road','roads-f085'],
  areopagus_east: ['agora-east-lane'], areopagus_west: ['agora-west-lane'],
  areopagus_road: ['agora-areopagus-route','roads-f042'],
  peiraic_street: ['agora-piraeus','roads-f049'],
  street_of_marble_workers: ['agora-marble-workers','roads-f047'],
  koile_road: ['hills-koile-gully','roads-f038'],
  panathenaic_way: ['roads-f062'], sacred_way: ['roads-f058','east-gate-roadbed'],
  street_of_tripods: ['roads-f002','east-tripodon'], peripatos:['roads-f001'],
  demosion_sema:['roads-academy','east-academy-road'], acharnian_road:['east-acharnai'],
  aqueduct_road:['roads-f086'], apollodorou:['roads-f087'], areopagus_pass:['roads-f089'],
  stenopos:['roads-f041','hills-kollytos-main'],
  south_slope:['roads-f027'], southern_fork:['roads-f036'], west_melite_street:['roads-f087'],
};

// Elevation bands and northwest illumination come from the modeled heightfield.
// The embedded PNG contains no external basemap or excavation imagery.
function relief(basin=false){
  const n=basin?1024:720, half=basin?15000:1200, step=2*half/n, png=new PNG({width:n,height:n});
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*step-half,z=(j+.5)*step-half;
    const h=heightAt(x,z), dx=heightAt(x+step,z)-h, dz=heightAt(x,z+step)-h;
    const light=Math.max(-28,Math.min(32,(dx+dz)*6));
    const contour=Math.floor(h/10)!==Math.floor((h+Math.max(Math.abs(dx),Math.abs(dz)))/10);
    let shade=Math.round(36+light+(contour?9:0));
    if(basin){
      shade=Math.round(34+Math.min(38,h/22)+light*.68);
      if(h<0){png.data.set([19,53,70,255],4*(j*n+i));continue}
    }
    png.data.set([shade-9,shade+4,shade+2,255],4*(j*n+i));
  }
  return 'data:image/png;base64,'+PNG.sync.write(png).toString('base64');
}
function industrialHouse({id,name,outline,court,outer,inner}){
  const project=point=>industrialPoint(...point);
  const doors=[],lines=[];
  for(const [[x,z],[u,v],openings=[]] of [...outer,...inner]){
    const length=Math.hypot(u-x,v-z);
    const point=d=>industrialPoint(x+(u-x)*d/length,z+(v-z)*d/length);
    let start=0;
    for(const [center,width,connection] of openings){
      lines.push([point(start),point(center-width/2)]);
      if(connection.endsWith('/street'))doors.push(point(center));
      start=center+width/2;
    }
    lines.push([point(start),point(length)]);
  }
  return {id,site:'industrial',label:name,outline:outline.map(project),court:court.map(project),doors,lines};
}

function kerameikosHouse(){
  // Same four wings and two entrance walls as the scene collision shapes.
  // The remaining shapes are individual storage jars, not foundations.
  const [west,front,east,back,left,right]=zBases(heightAt).slice(0,6).map(({cx,cz,halfW:w,halfD:d,rotY})=>{
    const c=Math.cos(rotY),s=Math.sin(rotY);
    return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[cx+u*c+v*s,cz-u*s+v*c]);
  });
  const doors=[left[1].map((n,i)=>(n+right[0][i])/2)];
  const outline=[west[0],west[1],front[0],front[1],left[0],east[1],back[2],back[3]];
  const court=[front[3],front[2],left[3],right[2],east[3],west[2]];
  return {id:'east-z2',site:'kerameikos',label:'Z2',outline,court,doors,
    lines:[west,front,east,back,left,right].map(part=>[...part,part[0]])};
}

async function scene(root){
  const original=globalThis.fetch;
  try {
    globalThis.fetch=async path=>{
      if(!/^\/external_assets\/terrain\/[\w.-]+$/.test(path))throw Error('Unknown terrain asset '+path);
      return new Response(readFileSync(join(root,path)));
    };
    await loadAthensTerrain();
  } finally { globalThis.fetch=original; }
  const layout=prepareNeighborhoodPlan();
  const houses=layout.houseColliders.map(({cx,cz,halfW,halfD,rotY})=>
    [cx,cz,halfW,halfD,rotY].map((v,i)=>+v.toFixed(i===4?4:i<2?3:2)));
  const life=householdAtlas(layout);
  if(houses.length!==life.parcels.length)throw Error('Parcel index mismatch');
  const bounds=([x,z,u,v])=>[[x,z],[u,z],[u,v],[x,v]].map(([a,b])=>housePoint(a,b));
  const block=northHouses.map(({id,rect,court,partitions,door,post})=>({
    id,site:'block',label:id.slice(-2).toUpperCase(),outline:bounds(rect),court:bounds(court),
    lines:partitions.flatMap(([x,z,u,v,gap])=>{
      const a=housePoint(x,z),b=housePoint(u,v);
      if(gap==null)return [[a,b]];
      const p=t=>x===u?housePoint(x,t):housePoint(t,z);
      return [[a,p(gap-.52)],[p(gap+.52),b]];
    }),
    doors:[housePoint(rect[0]===0?0:22,door)], post:post&&housePoint(...post),
  }));
  const fitted=[...block,...industrialPlans.map(industrialHouse),kerameikosHouse()];
  const roads=[...ANCIENT_ROADS,...districtStreets,sacredWayExtension].map(r=>({
    name:r.name,id:r.id,pts:roadTrace(r),width:r.width,local:districtStreets.includes(r),
    refs:r===sacredWayExtension?['road-eleonas-approach','water-eleonas-crossing']:comparisons[r.id]??[],
  }));
  const landmarks=Object.values(MONUMENTS_406BCE).map(({name,enu,W,D,L,radius,bearingDeg})=>
    ({name:name.split(' (')[0],enu,W,D:D??L,radius,bearingDeg}));
  const ring=THEMISTOCLEAN_WALL_RING;
  return {roads,landmarks,houses,fitted,life,quarters:quarterPlans.map(p=>({id:p.id,outline:plotPoints(p)})),basin:relief(true),
    paths:[...residentialPaths,...zApproaches,...industrialApproaches,...quarterApproaches,...hillApproaches],
    auditedPlots,unservedCenters,blockedCenters,
    walls:[[...ring,ring[0]],...Object.values(LONG_WALLS)],
    gates:HISTORIC_GATES.map(({name,idx})=>({name:name.split(' (')[0],point:ring[idx]})),
    streams:[...Object.values(ANCIENT_STREAMS),...ATTIC_WATER_REACHES.filter(s=>!s.core)],relief:relief()};
}

export async function render(board,root){
  const plates={...agoraDetails,...eastDetails,...easternDetails};
  const data=register(board);
  publish(data,true);
  const finds=data.sites.map(({survey,...f})=>f);
  const {rules,terrain,exclusions,controlPoints,crs}=data;
  // Keep the solver records intact in scene.paths. Only the corrected
  // drawing lines travel alongside them in this self-contained atlas.
  const pathTurns=Object.fromEntries(eastBankWalk(residentialPaths).flatMap((p,i)=>
    p===residentialPaths[i]?[]:[[i,p.pts]]));
  const payload=JSON.stringify({pathTurns,rules,terrain,exclusions,controlPoints,crs,finds,sources:data.sources,tasks:board.tasks,briefs,plates,scene:await scene(root)}).replaceAll('<','\\u003c');
  const output=join(root,'docs','Reconstruction.html');
  writeFileSync(output, `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'">
<title>Athens · Reconstruction atlas · 406 BCE</title>
<style>${styles}</style></head>
<body>
<header><h1>Athens <span>Reconstruction atlas</span></h1><div>Summer 406 BCE</div><div id="totals"></div><button id="openBook">Historical bible</button></header>
<dialog id="book" aria-labelledby="bookTitle">
<div class="bookTop"><div><span>Summer 406 BCE</span><h2 id="bookTitle">Historical bible</h2></div><form method="dialog"><button>Return to atlas</button></form></div>
<nav aria-label="Evidence guide"><button id="standards">Design rules</button><button id="reserved">Excluded phases</button><button id="ground">Terrain and scans</button><button id="ties">Coordinates</button><a href="PlantLibrary.html" style="color:var(--gold)">Plant library</a></nav>
<div id="bookBody"></div>
</dialog>
<main>
<section class="index" aria-label="Catalogue">
<div class="filters">
<input type="search" id="query" placeholder="Search sites, reports or owners" aria-label="Search sites, reports or owners">
<select id="area" aria-label="Area"><option value="">All areas</option></select>
<select id="kind" aria-label="Record type"><option value="">All types</option></select>
<select id="fit" aria-label="Fit for 406 BCE"><option value="">All periods</option></select>
<select id="status" aria-label="Task status"><option value="">All tasks</option></select>
<select id="position" aria-label="Location evidence" style="grid-column:1/-1"><option value="">All locations</option></select>
<label class="plate-filter"><input type="checkbox" id="drawings"> Architectural drawings</label>
</div>
<div class="bar"><strong id="count" role="status"></strong><button id="clear">Reset</button></div>
<nav id="list" aria-label="Evidence records"></nav>
</section>
<section class="plan" aria-label="Modeled scene">
<div class="bar">
<button id="basin">Attica</button><button id="harbor">Piraeus</button>
<button id="city">City</button><button id="agora">Agora</button>
<button id="block" title="Areopagus courtyard block">Block</button>
<button id="industrial" title="Industrial district houses C and D">C + D</button>
<button id="kerameikos" title="Kerameikos house Z2">Z2</button>
</div>
<div id="frame">
<canvas id="map" tabindex="0" aria-label="Modeled street network. Pan with arrow keys, zoom with plus and minus, or choose a route below."></canvas>
<div id="tip" hidden></div>
<div id="zoom"><button id="in" aria-label="Zoom in">+</button><button id="out" aria-label="Zoom out">−</button></div>
</div>
<div class="legend">
<span style="--color:#dbbc7e">Roads</span><span style="--color:#fa966b">District streets</span>
<span style="--color:#8bbfcd">Water</span><span style="--color:#dadfcd">Walls</span>
<label style="color:#9fe3cd"><input type="checkbox" id="pins" checked> Research pins</label>
<label style="color:#f4a280"><input type="checkbox" id="study" checked> Survey circuit</label>
<label><input type="checkbox" id="workshops"> Daily life</label><span style="--color:#97d3af">Fitted houses</span>
<label><input type="checkbox" id="lots" checked> Generated lots</label>
<label style="color:#d6bdfc"><input type="checkbox" id="paths"> Inferred paths</label>
<label><input type="checkbox" id="gaps" aria-controls="audit"> Access gaps <b id="gap-count"></b></label>
</div>
<div id="key" hidden>Gold · food and grain &nbsp; Clay · crafts &nbsp; Blue · water &nbsp; Violet · worship &nbsp; Sage · homes. Select any building for its household and local services.</div>
<div id="audit" hidden>
<div id="census"></div>
<div><span id="isolated"></span> · <span id="blocked"></span></div>
<select id="cell" aria-label="Focus on a 50 metre square with access gaps"></select>
<div>Static model only. Plot centres use local metres. An isolated entrance has clear ground but no route to a street. A blocked plot has no usable start at any front entrance.</div>
</div>
<div class="route"><select id="route" aria-label="Inspect a scene route or house"></select>
<div id="placement" role="status"></div><div id="refs"></div></div>
<p class="caption">Select a pin for citations or a lot for its use. Mint marks a registered locality, gold a search area, grey a model or comparison. Positions use local metres with north up. Dashed lines compare a reference to the scene. Zoom with the wheel or + and −.</p>
</section>
<article id="record" tabindex="-1" aria-label="Selected record"></article>
</main>
<noscript>Enable JavaScript to browse the offline catalogue.</noscript>
<script type="application/json" id="data">${payload}</script>
<script>(${atlas.toString()})(${servicePath.toString()});</script></body></html>\n`);
  console.log('Wrote '+output);
}

const styles=`
:root{color-scheme:dark;--base:#111915;--raised:#1b251f;--line:#39483e;--ink:#f8f1df;--quiet:#b3bdb4;--gold:#efc486;--mint:#9cd7bb;font:15px/1.48 system-ui,sans-serif;scrollbar-color:#536257 var(--base)}
*{box-sizing:border-box}body{margin:0;background:var(--base);color:var(--ink);display:grid;grid-template-rows:auto 1fr;height:100dvh}
::selection{background:var(--gold);color:var(--base)}
input,select,button{font:inherit;font-size:.9rem;color:inherit;accent-color:var(--mint);border:1px solid #47574c;border-radius:3px;background:var(--raised);min-width:0;min-height:36px;padding:.42rem .6rem}
input::placeholder{color:var(--quiet)}input{caret-color:var(--gold)}
select,button{cursor:pointer}button:hover,select:hover,button[aria-current=true]{background:#33493b;color:var(--gold)}
button:active{background:#445a4a}button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}
header,.bar,.legend{display:flex;align-items:center;gap:12px}
header{padding:16px 24px;border-bottom:1px solid var(--line);color:var(--gold)}
h1,h2{font:400 2rem/1.14 Georgia,serif;letter-spacing:-.025em;color:var(--ink);margin:0;text-wrap:balance}
h1 span{color:var(--quiet);font:400 1.2rem Georgia,serif;letter-spacing:0;margin-left:10px}
header div{border-left:1px solid var(--line);padding-left:14px}
#totals{margin-left:auto;border:none;color:var(--quiet);font-size:.92rem}
main{min-height:0;display:grid;grid-template-columns:clamp(275px,22vw,370px) minmax(0,1fr) clamp(340px,28vw,490px)}
main>*{min-width:0;min-height:0}.index,.plan{display:flex;flex-direction:column}
.index{border-right:1px solid var(--line)}
.filters{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:16px 14px 5px}
.plate-filter{grid-column:1/-1;display:flex;align-items:center;font-size:.92rem;gap:.45rem;color:var(--quiet)}
.plate-filter input{min-height:0;margin:0}
.plate{background:#15211d;border:1px solid var(--line);padding:10px;margin:1rem 0}
.plate h3{margin:0 0 .5rem;font-size:.96rem}
.plate svg{display:block;max-width:440px;margin:auto;height:auto}
.plate figcaption{font-size:.9rem;color:var(--quiet);padding:.6rem 0 0;border-top:1px solid var(--line)}
#query{grid-column:1/-1;width:100%;min-height:40px}
.bar{gap:6px;padding:11px 14px;font-variant-numeric:tabular-nums}
.bar strong{margin-right:auto;font-size:.91rem;font-weight:550}
#clear,.link{border:0;color:var(--gold);text-decoration:underline;text-underline-offset:3px;background:none;padding:0 .25rem}
#list,article{overflow:auto;overscroll-behavior:contain}
#list button{display:block;width:100%;padding:13px 16px;text-align:left;border:0;border-top:1px solid var(--line);border-radius:0;background:none;font-size:.99rem;line-height:1.36;overflow-wrap:anywhere}
#list button:hover{background:#24332a}#list button[aria-current=true]{background:#314438;color:var(--ink)}
#list small,#list strong{display:block}#list strong{font-weight:550}
small,.caption,.sub{font-size:.85rem;color:var(--quiet)}
#list small{margin-top:5px}.compatible,.done{color:var(--mint)}.uncertain,.ready,.stale{color:var(--gold)}.excluded,.blocked{color:#eaa98f}
.plan{overflow:auto;background:#15211d}.plan .bar{padding:15px;flex-wrap:wrap}
.plan .bar button{white-space:nowrap}#placement{color:var(--gold);font-size:.88rem}#placement:not(:empty){margin-top:10px}
#frame{flex:1;position:relative;min-height:340px}
#tip{position:absolute;left:10px;bottom:54px;max-width:85%;font-size:13px;background:#0b201ffa;border:1px solid #557569;color:#f9efda;padding:6px 10px;border-radius:5px;pointer-events:none}
#key{margin:0 15px;font-size:.82rem;color:var(--quiet)}
.note{background:#172e28;border-left:2px solid #87ceb3;padding:10px 12px;margin:14px 0;font-size:.9rem}
.note p{margin:4px 0}.note button{margin:8px 4px 0 0}
.trip{display:flex;gap:6px;align-items:center;justify-content:space-between}.trip [data-path]{font-size:.8rem;color:var(--gold)}
.related button{display:block;text-align:left;margin:6px 0}
#book{padding:0;border:1px solid #5b7264;border-radius:8px;width:min(800px,95vw);max-height:90dvh;background:var(--base);color:var(--ink)}
#book[open]{display:flex;flex-direction:column}#book::backdrop{background:#020805cc}
#book .bookTop,#book nav{display:flex;align-items:center;justify-content:space-between;padding:18px 24px 0;gap:.5rem;flex-wrap:wrap}
#book .bookTop span{font-size:.82rem;color:var(--gold);letter-spacing:.08em}
#book nav{justify-content:start;padding-bottom:15px;border-bottom:1px solid var(--line)}
#bookBody{scrollbar-gutter:stable;padding:0 24px 20px;overflow:auto;overflow-wrap:anywhere}
#bookBody h3{font-size:1.07rem}#bookBody p{margin:.5em 0 1em}
#bookBody .coords{display:grid;grid-template-columns:1fr auto;gap:.55rem;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}
#bookBody .coords button{text-align:left}
#bookBody small{display:block;color:var(--quiet);font-size:.86rem}
#record .meta span.reference{color:#aad7ee}
#map{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;background:#1b2826}
#map:active{cursor:grabbing}#zoom{position:absolute;right:14px;bottom:14px;display:grid;gap:2px}
#zoom button{width:39px;height:39px;font-size:1.25rem;padding:0}
.legend{font-size:.82rem;color:var(--quiet);gap:7px 15px;flex-wrap:wrap;padding:14px 16px 7px}
.legend span:before{content:"";display:inline-block;width:14px;height:3px;background:var(--color);vertical-align:middle;margin-right:6px}
.legend input{margin:0;min-height:auto;vertical-align:middle}
#audit{margin:4px 16px;padding:8px 0;font-size:.85rem;color:var(--quiet);border-block:1px solid var(--line)}
#census{color:var(--ink)}#isolated{color:#79ead9}#blocked{color:#ff9489}
#cell{width:100%;margin:7px 0}#gap-count{color:var(--ink)}
.route{padding:4px 16px}#route{width:100%}#refs{font-size:.87rem}
.caption{margin:5px 16px 17px}
article{padding:22px;border-left:1px solid var(--line);overflow-wrap:anywhere}
article p{margin:.32rem 0 1rem}h3{color:var(--gold);font-size:.94rem;margin:1.3rem 0 .35rem;font-weight:600}
article .meta{margin:.9rem 0 .4rem}a{color:var(--mint);text-underline-offset:3px}
ul{padding-left:1.1em}li{margin:.6em 0}
details{border-top:1px solid var(--line);padding:.6rem 0}summary{cursor:pointer}
summary span{float:right;margin-left:.6rem}details p,.refs{font-size:.93rem}
details .link{text-align:left;overflow-wrap:anywhere;max-width:100%}
code{font-size:.86rem;user-select:all}.compare{margin:.5rem .45rem 0 0;max-width:100%}
#list p{margin:16px}
@media(max-width:1050px),(max-height:610px){body{display:block;height:auto}header{flex-wrap:wrap;gap:9px}#totals{padding:0}
main{grid-template-columns:295px minmax(0,1fr)}.index{grid-row:1/3;position:sticky;top:0;height:100dvh}.plan{min-height:580px}article{border:0;border-top:1px solid var(--line)}}
@media(max-width:440px){.plan .bar strong{display:none}.plan .bar{justify-content:space-between}}
@media(max-width:700px){header{padding:13px 15px}h1{width:100%}h1 span{font-size:1.05rem;margin-left:5px}
header div{padding:0;border:0;font-size:.9rem}#totals{margin:0;font-size:.83rem}main{display:block}.index{position:static;height:auto;border:0}
#list{max-height:175px}.plan{min-height:0}#frame{min-height:350px}.legend{font-size:.85rem}
article{padding:17px}#list button{padding:11px 15px}.bar{padding-block:4px}
button,select{min-height:40px}#query{font-size:16px}.plan .bar{gap:5px;padding:10px}.plan .bar button{padding:.38rem .5rem}}
`;

// Serialized as a function so browser code can use ordinary JavaScript
// syntax and shares no Node globals.
function atlas(servicePath){
  const $=id=>document.getElementById(id);
  const {pathTurns,rules,terrain,exclusions,controlPoints,crs,finds,sources,tasks,briefs,plates,scene}=JSON.parse($('data').textContent);
  const records=new Map(finds.map(f=>[f.id,f]));
  const refs=new Map(sources.map(s=>[s.id,s]));
  const work=new Map(finds.map(f=>[f.id,[]]));
  const byKey=new Map(tasks.map(t=>[t.key,t]));
  for(const t of tasks)work.get(t.id).push(t);
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const capital=s=>s[0].toUpperCase()+s.slice(1);
  const citation=(source,title)=>'<a href="'+escape(source.url)+'" target="_blank" rel="noopener noreferrer">'+escape(title??source.title)+'</a>';
  const sourceFor=id=>terrain.sources.find(r=>r.id===id);
  const bookSections={
    standards:()=>'<p class="note">Check the phase, location, materials and use separately. A date for one wall does not establish the date of a doorway, roof or drain.</p>'+
      rules.map((r,i)=>'<h3>'+String(i+1).padStart(2,'0')+' · '+capital(escape(r.id.replaceAll('-',' ')))+'</h3><p>'+escape(r.text)+' '+citation(r,'Source')+'</p>').join(''),
    reserved:()=>'<p>'+escape(exclusions.purpose)+'</p>'+exclusions.excluded_monuments.map(r=>
      '<details><summary>'+escape(r.name)+'</summary><h3>'+escape(r.actual_date)+'</h3><p>'+escape(r.what_stood_in_406bce)+'</p>'+
      r.sources.map(s=>'<p>'+citation(s)+'<small>'+escape(s.locator)+'</small></p>').join('')+'</details>').join(''),
    ground:()=>'<h3>Source of the relief</h3><p>'+citation(sourceFor('cop-dem'))+' · Modern radar surface, WGS84 and EGM2008. The city uses a resampled and reshaped grid. Its sea plane is at zero. The configured −1.5 m adjustment is inactive.</p>'+
      terrain.constraints.map(c=>'<p>'+escape(c.text)+' '+citation(sourceFor(c.source),'Source')+'</p>').join('')+
      '<h3>Survey and model records</h3>'+terrain.scans.map(s=>'<p>'+citation(sourceFor(s.source),s.site)+' · '+escape(s.method)+'<small>'+(s.ingested?'Used in scene':'Reference only')+'</small>'+escape(sourceFor(s.source).note)+'</p>').join('')+
      '<details><summary>File provenance · SHA-256</summary>'+terrain.assets.map(a=>'<p>'+escape(a.path)+'<small>'+a.sha256+'</small></p>').join('')+'</details>',
    ties:()=>'<p class="note">'+controlPoints.length+' published locations. The digits preserve the source. Each point may refer to part of a site, a district or a modern landmark. A difference from the scene centre is not an excavation tolerance.</p>'+
      '<p>Origin '+crs.lat+'° N, '+crs.lon+'° E · '+escape(crs.axes)+' in metres.</p>'+
      controlPoints.map(t=>{
        const f=records.get(t.id),off=f.marker.offset;
        return '<div class="coords"><div><button data-id="'+escape(t.id)+'">'+escape(f.name)+'</button><small>'+
          t.lat+'° N · '+t.lon+'° E'+(off!=null?' · scene difference '+off.toFixed(2)+' m':'')+'</small></div>'+citation(t,'Source')+'</div>';
      }).join(''),
  };
  const openSection=key=>{
    for(const id of Object.keys(bookSections))$(id).setAttribute('aria-current',String(key===id));
    $('bookBody').innerHTML=bookSections[key]();$('bookBody').scrollTop=0;
  };
  for(const id of Object.keys(bookSections))$(id).onclick=()=>openSection(id);
  $('openBook').onclick=()=>{openSection('standards');$('book').showModal()};
  $('book').addEventListener('click',e=>{if(e.target.closest('[data-id]'))$('book').close()});
  const phases={reference:'Reference',compatible:'Compatible',uncertain:'Date unclear',excluded:'Out of period'};
  const titleCase={date:'Verify date',locate:'Locate',plan:'Trace plan',build:'Build',review:'Review'};
  const fit=f=>`<span class="${escape(f.fit)}">${phases[f.fit]}</span>`;
  const basis={area:'Approximate search area',model:'Scene hypothesis',fitted:'Plan fit',gazetteer:'Published locality',measured:'Measured',unplaced:'No defensible position'};
  for(const f of finds)f.position=f.marker?.precision??'unplaced';
  const queryFields=['area','kind','fit','status','position'];
  for(const key of queryFields){
    const data=key==='status'?tasks:finds;
    for(const value of [...new Set(data.map(f=>f[key]))].sort()){
      const count=new Set(data.filter(f=>f[key]===value).map(f=>f.id)).size;
      $(key).add(new Option((key==='fit'?phases[value]:key==='position'?basis[value]:capital(value))+' ('+count+')',value));
    }
  }
  $('totals').textContent=`${finds.length} records · ${finds.filter(f=>f.marker).length} mapped · ${tasks.filter(t=>t.status==='done').length} of ${tasks.length} stages submitted`;
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const searchable=new Map(finds.map(f=>[f.id,normalize([
    ...Object.values(f),f.marker?.precision,...f.sources.map(id=>refs.get(id).title),
    ...work.get(f.id).flatMap(t=>[t.key,t.status,...Object.values(t.entry??{})]),
  ].join(' '))]));
  const {houses,roads,streams,landmarks,walls,gates,fitted,auditedPlots,unservedCenters,blockedCenters}=scene;
  const paths=scene.paths.map((p,i)=>({...p,pts:pathTurns[i]??p.pts}));
  const placements={
    block:'Fitted to the South Stoa. Room outlines follow a restored plan. The two western courts are particularly uncertain.',
    industrial:'Approximate position and rotation. Room lines interpret Young’s first-period plan. Most doorway widths are estimates.',
    kerameikos:'Approximate position beside the city wall. The wings and court are provisional pending registration of Knigge’s plate 4.',
    south_slope:'A conduit and a break in the building line suggest a passage. The course shown is inferred.',
    southern_fork:'The diagonal connects separate observations in the model. Continuity in 406 BCE is uncertain.',
    west_melite_street:'Compare only the eastern end where it links the two house lanes. The remainder is a modeling assumption.',
    apollodorou:'Only a short stretch at the junction survives. The model extends this street to a conjectural connection.',
  };
  const group=(site,name,refs)=>({id:site,site,name,refs,group:true,
    pts:fitted.filter(b=>b.site===site).flatMap(b=>b.outline)});
  const features=[
    group('block','Areopagus courtyard block',['agora-north-block']),
    ...fitted.map(b=>({id:b.id,site:b.site,name:records.get(b.id)?.name??b.id,pts:b.outline,refs:[b.id]})),
    group('industrial','Industrial district houses C and D',fitted.filter(b=>b.site==='industrial').map(b=>b.id)),
    ...roads];
  $('route').add(new Option('Inspect a street or house…',''));
  for(const f of features)$('route').add(new Option(f.name,f.id));
  const anchor=location.hash.slice(1);
  let selected=records.has(anchor)?anchor:finds[0]?.id;
  let matched=[];
  function showTask(t){
    const e=t.entry;
    const note=e?.note?`<p>${escape(e.note)}</p>`:'';
    const owner=e?.owner?' · '+escape(e.owner):'';
    const prior=t.needs.length?'<p>Requires '+t.needs.map(k=>`<button class="link" data-id="${escape(byKey.get(k).id)}">${escape(k)} · ${escape(byKey.get(k).status)}</button>`).join(' ')+'</p>':'';
    const file=e?.file?`<code>${escape(e.file)}</code>`:'';
    return `<details ${t.status===$('status').value||['active','ready','blocked','stale'].includes(t.status)?'open':''}>
      <summary><span class="${escape(t.status)}">${capital(t.status)}</span>${titleCase[t.stage]}${owner}</summary>
      <p>${escape(briefs[t.stage])}</p><code>${escape(t.key)}</code>${note}${file}${prior}</details>`;
  }
  const marked=finds.filter(f=>f.marker);

  const citeLink=f=>'<button class="link" data-id="'+escape(f.id)+'">'+escape(f.name)+'</button>';
  const colorFor=f=>f.fit==='excluded'||f.marker.precision==='model'?'#b9c3c7':f.marker.precision==='area'||f.fit==='uncertain'?'#f7c273':'#8ce8c8';
  function research(f){
    const m=f.marker;
    if(!m)return '<p class="note">No defensible map position. '+escape(f.locate??'')+'</p>'+
      (f.assessment?'<h3>Dating assessment</h3><p>'+escape(f.assessment)+'</p>':'')+
      (f.plan?'<h3>Interpretation</h3><p>'+escape(f.plan)+'</p>':'');
    const [lon,lat]=m.wgs84,[x,z]=m.point;
    const nearby=marked.filter(t=>t.id!==f.id).map(t=>[t,Math.hypot(t.marker.point[0]-x,t.marker.point[1]-z)])
      .sort((a,b)=>a[1]-b[1]).filter(([,d],i)=>d<250&&(i<5||d<1));
    const related=marked.filter(t=>t.id!==f.id&&t.sources.some(k=>f.sources.includes(k))&&!nearby.some(([r])=>r.id===t.id)).slice(0,4);
    return '<div class="note"><strong style="color:'+colorFor(f)+'">'+basis[m.precision]+'</strong>'+
      '<p>'+lat.toFixed(6)+'° N &nbsp; '+lon.toFixed(6)+'° E</p><p>Model X '+x.toFixed(1)+' · Z '+z.toFixed(1)+' m</p>'+
      (m.uncertainty?'<p>Search radius '+m.uncertainty+' m · interpretive</p>':'')+
      (m.offset>0?'<p>Scene point '+m.offset.toFixed(1)+' m from reference</p>':'')+
      '<button id="focus">Locate</button>'+(parent!==window?'<button id="guide">Guide me</button>':'')+'</div>'+
      (f.locate?'<h3>Registration</h3><p>'+escape(f.locate)+'</p>':'')+
      (f.plan?'<h3>Reconstruction</h3><p>'+escape(f.plan)+'</p>':'')+
      (f.assessment?'<h3>Dating assessment</h3><p>'+escape(f.assessment)+'</p>':'')+
      '<details class="related"><summary>Nearby locations · '+nearby.length+'</summary>'+nearby.map(([t,d])=>citeLink(t)+' '+Math.round(d)+' m').join('')+'</details>'+
      (related.length?'<details class="related"><summary>Shared sources</summary>'+related.map(citeLink).join('')+'</details>':'');
  }
  function detail(){
    const f=records.get(selected),panel=$('record');
    panel.scrollTop=0;
    if(!f){panel.innerHTML='<h2>No selection</h2><p>Clear a filter to see the evidence.</p>';return}
    const list=work.get(f.id),plate=plates[f.id];
    const links=features.filter(item=>item.refs.includes(f.id));
    const compare=i=>i?'compare-'+i:'compare';
    const cite=f.sources.map(id=>{
      const s=refs.get(id),url=new URL(s.url);
      if(!['https:','http:'].includes(url.protocol))return '';
      return `<li><a target="_blank" rel="noopener noreferrer" href="${escape(url.href)}">${escape(s.title)}</a>${s.locator?' · '+escape(s.locator):''}</li>`;
    }).join('');
    panel.innerHTML=`<h2>${escape(f.name)}</h2>
      <div class="meta">${fit(f)} · ${escape(f.kind)} · ${escape(f.area)}</div>
      <div class="sub">${escape(f.id)}</div>
      ${research(f)}
      ${links.length?links.map((l,i)=>`<button class="compare" id="${compare(i)}">Compare ${links.length===1?'scene geometry':escape(l.name)}</button>`).join(''):'<p class="sub">No separate scene comparison available.</p>'}
      ${plate?`<figure class="plate"><h3>${escape(plate.title)}</h3>${plate.svg}<figcaption>${escape(plate.caption)}</figcaption></figure>`:''}
      <h3>Period</h3><p>${escape(f.period)}</p>
      <h3>Location</h3><p>${escape(f.location)}</p>
      <h3>Evidence</h3><p>${escape(f.evidence)}</p>
      ${f.findings?f.findings.map(t=>'<details><summary>'+escape(t.subject)+'</summary><p>'+escape(t.evidence)+'</p><p>'+escape(t.status)+' · '+escape(t.model)+'</p></details>').join(''):''}
      ${f.studyLinks?'<h3>Wall study links</h3>'+f.studyLinks.map(id=>citeLink(records.get(id))).join(' '):''}
      <h3>Limits of reconstruction</h3><p>${escape(f.limits)}</p>
      <h3>Sources</h3><p class="refs">${escape(f.locator)}</p><ul class="refs">${cite}</ul>
      <h3>Work queue${list.length?' · '+list.filter(t=>t.status==='done').length+' of '+list.length+' complete':''}</h3>
      ${list.length?list.map(showTask).join(''):f.reference?'<p>Reference layer, outside the excavation queue.</p>':'<p>Excluded from the 406 BCE work queue.</p>'}
      <p class="sub">Read-only snapshot. Run <code>npm run reconstruct -- atlas</code> after changing the project journal to refresh it.</p>`;
    if(f.marker){
      $('focus').onclick=()=>{focusSite(f);$('map').scrollIntoView({block:'center'})};
      if($('guide'))$('guide').onclick=()=>parent.postMessage({type:'athens-pin',id:f.id,name:f.name,reference:f.marker.point,point:f.marker.scene??f.marker.point,basis:basis[f.marker.precision],
        uncertainty:f.marker.uncertainty,fit:f.fit,viewpoint:f.kind==='harbour'},location.origin);
    }
    links.forEach((link,i)=>{
      $(compare(i)).onclick=()=>{
        inspect(link);
        $('map').scrollIntoView({block:'center'});
      };
    });
  }
  function choose(id,reveal=false){
    selected=id;
    for(const el of $('list').querySelectorAll('button'))el.setAttribute('aria-current',String(el.dataset.id===id));
    detail();
    if(reveal){
      focusSite(records.get(id));
      history.replaceState(null,'','#'+(selected??''));
      if(matchMedia('(max-width:1050px)').matches)$('record').scrollIntoView({block:'start'});
    }
  }
  function filter(){
    const terms=normalize($('query').value.trim()).split(/\s+/);
    const state=$('status').value;
    matched=finds.filter(f=>(!$('drawings').checked||plates[f.id])&&['area','fit','kind','position'].every(k=>!$(k).value||f[k]===$(k).value)&&
      (!state||work.get(f.id).some(t=>t.status===state))&&terms.every(w=>searchable.get(f.id).includes(w)));
    $('count').textContent=`${matched.length} of ${finds.length} records`;
    $('list').innerHTML=matched.map(f=>{
      const t=work.get(f.id).find(t=>state?t.status===state:t.status!=='done');
      const step=t?titleCase[t.stage]+' · '+escape(t.status):f.reference?'Map record':f.fit==='excluded'?'No tasks':'Complete';
      const owner=t?.entry?.owner?' · '+escape(t.entry.owner):'';
      return `<button data-id="${escape(f.id)}"><strong>${escape(f.name)}</strong><small>${escape(f.area)} · ${escape(f.kind)}</small><small>${fit(f)} · ${step}${owner}</small></button>`;
    }).join('')||'<p>No records match. Reset filters or try a place name.</p>';
    $('list').scrollTop=0;
    parcel=-1;choose(matched.find(f=>f.id===selected)?.id??matched[0]?.id);schedule();
    const current=$('list').querySelector('[aria-current=true]');
    if(current)$('list').scrollTop=current.offsetTop-$('list').offsetTop;
  }
  function clear(){
    $('drawings').checked=false;
    for(const k of [...queryFields,'query'])$(k).value='';
    filter();
  }
  $('query').oninput=filter;
  $('drawings').onchange=filter;
  for(const k of queryFields)$(k).onchange=filter;
  $('clear').onclick=clear;
  document.addEventListener('click',event=>{
    const b=event.target.closest('button[data-id]');
    if(!b)return;
    const id=b.dataset.id;
    if(!matched.some(f=>f.id===id))clear();
    choose(id,true);
    if(!$('list').contains(b)){
      const row=$('list').querySelector('[aria-current=true]');
      if(row)$('list').scrollTop=row.offsetTop-$('list').offsetTop;
    }
  });
  const canvas=$('map'),ctx=canvas.getContext('2d'),base=new Image(),basin=new Image();
  let parcel=-1,hover=null,itinerary=null;
  let cx=-120,cz=-110,scale=1,w=0,h=0,active,span=1900;
  let dragging,scheduled=false;
  // Classify whole plots after accounting for usable secondary entrances.
  // Group by local 50 m squares, never by archaeological district or find.
  const blocked=new Set(blockedCenters.map(p=>p.join(',')));
  const cells=new Map();
  const gaps=unservedCenters.map(([x,z])=>{
    const left=50*Math.floor(x/50),top=50*Math.floor(z/50),key=left+','+top;
    if(!cells.has(key))cells.set(key,{left,top,key,count:0,blocked:0});
    const cell=cells.get(key),noStart=blocked.has(x+','+z);
    cell.count++;
    if(noStart)cell.blocked++;
    return {x,z,noStart};
  });
  const rank=[...cells.values()].sort((a,b)=>b.count-a.count||b.blocked-a.blocked||a.top-b.top||a.left-b.left);
  $('gap-count').textContent=gaps.length;
  $('census').textContent=`${gaps.length} of ${auditedPlots} modeled plots inside the wall lack a street connection.`;
  $('isolated').textContent=`○ ${gaps.length-blocked.size} isolated`;
  $('blocked').textContent=`× ${blocked.size} all fronts blocked`;
  $('cell').add(new Option('Inspect 50 m squares by gap count…',''));
  for(const {key,count,blocked,left,top} of rank){
    $('cell').add(new Option(`${count} unconnected · ${blocked} blocked · centre (${left+25}, ${top+25})`,key));
  }
  // Clip by bounding box when inspecting one neighbourhood.
  for(const p of paths){
    const xs=p.pts.map(pt=>pt[0]),zs=p.pts.map(pt=>pt[1]);
    p.bounds=[Math.min(...xs)-1,Math.min(...zs)-1,Math.max(...xs)+1,Math.max(...zs)+1];
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
  function center(x,z,size){
    cx=x;cz=z;span=size;scale=Math.min(w,h)/size;schedule();
  }
  function inspect(f){
    active=f;itinerary=null;
    $('cell').value='';
    $('route').value=f?.id??'';
    $('refs').replaceChildren();
    $('placement').textContent=placements[f?.site??f?.id]??'';
    if(!f){center(-120,-110,1900);return}
    const xs=f.pts.map(p=>p[0]),zs=f.pts.map(p=>p[1]);
    const minX=Math.min(...xs),minZ=Math.min(...zs),maxX=Math.max(...xs),maxZ=Math.max(...zs);
    center((minX+maxX)/2,(minZ+maxZ)/2,Math.max(32,1.55*(maxX-minX),1.55*(maxZ-minZ)));
    const links=f.refs.filter(id=>records.has(id));
    $('refs').textContent=links.length?'Compare records ':'No matching evidence linked to this scene route.';
    for(const id of links){
      const button=document.createElement('button');
      button.className='link';button.dataset.id=id;button.textContent=id;$('refs').append(button);
    }
  }
  $('route').onchange=()=>inspect(features.find(f=>f.id===$('route').value));
  $('city').onclick=()=>{parcel=-1;inspect()};
  $('basin').onclick=()=>{inspect();center(-3400,1020,11300)};
  $('harbor').onclick=()=>{inspect();center(-6980,3600,3440)};
  const {parcels,roleText,activityText}=scene.life;
  const colorRole=r=>r==='well'?'#6ec8ec':r==='shrine'?'#d7a0e8':
      ['grain','bread','produce','wine','retail'].includes(r)?'#efbf69':
      ['home','oven'].includes(r)?'#819d89':'#d48861';
  for(const key of ['pins','study','workshops'])$(key).onchange=()=>{
    $('key').hidden=!$('workshops').checked;
    if($('workshops').checked)$('lots').checked=true;
    schedule();
  };
  function focusSite(f){
    parcel=-1;
    if(!f?.marker){schedule();return}
    inspect();$('pins').checked=true;
    const {point,geometry,uncertainty,scene}=f.marker;
    const extent=Math.max(...geometry.concat(scene?[scene]:[]).map(p=>Math.hypot(p[0]-point[0],p[1]-point[1])));
    center(...point,Math.min(29000,Math.max(95,2.6*extent,2.5*(uncertainty??0))));
  }
  // Local access evidence for inferred parcels stays separate from the
  // archaeological register. Angles face the entrance from the tested foot.
  const accessStudies={
    'lot-1473--6301':[1349,'141.46280,-636.17701,-2.36903,0.04',
      'Four risers leave room for the turn toward path 1125. The textile workspace has no known public counter.','blocked'],
    'lot--7449--6121':[1538,'-747.89447,-620.28798,-2.79592,0.04',
      'Nine risers face the lane to 1446. This pottery yard has no known public counter. A wide water load met a cart farther along the route.','blocked'],
    'lot--4827-1892':[7497,'-480.11569,181.74563,2.81045,0.04',
      'Six steps lead out toward the shared turn on path 7494. The high risers still need a walking inspection.','blocked'],
    'lot-1375-3299':[8576,'144.60150,324.52086,2.22164,0.04',
      'The leather workshop faces a six-step flight. The connection to 8500 ends outside. Access to the yard is unconfirmed.','blocked'],
    'lot--3957-3425':[8624,'-405.29160,341.77768,-1.74345,0.04',
      'Turn beyond the ninth step to reach path 10581. The narrowest point leaves just 8 mm beyond the planned clearance.','blocked'],
    'lot--3377-5615':[9747,'-337.64121,571.09541,-0.97725,0.04',
      'The stair turns before meeting path 9692. A wide water load brushed a wall farther along the route.','blocked'],
    'lot--6482--6049':[1458,'-640.11928,-604.20916,1.76316,0.04',
      'Two short flights share a tight approach. Turn north between them to join the lane outside 1460.'],
    'lot--6642-1413':[6978,'-672.91269,141.69274,-2.53785,0.04',
      'Pass the end of the turned stair, then follow its west side to the bend beyond 7069.'],
    'lot-1154-2780':[8122,'122.14257,273.75988,2.36374,0.04',
      'Step clear of the last tread before turning around the opposite stair toward 8028.'],
    'lot--2152-3035':[8190,'-226.41056,303.80868,-1.83084,-0.10',
      'Two bends screen the household from the lane. Inside, a quern and a bowl stand beneath the shade. The rear entrance serves this household only.']
  };
  function entranceStudy(id){
    const study=accessStudies[id];
    if(!study)return '';
    const [landing,spot,text,trial]=study;
    const court=landing===8190;
    const plan=trial==='blocked'?'blocked-fits-20261218':court?'rear-court-trial-20261218':'lane-probe-20261218';
    const report=trial==='blocked'?'BLOCKED-FITS':court?'KOLLYTOS-COURT':'LANE-PROBE';
    return '<h3>Entrance '+landing+' · inferred</h3><p>'+text+
      ' The plan and its use are conjectural.</p><p><a target="_blank" rel="noopener" href="coordination/visuals/'+plan+'.png">Measured plan</a> · '+
      '<a target="_blank" rel="noopener" href="coordination/'+report+'.md">Study notes</a>'+
      (location.protocol.startsWith('http')?'<br><a href="../?spot='+spot+'&amp;hour=9.5&amp;people=0" target="_blank" rel="noopener">Walk from this entrance</a>':'')+'</p>';
  }
  function workAccess(lot){
    if(!lot)return '';
    return lot[6]?'Street-facing workshop. Open hours and entry are unknown.':
      'Workshop off the street. The route shows proximity only. Trade, employment and permission to enter are unknown.';
  }
  function showLot(i,move){
    parcel=i;active=null;selected=undefined;itinerary=null;
    $('route').value='';$('refs').replaceChildren();$('placement').textContent='';
    $('list').querySelector('[aria-current=true]')?.setAttribute('aria-current','false');
    const [id,district,role,area,road,gap,publicDoor,length,activity,counter,near,kiln,accessType,accessReason,walks]=parcels[i];
    const [x,z]=houses[i],title=roleText[role];
    const passage=length==null?'Outside the residential routing audit':length===-2?'No usable entrance found':
      length===-1?'Unconfirmed path to the street':length===0?'Threshold on the path network':Math.round(length)+' m along a modeled path to the street';
    const visits=walks.concat(scene.life.network.goods.map(goods=>goods[i]));
    const links=[0,1,2,5,6,4].map(k=>{
      const [fallback,direct]=near[k]??[-1,null];
      const [destination,distance]=visits[k],routed=destination>=0&&distance!=null;
      const j=routed?destination:fallback;
      const category=['Water','Worship','Grain','Bread or produce','Craft work','Bread','Produce'][k];
      if(j<0)return '<p>'+category+' · no verified path</p>';
      const text=i===j?'here':routed?Math.round(distance)+' m by path':direct+' m straight line';
      return '<div class="trip"><button class="link" data-lot="'+j+'">'+category+' · '+text+'</button>'+
        (routed&&i!==j?'<button data-path="'+k+'" aria-label="Show route to '+category+'">Trace</button>':'')+'</div>'+
        (k===4?'<p class="sub">'+workAccess(parcels[j])+'</p>':'');
    }).join('');
    $('record').innerHTML='<h2>'+escape(title[0])+'</h2><div class="meta">Inferred use · '+escape(district.replaceAll('_',' '))+'</div>'+
      '<div class="sub">'+escape(id)+'</div><div class="note">Modeled plot · '+area+' m² gross footprint<br>'+escape(passage)+(accessType?'<br>'+capital(accessType)+' · '+escape(accessReason):'')+'</div>'+
      '<h3>Why here</h3><p>'+escape(title[1])+' '+(road?'The nearest candidate is '+escape(roads.find(r=>r.id===road)?.name??road)+
      ', about '+gap+' m from the front threshold. '+(publicDoor?'The entrance faces the street.':'Access may turn through a lane.'):'')+
      (role==='pottery'?' The closest firing yard is '+kiln+' m away.':'')+'</p>'+
      (activity||counter?'<h3>Visible details</h3><p>'+escape(counter?'Street display · '+role:activityText[activity])+'</p>':'')+
      entranceStudy(id)+
      (id==='lot--6642-1413'?'<p><a href="coordination/visuals/koile-6978-20261218.png" target="_blank" rel="noopener">Why the produce walk doubles back</a> · <a href="coordination/KOILE-6978.md" target="_blank" rel="noopener">Route study</a></p>':'')+
      (id==='lot-1154-2780'?'<p><a href="coordination/visuals/peripatos-bend-20261218.png" target="_blank" rel="noopener">Passing the cart on the bread walk</a> · <a href="coordination/PERIPATOS-BEND.md" target="_blank" rel="noopener">Walking tests</a></p>':'')+
      '<h3>Nearby support</h3><div class="related">'+links+'</div><p class="sub">Path distances follow modeled landings and streets to the closest connected service. Straight lines only show proximity where a route is missing. Arrivals stop at an outside landing. Crowds, closed doors and steps can still limit access. Waste disposal is unresolved.</p>'+
      (scene.life.neighbors[i].length?'<h3>Neighbouring plots</h3><p class="sub">Centre to centre. Shared access is unconfirmed.</p>'+
       scene.life.neighbors[i].map(([j,m])=>'<button class="link" data-lot="'+j+'">'+escape(roleText[parcels[j][2]][0])+' · '+m+' m</button>').join(' '):'')+
      '<h3>Interpretation</h3><p>The model uses frontage, site size, water access, slope and local work. Household status, occupants and income are unknown.</p>'+
      '<p><a target="_blank" rel="noopener" href="https://doi.org/10.1017/9780511979262.005">Nevett · Athenian housing</a><br><a target="_blank" rel="noopener" href="https://doi.org/10.1017/9781108614054.016">Lewis · Labour and employment</a></p>';
    $('record').scrollTop=0;
    $('record').querySelectorAll('button[data-lot]').forEach(b=>b.onclick=()=>showLot(Number(b.dataset.lot),true));
    $('record').querySelectorAll('button[data-path]').forEach(b=>b.onclick=()=>{
      const k=Number(b.dataset.path),[j,d]=visits[k];
      const pts=servicePath(scene.life.network,i,k);
      if(!pts.length)return;
      inspect({id:'',pts,refs:[]});
      itinerary={pts,j};
      $('placement').textContent='Gold start · Mint destination · '+d+' m estimated on foot';
      $('refs').textContent=k===4?workAccess(parcels[j]):'Modeled connections. A moving walk can expose obstacles.';
      $('map').scrollIntoView({block:'center'});
    });
    $('workshops').checked=$('lots').checked=true;$('key').hidden=false;
    if(move)center(x,z,138);else schedule();
    history.replaceState(null,'','#'+id);
    if(matchMedia('(max-width:1050px)').matches)$('record').scrollIntoView({block:'start'});
  }
  function hitPin(e){
    if(!$('pins').checked)return;
    const hits=[];
    for(const f of matched){
      if(!f.marker)continue;
      const [x,z]=f.marker.point;
      const d=Math.hypot((x-cx)*scale+w/2-e.offsetX,(z-cz)*scale+h/2-e.offsetY);
      if(d<9)hits.push({f,d});
    }
    return hits.sort((a,b)=>a.d-b.d)[0]?.f;
  }
  $('agora').onclick=()=>{inspect();center(-353,-369,495)};
  for(const id of ['block','industrial','kerameikos']){
    $(id).onclick=()=>inspect(features.find(f=>f.id===(id==='kerameikos'?'east-z2':id)));
  }
  $('lots').onchange=schedule;
  $('paths').onchange=schedule;
  $('gaps').onchange=()=>{
    $('audit').hidden=!$('gaps').checked;
    if($('audit').hidden)$('cell').value='';
    schedule();
  };
  $('cell').onchange=()=>{
    const key=$('cell').value,cell=cells.get(key);
    inspect();
    if(!cell)return;
    $('cell').value=key;
    center(cell.left+25,cell.top+25,78);
  };
  function zoom(mult,x=w/2,z=h/2){
    const next=Math.min(30000,Math.max(17,span/mult));
    const d=(span-next)/Math.min(w,h);
    center(cx+(x-w/2)*d,cz+(z-h/2)*d,next);
  }
  $('in').onclick=()=>zoom(1.7);$('out').onclick=()=>zoom(1/1.7);
  canvas.onkeydown=e=>{
    const delta=span*.15;
    switch(e.key){
      case '+':case '=':zoom(1.6);break;
      case '-':zoom(1/1.6);break;
      case 'ArrowUp':cz-=delta;break;
      case 'ArrowDown':cz+=delta;break;
      case 'ArrowLeft':cx-=delta;break;
      case 'ArrowRight':cx+=delta;break;
      case 'Home':inspect();break;
      default:return;
    }
    e.preventDefault();schedule();
  };
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.21),e.offsetX,e.offsetY);
  },{passive:false});
  canvas.onpointerdown=e=>{
    dragging=[e.clientX,e.clientY,cx,cz];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointerleave=()=>{$('tip').hidden=true;hover=null;schedule()};
  canvas.onpointermove=e=>{
    if(!dragging){
      hover=hitPin(e);
      $('tip').hidden=!hover;
      if(hover)$('tip').textContent=hover.name+' · '+basis[hover.marker.precision];
      canvas.style.cursor=hover?'pointer':'grab';
      schedule();return;
    }
    const [x,y,u,v]=dragging;
    cx=u-(e.clientX-x)/scale;cz=v-(e.clientY-y)/scale;schedule();
  };
  canvas.onpointercancel=()=>dragging=null;
  canvas.onpointerup=e=>{
    if(!dragging)return;
    const [x,y]=dragging;dragging=null;
    if(Math.hypot(e.clientX-x,e.clientY-y)>4)return;
    const u=(e.offsetX-w/2)/scale+cx,v=(e.offsetY-h/2)/scale+cz;
    const hit=hitPin(e);
    if(hit){choose(hit.id,true);return}
    if($('lots').checked)for(const [i,[a,b,dx,dz,r]] of houses.entries()){
      const c=Math.cos(r),s=Math.sin(r),x=u-a,z=v-b;
      if(Math.abs(c*x-s*z)<dx&&Math.abs(s*x+c*z)<dz){showLot(i,false);return}
    }
    let best,dist=Infinity;
    for(const f of features){
      if(f.group)continue;
      if(f.site){
        // Winding test for irregular houses, including the common C/D wall.
        let inside=false;
        for(let i=0,j=f.pts.length-1;i<f.pts.length;j=i++){
          const [a,b]=f.pts[i],[c,d]=f.pts[j];
          if((b>v)!==(d>v)&&u<a+(c-a)*(v-b)/(d-b))inside=!inside;
        }
        if(inside){best=f;break}
        continue;
      }
      for(let i=1;i<f.pts.length;i++){
        const [a,b]=f.pts[i-1],[c,d]=f.pts[i],dx=c-a,dz=d-b;
        const t=Math.min(1,Math.max(0,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz||1)));
        const gap=Math.hypot(u-a-dx*t,v-b-dz*t);
        if(gap<dist&&gap<8/scale+(f.width??0)*.5){dist=gap;best=f}
      }
    }
    if(best)inspect(best);
  };
  function draw(){
    scheduled=false;
    const dpi=canvas.width/w;
    ctx.setTransform(dpi,0,0,dpi,0,0);
    ctx.fillStyle='#1b2826';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-cx,-cz);
    if(basin.naturalWidth)ctx.drawImage(basin,-15000,-15000,30000,30000);
    if(base.naturalWidth)ctx.drawImage(base,-1200,-1200,2400,2400);
    ctx.lineJoin='round';
    const line=(points,color,width,min=1,fill)=>{
      ctx.beginPath();
      for(const [x,z] of points)ctx.lineTo(x,z);
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      if(!color)return;
      ctx.lineWidth=Math.max(min/scale,width);ctx.strokeStyle=color;ctx.stroke();
    };
    const rect=(x,z,a,b,angle,fill)=>{
      ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.fillStyle=fill;
      ctx.fillRect(-a,-b,2*a,2*b);ctx.restore();
    };
    const dot=(x,z,r,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();
    };
    if($('lots').checked)for(const [i,[x,z,a,b,r]] of houses.entries()){
      if(Math.abs(x-cx)*scale>w/2+30*scale||Math.abs(z-cz)*scale>h/2+30*scale)continue;
      rect(x,z,a,b,-r,i===parcel?'#fff0bd':$('workshops').checked?colorRole(parcels[i][2]):'#89937f80');
    }
    if($('paths').checked)for(const {pts,width,bounds:[a,b,c,d]} of paths){
      if((a-cx)*scale>w/2||(b-cz)*scale>h/2||(cx-c)*scale>w/2||(cz-d)*scale>h/2)continue;
      line(pts,'#d6bdfcd4',width,.8);
    }
    for(const s of streams)line(s.pts,'#8bbfcd',s.width,1.85);
    for(const f of roads)line(f.pts,f.local?'#fa966b':'#dbbc7e',f.width,f.local?2:1.35);
    for(const f of marked)if(f.id.startsWith('port-')&&f.marker.shape==='line'){
      const street=f.kind==='street';
      line(f.marker.geometry,street?'#dbbc7e':'#d6e0ce',street?3:1,street?1.4:1);
    }
    for(const wall of walls)line(wall,'#dadfcd',3,2.2);
    for(const {point:[x,z]} of gates)dot(x,z,Math.max(4,3/scale),'#f9f3dc');
    for(const {enu:[x,z],bearingDeg,W,D,radius} of landmarks){
      if(W&&D)rect(x,z,W/2,D/2,bearingDeg*Math.PI/180,'#f4e6c8');
      else dot(x,z,radius??Math.max(2,2.5/scale),'#f4e6c8');
    }
    for(const q of scene.quarters)line(q.outline,'#80ca94',.4,.8,'#589777');
    if($('study').checked){
      for(const f of marked)if(f.id==='circuit-trace'||f.id.startsWith('long-')&&f.marker.shape==='line')line(f.marker.geometry,'#ef936e',2,2.1);
      else if(f.id.startsWith('approach-')||f.id==='road-phaleron-approach'){
        if(f.marker.precision==='area')ctx.setLineDash([5/scale,5/scale]);
        line(f.marker.geometry,'#f1af8980',1.8,1);
        ctx.setLineDash([]);
      }
    }
    for(const house of fitted){
      line(house.outline,house.site==='block'?'#bbf1cd':null,.45,.7,'#659778');
      line(house.court,null,0,0,'#284c3c');
      for(const segment of house.lines)line(segment,'#bfe7c7',.33,.4);
      for(const door of house.doors)dot(...door,.57,'#ffeab9');
      if(house.post)dot(...house.post,.2,'#ffeab9');
    }
    if(active){
      if(active.width)line(active.pts,'#ffefae',active.width*.68,3);
      else for(const house of fitted)if(active.group?active.site===house.site:active.id===house.id)
        line([...house.outline,house.outline[0]],'#ffe09a',.27,2.2);
    }
    const picked=records.get(selected)?.marker;
    if(picked&&$('pins').checked){
      const {point:[x,z],geometry,shape,scene:rendered,uncertainty}=picked;
      if(shape!=='point')line(geometry,'#fff1b8',.45,2.7,shape==='polygon'?'#ffd4944a':null);
      ctx.setLineDash([5/scale,4/scale]);
      if(uncertainty){
        ctx.strokeStyle='#ffdcae';ctx.lineWidth=1.4/scale;ctx.beginPath();
        ctx.arc(x,z,uncertainty,0,2*Math.PI);ctx.stroke();
      }
      if(rendered){
        line([[x,z],rendered],'#fff7eb',0,1.7);dot(...rendered,4.4/scale,'#e9826d');
      }
      ctx.setLineDash([]);
    }
    if($('pins').checked)for(const f of matched){
      if(!f.marker)continue;
      const [x,z]=f.marker.point;
      const r=f.id===selected||hover===f?6:span>3200?1.9:span>700?2.9:4;
      dot(x,z,(r+1)/scale,'#121e21');dot(x,z,r/scale,selected===f.id?'#fff6c6':colorFor(f));
    }
    if(itinerary&&parcel>=0){
      const {pts,j}=itinerary;
      line(pts,'#102628',1.45,6);line(pts,'#fff0aa',.75,3);
      const [x,z,a,b,r]=houses[j];
      rect(x,z,a,b,-r,'#66e1bd');
      dot(...pts[0],6/scale,'#ffd461');dot(...pts.at(-1),6/scale,'#50ffca');
    }
    if($('gaps').checked){
      const cell=cells.get($('cell').value);
      if(cell){
        const {left:x,top:z}=cell;
        ctx.setLineDash([5/scale,4/scale]);
        line([[x,z],[x+50,z],[x+50,z+50],[x,z+50],[x,z]],'#ffe8b8',0,1.4);
        ctx.setLineDash([]);
      }
      const r=Math.min(6,Math.max(2,scale*1.6))/scale;
      for(const {x,z,noStart} of gaps){
        if(Math.abs(x-cx)*scale>w/2+8||Math.abs(z-cz)*scale>h/2+8)continue;
        dot(x,z,r+.9/scale,'#17241e');
        ctx.strokeStyle=noStart?'#ff9489':'#79ead9';ctx.lineWidth=1.7/scale;
        ctx.beginPath();
        if(noStart){
          ctx.moveTo(x-r,z-r);ctx.lineTo(x+r,z+r);
          ctx.moveTo(x-r,z+r);ctx.lineTo(x+r,z-r);
        }else ctx.arc(x,z,r,0,Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    const label=(t,x,y,color='#fff7e6',font='13px system-ui')=>{
      ctx.font=font;ctx.lineWidth=3.2;ctx.strokeStyle='#1a2622';ctx.strokeText(t,x,y);
      ctx.fillStyle=color;ctx.fillText(t,x,y);
    };
    const occupied=[[w-31,38,19,31],[w-32,h-53,27,50],[65,h-25,65,25]];
    const at=(t,x,z,offset=0,font='italic 16px Georgia')=>{
      const a=(x-cx)*scale+w/2,b=(z-cz)*scale+h/2+offset;
      ctx.font=font;
      const r=ctx.measureText(t).width/2+4;
      if(a<r||a>w-r||b<10||b>h-10)return;
      if(occupied.some(([u,v,k,l])=>Math.abs(u-a)<k+r&&Math.abs(v-b)<l+11))return;
      label(t,a,b,'#fff7e6',font);
      occupied.push([a,b,r,11]);
    };
    if($('pins').checked){
      for(const f of [hover,records.get(selected)])if(f?.marker)at(f.name.slice(0,55),...f.marker.point,-15,'bold 13px system-ui');
      for(const f of matched)if(f.marker&&(span<450||f.kind==='harbour'||(span<2100&&f.kind==='gate')))at(f.name.slice(0,36),...f.marker.point,-12,'12px system-ui');
    }
    if(span>=570){
      const names=[['Agora',-325,-400],['Acropolis',-10,-26],['Kerameikos',-710,-680],
        ['Pnyx',-640,0],['Olympieion',551,245],['Ilissos',187,703]];
      for(const name of names)at(...name);
    } else {
      if(span<89)for(const b of fitted){
        const mean=axis=>b.court.reduce((sum,p)=>sum+p[axis],0)/b.court.length;
        at(b.label,mean(0),mean(1),0,'600 12px system-ui');
      }
      for(const {enu:[x,z],name} of landmarks){
        if(span>310&&!['South Stoa I','Parthenon','Hephaisteion','Stoa Poikile','Tholos / Skias','Odeion of Pericles'].includes(name))continue;
        at(name,x,z,0,'13px Georgia');
      }
      for(const {point:[x,z],name} of gates)at(name,x,z,-12,'13px Georgia');
    }
    const meters=[1,2,5,10,20,50,100,200,500,1000].filter(n=>n*scale<=96).pop()??1;
    ctx.fillStyle='#15211d';ctx.fillRect(8,h-45,meters*scale+22,39);
    ctx.strokeStyle='#faebca';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(19,h-21);ctx.lineTo(19,h-16);ctx.lineTo(19+meters*scale,h-16);ctx.lineTo(19+meters*scale,h-21);ctx.stroke();
    label(meters+' m',19+meters*scale/2,h-31,'#faebca','12px system-ui');
    label('N',w-31,21);
    ctx.fillStyle='#fff2d6';ctx.beginPath();ctx.moveTo(w-31,32);ctx.lineTo(w-24,56);
    ctx.lineTo(w-31,51);ctx.lineTo(w-38,56);ctx.closePath();ctx.fill();
    $('out').disabled=span>=30000;$('in').disabled=span<=17;
  }
  filter();
  if(anchor==='bible')$('openBook').click();
  else if(records.has(anchor))focusSite(records.get(anchor));
  else if(anchor.startsWith('lot-')){
    const i=parcels.findIndex(p=>p[0]===anchor);
    if(i>=0)showLot(i,true);
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('book').open&&parent!==window)parent.postMessage({type:'athens-close'},location.origin);
  });
  basin.onload=schedule;basin.src=scene.basin;
  base.onload=schedule;base.src=scene.relief;
  new ResizeObserver(()=>{
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    const dpi=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
    center(cx,cz,span);
  }).observe($('frame'));
}
