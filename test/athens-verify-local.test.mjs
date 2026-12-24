import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
function fixture(body){
  const result=spawnSync('python3',['-B','-c',String.raw`
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
import runpy
v=runpy.run_path('tools/athens-verify-local.py')
case=TestCase()
with TemporaryDirectory() as work:
    root=Path(work).resolve()
    source=root/'source'
    target=root/'copy'
    for d in (source,target):
        (d/'docs/coordination/evidence').mkdir(parents=True)
        (d/'AGENTS.md').write_text('instructions')
    `+body.trim().replaceAll('\n','\n    ')],{cwd:root,encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
}
test('local desk detects missing, changed and aliased records without changing originals',()=>fixture(`
name='docs/a.md'
p=source/name
with case.assertRaises(ValueError): v['overlay'](source,target,[name])
p.write_text('one')
h=v['overlay'](source,target,[name])
v['check_snapshot'](source,h)
p.write_text('two')
case.assertEqual((target/name).read_text(),'one')
with case.assertRaises(RuntimeError): v['check_snapshot'](source,h)
for bad in ('docs/../AGENTS.md','docs//a.md','../AGENTS.md','out/input',str(p)):
    with case.assertRaises(ValueError): v['local_path'](source,bad)
(source/'docs/alias.md').symlink_to(p)
with case.assertRaises(ValueError): v['local_path'](source,'docs/alias.md')
(target/name).unlink()
(target/name).symlink_to(p)
with case.assertRaises(ValueError): v['overlay'](source,target,[name])
`));
test('local field links count files and directories separately and detect drift',()=>fixture(`
(target/'docs/coordination/review.md').write_text('[a](../../out/session) [b](../../out/session/1.jpg#view) [c](evidence/sample.glb) [web](https://example.org/out/session)')
(source/'out/session').mkdir(parents=True)
p=source/'out/session/1.jpg'
p.write_bytes(b'image')
mesh=source/'docs/coordination/evidence/sample.glb'
mesh.write_bytes(b'mesh')
refs=v['attach_local_refs'](source,target)
case.assertEqual(len(refs),3)
case.assertIsNone(refs['out/session'])
case.assertEqual((target/'out/session/1.jpg').read_bytes(),b'image')
case.assertEqual(refs,v['field_inventory'](source,refs))
p.write_bytes(b'edit')
case.assertNotEqual(refs,v['field_inventory'](source,refs))
mesh.unlink()
with case.assertRaises(ValueError): v['field_inventory'](source,refs)
mesh.symlink_to(p)
with case.assertRaises(ValueError): v['field_inventory'](source,refs)
`));
test('wrong-case desk references fail even on case-insensitive volumes',()=>fixture(`
(target/'docs/coordination/PLAN.md').write_text('[source](plan.md)')
with case.assertRaisesRegex(ValueError,'miscapitalized'):
    v['field_links'](target)
`));
test('scene checks copy the referenced frames only and reject unsafe frame names',()=>fixture(`
import json
notes=target/'docs/scene-reviews'
notes.mkdir()
(notes/'hill.json').write_text(json.dumps(dict(passes=[dict(round='first'),dict(round='second')],contrast='late')))
folder=source/'out/city-review/hill/first'
folder.mkdir(parents=True)
report=folder/'capture.json'
report.write_text('{"frames":[{"id":"v001"}]}')
(folder/'v001.jpg').write_bytes(b'frame')
(folder/'other.jpg').write_bytes(b'unrequested')
refs=v['attach_local_refs'](source,target)
case.assertEqual(len(refs),2)
case.assertFalse((target/'out/city-review/hill/first/other.jpg').exists())
(folder/'v001.jpg').unlink()
(folder/'v001.jpg').mkdir()
with case.assertRaisesRegex(ValueError,'regular field file'):
    v['field_inventory'](source,refs)
report.write_text('{"frames":[{"id":"../escape"}]}')
with case.assertRaisesRegex(ValueError,'Invalid camera'):
    v['review_files'](source,target)
`));
