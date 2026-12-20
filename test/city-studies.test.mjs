import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {districtDetails,districtFinish,districtViews} from '../pipeline/district-views.mjs';
import {locations,reviewRoute} from '../tools/city-scenes.mjs';
import {PNG} from 'pngjs';
import {completeFrame} from '../tools/city-frame.mjs';
import {resume,renderPlan,studySelection} from '../tools/city-studies.mjs';

test('a failed study yields the renderer to the next stop and can be retried independently',t=>{
  const dir=mkdtempSync(join(tmpdir(),'athens-retry-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const stops=locations.slice(2,5),visits=[];
  const pass=(s,record)=>{
    visits.push(s.id);
    if(s.id==='grove'&&record.attempt===1)throw Error('interrupted');
    return {frames:[s.id+'.png']};
  };
  assert.deepEqual(resume(stops,dir,pass).map(s=>s.state),['complete','failed','complete']);
  assert.deepEqual(resume(stops,dir,pass).map(s=>s.attempt),[1,2,1]);
  assert.deepEqual(visits,['copyist','grove','tripods','grove']);
  writeFileSync(join(dir,'tripods.json'),JSON.stringify({state:'running',attempt:2}));
  const records=resume(stops,dir,pass,r=>r.id!=='copyist');
  assert.deepEqual(records.map(s=>s.attempt),[2,2,3]);
  assert.deepEqual(visits.slice(-2),['copyist','tripods']);
});

test('each supported study names the full set required to advance the render pass',()=>{
  const plans=locations.map(renderPlan).filter(Boolean);
  assert.equal(plans.length,locations.length);
  assert.equal(new Set(plans.map(p=>p.prefix)).size,plans.length);
  for(const {frames} of plans)assert.equal(frames.length,new Set(frames).size);
  assert.equal(plans.find(p=>p.prefix==='tripods').frames.length,9);
  assert.equal(plans.filter(p=>p.dir==='rooms').length,8);
});

test('the renderer cannot silently skip requests outside a selected stretch',()=>{
  assert.throws(()=>studySelection('grove','tripods','council'),/within/);
  assert.throws(()=>studySelection('grove','tripods','no-such-scene'),/within/);
  const {planFor,stops}=studySelection('grove','tripods','tripods');
  assert.equal(stops.length,2);
  assert.equal(planFor(stops[0]),null);
  assert.equal(planFor(stops[1]).prefix,'tripods');
});

test('resume rejects an interrupted image or a corrupt chunk even if a file is large enough',t=>{
  const dir=mkdtempSync(join(tmpdir(),'athens-image-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'view.png');
  const pixels=new PNG({width:128,height:96});
  for(let j=0;j<pixels.data.length;j++)pixels.data[j]=Math.floor(125*(1+Math.sin(j**2)));
  const bytes=PNG.sync.write(pixels);
  assert.ok(bytes.length>1024);
  writeFileSync(file,bytes);
  assert.ok(completeFrame(file));
  writeFileSync(file,bytes.subarray(0,-2));
  assert.equal(completeFrame(file),false);
  bytes[64]^=1;
  writeFileSync(file,bytes);
  assert.equal(completeFrame(file),false);
});

test('an opaque black render with dither does not displace the last visible study',t=>{
  const dir=mkdtempSync(join(tmpdir(),'athens-dark-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'v025.png');
  const frame=new PNG({width:100,height:100});
  for(let i=0;i<frame.data.length;i+=4){
    frame.data.fill((i>>2)%2,i,i+3);
    frame.data[i+3]=255;
  }
  writeFileSync(file,PNG.sync.write(frame));
  assert.equal(completeFrame(file),false);
  frame.data.fill(21,0,80);
  writeFileSync(file,PNG.sync.write(frame));
  assert.ok(completeFrame(file));
});

test('each district study has either a city camera or a local building lens',()=>{
  const {route}=reviewRoute(new URLSearchParams('through=roads&people=0'));
  for(const [id,names] of Object.entries(districtViews)){
    const scene=route.find(s=>s.id===id);
    const lenses=districtDetails[id]?.lenses??[];
    for(const lens of lenses)assert.ok(Object.hasOwn(names,lens[0]));
    for(const key of Object.keys(names)){
      const hits=[...scene.views.map(v=>v.id),...lenses.map(v=>v[0])].filter(v=>v===key);
      assert.equal(hits.length,1,id+' / '+key);
    }
  }
});

test('Cycles separates the timber deck, fired spout and water from the limestone banks',()=>{
  const finish=name=>districtFinish({name,material:{transparent:true,opacity:.26}});
  assert.equal(districtFinish({name:'eridanos-road-decks'}),'cedar');
  assert.equal(finish('dipylon-spring-flow'),'wellWater');
  assert.equal(finish('dipylon-spring-runoff'),'wellWater');
  assert.equal(finish('dipylon-spring-outlet'),'smoothTerracotta');
});

test('Cycles retains the separate leaf and petal colours in a florist batch',()=>{
  const name='agora-myrtle-wreaths-and-flowers';
  assert.equal(districtFinish({name,geometry:{attributes:{color:{itemSize:3}}}}),'pigment');
});

test('cycles distinguishes structural shadow batches from projected shadows',()=>{
  const material=(name,key,extra)=>districtFinish({name,material:{name:key,...extra}});
  assert.equal(material('themistoclean-city-wall:batched-shadow','themistoclean-wall-mudbrick'),'MudbrickWall');
  assert.equal(material('themistoclean-city-wall:batched-shadow','themistoclean-wall-socle'),'palePoros');
  assert.equal(material('stoa:contact-ao-shadows','ashlar'),undefined);
  assert.equal(material('court','athens-v6-sanctuary-dionysus-multi-zone-plaza'),'beatenEarthTavern');
  assert.equal(material('screen','poros',{transparent:true,opacity:.1}),undefined);
  assert.equal(material('hut','refugee-weathered-canvas'),'linenSack');
});
