import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {register,validate,publish,geojson} from '../tools/history.mjs';
import {current} from '../tools/reconstruct.mjs';
import {wgs84ToENU} from '../src/geo/enu.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {plotAccess} from '../src/city/residential-paths.js';
import {serviceGroups} from '../tools/household-routes.mjs';
import {easternDetails} from '../tools/eastern-studies.mjs';

const file=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const board=current(),data=register(board);
const {sites}=data;
const byId=new Map(sites.map(f=>[f.id,f]));
const html=file('docs/Reconstruction.html');
const atlas=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
const published=JSON.parse(file('data/history/athens.json'));
const bad=(name,mutate,expect)=>test(name,()=>{
  const altered=structuredClone(data);
  mutate(altered,id=>altered.sites.find(f=>f.id===id));
  assert.throws(()=>validate(altered),expect);
});

test('agent rules, dated register, atlas, and GIS agree on active sources and sites',()=>{
  publish(data);
  assert.ok(file('AGENTS.md').includes('data/history/principles.json'));
  assert.ok(file(data.agentGuide.readBeforeDesign).includes(data.epoch));
  assert.equal(new Set(data.rules.map(r=>r.id)).size,data.rules.length);
  assert.deepEqual(atlas.rules,published.rules);
  assert.deepEqual(atlas.controlPoints,published.controlPoints);
  assert.deepEqual(atlas.terrain,published.terrain);
  assert.deepEqual(atlas.exclusions,published.exclusions);
  assert.deepEqual(atlas.sources,published.sources);
  assert.equal(atlas.finds.length,sites.length);
  for(const [i,r] of atlas.finds.entries()){
    const {survey,...f}=published.sites[i];
    assert.deepEqual(r,f,'stale atlas record '+f.id);
  }
  new Script(html.split('<script>')[1].split('</script>')[0]);
  for(const f of board.finds){
    const rec=byId.get(f.id);
    assert.equal(rec.fit,f.fit);
    if(rec.fit==='compatible')assert.ok(rec.marker);
    if(!f.survey?.geometry)assert.equal(rec.marker,undefined,f.id);
    if(!rec.marker)assert.ok(rec.locate?.length>5,f.id);
  }
  for(const id of Object.keys(MONUMENTS_406BCE))assert.ok(byId.get('monument-'+id).marker);
  for(const [id,plate] of Object.entries(easternDetails)){
    assert.equal(atlas.plates[id].svg,plate.svg,id);
    for(const s of plate.sources??[])assert.ok(byId.get(id).sources.some(k=>data.sources.find(t=>t.id===k).url===s.url));
  }
  for(const f of sites.filter(f=>f.kind==='study')){
    assert.equal(f.marker.precision,'model');
    for(const finding of f.findings)assert.ok(f.evidence.includes(finding.model));
  }
});

test('published coordinates stay attached to their citations and distinct from scene centres',()=>{
  assert.ok(data.controlPoints.length>=51);
  assert.equal(new Set(data.controlPoints.map(t=>t.id)).size,data.controlPoints.length);
  for(const t of data.controlPoints){
    const f=byId.get(t.id);
    assert.deepEqual(f.marker.wgs84,[t.lon,t.lat],f.id);
    assert.ok(f.sources.some(k=>data.sources.find(s=>s.id===k).url===t.url),f.id);
  }
  assert.deepEqual(byId.get('water-klepsydra').marker.wgs84,[23.72512,37.97207]);
  assert.equal(byId.get('circuit-dipylon').marker.offset,7.21);
  assert.equal(byId.get('monument-asclepieion').marker.offset,40.76);
  assert.equal(byId.get('agora-north-two-room').marker,undefined);
  assert.equal(byId.get('agora-strategeion').marker.shape,'polygon');
  for(const m of ['water','rubble'])assert.equal(byId.get('agora-poikile-'+m).marker.shape,'line');
});

test('each exported vertex round-trips in longitude, latitude order with counterclockwise exteriors',()=>{
  const features=geojson(data).features;
  assert.equal(new Set(features.map(f=>f.id)).size,features.length);
  assert.equal(features.length,sites.filter(f=>f.marker).length+data.coasts.length);
  assert.deepEqual(new Set(features.map(f=>f.geometry.type)),new Set(['Point','LineString','Polygon']));
  for(const {geometry:{type,coordinates:c},id,properties:p} of features){
    const m=byId.get(id)?.marker;
    const raw=m?.geometry??data.coasts[Number(id.slice(6))];
    const points=type==='Point'?[c]:type==='Polygon'?c[0]:c;
    const round=points.map(([lon,lat])=>{
      const [x,,z]=wgs84ToENU(lat,lon);
      assert.ok(lat>37&&lat<39&&lon>23&&lon<25);
      return [x,z];
    });
    assert.ok(p.sources.every(s=>/^https?:/.test(s)));
    if(type==='Polygon'){
      assert.deepEqual(points[0],points.at(-1));
      const turn=points.slice(1).reduce((sum,[x,y],i)=>sum+(points[i][0]-points[0][0])*(y-points[0][1])-(points[i][1]-points[0][1])*(x-points[0][0]),0);
      assert.ok(turn>0,id);
      if(raw.length<round.length)round.pop();
      if(Math.hypot(round[1][0]-raw[1][0],round[1][1]-raw[1][1])>.002)
        round.splice(1,round.length-1,...round.slice(1).reverse());
    }
    assert.equal(round.length,raw.length,id);
    round.forEach(([x,z],k)=>assert.ok(Math.hypot(x-raw[k][0],z-raw[k][1])<.002,id));
  }
});

bad('a source cannot disappear',(d,get)=>get('agora-north-ne').sources=[],/missing reference/);
bad('an excluded phase cannot request a model',d=>d.sites.find(f=>f.fit==='excluded').buildFile='fake',/incompatible phase/);
bad('a later shrine cannot replace the Archaic model',(d,get)=>get('monument-dionysus_sanctuary').name='New Temple of Dionysus Eleuthereus',/incompatible monument/);
bad('a fitted position cannot be labelled measured',(d,get)=>get('agora-strategeion').marker.precision='measured',/survey metadata/);
bad('a coordinate with exchanged axes fails',(d,get)=>get('water-eleonas-crossing').marker.wgs84.reverse(),/axis error/);
bad('moving the scene while keeping the published locality fails',(d,get)=>{
  const m=get('monument-tholos').marker;
  m.scene=[m.point[0]+90,m.point[1]];m.offset=90;
},/registration baseline/);
bad('regenerating geographic positions cannot silently move the Dipylon',(d,get)=>{
  const a=get('circuit-dipylon'),b=get('circuit-sacred');
  a.marker=b.marker;
},/lost its published location/);
bad('a scan lead is insufficient to advertise LiDAR',d=>d.terrain.reference.ingestedLidar=true,/true !== false/);

test('a modeled service always has the advertised use and all audited plots show a route or an explicit gap',()=>{
  const {parcels,roleText}=atlas.scene.life;
  assert.equal(parcels.length,atlas.scene.houses.length);
  assert.equal(new Set(parcels.map(p=>p[0])).size,parcels.length);
  const audit=new Map(plotAccess.map(a=>[a.center.map(v=>v.toFixed(3)).join(','),a]));
  // The route audit covers the seeded houses. Those kept by the block plan
  // carry its result, and every other plot fronts a planned street.
  const kept=parcels.filter(p=>p[12]).length;
  assert.ok(kept>0&&kept<=audit.size);
  for(const [i,p] of parcels.entries()){
    const [id,,role,,,,publicDoor,distance,,counter,near,kiln,type,reason,walking]=p;
    assert.ok(roleText[role],id);
    // Collider centres shift with asymmetric wings. Use the original
    // placement for joining the audit, then check it lies in the shell.
    const key=p[15],[x,z]=key.split(',').map(Number);
    const [cx,cz,w,d]=atlas.scene.houses[i];
    assert.ok(Math.hypot(x-cx,z-cz)<Math.min(w,d),id);
    assert.equal(type,audit.get(key)?.type??null,id);
    assert.equal(reason,audit.get(key)?.reason??null,id);
    // Plots added by the block plan open on their own street, which the route
    // audit does not list.
    if(type&&['grain','bread','produce','wine','retail'].includes(role))assert.ok(publicDoor,id);
    if(type&&role==='pottery')assert.ok(kiln<=42,id);
    if(type&&counter)assert.ok(publicDoor&&!(distance<0),id);
    assert.equal(walking.length,serviceGroups.length);
    for(const [k,[j,d]] of walking.entries()){
      assert.ok(serviceGroups[k].includes(parcels[near[k][0]][2]),id);
      if(j<0){assert.equal(d,null);continue}
      assert.ok(distance!=null&&distance>=0&&parcels[j][7]!=null&&parcels[j][7]>=0,id);
      assert.ok(serviceGroups[k].includes(parcels[j][2]),id);
      assert.ok(Number.isFinite(d)&&d>=0,id);
      if(i===j)assert.equal(d,0,id);
    }
  }
});
