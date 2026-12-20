import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {PNG} from 'pngjs';
import {selections,findSource,settings,renderStills,saveIndex} from '../tools/city-plates.mjs';

function temp(t){
  const dir=mkdtempSync(join(tmpdir(),'athens-stills-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
function png(width=64,lit=true){
  const frame=new PNG({width,height:width*9/16});
  frame.data.fill(lit?179:0);
  return PNG.sync.write(frame);
}

test('the district sequence starts at the colonnade and selects one existing camera per plan',()=>{
  const jobs=selections();
  assert.equal(jobs.length,35);
  assert.equal(new Set(jobs.map(j=>j.id)).size,35);
  assert.equal(jobs[0].camera,'v014');
  assert.equal(jobs.at(-1).id,'roads');
  assert.equal(jobs.filter(j=>j.dir==='rooms').length,8);
  assert.equal(settings(['--round=studio']).width,1920);
  assert.equal(settings(['--round=studio','--samples=32']).samples,32);
  for(const bad of ['--round=../../new','--threads=0','--width=727','--samples=4','--threads=33','--draft'])
    assert.throws(()=>settings(['--round=sample',bad]));
});

test('a missing file, black preview or draft does not displace the latest valid lens',t=>{
  const dir=temp(t),job=selections()[0];
  for(const [suffix,blend,lit] of [['',true,true],['-2',true,true],['-3',true,false],['-4',false,true],['-draft',true,true]]){
    const folder=join(dir,'parthenon'+suffix);
    mkdirSync(folder);
    if(blend)writeFileSync(join(folder,'Parthenon.blend'),'fixture');
    writeFileSync(join(folder,'v014.png'),png(64,lit));
  }
  assert.equal(findSource(dir,job),join(dir,'parthenon-2/Parthenon.blend'));
});

test('a failed still leaves its neighbours intact, can resume, and respects a changed source',t=>{
  const folder=temp(t),jobs=selections().slice(0,4).map(j=>({...j,key:'a',path:join(folder,'sample.blend')}));
  const opt={width:64,samples:8},first=png(),rendered=[];
  let calls=0;
  const noIndex=()=>{};
  const cards=renderStills(folder,opt,jobs,({id},scratch)=>{
    calls++;
    if(id==='market')throw Error('interrupted');
    writeFileSync(scratch,id==='copyist'?png(32):first);
  },noIndex);
  assert.equal(calls,4);
  assert.deepEqual(cards.map(c=>c.state),['ready','failed','failed','ready']);
  const render=({id},scratch)=>{rendered.push(id);writeFileSync(scratch,first)};
  renderStills(folder,opt,jobs,render,noIndex);
  assert.deepEqual(rendered,['market','copyist']);
  assert.deepEqual(readFileSync(join(folder,'parthenon.png')),first);
  jobs[3].key='b';
  writeFileSync(join(folder,'parthenon.png'),png(64,false));
  renderStills(folder,opt,jobs,render,noIndex);
  assert.deepEqual(rendered,['market','copyist','parthenon','grove']);
  assert.equal(JSON.parse(readFileSync(join(folder,'progress.json'))).grove.key,'b');
});

test('the live index contains local frame links and keeps scene text inside JSON',t=>{
  const folder=temp(t),title='A </script> at the western gate';
  saveIndex(folder,{width:1920,samples:64},[{id:'dipylon',title,url:'dipylon.png',state:'ready'}]);
  const html=readFileSync(join(folder,'Athens-Cycles.html'),'utf8');
  assert.ok(!html.includes(title)&&!html.includes('__PLATES__')&&html.includes('dipylon.png'));
  const raw=html.match(/<script [^>]*id="plates"[^>]*>([\s\S]+?)<\/script>/)[1];
  assert.equal(JSON.parse(raw).scenes[0].title,title);
});
