// Painted curtains of ivy and vine that hang from terraces, copings and walls.
// Each is a canvas atlas on two or three bent cards, for many copies at once.
import * as THREE from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {species} from './species.js';

const TAU=Math.PI*2;
const clampVal=(x,a,b)=>x<a?a:x>b?b:x,lerpVal=(a,b,t)=>a+(b-a)*t;
const css=hex=>'#'+hex.toString(16).padStart(6,'0');
const hexToRgb=h=>{const n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255]};
export function mixHex(a, b, t, jitter = 0) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c0 = clampVal(Math.round((A[0] + (B[0] - A[0]) * t) * (1 + jitter)), 0, 255);
  const c1 = clampVal(Math.round((A[1] + (B[1] - A[1]) * t) * (1 + jitter)), 0, 255);
  const c2 = clampVal(Math.round((A[2] + (B[2] - A[2]) * t) * (1 + jitter)), 0, 255);
  return `rgb(${c0},${c1},${c2})`;
}

// One leaf on its species' own outline, lit along the midrib with paler veins.
function paintLeaf(ctx,x,y,angle,size,outline,[base,tip],rng){
  ctx.save();
  ctx.translate(x,y);ctx.rotate(angle);
  const at=([u,v])=>[u*size*1.18,v*size*1.18],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  // Round each corner a little. Keep the lobes and the notch at the stalk.
  const p=outline.map(at),n=p.length;
  ctx.beginPath();ctx.moveTo(...p[0]);
  for(let i=1;i<n;i++){const a=mid(p[i-1],p[i]),b=mid(p[i],p[(i+1)%n]);ctx.lineTo(...mid(a,p[i]));ctx.quadraticCurveTo(...p[i],...mid(p[i],b))}
  ctx.closePath();
  const j=(rng.random()-.5)*.22,grad=ctx.createLinearGradient(0,-size*.15,0,size*1.15);
  grad.addColorStop(0,mixHex(base,tip,.15,j));grad.addColorStop(.55,mixHex(base,tip,.62,j));grad.addColorStop(1,mixHex(base,tip,1,j+.06));
  ctx.fillStyle=grad;ctx.fill();
  ctx.strokeStyle='rgba(175,195,125,.34)';ctx.lineWidth=Math.max(.7,size*.065);
  ctx.beginPath();
  for(const q of p)if(Math.hypot(...q)>size*.55){ctx.moveTo(0,size*.04);ctx.lineTo(q[0]*.82,q[1]*.82)}
  ctx.stroke();ctx.restore();
}

export function ivyCurtainAtlas() {
  const S = 512;
  const CS = 256;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rng = new RNG('athens-ivy-curtain-atlas-v2');

  const {leaf,outline,young}=species.ivy,tones=leaf.map(css);
  const darkPal=tones.slice(0,2),midPal=tones.slice(2,4),youngPal=[tones[4],css(young)];

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CS;
    const oy = Math.floor(cell / 2) * CS;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CS - 4, CS - 4);
    ctx.clip();

    const nStrands = 4;
    const allLeaves = [];
    ctx.lineCap = 'round';

    for (let s = 0; s < nStrands; s++) {
      const u = ((s + 0.5 + (rng.random() - 0.5) * 0.35) / nStrands) * 2 - 1;
      const env = Math.pow(Math.max(0.18, 1 - Math.abs(u) * 0.65), 0.7);
      const isLong = (s === 1 || s === 2);
      const drop = CS * env * (isLong ? (0.78 + rng.random() * 0.16) : (0.28 + rng.random() * 0.42));
      let x = ox + CS * 0.5 + u * CS * 0.42;
      let y = oy + 4;
      const steps = Math.max(5, Math.round(drop / 16));
      const pts = [[x, y]];
      for (let k = 1; k <= steps; k++) {
        x = clampVal(x + (rng.random() - 0.5) * 14, ox + 16, ox + CS - 16);
        y = oy + 4 + (k / steps) * drop;
        pts.push([x, y]);
      }

      ctx.strokeStyle = css(species.ivy.wood);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.stroke();

      for (let k = 0; k < pts.length; k++) {
        const t = k / Math.max(1, pts.length - 1);
        const [px, py] = pts[k];
        const side = (k % 2 === 0 ? 1 : -1);
        for (let c = 0; c < 2; c++) {
          const lx = clampVal(px + side * (c === 0 ? 7 : -6) + (rng.random() - 0.5) * 8, ox + 12, ox + CS - 12);
          const ly = clampVal(py + (rng.random() - 0.5) * 10, oy + 6, oy + CS - 14);
          const sz = (6.8 + rng.random() * 5.2) * (1.06 - 0.34 * t);
          const z = rng.random();
          const isYoung = t > 0.72 && rng.random() < 0.45;
          allLeaves.push({
            x: lx, y: ly, ang: (rng.random() - 0.5) * 1.1, sz, z,
            pal: isYoung ? youngPal : z < 0.42 ? darkPal : midPal,
          });
        }
      }
    }

    allLeaves.sort((a, b) => a.z - b.z);
    for (const lf of allLeaves) paintLeaf(ctx,lf.x,lf.y,lf.ang,lf.sz,outline,lf.pal,rng);
    ctx.restore();
  }

  // Fill transparent RGB with average emerald so mipmaps never bleed black fringes
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) {
      d[i] = 54; d[i + 1] = 86; d[i + 2] = 36;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.name = 'athens-ivy-curtain-atlas';
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function buildVineCurtainGeo(){
  const pos = [], norm = [], uv = [], idx = [];
  let vCount = 0;
  const addDrape = (ox, oz, w, h, bend, rotY, reverse = false) => {
    const sX = Math.cos(rotY), sZ = -Math.sin(rotY);
    const fX = Math.sin(rotY), fZ = Math.cos(rotY);
    const ids = [];
    for (let j = 0; j < 3; j++) {
      const t = j / 2;
      const bo = bend * t * t * h;
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -0.5 : 0.5;
        pos.push(ox + sX * w * s + fX * bo, -h + 0.08 + h * t, oz + sZ * w * s + fZ * bo);
        norm.push(fX, 0.22, fZ);
        uv.push((i === 0) !== reverse ? 0.01 : 0.99, lerpVal(0.01, 0.99, t));
        ids.push(vCount++);
      }
    }
    for (let j = 0; j < 2; j++) {
      const a = ids[j * 2], b = a + 1, c = ids[j * 2 + 3], d = ids[j * 2 + 2];
      idx.push(a, b, c, a, c, d);
    }
  };
  addDrape(0.0, 0.12, 2.9, 2.65, 0.07, 0.0);
  // Turn the short layer across the long one to break up repeated gaps.
  addDrape(0.22, 0.22, 2.0, 1.95, 0.10, 0.12, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export function buildIvyCurtainGeometry() {
  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];
  let vCount = 0;

  const addLayer = (ox, oz, w, h, cell, bend, rotY) => {
    const cx = cell % 2;
    const cy = Math.floor(cell / 2);
    const u0 = cx * 0.5 + 0.01;
    const u1 = (cx + 1) * 0.5 - 0.01;
    const vBot = 1 - (cy + 1) * 0.5 + 0.01;
    const vTop = 1 - cy * 0.5 - 0.01;

    const sideX = Math.cos(rotY);
    const sideZ = -Math.sin(rotY);
    const fnX = Math.sin(rotY);
    const fnZ = Math.cos(rotY);
    const baseIds = [];

    for (let j = 0; j < 3; j++) {
      const t = j / 2;
      const bo = bend * t * t * h;
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -0.5 : 0.5;
        pos.push(
          ox + sideX * w * s + fnX * bo,
          -h + 0.08 + h * t,
          oz + sideZ * w * s + fnZ * bo,
        );
        norm.push(fnX, 0.18, fnZ);
        uv.push(i === 0 ? u0 : u1, lerpVal(vBot, vTop, t));
        baseIds.push(vCount++);
      }
    }
    for (let j = 0; j < 2; j++) {
      const a = baseIds[j * 2];
      const b = baseIds[j * 2 + 1];
      const c = baseIds[j * 2 + 3];
      const d = baseIds[j * 2 + 2];
      idx.push(a, b, c, a, c, d);
    }
  };

  addLayer(0.0, 0.10, 3.1, 2.95, 0, 0.05, 0.0);
  addLayer(0.25, 0.19, 2.1, 2.15, 2, 0.08, 0.10);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// Conjectural late-August shoots. Work in the original 512-unit drawing
// so the five seeded canes keep their positions at any texture resolution.
export function vineCurtainGrowth(){
  const rng=new RNG('athens-vitis-vinifera-r46');
  const canes=[],nodes=[],fruit=[],leaves=[];
  for(let s=0;s<5;s++){
    let x=512*(.14+s*.18+rng.range(-.04,.04));
    const drop=512*rng.range(.62,.90);
    // The card clips its first and last 1%. Start the cane in the coping.
    const cane=[[x,0]];
    for(let k=1;k<=9;k++){
      x=clampVal(x+rng.range(-22,22),28,484);
      const tip=[x,10+drop*k/9];
      nodes.push({base:cane[k-1],tip,t:k/9,side:s%2?-1:1,fruiting:false});
      cane.push(tip);
    }
    canes.push(cane);
  }

  // Draw two ranks of berries with the old thirteen pairs of random
  // values. A painted circle would be stretched sideways on these walls.
  // The narrow ellipse gives a roughly round 14–18 mm median berry on
  // the longer card, a modern size analogy for conjectural Attic fruit.
  for(let i=0;i<nodes.length;i+=4){
    const {tip:[x,y],t}=nodes[i];
    if(t<.25||t>.82)continue;
    // A bunch replaces the tendril opposite the leaf.
    nodes[i].fruiting=true;
    const side=-nodes[i].side,span=.89+.18*Math.sin(y);
    const bx=x+side*11,by=y+12,berries=[];
    const seeds=Array.from({length:13},()=>[rng.range(-1.5,1.5),rng.chance(.55)]);
    const rows=[4,5,5,4,3,2,2,1];
    const sx=span*.415,sy=span*.62;
    for(const [row,count] of rows.entries())for(let k=0;k<count;k++){
      const [jitter,dark]=seeds[berries.length%seeds.length];
      const offset=row<3?jitter:-jitter;
      const r=4.25+.33*offset;
      berries.push({
        x:bx+sx*((k-(count-1)*.5)*6.18+.59*offset+side*row*.45),
        y:by+sy*(row*5.45+.68*offset),rx:r*sx,ry:r*sy,dark,
      });
    }
    fruit.push({x,y,bx,by,berries});
  }
  // Resolve the old pairs as alternate leaves, one halfway along the
  // internode and one at its tip. Each petiole begins on the cane.
  for(const [i,{base,tip,t}] of nodes.entries())for(let k=0;k<2;k++){
    const side=k?-nodes[i].side:nodes[i].side;
    const spread=rng.range(-24,24),rise=rng.range(-16,16);
    const x=lerpVal(base[0],tip[0],k ? .52 : 1),y=lerpVal(base[1],tip[1],k ? .52 : 1);
    const reach=14+.33*spread;
    const size=rng.range(16,26)*(1.7-.43*t)*(k ? .92 : 1);
    const angle=rng.range(-.9,.9)*.95-side*.76;
    const light=rng.random();
    leaves.push({x,y,side,lx:clampVal(x+side*reach,45,467),ly:y+rise*.65,
      size,angle,light,t,tendril:!nodes[i].fruiting&&k===0&&i%3===1});
  }
  return {canes,leaves,fruit};
}

// A V-shaped notch at the petiole, five unequal lobes and pointed teeth.
// The major veins end on the same five tips as the three-dimensional vines.
function paintGrapeLeaf(ctx,{lx,ly,size,angle,light,t}){
  const {vine}=species;
  const breadth=.76+.38*light;
  const points=[[0,0]],ribs=[],laterals=[];
  for(const sign of [-1,1]){
    const [a,b,c,d,e]=sign<0?vine.outline.slice(1,6):vine.outline.slice(5).reverse();
    const side=(x,y)=>[sign*x,y];
    const arc=[[0,0],side(.084,-.17),side(.32,-.20),a,side(.58,.09),[b[0]*.86,b[1]],
      c,side(.55,.55),[d[0]*.86,d[1]],side(.22,.74),e];
    const path=[[0,0]];
    ribs.push(a,c);
    for(let i=1;i<arc.length;i++){
      const [x,y]=arc[i-1],[u,v]=arc[i];
      const dx=u-x,dy=v-y,n=i===1?1:Math.ceil(Math.hypot(dx,dy)*5);
      const axis=i<=5?a:i<=8?c:e;
      for(let j=0;j<n;j++){
        if(i>1){
          const q=(j+.58)/n,w=sign*(.22+.075*Math.sin(i+j+light*7))/n;
          const tip=[x+dx*q+dy*w,y+dy*q-dx*w];
          path.push(tip);
          const f=clampVal((tip[0]*axis[0]+tip[1]*axis[1])/(axis[0]**2+axis[1]**2)-.22,.11,.86);
          laterals.push([axis[0]*f,axis[1]*f,...tip]);
        }
        path.push([x+dx*(j+1)/n,y+dy*(j+1)/n]);
      }
    }
    points.push(...(sign<0?path:path.reverse()));
  }
  ribs.push(vine.outline[5]);
  ctx.save();
  ctx.translate(lx,ly);
  ctx.rotate(angle);
  ctx.scale(size*breadth,size);
  ctx.beginPath();
  ctx.moveTo(0,0);
  for(const p of points)ctx.lineTo(...p);
  ctx.closePath();
  const shade=css(vine.leaf[light<.3?0:1]),sun=css(vine.leaf[light>.71?4:3]);
  const tip=light<.094?css(vine.autumn):t>.76?css(vine.young):sun;
  const grad=ctx.createRadialGradient(-.12,.05,.05,.06,.18,.86);
  grad.addColorStop(0,shade);
  grad.addColorStop(.38,mixHex(shade,sun,.63,light*.23));
  grad.addColorStop(.71,mixHex(shade,sun,.48,light*.16));
  grad.addColorStop(1,mixHex(sun,tip,.85));
  ctx.fillStyle=grad;
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle=css(vine.young);
  ctx.globalAlpha=.26;
  ctx.lineWidth=.018;
  ctx.beginPath();
  for(const [x,y,u,v] of laterals){ctx.moveTo(x,y);ctx.lineTo(u,v)}
  ctx.stroke();
  ctx.lineWidth=.027;
  ctx.globalAlpha=.44;
  ctx.beginPath();
  for(const [x,y] of ribs){ctx.moveTo(0,0);ctx.lineTo(x,y)}
  ctx.stroke();
  ctx.restore();
}

export function vineCurtainAtlas() {
  const {vine}=species,{canes,leaves,fruit}=vineCurtainGrowth();
  const cv=document.createElement('canvas');
  cv.width=cv.height=1024;
  const ctx=cv.getContext('2d');
  ctx.scale(2,2);
  ctx.lineCap=ctx.lineJoin='round';

  const canePath=path=>{
    ctx.moveTo(...path[0]);
    for(let i=1;i<path.length;i++)ctx.lineTo(...path[i]);
  };
  const petiole=({x,y,lx,ly})=>{
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(lerpVal(x,lx,.57),(y+ly)*.5-3,lx,ly);
  };
  const stalk=({x,y,bx,by})=>{
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(bx,y,bx,by);
    ctx.lineTo(bx,by+5);
  };
  // Under the .40 alpha cutoff, a single union under the stems gives
  // fine stalks weight when the GPU filters them at street distance.
  ctx.beginPath();
  for(const cane of canes){
    canePath(cane);
    // The bases are clipped by the coping. Protect the first two
    // centimetres of visible stalk at an oblique viewing angle.
    const x=cane[0][0];
    ctx.moveTo(x-27,13);
    ctx.lineTo(x+27,13);
  }
  leaves.forEach(petiole);
  fruit.forEach(stalk);
  ctx.lineWidth=49;
  ctx.strokeStyle=css(vine.leaf[2]);
  ctx.globalAlpha=.37;
  ctx.stroke();
  ctx.globalAlpha=1;

  for(const cane of canes)for(let j=1;j<cane.length;j++){
    ctx.beginPath();
    ctx.moveTo(...cane[j-1]);
    ctx.lineTo(...cane[j]);
    ctx.strokeStyle=mixHex(css(vine.wood),css(vine.shoot),.1+.7*j/9);
    ctx.lineWidth=4.5-.28*j;
    ctx.stroke();
  }
  ctx.strokeStyle=css(vine.shoot);
  ctx.lineWidth=1.5;
  ctx.beginPath();
  for(const leaf of leaves){
    petiole(leaf);
    if(!leaf.tendril)continue;
    const {x,y,side,light}=leaf;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate((light-.5)*1.78);
    ctx.scale(-side*(.74+.65*light),.63+.79*(1-light));
    ctx.moveTo(0,0);
    ctx.bezierCurveTo(22,-18,33,9,20,6);
    ctx.bezierCurveTo(13,4,19,-1,21,2);
    ctx.restore();
  }
  ctx.stroke();
  // Leave some older growth behind the ripening clusters.
  for(const leaf of leaves)if(leaf.light<.34)paintGrapeLeaf(ctx,leaf);
  for(const bunch of fruit){
    ctx.beginPath();
    stalk(bunch);
    ctx.strokeStyle=css(vine.stalk);
    ctx.lineWidth=2;
    ctx.stroke();
    for(const {x,y,rx,ry,dark} of bunch.berries){
      const shade=css(vine.grape[dark?2:1]);
      const bloom=ctx.createRadialGradient(x-rx*.32,y-ry*.41,0,x,y,ry);
      bloom.addColorStop(0,css(dark?vine.wax:vine.bloomed));
      bloom.addColorStop(.48,mixHex(shade,css(vine.wax),dark ? .28 : .13));
      bloom.addColorStop(1,mixHex(shade,css(vine.grape[2]),.5,-.23));
      ctx.fillStyle=bloom;
      ctx.beginPath();
      ctx.ellipse(x,y,rx,ry,0,0,TAU);
      ctx.fill();
    }
  }
  for(const leaf of leaves)if(leaf.light>=.34)paintGrapeLeaf(ctx,leaf);
  const tex=new THREE.CanvasTexture(cv);
  tex.name='athens-vitis-grapevine-atlas';
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}
