// Minimal static file server used by the render harness and for interactive viewing.
// The browser keeps what it has read and asks each time whether it is still the same,
// so an edited file is always new and a second visit does not read the city again.
// Usage: node tools/serve.mjs [port]   → http://localhost:8080/?shot=3
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.hdr': 'application/octet-stream',
  '.exr': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.pmtiles': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.ktx2': 'image/ktx2',
  '.wasm': 'application/wasm',
  '.glsl': 'text/plain',
  '.wgsl': 'text/plain',
  '.css': 'text/css',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
};

export function startServer(port = 0, root = ROOT, handleReview = null) {
  const server = http.createServer((req, res) => {
    try {
      if (req.method === 'POST' && handleReview) {
        handleReview(req, res).catch(err => {
          console.error(err.message);
          res.writeHead(500).end();
        });
        return;
      }
      const url = new URL(req.url, 'http://x');
      let p = decodeURIComponent(url.pathname);
      if (p === '/') p = '/index.html';
      const file = path.normalize(path.join(root, p));
      if (!file.startsWith(path.resolve(root) + path.sep)) { res.writeHead(403); res.end(); return; }
      fs.stat(file, (err, st) => {
        if (err || !st.isFile()) { res.writeHead(404); res.end('not found: ' + p); return; }
        const tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs * 1000).toString(36)}"`;
        if (req.headers['if-none-match'] === tag) { res.writeHead(304, { ETag: tag, 'Cache-Control': 'no-cache' }); res.end(); return; }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Content-Length': st.size,
          'Cache-Control': 'no-cache', ETag: tag,
        });
        fs.createReadStream(file, { highWaterMark: 1 << 20 }).pipe(res);
      });
    } catch (e) {
      res.writeHead(500); res.end(String(e));
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      resolve({ port: server.address().port, close: () => new Promise((r) => { server.close(r); server.closeAllConnections?.(); }) });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || 8080);
  startServer(port)
    .then(({ port }) => console.log(`Serving ${ROOT} at http://localhost:${port}/`))
    .catch(err => {
      console.error(`Cannot start the local Athens server on port ${port}. ${err.message}`);
      process.exitCode = 1;
    });
}
