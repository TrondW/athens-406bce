// Living Traffic & Reactive Wildlife for Golden Age Athens (Summer 406 BCE):
//   1. 6 Rolling Wooden Attic Supply Carts & Tethered Pack Oxen cruising arterial roads
//      with real rotating 8-spoke wooden wheels, cobblestone suspension & GTA-style player braking!
//   2. 48 Reactive Mediterranean Pigeons / Rock Doves pecking across Agora, Tripods & Acropolis
//      that startle into flapping flight and scatter away when the walking player approaches!
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  vec3, positionLocal, positionGeometry, instancedBufferAttribute, attribute, sin, cos, abs, smoothstep, mix,
} from 'three/tsl';
import { doveGeometry, flightFeathers, glide } from './flock.js';
import { CART_ROUTES, HALF_TRACK } from '../city/cart-routes.js';
import { ANCIENT_ROADS } from '../city/athens_master_plan.js';
import { heightAt } from '../world/athens_heightfield.js';
import { marbleMaterial } from '../materials/marble.js';

function normGeo(g) {
  const ni = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', ni.attributes.position);
  if (!ni.attributes.normal) ni.computeVertexNormals();
  out.setAttribute('normal', ni.attributes.normal);
  if (ni.attributes.uv) out.setAttribute('uv', ni.attributes.uv);
  else {
    const cnt = ni.attributes.position.count;
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  return out;
}

function precomputeRoadPolyline(road) {
  const pts = road.pts;
  const cum = [0];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    cum.push(total);
  }
  return { pts, cum, total };
}

function sampleRoadAt(pre, u) {
  const target = Math.max(0, Math.min(pre.total, u * pre.total));
  let i = 0;
  while (i < pre.cum.length - 2 && pre.cum[i + 1] < target) i++;
  const seg = Math.max(1e-4, pre.cum[i + 1] - pre.cum[i]);
  const t = (target - pre.cum[i]) / seg;
  const x = pre.pts[i][0] + (pre.pts[i + 1][0] - pre.pts[i][0]) * t;
  const z = pre.pts[i][1] + (pre.pts[i + 1][1] - pre.pts[i][1]) * t;
  const dx = pre.pts[i + 1][0] - pre.pts[i][0];
  const dz = pre.pts[i + 1][1] - pre.pts[i][1];
  const inv = 1 / (Math.hypot(dx, dz) || 1);
  return { x, z, tx: dx * inv, tz: dz * inv };
}

/** Build reusable 8-spoke wooden Attic cart wheel geometry (radius = 0.56m, centered at origin, axle along X). */
function buildSpokedWheelGeometry(radius = 0.56) {
  const parts = [];
  // Outer wooden rim & iron tire band
  parts.push(normGeo(new THREE.TorusGeometry(radius, 0.048, 7, 18).rotateY(Math.PI * 0.5)));
  // Central wooden hub
  parts.push(normGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 10).rotateZ(Math.PI * 0.5)));
  // 8 radial wooden spokes
  for (let s = 0; s < 4; s++) {
    const ang = (s * Math.PI) / 4;
    const spoke = new THREE.BoxGeometry(0.045, radius * 1.92, 0.045);
    spoke.rotateX(ang);
    parts.push(normGeo(spoke));
  }
  return mergeGeometries(parts, false);
}

/** Build wooden cart chassis + slatted rails + forward yoke shafts (wheels separate so they spin!). */
function buildCartBodyGeometry() {
  const parts = [];
  const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(normGeo(g));
  };
  // Plank deck & undercarriage axle beam
  box(1.48, 0.12, 2.35, 0, 0.62, 0);
  box(1.86, 0.11, 0.12, 0, 0.54, 0.05);
  // Slatted left/right/rear cargo rails
  for (const sx of [-0.70, 0.70]) {
    box(0.07, 0.10, 2.35, sx, 1.05, 0);
    box(0.07, 0.09, 2.35, sx, 0.84, 0);
    for (let z = -1.05; z <= 1.05; z += 0.52) {
      box(0.07, 0.52, 0.07, sx, 0.88, z);
    }
  }
  box(1.46, 0.44, 0.08, 0, 0.88, -1.14);
  // Forward drafting shafts + wooden ox yoke bar
  box(0.08, 0.08, 2.15, -0.44, 0.78, 2.05, -0.08, 0, 0);
  box(0.08, 0.08, 2.15,  0.44, 0.78, 2.05, -0.08, 0, 0);
  box(1.18, 0.11, 0.11,  0.00, 1.08, 2.95);
  return mergeGeometries(parts, false);
}

/** Build cargo load (grain sacks + Attic terracotta wine amphorae seated snugly inside the cart bed). */
function buildCartCargoGeometry() {
  const parts = [];
  // 3 stacked burlap grain sacks
  const sack1 = new THREE.SphereGeometry(0.42, 10, 8);
  sack1.scale(1.15, 0.62, 1.45);
  sack1.translate(-0.24, 0.90, -0.35);
  parts.push(normGeo(sack1));
  const sack2 = new THREE.SphereGeometry(0.38, 10, 8);
  sack2.scale(1.05, 0.58, 1.35);
  sack2.translate(0.28, 0.88, -0.20);
  parts.push(normGeo(sack2));
  const sack3 = new THREE.SphereGeometry(0.36, 10, 8);
  sack3.scale(1.10, 0.55, 1.25);
  sack3.translate(0.0, 1.18, -0.30);
  parts.push(normGeo(sack3));
  // 2 strapped Attic wine amphorae in front half
  for (const ax of [-0.30, 0.30]) {
    const amp = new THREE.CylinderGeometry(0.16, 0.10, 0.68, 9);
    amp.translate(ax, 1.02, 0.56);
    parts.push(normGeo(amp));
    const neck = new THREE.CylinderGeometry(0.07, 0.09, 0.18, 8);
    neck.translate(ax, 1.42, 0.56);
    parts.push(normGeo(neck));
  }
  return mergeGeometries(parts, false);
}

/** Build compact sculpted Attic draft ox silhouette harnessed ahead of cart (warm hide PBR). */
function buildDraftOxGeometry() {
  const parts = [];
  const addCyl = (rT, rB, h, x, y, z, rx = 0, rz = 0) => {
    const g = new THREE.CylinderGeometry(rT, rB, h, 8);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(normGeo(g));
  };
  // Barrel torso
  const body = new THREE.SphereGeometry(0.42, 10, 8);
  body.scale(0.88, 0.96, 1.85);
  body.translate(0, 1.05, 2.75);
  parts.push(normGeo(body));
  // Broad neck & head + curved horns
  const neck = new THREE.CylinderGeometry(0.24, 0.32, 0.52, 8);
  neck.rotateX(0.55);
  neck.translate(0, 1.18, 3.55);
  parts.push(normGeo(neck));
  const head = new THREE.SphereGeometry(0.22, 8, 7);
  head.scale(0.85, 0.88, 1.38);
  head.translate(0, 1.24, 3.85);
  parts.push(normGeo(head));
  for (const sx of [-1, 1]) {
    const horn = new THREE.ConeGeometry(0.04, 0.34, 6);
    horn.rotateZ(sx * -0.95);
    horn.rotateX(-0.25);
    horn.translate(sx * 0.24, 1.42, 3.82);
    parts.push(normGeo(horn));
  }
  // 4 sturdy legs reaching cleanly to y = 0
  addCyl(0.09, 0.07, 0.88, -0.24, 0.44, 3.25);
  addCyl(0.09, 0.07, 0.88,  0.24, 0.44, 3.25);
  addCyl(0.10, 0.07, 0.88, -0.24, 0.44, 2.25);
  addCyl(0.10, 0.07, 0.88,  0.24, 0.44, 2.25);
  return mergeGeometries(parts, false);
}

export function buildAthensLivingTraffic(engine, walkableHeightAt, doveBuffer) {
  const group = new THREE.Group();
  group.name = 'athens-living-traffic-and-fauna';
  const groundY = (x, z) => (walkableHeightAt ? walkableHeightAt(x, z) : heightAt(x, z));

  // -------------------------------------------------------------------------
  // 1. 6 Rolling 406 BCE Wooden Supply Ox-Carts on Major Arterial Roads
  // -------------------------------------------------------------------------
  const timberMat = marbleMaterial({ variant: 'timber', tint: 0x7b5636 });
  const cargoMat = marbleMaterial({ variant: 'poros', tint: 0xb98d5c, coursing: 0.0 });
  const oxMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b472d, roughness: 0.88, metalness: 0.0 });
  oxMat.name = 'athens-traffic:draft-ox';

  const bodyGeo = buildCartBodyGeometry();
  const cargoGeo = buildCartCargoGeometry();
  const oxGeo = buildDraftOxGeometry();
  const wheelGeo = buildSpokedWheelGeometry(0.56);

  // Swap primitive draft ox with the real sculpted PBR `/external_assets/pbr/models/animals/ox_draft.glb`
  // once loaded (already cached in browser memory by `athens_living_props.js` -> near-instant & zero extra VRAM!)
  const trafficGltfLoader = new GLTFLoader();
  let sculptedOxTemplate = null;
  const swapCartToSculptedOx = (cart, template) => {
    if (!template || !cart?.root) return;
    const oxClone = template.clone(true);
    oxClone.position.set(0, 0, 2.72);
    oxClone.rotation.set(0, 0, 0);
    oxClone.scale.setScalar(1.02);
    if (cart.oxMesh && cart.oxMesh.parent === cart.root) {
      cart.root.remove(cart.oxMesh);
    }
    cart.root.add(oxClone);
    cart.oxMesh = oxClone;
  };
  trafficGltfLoader.load(
    '/external_assets/pbr/models/animals/ox_draft.glb',
    (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const minY = Number.isFinite(box.min.y) ? box.min.y : 0;
      const cx = (box.min.x + box.max.x) * 0.5;
      const cz = (box.min.z + box.max.z) * 0.5;
      const root = new THREE.Group();
      root.name = 'athens-traffic:sculpted-ox-root';
      const inner = gltf.scene;
      inner.position.set(-cx, -minY, -cz);
      inner.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            if (m.roughness !== undefined) m.roughness = Math.max(0.72, m.roughness);
            if (m.metalness !== undefined) m.metalness = 0.0;
          }
        }
      });
      root.add(inner);
      sculptedOxTemplate = root;
      for (const c of activeCarts) swapCartToSculptedOx(c, sculptedOxTemplate);
    },
    undefined,
    () => {}
  );

  const activeCarts = [];
  for (let i = 0; i < CART_ROUTES.length; i++) {
    const cfg = CART_ROUTES[i];
    const road = ANCIENT_ROADS.find((r) => r.id === cfg.roadId);
    if (!road) continue;
    const pre = precomputeRoadPolyline(road);

    const cartRoot = new THREE.Group();
    cartRoot.name = `athens-traffic:ox-cart-${i}`;
    cartRoot.userData.streetDetailMaxDist = 210;

    const bodyMesh = new THREE.Mesh(bodyGeo, timberMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    cartRoot.add(bodyMesh);

    const cargoMesh = new THREE.Mesh(cargoGeo, cargoMat);
    cargoMesh.castShadow = false;
    cargoMesh.receiveShadow = true;
    cartRoot.add(cargoMesh);

    const oxMesh = new THREE.Mesh(oxGeo, oxMat);
    oxMesh.castShadow = true;
    oxMesh.receiveShadow = true;
    cartRoot.add(oxMesh);

    const wheelL = new THREE.Mesh(wheelGeo, timberMat);
    wheelL.position.set(-HALF_TRACK, 0.56, 0.05);
    wheelL.castShadow = false;
    cartRoot.add(wheelL);

    const wheelR = new THREE.Mesh(wheelGeo, timberMat);
    wheelR.position.set(HALF_TRACK, 0.56, 0.05);
    wheelR.castShadow = false;
    cartRoot.add(wheelR);

    group.add(cartRoot);
    activeCarts.push({
      root: cartRoot,
      wheelL,
      wheelR,
      oxMesh,
      pre,
      u: cfg.u0,
      dir: cfg.dir,
      baseSpeed: cfg.speed,
      curSpeed: cfg.speed,
      lane: cfg.lane,
      wheelRot: 0,
      phase: i * 2.1,
    });
  }

  // -------------------------------------------------------------------------
  // 2. 48 Reactive Startling Mediterranean Pigeons (2 InstancedMesh Draw Calls!)
  // -------------------------------------------------------------------------
  const PIGEON_CLUSTERS = [
    { cx: -332, cz: -425, count: 14, spread: 14 }, // Agora market grain stalls
    { cx: -362, cz: -468, count: 10, spread: 12 }, // Agora NW Altar & Krene
    { cx:  222, cz:   46, count: 10, spread: 10 }, // Street of the Tripods cobbles
    { cx:  -72, cz:  -18, count:  8, spread: 12 }, // Parthenon West terrace
    { cx:  325, cz:  255, count:  6, spread: 10 }, // Ilissos Rotunda plaza
  ];
  const pigeons = [];
  let pSeed = 406771;
  const pRnd = () => {
    pSeed = (Math.imul(pSeed, 1664525) + 1013904223) | 0;
    return (pSeed >>> 0) / 4294967296;
  };
  for (const cl of PIGEON_CLUSTERS) {
    for (let k = 0; k < cl.count; k++) {
      const ang = pRnd() * Math.PI * 2;
      const rad = 1.5 + pRnd() * cl.spread;
      const x = cl.cx + Math.cos(ang) * rad;
      const z = cl.cz + Math.sin(ang) * rad;
      const y = groundY(x, z);
      pigeons.push({
        homeX: x, homeZ: z,
        x, y, z,
        vx: 0, vy: 0, vz: 0,
        yaw: pRnd() * Math.PI * 2,
        phase: pRnd() * Math.PI * 2,
        state: 'peck', // 'peck' | 'fly'
        flightT: 0,
        targetX: x, targetZ: z,
        baseY: y,
      });
    }
  }

  const pBodyGeo = doveGeometry(doveBuffer), pWingGeo = flightFeathers();
  const pCount = pigeons.length;
  // Feed, unfold, cos(yaw), sin(yaw). Displacements use the bird's own
  // coordinates. Scaling positionLocal itself scales the whole translation.
  const pose = new THREE.InstancedBufferAttribute(new Float32Array(pCount*4),4);
  const beat = new THREE.InstancedBufferAttribute(new Float32Array(pCount),1);
  const state = instancedBufferAttribute(pose);
  const displace = v => positionLocal.add(vec3(
    v.x.mul(state.z).add(v.z.mul(state.w)),v.y,v.z.mul(state.z).sub(v.x.mul(state.w))));
  const pBodyMat = new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.8});
  pBodyMat.name = 'athens-fauna:pigeon-body';
  pBodyMat.positionNode = displace(attribute('feed','vec3').mul(state.x)
    .add(attribute('flight','vec3').mul(state.y)));
  const pWingMat = new THREE.MeshStandardNodeMaterial({
    vertexColors:true,roughness:.84,side:THREE.DoubleSide
  });
  pWingMat.name = 'athens-fauna:pigeon-wings-tsl';
  const p = positionGeometry;
  const radius = abs(p.x);
  const phase = instancedBufferAttribute(beat);
  const a = sin(phase.sub(smoothstep(.08,.31,radius).mul(.91))).mul(.96).add(.21);
  const spread = state.y;
  const extended = vec3(p.x.mul(cos(a)),p.y.add(radius.mul(sin(a))),p.z);
  const furled = vec3(0,.108,0);
  pWingMat.positionNode = displace(mix(furled,extended,spread).sub(p));

  const pBodyIM = new THREE.InstancedMesh(pBodyGeo, pBodyMat, pCount);
  pBodyIM.name = 'athens-fauna:reactive-pigeons-body';
  pBodyIM.userData.streetDetailMaxDist = 110;
  pBodyIM.castShadow = true;
  pBodyIM.receiveShadow = true;
  pBodyIM.frustumCulled = false;

  const pWingIM = new THREE.InstancedMesh(pWingGeo, pWingMat, pCount);
  pWingIM.name = 'athens-fauna:reactive-pigeons-wings';
  pWingIM.userData.streetDetailMaxDist = 110;
  pWingIM.castShadow = true;
  pWingIM.receiveShadow = true;
  pWingIM.frustumCulled = false;
  // Share instanceMatrix by reference so bodies & wings move in 100% lockstep!
  pWingIM.instanceMatrix = pBodyIM.instanceMatrix;

  const pCol = new THREE.Color();
  const pPalette = [0xf3f6fa, 0xc7cdd9, 0xf1dccb, 0xb8bfca, 0xfff9eb];
  for (let i = 0; i < pCount; i++) {
    pCol.setHex(pPalette[i % pPalette.length]);
    pBodyIM.setColorAt(i, pCol);
    pWingIM.setColorAt(i, pCol);
  }
  if (pBodyIM.instanceColor) pBodyIM.instanceColor.needsUpdate = true;
  if (pWingIM.instanceColor) pWingIM.instanceColor.needsUpdate = true;

  group.add(pBodyIM, pWingIM);

  const dummy = new THREE.Object3D();

  const update = (t, dt, playerWorldPos = null, isWalkActive = false) => {
    const stepDt = Math.min(Math.max(dt, 0), 0.08);
    const hasPlayer = Boolean(playerWorldPos);
    const px = hasPlayer ? playerWorldPos.x : 1e9;
    const pz = hasPlayer ? playerWorldPos.z : 1e9;

    // 1. Advance rolling wooden ox-carts with rotating wheels & automatic player-braking
    for (let i = 0; i < activeCarts.length; i++) {
      const c = activeCarts[i];
      const p0 = sampleRoadAt(c.pre, c.u);
      const fwdX = p0.tx * c.dir;
      const fwdZ = p0.tz * c.dir;
      const wx = p0.x - p0.tz * c.lane;
      const wz = p0.z + p0.tx * c.lane;

      // Brake smoothly if the walking player steps within 6.8m ahead of the ox-cart!
      let targetSpeed = c.baseSpeed;
      if (isWalkActive && hasPlayer) {
        const dxP = px - wx;
        const dzP = pz - wz;
        const dP = Math.hypot(dxP, dzP);
        if (dP < 7.2) {
          const aheadDot = (dxP * fwdX + dzP * fwdZ) / Math.max(dP, 0.01);
          if (aheadDot > 0.15 || dP < 3.6) {
            targetSpeed = 0.0;
          }
        }
      }
      c.curSpeed += (targetSpeed - c.curSpeed) * Math.min(1, stepDt * 3.5);

      if (stepDt > 0 && c.curSpeed > 0.005) {
        c.u += (c.curSpeed * stepDt * c.dir) / Math.max(10, c.pre.total);
        if (c.u > 0.94) { c.u = 0.94; c.dir = -1; }
        else if (c.u < 0.06) { c.u = 0.06; c.dir = 1; }
        c.wheelRot += (c.curSpeed * stepDt) / 0.56;
      }

      const p = sampleRoadAt(c.pre, c.u);
      const x = p.x - p.tz * c.lane;
      const z = p.z + p.tx * c.lane;
      const y = groundY(x, z);
      const yAhead = groundY(x + p.tx * c.dir * 2.2, z + p.tz * c.dir * 2.2);
      const pitch = -Math.atan2(yAhead - y, 2.2) * 0.72;
      const yaw = Math.atan2(p.tx * c.dir, p.tz * c.dir);
      const cobbleBounce = Math.sin(c.wheelRot * 4.0 + c.phase) * 0.012 * (c.curSpeed / Math.max(0.1, c.baseSpeed));

      c.root.position.set(x, y + cobbleBounce, z);
      c.root.rotation.set(pitch, yaw, 0);
      c.wheelL.rotation.x = c.wheelRot;
      c.wheelR.rotation.x = c.wheelRot;
      c.oxMesh.position.y = Math.abs(Math.sin(t * 3.6 + c.phase)) * 0.025 * (c.curSpeed / Math.max(0.1, c.baseSpeed));
    }

    // 2. Update 48 reactive pecking / startling-to-flight Mediterranean pigeons
    for(let i=0;i<pCount;i++){
      const pg=pigeons[i];
      const dx=pg.x-px, dz=pg.z-pz;
      if(pg.state==='peck' && isWalkActive && hasPlayer && dx*dx+dz*dz<4.8**2){
        pg.state='fly';
        pg.flightT=0;
        pg.fromX=pg.x; pg.fromZ=pg.z;
        const angle=Math.atan2(dz,dx)+Math.sin(pg.phase*7.3)*.65;
        const distance=9+(pg.phase%1)*6;
        pg.targetX=pg.homeX+Math.cos(angle)*distance;
        pg.targetZ=pg.homeZ+Math.sin(angle)*distance;
        pg.yaw=Math.atan2(pg.targetX-pg.fromX,pg.targetZ-pg.fromZ);
        pg.landY=groundY(pg.targetX,pg.targetZ);
      }
      let feed=0,spread=0,yaw=pg.yaw;
      if(pg.state==='fly'){
        pg.flightT+=stepDt;
        const f=Math.min(1,pg.flightT/2.6);
        const travel=glide(f);
        pg.x=THREE.MathUtils.lerp(pg.fromX,pg.targetX,travel);
        pg.z=THREE.MathUtils.lerp(pg.fromZ,pg.targetZ,travel);
        pg.y=THREE.MathUtils.lerp(pg.baseY,pg.landY,travel)+Math.sin(f*Math.PI)*(3.1+pg.phase%1.85);
        spread=THREE.MathUtils.smoothstep(f,0,.064)*(1-THREE.MathUtils.smoothstep(f,.928,1));
        if(f===1){pg.baseY=pg.landY;pg.state='peck';}
      }else{
        const feeding=Math.sin(t*1.57+pg.phase)>-.32;
        feed=feeding?THREE.MathUtils.smoothstep(Math.sin(t*5.4+pg.phase*5),-.53,.88):0;
        yaw+=.24*Math.sin(t*.83+pg.phase)*(1-feed);
        pg.y=pg.baseY;
      }
      pose.setXYZW(i,feed,spread,Math.cos(yaw),Math.sin(yaw));
      beat.setX(i,pg.flightT*36+pg.phase);
      dummy.position.set(pg.x,pg.y,pg.z);
      dummy.rotation.set(0,yaw,0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pBodyIM.setMatrixAt(i,dummy.matrix);
    }
    pBodyIM.instanceMatrix.needsUpdate=true;
    pose.needsUpdate=true;
    beat.needsUpdate=true;
  };

  // Reusable dynamic OBB array for live rolling ox-cart collision (zero per-frame allocations!)
  const dynamicColliders = activeCarts.map((_, i) => ({
    kind: 'obb',
    cx: 0, cz: 0,
    halfW: 0.94, halfD: 2.45,
    cosR: 1, sinR: 0,
    minY: 0, maxY: 2.4,
    tag: `traffic:ox-cart-${i}`,
    blocksCamera: false,
    _stamp: 0,
  }));
  const getDynamicColliders = () => {
    for (let i = 0; i < activeCarts.length; i++) {
      const c = activeCarts[i];
      const o = dynamicColliders[i];
      const rotY = c.root.rotation.y;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      // Center spans cart bed + draft ox ahead (+1.15m forward along cart +Z)
      o.cx = c.root.position.x + sinR * 1.15;
      o.cz = c.root.position.z + cosR * 1.15;
      o.cosR = cosR;
      o.sinR = sinR;
      o.minY = c.root.position.y - 0.3;
      o.maxY = c.root.position.y + 2.3;
    }
    return dynamicColliders;
  };

  // Run 1 initial pose placement so carts & pigeons sit cleanly grounded on frame 0
  update(0, 0, null, false);

  return { group, update, getDynamicColliders, cartCount: activeCarts.length, pigeonCount: pCount };
}
