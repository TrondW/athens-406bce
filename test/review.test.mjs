import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { PNG } from 'pngjs';
import { names } from '../tools/gallery.mjs';
import { receiver } from '../tools/review.mjs';

test('capture session writes one PNG per named view and produces a local gallery', async t => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'athens-review-'));
  t.after(() => rm(folder, {recursive:true, force:true}));
  const receive = receiver(folder, 'local-review');
  const pixels = PNG.sync.write(new PNG({width:2, height:2}));
  const send = async (view, key='local-review', data=pixels, origin='http://127.0.0.1:8888') => {
    const req = Readable.from([data]);
    req.url = '/capture/' + view;
    req.headers = {origin, 'content-type':'image/png', 'x-review-key':key};
    req.socket = {localPort:8888};
    const res = { writeHead(code) { this.status = code; return this; }, end() {} };
    await receive(req, res);
    return res.status;
  };
  assert.equal(await send('street', 'wrong'), 403);
  assert.equal(await send('street', undefined, pixels, 'http://example.org'), 403);
  assert.equal(await send('../street'), 400);
  assert.equal(await send('street', undefined, Buffer.from('oops')), 400);
  assert.deepEqual(await readdir(folder), []);
  const driver = await readFile(new URL('../tools/review.html', import.meta.url), 'utf8');
  const views = [...driver.matchAll(/^  \['(\w+)',/gm)].map(m => m[1]);
  assert.deepEqual(views,names);
  for (const view of views) assert.equal(await send(view),201);
  assert.equal(await send('street'),400);
  const gallery = await readFile(path.join(folder,'index.html'),'utf8');
  for (const name of names) {
    assert.ok(gallery.includes('src="' + name + '.png"'));
    assert.deepEqual(await readFile(path.join(folder,name+'.png')),pixels);
  }
});
