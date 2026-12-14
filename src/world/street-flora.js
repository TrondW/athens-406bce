import {BufferGeometry,Color,Float32BufferAttribute} from 'three/webgpu';
import {wildOats} from '../data/wild-oats.js';
import {RNG} from '../core/rng.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {groveTexture,groveSpan} from './grove-contact.js';

// WebGL already reads the terrain contact chart. Reproject the planted
// canopy into unused texels after the footprints and paths are complete.
// The chart's R gain is .41, so the deepest shade reduces albedo by 22%.
export function shadeGroveSoil(plan=approachTexture(),groves=groveTexture()) {
  const {width:n,data:out}=plan.image;
  const {width:m,data:src}=groves.image;
  const step=(m/groveSpan)*(planSpan/n);
  const x0=(originX/groveSpan+.5)*m+.5*step-.5;
  const z0=(originZ/groveSpan+.5)*m+.5*step-.5;
  for(let j=1;j<n-1;j++){
    const v=z0+j*step, row=Math.floor(v), dz=v-row;
    if(row<0||row>=m-1)continue;
    for(let i=1;i<n-1;i++){
      const dest=2*(j*n+i);
      if(out[dest]||out[dest+1])continue;
      const u=x0+i*step, col=Math.floor(u);
      if(col<0||col>=m-1)continue;
      const p=row*m+col;
      const a=src[p], b=src[p+1], c=src[p+m], d=src[p+m+1];
      if(!(a|b|c|d))continue;
      const dx=u-col;
      out[dest]=Math.round(.54*((a+(b-a)*dx)*(1-dz)+(c+(d-c)*dx)*dz));
    }
  }
  plan.needsUpdate=true;
}

function mesh(positions,normals,indices) {
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

// The original GLB contains a whole row of sample grasses on an opaque
// black atlas. Group the Blender oat ribbons into one plantable tussock.
// Bake the pigment and ripening gradient once, shared by all instances.
export function oatTussock(dry) {
  const {position,normal,uv,index}=wildOats;
  const positions=[], normals=[], colors=[], indices=[];
  const rng=new RNG('attica-oats');
  const root=new Color(dry?0x786038:0x53542a);
  const tip=new Color(), pigment=new Color();
  for(let i=0;i<5;i++){
    const a=i*2.4, c=Math.cos(a), s=Math.sin(a);
    const spread=i===0?0:rng.range(.12,.24);
    const scale=i===0?1.64:rng.range(.88,1.36);
    const first=positions.length/3;
    tip.setHex(dry?rng.pick([0xc8ac67,0xb9a25a,0xb7a879]):rng.pick([0xc4b866,0xa8a452,0x809349]));
    for(let j=0;j<position.length/3;j++){
      const k=j*3, x=position[k]*scale+spread, z=position[k+2]*scale;
      positions.push(c*x-s*z,position[k+1]*scale,s*x+c*z);
      const nx=normal[k],nz=normal[k+2];
      normals.push(c*nx-s*nz,normal[k+1],s*nx+c*nz);
      pigment.copy(root).lerp(tip,uv[j*2+1]).multiplyScalar(uv[j*2]);
      colors.push(pigment.r,pigment.g,pigment.b);
    }
    for(const j of index)indices.push(first+j);
  }
  const g=mesh(positions,normals,indices);
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  return g;
}

// Preserve eight atlas sprays but separate upright seed stalks from
// shorter, outward-leaning ones. Stagger the skyline on both axes.
export function groundSprays(w,h,count) {
  const positions=[],normals=[],uv=[],indices=[];
  const rng=new RNG('attica-sprays');
  for(let i=0;i<count;i++){
    const a=i*2.4, c=Math.cos(a), s=Math.sin(a);
    const outer=i/(count-1);
    const root=outer*w*.125;
    const reach=root+h*(.08+.31*outer);
    const width=w*rng.range(.23,.38);
    const rise=h*(1.14-.53*outer)*rng.range(.89,1.08);
    const skew=h*rng.range(-.16,.16);
    const start=positions.length/3;
    for(const level of [0,1]){
      const r=level?reach:root;
      for(const side of [-1,1]){
        const t=side*width*(level?1:.75);
        const x=c*r-s*t, z=s*r+c*t;
        positions.push(x,level?rise+side*skew:-.04,z);
        const up=level?1.2:.54;
        const len=Math.hypot(x,up,z);
        normals.push(x/len,up/len,z/len);
        uv.push((i%2?side<0:side>0)?1:0,level);
      }
    }
    indices.push(start,start+1,start+3,start,start+3,start+2);
  }
  const g=mesh(positions,normals,indices);
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  return g;
}
