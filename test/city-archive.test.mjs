import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {archivedViews} from '../tools/city-loop.mjs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {frameDigest,verifiedFrame} from '../tools/city-archive.mjs';

test('survey images retain the measured resolution and original bytes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'archive-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  // APP segment contains a spurious start-of-frame marker. Skip it.
  const bytes=Buffer.alloc(14000);
  bytes.set([255,216,255,225,0,6,255,192,0,0,255,192,0,17,8,3,42,5,160,3]);
  bytes.writeUInt16BE(0xffd9,bytes.length-2);
  const shot={id:'portrait',sha256:frameDigest(bytes)};
  const path=join(dir,'portrait.jpg');
  writeFileSync(path,bytes);
  assert.deepEqual(verifiedFrame(dir,shot),bytes);
  const scene={id:'workshop',views:[{id:'portrait'},{id:'detail'}]};
  const frame={...shot,hour:14,fov:48,eye:[0,1.68,2],direction:[0,0,0,1],post:true};
  function archive(round,day,frames){
    const root=join(dir,scene.id,round);
    mkdirSync(root,{recursive:true});
    for(const f of frames)writeFileSync(join(root,f.id+'.jpg'),bytes);
    writeFileSync(join(root,'capture.json'),JSON.stringify({scene:scene.id,round,frames,
      backend:'WebGL 2',width:1440,height:810,people:false,visible:true,citizens:0,
      errors:[],failedResources:[],date:'2026-12-0'+day+'T16:00:00Z'}));
  }
  archive('old',1,[frame]);
  assert.equal(archivedViews(scene,dir,true).round,null);
  archive('new',2,[frame,{...frame,id:'detail'}]);
  archive('partial',3,[frame]);
  const latest=archivedViews(scene,dir,true);
  assert.equal(latest.round,'new');
  assert.equal(latest.frames[0].prior.round,'old');
  assert.equal(latest.frames[1].prior,undefined);
  bytes[650]++;
  writeFileSync(path,bytes);
  assert.throws(()=>verifiedFrame(dir,shot),/changed since import/);
  assert.throws(()=>verifiedFrame(dir,{id:'../portrait'}),/Invalid camera/);
  assert.throws(()=>frameDigest(bytes.subarray(0,-1)),/truncated/);
  bytes.writeUInt16BE(906,17);
  writeFileSync(path,bytes);
  assert.throws(()=>verifiedFrame(dir,{id:'portrait'}),/dimensions/);
  bytes.writeUInt16BE(0,4);
  assert.throws(()=>frameDigest(bytes),/header/);
});
