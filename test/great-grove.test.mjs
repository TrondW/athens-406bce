import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {ANCIENT_STREAMS,LONG_WALLS,distToPolylineWithTangent,isInsideThemistocleanWall,queryNearestRoad}=await import('../src/city/athens_master_plan.js');
const {touchesBurialPlot}=await import('../src/city/kerameikos-plots.js');
const {alley,greatGrove,groveLocal,grovePoint,groveSward,inGreatGrove,lane,nearOrchard,walls}=await import('../src/world/great-grove-plan.js');
const {oliveForms,orchardOlive}=await import('../src/plants/old-olives.js');
const {basinGroves}=await import('../src/world/basin-groves.js');
const {trees,far}=greatGrove();

test('the orchard has rows of old and young trees and three sacred ones',()=>{
  assert.ok(trees.length>=150&&trees.length<=300,trees.length);
  assert.equal(trees.filter(t=>t.sacred).length,3);
  for(const kind of Object.keys(oliveForms))assert.ok(trees.some(t=>t.kind===kind),kind);
});
test('no tree stands in a road, a grave, water, the city or a long wall',()=>{
  for(const t of [...trees,...far]){
    assert.ok(queryNearestRoad(t.x,t.z).clearance>3,`road ${t.x},${t.z}`);
    assert.ok(!touchesBurialPlot(t.x,t.z,1.5),`grave ${t.x},${t.z}`);
    assert.ok(!isInsideThemistocleanWall(t.x,t.z));
    for(const s of Object.values(ANCIENT_STREAMS))assert.ok(distToPolylineWithTangent(t.x,t.z,s.pts).dist>s.width/2+2,`water ${t.x},${t.z}`);
    for(const w of Object.values(LONG_WALLS))assert.ok(distToPolylineWithTangent(t.x,t.z,w).dist>8);
  }
});
test('the lane is open from the Academy road into the orchard',()=>{
  const at=v=>v<-25?91.2:v<-13?91.2+4.8*(v+25)/12:lane;
  for(let v=-35;v<97;v+=.5){
    const [x,z]=grovePoint(at(v),v);
    assert.ok(!touchesBurialPlot(x,z,.6),`grave at ${v}`);
    for(const t of trees)assert.ok(Math.hypot(t.x-x,t.z-z)>2.2);
    if(v>-28)assert.equal(groveSward(x,z),0);
  }
  assert.ok(queryNearestRoad(...grovePoint(91.2,-36)).clearance<=1);
  for(const [[a,b],[c,d]] of walls)if(b===d)assert.ok(!(Math.min(a,c)<lane&&Math.max(a,c)>lane));else assert.ok(!(Math.min(b,d)<alley&&Math.max(b,d)>alley)||a<0||a>210);
});
test('trees keep nine feet from the boundary wall, as Solon asked',()=>{
  for(const t of trees)for(const [[a,b],[c,d]] of walls){const s=Math.min(1,Math.max(0,((t.u-a)*(c-a)+(t.v-b)*(d-b))/((c-a)**2+(d-b)**2)));assert.ok(Math.hypot(t.u-a-s*(c-a),t.v-b-s*(d-b))>2.7,`${t.u},${t.v}`)}
});
test('local and world coordinates agree',()=>{
  const [u,v]=groveLocal(...grovePoint(120,44));
  assert.ok(Math.abs(u-120)<.2&&Math.abs(v-44)<.2);assert.ok(inGreatGrove(...grovePoint(120,44)));assert.ok(!inGreatGrove(...grovePoint(120,160)));
});
test('loose trees of the basin leave the plots free',()=>{
  const {trees:loose}=basinGroves(()=>40);
  assert.ok(loose.length>200);for(const t of loose)assert.ok(!nearOrchard(t.x,t.z));
});
test('trunks reach into the ground and far forms stay light',()=>{
  for(const kind of Object.keys(oliveForms)){
    const s=orchardOlive(kind),tri=g=>g.index.count/3;
    assert.ok(s.wood.boundingBox.min.y<-.3&&s.leaves.boundingBox.min.y>-.4,kind);
    assert.ok(tri(s.leaves)<8000&&tri(s.wood)<34000&&tri(s.farLeaves)+tri(s.farWood)<1900&&tri(s.hillLeaves)<=130,kind);
    for(const g of [s.wood,s.leaves])for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v));
  }
});
