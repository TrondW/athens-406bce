// Writes the two bodies and the movements that cloth is made for, exactly as the game shows them.
//   node pipeline/cloth/poses.mjs            → out/cloth/{men,women}.pose
// File: uint32 header length, JSON header, float32/uint32 arrays. Metres, y up, the body faces +z.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// CLIPS=path/folk-clips.js takes the movements of another branch.
const {Rig, bake, work} = await import(process.env.CLIPS ? new URL(process.env.CLIPS, 'file://' + process.cwd() + '/').href : '../../src/living/folk-clips.js');

globalThis.self ??= globalThis;
const root = new URL('../../', import.meta.url), base = new URL('external_assets/people-web/', root);
/** A GLB without its pictures, which Node cannot decode and cloth does not need. */
function glb(name) {
  const b = readFileSync(new URL(name + '.glb', base)), n = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + n));
  json.materials = json.materials?.map(m => ({name: m.name}));
  delete json.textures; delete json.images; delete json.samplers;
  let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]);
  const rest = b.subarray(20 + n), head = Buffer.alloc(20);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + rest.length, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16);
  const all = Buffer.concat([head, text, rest]);
  return new Promise((ok, no) => new GLTFLoader().parse(all.buffer.slice(all.byteOffset, all.byteOffset + all.length), '', ok, no));
}
const V = (...a) => new T.Vector3(...a);
// Seconds of one double step. The run's table has the walk's length, but nobody runs that slowly: runRate() in
// folk-gait.js at 3.2 m/s, the speed of the wind that garments.py lets blow against a runner.
const TEMPO = {run: .72};
// Every way to sit on the bare ground lays the knees elsewhere, so each has its own cloth (ground-seat.js).
const SEATS = ['Hug', 'Knees', 'Fold', 'Chin', 'Cross', 'Lean'].flatMap(n => [`ground${n}`, `ground${n}Left`]);
// Standing gestures of a man in a mantle. His left arm lies under the cloth, so it goes first; the right one, which is
// bare, follows. Both at once would pinch the cloth between them. Where the right arm comes to lie upon the left one,
// the cloth does not see it at all (`off` in garments.py), and they may go together.
const UPON = ['folded', 'chin'], MANTLE = ['folded', 'chin', 'clasp', 'behind', 'write'];
const POSES = {men: ['idle', 'walk', 'run', 'sit', 'squat', 'ride', 'ground', 'balance', ...MANTLE, ...SEATS], women: ['idle', 'walk', 'carry', 'run', 'sit', 'squat', 'balance', 'turnOver', 'ground', 'folded', 'chin', 'clasp']};

mkdirSync(new URL('out/cloth/', root), {recursive: true});
for (const [sex, name] of [['men', 'man_a'], ['women', 'woman_a']]) {
  const {scene} = await glb(name), skins = [];
  scene.traverse(o => o.isSkinnedMesh && skins.push(o));
  const rig = new Rig(scene, skins[0]), clips = {};
  rig.woman = sex === 'women';
  for (const file of [sex + '-walk', sex + '-stand']) for (const c of (await glb(file)).animations) {
    const q = c.clone(); q.tracks = q.tracks.filter(t => t.name.endsWith('.quaternion') || /Pelvis\.position$/.test(t.name)); clips[c.name] = q;
  }
  const table = await bake(rig, clips, async () => {}), stride = table.width * 4, data = table.texture.image.data;

  // Bodies in the shared rest pose, as flatten() in folk.js makes them.
  rig.relax();
  const P = [], N = [], BI = [], BW = [], IX = [], part = [];
  for (const m of skins) {
    const g = m.geometry, s = m.skeleton, off = P.length / 3, at = s.bones.map(b => rig.index[b.name.replace('Bip01_', '')] ?? 0);
    const M = s.bones.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, s.boneInverses[i]).multiply(m.bindMatrix)), v = V();
    for (let i = 0; i < g.attributes.position.count; i++) {
      const p = V(), n = V(); let sum = 0;
      for (let k = 0; k < 4; k++) sum += g.attributes.skinWeight.getComponent(i, k);
      for (let k = 0; k < 4; k++) {
        const w = g.attributes.skinWeight.getComponent(i, k) / (sum || 1), b = g.attributes.skinIndex.getComponent(i, k);
        BI.push(at[b]); BW.push(w); if (!w) continue;
        p.addScaledVector(v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(M[b]), w);
        n.addScaledVector(v.fromBufferAttribute(g.attributes.normal, i).transformDirection(M[b]), w);
      }
      P.push(...p); N.push(...n.normalize()); part.push(m.material.name === 'body' ? 0 : 1);
    }
    for (const i of g.index.array) IX.push(i + off);
  }

  // Poses: twelve numbers for each joint and frame.
  const J = rig.list.length, poses = {}, frames = [];
  const keep = (id, rows, seconds, loop) => { poses[id] = {row: frames.length, frames: rows.length, seconds, loop}; for (const r of rows) frames.push(r.slice(0, J * 12)); };
  const arms = up => {
    rig.relax(); for (const m of rig.tools) m.identity();
    for (const [s, x] of [['L', 1], ['R', -1]]) {
      const dir = V(x, up, 0);
      rig.swing(s + '_UpperArm', rig.pos(s + '_Forearm').sub(rig.pos(s + '_UpperArm')), dir);
      rig.swing(s + '_Forearm', rig.pos(s + '_Hand').sub(rig.pos(s + '_Forearm')), dir);
      rig.swing(s + '_Hand', rig.pos(s + '_Finger2').sub(rig.pos(s + '_Hand')), dir);
    }
    const out = new Float32Array(stride); rig.write(out, 0); return out;
  };
  rig.relax(); { const o = new Float32Array(stride); for (const m of rig.tools) m.identity(); rig.write(o, 0); keep('rest', [o], 0, false); }
  keep('spread', [arms(.06)], 0, false);
  for (const id of POSES[sex]) {
    const c = table.clips[id]; if (!c) continue;
    const row = k => data.slice((c.row + k) * stride, (c.row + k + 1) * stride);
    const loops = ['walk', 'run', 'carry'].includes(id);
    keep(id, loops ? Array.from({length: c.frames}, (_, k) => row(k)) : [row(0)], TEMPO[id] ?? c.seconds, loops);
  }
  // Ways between the poses, joint by joint, so that no limb shrinks on the way.
  const snap = () => rig.start.map(([o]) => [o, o.position.clone(), o.quaternion.clone()]);
  const take = id => {
    if (id === 'spread') { arms(.06); return snap(); }
    if (id === 'dress') {
      // Ready for the mantle: the left arm hangs, the right one is held out of the way.
      take('idle');
      for (const [a, b] of [['UpperArm', 'Forearm'], ['Forearm', 'Hand'], ['Hand', 'Finger2']]) rig.swing('R_' + a, rig.pos('R_' + b).sub(rig.pos('R_' + a)), V(-1, .10, .05));
      return snap();
    }
    const w = work[id], own = clips[id] && (!w || id === 'sit') ? clips[id] : null;
    if (own) { rig.play(own); rig.at(0); return snap(); }
    const clip = clips[w[0]], loops = w[0] === 'walk';
    rig.play(clip); rig.at(loops ? 0 : clip.duration * .5 - Math.min(clip.duration * .4, w[1] * .25)); w[3](rig, 0); return snap();
  };
  const between = (id, a, b, n, turns = false) => {
    const A = take(a), B = take(b), rows = [];
    for (let k = 0; k <= n; k++) {
      A.forEach(([o, p, q], i) => {
        const [from, to] = turns ? /R_(Clavicle|UpperArm|Forearm|Hand|Finger)/.test(o.name) ? [.5, 1] : [0, .6] : [0, 1], t = T.MathUtils.smoothstep(k / n, from, to);
        o.position.lerpVectors(p, B[i][1], t); o.quaternion.slerpQuaternions(q, B[i][2], t);
      });
      rig.root.updateMatrixWorld(true); for (const m of rig.tools) m.identity();
      const out = new Float32Array(stride); rig.write(out, 0); rows.push(out);
    }
    keep(id, rows, 0, false);
  };
  between('lower', 'spread', 'idle', 30);
  between('dress', 'dress', 'dress', 1);
  between('undress', 'dress', 'idle', 30);
  between('spreadToDress', 'spread', 'dress', 30);
  between('toWalk', 'idle', 'walk', 12);
  between('toRun', 'idle', 'run', 12);
  if (POSES[sex].includes('carry')) between('toCarry', 'idle', 'carry', 24);
  for (const id of POSES[sex]) if (!['idle', 'walk', 'run', 'carry'].includes(id)) between('to:' + id, 'idle', id, 30, sex === 'men' && MANTLE.includes(id) && !UPON.includes(id));
  const arrays = {position: Float32Array.from(P), normal: Float32Array.from(N), bw: Float32Array.from(BW), bi: Uint32Array.from(BI), index: Uint32Array.from(IX), part: Uint32Array.from(part),
    pose: Float32Array.from({length: frames.length * J * 12}, (_, i) => frames[Math.floor(i / (J * 12))][i % (J * 12)])};
  const joints = rig.rest.slice(0, J).map(m => [m.elements[12], m.elements[13], m.elements[14]]), head = {sex, bones: rig.names, joints, poses, arrays: {}}; let at = 0;
  for (const [k, a] of Object.entries(arrays)) { head.arrays[k] = [at, a.length, a instanceof Uint32Array ? 'u4' : 'f4']; at += a.byteLength; }
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]);
  const n = Buffer.alloc(4); n.writeUInt32LE(j.length);
  writeFileSync(new URL(`out/cloth/${sex}.pose`, root), Buffer.concat([n, j, ...Object.values(arrays).map(a => Buffer.from(a.buffer))]));
  console.log(sex, P.length / 3, 'points', IX.length / 3, 'triangles', J, 'joints', JSON.stringify(poses));
}
