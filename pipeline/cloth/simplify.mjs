// Lighter index lists for one garment, judged in several poses at once so that a fold which only opens on the step survives.
//   node pipeline/cloth/simplify.mjs IN OUT triangles…    IN: u32 points, extra; f32 positions, extra attributes; u32 triangles
import {readFileSync, writeFileSync} from 'node:fs';
import {MeshoptSimplifier as M} from 'three/addons/libs/meshopt_simplifier.module.js';
await M.ready;
const [,, input, output, ...wanted] = process.argv, raw = readFileSync(input), all = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const [n, k] = new Uint32Array(all, 0, 2), points = new Float32Array(all, 8, 3 * n), extra = new Float32Array(all, 8 + 12 * n, k * n);
let index = new Uint32Array(all, 8 + 12 * n + 4 * k * n);
const lists = [];
for (const w of wanted.map(Number)) {
  let [next] = M.simplifyWithAttributes(index, points, 3, extra, k, Array.from({length: k}, (_, i) => i < 3 ? .035 : .55), null, w * 3, 1, []);
  if (next.length > w * 4) [next] = M.simplifySloppy(index, points, 3, null, w * 3, 1);
  lists.push(next); index = next;
}
writeFileSync(output, Buffer.concat([Buffer.from(new Uint32Array(lists.map(l => l.length)).buffer), ...lists.map(l => Buffer.from(l.buffer, l.byteOffset, l.byteLength))]));
console.log(lists.map(l => l.length / 3).join(' '), 'triangles');
