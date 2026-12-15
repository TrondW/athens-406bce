// A single reflected view shared by nearby reaches of the same elevation.
// Coordinates inside the renderer follow the floating origin. Waves and
// bathymetry are always addressed in absolute metres.
import * as THREE from 'three';
import { seaDepthTexture, waterFinish, waterKind } from './gl-water-finish.js';

const up = new THREE.Vector3(0, 1, 0);
const plane = new THREE.Plane(), clip = new THREE.Vector4(), corner = new THREE.Vector4();
const forward = new THREE.Vector3();

// Reflect both direction and up to retain the player's head roll. Replace
// the GL near plane (z + w = 0) with the water plane in reflected eye space.
export function mirrorWaterCamera(camera, mirror, level) {
  mirror.position.setFromMatrixPosition(camera.matrixWorld);
  if (mirror.position.y <= level + .025) return false;
  mirror.position.y = 2 * level - mirror.position.y;
  mirror.up.setFromMatrixColumn(camera.matrixWorld, 1).reflect(up);
  forward.setFromMatrixColumn(camera.matrixWorld, 2).negate().reflect(up);
  mirror.lookAt(forward.add(mirror.position));
  mirror.near = camera.near;
  mirror.far = camera.far;
  mirror.layers.mask = camera.layers.mask;
  mirror.updateMatrixWorld();

  const p = mirror.projectionMatrix.copy(camera.projectionMatrix);
  const inverse = mirror.projectionMatrixInverse.copy(p).invert();
  plane.set(up, .008 - level).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(inverse);
  const distance = clip.dot(corner);
  if (!(distance > 1e-6)) return false; // no above-water content in this view
  clip.multiplyScalar(2 / distance);
  const e = p.elements;
  e[2] = clip.x - e[3];
  e[6] = clip.y - e[7];
  e[10] = clip.z - e[11];
  e[14] = clip.w - e[15];
  inverse.copy(p).invert();
  return true;
}

// The Ilissos and drainage ribbons follow the terrain. The Eridanos can
// even have gaps where a road crosses. A single mesh-centre elevation or
// bounding sphere would activate the wrong plane from most riverbanks.
function channels(geometry) {
  const points = geometry.attributes.position, index = geometry.index;
  const reaches = [];
  for (let i = 0; i + 2 < (index?.count ?? points.count); i += 3) {
    const triangle = new THREE.Triangle();
    for (const [j, v] of [triangle.a, triangle.b, triangle.c].entries()) {
      v.fromBufferAttribute(points, index ? index.getX(i+j) : i+j);
    }
    const box = new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]);
    reaches.push({ triangle, box });
  }
  return reaches;
}

// Select near coastal water by intersecting screen rays with the sea. The
// 64 km ocean mesh also sits underneath the whole city, so testing just
// its bounding box would trigger an extra city draw at every street corner.
function seaInView(texture, camera, eye, level, origin) {
  const height = eye.y - level;
  if (height <= .025 || height > 260) return false;
  const img = texture?.image;
  for (let row = -1; row <= 1; row += .25) {
    for (let col = -1; col <= 1; col += .25) {
      const dir = forward.set(col, row, .5).unproject(camera).sub(eye);
      if (dir.y >= 0) continue;
      const t = -height / dir.y;
      if (dir.lengthSq() * t * t > 1000 * 1000) continue;
      if (!img?.data) return true;
      const x = (eye.x + dir.x*t - origin.x) / 30000 + .5;
      const z = (eye.z + dir.z*t - origin.z) / 30000 + .5;
      if (x < 0 || x > 1 || z < 0 || z > 1) continue;
      const k = Math.round(x*(img.width-1)) + Math.round(z*(img.height-1))*img.width;
      if (img.data[k*4+1] > 0 && img.data[k*4] < 110) return true;
    }
  }
  return false;
}

function isVisible(mesh, scene) {
  for (let parent = mesh; parent; parent = parent.parent) {
    if (!parent.visible) return false;
    if (parent === scene) return true;
  }
  return false;
}

export function createGLWater({ renderer, scene, camera, sun, worldRoot }) {
  const hdr = renderer.extensions?.has('EXT_color_buffer_float') || renderer.extensions?.has('EXT_color_buffer_half_float');
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    colorSpace: THREE.LinearSRGBColorSpace,
    generateMipmaps: false,
  });
  target.texture.name = 'Athens · reflected radiance';
  const mirror = new THREE.PerspectiveCamera();
  const origin = worldRoot.position;
  const uniforms = {
    uWaterOrigin: {value:origin}, uWaterTime: {value:0}, uWaterDay: {value:1},
    uWaterVP: {value:new THREE.Matrix4()}, uWaterLevel: {value:0}, uWaterCoverage: {value:0},
    uWaterMap: {value:null}, uWaterDepth: {value:null}, uHasWaterDepth: {value:false},
    uWaterSky: {value:null}, uHasWaterSky: {value:false}, uWaterSkyGain: {value:1},
    uWaterSkyRotation: {value:new THREE.Matrix3()},
  };
  const surfaces = new Map(), finishes = new Map();
  const stats = { captures:0, active:false, source:null, level:null, width:0, height:0, calls:0, triangles:0 };
  const vp = new THREE.Matrix4(), localVP = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  const frustum = new THREE.Frustum(), box = new THREE.Box3(), sphere = new THREE.Sphere();
  const eye = new THREE.Vector3(), local = new THREE.Vector3(), point = new THREE.Vector3();
  const lastEye = new THREE.Vector3(), lastOrigin = new THREE.Vector3(), lastDir = new THREE.Vector3();
  const direction = new THREE.Vector3(), size = new THREE.Vector2();
  let active, elapsed = 0, rendering = false, disposed = false;

  function register(mesh) {
    if (disposed || !mesh.isMesh) return false;
    if (surfaces.has(mesh)) return true;
    const kind = waterKind(mesh);
    if (!kind) return false;
    const source = mesh.material;
    if (kind === 'sea') {
      uniforms.uWaterDepth.value = seaDepthTexture(source);
      uniforms.uHasWaterDepth.value = !!uniforms.uWaterDepth.value;
    }
    const reaches = kind === 'river' || kind === 'drain' ? channels(mesh.geometry) : null;
    surfaces.set(mesh,{mesh,kind,source,reaches,cast:mesh.castShadow,receive:mesh.receiveShadow});
    if (!finishes.has(kind)) finishes.set(kind,waterFinish(kind,uniforms));
    mesh.material = finishes.get(kind);
    mesh.castShadow = false;
    mesh.receiveShadow = kind !== 'sea';
    return true;
  }

  function closestWater() {
    let best = null, distance = Infinity;
    for (const entry of surfaces.values()) {
      const {mesh,kind,reaches} = entry;
      // Small vessels use the environment term and never request a view.
      if (mesh.isInstancedMesh || (!reaches && kind !== 'sea' && kind !== 'pool' && kind !== 'basin') ||
          !camera.layers.test(mesh.layers) || !isVisible(mesh,scene)) continue;
      mesh.updateWorldMatrix(true,false);
      if (kind === 'sea') {
        const level = mesh.matrixWorld.elements[13];
        if (!best && seaInView(uniforms.uWaterDepth.value,camera,eye,level,origin))
          best = {entry,level,range:0};
        continue;
      }
      const {geometry,matrixWorld} = mesh;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      box.copy(geometry.boundingBox).applyMatrix4(matrixWorld);
      const limit = reaches ? 115 : 46;
      if (box.min.y >= eye.y || box.distanceToPoint(eye) > Math.min(limit,distance) ||
          !frustum.intersectsBox(box)) continue;
      if (!reaches) {
        if (box.max.y + .025 >= eye.y) continue;
        distance = box.distanceToPoint(eye);
        best = {entry,level:box.max.y,range:distance};
        continue;
      }
      local.copy(eye).applyMatrix4(inverse.copy(matrixWorld).invert());
      frustum.setFromProjectionMatrix(localVP.multiplyMatrices(vp,matrixWorld));
      const scale = matrixWorld.getMaxScaleOnAxis();
      for (const reach of reaches) {
        if (reach.box.distanceToPoint(local)*scale > Math.min(limit,distance) ||
            !frustum.intersectsBox(reach.box)) continue;
        reach.triangle.closestPointToPoint(local,point).applyMatrix4(matrixWorld);
        const range = point.distanceTo(eye);
        if (range >= distance || range >= limit || point.y + .025 >= eye.y) continue;
        distance = range;
        best = {entry,level:point.y,range};
      }
      frustum.setFromProjectionMatrix(vp);
    }
    return best;
  }

  function capture(isSea) {
    const previous = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
    const {autoUpdate,needsUpdate} = renderer.shadowMap, xr = renderer.xr.enabled;
    const hidden = [];
    rendering = true;
    try {
      // This runs before the main render. After rebasing, cached world
      // matrices still describe the old coordinate system until updated.
      if (!stats.captures || !lastOrigin.equals(origin)) worldRoot.updateWorldMatrix(true,true);
      // Never sample the active framebuffer. Preserve the visibility choices
      // made by the city streamer and suppress distant, sub-pixel props.
      for (const mesh of surfaces.keys()) if (mesh.visible) {
        hidden.push(mesh);
        mesh.visible = false;
      }
      worldRoot.traverseVisible(obj => {
        if (!obj.isMesh || obj.children.length) return;
        const bounds = obj.isInstancedMesh ? obj.boundingSphere : obj.geometry.boundingSphere;
        if (!bounds) return;
        sphere.copy(bounds).applyMatrix4(obj.matrixWorld);
        const distance = sphere.center.distanceTo(eye);
        if (distance - sphere.radius > (isSea ? 2600 : 185) ||
            (distance > 21 && sphere.radius < distance*.003)) {
          hidden.push(obj);
          obj.visible = false;
        }
      });
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
      renderer.xr.enabled = false;
      renderer.setRenderTarget(target);
      if (!renderer.autoClear) renderer.clear();
      const counts = renderer.info?.render;
      const calls = renderer.info?.autoReset ? 0 : counts?.calls;
      const triangles = renderer.info?.autoReset ? 0 : counts?.triangles;
      renderer.render(scene, mirror);
      if (counts) {
        stats.calls = counts.calls - calls;
        stats.triangles = counts.triangles - triangles;
      }
    } finally {
      for (const obj of hidden) obj.visible = true;
      renderer.shadowMap.autoUpdate = autoUpdate;
      renderer.shadowMap.needsUpdate = needsUpdate;
      renderer.xr.enabled = xr;
      rendering = false;
      renderer.setRenderTarget(previous,face,mip);
    }
  }

  function reset() {
    active = null;
    stats.active = false;
    stats.source = stats.level = null;
    uniforms.uWaterCoverage.value = 0;
  }

  function update(dt = 0) {
    if (disposed || rendering || !surfaces.size) return;
    stats.calls = stats.triangles = 0;
    elapsed += dt;
    uniforms.uWaterTime.value += dt;
    uniforms.uWaterDay.value = Math.min(1.35, .035 + .32*(sun?.intensity ?? 3));
    const sky = scene.background;
    const photo = sky?.mapping === THREE.EquirectangularReflectionMapping;
    uniforms.uHasWaterSky.value = photo;
    uniforms.uWaterSky.value = photo ? sky : null;
    uniforms.uWaterSkyGain.value = scene.backgroundIntensity ?? 1;
    uniforms.uWaterSkyRotation.value.setFromMatrix4(inverse.makeRotationFromEuler(scene.backgroundRotation)).transpose();
    camera.updateWorldMatrix(true,false);
    eye.setFromMatrixPosition(camera.matrixWorld);
    direction.setFromMatrixColumn(camera.matrixWorld,2);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const best = closestWater();
    if (!best) return reset();
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(.5, 768/Math.max(size.x,size.y));
    const width = Math.max(1, Math.round(size.x*scale)), height = Math.max(1, Math.round(size.y*scale));
    const movement = eye.distanceTo(lastEye), turn = direction.dot(lastDir);
    const interval = movement < .006 && turn > .99999 ? 1/6 : best.range > 35 ? 1/12 : 1/24;
    if (active === best.entry && lastOrigin.equals(origin) &&
        width === target.width && height === target.height && turn > .99 && movement < .4 &&
        Math.abs(stats.level-best.level) < .08 && elapsed < interval) return;
    if (!mirrorWaterCamera(camera,mirror,best.level)) return reset();
    target.setSize(width,height);
    capture(best.entry.kind === 'sea');
    active = best.entry;
    elapsed = 0;
    lastEye.copy(eye); lastDir.copy(direction); lastOrigin.copy(origin);
    uniforms.uWaterLevel.value = best.level;
    uniforms.uWaterVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    uniforms.uWaterMap.value = target.texture;
    uniforms.uWaterCoverage.value = 1;
    Object.assign(stats,{captures:stats.captures+1,active:true,source:active.mesh.name || active.source.name,level:best.level,width,height});
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    reset();
    for (const {mesh,source,cast,receive} of surfaces.values()) {
      mesh.material = source;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
    for (const material of finishes.values()) material.dispose();
    target.dispose();
    surfaces.clear();
    finishes.clear();
  }
  return { register, update, reset, dispose, stats };
}
