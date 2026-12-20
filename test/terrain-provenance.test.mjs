import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ATHENS_ORIGIN,enuToWGS84} from '../src/geo/enu.js';

const file=path=>new URL('../'+path,import.meta.url);
const load=path=>JSON.parse(readFileSync(file(path),'utf8'));
const record=load('data/history/terrain.json');
const {assets,sources,reference}=record;
const byId=Object.fromEntries(assets.map(a=>[a.id,a]));
const sourceIds=new Set(sources.map(s=>s.id));
const cached=assets.filter(a=>a.path.startsWith('external_assets/'));

test('terrain evidence distinguishes sampled modern surfaces, derived grades and survey leads',()=>{
  assert.equal(new Set(assets.map(a=>a.id)).size,assets.length);
  assert.equal(sourceIds.size,sources.length);
  assert.deepEqual(reference.origin,ATHENS_ORIGIN);
  assert.equal(reference.verticalCRS,'EPSG:3855');
  assert.equal(reference.ancientVerticalTie,false);
  assert.equal(reference.ingestedLidar,false);
  assert.equal(reference.productAccuracy.appliesToScene,false);
  assert.equal(reference.sourceKind,'modern-radar-dsm');
  const config=load(byId.config.path).coordinate_system;
  assert.equal(config.relative_sea_level_offset_m,reference.configuredSeaOffsetM);
  assert.equal(config.origin_lat_deg,reference.origin.lat);
  assert.equal(config.origin_lon_deg,reference.origin.lon);
  for(const source of sources){
    assert.ok(source.title&&source.note);
    assert.equal(new URL(source.url).protocol,'https:');
  }
  for(const scan of record.scans)assert.equal(scan.ingested,false,scan.site);
  for(const item of [...record.scans,...record.constraints])assert.ok(sourceIds.has(item.source));
  for(const item of record.biases)assert.ok(byId[item.asset]);
  for(const a of assets){
    assert.match(a.sha256,/^[0-9a-f]{64}$/);
    if(a.source)assert.ok(sourceIds.has(a.source));
    for(const id of a.inputs??[])assert.ok(byId[id]);
  }
});

test('the two north-up one-arcsecond point grids cover the full basin with no seam overlap',()=>{
  const {n38:n,n37:s,macro}=byId;
  const pitch=reference.stepArcsec/3600;
  for(const a of [n,s]){
    assert.deepEqual(a.geoTiffScale,[pitch,pitch,0]);
    assert.equal(a.sampleType,'Float32');
    assert.equal(a.nonfinite,0);
    assert.equal(a.width,3600);
    assert.equal(a.height,3600);
    const keys=a.geoKeyDirectory;
    const value=key=>keys[keys.indexOf(key)+3];
    assert.equal(value(1025),2);
    assert.equal(value(2048),4326);
    assert.ok(readFileSync(file(byId.fetch.path),'utf8').includes(a.url));
  }
  assert.equal(n.geoTiffTiepoint[3],s.geoTiffTiepoint[3]);
  assert.equal(n.geoTiffTiepoint[4]-n.height*pitch,s.geoTiffTiepoint[4]);
  const half=macro.halfExtentM;
  for(const x of [-half,half])for(const z of [-half,half]){
    const {lon,lat}=enuToWGS84(x,z);
    assert.ok(lon>=n.geoTiffTiepoint[3]&&lon<=n.geoTiffTiepoint[3]+(n.width-1)*pitch);
    assert.ok(lat<=n.geoTiffTiepoint[4]&&lat>=s.geoTiffTiepoint[4]-(s.height-1)*pitch);
  }
});

test('pipeline source and cached assets match the recorded byte counts and SHA-256 digests',t=>{
  for(const a of assets){
    if(cached.includes(a)&&!existsSync(file(a.path))){
      t.diagnostic('Unverified external file absent from this checkout: '+a.path);
      continue;
    }
    const buffer=readFileSync(file(a.path));
    assert.equal(buffer.length,a.bytes,a.path);
    assert.equal(createHash('sha256').update(buffer).digest('hex'),a.sha256,a.path);
  }
});

test('grid sizes, finite samples, elevation ranges and metadata agree with the stored surfaces',t=>{
  if(!existsSync(file(byId['grid-meta'].path)))return t.skip('External terrain cache missing, run the Python replay with the archived assets');
  const meta=load(byId['grid-meta'].path);
  assert.equal(meta.origin_lat,reference.origin.lat);
  assert.equal(meta.origin_lon,reference.origin.lon);
  for(const a of [byId.macro,byId.core]){
    const m=meta[a.id],data=readFileSync(file(a.path));
    assert.equal(a.bytes,4*a.gridN*a.gridN);
    assert.equal(a.spacingM,2*a.halfExtentM/(a.gridN-1));
    assert.equal(a.rebuildSHA256,a.sha256);
    assert.equal(a.unequalCells,0);
    assert.equal(m.file,'/'+a.path);
    assert.equal(m.pixelM,a.spacingM);
    assert.equal(m.gridN,a.gridN);
    assert.equal(m.halfExtentM,a.halfExtentM);
    let min=Infinity,max=-Infinity;
    for(let i=0;i<data.length;i+=4){
      const y=data.readFloatLE(i);
      min=Math.min(min,y);
      max=Math.max(max,y);
    }
    assert.equal(min,a.minM);
    assert.equal(max,a.maxM);
    assert.ok(Number.isFinite(min)&&Number.isFinite(max));
    assert.ok(Math.abs(m.minM-min)<=.005&&Math.abs(m.maxM-max)<=.005);
  }
});
