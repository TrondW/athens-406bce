import './old-plan.mjs';
import {serviceAtlasMatches} from '../docs/coordination/evidence/service-atlas-binding.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {AthensMapOverlay} from '../src/ui/athens_map_overlay.js';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {residentialPaths} from '../src/city/residential-paths.js';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('docs/Reconstruction.html');
const {pathTurns,scene}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
const fit=eastBankWalk(residentialPaths);
const match=fit[606].pts;

test('the standalone map draws the same turn as the soil without moving an audit point',()=>{
  assert.deepEqual(Object.keys(pathTurns),['606']);
  assert.deepEqual(scene.paths[606].pts.at(-1),[69.5,-556]);
  assert.deepEqual(pathTurns[606],match);
  const client=html.slice(html.indexOf('function atlas('));
  function span(start,end){
    const a=client.indexOf(start),b=client.indexOf(end,a);
    assert.ok(a>=0&&b>a);
    return client.slice(a,b);
  }
  const lines=[];
  // Clip tightly around the new road join. A box computed from the
  // original vertices would incorrectly suppress this segment.
  runInNewContext([
    span('const paths=scene.paths.map','const placements='),
    span('for(const p of paths){','function schedule('),
    span("if($('paths').checked)","for(const s of streams)"),
  ].join('\n'),{scene,pathTurns,$:()=>({checked:true}),cx:match.at(-1)[0],cz:match.at(-1)[1],
    scale:10,w:30,h:30,line:pts=>lines.push(pts)});
  assert.ok(lines.includes(pathTurns[606]));
  assert.ok(!lines.includes(scene.paths[606].pts));
  assert.equal(scene.paths[606].bounds,undefined);
});

test('the actual travel canvas emits the low approach and keeps the normal path width cutoff',()=>{
  const traces=[];
  let points;
  const ctx=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
    beginPath(){points=[]},
    moveTo(x,z){points.push([x-1080,z-960])},
    lineTo(x,z){points.push([x-1080,z-960])},
    stroke(){if(this.strokeStyle==='rgba(204,182,142,0.21)')traces.push(points)},
  },{get:(o,k)=>o[k]??(()=>{})});
  AthensMapOverlay.prototype.render.call({isOpen:true,_ctx:ctx,_canvas:{width:1900,height:1680}});
  const visible=fit.filter(p=>p.width>=1.35);
  assert.equal(traces.length,visible.length);
  const round=pts=>pts.map(p=>p.map(v=>+v.toFixed(6)));
  for(const [i,p] of visible.entries())assert.deepEqual(round(traces[i]),round(p.pts));
  assert.ok(visible.includes(fit[606]));
});

test('map display correction retains the service graph, solver data and all site geometry',()=>{
  const three=JSON.parse(read('docs/coordination/evidence/three-entrances.json'));
  const current=JSON.parse(read('docs/coordination/evidence/six-entrances.json'));
  const display=JSON.parse(read('docs/coordination/evidence/lanes-display-binding.json'));
  const earlier=JSON.parse(read('docs/coordination/evidence/lanes-atlas-binding.json'));
  const sha=s=>createHash('sha256').update(s).digest('hex');
  assert.equal(earlier.atlas,display.previous);
  assert.equal(display.atlas,three.previous);
  assert.equal(three.atlas,current.previous);
  assert.equal(three.held.research,current.held.research);
  assert.equal(display.pathTurns,current.pathTurns);
  assert.equal(sha(read('docs/coordination/evidence/six-entrances.json')),'6d563424700ad444e20410e221efb4867d1ad17e87e00c404ddd8800896e2923');
  assert.ok(serviceAtlasMatches(current.atlas,sha(html)));
  const {finds}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
  assert.equal(sha(JSON.stringify(finds.map(f=>[f.id,f.marker]))),'7cce0653a0cf777ea2909e7f910667d10870357cfa1797e6bed94d7487b699dc');
  assert.equal(sha(read(current.file)),current.register);
  assert.equal(sha(read('src/city/residential-paths.js')),current.sources['src/city/residential-paths.js']);
  assert.equal(sha(JSON.stringify(scene.paths.filter((_,i)=>!current.opened.some(r=>r.index===i)))),current.held.traces);
  assert.equal(sha(JSON.stringify(scene)),current.scene);
  assert.equal(sha(JSON.stringify(pathTurns)),current.pathTurns);
});

test('ten inferred entries expose entrance studies, with the walk link restricted to a served page',()=>{
  const code=html.slice(html.indexOf('const accessStudies='),html.indexOf('function showLot('));
  assert.ok(code.includes('function entranceStudy('));
  const studies=JSON.parse(read('docs/coordination/evidence/three-entrances.json')).opened;
  const more=JSON.parse(read('docs/coordination/evidence/six-entrances.json')).opened;
  const ids=studies.concat(more,{lot:'lot--2152-3035',landing:8190});
  assert.equal(ids.length,10);
  const context={location:{protocol:'https:'}};
  const study=runInNewContext(code+';entranceStudy',context);
  const access=runInNewContext(code+';workAccess',{});
  assert.match(access([,,,,,,false]),/permission to enter.*unknown/);
  assert.match(access([,,,,,,true]),/Street-facing workshop/);
  assert.deepEqual(scene.life.parcels.filter(p=>study(p[0])).map(p=>p[0]).sort(),ids.map(r=>r.lot).sort());
  for(const {lot,landing} of ids){
    context.location.protocol='https:';
    const panel=study(lot);
    assert.ok(panel.includes('Entrance '+landing+' · inferred'));
    const paths=[...panel.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(paths.length,3);
    for(const p of paths.slice(0,2))assert.ok(read('docs/'+p).length>100);
    assert.ok(paths[2].startsWith('../?spot='));
    context.location.protocol='file:';
    assert.ok(!study(lot).includes('spot='));
  }
});
