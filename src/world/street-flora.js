import {BufferGeometry,Color,Float32BufferAttribute,MathUtils,Matrix4,Vector3} from 'three/webgpu';
import {species} from '../plants/species.js';
import {faceFoliage,oatRibbons} from './civic-plants.js';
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

// The short shadow under a limestone lip persists when the sun is behind
// the hill. Project the planted stones onto the shared contact channel
// before their first visibility pass compacts the instance matrices.
export function shadeBoulderSoil(rocks,plan=approachTexture()){
  const {width:n,data}=plan.image,step=planSpan/n;
  const matrix=new Matrix4(),point=new Vector3(),size=new Vector3();
  const geometry=rocks.geometry;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  geometry.boundingBox.getSize(size).multiplyScalar(.5);
  for(let k=0;k<rocks.count;k++){
    rocks.getMatrixAt(k,matrix);
    const {x,y,z}=point.setFromMatrixPosition(matrix);
    const col=(x-originX)/step-.5,row=(z-originZ)/step-.5;
    const reach=Math.ceil(1.45*Math.max(size.x,size.z)*matrix.getMaxScaleOnAxis()/step);
    matrix.invert();
    for(let j=Math.max(1,Math.ceil(row-reach));j<=Math.min(n-2,row+reach);j++){
      for(let i=Math.max(1,Math.ceil(col-reach));i<=Math.min(n-2,col+reach);i++){
        const dest=2*(j*n+i);
        if(data[dest+1])continue;
        point.set(originX+(i+.5)*step,y,originZ+(j+.5)*step).applyMatrix4(matrix);
        const r=Math.hypot(point.x/size.x,point.z/size.z);
        data[dest]=Math.max(data[dest],Math.round(232*(1-MathUtils.smoothstep(r,.56,1.42))));
      }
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
  const {position,normal,uv,index}=oatRibbons;
  const positions=[], normals=[], colors=[], indices=[];
  const rng=new RNG('attica-oats');
  const root=new Color(dry?species.grass.dryRoot:species.grass.greenRoot);
  const tip=new Color(), pigment=new Color();
  for(let i=0;i<5;i++){
    const a=i*2.4, c=Math.cos(a), s=Math.sin(a);
    const spread=i===0?0:rng.range(.12,.24);
    const scale=i===0?1.64:rng.range(.88,1.36);
    const first=positions.length/3;
    // Ripe stems over a green foot: three in five still carry living leaves.
    const pick=rng.pick(dry?species.grass.dry:species.grass.green),live=dry&&i%5!==0&&i!==3;
    tip.setHex(live?species.grass.green[i%3]:pick);root.setHex(dry&&!live?species.grass.dryRoot:species.grass.greenRoot);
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
  return faceFoliage(g);
}

// The displacement field has overhangs. The analytic point used to
// choose a colony may be several metres from an actual rock face after
// tessellation. Seat each plant inside an upward-facing triangle.
export function cliffPlanting({index,attributes:{position}}){
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3();
  const shelves=[],used=[];
  for(let i=0;i<index.count;i+=3){
    a.fromBufferAttribute(position,index.getX(i));
    b.fromBufferAttribute(position,index.getX(i+1));
    c.fromBufferAttribute(position,index.getX(i+2));
    n.crossVectors(b.sub(a),c.sub(a));
    if(n.y<.065||n.y<.62*n.length())continue;
    a.addScaledVector(b,1/3).addScaledVector(c,1/3);
    if(a.y>=117.5&&a.y<=149.2)shelves.push(a.clone());
  }
  return seed=>{
    let pick,best=1.8**2;
    for(const p of shelves){
      const d=p.distanceToSquared(seed);
      if(d>=best||used.some(q=>q.distanceToSquared(p)<.45**2))continue;
      pick=p;
      best=d;
    }
    if(pick)used.push(pick);
    return pick;
  };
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

// GLB export splits the corners of each part along UV and normal
// seams. Group triangles through shared positions, without merging
// the underlying UVs or assuming a particular vertex order or stride.
export function scanParts(geo){
  const {position:p}=geo.attributes,index=geo.index;
  const roots=new Uint32Array(p.count),points=new Map();
  for(let i=0;i<p.count;i++){
    const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
    const first=points.get(key);
    if(first===undefined)points.set(key,i);
    roots[i]=first??i;
  }
  function root(i){
    while(i!==roots[i]){
      roots[i]=roots[roots[i]];
      i=roots[i];
    }
    return i;
  }
  for(let i=0;i<(index?.count??p.count);i+=3){
    const a=root(index?index.getX(i):i);
    roots[root(index?index.getX(i+1):i+1)]=a;
    roots[root(index?index.getX(i+2):i+2)]=a;
  }
  const parts=new Map();
  for(let i=0;i<p.count;i++){
    const key=root(i);
    if(!parts.has(key))parts.set(key,[]);
    parts.get(key).push(i);
  }
  return parts.values();
}

// A scanned "rock" is an arrangement of many separate stones on a
// flat table. Bury the base of each one by a fraction of its own height.
// Keep UVs, normals, draw counts and instancing shared between slopes.
export function fitRockScan(geo,soil){
  const p=geo.attributes.position,pieces=[...scanParts(geo)];
  for(const [j,piece] of pieces.entries()){
    let low=Infinity,high=-Infinity;
    for(const i of piece){
      const y=p.getY(i);
      low=Math.min(low,y);
      high=Math.max(high,y);
    }
    const contact=low+(high-low)*(.25+.11*Math.cos(j*2.4));
    for(const i of piece)p.setY(i,p.getY(i)-contact);
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const up=new Vector3(0,1,0),normal=new Vector3(),v=new Vector3();
  return (pose,{x,z,yaw,sx,sy,sz=sx})=>{
    // Follow the slope. Preserve the seeded yaw in the tangent plane.
    const d=.42*Math.max(sx,sz);
    normal.set(soil(x-d,z)-soil(x+d,z),2*d,soil(x,z-d)-soil(x,z+d)).normalize();
    pose.quaternion.setFromUnitVectors(up,normal);
    pose.rotateY(yaw);
    pose.scale.set(sx,sy,sz);
    pose.position.set(x,soil(x,z),z);
    pose.updateMatrix();
    // A crease can cut across the patch. Sink the whole group until
    // even the furthest downslope pebble has a point below the surface.
    let shift=0;
    for(const piece of pieces){
      let low=Infinity;
      for(const i of piece){
        v.fromBufferAttribute(p,i).applyMatrix4(pose.matrix);
        low=Math.min(low,v.y-soil(v.x,v.z));
        if(low+shift<=-.002)break;
      }
      shift=Math.min(shift,-low-.002);
    }
    pose.matrix.elements[13]+=shift;
    // A cluster across the edge of a cut bank would sink out of sight.
    if(shift>-.03)return true;
    let shown=0;
    for(const piece of pieces)if(piece.some(i=>{
      v.fromBufferAttribute(p,i).applyMatrix4(pose.matrix);return v.y>soil(v.x,v.z)+.002;
    }))shown++;
    return shown>pieces.length*.8;
  };
}
