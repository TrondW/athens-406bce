import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {studyDirectory} from '../pipeline/study-directory.mjs';

test('repeated study labels preserve the previous render',()=>{
  const d=mkdtempSync(join(tmpdir(),'athens-test-'));
  try {
    assert.throws(()=>studyDirectory(d,'../escape'));
    const first=studyDirectory(d,'market');
    const image=join(first,'bounce.png');
    writeFileSync(image,'old');
    assert.equal(studyDirectory(d,'market'),join(d,'market-2'));
    assert.equal(studyDirectory(d,'market'),join(d,'market-3'));
    assert.equal(readFileSync(image,'utf8'),'old');
  }finally{rmSync(d,{recursive:true,force:true})}
});
