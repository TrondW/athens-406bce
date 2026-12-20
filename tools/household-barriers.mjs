// Produce a compact, read-only measurement layer for a specific atlas.
// node tools/household-barriers.mjs out/reconstruction/provision-... 2000 > /tmp/barriers.json
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {wgs84ToENU,enuToWGS84} from '../src/geo/enu.js';
import {servicePath} from './household-routes.mjs';
import {ATTIC_SHORES,ATTIC_PORTS,coastDistance} from '../src/geo/attic-coast.js';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const round=(x,p=3)=>+x.toFixed(p);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const point=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
export function checkRecords({finds,scene}){
 const ids=new Set();let error=0,located=0;const precision={},missing=[];
 for(const f of finds){
  assert.ok(f.id&&!ids.has(f.id),f.id);ids.add(f.id);
  if(!f.marker){missing.push(f.id);continue}
  const m=f.marker;
  assert.ok(point(m.wgs84)&&point(m.point)&&m.geometry.length&&m.geometry.every(point),f.id);
  assert.ok(m.precision&&['point','line','polygon'].includes(m.shape),f.id);
  assert.ok(m.geometry.length>={point:1,line:2,polygon:3}[m.shape],f.id);
  if(m.uncertainty!=null)assert.ok(Number.isFinite(m.uncertainty)&&m.uncertainty>=0,f.id);
  const [x,,z]=wgs84ToENU(m.wgs84[1],m.wgs84[0]);
  const delta=dist(m.point,[x,z]);error=Math.max(error,delta);assert.ok(delta<.001,f.id+' coordinate conversion');
  precision[m.precision]=(precision[m.precision]??0)+1;located++;
 }
 for(const road of scene.roads)for(const id of road.refs??[])assert.ok(ids.has(id),id);
 return {records:ids.size,located,missing,precision,maxRoundTripMetres:round(error,8)};
}
export function nearestEdge(pt,roads){
 let best=null;
 for(const r of roads)for(let j=1;j<r.pts.length;j++){
  const [x,z]=r.pts[j-1],dx=r.pts[j][0]-x,dz=r.pts[j][1]-z,l=dx*dx+dz*dz;
  if(!l)continue;
  const t=Math.max(0,Math.min(1,((pt[0]-x)*dx+(pt[1]-z)*dz)/l));
  const d=dist(pt,[x+t*dx,z+t*dz]);
  if(!best||d<best.distance)best={id:r.id,distance:d,segment:j-1};
 }
 return best;
}
export function stations(row){
 const out=[];
 function add(p,kind,what,value){
  assert.ok(point(p),kind);
  const {lat,lon}=enuToWGS84(...p);
  out.push({xz:p.slice(0,2).map(n=>round(n)),ll:[round(lon,8),round(lat,8)],kind,what,value});
 }
 if(row.status==='stopped'&&row.obstruction)add(row.obstruction,'stop','Last recorded position');
 for(const [key,t] of Object.entries(row.contacts??{})){
  assert.ok(Number.isSafeInteger(t.hits)&&t.hits>0);add([t.x,t.z],'touch',key,t.hits);
 }
 if(row.at&&row.jump>.2){
  assert.ok(row.at.slice(2,5).length===3&&row.at.slice(2,5).every(Number.isFinite));
  assert.ok(Math.abs(Math.abs(row.at[3]-row.at[2])-row.jump)<.000001);
  add(row.at,'ground','Largest change',round((row.at[3]-row.at[2])*1000,2));
 }
 return out;
}
export function barrierAtlas(raw,{rows,manifest,summary,prefixSha,dir}){
 const digest=sha(raw);assert.equal(manifest.inputs['docs/Reconstruction.html'],digest);
 const d=JSON.parse(raw.toString().split('id="data">')[1].split('</script>')[0]);
 for(const [id,tie] of Object.entries(ATTIC_PORTS)){
  const marker=d.finds.find(f=>f.id==='harbour-'+id).marker;
  assert.deepEqual(marker.point,tie.center,id);
  assert.ok(coastDistance(...tie.center)<0&&coastDistance(...tie.viewpoint)>0,id);
 }
 const coast={sha:sha(readFileSync(new URL('../src/geo/attic-coast.js',import.meta.url))),shores:ATTIC_SHORES};
 const records=checkRecords(d),{parcels,network}=d.scene.life;
 const pairs=new Map(),events=[],byRoad=new Map();
 for(const [j,r] of rows.entries()){
  const key=r.i+'/'+r.j,group=pairs.get(key)??[];
  group.push({seq:j+1,i:r.i,k:r.k,j:r.j,status:r.status,tick:r.startTick});
  pairs.set(key,group);
  if(r.status==='clear')continue;
  assert.ok(parcels[r.i][0]===r.id&&parcels[r.j][0]===r.to);
  const path=servicePath(network,r.i,r.k);
  const metres=path.slice(1).reduce((n,p,i)=>n+dist(p,path[i]),0);
  assert.ok(path.length&&Math.abs(metres-r.m)<.501,'length '+j);
  const marks=stations(r);
  for(const m of marks){
   const best=nearestEdge(m.xz,d.scene.roads);
   // Just an orientation reference. Never merge a lane into a major road.
   if(best&&best.distance<=12){
    m.road=best.id;m.fromAxis=round(best.distance);
    let group=byRoad.get(m.road);if(!group)byRoad.set(m.road,group={rows:new Set(),pairs:new Set()});
    group.rows.add(j);group.pairs.add(key);
   }
  }
  events.push({seq:j+1,i:r.i,j:r.j,k:r.k,status:r.status,tick:r.startTick,m:r.m,marks,
   air:r.air||undefined,spawn:r.spawn||undefined});
 }
 const repeat=[...pairs.values()].filter(g=>g.length>1);
 const changed=repeat.filter(g=>new Set(g.map(q=>q.status)).size>1);
 const roads=[...byRoad.entries()].map(([id,q])=>({id,rows:q.rows.size,pairs:q.pairs.size})).sort((a,b)=>b.pairs-a.pairs);
 const {byStatus,byService}=summary;
 assert.equal(rows.length,summary.rows);assert.equal(pairs.size,summary.pairs);
 assert.equal(events.length,rows.length-(byStatus.clear?.rows??0));
 const totals={rows:rows.length,pairs:pairs.size,origins:summary.origins,walked:round(summary.walked),ticks:summary.ticks,
  byStatus,byService,repeat:repeat.length,changed:changed.length,markedRows:events.filter(e=>e.marks.length).length,
  marks:events.reduce((n,r)=>n+r.marks.length,0),roads};
 return {digest,coast,prefixSha,dir,queueHash:manifest.queueHash,classes:manifest.classes,records,totals,changed,events};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [dir,n]=process.argv.slice(2);
 const probe=fileURLToPath(new URL('../docs/coordination/evidence/provision-census.mjs',import.meta.url));
 const source=execFileSync(process.execPath,[probe,dir,n],{maxBuffer:128*1024*1024});
 const result=barrierAtlas(readFileSync('docs/Reconstruction.html'),JSON.parse(source));
 console.log(JSON.stringify(result));
}
