import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {steel,veil} from '../src/ui/look.js';
import {AthensMapOverlay} from '../src/ui/athens_map_overlay.js';
import {THEMISTOCLEAN_WALL_RING} from '../src/city/athens_master_plan.js';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {residentialPaths} from '../src/city/residential-paths.js';
import {digest,evidence,needs,optional,record,snapshot} from './support/evidence.mjs';

const [threeFile,sixFile,displayFile,earlierFile]=['three-entrances','six-entrances','lanes-display-binding','lanes-atlas-binding']
  .map(name=>evidence(name+'.json'));
const three=record(threeFile),current=record(sixFile);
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
  const traces=[],wall=THEMISTOCLEAN_WALL_RING;
  let points,ring;
  const ctx=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
    beginPath(){points=[]},
    moveTo(x,z){points.push([x,z])},
    lineTo(x,z){points.push([x,z])},
    closePath(){ring??=points},
    stroke(){if(this.strokeStyle===veil(steel,.6))traces.push(points)},
  },{get:(o,k)=>o[k]??(()=>{})});
  AthensMapOverlay.prototype.render.call({isOpen:true,_ctx:ctx,_canvas:{width:1900,height:1680}});
  // The frame of the map follows the wall, which moved with D34. Read the scale
  // of both axes off the wall on the same canvas and measure the lanes with it.
  const far=wall.length>>1;
  const metres=p=>p.map((v,k)=>wall[0][k]+(v-ring[0][k])*(wall[far][k]-wall[0][k])/(ring[far][k]-ring[0][k]));
  const drawn=(pixels,pts)=>{
    assert.equal(pixels.length,pts.length);
    pixels.map(metres).forEach((p,i)=>p.forEach((v,k)=>assert.ok(Math.abs(v-pts[i][k])<1e-6,p+' differs from '+pts[i])));
  };
  drawn(ring,wall);
  const visible=fit.filter(p=>p.width>=1.35);
  assert.equal(traces.length,visible.length);
  for(const [i,p] of visible.entries())drawn(traces[i],p.pts);
  assert.ok(visible.includes(fit[606]));
});

const sha=s=>createHash('sha256').update(s).digest('hex');
test('the dated map corrections follow one another and hold the same turn as the present atlas',
needs(threeFile,sixFile,displayFile,earlierFile),()=>{
  const display=record(displayFile),earlier=record(earlierFile);
  assert.equal(earlier.atlas,display.previous);
  assert.equal(display.atlas,three.previous);
  assert.equal(three.atlas,current.previous);
  assert.equal(three.held.research,current.held.research);
  assert.equal(display.pathTurns,current.pathTurns);
  assert.equal(digest(sixFile),'6d563424700ad444e20410e221efb4867d1ad17e87e00c404ddd8800896e2923');
  assert.equal(sha(JSON.stringify(pathTurns)),current.pathTurns);
});

test('the register of closed fronts is the one written down with the last correction',needs(sixFile,evidence('lanes-1dc42c9e.json')),()=>{
  assert.equal(digest(current.file),current.register);
});

// The correction was measured on one export of the atlas. A second export was
// checked for reuse and has its own hash.
const bindingFile=evidence('service-atlas-binding.mjs');
const {serviceAtlasMatches,verified}=await optional(bindingFile);
const paths='src/city/residential-paths.js';
const dated=snapshot({made:'18 December',tool:evidence('six-entrances.mjs'),
  sources:()=>({[paths]:current.sources[paths],'docs/Reconstruction.html':verified})},sixFile,bindingFile);
test('map display correction retains the service graph, solver data and all site geometry',dated,()=>{
  assert.ok(serviceAtlasMatches(current.atlas,sha(html)));
  const {finds}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
  assert.equal(sha(JSON.stringify(finds.map(f=>[f.id,f.marker]))),'7cce0653a0cf777ea2909e7f910667d10870357cfa1797e6bed94d7487b699dc');
  assert.equal(sha(JSON.stringify(scene.paths.filter((_,i)=>!current.opened.some(r=>r.index===i)))),current.held.traces);
  assert.equal(sha(JSON.stringify(scene)),current.scene);
});

const code=html.slice(html.indexOf('const accessStudies='),html.indexOf('function showLot('));
const linked=panel=>[...panel.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
test('ten inferred entries expose entrance studies, with the walk link restricted to a served page',needs(threeFile,sixFile),()=>{
  assert.ok(code.includes('function entranceStudy('));
  const ids=three.opened.concat(current.opened,{lot:'lot--2152-3035',landing:8190});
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
    const paths=linked(panel);
    assert.equal(paths.length,3);
    assert.ok(paths[2].startsWith('../?spot='));
    context.location.protocol='file:';
    assert.ok(!study(lot).includes('spot='));
  }
});

// From a file the panel has only its two links to the plan and the notes.
const study=runInNewContext(code+';entranceStudy',{location:{protocol:'file:'}});
const pages=[...new Set(scene.life.parcels.flatMap(([lot])=>linked(study(lot))))].map(p=>'docs/'+p);
test('every plan and note linked from an entrance study has content',needs(...pages),()=>{
  assert.equal(pages.length,6);
  for(const page of pages)assert.ok(read(page).length>100);
});
