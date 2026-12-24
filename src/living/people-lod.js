// Lighter versions of a dressed person for distance. Bodies and cloth keep their vertices and only get shorter
// index lists, so skinning, walk textures and skin seams stay valid. Hair has its own lighter files.
import * as T from 'three';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

export const lodReady = MeshoptSimplifier.ready;
/** Screen pixels per metre of person at which the next lighter version takes over. */
export const LOD_PIXELS = [230, 72];
const cache = new WeakMap();

function shorter(geometry, share, position) {
  const at = geometry.attributes.position, count = at.count;
  const points = position ?? new Float32Array(3 * count);
  if (!position) for (let i = 0; i < count; i++) points.set([at.getX(i), at.getY(i), at.getZ(i)], 3 * i);
  // Texture position counts too, or a painted mouth slides across the cheek. Open edges stay put, or skin pieces part.
  const uv = geometry.attributes.uv, paint = new Float32Array(2 * count);
  if (uv) for (let i = 0; i < count; i++) paint.set([uv.getX(i), uv.getY(i)], 2 * i);
  const index = geometry.index.array instanceof Uint32Array ? geometry.index.array : Uint32Array.from(geometry.index.array);
  // Points a face moves by, as lids and lips, may be kept: userData.keep holds 1 for each of them.
  const keep = geometry.userData?.keep ?? null;
  const groups = geometry.groups.length ? geometry.groups : [{start: 0, count: index.length, materialIndex: 0}];
  const parts = [], out = new T.BufferGeometry();
  let start = 0;
  for (const g of groups) {
    const piece = index.slice(g.start, g.start + g.count), target = Math.max(12, Math.round(piece.length * share / 3) * 3);
    const [short] = piece.length > target ? MeshoptSimplifier.simplifyWithAttributes(piece, points, 3, paint, 2, [.6, .6], keep, target, .06, ['LockBorder']) : [piece];
    parts.push(short);
    if (geometry.groups.length) out.addGroup(start, short.length, g.materialIndex);
    start += short.length;
  }
  const all = new (count < 65536 ? Uint16Array : Uint32Array)(start);
  parts.reduce((n, p) => (all.set(p, n), n + p.length), 0);
  for (const [name, a] of Object.entries(geometry.attributes)) out.setAttribute(name, a);
  out.setIndex(new T.BufferAttribute(all, 1));
  out.boundingSphere = geometry.boundingSphere;
  out.boundingBox = geometry.boundingBox;
  return out;
}

/** The same geometry with about this share of its triangles. People who share a geometry share the result. */
export function lighter(geometry, share, position = null) {
  if (!cache.has(geometry)) cache.set(geometry, new Map());
  const made = cache.get(geometry);
  if (!made.has(share)) made.set(share, shorter(geometry, share, position));
  return made.get(share);
}

/** Holds a person's versions: 0 close, 1 medium, 2 far. */
export class PersonLod {
  constructor(root) {
    this.root = root;
    this.level = 0;
    this.shapes = [];
    this.sets = [];
    this.at = new T.Vector3();
  }

  /** One mesh with fewer triangles further away. A share of 0 hides it. position is needed when a shader moves the points. */
  shrink(mesh, [medium, far], position = null) {
    const g = mesh.geometry;
    this.shapes.push([mesh, [g, ...[medium, far].map(s => s ? lighter(g, s, position) : null)]]);
    return this;
  }

  /** Three separate meshes, one for each level. */
  swap(meshes) {
    this.sets.push(meshes);
    this.show(this.level);
    return this;
  }

  show(level) {
    this.level = level;
    for (const [mesh, versions] of this.shapes) {
      mesh.visible = !!versions[level];
      if (versions[level]) mesh.geometry = versions[level];
    }
    for (const set of this.sets) set.forEach((m, i) => {m.visible = i === level});
  }

  /** height is the view's height in CSS pixels. A 12% margin stops people flickering between versions. */
  update(camera, height) {
    const d = Math.max(.1, this.root.getWorldPosition(this.at).distanceTo(camera.position));
    const size = height * camera.zoom / (2 * d * Math.tan(T.MathUtils.degToRad(camera.fov) / 2));
    let level = this.level;
    while (level < 2 && size < LOD_PIXELS[level] * .94) level++;
    while (level > 0 && size > LOD_PIXELS[level - 1] * 1.06) level--;
    if (level !== this.level) this.show(level);
    return level;
  }
}
