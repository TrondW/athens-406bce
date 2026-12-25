// Living Traffic & Reactive Wildlife for Golden Age Athens (Summer 406 BCE):
//   1. 6 Rolling Wooden Attic Supply Carts & Tethered Pack Oxen cruising arterial roads
//      with independent wheel rotation, crossfall and braking for pedestrians.
//   2. 48 Reactive Mediterranean Pigeons / Rock Doves pecking across Agora, Tripods & Acropolis
//      that startle into flapping flight and scatter away when the walking player approaches!
import {patient} from '../core/in-steps.js';
import {declareRole} from '../core/roles.js';
import {declareFinish} from '../materials/finish.js';
import * as THREE from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  vec3, positionLocal, positionGeometry, instancedBufferAttribute, attribute, sin, cos, abs, smoothstep, mix,
} from 'three/tsl';
import { doveAnimation, doveGeometry, flightFeathers, glide } from './flock.js';
import {cartPath,advanceCart,cartPose,seatMovingCart,tireRadius} from './cart-motion.js';
import {fitOxLegs,oxStride} from './ox-stride.js';
import {minded} from './lens.js';
import {haltsCart} from '../city/gate-leaves.js';
import {shortCoat,wetEye} from './hair-coat.js';
import {level} from './soften.js';
import { CART_ROUTES, HALF_TRACK } from '../city/cart-routes.js';
import { tiedSack } from '../city/flower-dressing.js';
import { handledAmphora } from '../city/market-frames.js';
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

/** Build reusable 8-spoke wooden Attic cart wheel geometry (radius = 0.56m, centered at origin, axle along X). */
function buildSpokedWheelGeometry(radius = 0.56) {
  const parts = [];
  // Outer wooden rim & iron tire band
  parts.push(normGeo(new THREE.TorusGeometry(radius, 0.048, 7, 32).rotateY(Math.PI * 0.5)));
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
  // Three rear boards fitted between the side rails. Upright cleats
  // bear on the deck and pin each board just inside its end grain.
  const gate=new MeshBuilder(),tones=[.87,1.13,.98];
  for(let row=0;row<3;row++){
    const y=.745+row*.144;
    boxC(gate,0,y,-1.107,1.347,.130,.048,.006,[tones[row],0,0]);
    for(const x of [-.593,.593]){
      gate.push().translate(x,y,-1.085).rotateX(-Math.PI/2);
      lathe(gate,[[.011,0,.38],[.013,.086,.38],[.017,.089,.55],[.014,.095,.71]],
        8,{capTop:true,aux:[.67,0,0]});
      gate.pop();
    }
  }
  for(const x of [-.593,.593])boxC(gate,x,.90,-1.149,.085,.44,.038,.005,[.65,0,0]);
  const trim=gate.geometry().toNonIndexed();
  const start=parts.reduce((n,g)=>n+g.attributes.position.count,0);
  parts.push(normGeo(trim));
  // Forward drafting shafts + wooden ox yoke bar
  // Rise from the deck at z=1 to the mortises on the yoke at z=2.95.
  for(const side of [-1,1])box(.08,.08,2.15,.44*side,.886,2.05,-.205);
  box(1.18, 0.11, 0.11,  0.00, 1.08, 2.95);
  const body=mergeGeometries(parts,false);
  const color=new Float32Array(body.attributes.position.count*3).fill(1);
  const {aux}=trim.attributes;
  for(let i=0;i<aux.count;i++){
    const tone=aux.getX(i)+.21*aux.getY(i);
    color.fill(tone,3*(i+start),3*(i+start+1));
  }
  body.setAttribute('color',new THREE.BufferAttribute(color,3));
  return body;
}

// Bed is 1.48 × 2.35 m. Keep the shoulders of the three tied sacks
// behind the two jars, inside the rail posts and clear of the shafts.
function buildCartCargoGeometry() {
  const bed=.68;
  const sack=tiedSack(true);
  const bundles=[
    sack.clone().scale(1.03,1.09,1.16).rotateY(.16).translate(-.322,bed,-.713),
    sack.clone().scale(.98,.94,1.08).rotateY(2.76).translate(.327,bed,-.672),
    sack.scale(1.38,1.21,1.03).rotateY(-.084).translate(.003,bed,-.014),
  ];
  const clay=[];
  const vessel=handledAmphora();
  for(const side of [-1,1]){
    const x=side*.31,z=.604,scale=side<0?.89:.923;
    const jar=vessel.clone();
    const {position}=jar.attributes,tints=[];
    for(let i=0;i<position.count;i++){
      const y=position.getY(i);
      // Fire-darkened foot and lip, dust collected under the belly.
      const shade=y<.035?.46:y<.22?.68:y>.896?.67:1;
      tints.push(shade,shade*(side<0?1.09:.96),shade*(side<0?1.14:.87));
    }
    jar.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
    const plug=new THREE.CylinderGeometry(.083,.067,.083,14).translate(0,.921,0);
    const tan=new Float32Array(plug.attributes.position.count*3);
    for(let i=0;i<tan.length;i+=3)tan.set([.36,.57,.76],i);
    plug.setAttribute('color',new THREE.Float32BufferAttribute(tan,3));
    clay.push(mergeGeometries([jar,plug]).scale(scale,scale,scale).translate(x,bed,z));
    // Pass a tie through the outer handle and take a turn under
    // the top rail. Keep each descending strand off the jar shoulder.
    const h=bed+.748*scale,eye=.31+.168*scale;
    const knots=[
      [eye,h,0],[eye+.018,h,.03],[eye+.043,h-.018,.042],
      [.642,1.05,.045],[.660,.991,.042],[.688,.989,.036],[.729,.989,.021],
      [.748,1.000,.011],[.746,1.088,-.019],[.739,1.112,-.027],
      [.699,1.153,-.033],[.515,h-.053,-.054],[eye+.041,h-.02,-.044],[eye+.018,h,-.03],
    ].map(([u,y,v])=>new THREE.Vector3(side*u,y,z+v));
    const tie=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(knots,true),36,.011,5,true);
    const fiber=new Float32Array(tie.attributes.position.count*3);
    for(let i=0;i<fiber.length;i+=3)fiber.set([.5,.39,.28],i);
    tie.setAttribute('color',new THREE.Float32BufferAttribute(fiber,3));
    bundles.push(tie);
  }
  return {cloth:mergeGeometries(bundles),pottery:mergeGeometries(clay)};
}

// A board across the side rails for the driver, and one slung on thongs
// under the shafts for his feet. The sole of a sitter's foot is .43 below his seat.
export const driverSeat={foot:.705,seat:1.135,z:1.04};
function buildDriverSeat(){
  const m=new MeshBuilder(),{foot,seat}=driverSeat;
  boxC(m,0,seat-.020,.98,1.47,.04,.30,.006,[1.06,0,0]);
  boxC(m,0,foot-.015,1.36,1.02,.03,.24,.005,[.90,0,0]);
  for(const x of [-.44,.44])for(const z of [1.30,1.42])boxC(m,x,foot+.043,z,.098,.150,.016,.003,[.34,0,0]);
  const g=m.geometry().toNonIndexed(),out=normGeo(g),{aux}=g.attributes,color=new Float32Array(aux.count*3);
  for(let i=0;i<aux.count;i++)color.fill(aux.getX(i),3*i,3*i+3);
  out.setAttribute('color',new THREE.BufferAttribute(color,3));
  return out;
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
  declareRole(group,{fires:'apart'});
  const groundY=walkableHeightAt||heightAt;

  // -------------------------------------------------------------------------
  // 1. 6 Rolling 406 BCE Wooden Supply Ox-Carts on Major Arterial Roads
  // -------------------------------------------------------------------------
  const timberMat = marbleMaterial({ variant: 'timber', tint: 0x7b5636 });
  const sackMat = new THREE.MeshStandardNodeMaterial({color:0xbda886,vertexColors:true,roughness:.94});
  sackMat.name='athens-traffic:burlap';
  declareFinish(sackMat,{kind:'cloth'});
  const clayMat = new THREE.MeshStandardNodeMaterial({color:0xb7643d,vertexColors:true,roughness:.72});
  clayMat.name='athens-traffic:pottery';
  declareFinish(clayMat,{kind:'pottery'});
  const oxMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b472d, roughness: 0.88, metalness: 0.0 });
  oxMat.name = 'athens-traffic:draft-ox';

  const bodyMat = marbleMaterial({variant:'timber',tint:0x7b5636,vertexColors:true});
  const bodyGeo = buildCartBodyGeometry();
  const cargoGeo = buildCartCargoGeometry();
  const seatGeo = buildDriverSeat();
  const oxGeo = buildDraftOxGeometry().translate(0,0,-2.72);
  const fallbackSoles=fitOxLegs(oxGeo);
  const wheelGeo = buildSpokedWheelGeometry(0.56);

  // Swap primitive draft ox with the real sculpted PBR `/external_assets/pbr/models/animals/ox_draft.glb`
  // once loaded (already cached in browser memory by `athens_living_props.js` -> near-instant & zero extra VRAM!)
  const trafficGltfLoader = patient(new GLTFLoader());
  const swapCartToSculptedOx = (cart,template,soleMap) => {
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
    cart.stride=null;
    oxClone.traverse(mesh=>{
      const soles=soleMap.get(mesh.geometry);
      if(soles)cart.stride=oxStride(mesh,soles,groundY,cart.phase,oxClone.scale.x);
    });
    cart.stride?.(cart.root,cart.curSpeed);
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
      const soleMap=new Map();
      inner.traverse((o) => {
        if (o.isMesh) {
          const soles=fitOxLegs(o.geometry);
          if(soles){
            o.updateMorphTargets();
            soleMap.set(o.geometry,soles.map(p=>p.add(inner.position)));
          }
          o.castShadow = true;
          o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            if (m.roughness !== undefined) m.roughness = Math.max(0.72, m.roughness);
            if (m.metalness !== undefined) m.metalness = 0.0;
            if (/lid/.test(m.name)) o.visible = false; // painted on the ball
            else if (/eye/.test(m.name)) { level(o.geometry); wetEye(m, 'horse', '.16,.08,.045'); }
            else shortCoat(m);
          }
        }
      });
      root.add(inner);
      for (const c of activeCarts) swapCartToSculptedOx(c,root,soleMap);
    },
    undefined,
    () => {}
  );

  const activeCarts = [];
  for (let i = 0; i < CART_ROUTES.length; i++) {
    const cfg = CART_ROUTES[i];
    const road = ANCIENT_ROADS.find((r) => r.id === cfg.roadId);
    if (!road) continue;
    const pre=cartPath(road);

    const cartRoot = new THREE.Group();
    cartRoot.name = `athens-traffic:ox-cart-${i}`;
    cartRoot.userData.streetDetailMaxDist = 210;

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    cartRoot.add(bodyMesh);

    const cargoMesh = new THREE.Mesh(cargoGeo.cloth,sackMat);
    cargoMesh.name='athens-traffic:tied-sacks';
    cargoMesh.castShadow = true;
    cargoMesh.receiveShadow = true;
    cartRoot.add(cargoMesh);

    const oxMesh = new THREE.Mesh(oxGeo, oxMat);
    oxMesh.position.z=2.72;
    oxMesh.castShadow = true;
    oxMesh.receiveShadow = true;
    cartRoot.add(oxMesh);

    const wheelL = new THREE.Mesh(wheelGeo, timberMat);
    wheelL.position.set(-HALF_TRACK, 0.56, 0.05);
    wheelL.castShadow = wheelL.userData.castShadow = true;
    cartRoot.add(wheelL);

    const wheelR = new THREE.Mesh(wheelGeo, timberMat);
    wheelR.position.set(HALF_TRACK, 0.56, 0.05);
    wheelR.castShadow = wheelR.userData.castShadow = true;
    cartRoot.add(wheelR);

    const amphorae = new THREE.Mesh(cargoGeo.pottery,clayMat);
    amphorae.name='athens-traffic:amphorae';
    amphorae.castShadow=amphorae.receiveShadow=true;
    cartRoot.add(amphorae);

    const seat = new THREE.Mesh(seatGeo, bodyMat);
    seat.name='athens-traffic:driver-seat';
    seat.castShadow=seat.receiveShadow=true;
    cartRoot.add(seat);

    for (const part of cartRoot.children) declareRole(part, { moves: 'cart' });
    group.add(cartRoot);
    activeCarts.push({
      root: cartRoot,
      wheelL,
      wheelR,
      oxMesh,
      driver:{x:0,y:0,z:0,yaw:0},
      pre,
      u: cfg.u0,
      turn:0,
      dir: cfg.dir,
      baseSpeed: cfg.speed,
      curSpeed: cfg.speed,
      lane: cfg.lane,
      previous:[new THREE.Vector3(),new THREE.Vector3()],
      previousForward:new THREE.Vector3(),
      phase:i/CART_ROUTES.length,
      stride:oxStride(oxMesh,fallbackSoles,groundY,i/CART_ROUTES.length,1),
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
  declareRole(pBodyIM,{moves:'doves'});
  pBodyIM.userData.streetDetailMaxDist = 110;
  pBodyIM.castShadow = true;
  pBodyIM.receiveShadow = true;
  pBodyIM.frustumCulled = false;

  const pWingIM = new THREE.InstancedMesh(pWingGeo, pWingMat, pCount);
  pWingIM.name = 'athens-fauna:reactive-pigeons-wings';
  declareRole(pWingIM,{moves:'doves'});
  pWingIM.userData.streetDetailMaxDist = 110;
  pWingIM.castShadow = true;
  pWingIM.receiveShadow = true;
  pWingIM.frustumCulled = false;
  // Keep the simulation in bird order even when the GL eye and reflection
  // draw different subsets. WebGPU uses the shared source buffers directly.
  const transforms = pBodyIM.instanceMatrix;
  pWingIM.instanceMatrix = transforms;
  doveAnimation.set(pBodyIM,{transforms,pose});
  doveAnimation.set(pWingIM,{transforms,pose,beat});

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

  const dummy = new THREE.Object3D(),rim=new THREE.Vector3();
  const ahead=new THREE.Vector3(),tangent=new THREE.Vector3(),delta=new THREE.Vector3();

  const update = (t, dt, playerWorldPos = null, isWalkActive = false) => {
    const stepDt = Math.min(Math.max(dt, 0), 0.08);
    const hasPlayer = Boolean(playerWorldPos);
    const px = hasPlayer ? playerWorldPos.x : 1e9;
    const pz = hasPlayer ? playerWorldPos.z : 1e9;

    // 1. Advance rolling wooden ox-carts with rotating wheels & automatic player-braking
    for (let i = 0; i < activeCarts.length; i++) {
      const c = activeCarts[i];
      const {x:wx,z:wz,tx:fwdX,tz:fwdZ}=cartPose(c);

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
      // A talk has the picture to itself: halt before it.
      const halt=minded(c,{x:wx,z:wz,tx:fwdX,tz:fwdZ});if(halt||haltsCart(wx,wz,fwdX,fwdZ))targetSpeed=0;
      c.curSpeed += (targetSpeed - c.curSpeed) * Math.min(1, stepDt * (halt?7:3.5));

      if (stepDt > 0 && c.curSpeed > 0.005) {
        advanceCart(c,c.curSpeed*stepDt);
      }

      const {x,z,tx,tz}=cartPose(c);
      seatMovingCart(c.root,x,z,tx,tz,groundY);
      // Roll by the signed distance each band would slip if it stayed
      // locked to the shafts. Measuring at the rim includes the change in
      // pitch, while projecting onto the mean heading rejects lateral drag.
      ahead.set(0,0,1).applyQuaternion(c.root.quaternion);
      tangent.addVectors(ahead,c.previousForward).normalize();
      for(let k=0;k<2;k++){
        const wheel=k?c.wheelR:c.wheelL,prev=c.previous[k];
        rim.copy(wheel.position);
        rim.y-=tireRadius;
        rim.applyQuaternion(c.root.quaternion).add(c.root.position);
        if(stepDt)wheel.rotation.x+=delta.subVectors(rim,prev).dot(tangent)/tireRadius;
        prev.copy(rim);
      }
      c.previousForward.copy(ahead);
      // Where the driver's feet stand; folk-city.js seats a townsman there.
      rim.set(0,driverSeat.foot,driverSeat.z).applyQuaternion(c.root.quaternion).add(c.root.position);
      c.driver.x=rim.x;c.driver.y=rim.y;c.driver.z=rim.z;c.driver.yaw=Math.atan2(ahead.x,ahead.z);
      if(c.stride)c.phase=c.stride(c.root,c.curSpeed);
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
      dummy.matrix.toArray(transforms.array,16*i);
    }
    transforms.needsUpdate=true;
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

  return { group, update, getDynamicColliders, drivers: activeCarts.map((c) => c.driver), cartCount: activeCarts.length, pigeonCount: pCount };
}
