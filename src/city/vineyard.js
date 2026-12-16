// The two tilled plots outside the Dipylon. Each plant owns its shoots and
// fruit, but all vines share the same four batches before spatial culling.
import * as T from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {heightAt} from '../world/athens_heightfield.js';
import {terrainSurface} from '../world/ground-dressing.js';

const up = new T.Vector3(0, 1, 0);
const tau = Math.PI * 2;

let leafTexture;
export function grapeLeafMap() {
  if(leafTexture)return leafTexture;
  // Five toothed lobes, a short petiole and pale primary and secondary ribs.
  // An actual alpha map keeps the WebGL, WebGPU and sun silhouettes alike.
  const size = 192, pixels = new Uint8Array(4 * size * size);
  const lobes = [0, .87, -.87, 1.84, -1.84].map(angle => ({
    c: Math.cos(angle), s: Math.sin(angle),
    length: Math.abs(angle) > 1 ? .64 : angle ? .91 : 1.16,
  }));
  const sprigs = [[.22,1.34,.48],[-.92,.97,.51],[1.07,.76,.48],[-1.29,.39,.37]]
    .map(([a,h,r]) => ({c:Math.cos(a), s:Math.sin(a), h, r}));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2;
    let field = -1, rib = 0, light = 0;
    for (const sprig of sprigs) {
      const l = (u*sprig.c-(v-sprig.h)*sprig.s)/sprig.r;
      const h = (u*sprig.s+(v-sprig.h)*sprig.c)/sprig.r;
      if (Math.abs(l)>1.2 || h<-.59 || h>1.18) continue;
      for (const {c,s,length} of lobes) {
        const t = (l*s + h*c) / length, w = Math.abs(l*c - h*s) / length;
        if (t < -.06 || t > 1 || w > .55) continue;
        const veins = 6.2 * (t - w*.69);
        const tooth = .026 * Math.sin(tau * veins);
        const width = .46 * Math.sqrt(Math.max(0, 1-((t-.47)/.53)**2)) * (1.06-.68*t);
        if (width + tooth - w > field) {
          field = width + tooth - w;
          light = 171 + 34*t + 13*Math.cos(tau * veins) + 14*Math.sin(48*l+27*h) + 12*sprig.h;
          rib = w < .021*(1-t) || Math.abs(veins-Math.round(veins)) < .037 ? 40 : 0;
        }
      }
    }
    const stem = Math.abs(u) < .013 && v < 1.35;
    const k = (x+y*size)*4, value = stem ? 191 : field > 0 ? light : 194;
    pixels[k] = Math.min(255, value + rib);
    pixels[k+1] = Math.min(255, value + rib*.7);
    pixels[k+2] = value*.91;
    pixels[k+3] = field > 0 || stem ? 255 : 0;
  }
  const map = new T.DataTexture(pixels, size, size);
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  leafTexture=map;
  return map;
}

function contactPatch() {
  // A small, soft patch of darker earth under the woody crown. Let real
  // sun shadows describe the larger silhouette and its time of day.
  const geometry = new T.CircleGeometry(.5, 8).rotateX(-Math.PI/2);
  const pos = geometry.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const d = Math.hypot(pos.getX(i), pos.getZ(i));
    colors.push(1, 1, 1, Math.max(0, 1-d*2)**2);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  return geometry;
}

function vineyardSoil(roads) {
  // The tilled patches and meadow are draped on coarser grids than the
  // terrain. Use the top triangle in the actual planting position.
  const terrain = roads?.parent?.getObjectByName('terrain-core-2400m-0');
  const ground = terrainSurface(terrain?.geometry.attributes.position, heightAt);
  const patches = ['outer-meadow-patch', 'vineyard-loam-main', 'vineyard-loam-west']
    .map(name => roads?.getObjectByName('kerameikos-'+name)).filter(Boolean);
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
  return (x,z) => {
    const y = ground(x,z);
    ray.ray.origin.set(x, 500, z);
    const hit = ray.intersectObjects(patches, false)[0];
    if (hit && hit.point.y >= y) return {point: hit.point, normal: hit.face.normal};
    return {point: new T.Vector3(x,y,z), normal: up};
  };
}

function plantingRows() {
  const rng = new RNG(406901);
  const rows = [];
  for (let row = 0; row < 16; row++) {
    const west = row >= 12, n = row % 12;
    const start = west ? -808 : -681 + 2*Math.sin(n*.82);
    const end = west ? -781 : -610 - rng.range(0,8);
    const line = [];
    for (let x = start + rng.range(0,3); x < end; x += rng.range(2.18,3.14)) {
      const bend = Math.sin(.091*x + n*.39) * 1.08 + rng.range(-.22,.22);
      const z = west ? -826-n*5.2-(x+798)*.13+bend : -840-n*3.2-(x+670)*.354+bend;
      // Leave the stone enclosure, farm courtyard, terrace edges and a
      // curving cross-path unplanted. Gaps also interrupt the pole runs.
      if (!west && (z < -891.5 || z > -838 ||
          Math.hypot(x+666,z+848) < 8.4 || Math.hypot(x+650,z+842) < 11.8 ||
          Math.abs(x+638+(z+863)*.31) < 1.65)) continue;
      line.push({x,z});
    }
    rows.push(line);
  }
  return rows;
}

export function buildVineyard(roads) {
  const rng = new RNG(406915), litter = new RNG(406937), soil = vineyardSoil(roads);
  const result = new T.Group();
  result.name = 'Kerameikos:vineyards';
  const canes = [], leaves = [], fruit = [], contacts = [];
  const dummy = new T.Object3D();
  function add(batch, pigment) {
    dummy.updateMatrix();
    batch.push({matrix: dummy.matrix.clone(), color: pigment});
  }
  function cane(a, b, radius, tint) {
    const dir = new T.Vector3().subVectors(b, a);
    dummy.position.lerpVectors(a, b, .5);
    dummy.scale.set(radius, dir.length()+radius*.45, radius);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    add(canes, new T.Color(tint).multiplyScalar(rng.range(.78,1.13)));
  }

  function bunch(p) {
    const ripe = rng.random();
    const shade = new T.Color(0x392337).lerp(new T.Color(0x685067), ripe*.71);
    if (ripe < .12) shade.set(0x89934a);
    const stalk = p.clone().add(new T.Vector3(.018,-.087,.028));
    cane(p, stalk, .005, 0x78622f);
    const offset = rng.random()*tau, size = rng.range(.016,.022);
    for (let i = 0; i < 7; i++) {
      const ring = Math.floor(i/3);
      const angle = offset + tau * (i/3 + ring/6);
      const r = size * (.8-.12*ring) * (ring < 2 ? 1 : 0);
      dummy.position.set(stalk.x + r*Math.cos(angle), stalk.y - size*(1.32*ring+.09*(i%3)), stalk.z + r*Math.sin(angle));
      dummy.rotation.set(0, angle, .18);
      dummy.scale.set(size, 1.16*size, size);
      add(fruit, shade.clone().multiplyScalar(rng.range(.79,1.19)));
    }
  }

  for (const line of plantingRows()) {
    let previous = null;
    const rowTint = rng.random(), yaw = line[0].x < -750 ? .14 : .34;
    const along = new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const across = new T.Vector3(-along.z,0,along.x);
    for (const {x,z} of line) {
      const {point: base, normal} = soil(x,z);
      const growth = rng.range(.71,1.25) * (rng.chance(.09) ? .63 : 1);
      const pole = base.clone().add(new T.Vector3(rng.range(-.09,.09),rng.range(1.03,1.39),rng.range(-.12,.12)));
      const foot = base.clone().addScaledVector(up,-.19);
      cane(foot, pole.clone().addScaledVector(up,rng.range(.11,.32)), rng.range(.035,.053), 0x886342);
      if (previous && previous.distanceTo(pole) < 3.6 && rng.chance(.86)) {
        cane(previous, pole, rng.range(.019,.03), 0x805935);
      }
      previous = pole;

      // Old stock leans into the stake. Short knuckled arms carry fresh
      // growth to either side, with bunches hanging from the lower nodes.
      dummy.position.copy(base).addScaledVector(up,.009);
      dummy.quaternion.setFromUnitVectors(up,normal);
      dummy.scale.set(rng.range(1.45,2.26),1,rng.range(.82,1.38));
      add(contacts, new T.Color(0x342216));
      // Let a few fallen sprigs curl against the same triangle as the root.
      const loose = litter.chance(.49) ? litter.int(1,3) : 0;
      for (let i = 0; i < loose; i++) {
        const size = litter.range(.16,.34);
        dummy.position.copy(base).addScaledVector(up,.01);
        dummy.quaternion.setFromUnitVectors(up,normal);
        dummy.rotateY(litter.range(0,tau));
        dummy.translateZ(litter.range(.08,.55));
        dummy.rotateX(-Math.PI/2);
        dummy.scale.set(size,size,.04);
        add(leaves,new T.Color(litter.pick([0x85632e,0x69512e,0xb59455,0x726134])));
      }
      const root = foot.clone().addScaledVector(along,rng.range(.14,.33));
      const knee = base.clone().addScaledVector(along,rng.range(.11,.29)).addScaledVector(up,.39);
      const fork = base.clone().lerp(pole,rng.range(.57,.77));
      cane(root, knee, .067, 0x523821);
      cane(knee, fork, .049, 0x47301e);
      const shade = new T.Color(0x42592a).lerp(new T.Color(0x768234),.42*rowTint + .58*rng.random());
      for (const sign of [-1,1]) {
        const arm = fork.clone().addScaledVector(along,sign*rng.range(.65,1.08)*growth)
          .addScaledVector(up,rng.range(.03,.34)).addScaledVector(across,rng.range(-.26,.26));
        cane(fork, arm, .028, 0x56371f);
        for (let j = 0; j < 3; j++) {
          const start = fork.clone().lerp(arm,(j+rng.range(.55,1))/3);
          const tip = start.clone().addScaledVector(across,rng.range(-.48,.48))
            .addScaledVector(up,rng.range(.22,.76)*growth).addScaledVector(along,sign*rng.range(-.25,.28));
          cane(start,tip,.008,0x68612e);
          if (rng.chance(.081*growth)) bunch(start.clone().lerp(tip,.14));
          const count = Math.round(rng.range(5,10)*growth);
          const phase = rng.random()*tau;
          for (let i = 0; i < count; i++) {
            const t = (i+rng.random())/count;
            const angle = i*2.4 + phase;
            const size = rng.range(.39,.68)*(1-.22*t)*Math.sqrt(growth);
            dummy.position.lerpVectors(start,tip,t);
            dummy.rotation.set(rng.range(.81,2.83),angle,rng.range(-.57,.57),'YXZ');
            dummy.scale.set(size,size,.9*size);
            const tint = rng.chance(.037) ? new T.Color(0xac8038) : shade.clone();
            add(leaves,tint.multiplyScalar((.65+.75*t)*rng.range(.75,1.28)));
          }
        }
      }
    }
  }

  function batch(name, instances, geometry, material, cast = false) {
    const mesh = new T.InstancedMesh(geometry, material, instances.length);
    mesh.name = 'Kerameikos:'+name;
    mesh.castShadow = mesh.userData.castShadow = cast;
    mesh.receiveShadow = true;
    instances.forEach(({matrix,color}, i) => {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color);
    });
    if (material.transparent) mesh.renderOrder = 2;
    result.add(mesh);
  }
  const timber = new T.CylinderGeometry(.73,1,1,5,1,true);
  // Seal just the exposed cut end. The butt is sunk in soil or another cane.
  const index = Array.from(timber.index.array);
  timber.setIndex([...index,0,1,2,0,2,3,0,3,4]);
  batch('canes',canes,timber,new T.MeshStandardNodeMaterial({name:'vine-timber',roughness:.91}),true);
  const blade = new T.PlaneGeometry(1,1,2,1).translate(0,.5,0);
  const pos = blade.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i,Math.abs(pos.getX(i))*.23 - .13*pos.getY(i));
  blade.computeVertexNormals();
  batch('vine-leaves',leaves,blade,new T.MeshStandardNodeMaterial({
    name:'grape-leaf',map:grapeLeafMap(),alphaTest:.35,side:T.DoubleSide,roughness:.87,
  }),true);
  const berry = new T.IcosahedronGeometry(1);
  berry.setAttribute('normal',berry.attributes.position.clone());
  batch('grapes',fruit,berry,new T.MeshStandardNodeMaterial({roughness:.67}));
  batch('vine-roots',contacts,contactPatch(),new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,opacity:.68,
  }));

  return result;
}
