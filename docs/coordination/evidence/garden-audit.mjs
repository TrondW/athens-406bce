// Garden-only projection. Pass a trunk file from planting-sweep.mjs.
// Works without instancing the complete city, loading scanned plants or drawing.
import {readFileSync,writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=body=>createHash('sha256').update(body).digest('hex').slice(0,16);
const raw=readFileSync(process.argv[2]),trees=JSON.parse(raw);
const treeHash=sha(raw),routeHash=sha(readFileSync('src/city/residential-paths.js'));
assert.equal(treeHash,'431d8d7f346d46b5','This audit needs the reviewed cylinder export.');
assert.equal(routeHash,'ee7d6d6075a2a6dc','Retest access on the revised route file first.');
const rows=[];
globalThis.readGardenPlot=(x,z,shade,seed,tint,grass)=>rows.push({x,z,shade,seed,tint,grass});
registerHooks({
  load(url,context,next){
    const result=next(url,context);
    if(!/\/(athens_flora|city-gardens|summer-meadow)\.js$/.test(url))return result;
    let source=result.source.toString();
    if(url.endsWith('/athens_flora.js')){
      // Reuse the live exclusion predicates without executing the whole builder.
      const summit=source.match(/const isAcropolisCliffOrSummit = [^;]+;/)?.[0];
      const predicate=source.match(/cityGardens\(plantHeight,([\s\S]+?)\);/)?.[1];
      assert(summit&&predicate);
      source+='\n'+summit+'\nexport const gardenExclusion='+predicate+';\n';
    }else if(url.endsWith('/summer-meadow.js')){
      source+='\nexport const sampleMeadow=(id,soil)=>meadow(sites.find(s=>s.name===id),soil);';
    }else{
      const hook='clearGround(grass,.6,false);';
      assert.equal(source.split(hook).length,2);
      source=source.replace(hook,hook+'globalThis.readGardenPlot(x,z,shade,seed,tint,grass);');
    }
    return {...result,source};
  }
});
const {gardenExclusion}=await import('../../../src/world/athens_flora.js');
const {cityGardens}=await import('../../../src/world/city-gardens.js');
const {gardenTone,tendingChance}=await import('../../../src/world/garden-season.js');
const {gardenCarry}=await import('../../../src/world/garden-carry.js');
const {sampleMeadow}=await import('../../../src/world/summer-meadow.js');
const {RNG}=await import('../../../src/core/rng.js');
const {heightAt,loadAthensTerrain,normalAt}=await import('../../../src/world/athens_heightfield.js');
const {prepareNeighborhoodPlan}=await import('../../../src/city/athens_neighborhoods.js');
const {offlineMonument}=await import('../../../pipeline/monument-models.mjs');
const {clearHouseRoots,residentialTreeReserve}=await import('../../../src/world/house-clearance.js');
const {slopeReserve}=await import('../../../src/city/peripatos-route.js');
const {publicWells}=await import('../../../src/city/civic-fixtures.js');
const {classifyDeme}=await import('../../../src/city/athens_master_plan.js');
const {Color}=await import('three');
const fetch=globalThis.fetch;
globalThis.fetch=async url=>new Response(readFileSync('.'+url));
await loadAthensTerrain();
globalThis.fetch=fetch;
const layout=offlineMonument(prepareNeighborhoodPlan);
const {placements}=layout;
const water=[...publicWells,...placements[11]].map(({x,z,rotY})=>({x,z,rotY}));
const reserve=residentialTreeReserve();
const garden=cityGardens(heightAt,gardenExclusion);
// Every garden call clips in place. Pass the saved centres to the final
// spacing index only. No transplants or fresh scene generation are needed.
const clear=clearHouseRoots([],heightAt,null,slopeReserve,trees);
assert.equal(sha(JSON.stringify(trees)),treeHash);
const beds=garden.understory([trees],clear,new Map());
const geometry=createHash('sha256');
for(const batch of [garden.trees,beds.brush,beds.lavender,beds.capers]){
  geometry.update(JSON.stringify(batch, (k,v)=>['cr','cg','cb','tint'].includes(k)?undefined:v));
}
const colour=new Color(),patches=[],districts={};
const carry=gardenCarry(layout,[trees]),decisions={};
const sensitivity={24:0,36:0,48:0};
const green=tint=>{
  colour.setHex(tint);
  return colour.g>1.2*colour.r;
};
for(const {x,z,shade,tint,seed,grass} of rows){
  const retained=grass.filter(t=>!reserve(Math.fround(t.x),Math.fround(t.z),false));
  geometry.update(JSON.stringify(retained,(k,v)=>k==='tint'?undefined:v));
  if(!retained.length)continue;
  const [nx,ny,nz]=normalAt(x,z);
  const source=water.reduce((best,p,i)=>Math.hypot(x-p.x,z-p.z)<best.d?
    {id:i,d:Math.hypot(x-p.x,z-p.z)}:best,{d:Infinity});
  const slope=Math.hypot(nx,nz)/ny,well=water[source.id];
  const rise=heightAt(x,z)-heightAt(well.x,well.z);
  const rng=new RNG(seed);
  for(let i=0;i<4;i++)rng.random(); // angle, reach, bend and vigour
  const tall=shade||rng.chance(.64),draw=rng.random();
  const palette=shade?[0x57873a,0x669748,0x7fa749,0x5c9242]:
    tall?[0x6d9a41,0x729347,0x91ae52,0x7a9835]:[0x96a54b,0xacac55,0xa69a48];
  const old=palette[Math.floor(draw*palette.length)];
  const chance=reach=>tendingChance(source.d,slope,rise,reach);
  const trial=reach=>!shade&&draw<chance(reach)?carry(well,x,z,reach):null;
  const screen=trial(36);
  if(screen)decisions[screen.reason]=(decisions[screen.reason]??0)+1;
  const {kind,tint:expected}=gardenTone(shade,draw,screen&&screen.reason!=='clear'?0:chance(36));
  assert.equal(tint,expected,seed);
  for(const reach in sensitivity)if(trial(+reach)?.reason==='clear')sensitivity[reach]++;
  const dem=classifyDeme(x,z);
  const district=id=>districts[id]??={open:0,tended:0,shelter:0,oldGreen:0,green:0};
  district(dem)[shade?'shelter':'open']++;
  if(kind==='tended')district(dem).tended++;
  for(const g of retained){
    const row=district(classifyDeme(Math.fround(g.x),Math.fround(g.z)));
    if(green(old))row.oldGreen++;
    if(green(tint))row.green++;
  }
  patches.push({x,z,shade,tint,seed,dem,slope,rise,...source,green:green(tint),
    kind,old,oldGreen:green(old),tall,count:retained.length,screen});
}
const references={};
for(const id of ['lyceum','ilissos']){
  const batch=sampleMeadow(id,heightAt);
  clear(batch,.08,false);
  references[id]={clumps:batch.length,green:batch.filter(g=>green(g.tint)).length};
}
const summary={treeHash,routeHash,water,districts,references,sensitivity,decisions,geometry:geometry.digest('hex').slice(0,16),
  source:sha(readFileSync('src/world/city-gardens.js')),sites:rows.length};
assert.equal(summary.geometry,'e56168591f54b8a1','Geometry changed from the b244fa48 garden pass');
console.log({...summary,water:water.length});
for(const shade of [true,false]){
  const q=patches.filter(p=>p.shade===shade);
  console.log({shade,total:q.length,tall:q.filter(p=>p.tall).length,
    priorGreen:q.filter(p=>p.oldGreen).length,green:q.filter(p=>p.green).length,
    clumps:q.reduce((n,p)=>n+p.count,0)});
}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({...summary,patches}));
