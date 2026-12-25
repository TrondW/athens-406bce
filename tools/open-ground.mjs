// Finds a use for the open ground between the houses inside the walls and writes
// src/data/open-ground.js. Houses, plots, streets and paths stay as they are.
//   node tools/open-ground.mjs               all of them afresh
//   node tools/open-ground.mjs --move 151,620   these to the nearest free ground, the rest stay
//   node tools/open-ground.mjs --wide         the wide land behind the last houses: fields, huts and lanes, src/data/inner-fields.js
//   node tools/open-ground.mjs --outside      the strip at the outer foot of the wall: its track, fields and field walls, src/data/outer-fields.js
//   node tools/open-ground.mjs --move auto      those that stand in a stable's bay, against a tripod or on the way to a door
// Run it again after a change to the plan of the city; test/open-ground.test.mjs
// says when a place no longer fits.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const beyond=process.argv[2]==='--outside',wide=process.argv[2]==='--wide'||beyond;
const mend=process.argv[2]==='--move'?process.argv[3].split(',').map(Number).filter(Number.isFinite):null;
globalThis.fetch=async f=>{const b=fs.readFileSync(root+String(f).replace(/^\.?\/*/,'/'));return {ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}};
const src=f=>import(pathToFileURL(path.join(root,'src',f)).href);
// The city is read without the places of the last run, which would bar the way.
const table=path.join(root,'src/data/open-ground.js'),before=fs.existsSync(table)?fs.readFileSync(table):null,rows=mend||wide?(await import(pathToFileURL(table).href+'?now')).openGround:[];
// The fields behind the houses give way to nobody here, except when they are laid out themselves.
const fieldTable=path.join(root,beyond?'src/data/outer-fields.js':'src/data/inner-fields.js'),fieldsBefore=wide&&fs.existsSync(fieldTable)?fs.readFileSync(fieldTable):null,noFields=beyond?'export const outerFields=[],outerWays=[];\n':'export const innerFields=[],innerWays=[],innerHuts=[];\n';
fs.writeFileSync(table,'export const openGround=[];\n');if(wide)fs.writeFileSync(fieldTable,noFields);
let done=false;process.on('exit',()=>{if((!done||wide)&&before)fs.writeFileSync(table,before);if(!done&&fieldsBefore)fs.writeFileSync(fieldTable,fieldsBefore)});
const {loadAthensTerrain,heightAt}=await src('world/athens_heightfield.js');await loadAthensTerrain();
const plan=await src('city/city-plan.js'),master=await src('city/athens_master_plan.js'),{plantingClearance,residentialTreeReserve}=await src('world/house-clearance.js');
const places=await src('city/public-places.js'),{openSizes,openSolids}=await src('world/open-ground-kit.js'),{RNG}=await src('core/rng.js'),{eridanosBed}=await src('world/eridanos-bed.js');
const {prepareNeighborhoodPlan}=await src('city/athens_neighborhoods.js'),{publicWells}=await src('city/civic-fixtures.js'),{workYards}=await src('city/work-yards.js'),{reservedBy}=await src('data/reserved-ground.js');
const {cityGardens}=await src('world/city-gardens.js'),{lushSites}=await src('city/lush-streets.js'),{gardenTrees}=await src('world/garden-plan.js'),{grandTrees}=await src('city/grand-garden-plan.js');
const layout=prepareNeighborhoodPlan(),trunks=[...cityGardens(heightAt,()=>false).trees.filter(t=>!t.strip),...gardenTrees(),...lushSites(heightAt),...grandTrees(heightAt)].filter(t=>Number.isFinite(t.x+t.z)).map(t=>[t.x,t.z]);
const {cityPlan,anchors,contains,corners,overlap}=plan,vacant=plantingClearance(),onPath=residentialTreeReserve();
// The whole ring. Until 25 December this window ended at x = -1000, where the wall stood
// before D34 moved it west, and a quarter of a mile of land inside it stayed empty.
const X0=beyond?-1420:-1310,Z0=beyond?-1200:-1090,N=beyond?2220:1980,free=new Uint8Array(N*N),at=(x,z)=>(Math.floor(z-Z0))*N+Math.floor(x-X0);
const civic=master.CIVIC_EXCLUSIONS,river=master.ANCIENT_STREAMS.eridanos,ring=master.THEMISTOCLEAN_WALL_RING;
const houses=[...cityPlan().lots,...anchors].filter(h=>h.w>2.4&&h.d>2.4&&h.w<16&&master.isInsideThemistocleanWall(h.x,h.z));
// Within a few paces of a house: the hills and the great precincts stay as they are.
const lived=new Uint8Array(N*N);
for(const h of houses){const r=Math.hypot(h.w,h.d)+13;for(let z=h.z-r;z<=h.z+r;z++)for(let x=h.x-r;x<=h.x+r;x++)if(Math.hypot(x-h.x,z-h.z)<r&&x>X0&&z>Z0&&x<X0+N&&z<Z0+N)lived[at(x,z)]=1}
// The farms of the plain keep their own land (data/farmsteads.js), and so do the harvest fields.
const farmed=[];
if(beyond){
  const file=process.env.FARMSTEADS??path.join(root,'src/data/farmsteads.js');
  if(fs.existsSync(file)){const {farms,tracks=[],onward=[]}=await import(pathToFileURL(file).href);
    for(const [,x,z,,,,,parts] of farms){farmed.push([x,z,24]);for(const [,a,b,,w=1.5,d=1.5] of parts)farmed.push([a,b,Math.hypot(w,d)+2])}
    for(const [w,...pts] of [...tracks,...onward.map(([,...o])=>o)])for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[u,v]=pts[i],l=Math.hypot(u-a,v-b);for(let q=0;q<=l;q+=2)farmed.push([a+(u-a)*q/l,b+(v-b)*q/l,w/2+2.5])}}
  // Fords and bridges with the ways down to them.
  for(const {line,half} of (await src('city/crossings.js')).crossings(heightAt))for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[u,v]=line[i],l=Math.hypot(u-a,v-b);for(let q=0;q<=l;q+=2)farmed.push([a+(u-a)*q/(l||1),b+(v-b)*q/(l||1),half+6])}
  const {fieldLayout}=await src('world/basin-fields.js');
  for(let i=-30;i<18;i++)for(let j=-26;j<20;j++){const q=fieldLayout(i,j,heightAt);if(q)farmed.push([q.x,q.z,Math.hypot(q.half,q.breadth)+4])}
  farmed.splice(0,farmed.length,...farmed.filter(([x,z,r])=>master.distToPolylineWithTangent(x,z,ring,true).dist<80+r));
}
const kept=cityPlan().squares.filter(s=>['orchard','garden','precinct','palaistra','market','well','stable'].includes(s.use));
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=j*N+i,x=X0+i+.5,z=Z0+j+.5;if(!wide&&!lived[k]||master.isInsideThemistocleanWall(x,z)===beyond)continue;
  if(beyond&&(master.distToPolylineWithTangent(x,z,ring,true).dist>78||heightAt(x,z)<2||farmed.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)))continue;
  if(beyond&&Object.values(master.ANCIENT_STREAMS).some(s=>master.distToPolylineWithTangent(x,z,s.pts,false).dist<s.width/2+4))continue;
  if(civic.some(e=>((x-e.cx)/(e.rx+3))**2+((z-e.cz)/(e.rz+3))**2<1)||!vacant(x,z,.35,false,true)||onPath(x,z,false))continue;
  if(reservedBy(x,z,'people',.5)||reservedBy(x,z,'plants',.5))continue;
  if(master.distToPolylineWithTangent(x,z,river.pts,false).dist<river.width/2+2.4||master.distToPolylineWithTangent(x,z,ring,true).dist<9)continue;
  if(kept.some(s=>contains(s.polygon,[x,z])))continue;
  free[k]=1;
}
const wipe=(x,z,r)=>{for(let b=z-r;b<=z+r;b+=.5)for(let a=x-r;a<=x+r;a+=.5)if(Math.hypot(a-x,b-z)<=r&&a>X0&&b>Z0&&a<X0+N&&b<Z0+N)free[at(a,b)]=0};
const pp=places.publicPlaces();
for(const b of [...pp.benches,...pp.stalls,...pp.crafts,...pp.gardens,...workYards,...pp.doors])wipe(b.x,b.z,Math.hypot(b.w??1,b.d??1)+.8);
for(const b of places.blossoms())wipe(b.x,b.z,1.1);
for(const w of [...publicWells,...layout.placements[11]])wipe(w.x,w.z,3.2);
for(const l of layout.landings)for(const d of [.6,1.6,2.6])wipe(l.x+Math.sin(l.rotY)*d,l.z+Math.cos(l.rotY)*d,1);
// Everything solid that the plan knows, with a step to spare.
const fill=(x,z,yaw,w,d)=>{const c=Math.cos(yaw),s=Math.sin(yaw);for(let u=-w;u<=w+.4;u+=.5)for(let v=-d;v<=d+.4;v+=.5){const a=x+c*u+s*v,b=z-s*u+c*v;if(a>X0&&b>Z0&&a<X0+N&&b<Z0+N)free[at(a,b)]=0}};
for(const b of [...layout.siteBases.filter(b=>!String(b.id).startsWith('open-ground')),...layout.yardBases,...layout.stairBases,...layout.hillsideBases])b.halfW?fill(b.cx,b.cz,b.rotY??0,b.halfW+.7,b.halfD+.7):b.radius&&wipe(b.cx,b.cz,b.radius+.7);
for(const b of [...cityPlan().lots,...anchors.filter(a=>!a.bare)])fill(b.x,b.z,b.yaw,b.w+.4,b.d+.4);
for(const b of [...layout.doorPads,...layout.doorGalleries])fill(b.x,b.z,b.yaw,(b.w??b.width)/2+.6,(b.d??2)/2+.8);
for(const p of [...layout.doorsteps,...layout.terraceItems])wipe(p.x,p.z,1);
// Where the game sets somebody or something, and where a trade, a door or a stair needs its elbows.
const {gameSpots,workingSpace,SPOT}=await import('./kept-clear.mjs');
for(const p of await gameSpots())wipe(p.x,p.z,SPOT+.5);
for(const b of await workingSpace(layout))fill(b.x,b.z,b.yaw,b.w+.3,b.d+.3);
// The bays of the stables at the gates with the way in, the plinths of the tripods, the edges of the promenades.
const {gateYard}=await src('city/gate-shelter.js'),{tripodSites}=await src('city/athens_roads.js'),{upperDedications,votiveColumns}=await src('city/choregic-sites.js'),{promenadeReserves}=await src('city/road-sections.js');
const bays=[],plinths=[];
for(const g of master.HISTORIC_GATES.filter(g=>g.major)){const [gx,gz]=ring[g.idx],y=gateYard(g.id,gx,gz);bays.push(y);fill(y.x,y.z,y.rotY,5.6,5.6)}
for(const t of [...tripodSites(),...upperDedications,...votiveColumns]){plinths.push(t);wipe(t.x,t.z,4.2)}
for(const w of promenadeReserves)for(let i=1;i<w.pts.length;i++){const [a,b]=w.pts[i-1],u=w.pts[i][0]-a,v=w.pts[i][1]-b,l=Math.hypot(u,v)||1;for(let q=0;q<=l;q+=1)wipe(a+u*q/l,b+v*q/l,w.width/2+.7)}
// The ways people wear from their doors to the street stay open: nobody stacks wood on his neighbour's path.
const {residentialPaths}=await src('city/residential-paths.js'),{crossesFootprint}=await import('../pipeline/narrow-passages.mjs');
const legs=residentialPaths.flatMap(({pts})=>pts.slice(1).map((b,i)=>[...pts[i],...b])),legCell=new Map();
for(const g of legs){const [a,b,u,v]=g,l=Math.hypot(u-a,v-b)||1;for(let q=0;q<=l;q+=.5)wipe(a+(u-a)*q/l,b+(v-b)*q/l,.9);
  for(let i=Math.floor(Math.min(a,u)/16-.25);i<=Math.max(a,u)/16+.25;i++)for(let j=Math.floor(Math.min(b,v)/16-.25);j<=Math.max(b,v)/16+.25;j++){const k=i+','+j;if(!legCell.has(k))legCell.set(k,[]);legCell.get(k).push(g)}}
/** Does a solid part of this place stand on such a way? */
const barsWay=([use,x,z,yaw],i)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return openSolids[use](i%2).some(([u,v,w,d])=>{const b={cx:x+c*u+s*v,cz:z-s*u+c*v,rotY:yaw,halfW:w,halfD:d},r=Math.hypot(w,d)+.4,near=new Set();
  for(let i=Math.floor((b.cx-r)/16);i<=(b.cx+r)/16;i++)for(let j=Math.floor((b.cz-r)/16);j<=(b.cz+r)/16;j++)for(const g of legCell.get(i+','+j)??[])near.add(g);return [...near].some(g=>crossesFootprint(...g,b,.34))})};
// What a place wants: weight by quarter, most level ground, trees allowed inside?
const potters=(x,z)=>x<-430&&z<-470,uses={
  garden:{tilt:.62,few:55},orchard:{tilt:.55,few:60},pen:{tilt:.7,few:55},building:{tilt:.45,few:90},drying:{tilt:.35,few:45},washing:{tilt:.5,few:55},dump:{tilt:.6,few:110},wood:{tilt:.5,few:75},hives:{tilt:.4,few:170},play:{tilt:.4,few:95}};
const order=[['garden','orchard'],['pen','building','drying'],['washing','drying'],['play','dump','wood'],['wood','hives']];
const cell=new Map(),key=(x,z)=>Math.floor(x/40)*4096+Math.floor(z/40),out=[],houseCell=new Map();
for(const h of houses){const k=key(h.x,h.z);if(!houseCell.has(k))houseCell.set(k,[]);houseCell.get(k).push(h)}
const around=(map,x,z,n=1)=>{const l=[];for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)l.push(...map.get(Math.floor(x/40+i)*4096+Math.floor(z/40+j))??[]);return l};
const roads=[...master.ANCIENT_ROADS.map(r=>({pts:master.roadTrace(r),half:r.width/2})),...cityPlan().streets.map(s=>({pts:s.pts,half:s.width/2}))];
function toStreet(x,z){let best={d:1e9};for(const r of roads)for(let i=1;i<r.pts.length;i++){const [a,b]=r.pts[i-1],u=r.pts[i][0]-a,v=r.pts[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),d=Math.hypot(x-a-t*u,z-b-t*v)-r.half;if(d<best.d)best={d,x:a+t*u,z:b+t*v,yaw:Math.atan2(-v,u)}}return best}
const room=(o,pad)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),W=o.w+pad,D=o.d+pad;for(let u=-W;;u=Math.min(W,u+.8)){for(let v=-D;;v=Math.min(D,v+.8)){if(!free[at(o.x+c*u+s*v,o.z-s*u+c*v)])return false;if(v===D)break}if(u===W)break}return true};
const level=o=>{const h=corners(o).map(p=>heightAt(...p)),n=heightAt(o.x,o.z),c=Math.cos(o.yaw),s=Math.sin(o.yaw);
  // Leaned to the slope, what remains is how far the ground bends away from the plane.
  const bend=Math.max(Math.abs(h[0]+h[2]-2*n),Math.abs(h[1]+h[3]-2*n));return [Math.max(...h)-Math.min(...h),bend]};
// A piece leans by the slope of the three metres in its middle (public-places.js). How far does it
// then stand off the ground as it is drawn, banks and stream beds included, at any part of its floor?
const {offGround}=await src('city/open-ground.js');
const f=v=>+v.toFixed(2),write=list=>fs.writeFileSync(table,`// Written by tools/open-ground.mjs. [use, x, z, turn of the front, x and z of the
// nearest street, where the path from it leads]. Every place is conjectural; what
// stands on it is in world/open-ground-kit.js.
export const openGround=[\n${list.map(o=>'  '+JSON.stringify(o)).join(',\n')}\n];\n`);
if(mend){
  if(process.argv[3]==='auto')rows.forEach((row,i)=>{if(!row)return;const [use,x,z,yaw]=row;
    const c=Math.cos(yaw),s=Math.sin(yaw),v=i%2,hits=(a,b)=>bays.some(y=>{const p=a-y.x,q=b-y.z,k=Math.cos(y.rotY),l=Math.sin(y.rotY),V=l*p+k*q;return Math.abs(k*p-l*q)<5.1&&V>-3.4&&V<4.6})||plinths.some(t=>Math.hypot(t.x-a,t.z-b)<3.4);
    if(openSolids[use](v).some(([u0,v0,w,d])=>{for(let u=-w;;u=Math.min(w,u+.4)){for(let q=-d;;q=Math.min(d,q+.4)){if(hits(x+c*(u0+u)+s*(v0+q),z-s*(u0+u)+c*(v0+q)))return true;if(q===d)break}if(u===w)break}return false})||barsWay(rows[i],i))mend.push(i);
  });
  const take=([use,x,z,yaw])=>{const [w,d]=openSizes[use];fill(x,z,yaw,w+1.2,d+1.2)};
  rows.forEach((r,i)=>r&&(mend.includes(i)||take(r)));
  for(const i of mend){
    const [was,x0,z0,yaw0]=rows[i];let found;
    // Where there is no room for the same, something small; where there is none for that, nothing.
    for(const use of new Set([was,...[['wood','play','hives'],['hives','play','wood'],['play','wood','hives']][i%3]])){const [w,d]=openSizes[use];for(let r=0;r<60&&!found;r+=1)for(let k=0;k<Math.max(1,r*4)&&!found;k++)for(const yaw of [yaw0,yaw0+Math.PI/2]){
      const a=k*Math.PI*2/Math.max(1,r*4),o={use,x:x0+r*Math.cos(a),z:z0+r*Math.sin(a),yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),w,d};
      if(!free[at(o.x,o.z)]||!room(o,.55))continue;const [fall,bend]=level(o);if(fall>1.3||bend>.22||offGround(o)>.30)continue;
      const c=Math.cos(o.yaw),s=Math.sin(o.yaw);if(trunks.some(t=>Math.abs(c*(t[0]-o.x)-s*(t[1]-o.z))<w+.7&&Math.abs(s*(t[0]-o.x)+c*(t[1]-o.z))<d+.7))continue;
      found=o;break;
    }if(found)break}
    if(!found){console.log(i,was,'finds no room');rows[i]=null;continue}const {use}=found;
    const way=toStreet(found.x,found.z);rows[i]=[use,f(found.x),f(found.z),f(found.yaw),...(way.d<16?[f(way.x),f(way.z)]:[])];take(rows[i]);
    console.log(i,was===use?use:was+' > '+use,'from',x0,z0,'to',rows[i].slice(1).join(' '));
  }
  write(rows);done=true;process.exit(0);
}
if(wide){
  for(const r of rows)if(r){const [w,d]=openSizes[r[0]];fill(r[1],r[2],r[3],w+1.2,d+1.2)}
  const {layFields}=await import('./inner-fields.mjs');
  const text=await layFields({free,at,X0,Z0,N,heightAt,ring,houses,roads,onPath,master,src,RNG,beyond});
  fs.writeFileSync(fieldTable,text);done=true;process.exit(0);
}
const pick=new RNG('open ground');
for(const [round,kinds] of order.entries()){
  const spots=[];for(let j=0;j<N;j+=2)for(let i=0;i<N;i+=2)if(free[j*N+i])spots.push([X0+i+.5,Z0+j+.5]);
  for(let i=spots.length-1;i>0;i--){const q=pick.int(0,i);[spots[i],spots[q]]=[spots[q],spots[i]]}
  for(const [x,z] of spots){
    if(!free[at(x,z)])continue;const near=around(cell,x,z,5);let list=kinds.filter(k=>!near.some(o=>o.use===k&&Math.hypot(o.x-x,o.z-z)<uses[k].few*(k==='drying'&&!potters(x,z)?9:1)));
    if(round===1&&!potters(x,z))list=list.filter(k=>k!=='drying');if(round===2&&potters(x,z))list=['drying','washing'].filter(k=>list.includes(k));
    if(!list.length)continue;
    const use=list[pick.int(0,list.length-1)],[w,d]=openSizes[use];if(!free[at(x,z)])continue;
    const way=toStreet(x,z),house=around(houseCell,x,z).reduce((a,h)=>{const q=Math.hypot(h.x-x,h.z-z);return q<a.q?{q,yaw:h.yaw}:a},{q:26}),face=Math.atan2(way.x-x,way.z-z);
    // Square to the nearest house or street, front towards the street.
    const base=house.yaw??way.yaw,yaw=[0,1,2,3].map(k=>base+k*Math.PI/2).sort((a,b)=>Math.cos(b-face)-Math.cos(a-face))[0];
    for(const turn of [0,Math.PI/2]){
      const o={use,x,z,yaw:yaw+turn,w,d};
      if(!room(o,.55))continue;const [fall,bend]=level(o);if(fall>uses[use].tilt*2.1||bend>.22||offGround(o)>.30)continue;
      const c=Math.cos(o.yaw),s=Math.sin(o.yaw),inside=t=>{const a=t[0]-x,b=t[1]-z;return Math.abs(c*a-s*b)<w+.7&&Math.abs(s*a+c*b)<d+.7};if(trunks.some(inside))continue;
      o.yaw=Math.atan2(Math.sin(o.yaw),Math.cos(o.yaw));o.way=way;out.push(o);const k=key(x,z);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(o);
      // A path of a pace and a half stays open all round.
      for(let u=-w-1.5;u<=w+1.5;u+=.5)for(let v=-d-1.5;v<=d+1.5;v+=.5)free[at(x+c*u+s*v,z-s*u+c*v)]=0;break;
    }
  }
}
out.sort((a,b)=>a.x-b.x||a.z-b.z);
const count={};for(const o of out)count[o.use]=(count[o.use]??0)+1;
write(out.map(o=>[o.use,f(o.x),f(o.z),f(o.yaw),...(o.way.d<16?[f(o.way.x),f(o.way.z)]:[])]));
done=true;console.log(out.length,count);process.exit(0);
