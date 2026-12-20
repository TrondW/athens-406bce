// At street level a single group can contain a whole district of
// pedestrians. Keep the same points, folds and UVs for distant coats,
// reusing the reduced triangle list across districts and dye palettes.
import {BufferAttribute,BufferGeometry} from 'three/webgpu';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

const indices=new WeakMap();

async function simplify(g){
  const {position:p,normal:n,uv}=g.attributes;
  if(!MeshoptSimplifier.supported||!g.index||g.groups.length||
    !(p?.array instanceof Float32Array)||p.itemSize!==3||n?.itemSize!==3||uv?.itemSize!==2||
    p.count!==n.count||p.count!==uv.count||p.isInterleavedBufferAttribute||
    n.isInterleavedBufferAttribute||uv.isInterleavedBufferAttribute)return;
  await MeshoptSimplifier.ready;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const keep=new Uint8Array(p.count),attributes=new Float32Array(5*p.count);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    // A turn at the shoulder or a folded hem can disappear even when
    // the error measured along most of the panel is small.
    if(y<min.y+.132||y>max.y-.125||x===min.x||x===max.x||z===min.z||z===max.z)keep[i]=1;
    attributes[5*i]=n.getX(i);
    attributes[5*i+1]=n.getY(i);
    attributes[5*i+2]=n.getZ(i);
    attributes[5*i+3]=uv.getX(i);
    attributes[5*i+4]=uv.getY(i);
  }
  // The original shoulder stitching includes coincident stitches
  // with distinct normals. Leave their triangles completely untouched.
  const ends=[],panel=[],triangles=g.index.array;
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
    const row=keep[a]||keep[b]||keep[c]?ends:panel;
    row.push(a,b,c);
  }
  if(!panel.length)return;
  // A UV seam can also have coincident positions. Preserve each side.
  const edges=new Set();
  for(let i=0;i<panel.length;i+=3)for(let j=0;j<3;j++){
    const a=panel[i+j],b=panel[i+(j+1)%3];
    const edge=Math.min(a,b)*p.count+Math.max(a,b);
    if(!edges.delete(edge))edges.add(edge);
  }
  for(const edge of edges)keep[Math.floor(edge/p.count)]=keep[edge%p.count]=1;
  const [index,error]=MeshoptSimplifier.simplifyWithAttributes(
    new triangles.constructor(panel),p.array,3,attributes,5,[.006,.006,.006,.014,.014],keep,
    3*Math.floor(.22*panel.length/3),.0075,['ErrorAbsolute','LockBorder']);
  if(!index.length||index.length>=panel.length||!(error<=.00751))return;
  const merged=new triangles.constructor(ends.length+index.length);
  merged.set(ends);
  merged.set(index,ends.length);
  return new BufferAttribute(merged,1);
}

export async function distantDrape(g){
  if(!g.index)return;
  if(!indices.has(g.index))indices.set(g.index,simplify(g).catch(()=>null));
  const index=await indices.get(g.index);
  if(!index)return;
  const reduced=new BufferGeometry().setIndex(index);
  for(const [name,a] of Object.entries(g.attributes))reduced.setAttribute(name,a);
  reduced.boundingBox=g.boundingBox;
  reduced.boundingSphere=g.boundingSphere;
  return reduced;
}
