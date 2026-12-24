import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import * as T from 'three';
import {parseDress, GreekDress, clothMaterial, hairMaterial, paintHead} from '../src/living/greek-dress.js';

const file = name => new URL(`../external_assets/people-web/${name}.dress`, import.meta.url);
const read = name => new Uint8Array(readFileSync(file(name))).buffer;

// The packed files are generated locally by pipeline/greek_dress.py and pipeline/pack_dress.py.
for (const [name, poses] of [['tunic', ['stand', 'sit']], ['himation', ['stand', 'sit']], ['peplos', ['stand']]]) {
  test(`${name} is a complete, finite garment`, {skip: !existsSync(file(name))}, () => {
    const d = parseDress(read(name)), {arrays, vertices, frames} = d;
    assert.ok(arrays.index.every(i => i < vertices));
    assert.equal(arrays.walk.length, 3 * vertices * frames);
    assert.ok(arrays.joints.every(j => j < d.bones.length));
    for (let v = 0; v < vertices; v++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += arrays.weights[4 * v + k];
      assert.ok(Math.abs(sum - 65535) < 4);
    }
    for (const p of poses) assert.ok(arrays[p].length === 3 * vertices && arrays[p].every(Number.isFinite));
    // Cloth stays above the ground and within reach of the body.
    assert.ok(d.lo[1] > 0 && d.hi[1] < 1.7 && d.hi[2] - d.lo[2] < 1.3);
    // The last frame leads back to the first without a visible jump.
    const step = (a, b) => {let s = 0; for (let v = 0; v < 3 * vertices; v++) {const k = v % 3; s += Math.abs(arrays.walk[a * 3 * vertices + v] - arrays.walk[b * 3 * vertices + v]) / 65535 * (d.hi[k] - d.lo[k])} return s / vertices};
    let mean = 0;
    for (let f = 1; f < frames; f++) mean += step(f - 1, f) / (frames - 1);
    assert.ok(step(frames - 1, 0) < 1.6 * mean, `${step(frames - 1, 0)} against ${mean}`);
  });
}

test('walking cloth has its own clock, shadow and materials', {skip: !existsSync(file('tunic'))}, () => {
  const dress = new GreekDress(parseDress(read('tunic'))), cloth = [clothMaterial({}), new T.MeshStandardMaterial()];
  const a = dress.walking(cloth), b = dress.walking(cloth);
  a.userData.phase.value = .5;
  assert.equal(b.userData.phase.value, 0);
  assert.equal(a.geometry, b.geometry);
  assert.notEqual(a.material[0], cloth[0]);
  assert.ok(a.customDepthMaterial);
  for (const m of [a.material[0], a.customDepthMaterial]) {
    const lib = m.isMeshDepthMaterial ? T.ShaderLib.depth : T.ShaderLib.standard;
    const shader = {uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader};
    m.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes('vec3 transformed = dressRead(dressPosition);'));
  }
  assert.throws(() => new GreekDress(parseDress(read('tunic'))).geometry('swim'));
});

const men = [...['man_a', 'man_c'].flatMap(b => ['youth-hair', 'hair', 'elder-hair'].map(k => `${k}-${b}`)), ...['man_a', 'man_b', 'man_c'].flatMap(b => ['beard', 'elder-beard'].map(k => `${k}-${b}`))];
for (const name of [...men, 'sakkos-woman_a', 'hair-woman_a', 'sandals-woman_a', 'sandals-man_a']) {
  test(`${name} is finite and stays on its part of the body`, {skip: !existsSync(file(name))}, () => {
    const dress = new GreekDress(parseDress(read(name))), {arrays: a, vertices, bones} = dress.data;
    assert.equal(dress.walk, null);
    assert.ok(a.index.every(i => i < vertices));
    assert.equal(a.shade.length, 2 * vertices);
    assert.ok(a.stand.every(Number.isFinite));
    if (/hair|beard/.test(name)) {
      // Highlights follow the strands, so each point needs a strand direction of about unit length across its normal.
      assert.equal(a.tangent.length, 4 * vertices);
      for (let v = 0; v < vertices; v++) assert.ok(Math.abs(Math.hypot(...a.tangent.slice(4 * v, 4 * v + 3)) / 127 - 1) < .02);
    }
    const y = Array.from({length: vertices}, (_, i) => a.stand[3 * i + 1]), lo = Math.min(...y), hi = Math.max(...y);
    if (name.startsWith('sandals')) {
      assert.ok(lo > -.0125 && hi < .16, `${lo} ${hi}`);
      // Every point follows the foot on its own side.
      for (let v = 0; v < vertices; v++) for (let k = 0; k < 4; k++) if (a.weights[4 * v + k])
        assert.match(bones[a.joints[4 * v + k]], a.stand[3 * v] > 0 ? / L / : / R /);
    } else {
      assert.ok(lo > 1.47 && hi < 1.86, `${lo} ${hi}`);
      for (let v = 0; v < vertices; v++) for (let k = 0; k < 4; k++) if (a.weights[4 * v + k] > 655)
        assert.doesNotMatch(bones[a.joints[4 * v + k]], /Arm|Hand|Finger|Clavicle|Thigh|Pelvis/);
    }
  });
}

test('partly covered hair pixels leave the canvas opaque', () => {
  const m = hairMaterial({map: new T.Texture()});
  assert.ok(m.alphaToCoverage && m.blending === T.CustomBlending);
  assert.equal(m.blendSrcAlpha, T.ZeroFactor);
  assert.equal(m.blendDstAlpha, T.OneFactor);
});

test('hair and head shaders find every hook they replace', () => {
  const head = {material: new T.MeshStandardMaterial()};
  paintHead(head, {mask: new T.Texture(), beard: 1});
  for (const [m, words] of [[hairMaterial({map: new T.Texture()}), ['strand.a', 'float faceDirection = 1.0', 'strandBulk*RECIPROCAL_PI', 'hairBell(', 'if (diffuseColor.a < alphaTest) discard;']], [head.material, ['hairAt', 'stubble', '1. - hairCover']]]) {
    const {vertexShader, fragmentShader} = T.ShaderLib.standard, shader = {uniforms: {}, vertexShader, fragmentShader};
    m.onBeforeCompile(shader);
    for (const w of words) assert.ok(shader.fragmentShader.includes(w), w);
  }
});
