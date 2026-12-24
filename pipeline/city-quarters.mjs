// Outline the quarters that the street planner fills. A quarter is ground
// that already carried houses, or that the surveyed wall has taken in, bounded by the named roads, the streams, the
// city wall and the monuments. Run: node pipeline/city-quarters.mjs
import {readFileSync,writeFileSync} from 'node:fs';
process.env.ATHENS_PLAN='old';
const R=new URL('../',import.meta.url);
globalThis.fetch=async u=>new Response(readFileSync(new URL(String(u).replace(/^\//,''),R)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
const {ANCIENT_ROADS,ANCIENT_STREAMS,THEMISTOCLEAN_WALL_RING,HOUSING_LIMIT,isCivicOrWaterExcluded,queryNearestRoad}=await import('../src/city/athens_master_plan.js');
const {districtStreets}=await import('../src/city/district-streets.js');
const {MONUMENTS_406BCE}=await import('../src/data/monuments_406bce.js');
const {contains,edgeDistance,area}=await import('../src/city/city-plan.js');

// Streets known from excavation, or indicated by it, are cut before any
// invented one. The register places each by its modern address, usually the
// street that still follows it. Roads already in the scene, sanctuary paths,
// later phases and lines too uncertain to place are left out.
const drawn=new Set(['f001','f002','f005','f009','f011','f014','f017','f018','f024','f025','f026','f027','f037','f038','f043','f047','f049','f062','f064','f065','f075','f078','f080','f093']);
const survey=JSON.parse(readFileSync(new URL('data/survey/roads.json',R))),finds=new Map(JSON.parse(readFileSync(new URL('data/archaeology/roads.json',R))).finds.map(f=>[f.id,f]));
const {roadTrace,roadWidthAt,distToPolylineWithTangent,gateCourt,isInsideThemistocleanWall}=await import('../src/city/athens_master_plan.js');
const existing=[...ANCIENT_ROADS,...districtStreets],monuments=Object.values(MONUMENTS_406BCE).filter(m=>m.enu);
const nearest=p=>{let b={dist:1e9};for(const r of existing){for(let i=1;i<r.pts.length;i++){
  const [a,c]=[r.pts[i-1],r.pts[i]],u=c[0]-a[0],v=c[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v))),q=[a[0]+t*u,a[1]+t*v],d=Math.hypot(p[0]-q[0],p[1]-q[1]);
  if(d<b.dist)b={dist:d,q}}}return b};
const attested=[];
for(const r of survey){
  const f=finds.get(r.id),key=r.id.slice(6);
  if(r.shape!=='line'||!Array.isArray(r.geometry[0])||!f||f.fit==='excluded'||drawn.has(key)||r.uncertainty>105)continue;
  // Walk the line and keep the open stretches clear of roads and temples.
  let run=[];const runs=[];
  const g=r.geometry,flush=()=>{if(run.length>1)runs.push(run);run=[]};
  for(let i=1;i<g.length;i++){
    const l=Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]),n=Math.ceil(l/3);
    for(let k=i>1?1:0;k<=n;k++){
      const p=[g[i-1][0]+(g[i][0]-g[i-1][0])*k/n,g[i-1][1]+(g[i][1]-g[i-1][1])*k/n];
      const free=isInsideThemistocleanWall(...p)&&nearest(p).dist>9&&!monuments.some(m=>Math.hypot(m.enu[0]-p[0],m.enu[1]-p[1])<Math.max(m.W??10,m.L??10)/2+8);
      if(free)run.push({p,bend:k===0||k===n});else flush();
    }
  }
  flush();
  for(const [n,s] of runs.entries()){
    const pts=s.filter((q,i)=>i===0||i===s.length-1||q.bend).map(q=>q.p.map(v=>+v.toFixed(2)));
    let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    if(l<34)continue;
    // Carry a loose end on to the road it was heading for.
    for(const end of [0,pts.length-1]){const h=nearest(pts[end]);if(h.dist<34)pts[end]=h.q.map(v=>+v.toFixed(2))}
    const wide=f.fit==='compatible';
    attested.push({id:key+(n?'-'+(n+1):''),name:f.name,width:wide?4.6:3.8,basis:wide?'excavated':'indicated',pts});
    existing.push({pts,width:4});
  }
}
// The excavated shops stand on this line. Pass them on the east, well within the
// uncertainty of the find spot.
attested.find(a=>a.id==='f073').pts[0]=[-234.5,-493];
console.log('attested streets',attested.length,attested.map(a=>a.id+(a.basis==='excavated'?'*':'')).join(' '));

const layout=buildAthensNeighborhoods({layoutOnly:true}),step=2,x0=-1310,z0=-1084,W=1000,H=856;
const grid=()=>new Uint8Array(W*H),X=i=>x0+i*step,Z=j=>z0+j*step;
function box(g,{cx,cz,halfW,halfD,rotY},pad,v=1){
  const c=Math.cos(rotY),s=Math.sin(rotY),r=Math.hypot(halfW,halfD)+pad;
  for(let j=Math.max(0,Math.ceil((cz-r-z0)/step));j<=Math.min(H-1,(cz+r-z0)/step);j++)
    for(let i=Math.max(0,Math.ceil((cx-r-x0)/step));i<=Math.min(W-1,(cx+r-x0)/step);i++){
      const x=X(i)-cx,z=Z(j)-cz;
      if(Math.abs(x*c-z*s)<=halfW+pad&&Math.abs(x*s+z*c)<=halfD+pad)g[j*W+i]=v;
    }
}
function line(g,pts,r,v){
  for(let k=1;k<pts.length;k++){
    const [a,b]=pts[k-1],[c,d]=pts[k],l=Math.hypot(c-a,d-b);
    box(g,{cx:(a+c)/2,cz:(b+d)/2,halfW:l/2,halfD:.01,rotY:-Math.atan2(d-b,c-a)},r,v);
  }
}
// Square dilation or erosion by a radius in cells, twice for round corners.
function grow(g,r,want){
  const out=g.slice();
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(g[j*W+i]===want){
    for(let b=-r;b<=r;b++){const m=Math.floor(Math.sqrt(r*r-b*b));if(j+b<0||j+b>=H)continue;
      for(let a=-m;a<=m;a++)if(i+a>=0&&i+a<W)out[(j+b)*W+i+a]=want}
  }
  return out;
}
// Use the line and the greatest width that the road builder draws.
const widest=r=>Math.max(r.width,...roadTrace(r).map(p=>roadWidthAt(r,...p)));
let g=grid();
for(const h of layout.houseColliders)box(g,h,3);
g=grow(grow(g,6,1),6,0);
// New ground inside the surveyed wall. The curtain west of the Pnyx is a
// conjecture, so houses there keep to the roads, with gardens beyond them.
const {naturalHeightAt}=await import('../src/world/athens_heightfield.js');
const steep=(x,z)=>Math.hypot(naturalHeightAt(x+5,z)-naturalHeightAt(x-5,z),naturalHeightAt(x,z+5)-naturalHeightAt(x,z-5))/10;
const ways=[...ANCIENT_ROADS,...districtStreets];
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=X(i),z=Z(j),k=j*W+i;
  if(!contains(THEMISTOCLEAN_WALL_RING,[x,z])||edgeDistance(THEMISTOCLEAN_WALL_RING,[x,z])<14){g[k]=0;continue}
  if(g[k]||contains(HOUSING_LIMIT,[x,z])&&edgeDistance(HOUSING_LIMIT,[x,z])>24)continue;
  if(steep(x,z)>.3||isCivicOrWaterExcluded(x,z,4))continue;
  if(x<-968+34*Math.sin(z*.021)+17*Math.sin(z*.053+1)&&!ways.some(r=>distToPolylineWithTangent(x,z,r.pts).dist<58+16*Math.sin(x*.035+z*.02)))continue;
  g[k]=1;
}
// Ground the scattered plan had kept for the Panathenaic Way, west of its excavated line.
const wedge=[[-234,-270],[-212,-264],[-203,-245],[-194,-218],[-188,-196],[-186,-172],[-204,-150],[-222,-134],[-222,-160],[-234,-225]];
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X(i),z=Z(j);if(contains(wedge,[x,z])&&steep(x,z)<.3&&!isCivicOrWaterExcluded(x,z,2))g[j*W+i]=1}
for(const r of [...ANCIENT_ROADS,...districtStreets])line(g,roadTrace(r),widest(r)/2+1,0);
for(const r of attested)line(g,r.pts,r.width/2,0);
for(const s of Object.values(ANCIENT_STREAMS))line(g,s.pts,s.width/2+4,0);
for(const m of Object.values(MONUMENTS_406BCE))if(m.enu)box(g,{cx:m.enu[0],cz:m.enu[1],halfW:(m.W??10)/2,halfD:(m.L??10)/2,rotY:-(m.bearingDeg??0)*Math.PI/180},7,0);
g=grow(grow(g,4,0),4,1);
for(const r of [...ANCIENT_ROADS,...districtStreets])line(g,roadTrace(r),widest(r)/2+1,0);
for(const r of attested)line(g,r.pts,r.width/2,0);

// Each connected piece of ground is one quarter. Trace its outer edge.
const seen=grid(),quarters=[],simplify=(p,e)=>{
  if(p.length<3)return p;
  const [a,b]=p[0],[c,d]=p.at(-1),l=Math.hypot(c-a,d-b)||1;let best=0,k=0;
  for(let i=1;i<p.length-1;i++){const q=l>1?Math.abs((p[i][0]-a)*(d-b)-(p[i][1]-b)*(c-a))/l:Math.hypot(p[i][0]-a,p[i][1]-b);if(q>best){best=q;k=i}}
  return best<e?[p[0],p.at(-1)]:[...simplify(p.slice(0,k+1),e).slice(0,-1),...simplify(p.slice(k),e)];
};
for(let n=0;n<W*H;n++)if(g[n]&&!seen[n]){
  const todo=[n],own=new Set([n]);seen[n]=1;
  while(todo.length){const k=todo.pop();for(const d of [1,-1,W,-W])if(g[k+d]&&!seen[k+d]){seen[k+d]=1;own.add(k+d);todo.push(k+d)}}
  if(own.size*step*step<900)continue;
  // Follow the cell borders with the ground on the right.
  const at=(i,j)=>own.has(j*W+i),i0=n%W,j0=Math.floor(n/W),path=[];let i=i0,j=j0,d=0;
  do{
    path.push([X(i)-step/2,Z(j)-step/2]);
    const [dx,dz]=[[1,0],[0,1],[-1,0],[0,-1]][d];i+=dx;j+=dz;
    // Cells around the corner, ahead-left then ahead-right.
    const cell={0:[[i,j-1],[i,j]],1:[[i,j],[i-1,j]],2:[[i-1,j],[i-1,j-1]],3:[[i-1,j-1],[i,j-1]]}[d];
    if(at(...cell[0]))d=(d+3)%4;else if(!at(...cell[1]))d=(d+1)%4;
  }while((i!==i0||j!==j0||d!==0)&&path.length<40000);
  const half=path.reduce((b,p,k)=>Math.hypot(p[0]-path[0][0],p[1]-path[0][1])>Math.hypot(path[b][0]-path[0][0],path[b][1]-path[0][1])?k:b,0);
  const polygon=[...simplify(path.slice(0,half+1),3.2).slice(0,-1),...simplify([...path.slice(half),path[0]],3.2).slice(0,-1)];
  if(Math.abs(area(polygon))>900)quarters.push({polygon,size:Math.round(Math.abs(area(polygon)))});
}
quarters.sort((a,b)=>b.size-a.size);
const names=(x,z)=>x<-960?'west':z<-880?'north-gate':x<-430&&z<-560?'inner-kerameikos':z<-520?(x<-120?'skambonidai':'north-gate'):x>350?(z<-60?'diocharous':'east'):z<-120&&x>-300?'kydathenaion':x<-430&&z>150?'koile':x<-430?'melite':z>260?'limnai':x>150?'diomeia':'kollytos';
const count={},before=(await import('../src/city/quarter-outlines.js')).outlines;
// A quarter that hardly changed keeps its id, and with it its houses.
const claimed=new Set(),same=q=>{
  let best=null;
  for(const o of before){
    if(claimed.has(o.id))continue;
    const a=Math.abs(area(o.polygon));if(Math.abs(a/q.size-1)>.12)continue;
    let both=0,n=0;
    const xs=o.polygon.map(p=>p[0]),zs=o.polygon.map(p=>p[1]);
    for(let x=Math.min(...xs)+2;x<Math.max(...xs);x+=6)for(let z=Math.min(...zs)+2;z<Math.max(...zs);z+=6)if(contains(o.polygon,[x,z])){n++;both+=contains(q.polygon,[x,z])}
    if(both/n>.9&&(!best||both/n>best.share))best={share:both/n,o};
  }
  if(best)claimed.add(best.o.id);
  // Within a trace's own noise the old outline stands.
  return best&&{id:best.o.id,polygon:best.share>.985&&Math.abs(Math.abs(area(best.o.polygon))/q.size-1)<.01?best.o.polygon:q.polygon};
};
// Whatever already stands there keeps its ground: excavated plots, kilns,
// stalls, gate yards, camps, the eight houses with interiors, and the paths
// that reach them. Houses that carry a scene of their own stay where they are:
// two courts, the load on the Koile steps, the airing rail and the bench in
// Kydathenaion, and the workshops fitted along the Street of the Marble Workers.
const {koileLoad}=await import('../src/city/koile.js'),{airingSite,benchSite,textileLanding}=await import('../src/city/kydathenaion.js');
const marble=ANCIENT_ROADS.find(r=>r.id==='street_of_marble_workers');
const kept=layout.lots.filter(l=>['lot--2152-3035','lot--2273--7542'].includes(l.id)
  ||[[koileLoad,11],[airingSite,16],[benchSite,17],[textileLanding,12],[{x:-738.12,z:-664.18},1],[{x:-748.54,z:-673.48},1],[{x:-724.73,z:-664.81},1]].some(([p,r])=>Math.hypot(p.x-l.house.x,p.z-l.house.z)<r)
  ||distToPolylineWithTangent(l.house.x,l.house.z,marble.pts).dist<15).map(l=>l.house)
  // A street known from finds comes before a house nobody has found.
  .filter(h=>!attested.some(r=>distToPolylineWithTangent(h.x,h.z,r.pts).dist<r.width/2+5.4))
  // So does a main road that has moved to its surveyed line.
  .filter(h=>queryNearestRoad(h.x,h.z).clearance>5.4);
const {prepareWorld}=await import('../tools/city-geometry.mjs'),{world}=await prepareWorld();
const {quarterApproaches}=await import('../src/city/agora-layout.js'),{zApproaches}=await import('../src/city/kerameikos-z.js');
const {industrialApproaches}=await import('../src/city/district-streets.js'),{hillPathReserves}=await import('../src/city/hill-sites.js');
const {marketPitches}=await import('../src/city/market-pitches.js'),{residentialPaths,routedCenters}=await import('../src/city/residential-paths.js');
const {gateCarts}=await import('../src/city/barrow.js'),{HISTORIC_GATES}=await import('../src/city/athens_master_plan.js');
const {hillBases}=await import('../src/city/hill-sites.js');
const {offlineMonument}=await import('./monument-models.mjs'),{buildAthensRoadsAndWaterworks,tripodSites}=await import('../src/city/athens_roads.js');
const {buildAthensCrowds}=await import('../src/living/crowds.js'),{upperDedications,votiveColumns}=await import('../src/city/choregic-sites.js');
const boxes=[...layout.siteBases,...hillPathReserves.map(b=>({...b,halfD:b.halfD+.4})),...hillBases(heightAt)],strip=({pts,width})=>pts.slice(1).forEach(([u,v],i)=>{
  // Short pieces: only boxes centred near a quarter are kept further down.
  const [x,z]=pts[i],l=Math.hypot(u-x,v-z),n=Math.ceil(l/12);
  for(let k=0;k<n;k++)boxes.push({cx:x+(u-x)*(k+.5)/n,cz:z+(v-z)*(k+.5)/n,halfW:l/n/2+.3,halfD:width/2+.45,rotY:-Math.atan2(v-z,u-x)});
});
for(const p of [...quarterApproaches,...zApproaches,...industrialApproaches])strip(p);
// The traced outline can cut a corner of an older street by a metre or two.
for(const p of [...ANCIENT_ROADS,...districtStreets])strip({pts:roadTrace(p),width:widest(p)+2.6});
for(const g of HISTORIC_GATES)for(const {a,b,width} of gateCourt(g))strip({pts:[a,b],width:width+2});
// Tripod bases, dedications, herms, boundary stones and street stock.
for(const p of [...tripodSites(),...upperDedications,...votiveColumns])boxes.push({cx:p.x,cz:p.z,rotY:p.yaw??p.rotY??0,halfW:2.2,halfD:2.2});
const {herms,stoneObstacles}=buildAthensCrowds(null,{roads:offlineMonument(()=>buildAthensRoadsAndWaterworks())},{people:false}).group.userData.streetObstacleColliders;
for(const [cx,cz] of herms)boxes.push({cx,cz,rotY:0,halfW:1.5,halfD:1.5});
for(const o of stoneObstacles)boxes.push({cx:o.cx,cz:o.cz,rotY:o.rotY??0,halfW:(o.halfW??o.radius??.5)+.8,halfD:(o.halfD??o.radius??.5)+.8});
const {gateYard}=await import('../src/city/gate-shelter.js'),{meliteStreet,workshopStore}=await import('../src/city/marble-workers.js'),{counterBounds}=await import('../src/city/market-pitches.js');
for(const g of HISTORIC_GATES.filter(g=>g.major)){
  const y=gateYard(g.id,...THEMISTOCLEAN_WALL_RING[g.idx]),v=.6;
  boxes.push({cx:y.x+v*Math.sin(y.rotY),cz:y.z+v*Math.cos(y.rotY),rotY:y.rotY,halfW:5.6,halfD:4.6});
}
for(const o of counterBounds(meliteStreet.counters))boxes.push({cx:o.x,cz:o.z,rotY:o.rotY,halfW:o.w/2+.8,halfD:o.d/2+.8});
for(let i=0;i<5;i++)for(let k=0;k<2;k++)for(const o of workshopStore(i,k)??[])boxes.push({cx:o.x,cz:o.z,rotY:0,halfW:1,halfD:1});
// Two mature trees moved clear of the roofs below the Areopagus.
boxes.push({cx:-188,cz:-170.5,rotY:0,halfW:2.4,halfD:2.4},{cx:-126.5,cz:-207.5,rotY:0,halfW:6.6,halfD:6.6});
const {quarterReserve}=await import('../src/city/agora-quarters.js'),{campSites,campFootprints}=await import('../src/city/long-wall-camp.js');
boxes.push(...quarterReserve.map(b=>({...b,halfW:b.halfW+.2,halfD:b.halfD+.2})));
for(const {x,z,scale} of campSites().tents)boxes.push({cx:x,cz:z,rotY:0,halfW:4.4*scale+.6,halfD:4.4*scale+.6});
for(const b of campFootprints())boxes.push({...b,halfW:b.halfW+1.2,halfD:b.halfD+1.2});
// Water jars left at the foot of a stair below the theatre.
boxes.push({cx:15.9,cz:189.3,rotY:0,halfW:1.6,halfD:1.6});
// The dyers' airing yard and the bread bench, with room for the people at them.
for(const {x,z,rotY} of [airingSite,benchSite]){
  const c=Math.cos(rotY),s=Math.sin(rotY),v=rotY===airingSite.rotY?1.2:-1;
  boxes.push({cx:x+v*s,cz:z+v*c,rotY,halfW:3.5,halfD:3.3});
}
// The view of the Acropolis from the Mouseion stays open.
strip({pts:[[-465,389],[-438,366]],width:9});
// Carts and barrows parked along the roads.
const {tripodsGround}=await import('../src/city/athens_roads.js'),{agoraSurface}=await import('../src/city/procession-dressing.js');
const {buildGateStablesAndCarts}=await import('../src/city/athens_living_props.js'),{buildAtticaCoreGeometry}=await import('../src/world/athens_terrain_mesh.js');
{
  const streets=offlineMonument(()=>buildAthensRoadsAndWaterworks());streets.updateMatrixWorld(true);
  const ground=tripodsGround(streets,buildAtticaCoreGeometry().attributes.position);
  const fleet=offlineMonument(()=>buildGateStablesAndCarts(null,ground,agoraSurface(streets,ground),streets));
  for(const name of ['athens-handbarrows-iron-strapping','athens-supply-cart-iron']){
    const m=fleet.getObjectByName(name),a=m.instanceMatrix.array;
    for(let i=0;i<m.count;i++)boxes.push({cx:a[16*i+12],cz:a[16*i+14],rotY:0,halfW:2,halfD:2});
  }
}
const solids=new Set([...world.grid.values()].flatMap(v=>[...v]));
for(const o of solids)if(!/^(house|wall:|court:|acropolis|peripatos)/.test(o.tag??''))
  boxes.push(o.kind==='obb'?{...o,rotY:Math.atan2(o.sinR,o.cosR),halfW:o.halfW+.6,halfD:o.halfD+.6}:{cx:o.cx,cz:o.cz,rotY:0,halfW:o.radius+.6,halfD:o.radius+.6});
for(const s of marketPitches().stalls)boxes.push({cx:s.x,cz:s.z,rotY:s.rotY,halfW:2.6,halfD:2.6});
for(const g of HISTORIC_GATES.filter(g=>g.major))for(const c of gateCarts(g.id,...THEMISTOCLEAN_WALL_RING[g.idx]))boxes.push({cx:c.x+Math.sin(c.rotY),cz:c.z+Math.cos(c.rotY),rotY:c.rotY,halfW:1.7,halfD:3.2});
for(const h of kept){
  const box=layout.houseColliders.reduce((a,b)=>Math.hypot(b.cx-h.x,b.cz-h.z)<Math.hypot(a.cx-h.x,a.cz-h.z)?b:a);
  boxes.push({...box,halfW:box.halfW+1,halfD:box.halfD+1.6});
  routedCenters.forEach((c,i)=>{if(Math.hypot(c[0]-h.x,c[1]-h.z)<.1)strip(residentialPaths[i])});
}
const fixed=[...new Map(boxes.map(b=>[b.cx,b.cz,b.rotY??0,b.halfW,b.halfD].map(v=>+v.toFixed(2)))
  // A long box can reach into a quarter from outside, so try points along it.
  .filter(([x,z,a,w,d])=>[-1,-.5,0,.5,1].some(t=>{
    const u=w>d?t*w:0,v=w>d?0:t*d,p=[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
    return quarters.some(q=>contains(q.polygon,p)||edgeDistance(q.polygon,p)<9);
  })).map(b=>[b.join(),b])).values()];
// The natural slope in decimetres every 20 m, so the plan can tell a hillside
// from level ground before any terrain is loaded.
const relief={x0,z0,step:20,columns:Math.floor(W*step/20)+1,dm:[]};
for(let j=0;j<=H*step/20;j++)for(let i=0;i<relief.columns;i++)relief.dm.push(Math.round(heightAt(x0+i*20,z0+j*20)*10));
const kin=quarters.map(same),used=new Set(kin.filter(Boolean).map(k=>k.id));
console.log('kept',used.size,'of',before.length);
const lines=quarters.map(({polygon},n)=>{
  if(kin[n])return '  '+JSON.stringify(kin[n])+',';
  const c=polygon.reduce((a,p)=>[a[0]+p[0]/polygon.length,a[1]+p[1]/polygon.length],[0,0]),base=names(...c);
  do count[base]=(count[base]??0)+1;while(used.has(base+'-'+count[base]));
  return '  '+JSON.stringify({id:base+'-'+count[base],polygon})+',';
});
writeFileSync(new URL('src/city/quarter-outlines.js',R),'// Quarters between the named roads. Generated by node pipeline/city-quarters.mjs\n'+
  'export const outlines=[\n'+lines.join('\n')+'\n];\n// Streets from data/survey/roads.json: excavated, or indicated by finds.\nexport const attested=[\n'+attested.map(a=>'  '+JSON.stringify(a)+',').join('\n')+'\n];\n// Buildings that hold their place: [x,z,yaw,half width,half depth].\nexport const fixed=[\n'+fixed.map(f=>'  '+JSON.stringify(f)+',').join('\n')+'\n];\n// Households with scenes of their own, kept from the older layout.\nexport const keptHouses='+JSON.stringify(kept.map(h=>[h.x,h.z,h.id]))+';\n// The same, by name.\nexport const kept=new Set(keptHouses.map(k=>k[2]));\n// Natural ground heights in decimetres, for choosing where squares go.\nexport const relief='+JSON.stringify(relief)+';\n');
console.log(quarters.length,'quarters',quarters.map(q=>q.size).join(' '),'fixed',fixed.length);
