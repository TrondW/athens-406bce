// Small tapered locks follow the actual scalp / chin. Merge into the source
// geometry at load time so the entire crowd still shares an instanced draw.
import { BufferGeometry, Float32BufferAttribute, Vector3, Mesh, MeshBasicMaterial, DoubleSide, Raycaster } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/rng.js';
import {sheetTier} from './surface-tier.js';

// Fit the woven band to the individual hair cap. Shoot inwards so the band
// sits on top of the hair even where the skull flattens near the temples.
function fillet(g, rig, p, n, u, c, idx) {
  const origin = new Vector3(...rig.eye), front = new Vector3(...rig.front);
  const side = new Vector3(...rig.side), up = new Vector3(...rig.up);
  origin.addScaledVector(front, -.069).addScaledVector(up, .049);
  const cap = new Mesh(g, new MeshBasicMaterial({side:DoubleSide}));
  const ray = new Raycaster(), radial = new Vector3(), pt = new Vector3();
  const first = p.length / 3, steps = 64;
  const rows = [-.009,-.0075,-.006,-.005,.005,.006,.0075,.009];
  for (let j=0;j<steps;j++) {
    const angle = j * Math.PI * 2 / steps;
    radial.copy(front).multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle));
    const start = first+j*rows.length, next = first+((j+1)%steps)*rows.length;
    for (let k=0;k<rows.length;k++) {
      const center = pt.copy(origin).addScaledVector(up, rows[k] + .028*Math.cos(angle));
      ray.ray.origin.copy(center).addScaledVector(radial,.20);
      ray.ray.direction.copy(radial).negate();
      const hit = ray.intersectObject(cap,false)[0];
      const radius = hit ? .2-hit.distance : .089;
      const edge = k===1 || k===6;
      const r = Math.min(.125, Math.max(.063,radius)) + (edge ? .0049 : .0037);
      center.addScaledVector(radial,r);
      p.push(center.x,center.y,center.z);
      n.push(radial.x,radial.y,radial.z);
      u.push(.5,.5);
      c.push(1,edge ? 1 : 0,0);
      if (k) idx.push(start+k-1,next+k-1,start+k,start+k,next+k-1,next+k);
    }
  }
  cap.material.dispose();
}

// At the hairline the scan is almost smooth. Lay two staggered rows of
// overlapping waves directly on that surface, with a finer raised strand
// following the crest. The ribbon sits in the parting between the rows.
function crown(g,rig,longHair,random,p,n,u,c,idx,sheets) {
  const cap = new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
  const origin=new Vector3(...rig.eye), up=new Vector3(...rig.up);
  const front=new Vector3(...rig.front), right=new Vector3(...rig.side);
  origin.addScaledVector(front,-.069);
  const ray=new Raycaster(), across=new Vector3(), out=new Vector3();
  const mid=new Vector3(), vec=new Vector3(), hitUV=new Vector3();
  const {sin,cos,PI}=Math;
  for(let row=0;row<3;row++)for(let j=-9;j<=9;j++){
    const a=(j+.48*(row%2)+random()*.32)*.157;
    out.copy(front).multiplyScalar(cos(a)).addScaledVector(right,sin(a));
    across.copy(right).multiplyScalar(cos(a)).addScaledVector(front,-sin(a));
    const base=.013+.038*cos(a)+(random()-.5)*(longHair?.007:.013);
    const height=base+(longHair?[0,.004,.042][row]:row*.016);
    ray.ray.origin.copy(origin).addScaledVector(up,height).addScaledVector(out,.188);
    ray.ray.direction.copy(out).negate();
    const hit=ray.intersectObject(cap,false)[0];
    if(!hit || hit.distance>.126) continue;
    hitUV.set(hit.uv.x,hit.uv.y,0);
    const rad=(longHair?.0049:.0041)*(.58+random()*.72), hue=.43+random()*.37;
    const dir=longHair?(a<0?-1:1):(random()<.29?-1:1);
    const start=hit.point, length=(longHair?.037:.023)*(.75+random()*.36);
    const curl=(longHair?.005:.010)*(.7+random()*.66);
    const sweep=.53+random()*.97;
    const fall=longHair?0:.007+random()*.01;
    for(let layer=0;layer<(longHair?2:4);layer++){
      const first=p.length/3,steps=9,sides=layer?3:6;
      sheets.push({start:g.index.count+idx.length,cols:sides,rows:steps,wrap:true,flip:true});
      for(let k=0;k<=steps;k++){
        const t=k/steps, m=sin(PI*t), wave=(t-.26)*PI*1.54*sweep+.1*layer;
        mid.copy(start).addScaledVector(across,dir*((t-.47)*length+curl*.42*sin(wave)))
          .addScaledVector(up,cos(wave)*curl+(layer?(layer-2)*.0024:0)-fall*(1-t)**2)
          .addScaledVector(out,(m*(layer?2.07:1.28)-.55)*rad);
        const r=rad*(.1+.94*m)*(layer?.16:1);
        for(let i=0;i<sides;i++){
          const theta=i*2*PI/sides;
          vec.copy(out).multiplyScalar(cos(theta)).addScaledVector(up,sin(theta))
            .addScaledVector(across,sin(theta)*sin(wave)*dir*.84).normalize();
          p.push(mid.x+vec.x*r,mid.y+vec.y*r,mid.z+vec.z*r);
          n.push(vec.x,vec.y,vec.z);
          u.push(hitUV.x,hitUV.y);
          c.push((layer?1.23:.94)*hue,0,1);
          const v=first+k*sides+i,w=first+k*sides+(i+1)%sides;
          if(k)idx.push(v-sides,v,w-sides,w-sides,v,w);
        }
      }
    }
  }
  cap.material.dispose();
}

export function addLocks(g, rig, beard, longHair, ribbon) {
  const eye = rig.eye;
  if (!g.index || !g.attributes.uv) return g;
  const { position, normal, uv } = g.attributes;
  const random = mulberry32(position.count);
  const p = [], n = [], u = [], c = [], idx = [];
  const root = new Vector3(), outward = new Vector3(), flow = new Vector3(), side = new Vector3();
  const radial = new Vector3(), center = new Vector3();
  const used = new Set(), segments = 6, sides = 5,sheets=[];
  const maxCount = beard ? 145 : longHair ? 190 : 260;
  const cell = beard ? 0.008 : 0.010;
  for (let sample = 0; sample < 3600 && used.size < maxCount; sample++) {
    const j = Math.floor(random() * position.count);
    root.fromBufferAttribute(position, j);
    outward.fromBufferAttribute(normal, j).normalize();
    const x = root.x - eye[0], y = root.y - eye[1], z = root.z - eye[2];
    // Exclude inside faces, eyes, lip opening, ears and throat.
    if (outward.dot(radial.set(x, beard ? y + 0.074 : y - 0.027, z + 0.065)) < 0.024) continue;
    if (beard && (Math.abs(x) < 0.030 && y > -0.090 || z < -0.057)) continue;
    if (!beard && ((y < 0.031 && z > -0.033 && Math.abs(x) < 0.061) || y < -0.057)) continue;
    const key = [x, y, z].map(v => Math.round(v / cell)).join(':');
    if (used.has(key)) continue;
    used.add(key);
    const seed = random(), sign = x < 0 ? -1 : 1;
    if (beard) flow.set(0.32 * sign, -1, -0.1);
    else if (longHair) flow.set(0.52 * sign, 0.55, -1);
    else flow.set(0.43 * sign + seed - 0.5, -0.7, 0.35);
    flow.addScaledVector(outward, -flow.dot(outward)).normalize();
    side.crossVectors(outward, flow).normalize();
    const radius = (beard ? 0.0025 : longHair ? 0.0036 : 0.0043) * (0.68 + random() * 0.66);
    const len = (beard ? 0.011 : longHair ? 0.030 : 0.018) * (0.78 + random() * 0.58);
    const start = p.length / 3;
    sheets.push({start:g.index.count+idx.length,cols:sides,rows:segments,wrap:true,flip:true});
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, arch = Math.sin(t * Math.PI);
      const bend = Math.sin((t * 1.75 + seed) * Math.PI) * radius * (longHair ? 0.30 : 0.75);
      center.copy(root).addScaledVector(flow, len * (t - 0.36)).addScaledVector(side, bend)
        .addScaledVector(outward, (arch * (longHair ? 1.18 : 1.56) - 1.03) * radius);
      const width = radius * (0.07 + 0.93 * Math.sin((t * 0.81 + 0.19) * Math.PI));
      for (let k = 0; k < sides; k++) {
        const theta = k * 2 * Math.PI / sides;
        radial.copy(outward).multiplyScalar(Math.cos(theta)).addScaledVector(side, Math.sin(theta));
        n.push(radial.x, radial.y, radial.z);
        p.push(center.x + radial.x * width, center.y + radial.y * width, center.z + radial.z * width);
        u.push(uv.getX(j), uv.getY(j));
        c.push(0.46 + seed * 0.50, 0.5, 1);
        if (i === segments) continue;
        const a = start + i * sides + k, b = start + i * sides + (k + 1) % sides;
        idx.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
  }
  if (!beard) crown(g,rig,longHair,random,p,n,u,c,idx,sheets);
  if (ribbon) fillet(g,rig,p,n,u,c,idx);
  if (!p.length) return g;
  const locks = new BufferGeometry();
  for (const [name, values, size] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) {
    locks.setAttribute(name, new Float32BufferAttribute(values, size));
  }
  locks.setIndex(idx);
  const base = new BufferGeometry();
  for (const name of ['position','normal','uv']) base.setAttribute(name, g.attributes[name]);
  base.setAttribute('color', new Float32BufferAttribute(new Float32Array(position.count * 3).fill(1), 3));
  base.setIndex(g.index);
  const result = mergeGeometries([base, locks]);
  sheetTier(result,sheets);
  result.computeBoundingBox();
  result.computeBoundingSphere();
  return result;
}
