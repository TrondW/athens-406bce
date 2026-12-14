import { mkdir, appendFile } from 'node:fs/promises';
import path from 'node:path';

import { cameras } from './city-views.mjs';
export { cameras };

export function studioReceiver(folder, key, receiver) {
  // The parent page only accepts named captures inside its own review folder.
  const receivers = new Map();
  return async (req,res) => {
    if (req.headers.origin !== 'http://127.0.0.1:' + req.socket.localPort || req.headers['x-review-key'] !== key) {
      res.writeHead(403).end(); return;
    }
    const match = /^\/review\/([a-z0-9-]{1,40})\/(info|[a-z0-9-]{1,36})$/.exec(req.url);
    if (!match) {res.writeHead(400).end(); return;}
    const [,round,view] = match;
    const dir = path.join(folder,round);
    if (!receivers.has(round)) {
      await mkdir(dir,{recursive:true});
      receivers.set(round, receiver(dir,key,Object.keys(cameras)));
    }
    if (view !== 'info') {
      req.url = '/capture/' + view;
      await receivers.get(round)(req,res); return;
    }
    let text='';
    for await (const c of req) {
      text += c;
      if (text.length>8192) {res.writeHead(413).end();return;}
    }
    const data = JSON.parse(text);
    await appendFile(path.join(dir,'timings.jsonl'),JSON.stringify({at:new Date(),data})+'\n');
    res.writeHead(201).end();
  };
}
