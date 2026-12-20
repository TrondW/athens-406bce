// Weather the small limestone field stones without moving their original
// vertices. IcosahedronGeometry gives each triangle its own vertices, so
// computeVertexNormals on the deformed source alone leaves every face flat.
import {BufferGeometry,Float32BufferAttribute,MathUtils,Vector3} from 'three/webgpu';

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
