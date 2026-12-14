// Local Mac review session. The user opens a regular Chrome window, with
// their normal GPU settings. No remote debugging or profile access needed.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { promisify } from 'node:util';
import { startServer } from './serve.mjs';
import { gallery, names } from './gallery.mjs';

import {studioReceiver} from './studio.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const signature = Buffer.from('89504e470d0a1a0a', 'hex');
const limit = 40 * 1024 * 1024;

// Only the page launched for this review may save one PNG per fixed view.
export function receiver(folder, token, views = names) {
  const pending = new Set(views);
  return async (req, res) => {
    const origin = 'http://127.0.0.1:' + req.socket.localPort;
    if (req.headers.origin !== origin || req.headers['x-review-key'] !== token) {
      res.writeHead(403).end();
      return;
    }
    const name = req.url.replace(/^\/capture\//, '');
    if (req.url !== '/capture/' + name || !pending.has(name) ||
        req.headers['content-type'] !== 'image/png') {
      res.writeHead(400).end();
      return;
    }
    let length = 0;
    const chunks = [];
    for await (const chunk of req) {
      length += chunk.length;
      if (length > limit) { res.writeHead(413).end(); return; }
      chunks.push(chunk);
    }
    const data = Buffer.concat(chunks);
    if (length < 33 || !data.subarray(0, 8).equals(signature)) {
      res.writeHead(400).end();
      return;
    }
    await writeFile(path.join(folder, name + '.png'), data, { flag: 'wx' });
    pending.delete(name);
    console.log('Saved', name + '.png', data.readUInt32BE(16), '×', data.readUInt32BE(20));
    if (!pending.size && views === names) {
      const album = path.join(folder, 'index.html');
      await writeFile(album, gallery(), {flag: 'wx'});
      console.log('All six frames are ready. Open', album);
    }
    res.writeHead(201).end();
  };
}

async function main() {
  const folder = path.join(root, 'out/chrome-review', new Date().toISOString().replace(/[:.]/g, '-'));
  const key = randomBytes(24).toString('hex');
  await access(path.join(root, 'node_modules/three/build/three.webgpu.js'));
  await access(path.join(root, 'external_assets/scans/citizens/hero_demosthenes.glb'));
  const live = process.argv.includes('--live');
  const handler = live ? studioReceiver(folder, key, receiver) : receiver(folder, key);
  const server = await startServer(0, root, handler);
  try {
    await mkdir(folder, { recursive: true });
    const origin = 'http://127.0.0.1:' + server.port;
    const url = origin + (live ? '/tools/studio.html#' : '/tools/review.html#') + key;
    console.log('Look for “Athens · Camera review” in Chrome. The first load may take several minutes.');
    console.log('Keep this window open while exploring. Press Ctrl+C here to stop the server.');
    console.log('To play directly after the review, open', origin + '/');
    console.log(live ? 'Live review enabled. Leave the Chrome tab visible. Saving rounds in' : 'Saving six game frames in', folder);
    await promisify(execFile)('/usr/bin/open', ['-a', 'Google Chrome', url]);
  } catch (error) {
    await server.close();
    throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error('Athens could not start.', error.message);
    process.exitCode = 1;
  });
}
