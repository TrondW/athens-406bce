import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {revision} from '../tools/city-watch.mjs';

test('a study receipt or an imported walk prompts a new circuit, never the generated review itself',t=>{
  const dir=mkdtempSync(join(tmpdir(),'athens-watch-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  function save(path){
    const file=join(dir,path);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,'{}');
    return revision(dir);
  }
  const initial=revision(dir);
  const script=save('pipeline/room_study.py');
  assert.notEqual(script,initial);
  assert.equal(save('out/city-loop/passes/new/parthenon.json.tmp'),script);
  const rendered=save('out/city-loop/passes/new/parthenon.json');
  assert.notEqual(rendered,script);
  const captured=save('out/city-review/parthenon/new/capture.json');
  assert.notEqual(captured,rendered);
  for(const path of ['locations/parthenon.json','survey.json','cursor.json','Athens.html'])
    assert.equal(save('out/city-loop/'+path),captured);
});
