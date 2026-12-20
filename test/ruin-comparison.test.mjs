import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ATHENS_ORIGIN,enuToWGS84} from '../src/geo/enu.js';
import {modernRuins,modernGeoJSON,compareRuins,loadModernRuins} from '../tools/ruin-comparison.mjs';

// Synthetic IDs and coordinates for a checkout without the optional cache.
function fixture(){
  const points=[[0,0],[3,0],[3,6],[0,6]];
  const coord=([x,z])=>enuToWGS84(x,z);
  const tags={historic:'ruins',name:'Local','name:en':'English','name:el':'Greek'};
  const nodes=points.map((p,i)=>({type:'node',id:i+1,...coord(p),...(i?{}:{tags})}));
  const ring={type:'way',id:1,nodes:[1,2,3,4,1]};
  const line={type:'way',id:2,nodes:[1,2,3]};
  const original={osm3s:{timestamp_osm_base:'2000-01-01T00:00:00Z'},elements:[
    ...nodes,{...ring,tags},ring,{...line,tags},{type:'relation',id:9,tags},
  ]};
  const base={name:'English',name_local:'Local',historic:'ruins'};
  const summary={origin_lat:ATHENS_ORIGIN.lat,origin_lon:ATHENS_ORIGIN.lon,count:3,features:[
    {...base,osm_id:'node/1',...coord(points[0]),enu_xz:points[0],polygon_enu:null},
    {...base,osm_id:'way/1',...coord([1.5,3]),enu_xz:[1.5,3],polygon_enu:[...points,points[0]]},
    {...base,osm_id:'way/2',...coord([2,2]),enu_xz:[2,2],polygon_enu:points.slice(0,3)},
  ]};
  return [original,summary];
}
const signed=ring=>{
  const [a,b]=ring[0];
  return ring.slice(1).reduce((sum,[x,y],i)=>sum+(ring[i][0]-a)*(y-b)-(x-a)*(ring[i][1]-b),0);
};
function checkRoundTrip(rows){
  const collection=JSON.parse(JSON.stringify(modernGeoJSON(rows)));
  assert.equal(collection.type,'FeatureCollection');
  for(const [i,{id,geometry:{type,coordinates},properties}] of collection.features.entries()){
    const row=rows[i];
    assert.equal(id,row.id);
    assert.equal(properties.source,'https://www.openstreetmap.org/'+id);
    assert.match(properties.scope,/Modern only/);
    assert.match(properties.license,/ODbL/);
    assert.match(properties.attribution,/OpenStreetMap contributors/);
    const ring=type==='Polygon'?coordinates[0]:type==='Point'?[coordinates]:coordinates;
    if(type==='Polygon'){
      assert.deepEqual(ring.at(-1),ring[0]);
      assert.ok(signed(ring)>0,id);
    }
    const expected=type==='Polygon'&&signed(row.coordinates)<0?[...row.coordinates].reverse():row.coordinates;
    assert.deepEqual(ring,expected,id);
    for(const [j,[x,z]] of row.geometry.entries()){
      const {lon,lat}=enuToWGS84(x,z);
      assert.ok(Math.hypot(lon-row.coordinates[j][0],lat-row.coordinates[j][1])<1e-11,id);
    }
  }
}

test('typed IDs, raw vertices, named skeleton duplicates and open paths survive conversion',()=>{
  const [raw,summary]=fixture(),copy=structuredClone([raw,summary]);
  const rows=modernRuins(raw,summary);
  assert.deepEqual(rows.map(r=>r.shape),['point','polygon','line']);
  assert.equal(rows[1].nativeName,'Greek');
  assert.equal(rows[1].localName,'Local');
  assert.equal(rows[1].name,'English');
  checkRoundTrip(rows);
  assert.deepEqual([raw,summary],copy);
  const matches=compareRuins(rows,{
    named:{source:'OSM way/1 + study',enu:[1.5,3]},
    displaced:{source:'OSM node/1',enu:[0,4]},
    noID:{source:'English',enu:[0,0]},
  });
  assert.deepEqual(matches.map(m=>[m.id,m.offset_m,m.agreesAtCentimetres]),[['way/1',0,true],['node/1',4,false]]);
});
test('a changed origin, missing vertex, conflicting skeleton or stale summary fails closed',()=>{
  for(const [change,error] of [
    [(_,s)=>s.origin_lat+=1,/origin/],
    [(r)=>r.elements.splice(3,1),/node\/4/],
    [(r)=>r.elements.splice(1,0,{...r.elements[0],lat:31}),/conflicting/],
    [(_,s)=>s.features[0].enu_xz=[1,2],/anchor/],
    [(_,s)=>s.features[2].polygon_enu.pop(),/geometry/],
    [(_,s)=>s.features[2].osm_id='way/1',/duplicate/],
  ]){
    const args=fixture();
    change(...args);
    assert.throws(()=>modernRuins(...args),error);
  }
});

const available=['ruins','enu'].every(k=>existsSync(new URL('../external_assets/gis/osm_athens_'+k+'.json',import.meta.url)));
test('locked cache round trips all typed records and the inspector selects only an exact ID',
  {skip:available?false:'Optional local OSM cache absent'},async()=>{
    const rows=await loadModernRuins();
    assert.equal(rows.length,183);
    assert.deepEqual(['point','line','polygon'].map(k=>rows.filter(r=>r.shape===k).length),[81,4,98]);
    checkRoundTrip(rows);
    const file=fileURLToPath(new URL('../tools/ruin-comparison.mjs',import.meta.url));
    const inspect=id=>spawnSync(process.execPath,[file,'inspect',id],{encoding:'utf8'});
    const row=rows.find(r=>r.shape==='line'),yes=inspect(row.id);
    assert.equal(yes.status,0,yes.stderr);
    assert.deepEqual(JSON.parse(yes.stdout).coordinates,row.coordinates);
    for(const id of [row.id.split('/')[1],row.id+'x','way/99999999999999']){
      const no=inspect(id);
      assert.equal(no.status,1);
      assert.equal(no.stdout,'');
    }
  });
