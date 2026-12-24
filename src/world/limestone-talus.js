// Weather the small limestone field stones without moving their original
// vertices. IcosahedronGeometry gives each triangle its own vertices, so
// computeVertexNormals on the deformed source alone leaves every face flat.
import {BufferGeometry,Float32BufferAttribute,IcosahedronGeometry,MathUtils,Vector3} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

export function weatheredTalus(source){
  const {position,uv}=source.attributes;
  source.computeBoundingBox();
  const bounds=source.boundingBox;
  const corners=new Map(),points=[],faces=[];
  // Weld for surface calculations, retaining the meridian split in the
  // texture coordinates. Each geological edge gets just one midpoint.
  const point=p=>{
    const i=points.length;
    points.push({p,n:new Vector3()});
    return i;
  };
  for(let i=0;i<position.count;i++){
    const p=new Vector3().fromBufferAttribute(position,i);
    const key=p.toArray().join();
    if(!corners.has(key))corners.set(key,point(p));
    faces.push({k:corners.get(key),u:uv.getX(i),v:uv.getY(i)});
  }
  const ab=new Vector3(),ac=new Vector3();
  function smooth(){
    for(const v of points)v.n.setScalar(0);
    for(let j=0;j<faces.length;j+=3){
      const a=points[faces[j].k],b=points[faces[j+1].k],c=points[faces[j+2].k];
      // Area weighting lets a broad cut face retain a flatter shoulder.
      ab.subVectors(b.p,a.p).cross(ac.subVectors(c.p,a.p));
      a.n.add(ab);b.n.add(ab);c.n.add(ab);
    }
    for(const v of points)v.n.normalize();
  }
  smooth();
  const edges=new Map();
  function middle(a,b){
    const key=Math.min(a.k,b.k)+':'+Math.max(a.k,b.k);
    if(!edges.has(key)){
      const left=points[a.k],right=points[b.k];
      const p=left.p.clone().lerp(right.p,.5);
      // Estimate the rounded edge from the two tangent planes. Keep the
      // buried half and the contact belt planar. The enclosing box is
      // also the radius used for the soil imprint, so never grow it.
      if(p.y>0){
        const edge=ab.subVectors(right.p,left.p);
        const offset=left.n.clone().multiplyScalar(-edge.dot(left.n))
          .addScaledVector(right.n,edge.dot(right.n)).multiplyScalar(.104);
        p.addScaledVector(offset.clampLength(0,.042),MathUtils.smoothstep(p.y,0,.29));
        p.clamp(bounds.min,bounds.max);
      }
      edges.set(key,point(p));
    }
    return {k:edges.get(key),u:(a.u+b.u)/2,v:(a.v+b.v)/2};
  }
  const coarse=faces.splice(0);
  for(let i=0;i<coarse.length;i+=3){
    const a=coarse[i],b=coarse[i+1],c=coarse[i+2];
    const ab=middle(a,b),bc=middle(b,c),ca=middle(c,a);
    faces.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca);
  }
  smooth();
  const vertices=new Map(),pos=[],norm=[],tex=[],index=[];
  for(const {k,u,v} of faces){
    const key=[k,u,v].join();
    if(!vertices.has(key)){
      vertices.set(key,pos.length/3);
      pos.push(...points[k].p.toArray());
      norm.push(...points[k].n.toArray());
      tex.push(u,v);
    }
    index.push(vertices.get(key));
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new Float32BufferAttribute(norm,3));
  g.setAttribute('uv',new Float32BufferAttribute(tex,2));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

// Split outcrop rock for the slopes: bedded, broken along joints, no two alike.
// It fills the same box as `source`, so every clearance and soil shadow holds.
export function splitBoulder(source,seed){
  const r=mulberry32(seed),g=new IcosahedronGeometry(1,5),p=g.attributes.position,v=new Vector3(),joints=[],turn=r()*6.283;
  for(let i=0;i<4;i++){const a=turn+i*Math.PI/2+.55*(r()-.5);joints.push([new Vector3(Math.cos(a),.22*(r()-.4),Math.sin(a)).normalize(),.52+.26*r()])}
  for(let i=0;i<5;i++){const a=r()*6.283,h=.25+.6*r(),s=Math.sqrt(1-h*h);joints.push([new Vector3(Math.cos(a)*s,h,Math.sin(a)*s),.62+.22*r()])}
  joints.push([new Vector3(.12*(r()-.5),1,.12*(r()-.5)).normalize(),.44+.2*r()]);
  const wave=(x,y,z)=>Math.sin(3.1*x+seed)*Math.sin(2.7*z+1.7*y)+.5*Math.sin(7.3*z-5.1*x+seed)*Math.sin(6.1*y+3*x);
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    for(const [n,d] of joints){const o=v.dot(n)-d;if(o>0)v.addScaledVector(n,-o*.97)}
    // Beds stand out as low ledges, and weather has opened the joints.
    const bed=(v.y*4.3+.35*v.x+seed*.31)%1,b=bed<0?bed+1:bed,ledge=b<.16?1-b/.16:0;
    v.x*=1-.075*ledge;v.z*=1-.075*ledge;v.multiplyScalar(1+.035*wave(v.x,v.y,v.z)+.012*Math.sin(17*v.x+11*v.z)*Math.sin(13*v.y+seed));
    p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeBoundingBox();source.computeBoundingBox();
  const a=g.boundingBox,b=source.boundingBox,s=k=>(b.max[k]-b.min[k])/(a.max[k]-a.min[k]);
  for(let i=0;i<p.count;i++)p.setXYZ(i,b.min.x+(p.getX(i)-a.min.x)*s('x'),b.min.y+((p.getY(i)-a.min.y)/(a.max.y-a.min.y))**2.1*(b.max.y-b.min.y),b.min.z+(p.getZ(i)-a.min.z)*s('z'));
  // Corners must not reach past the plan of the source stone: kerbs were cleared against it.
  const q=source.attributes.position,edge=new Float32Array(48),slot=(x,z)=>Math.floor((Math.atan2(z,x)/6.28319+1)*48)%48;
  for(let i=0;i<q.count;i++){const k=slot(q.getX(i),q.getZ(i));edge[k]=Math.max(edge[k],Math.hypot(q.getX(i),q.getZ(i)))}
  for(let k=0;k<48;k++)if(!edge[k])edge[k]=Math.min(edge[(k+47)%48]||9,edge[(k+1)%48]||9);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z),k=Math.min(1,.985*edge[slot(x,z)]/Math.max(l,1e-6));p.setX(i,x*k);p.setZ(i,z*k)}
  // Weld for soft arrises.
  const N=new Map(),A=new Vector3(),B=new Vector3(),C=new Vector3(),key=i=>`${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for(let i=0;i<p.count;i+=3){A.fromBufferAttribute(p,i);B.fromBufferAttribute(p,i+1).sub(A);C.fromBufferAttribute(p,i+2).sub(A);const n=B.cross(C).clone();for(let j=0;j<3;j++){const k=key(i+j);if(!N.has(k))N.set(k,new Vector3());N.get(k).add(n)}}
  for(let i=0;i<p.count;i++){const n=v.copy(N.get(key(i))).normalize();g.attributes.normal.setXYZ(i,n.x,n.y,n.z)}
  for(const name of Object.keys(source.attributes))if(!g.attributes[name]){const q=source.attributes[name],data=new Float32Array(p.count*q.itemSize);for(let i=0;i<data.length;i++)data[i]=q.array[i%q.itemSize];g.setAttribute(name,new Float32BufferAttribute(data,q.itemSize))}
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}
