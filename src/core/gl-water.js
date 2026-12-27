// A single reflected view shared by nearby reaches on the same plane.
// Coordinates inside the renderer follow the floating origin. Waves and
// bathymetry are always addressed in absolute metres.
import * as THREE from 'three';
import { seaDepthTexture, waterFinish, waterKind } from './gl-water-finish.js';
import { atticaGround } from '../world/attica-ground.js';
import { getCoreGrid } from '../world/athens_heightfield.js';
import { roleOf } from './roles.js';
import { sphereInWorld } from './still-matrices.js';

const up = new THREE.Vector3(0, 1, 0);
const plane = new THREE.Plane(), clip = new THREE.Vector4(), corner = new THREE.Vector4();
const forward = new THREE.Vector3();

// Reflect both direction and up to retain the player's head roll. Replace
// the GL near plane (z + w = 0) with the water plane in reflected eye space.
export function mirrorWaterCamera(camera, mirror, level) {
  if (typeof level === 'number') plane.set(up, -level);
  else plane.copy(level);
  const normal = plane.normal;
  mirror.position.setFromMatrixPosition(camera.matrixWorld);
  const height = plane.distanceToPoint(mirror.position);
  if (height <= .025) return false;
  mirror.position.addScaledVector(normal, -2 * height);
  mirror.up.setFromMatrixColumn(camera.matrixWorld, 1).reflect(normal);
  forward.setFromMatrixColumn(camera.matrixWorld, 2).negate().reflect(normal);
  mirror.lookAt(forward.add(mirror.position));
  mirror.near = camera.near;
  mirror.far = camera.far;
  mirror.layers.mask = camera.layers.mask;
  mirror.updateMatrixWorld();

  const p = mirror.projectionMatrix.copy(camera.projectionMatrix);
  const inverse = mirror.projectionMatrixInverse.copy(p).invert();
  plane.constant += .008;
  plane.applyMatrix4(mirror.matrixWorldInverse);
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
    reaches.push({ triangle, box, first:i });
  }
  return reaches;
}

// Each paired triangle spans two level cross sections A B C / B D C.
// Retain a separate sample at each bank and the midpoint. Carry the
// entire cross section on both vertices so interpolation only depends
// on distance downstream, including on the expanded Eridanos segments.
export function channelDepths(geometry,ground) {
  const {attributes:{position:p,uv},index} = geometry;
  const count = index?.count ?? p.count;
  if (!uv || count%6) return null;
  const sample = new THREE.BufferAttribute(new Float32Array(3*p.count),3);
  const at = i => index ? index.getX(i) : i;
  function section(left,right,copy) {
    if (uv.getX(left)!==0 || uv.getX(right)!==1 || uv.getY(left)!==uv.getY(right)) return false;
    const x=p.getX(left), z=p.getZ(left), u=p.getX(right), v=p.getZ(right);
    const y=p.getY(left);
    const near=y-ground(x,z), mid=y-ground((x+u)/2,(z+v)/2), far=y-ground(u,v);
    sample.setXYZ(left,near,mid,far);
    sample.setXYZ(right,near,mid,far);
    if (!index) sample.setXYZ(copy,near,mid,far);
    return true;
  }
  for (let i=0; i<count; i+=6) {
    if (!section(at(i),at(i+1),i+3) || !section(at(i+2),at(i+4),i+5)) return null;
  }
  return sample;
}

// Use the same smooth normals as the water shader so a step over a
// triangle boundary doesn't tip the entire reflected city at once.
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const normalMatrix = new THREE.Matrix3();
function reachNormal(mesh, {triangle,first}, localPoint, normal) {
  const {attributes:{normal:n},index} = mesh.geometry;
  if (n) {
    a.fromBufferAttribute(n,index ? index.getX(first) : first);
    b.fromBufferAttribute(n,index ? index.getX(first+1) : first+1);
    c.fromBufferAttribute(n,index ? index.getX(first+2) : first+2);
    triangle.getInterpolation(localPoint,a,b,c,normal);
  } else triangle.getNormal(normal);
  normal.applyNormalMatrix(normalMatrix.getNormalMatrix(mesh.matrixWorld));
  if (normal.y < 0) normal.negate();
  if (normal.y < .9) normal.copy(up);
  return normal;
}

// A tangent to a short drop can miss the longer pool ahead by metres.
// Fit just the longitudinal grade, pinned at the nearest wet point. The
// smooth angular weight avoids switching planes as a triangle leaves the
// view. The local tangent remains authoritative if few samples qualify.
const samplePoint = new THREE.Vector3();
function fitChannelPlane({reaches,mesh}, surface, anchor, eye, back) {
  const n = surface.normal, length = Math.hypot(n.x,n.z);
  if (!reaches || length <= .0015) return;
  const dx = n.x/length, dz = n.z/length;
  let weight = 4, sum = weight*length/n.y; // one local sample at 2 m
  for (const {triangle} of reaches) {
    const p = triangle.getMidpoint(samplePoint).applyMatrix4(mesh.matrixWorld);
    const r2 = p.distanceToSquared(eye);
    if (r2 >= 55*55) continue;
    const along = (p.x-anchor.x)*dx + (p.z-anchor.z)*dz;
    const fall = anchor.y-p.y;
    const cosine = -p.sub(eye).dot(back)/Math.sqrt(Math.max(.001,r2));
    const fade = (1-r2/(55*55))/(1+r2/(14*14));
    const w = fade*fade*THREE.MathUtils.smoothstep(cosine,0,.86);
    sum += w*along*fall;
    weight += w*along*along;
  }
  const grade = THREE.MathUtils.lerp(length/n.y, THREE.MathUtils.clamp(sum/weight,0,.25),
    THREE.MathUtils.smoothstep(length,.0015,.009));
  const fitted = samplePoint.set(grade*dx,1,grade*dz).normalize();
  if (fitted.dot(eye)-fitted.dot(anchor) > .025) surface.setFromNormalAndCoplanarPoint(fitted,anchor);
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

export function createGLWater({ renderer, scene, camera, sun, worldRoot, sky }) {
  const hdr = renderer.extensions?.has('EXT_color_buffer_float') || renderer.extensions?.has('EXT_color_buffer_half_float');
  const size = new THREE.Vector2();
  function targetSize() {
    renderer.getDrawingBufferSize?.(size);
    const scale = Math.min(.5, 768 / Math.max(1, size.x, size.y));
    return [Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale))];
  }
  const [initWidth, initHeight] = targetSize();
  const target = new THREE.WebGLRenderTarget(initWidth, initHeight, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthTexture: new THREE.DepthTexture(initWidth, initHeight, THREE.UnsignedIntType),
    colorSpace: THREE.LinearSRGBColorSpace,
    generateMipmaps: false,
  });
  target.texture.name = 'Athens · reflected radiance';
  renderer.initRenderTarget?.(target);
  const mirror = new THREE.PerspectiveCamera();
  const origin = worldRoot.position;
  const limbs=Array.from({length:8},()=>new THREE.Vector3());
  let seaMaterial,wetTime=0;
  const uniforms = {
    uSwimmer: {value:0}, uWetArm: {value:limbs},
    uWaterOrigin: {value:origin}, uWaterTime: {value:0}, uWaterDay: {value:1},
    uWaterVP: {value:new THREE.Matrix4()}, uWaterPlane: {value:new THREE.Vector4()}, uWaterCoverage: {value:0},
    uMirrorDepth: {value:null}, uMirrorInvZ: {value:0}, uMirrorEye: {value:new THREE.Vector3()},
    uWaterMap: {value:null}, uWaterDepth: {value:null}, uHasWaterDepth: {value:false},
    uWaterSky: {value:null}, uHasWaterSky: {value:false}, uWaterSkyGain: {value:1},
    uWaterSkyRotation: {value:new THREE.Matrix3()},
  };
  const surfaces = new Map(), finishes = new Map();
  // Kept alive until dispose() so precompiled default shadow depth programs stay
  // referenced in Three's WebGLPrograms cache (usedTimes >= 1).
  const warmDepth = new THREE.MeshDepthMaterial();
  const shadowSideMap = {
    [THREE.FrontSide]: THREE.BackSide,
    [THREE.BackSide]: THREE.FrontSide,
    [THREE.DoubleSide]: THREE.DoubleSide,
  };
  const stats = { captures:0, active:false, source:null, level:null, width:0, height:0, calls:0, triangles:0 };
  const vp = new THREE.Matrix4(), localVP = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  const frustum = new THREE.Frustum(), box = new THREE.Box3(), ball = new THREE.Sphere();
  const eye = new THREE.Vector3(), local = new THREE.Vector3(), point = new THREE.Vector3();
  const waterPlane = new THREE.Plane(), hit = new THREE.Vector3(), anchor = new THREE.Vector3();
  const lastEye = new THREE.Vector3(), lastOrigin = new THREE.Vector3(), lastDir = new THREE.Vector3();
  const direction = new THREE.Vector3();
  let active, elapsed = 0, late = 1/60, rendering = false, disposed = false;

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
    const geometry = mesh.geometry;
    const depths = reaches && getCoreGrid().data && channelDepths(geometry,atticaGround);
    const profiled = depths ? geometry.clone().setAttribute('channelDepth',depths) : null;
    if (profiled) mesh.geometry = profiled;
    const entry={mesh,kind,source,reaches,geometry,profiled,cast:mesh.castShadow,receive:mesh.receiveShadow,unseen:0,query:null,drew:false};
    surfaces.set(mesh,entry);watch(entry);
    // The ribbon's first pair spans the banks. U covers the width and V
    // advances once per ten metres, even in disconnected Eridanos runs.
    const width = reaches?.length ? reaches[0].triangle.a.distanceTo(reaches[0].triangle.b) : 0;
    const key = kind + width.toFixed(2) + (depths ? '-profile' : '');
    if (!finishes.has(key)) {
      const material = waterFinish(kind,{...uniforms,uChannelWidth:{value:width}},sky);
      if(kind==='sea')seaMaterial=material;
      if (depths) material.defines.WATER_PROFILE = 1;
      finishes.set(key,material);
    }
    mesh.material = finishes.get(key);
    if (gl?.beginQuery && !mesh.renderOrder && !mesh.material.transparent) mesh.renderOrder = 1;
    if(kind==='sea')entry.order=mesh.renderOrder;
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
      const limit = mesh.userData.mirrorReach ?? (reaches ? 115 : 46);
      if (box.distanceToPoint(eye) > Math.min(limit,distance) ||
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
        reach.triangle.closestPointToPoint(local,hit);
        point.copy(hit).applyMatrix4(matrixWorld);
        const range = point.distanceTo(eye);
        if (range >= distance || range >= limit) continue;
        const normal = reachNormal(mesh,reach,hit,forward);
        const offset = -point.dot(normal);
        if (eye.dot(normal) + offset <= .025) continue;
        distance = range;
        waterPlane.set(normal,offset);
        anchor.copy(point);
        best = {entry,level:point.y,range};
      }
      frustum.setFromProjectionMatrix(vp);
    }
    if (best && !best.entry.reaches) waterPlane.set(up,-best.level);
    return best;
  }

  // The same thing takes another time in the mirror than in the picture, so its pieces have names of their own.
  const mirrorNames = new Map(), mirrorName = k => { let n = mirrorNames.get(k); if (!n) mirrorNames.set(k, n = 'mirror ' + k); return n; };
  function* capture(isSea) {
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
        // Skip low ground-cover tufts/stubble/wildflowers in planar reflections:
        // invisible in rippling canal reflections, yet entering tiles trigger
        // synchronous GPU upload stalls inside water capture().
        if (roleOf(obj).mirrored === false) {
          hidden.push(obj);
          obj.visible = false;
          return;
        }
        if (!obj.isMesh || obj.children.length) return;
        const bounds = obj.isInstancedMesh ? obj.boundingSphere : obj.geometry.boundingSphere;
        if (!bounds) return;
        const sphere = obj._stood ? sphereInWorld(obj) : ball.copy(bounds).applyMatrix4(obj.matrixWorld);
        const distance = sphere.center.distanceTo(eye);
        if (distance - sphere.radius > (isSea ? 2600 : 140) ||
            (distance > 21 && sphere.radius < distance*(isSea ? .003 : .007))) {
          hidden.push(obj);
          obj.visible = false;
        }
      });
      // A pause may come between two things (between.js); what is hidden here stays so until the mirror is done.
      yield 'mirror';
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
      renderer.xr.enabled = false;
      renderer.setRenderTarget(target);
      if (!renderer.autoClear) renderer.clear();
      const counts = renderer.info?.render;
      const calls = renderer.info?.autoReset ? 0 : counts?.calls;
      const triangles = renderer.info?.autoReset ? 0 : counts?.triangles;
      // The same limit inside batches that span the city.
      mirror.userData.reach = isSea ? undefined : 140;
      if (renderer.renderSteps) for (const next of renderer.renderSteps(scene, mirror)) yield mirrorName(next);
      else renderer.render(scene, mirror);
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

  function syncSkyUniforms() {
    uniforms.uWaterDay.value = Math.min(1.35, .035 + .32*(sun?.intensity ?? 3));
    const plate = scene.background ?? scene.userData.athensSky;
    const photo = plate?.mapping === THREE.EquirectangularReflectionMapping;
    uniforms.uHasWaterSky.value = photo;
    uniforms.uWaterSky.value = photo ? plate : null;
    uniforms.uWaterSkyGain.value = scene.backgroundIntensity ?? 1;
    uniforms.uWaterSkyRotation.value.setFromMatrix4(inverse.makeRotationFromEuler(scene.backgroundRotation)).transpose();
  }

  // Water behind a house needs no mirror. The card counts whether a drop of it
  // showed in the last pictures; drawn after the solid things, it knows.
  const gl = renderer.getContext?.();
  function watch(entry) {
    const {mesh} = entry, {onBeforeRender,onAfterRender} = mesh;
    if (!gl?.beginQuery || mesh.isInstancedMesh) return;
    let open = false;
    mesh.onBeforeRender = function (r,s,eyeNow,...rest) {
      onBeforeRender.call(this,r,s,eyeNow,...rest);
      if (eyeNow !== camera) return;
      entry.drew = true;
      if (entry.query || open) return;
      entry.query = gl.createQuery();
      gl.beginQuery(gl.ANY_SAMPLES_PASSED,entry.query);
      open = true;
    };
    mesh.onAfterRender = function (...rest) {
      if (open) { gl.endQuery(gl.ANY_SAMPLES_PASSED); open = false; }
      onAfterRender.apply(this,rest);
    };
  }
  function hiddenWater(entry) {
    if (!gl?.beginQuery || entry.mesh.isInstancedMesh) return false;
    if (entry.query && gl.getQueryParameter(entry.query,gl.QUERY_RESULT_AVAILABLE)) {
      entry.unseen = gl.getQueryParameter(entry.query,gl.QUERY_RESULT) ? 0 : entry.unseen+1;
      gl.deleteQuery(entry.query);
      entry.query = null;
    } else if (!entry.query && !entry.drew) entry.unseen++;
    entry.drew = false;
    return entry.unseen > 2;
  }

  // `busy` says that this frame also redraws the shadow map.
  function update(dt, busy) { for (const _ of steps(dt, busy)); }
  function* steps(dt = 0, busy = false) {
    if (disposed || rendering || !surfaces.size || pass.hold) return;
    // Only the close swimming view needs destination colour. Keep
    // the normal opaque queue and write depth at the surface.
    if(seaMaterial){
      const reported=wetTime>0;
      if(reported!==!!uniforms.uSwimmer.value){
        // The normal sea is drawn before the skin. While immersed,
        // keep its colour behind the surface for the short sightline.
        for(const entry of surfaces.values())if(entry.kind==='sea')entry.mesh.renderOrder=reported?15:entry.order;
      }
      seaMaterial.blending=reported?THREE.CustomBlending:THREE.NormalBlending;
      uniforms.uSwimmer.value=reported?1:0;
      // The renderer may draw twice between simulation ticks.
      wetTime=Math.max(0,wetTime-dt);
    }
    stats.calls = stats.triangles = 0;
    stats.waiting = false;
    elapsed += dt;
    uniforms.uWaterTime.value += dt;
    syncSkyUniforms();
    camera.updateWorldMatrix(true,false);
    eye.setFromMatrixPosition(camera.matrixWorld);
    direction.setFromMatrixColumn(camera.matrixWorld,2);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const best = closestWater();
    if (!best) return reset();
    if (hiddenWater(best.entry)) { stats.behind = true; return reset(); }
    stats.behind = false;
    // Let post.render() allocate sun.shadow.map with a comparison depth format
    // before the first planar reflection pass suppresses shadow updates (Three.js r185
    // setValueT1Array leaves emptyShadowTexture without compareFunction).
    if (sun?.castShadow && renderer.shadowMap.enabled && !sun.shadow.map) return reset();
    const [width, height] = targetSize();
    const movement = eye.distanceTo(lastEye), turn = direction.dot(lastDir);
    // The mirror is a second drawing of the city. While frames come late it is drawn half as often, and where the processor cannot keep up a quarter as often: the last one is laid over the water as it was seen then.
    late += (Math.min(dt,.1)-late)*.06;
    const interval = (movement < .006 && turn > .99999 ? 1/6 : best.range > 35 ? 1/12 : 1/24)*(late > .028 ? 4 : late > .0186 ? 2 : 1);
    if (active === best.entry && lastOrigin.equals(origin) &&
        width === target.width && height === target.height && turn > (late > .028 ? .97 : .99) && movement < (late > .028 ? 1.2 : late > .0186 ? .8 : .4) &&
        Math.abs(stats.level-best.level) < .08 && elapsed < interval) return;
    // Never both in one frame. The engine leaves the next one to the mirror.
    if (busy) { stats.waiting = true; return; }
    fitChannelPlane(best.entry,waterPlane,anchor,eye,direction);
    if (!mirrorWaterCamera(camera,mirror,waterPlane)) return reset();
    if (target.width !== width || target.height !== height) target.setSize(width,height);
    yield* capture(best.entry.kind === 'sea');
    active = best.entry;
    elapsed = 0;
    lastEye.copy(eye); lastDir.copy(direction); lastOrigin.copy(origin);
    const {normal,constant} = waterPlane;
    uniforms.uWaterPlane.value.set(normal.x,normal.y,normal.z,constant);
    uniforms.uMirrorInvZ.value = mirror.projectionMatrixInverse.elements[11];
    uniforms.uMirrorEye.value.copy(mirror.position);
    uniforms.uWaterVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    uniforms.uWaterMap.value = target.texture;
    uniforms.uMirrorDepth.value = target.depthTexture;
    uniforms.uWaterCoverage.value = 1;
    Object.assign(stats,{captures:stats.captures+1,active:true,source:active.mesh.name || active.source.name,level:best.level,width,height});
  }

  function warmTarget() {
    if (disposed) return;
    const [width, height] = targetSize();
    if (target.width !== width || target.height !== height) target.setSize(width, height);
    renderer.initRenderTarget?.(target);
  }

  function meshFlags(mesh) {
    const g = mesh.geometry, a = g?.attributes, m = g?.morphAttributes;
    const morphAttr = m?.position || m?.normal || m?.color;
    const morphCount = morphAttr ? morphAttr.length : 0;
    const bits =
      (mesh.isInstancedMesh ? 1 : 0) |
      (mesh.isInstancedMesh && mesh.instanceColor ? 2 : 0) |
      (mesh.isInstancedMesh && mesh.morphTexture ? 4 : 0) |
      (mesh.isSkinnedMesh ? 8 : 0) |
      (a?.normal ? 16 : 0) |
      (a?.color?.itemSize === 4 ? 32 : 0) |
      (a?.tangent ? 64 : 0) |
      (m?.position ? 128 : 0) |
      (m?.normal ? 256 : 0) |
      (m?.color ? 512 : 0) |
      (mesh.isBatchedMesh ? 1024 : 0) |
      (mesh.isBatchedMesh && mesh._colorsTexture ? 2048 : 0) |
      (a?.position ? 4096 : 0);
    return morphCount ? bits + ':' + morphCount : String(bits);
  }

  function compileKey(mat, mesh) {
    // The same material with and without the light of closed rooms is two programs.
    return mat.uuid + (mat.userData.litRoom === false ? ':open:' : ':') + meshFlags(mesh);
  }

  // Later calls only compile what earlier ones have not. `picture` also draws
  // one mirror image, which reads in every texture at once.
  const warmed = new Set(), warmedDepth = new Set();
  function warmShaders(extraMeshes = null, {picture = true, look = true} = {}) {
    if (disposed || rendering) return;
    // Preserve the frame-0 sun.shadow.map guard so we never compile or render
    // a reflection pass before post.render() allocates the comparison shadow map.
    if (sun?.castShadow && renderer.shadowMap.enabled && !sun.shadow.map) return;
    warmTarget();
    // Register any water meshes currently hidden by spatial streaming so every
    // waterFinish variant (river, drain, sea, pool, trough, clay, jet, splash,
    // basin) compiles during loading rather than mid-walk.
    if (look) worldRoot.traverse(obj => {
      if (obj.isMesh && !surfaces.has(obj)) register(obj);
    });
    const previous = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace?.() ?? 0;
    const mip = renderer.getActiveMipmapLevel?.() ?? 0;
    const { autoUpdate, needsUpdate } = renderer.shadowMap;
    const xr = renderer.xr.enabled;
    const savedCalls = stats.calls, savedTriangles = stats.triangles;
    try {
      // 1. Precompile one representative mesh per unique waterFinish material
      //    (plus all converted scene meshes, including streamer-hidden districts)
      //    against the HDR offscreen target so their program cache key matches
      //    post.render() and water.capture() (LinearSRGBColorSpace, NoToneMapping).
      if (typeof renderer.compile === 'function') {
        const reps = [], seen = warmed;
        const consider = mesh => {
          if (!mesh?.isMesh || !mesh.geometry || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          if (!mats.every(mat => mat && !mat.isNodeMaterial)) return;
          let fresh = false;
          for (const mat of mats) {
            const key = compileKey(mat, mesh);
            if (!seen.has(key)) {
              seen.add(key);
              fresh = true;
            }
          }
          if (fresh) reps.push(mesh);
        };
        for (const { mesh } of surfaces.values()) consider(mesh);
        if (extraMeshes) for (const mesh of extraMeshes) consider(mesh);
        if (reps.length) {
          renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
          renderer.xr.enabled = false;
          renderer.setRenderTarget(target);
          renderer.compile({
            traverseVisible() {},
            traverse(fn) { for (let i = 0; i < reps.length; i++) fn(reps[i]); },
          }, camera, scene);
        }
        // 2. Precompile shadow-pass depth programs (customDepthMaterial for
        //    animated citizens, wind-swayed canopies/foliage and doves, plus
        //    Three's built-in MeshDepthMaterial variants for off-frustum or
        //    streamer-gated casters). Match WebGLShadowMap.render()'s cache key:
        //    scene.fog = null, offscreen target (LinearSRGBColorSpace), and
        //    getDepthMaterial()'s side/alphaTest/map/alphaMap/displacementMap.
        if (sun?.castShadow && renderer.shadowMap.enabled && extraMeshes) {
          const depthJobs = [], seenDepth = warmedDepth;
          const isVSM = renderer.shadowMap.type === THREE.VSMShadowMap;
          for (const mesh of extraMeshes) {
            if (!mesh?.isMesh || !mesh.geometry || !mesh.material || surfaces.has(mesh)) continue;
            const { ground } = roleOf(mesh);
            if (ground === 'core' || ground === 'macro') continue;
            const custom = mesh.customDepthMaterial;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            const flags = meshFlags(mesh);
            for (const mat of mats) {
              if (!mat || mat.isNodeMaterial) continue;
              if (!custom && !mesh.castShadow && mat.transparent) continue;
              const side = mat.shadowSide != null
                ? mat.shadowSide
                : (isVSM ? mat.side : (shadowSideMap[mat.side] ?? THREE.BackSide));
              const alphaTest = mat.alphaToCoverage === true ? 0.5 : (mat.alphaTest || 0);
              const map = mat.map || null;
              const alphaMap = mat.alphaMap || null;
              const displacementMap = mat.displacementMap || null;
              const wireframe = !!mat.wireframe;
              const depthMat = custom || warmDepth;
              const key = [
                custom ? custom.uuid : 'depth',
                side,
                alphaTest > 0 ? 1 : 0,
                map ? (map.channel ?? 0) : -1,
                alphaMap ? (alphaMap.channel ?? 0) : -1,
                displacementMap ? (displacementMap.channel ?? 0) : -1,
                wireframe ? 1 : 0,
                flags,
              ].join(':');
              if (seenDepth.has(key)) continue;
              seenDepth.add(key);
              depthJobs.push({ mesh, depthMat, side, alphaTest, map, alphaMap, displacementMap, wireframe });
            }
          }
          if (depthJobs.length) {
            renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
            renderer.xr.enabled = false;
            renderer.setRenderTarget(target);
            const savedFog = scene.fog;
            scene.fog = null;
            try {
              renderer.compile({
                traverseVisible() {},
                traverse(fn) {
                  for (let i = 0; i < depthJobs.length; i++) {
                    const { mesh, depthMat, side, alphaTest, map, alphaMap, displacementMap, wireframe } = depthJobs[i];
                    const prevMat = mesh.material;
                    const prevSide = depthMat.side, prevAT = depthMat.alphaTest, prevMap = depthMat.map;
                    const prevAM = depthMat.alphaMap, prevDM = depthMat.displacementMap, prevWF = depthMat.wireframe;
                    depthMat.side = side;
                    depthMat.alphaTest = alphaTest;
                    depthMat.map = map;
                    depthMat.alphaMap = alphaMap;
                    depthMat.displacementMap = displacementMap;
                    depthMat.wireframe = wireframe;
                    mesh.material = depthMat;
                    try {
                      fn(mesh);
                    } finally {
                      mesh.material = prevMat;
                      depthMat.side = prevSide;
                      depthMat.alphaTest = prevAT;
                      depthMat.map = prevMap;
                      depthMat.alphaMap = prevAM;
                      depthMat.displacementMap = prevDM;
                      depthMat.wireframe = prevWF;
                    }
                  }
                },
              }, camera, scene);
            } finally {
              scene.fog = savedFog;
            }
          }
        }
      }
      // 3. Execute one real planar reflection capture into target with a level
      //    reference plane below the eye so the oblique mirror camera, target
      //    FBO/depth attachments, atticSky reflection pass and unoccluded upward
      //    reflection path are warmed before the player approaches water.
      if (!picture) return;
      syncSkyUniforms();
      camera.updateWorldMatrix(true, false);
      eye.setFromMatrixPosition(camera.matrixWorld);
      waterPlane.set(up, -(eye.y - 1.5));
      if (mirrorWaterCamera(camera, mirror, waterPlane)) {
        capture(false);
      }
    } finally {
      renderer.shadowMap.autoUpdate = autoUpdate;
      renderer.shadowMap.needsUpdate = needsUpdate;
      renderer.xr.enabled = xr;
      renderer.setRenderTarget(previous, face, mip);
      stats.calls = savedCalls;
      stats.triangles = savedTriangles;
      reset();
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    reset();
    for (const {mesh,source,cast,receive,geometry,profiled,order} of surfaces.values()) {
      if(order!==undefined)mesh.renderOrder=order;
      if (profiled && mesh.geometry === profiled) mesh.geometry = geometry;
      profiled?.dispose();
      mesh.material = source;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
    for (const material of finishes.values()) material.dispose();
    warmDepth.dispose();
    target.dispose();
    surfaces.clear();
    finishes.clear();
  }
  // While `hold` is set the water shows the sky only.
  function wetArms(){wetTime=.08;return limbs}
  const pass = { wetArms, register, update, steps, reset, warmTarget, warmShaders, dispose, stats, hold: false };
  return pass;
}
