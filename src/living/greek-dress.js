// Greek dress for the Rocketbox bodies. pipeline/pack_dress.py describes the file.
// Standing and seated cloth is skinned to the body. Walking cloth plays a simulated
// cycle from two textures, so a long skirt never splits along the legs.
import {at as addressOf} from '../core/address.js';
import * as T from 'three';
export {hairMaterial,strandPicture} from './hair-light.js';

const kinds = {u2: Uint16Array, u1: Uint8Array, i1: Int8Array, f4: Float32Array};
const WIDTH = 1024;

export function parseDress(buffer) {
  const n = new Uint32Array(buffer, 0, 1)[0];
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n)));
  const arrays = {};
  for (const [k, [at, length, kind]] of Object.entries(meta.arrays)) arrays[k] = new kinds[kind](buffer, 4 + n + at, length);
  return {...meta, arrays};
}

function walkTextures(d) {
  const rows = Math.ceil(d.vertices / WIDTH), size = WIDTH * rows * d.frames * 4;
  const p = new Uint16Array(size), q = new Uint8Array(size), {walk, walkNormal} = d.arrays;
  for (let f = 0; f < d.frames; f++) for (let v = 0; v < d.vertices; v++) {
    const s = 3 * (f * d.vertices + v), o = 4 * (f * rows * WIDTH + v);
    for (let k = 0; k < 3; k++) {
      p[o + k] = T.DataUtils.toHalfFloat(d.lo[k] + walk[s + k] / 65535 * (d.hi[k] - d.lo[k]));
      q[o + k] = walkNormal[s + k] + 128;
    }
  }
  const make = (data, type) => Object.assign(new T.DataTexture(data, WIDTH, rows * d.frames, T.RGBAFormat, type), {needsUpdate: true});
  return {position: make(p, T.HalfFloatType), normal: make(q, T.UnsignedByteType), rows};
}

const head = /* glsl */`
  uniform sampler2D dressPosition, dressNormal;
  uniform float dressPhase;
  uniform ivec2 dressSize;
  ivec2 dressAt(int f){return ivec2(gl_VertexID % ${WIDTH}, gl_VertexID / ${WIDTH} + (f % dressSize.y) * dressSize.x);}
  vec3 dressRead(sampler2D s){
    float t = fract(dressPhase) * float(dressSize.y);
    return mix(texelFetch(s, dressAt(int(t)), 0).xyz, texelFetch(s, dressAt(int(t) + 1), 0).xyz, fract(t));
  }
`;

function animate(material, uniforms) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + head)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(dressRead(dressNormal) * 255. - 128.);')
      .replace('#include <begin_vertex>', 'vec3 transformed = dressRead(dressPosition);');
  };
  material.customProgramCacheKey = () => 'dress-walk';
  return material;
}

/** Wool or linen with an optional woven border. v is metres of cloth from the hem. */
export function clothMaterial({color = 0xd8ccb0, border = null, weave = null}) {
  const m = new T.MeshStandardMaterial({color, roughness: .93, side: T.DoubleSide, normalMap: weave});
  if (weave) m.normalScale.set(.5, .5);
  m.defines = {...m.defines, USE_UV: ''};
  const edge = {value: new T.Color(border ?? color)};
  m.onBeforeCompile = shader => {
    shader.uniforms.dressBorder = edge;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 dressBorder;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hem = vUv.y, soft = max(fwidth(hem), .0008);
        float band = smoothstep(.018 - soft, .018 + soft, hem) * (1. - smoothstep(.052 - soft, .052 + soft, hem));
        band = max(band, smoothstep(.064 - soft, .064 + soft, hem) * (1. - smoothstep(.071 - soft, .071 + soft, hem)));
        diffuseColor.rgb = mix(diffuseColor.rgb, dressBorder, band);`);
  };
  m.customProgramCacheKey = () => 'dress';
  return m;
}

/** Recolour the hair painted on a head to match its locks. mask holds hair and beard. */
export function paintHead(head, {mask, color = 0x2a1a10, beard = 0, elder = false, shave = null}) {
  const m = head.material = head.material.clone(), tint = {value: new T.Color(color)};
  const mix = {value: new T.Vector3(elder ? 0 : 1, beard, elder ? 1 : 0)};
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {hairMask: {value: mask}, hairTint: tint, hairMix: mix, hairSkin: {value: new T.Vector4(...(shave ?? [0, 0, 0]), shave ? 1 : 0)}});
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D hairMask;\nuniform vec3 hairTint, hairMix;\nuniform vec4 hairSkin;\nfloat hairCover;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 hairAt = texture2D(hairMask, vMapUv).rgb;
        // A youth's painted stubble and sideburns go back to skin.
        float stubble = hairSkin.a * smoothstep(0., .3, hairAt.g) * smoothstep(.95, .5, dot(diffuseColor.rgb, vec3(.3, .6, .1)) / max(dot(hairSkin.rgb, vec3(.3, .6, .1)), .01));
        diffuseColor.rgb = mix(diffuseColor.rgb, hairSkin.rgb * (.86 + .2 * dot(diffuseColor.rgb, vec3(.3, .6, .1)) / max(dot(hairSkin.rgb, vec3(.3, .6, .1)), .01)), stubble * .9);
        hairAt *= hairMix;
        float strandLight = clamp(dot(diffuseColor.rgb, vec3(.3, .6, .1)) * 7., .45 + .45 * hairMix.z, 1.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, hairTint * strandLight * .6, hairCover = clamp(max(max(hairAt.r, hairAt.b), hairAt.g * .8), 0., 1.));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1., hairCover);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 1. - hairCover;');
  };
  m.customProgramCacheKey = () => 'dress-head';
}

export class GreekDress {
  constructor(data) {
    this.data = data;
    this.walk = data.arrays.walk ? walkTextures(data) : null;
    this.geometries = {};
  }

  geometry(pose) {
    if (this.geometries[pose]) return this.geometries[pose];
    const {arrays, groups, vertices} = this.data, g = new T.BufferGeometry();
    const p = pose === 'walk' ? new Float32Array(3 * vertices) : arrays[pose];
    if (!p) throw new Error(`${this.data.name} has no ${pose} pose`);
    g.setIndex(new T.BufferAttribute(arrays.index, 1));
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(pose === 'walk' ? new Int8Array(3 * vertices) : arrays[pose + 'Normal'], 3, true));
    g.setAttribute('uv', new T.BufferAttribute(arrays.uv, 2));
    if (arrays.shade) g.setAttribute('shade', new T.BufferAttribute(arrays.shade, 2, true));
    if (arrays.tangent) g.setAttribute('tangent', new T.BufferAttribute(Float32Array.from(arrays.tangent, v => v / 127), 4));
    groups.forEach(([start, count], i) => count && g.addGroup(start, count, i));
    g.boundingSphere = new T.Sphere(new T.Vector3(0, .85, 0), 1.25);
    return this.geometries[pose] = g;
  }

  /** Mesh in the person's own space. Set mesh.userData.phase.value to clip time divided by its length. */
  walking(materials) {
    const {rows} = this.walk, phase = {value: 0};
    const uniforms = {dressPosition: {value: this.walk.position}, dressNormal: {value: this.walk.normal}, dressPhase: phase,
      dressSize: {value: new T.Vector2(rows, this.data.frames)}};
    const mesh = new T.Mesh(this.geometry('walk'), materials.map(m => {
      const c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile;
      c.defines = {...m.defines};
      return animate(c, uniforms);
    }));
    mesh.customDepthMaterial = animate(new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, side: T.DoubleSide}), uniforms);
    mesh.userData.phase = phase;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  /** Skin to a body that is still in its bind pose. root is the person's own space, in metres. For a body that moves
   *  already give `bound`: from the space of its skeleton at rest to root's, as it was found in the bind pose. */
  skinned(pose, materials, body, root, bound = null) {
    root.updateMatrixWorld(true);
    const {skeleton} = body, {arrays, bones, vertices} = this.data;
    const at = bones.map(n => skeleton.bones.findIndex(b => b.name === n.replaceAll(' ', '_')));
    if (at.includes(-1)) throw new Error('missing bone ' + bones[at.indexOf(-1)]);
    const rest = (bound ?? root.matrixWorld.clone().invert().multiply(skeleton.bones[at[0]].matrixWorld).multiply(skeleton.boneInverses[at[0]])).clone().invert();
    const g = this.geometry(pose).clone();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(arrays[pose]), 3));
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(arrays[pose + 'Normal'], v => v / 127), 3));
    g.applyMatrix4(rest);
    g.setAttribute('skinIndex', new T.BufferAttribute(Uint16Array.from(arrays.joints, j => at[j]), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(arrays.weights, 4, true));
    if (g.getAttribute('skinIndex').count !== vertices) throw new Error('bad skin data');
    const mesh = new T.SkinnedMesh(g, materials);
    mesh.bind(skeleton, body.bindMatrix);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    body.parent.add(mesh);
    return mesh;
  }
}

// Hairline height above the eyes by angle from the face, as in pipeline/people_fix.py.
const HAIRLINE = [[0, .078], [.5, .076], [.8, .058], [1.05, 0], [1.25, 0], [1.4, .034], [1.75, .02], [2.1, -.045], [3.2, -.07]];

/** Metres inside the face: below the hairline and in front of the ears. */
function insideFace(p) {
  const a = Math.atan2(Math.abs(p.x), p.z + .005), k = Math.max(1, HAIRLINE.findIndex(([t]) => t >= a));
  const [[a0, h0], [a1, h1]] = [HAIRLINE[k - 1], HAIRLINE[k]];
  return Math.min(.012 - (p.y - 1.686 - h0 - (h1 - h0) * (a - a0) / (a1 - a0)), p.z - .030);
}

/**
 * Part of a head where field is positive, clipped in the current pose. above() is the usual field: a slanted
 * plane from under the chin up to the hairline at the nape, measured from the neck bone.
 */
const above = (p, neck) => p.y - neck.y - .061 + .55 * (p.z - neck.z);

/** The part of a skinned mesh, in its bind pose, where field(point in the world) is positive. Points keep their numbers; new ones follow. */
export function cut(mesh, field) {
  const v = new T.Vector3(), g = mesh.geometry, source = g.index.array, kept = [], added = [];
  const count = g.attributes.position.count;
  const over = Float32Array.from({length: count}, (_, i) =>
    field(mesh.applyBoneTransform(i, v.fromBufferAttribute(g.attributes.position, i)).applyMatrix4(mesh.matrixWorld)));
  const edge = (inside, outside) => count + added.push([inside, outside, over[inside] / (over[inside] - over[outside])]) - 1;
  for (let i = 0; i < source.length; i += 3) {
    const shape = [];
    for (let k = 0; k < 3; k++) {
      const a = source[i + k], b = source[i + (k + 1) % 3];
      if (over[a] >= 0) shape.push(a);
      if (over[a] >= 0 !== over[b] >= 0) shape.push(over[a] >= 0 ? edge(a, b) : edge(b, a));
    }
    for (let k = 2; k < shape.length; k++) kept.push(shape[0], shape[k - 1], shape[k]);
  }
  const out = new T.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const n = a.itemSize, blend = !name.startsWith('skin'), data = new (blend ? Float32Array : Uint16Array)((count + added.length) * n);
    // Skin indices cannot be blended, so a new point moves with the kept end of its edge.
    const get = (i, k) => name === 'skinWeight' ? Math.round(a.getComponent(i, k) * 65535) : a.getComponent(i, k);
    for (let i = 0; i < count; i++) for (let k = 0; k < n; k++) data[i * n + k] = get(i, k);
    added.forEach(([p, q, t], i) => {
      for (let k = 0; k < n; k++) data[(count + i) * n + k] = blend ? get(p, k) + (get(q, k) - get(p, k)) * t : get(p, k);
    });
    out.setAttribute(name, new T.BufferAttribute(data, n, name === 'skinWeight'));
  }
  out.setIndex(kept);
  return out;
}

/**
 * Replace the head with that of another Rocketbox body, joined under the jaw. Both must be in
 * their bind pose, facing +z. The new skin keeps its own bind matrices, so it follows this body's bones.
 * tint is the donor's skin colour divided by this body's. faceOnly keeps this body's own skull and ears.
 */
export function swapHead(person, donor, tint = null, faceOnly = false) {
  const parts = o => {const r = []; o.traverse(m => m.isSkinnedMesh && r.push(m)); return r};
  const neck = m => m.skeleton.bones.find(b => b.name.endsWith('_Neck')).getWorldPosition(new T.Vector3());
  person.updateMatrixWorld(true);
  donor.updateMatrixWorld(true);
  const own = parts(person), body = own.find(m => m.material.name === 'body'), chest = own.find(m => m.material.name === 'head');
  for (const m of own) if (m !== body && m !== chest) m.removeFromParent();
  chest.geometry = cut(chest, (at => p => Math.max(.004 - above(p, at), faceOnly ? .002 + .028 * T.MathUtils.clamp(Math.min((Math.abs(p.x) - .045) / .01, (1.725 - p.y) / .01), 0, 1) - insideFace(p) : -1))(neck(chest)));
  chest.name = 'chest';
  if (tint) for (const m of [body, chest]) {
    m.material = m.material.clone();
    m.material.color.fromArray(tint);
  }
  for (const m of parts(donor)) if (m.material.name === 'head') {
    const bones = m.skeleton.bones.map(b => body.skeleton.bones.find(x => x.name === b.name));
    const h = new T.SkinnedMesh(cut(m, (at => p => Math.min(above(p, at) + .004, faceOnly ? insideFace(p) + .002 : 1))(neck(m))), m.material);
    h.bind(new T.Skeleton(bones, m.skeleton.boneInverses), m.bindMatrix);
    h.frustumCulled = false;
    h.castShadow = h.receiveShadow = true;
    body.parent.add(h);
  }
}

export async function loadDress(name, base = '/external_assets/people-web/') {
  const r = await fetch(addressOf(`${base}${name}.dress`));
  if (!r.ok) throw new Error(`${name}.dress ${r.status}`);
  return new GreekDress(parseDress(await r.arrayBuffer()));
}
