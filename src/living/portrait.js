import {trialGait,soleOffset} from './gait.js';
// Fit the animation to the *exported* landmarks. The mesh origin is the centre
// of the bounding box (including the staff, pitcher etc.), not the spine.
import { Triangle, Vector3, Float32BufferAttribute, MathUtils } from 'three/webgpu';

import { beardMask, facialHair } from './groom.js';
import { tailor } from './drape.js';
import { readCut, fitCut } from './copyist.js';
import { addLocks } from './locks.js';
import { copyistRoll,fitGrip } from './papyrus.js';
import { fittedPitcher } from './pitcher.js';

const smooth = MathUtils.smoothstep;
const bell = x => Math.exp(-x * x);

// Height of the closed lip seam relative to the eyes, in metres. Fitted
// across the centre and both sides of the turned, smiling portrait. The
// broader cheek and beard masks below stay in the original scan space.
const lipSeams={
  hero_sophocles:-.068,hero_demosthenes:-.0665,hero_philosopher:-.069,
  hero_elder_staff:-.069,hero_woman_chiton:-.061,hero_woman_hebe:-.0585,
  hero_woman_veil:-.063,hero_woman_weaver:-.0625,
};

export function readVisibility(buffer) {
  const data = new DataView(buffer), result = new Map();
  for (let p = 0; p < buffer.byteLength;) {
    const hash = data.getUint32(p, true), size = data.getUint32(p + 4, true);
    result.set(hash, new Uint8Array(buffer, p + 8, size));
    p += size + 8;
  }
  return result;
}

export function crc32(position) {
  const a = position.array;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let crc = -1;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (~crc) >>> 0;
}

function fitEyes(eyes) {
  const center = new Vector3(), point = new Vector3(), side = new Vector3();
  for (let i = 0; i < eyes.count; i++) center.add(point.fromBufferAttribute(eyes, i));
  center.divideScalar(eyes.count);
  for (let i = 0; i < eyes.count; i++) {
    point.fromBufferAttribute(eyes, i).sub(center);
    side.addScaledVector(point, Math.sign(point.x));
  }
  side.divideScalar(eyes.count);
  const spacing = side.length();
  if (spacing < 0.021 || spacing > 0.038) return null;
  side.normalize();
  const front = new Vector3(-side.z, 0, side.x).normalize();
  const up = new Vector3().crossVectors(front, side);
  return { center, side, front, up, spacing };
}

// Both corneas use the same UV island. Recover each point and surface
// normal in the scanned pose after centring the actor on their sandals.
export function corneaSamples(geometry,u,v) {
  const {attributes:{position,normal,uv},index}=geometry;
  if (!uv || !normal) return [];
  const point=new Vector3(u,v,0), tri=new Triangle(), weights=new Vector3();
  const tmp=new Vector3(), hits=[];
  for (let i=0; i<(index?.count??position.count); i+=3) {
    const a=index?.getX(i)??i,b=index?.getX(i+1)??i+1,c=index?.getX(i+2)??i+2;
    tri.a.set(uv.getX(a),uv.getY(a),0);
    tri.b.set(uv.getX(b),uv.getY(b),0);
    tri.c.set(uv.getX(c),uv.getY(c),0);
    if (!tri.getBarycoord(point,weights) || Math.min(weights.x,weights.y,weights.z)<0) continue;
    const origin=new Vector3(),direction=new Vector3();
    for (const [j,w] of [[a,weights.x],[b,weights.y],[c,weights.z]]) {
      origin.addScaledVector(tmp.fromBufferAttribute(position,j),w);
      direction.addScaledVector(tmp.fromBufferAttribute(normal,j),w);
    }
    hits.push({origin,direction:direction.normalize()});
  }
  return hits;
}

// The pupils have a common resting turn and often a slight downward tilt.
export function pupilRay(part) {
  const rig=part?.rawMaterial.userData.portrait;
  if (!rig) return null;
  const hits=corneaSamples(part.geometry,.5,.5);
  if (hits.length!==2) return null;
  const origin=hits[0].origin.lerp(hits[1].origin,.5);
  const direction=hits[0].direction.add(hits[1].direction).normalize();
  if (direction.z<=0) return null;
  // Same neck pivot as perform() and acmPose().
  const pivot=new Vector3(...rig.eye).sub(new Vector3(0,.084,.078));
  return {pivot, offset:origin.sub(pivot), direction};
}

// Relax the angular cheek and jaw contours without rounding over the
// eyelids or vermilion border. Shared positions include UV seam vertices.
function softenContour(g,rig) {
  const a=g.attributes.position, ids=g.index.array;
  const groups=new Map(), vertex=[], point=new Vector3();
  for(let i=0;i<a.count;i++){
    point.fromBufferAttribute(a,i).sub(rig.center);
    const y=point.dot(rig.up), x=Math.abs(point.dot(rig.side)), z=point.dot(rig.front);
    if(y<-.147||y>.051||z<-.101)continue;
    const key=[point.x,point.y,point.z].map(v=>Math.round(v*1e5)).join('/');
    if(!groups.has(key))groups.set(key,{indices:[],position:point.clone().add(rig.center),
      weight:smooth(x,.021,.048)*smooth(y,-.145,-.10)*(1-smooth(y,-.035,-.012))*smooth(z,-.098,-.048),
      ring:new Set()});
    vertex[i]=groups.get(key);
    vertex[i].indices.push(i);
  }
  for(let t=0;t<ids.length;t+=3)for(let j=0;j<3;j++){
    const from=vertex[ids[t+j]],to=vertex[ids[t+(j+1)%3]];
    if(!from||!to||from===to)continue;
    from.ring.add(to);
    to.ring.add(from);
  }
  const moving=[...groups.values()].filter(row=>row.weight>0&&row.ring.size>=3);
  for(let pass=0;pass<4;pass++){
    for(const row of moving){
      point.set(0,0,0);
      for(const v of row.ring)point.add(v.position);
      row.next=row.position.clone().lerp(point.divideScalar(row.ring.size),row.weight*.46);
    }
    for(const row of moving)row.position.copy(row.next);
  }
  for(const row of moving)for(const i of row.indices)a.setXYZ(i,row.position.x,row.position.y,row.position.z);
}

export function refinePortrait(parts, url, visibility, hairData, contact, grip) {
  const find = name => parts.find(p => p.slotName === name)?.geometry;
  const skin = find('mat_skin'), eyes = find('mat_eyes'), sole = find('mat_leather');
  if (!skin || !eyes || !sole || url.includes('seated')) return;
  const rig = fitEyes(eyes.attributes.position);
  if (!rig) return;
  const { center, side, front, up, spacing } = rig;
  const woman = url.includes('woman') || url.includes('maiden');
  const isHero = url.includes('/hero_');
  const signature = isHero ? crc32(skin.attributes.position) : null;
  const light = isHero ? visibility?.get(signature) : null;
  const soleCenter = sole.boundingBox.getCenter(new Vector3());
  const point = new Vector3();
  const groom = url.endsWith('hero_demosthenes.glb');
  const myrto = url.endsWith('hero_woman_hebe.glb');
  const carry=myrto?'pitcher':url.endsWith('hero_elder_staff.glb')?'stick':
    url.endsWith('hero_philosopher.glb')?'roll':null;
  const bronze=myrto?parts.find(p=>p.slotName==='mat_prop_bronze'):null;
  let refitted=false;
  if((groom || bronze?.geometry.index) && grip){
    try{fitGrip(skin,grip,signature);refitted=true}
    catch(e){console.warn('Using original grip',e)}
  }
  if (myrto && skin.index) softenContour(skin,rig);
  const cap = find('mat_hair');
  let cut;
  if ((groom || myrto) && hairData && cap?.index) {
    try { cut = readCut(hairData,crc32(cap.attributes.position)); }
    catch (e) { console.warn('Using procedural hair',e); }
  }
  const bearded = Boolean(find('mat_beard'));
  const lip = woman ? -0.055 : -0.067;
  const seam = lipSeams[url.split('/').pop().split('.')[0]] ?? lip;
  const smile = url.includes('hebe') ? 0.0044 : url.includes('demosthenes') ? 0.0042 : 0.0014;
  // Use existing colour channels for contact light, cheek warmth and stubble.
  // Eyelid and jaw weights use bind coordinates so no extra vertex streams are needed.
  for (const { geometry: g, slotName: slot, rawMaterial } of parts) {
    const a = g.attributes.position;
    const colors = slot === 'mat_skin' ? new Float32Array(a.count * 3) : null;
    for (let i = 0; i < a.count; i++) {
      point.fromBufferAttribute(a, i).sub(center);
      const x = point.dot(side), y = point.dot(up), z = point.dot(front);
      const ax = Math.abs(x), nearFace = smooth(z, -0.061, -0.006);
      const cheek = bell((ax - 0.037) / 0.024) * bell((y + 0.023) / 0.022) * nearFace;
      const socket = bell((ax - spacing) / 0.020) * bell(y / 0.014) * nearFace;
      const mouth = bell(x / 0.023) * bell((y - lip) / 0.009) * nearFace;
      if (colors) {
        // Indirect contact at the bridge of the nose, under the chin and between fingers.
        const hand=refitted && a.getY(i)<1.1 && (myrto
          ? a.getX(i)<soleCenter.x && a.getZ(i)>soleCenter.z+.155
          : a.getZ(i)>(a.getX(i)<0?.151:.045));
        const ao = light && !hand ? light[i] / 255 : 1;
        const nostril = bell((ax - 0.010) / 0.006) * bell((y - lip - 0.022) / 0.005) * nearFace;
        const beard = (1 - smooth(y + 0.66 * ax, -0.054, -0.030)) * smooth(y, -0.14, -0.097);
        const lid = bell((ax-spacing) / .014) * bell((y-.004)/.0028) * nearFace;
        const brow = bell((ax-spacing) / .021) * bell((y-.013)/.0045) * nearFace;
        const fold = bell((ax-.014+.43*(y+.041))/.0038)*bell((y+.054)/.017)*nearFace;
        const lowerLid = bell((ax-spacing)/.016)*bell((y+.009-.25*(ax-spacing))/.0028)*nearFace;
        const creases = groom ? .14*fold+.14*lowerLid : myrto ? .088*fold+.16*lowerLid : 0;
        colors[3*i] = (.32 + .68 * ao ** 1.55) * (1 - .13 * socket - .36 * nostril - .42 * lid - .21 * brow - creases);
        colors[3*i+1] = cheek * (myrto?.54:.77) + mouth * 1.13 + .30 * nostril;
        colors[3*i+2] = groom ? beardMask(x,y,z) * 1.15 : woman ? 0 : beard * nearFace * (1 - mouth) * (bearded ? 1 : 0.77);
      }
      if (colors || slot === 'mat_beard') {
        // Relax the corners of the mouth and the lower lid; preserve the lip seam.
        const corner = bell((ax - 0.020) / 0.014) * bell((y - lip) / 0.015) * nearFace;
        const dy = smile * corner * (1 + 0.16 * Math.sign(x)) + cheek * 0.0014 + y * socket * 0.044;
        point.addScaledVector(up, dy).addScaledVector(front, cheek * 0.0023);
        // The exported beard is a continuous shell, including over the lips.
        // Pull just this patch beneath the skin, retaining the moustache above.
        if (!colors) {
          const fade = smooth(y - 0.46 * ax, -0.062, -0.044);
          point.addScaledVector(front, -0.007 * fade);
          point.addScaledVector(side, -0.005 * Math.sign(x) * fade);
          const opening = Math.hypot(x / 0.029, (y - lip) / 0.012);
          point.addScaledVector(front, -0.010 * nearFace * (1 - smooth(opening, 0.66, 1.20)));
        }
      } else if (slot === 'mat_himation' || slot === 'mat_chiton') {
        // Narrow vertical flutes at the hem, pulled diagonally by the pinned shoulder.
        const angle = Math.atan2(a.getX(i) - soleCenter.x, a.getZ(i) - soleCenter.z);
        const height = a.getY(i);
        const fold = Math.sin(angle * 13 + height * 2.7 + Math.sin(angle * 4 - height * 3));
        const depth = (0.004 + 0.007 * (1 - smooth(height, 0.5, 1.4))) * (0.47 + fold);
        point.x += depth * Math.sin(angle);
        point.z += depth * Math.cos(angle);
      } else if (slot === 'mat_brows') {
        point.addScaledVector(up, .0011 * bell((ax - .014) / .017) - .0013 * Math.sign(x));
      }
      point.add(center);
      // Align the ankles across all levels of detail. Narrow the planted stance
      // slightly, carrying leather, feet, calves and drapery together.
      const lower = 1 - smooth(point.y, 0.1, 0.92);
      point.x = (point.x - soleCenter.x) * (1 - 0.27 * lower);
      point.z -= soleCenter.z;
      if (groom && colors) {
        // Keep the concealed thigh inside the taper of the linen. Leave
        // the exposed knee and the projecting hand in the scanned pose.
        const tucked=smooth(point.y,.464,.61)*(1-smooth(point.y,.84,.98))
          *(1-smooth(point.z,.045,.12));
        point.x-=.21*tucked*(point.x+.045);
      }
      a.setXYZ(i, point.x, point.y, point.z);
    }
    if (colors) g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    if (slot === 'mat_himation' || slot === 'mat_chiton') g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    rawMaterial.userData.portrait = {
      eye: [center.x - soleCenter.x, center.y, center.z - soleCenter.z],
      lip: seam, spacing, up: up.toArray(), side: side.toArray(), front: front.toArray(),
      hero: isHero, longDrape: woman, groomed: groom,carry,
    };
  }
  if (trialGait){
    const dz=soleOffset(sole.attributes.position);
    for(const part of parts)part.rawMaterial.userData.portrait.stagger=dz;
  }
  if (isHero) {
    if(bronze && refitted)bronze.geometry=fittedPitcher(bronze.geometry);
    if (groom) {
      const paper=parts.find(part=>part.slotName==='mat_prop_papyrus');
      const wood=parts.find(part=>part.slotName==='mat_prop_wood');
      if(paper && wood){
        paper.geometry=copyistRoll();
        wood.geometry=copyistRoll(true);
      }
      const beard = facialHair(skin,parts.find(p=>p.slotName==='mat_skin').rawMaterial.userData.portrait);
      if (beard) parts.push(beard);
    }
    const garment = tailor(url.split('/').pop().split('.')[0]);
    if (garment) {
      const main = parts.find(p => p.slotName === 'mat_himation' || p.slotName === 'mat_chiton');
      if (main) {
        main.geometry = garment;
        main.rawMaterial.userData.portrait.tailored = true;
        const belt = parts.findIndex(p => p.slotName === 'mat_prop_sash');
        if (belt >= 0) parts.splice(belt,1);
      }
    }
    if (contact && (groom || myrto)) {
      try { applyFitting(contact,skin,garment); }
      catch (e) { console.warn('Using unbaked costume lighting',e); }
    }
    for (const part of parts) {
      if (cut && part.slotName === 'mat_hair') {
        const rig = part.rawMaterial.userData.portrait;
        part.geometry = fitCut(part.geometry,rig,cut);
        rig.combed = true;
        rig.fillet = cut.band<cut.count;
      } else if (part.slotName === 'mat_hair' || (part.slotName === 'mat_beard' && !groom)) {
        part.geometry = addLocks(part.geometry, part.rawMaterial.userData.portrait,
          part.slotName === 'mat_beard', woman, woman && !url.includes('veil'));
      }
    }
  }
}


// Use the actual dressed pose. The older body bake omits facial hair
// and sees a different garment. Verify both meshes before changing either.
export function applyFitting(contact,skin,garment) {
  if (new DataView(contact).getUint32(0)!==0x46495431) throw Error('Unknown costume lighting');
  const records=readVisibility(contact.slice(4));
  const values=[skin,garment].map(g=>{
    const attr=g.attributes.position;
    const mask=records.get(crc32(attr));
    if (mask?.length!==attr.count) throw Error('Stale costume lighting');
    return mask;
  });
  for (const [slot,g] of [skin,garment].entries()) {
    const {color}=g.attributes;
    for(let i=0;i<color.count;i++){
      const visibility=values[slot][i]/255;
      const shade=slot===0?.66+.34*visibility:.57+.43*visibility;
      color.setX(i,color.getX(i)*shade);
    }
  }
}
