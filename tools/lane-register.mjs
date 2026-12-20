// Read-only audit of the published atlas and the matching private solver report.
// No terrain initialisation, route solving, rewrites of source inputs or WebGL.
// --dry-run checks the live inputs. --write publishes once per route digest.
// The default command checks exact correspondence with the published issue.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ANCIENT_ROADS,roadTrace,roadWidthAt} from '../src/city/athens_master_plan.js';
import {districtStreets} from '../src/city/district-streets.js';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {directPoints,directCenters,routeLengths,directLengths,accessDoors,plotAccess,residentialPaths,routedLandings,routedCenters} from '../src/city/residential-paths.js';

const here=s=>new URL(s,import.meta.url);
const sources={};
function read(path){
  const text=readFileSync(here('../'+path),'utf8');
  sources[path]=createHash('sha256').update(text).digest('hex');
  return text;
}
const report=JSON.parse(read('out/reconstruction/residential-paths.json'));
const {scene,finds,pathTurns}=JSON.parse(read('docs/Reconstruction.html').split('id="data">')[1].split('</script>')[0]);
read('src/city/residential-paths.js');
const key=p=>p.map(x=>x.toFixed(3)).join(',');
const round=x=>+x.toFixed(2);
const {parcels}=scene.life;
const index=new Map(parcels.map((p,i)=>[p[15],i]));
const access=new Map(plotAccess.map(a=>[key(a.center),a]));
const omitted=parcels.filter(p=>!access.has(p[15]));
assert.equal(parcels.length,index.size);
assert.equal(access.size,report.plots.length);
assert.equal(scene.houses.length,parcels.length);
assert(omitted.every(p=>p[7]===null&&p[12]===null));
assert.deepEqual(scene.paths.slice(0,residentialPaths.length),residentialPaths);
// Match the historical solver geometry and the displayed walk separately.
const fit=eastBankWalk(residentialPaths);
assert.deepEqual(pathTurns,Object.fromEntries(fit.flatMap((p,i)=>p===residentialPaths[i]?[]:[[i,p.pts]])));
const summary=report.summary;
assert.equal(summary.routed,routedLandings.length);
assert.equal(summary.routed,residentialPaths.length);
assert.equal(summary.plots,report.plots.length);
assert.equal(summary.plots,scene.auditedPlots);
assert.equal(summary.alreadyOnRoute,directPoints.length);
assert.equal(summary.sideAccess,accessDoors.length);
assert.equal(summary.isolatedPockets,report.pockets.length);
assert.equal(summary.shared,fit.filter(p=>p.width>1.3).length);
const starts=new Map();
function attach(centres,points,lengths){
  assert.equal(centres.length,points.length);
  assert.equal(lengths.length,points.length);
  for(const [i,center] of centres.entries()){
    const k=key(center);
    if(!starts.has(k))starts.set(k,{points:new Set(),length:Infinity});
    const row=starts.get(k);
    // The solver keeps full precision on the angled stair exits. Match
    // the graphKey grid used to store nodes in household-routes.mjs.
    row.points.add(points[i].map(v=>Math.round(v*1e6)/1e6).join());
    row.length=Math.min(row.length,lengths[i]);
  }
}
attach(routedCenters,fit.map(p=>p.pts[0]),routeLengths);
attach(directCenters,directPoints,directLengths);
const roads=[...ANCIENT_ROADS.map(r=>({...r,pts:roadTrace(r)})),...districtStreets];
const references={};
for(const r of roads){
  const plot=scene.roads.find(s=>s.id===r.id);
  assert.deepEqual(plot.pts,r.pts);
  assert.equal(plot.width,r.width);
  references[r.id]=Object.fromEntries(plot.refs.map(id=>[id,finds.find(f=>f.id===id)?.fit??'unresolved']));
}
const boxes=scene.houses.map(([x,z,w,d,rot],i)=>{
  const [a,b]=parcels[i][15].split(',').map(Number);
  // A shifted building envelope still belongs to the same atlas array slot.
  assert(Math.hypot(a-x,b-z)<2.01);
  return {x,z,w,d,c:Math.cos(rot),s:Math.sin(rot),lot:parcels[i][0]};
});
const sides={
  ground:'Every eligible side panel also faces blocked or disconnected ground.',
  panel:'No uninterrupted wall panel suitable for a second entrance.',
  rise:'No suitable side panel with a safe stair rise on this slope.',
  conflict:'A sill or flight conflicts with a structure, a working approach or rising ground.'
};
const tests={
  start:'Survey the last tread, its two corners, slope and fixtures before testing any outward approach.',
  edge:'Keep the wall or water margin intact. Follow its same-side edge to an established crossing or street.',
  turn:'Reject the direct shortcut. Inspect connected open ground around the named building and keep private courts closed.',
  grade:'Resurvey the short separation for missed corners, grade breaks, drains and changing step heights.',
  perimeter:'Trace a way around the pocket perimeter from the existing street or shared wear. Check grade and intervening plots before any connection.'
};
const legs=items=>items.flatMap(({pts,...r},id)=>pts.slice(1).map((b,i)=>({a:pts[i],b,...r,id:r.id??id})));
const wear=legs(fit).filter(s=>s.width>1.3);
const streets=legs(roads.map(({id,pts})=>({id,pts})));
const barriers=legs([...scene.walls.map(pts=>({pts,kind:'wall',width:0})),
  ...scene.streams.map(({pts,width})=>({pts,kind:'water',width}))]);
function project([x,z],[a,b],[u,v]){
  const dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  return [a+dx*t,b+dz*t];
}
const dist=([x,z],[a,b])=>Math.hypot(x-a,z-b);
function nearest(p,lines){
  let d=Infinity,point,id,width;
  for(const s of lines){
    if(Math.min(s.a[0],s.b[0])>p[0]+d||Math.max(s.a[0],s.b[0])<p[0]-d||
       Math.min(s.a[1],s.b[1])>p[1]+d||Math.max(s.a[1],s.b[1])<p[1]-d)continue;
    const q=project(p,s.a,s.b),gap=dist(p,q);
    if(gap<d){d=gap;point=q;id=s.id;width=s.width}
  }
  return {id,point,d,width:width??roadWidthAt(roads.find(r=>r.id===id),...point)};
}
const side=([x,z],[a,b],[u,v])=>(a-x)*(v-z)-(b-z)*(u-x);
function lineGap(a,b,c,d){
  if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return 0;
  return Math.min(dist(a,project(a,c,d)),dist(b,project(b,c,d)),dist(c,project(c,a,b)),dist(d,project(d,a,b)));
}
// Exact in 2D on the rounded house rectangles only. A line passing this test
// may still hit a step, fixture, tree, terrace, monument or a change in grade.
function buildingGap(a,b,{x,z,c,s,w,d}){
  const local=([u,v])=>[(u-x)*c-(v-z)*s,(u-x)*s+(v-z)*c];
  const A=local(a),B=local(b);
  const inside=([u,v])=>Math.abs(u)<=w&&Math.abs(v)<=d;
  if(inside(A)||inside(B))return 0;
  const p=[[-w,-d],[w,-d],[w,d],[-w,d]];
  return Math.min(...p.map((q,j)=>lineGap(A,B,q,p[(j+1)%4])));
}
assert.equal(buildingGap([-2,0],[2,0],{x:0,z:0,w:1,d:1,c:1,s:0}),0);
assert(Math.abs(buildingGap([1.4,2],[1.4,-2],{x:0,z:0,w:1,d:1,c:1,s:0})-.4)<1e-8);
function test(a,lines){
  const {id,point:b,d,width}=nearest(a,lines);
  const flags=new Set();
  for(const s of barriers)if(lineGap(a,b,s.a,s.b)<=s.width/2+.42)flags.add(s.kind);
  const loX=Math.min(a[0],b[0]),hiX=Math.max(a[0],b[0]),loZ=Math.min(a[1],b[1]),hiZ=Math.max(a[1],b[1]);
  let gap=Infinity,lot;
  for(const box of boxes){
    const r=box.w+box.d+gap;
    if(box.x<loX-r||box.x>hiX+r||box.z<loZ-r||box.z>hiZ+r)continue;
    const g=buildingGap(a,b,box);
    if(g<gap){gap=g;lot=box.lot}
    if(g===0)break;
  }
  // Reject a full centimetre of uncertainty each side from atlas rounding.
  const action=flags.size?'edge':gap<=.43?'turn':d<=5?'grade':'perimeter';
  return {id,at:b.map(round),offset:round(d),width:round(width),houseLimit:round(2*gap),lot,flags:[...flags],action};
}
const rows=[],counts={front:0,rear:0,side:0,blocked:0,isolated:0};
const assigned=new Set();
for(const {center,cell,fronts,reason,rear} of report.plots){
  const p=parcels[index.get(key(center))],a=access.get(key(center));
  assert.equal(p[12],a.type);
  assert.equal(p[13],a.reason);
  assert(Object.hasOwn(counts,a.type));
  counts[a.type]++;
  for(const f of [...fronts,...(rear?[rear]:[])]){
    if(f.path===undefined)continue;
    assert(!assigned.has(f.path));
    assigned.add(f.path);
    assert.equal(routedLandings[f.path],f.index);
    assert.deepEqual(routedCenters[f.path],center);
  }
  if(!reason){
    assert.equal(a.type,rear?(rear.side?'side':'rear'):'front');
    continue;
  }
  assert(!rear&&fronts.every(f=>f.status!=='served'));
  assert.equal(a.type,fronts.some(f=>f.status==='isolated')?'isolated':'blocked');
  assert.equal(p[7],a.type==='isolated'?-1:-2);
  assert(p[14].every(([i,m])=>i===-1&&m===null));
  assert.equal(reason,a.reason);
  const side=Object.keys(sides).find(s=>reason.endsWith(sides[s]));
  assert(side);
  rows.push({id:p[0],district:p[1],role:p[2],center,cell,status:a.type,side,fronts:fronts.map(f=>({
    ...f,shared:test(f.landing,wear),street:test(f.landing,streets)
  }))});
}
assert.equal(assigned.size,summary.routed);
assert.equal(counts.front,summary.frontAccess);
assert.equal(counts.side,summary.sideAccess);
assert.equal(counts.side+counts.rear,summary.rearAccess);
assert.equal(counts.blocked,summary.allFrontsBlocked);
assert.equal(rows.length,summary.unservedPlots);
assert.equal(starts.size,counts.front+counts.rear+counts.side);
assert.equal(parcels.length,summary.plots+omitted.length);
assert.deepEqual(new Set(rows.filter(r=>r.status==='blocked').map(r=>key(r.center))),new Set(scene.blockedCenters.map(key)));
assert.deepEqual(new Set(rows.map(r=>key(r.center))),new Set(scene.unservedCenters.map(key)));
const sorted=rows.filter(r=>r.status==='isolated');
const blocked=rows.filter(r=>r.status==='blocked');
const grouped=new Map();
for(const r of blocked){
  if(!grouped.has(r.cell))grouped.set(r.cell,[]);
  grouped.get(r.cell).push(r);
}
function inspect(items,filter){
  const probes=[];
  for(const item of items)for(const f of item.fronts)if(filter(f)){
    for(const kind of ['shared','street']){
      const t=f[kind];
      probes.push({lot:item.id,index:f.index,kind,id:t.id,offset:t.offset,action:t.action});
    }
  }
  const order=['grade','perimeter','turn','edge'];
  probes.sort((a,b)=>order.indexOf(a.action)-order.indexOf(b.action)||a.offset-b.offset||a.index-b.index);
  return {count:items.length,first:probes[0],lots:items.map(r=>r.id)};
}
const pockets=report.pockets.filter(p=>p.unservedCenters.length).map(({id,areaM2,unservedCenters})=>{
  const items=sorted.filter(r=>r.fronts.some(f=>f.pocket===id));
  assert.deepEqual(new Set(items.map(r=>key(r.center))),new Set(unservedCenters.map(key)));
  return {id,areaM2,...inspect(items,f=>f.pocket===id)};
}).sort((a,b)=>b.count-a.count||b.areaM2-a.areaM2||a.id-b.id);
const cells=Array.from(grouped,([cell,items])=>({cell,action:'start',...inspect(items,()=>true)}))
  .sort((a,b)=>b.count-a.count||a.cell.localeCompare(b.cell,'en'));
assert.equal(new Set(pockets.flatMap(p=>p.lots)).size,counts.isolated);
assert.equal(cells.reduce((n,p)=>n+p.count,0),counts.blocked);
const data={epoch:'Summer 406 BCE',scope:'Static model diagnostic only. No new entrances, routes or field verdicts. X east, Z south, metres. Each first reference is an inspection target only.',sources,
  counts:{...counts,outsideAudit:omitted.length},outsideAudit:omitted.map(p=>p[0]),sides,tests,
  measurements:{offset:'Straight to the nearest centreline from a reported landing. Never use for travel.',
    width:'Visual shared wear or model road width at the reference. Neither is a measured pinch.',
    houseLimit:'Twice the minimum separation from the test line to any atlas house envelope, including own. A ceiling on disc width along this line. Other obstacles and elevation unchecked.',
    lot:'One nearest house envelope on the test line. Ties use atlas order.',
    flags:'Wall centrelines or stream strips within 0.42 m. Gates and crossings unresolved.',
    actualPinch:null,actualGrade:null,playerDiameter:.84},
  references,pockets,blockedCells:cells,plots:rows};

// Re-evaluate service origins and destinations on the same map revision.
// Refuse a stale graph even when the number of households did not change.
const {network}=scene.life;
const groups=[['well'],['shrine'],['grain'],['bread','produce'],['pottery','stone','smith','leather','textiles'],['bread'],['produce']];
const totals=groups.map(()=>0);
for(const [i,p] of parcels.entries()){
  const served=['rear','front','side'].includes(p[12]),door=starts.get(p[15]);
  assert.equal(Boolean(door),served);
  if(served)assert.equal(p[7],door.length);
  const trips=[...p[14],...network.goods.map(g=>g[i])];
  assert.equal(trips.length,groups.length);
  for(const [j,[dest,dist]] of trips.entries()){
    let node=network.starts[j][i];
    if(!served){assert.deepEqual([dest,dist,node],[-1,null,-1]);continue}
    assert(dest>=0&&dist>=0&&node>=0&&groups[j].includes(parcels[dest][2]));
    const provider=starts.get(parcels[dest][15]);
    assert(provider&&door.points.has(network.points[node].join()));
    let n=0,metres=0;
    while(network.onward[j][node]>=0){
      assert(++n<=network.points.length,'Service cycle');
      const a=network.points[node];
      node=network.onward[j][node];
      metres+=Math.hypot(a[0]-network.points[node][0],a[1]-network.points[node][1]);
    }
    assert.equal(network.onward[j][node],-1);
    assert(provider.points.has(network.points[node].join()));
    assert(Math.abs(metres-dist)<=.501);
    totals[j]++;
  }
}
assert.deepEqual(totals,Array(groups.length).fill(starts.size));
const tag=sources['src/city/residential-paths.js'].slice(0,8);
const file=here('../docs/coordination/evidence/lanes-'+tag+'.json');
const json=JSON.stringify(data).replaceAll('},{','},\n{')+'\n';
const digest=createHash('sha256').update(json).digest('hex');
if(process.argv.includes('--write')){
  assert(!process.argv.includes('--dry-run'));
  writeFileSync(file,json,{flag:'wx'});
}else if(!process.argv.includes('--dry-run'))assert(readFileSync(file,'utf8')===json,'The published lane register differs from these inputs');
const fronts=rows.flatMap(r=>r.fronts),memberships=pockets.reduce((n,p)=>n+p.count,0);
const viable=pockets.filter(p=>['perimeter','grade'].includes(p.first.action)).sort((a,b)=>a.first.offset-b.first.offset);
console.error({file:file.pathname,digest,counts:data.counts,pockets:pockets.length,memberships,blockedCells:cells.length,
  fronts:fronts.length,isolatedFronts:fronts.filter(f=>f.status==='isolated').length,totals,
  probes:viable.length,first:viable.slice(0,4).map(r=>r.first.index)});

// Optional review map. Highlight up to three specified landings without
// making hard-coded claims about a later revision of the street layout.
if(process.argv.includes('--map')){
  const arg=process.argv.find(s=>s.startsWith('--highlight='));
  const ids=arg?arg.slice(12).split(',').map(Number):[];
  assert(ids.length<=3);
  const doors=new Map(report.plots.flatMap(p=>[...p.fronts,...(p.rear?[p.rear]:[])].map(f=>[f.index,f])));
  const ink='#203b3f',teal='#046c66',red='#ae4525',violet='#573c8d';
  const atlas=sources['docs/Reconstruction.html'].slice(0,8);
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="1110" font-family="Helvetica Neue,Arial,sans-serif"><rect width="1640" height="1110" fill="#fbf8ef"/>';
  function label(x,y,s,size=20,c=ink,w=450){
    svg+='<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-weight="'+w+'">'+s+'</text>';
  }
  function line(points,c,w){
    svg+='<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function mark([x,y],r,c,square=false){
    svg+=square?'<rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+2*r+'" height="'+2*r+'" fill="'+c+'" stroke="white"/>':
      '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white"/>';
  }
  function frame(id,x,y,w,h,cx,cz,k,focus){
    const near=([a,b])=>Math.abs(a-cx)*k<w/2+40&&Math.abs(b-cz)*k<h/2+40;
    const xy=([a,b])=>[round(x+w/2+(a-cx)*k),round(y+h/2+(b-cz)*k)];
    const rect='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#edece4"/>';
    svg+='<clipPath id="clip'+id+'">'+rect+'</clipPath><g clip-path="url(#clip'+id+')">'+rect;
    if(focus)for(const b of boxes)if(Math.hypot(b.x-cx,b.z-cz)<25){
      const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>xy([b.x+b.c*s*b.w+b.s*t*b.d,b.z-b.s*s*b.w+b.c*t*b.d]));
      svg+='<polygon fill="#d2cabd" points="'+p.map(a=>a.join(',')).join(' ')+'"/>';
    }
    for(const r of scene.streams)line(r.pts.map(xy),'#85b9ca',Math.max(1.5,r.width*k));
    for(const {pts} of fit)if(pts.some(near))line(pts.map(xy),focus?'#756f66':'#b3b9aa',focus?4:.75);
    for(const r of roads)line(r.pts.map(xy),'#b08a4d',Math.max(1.25,r.width*k*.75));
    for(const pts of scene.walls)line(pts.map(xy),'#655945',2.75);
    if(!focus){
      for(const p of rows){
        const stop=p.status==='blocked';
        mark(xy(p.center),3.8,stop?red:teal,stop);
      }
      for(const [i,index] of ids.entries()){
        const a=xy(doors.get(index).landing),b=[a[0]-45,a[1]-33];
        line([a,b],violet,2);mark(a,6,violet);mark(b,16,violet);label(b[0]-7,b[1]+7,'ABC'[i],19,'white',650);
      }
    }else{
      const pts=fit[focus.path].pts.map(xy),p=xy(focus.landing),[q]=pts;
      svg+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke-dasharray="3 4" stroke="'+ink+'" stroke-width="3"/>';
      line(pts,violet,5);mark(p,6,ink);mark(q,5,violet);mark(pts.at(-1),6,violet);
    }
    const length=focus?1:100;
    line([[x+20,y+h-18],[x+20+k*length,y+h-18]],ink,3);
    label(x+30+k*length,y+h-12,length+' m',16,ink,600);
    svg+='</g>';
  }
  label(38,43,'ATHENS   /   SUMMER 406 BCE   /   MODEL ACCESS   /   '+new Date().toISOString().slice(0,10)+' UTC',18,teal,650);
  label(38,104,starts.size.toLocaleString('en-US')+' plots have a model route. '+rows.length+' still need inspection.',44,ink,650);
  mark([47,146],7,teal);label(66,153,counts.isolated+' isolated');
  mark([245,146],7,red,true);label(264,153,counts.blocked+' blocked');
  label(444,153,omitted.length+' outside the audit');
  label(704,153,'North up');
  label(1062,153,'Atlas '+atlas+'    /    Routes '+tag,20,ink,650);
  frame(0,38,184,964,846,-120,-105,.535);
  label(63,241,'N ↑',19,ink,650);
  for(const [i,index] of ids.entries()){
    const f=doors.get(index),y=223+272*i;
    assert.equal(routedLandings[f.path],index);
    const path=fit[f.path],all=[f.landing,...path.pts];
    const mid=k=>(Math.max(...all.map(p=>p[k]))+Math.min(...all.map(p=>p[k])))/2;
    label(1050,y,'ABC'[i]+'    /    Landing '+index+'    ·    Trace '+f.path,23,violet,650);
    frame(i+1,1050,y+18,550,190,mid(0),mid(1),28,f);
  }
  label(38,1081,'Dark dots mark stair feet in the detail views. Violet lines show inferred paths. Model clearances give no evidence of ancient access rights.',20);
  process.stdout.write(execFileSync('rsvg-convert',[],{input:svg+'</svg>',maxBuffer:6000000}));
}
