// Orchard inside the wall, old fields and weeds outside it: free ground, open paths, light forms.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {whole} from '../src/core/in-steps.js';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {ANCIENT_STREAMS,distToPolylineWithTangent,isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad}=await import('../src/city/athens_master_plan.js');
const {plantingClearance}=await import('../src/world/house-clearance.js');
const {touchesBurialPlot}=await import('../src/city/kerameikos-plots.js');
const F=await import('../src/world/fruit-plan.js'),W=await import('../src/world/wayside-plan.js'),H=await import('../src/world/hill-herbs.js');
const {tilledSward}=await import('../src/world/tilled-land.js');
const dry=(x,z,d)=>Object.values(ANCIENT_STREAMS).every(s=>distToPolylineWithTangent(x,z,s.pts).dist>s.width/2+d);

test('the orchard and its lane lie on free ground inside the wall',()=>{
  const vacant=plantingClearance(),{w,d}=F.orchard,free=(x,z)=>assert.ok(isInsideThemistocleanWall(x,z)&&queryNearestRoad(x,z).clearance>1&&vacant(x,z,.2)&&dry(x,z,2)&&!isCivicOrWaterExcluded(x,z,0),x+','+z);
  for(let u=-w/2;u<=w/2;u++)for(let v=-d/2;v<=d/2;v++)free(...F.fruitPoint(u,v));
  for(const [x,z] of F.lane.slice(0,3))free(x,z);
});
test('orchard trees keep Solon’s distances and room to grow',()=>{
  const list=F.fruitTrees();assert.equal(new Set(list.map(t=>t.kind)).size,4);
  for(const t of list){
    const edge=Math.min(F.orchard.w/2-Math.abs(t.x-F.orchard.at[0]),F.orchard.d/2-Math.abs(t.z-F.orchard.at[1]));
    assert.ok(edge>(t.kind==='fig'?2.75:1.5),t.kind+edge);
    for(const o of list)assert.ok(o===t||Math.hypot(o.x-t.x,o.z-t.z)>4.2);
  }
});
test('old fields lie outside the wall, clear of graves, water and roads, with a way in',()=>{
  for(const f of W.fields){
    for(let u=-f.w/2;u<=f.w/2;u+=2)for(let v=-f.d/2;v<=f.d/2;v+=2){const [x,z]=W.fieldPoint(f,u,v);assert.ok(!isInsideThemistocleanWall(x,z)&&queryNearestRoad(x,z).clearance>1&&dry(x,z,2)&&!touchesBurialPlot(x,z,1),f.id+' '+[u,v])}
    assert.ok(queryNearestRoad(...W.fieldPoint(f,...f.path[0])).clearance<.5,f.id+' path begins at the road');
    for(let i=1;i<f.path.length;i++)for(let t=0;t<=1;t+=.05){const u=f.path[i-1][0]+(f.path[i][0]-f.path[i-1][0])*t,v=f.path[i-1][1]+(f.path[i][1]-f.path[i-1][1])*t;
      for(const [a,b] of f.walls)assert.ok(distToPolylineWithTangent(u,v,[a,b]).dist>.95,f.id+' wall across the path');
      for(const [a,b,r] of f.heaps)assert.ok(Math.hypot(u-a,v-b)>r+.4,f.id+' heap on the path');
      if(i>1)assert.equal(tilledSward(...W.fieldPoint(f,u,v)),0)}
  }
});
test('weeds of the waste ground stay off roads, paths, water and graves',()=>{
  const seen={};
  for(const [X,Z] of [[610,-410],[640,-150],[-610,-960],[410,480],[-950,660]])for(let i=Math.floor(X/16)-4;i<X/16+4;i++)for(let j=Math.floor(Z/16)-4;j<Z/16+4;j++)for(const p of H.planWasteTile(i,j,16,heightAt)){
    seen[p.kind]=(seen[p.kind]??0)+1;
    assert.ok(queryNearestRoad(p.x,p.z).clearance>1&&!isInsideThemistocleanWall(p.x,p.z)&&dry(p.x,p.z,1)&&!touchesBurialPlot(p.x,p.z,.5)&&!W.onFieldWork(p.x,p.z),p.kind);
  }
  for(const k of ['squill','fennel','thistle','asphodel','cushion','mullein'])assert.ok(seen[k]>40,k+' '+seen[k]);
});
test('both scenes build with finite geometry and light far forms',async()=>{
  const {growFruitGarden}=await import('../src/world/fruit-garden.js'),{growWayside}=await import('../src/world/wayside-land.js'),{seaSquill,dryFennel}=await import('../src/plants/waste-ground.js');
  for(const grow of [growFruitGarden,growWayside]){
    let group;whole(()=>grow({engine:{addWorld(g){group=g}},ground:heightAt,collisionWorld:null}));assert.ok(group.children.length<50);
    group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(const v of p.array)assert.ok(Number.isFinite(v),o.name);if(/-mid/.test(o.name))assert.ok((o.geometry.index?.count??o.geometry.attributes.position.count)/3<800,o.name);assert.ok(o.isInstancedMesh||o.userData.streetDetailMaxDist,o.name+' has no limit')});
  }
  for(const g of [seaSquill,dryFennel])assert.ok(g(true).index.count<g().index.count*.25);
});
test('real leaves are finite, curved and get lighter with distance',async()=>{
  const {gardenCrop,leafyCrops}=await import('../src/plants/garden-crops.js'),{climberShape,closeVine}=await import('../src/plants/climbers.js');
  for(const k of leafyCrops){const n=[false,'mid',true].map(d=>{const g=gardenCrop(k,1,d);for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v),k);return g.index.count});assert.ok(n[0]>n[1]&&n[1]>n[2]*4,k+n)}
  // Leaves of natural size (leaf-size.js) are smaller and more: the whole vine grew from 14 500 to
  // 23 500 triangles, and leaf-size.test.mjs holds the same limit. Each form further out is far lighter.
  for(const kind of ['gobelet','staked']){
    const {near,far,hill}=climberShape('vine',kind),forms=[closeVine(kind),closeVine(kind,0,true),near,far,hill],n=forms.map(g=>g.index.count/3);
    for(const g of forms){assert.ok(g.attributes.aCanopy,kind);for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v),kind)}
    assert.ok(n[0]<26000,kind+' '+n);for(let i=1;i<n.length;i++)assert.ok(n[i]<n[i-1]*.4,kind+' '+n);
  }
});
