// The simplified bark and the foliage arrive as separate GLB primitives.
// Match the wood to the actual crown, keeping the roots on the planting
// location. A bounding-box midpoint includes outstretched branches.
import { BufferGeometry, Float32BufferAttribute, BufferAttribute } from 'three/webgpu';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

export function distantTrunk(bark, crown) {
  const pos=[], uv=[], normals=[], index=[];
  const height=crown.max.y-crown.min.y;
  const rx=(crown.max.x-crown.min.x)/2, rz=(crown.max.z-crown.min.z)/2;
  const wide=(rx+rz)/2;
  const cx=crown.min.x+rx, cz=crown.min.z+rz;
  const cypress=height>wide*2.4;
  const r=cypress ? .23 : Math.min(.53, .235+.045*wide);
  const base=[0,Math.min(-.95,bark.min.y),0];
  const fork=[cx*.25+.077,Math.max(.86,crown.min.y*.68),cz*.25-.053];
  const tip=[cx,crown.min.y+height*.49,cz];

  function loft(points,radii,sides,phase) {
    const first=pos.length/3;
    for(let j=0;j<points.length;j++) {
      const [x,y,z]=points[j];
      const before=points[Math.max(j-1,0)],after=points[Math.min(j+1,points.length-1)];
      const deltaY=after[1]-before[1];
      const slope=(radii[Math.max(0,j-1)]-radii[Math.min(j+1,radii.length-1)])/deltaY;
      for(let i=0;i<=sides;i++){
        const theta=2*Math.PI*i/sides+phase;
        const u=Math.cos(theta),v=Math.sin(theta);
        const ny=slope-(u*(after[0]-before[0])+v*(after[2]-before[2]))/deltaY;
        const n=Math.hypot(1,ny);
        pos.push(x+u*radii[j],y,z+v*radii[j]);
        normals.push(u/n,ny/n,v/n);
        uv.push(i/sides,y*.38);
        if(j&&i) {
          const a=first+(j-1)*(sides+1)+i-1,b=a+1,c=a+sides+1,d=c+1;
          index.push(a,d,b,a,c,d);
        }
      }
    }
  }
  if(cypress)loft([base,tip],[r,.08],6,0);
  else {
    loft([base,fork,tip],[r,r*.56,r*.17],5,.2);
    // The outer sprays need visible support under the open parasol of
    // a pine. Forks climb into, rather than stopping at, the lower leaves.
    for(const angle of [.84,3.47]){
      const bough=[cx+rx*.44*Math.cos(angle),crown.min.y+height*.34,cz+rz*.44*Math.sin(angle)];
      loft([fork,bough],[r*.43,r*.092],3,angle);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// Keep one fixed index buffer for secondary bark at all viewing distances.
// The root flare, silhouette extrema and bark seams are retained. Reuse
// the original attributes so branch colour, UVs and gusts stay in register.
// Neither the hero trees nor the shadow-casting canopy pass through here.
const ready = MeshoptSimplifier.supported && MeshoptSimplifier.ready.then(()=>true,()=>false);

export async function secondaryBark(geometry) {
  const {position,normal}=geometry.attributes;
  if(!(await ready)||!geometry.index||geometry.index.count<3000||
    !(position.array instanceof Float32Array)||!(normal?.array instanceof Float32Array))return geometry;
  try {
    const keep=new Uint8Array(position.count);
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    for(let i=0;i<keep.length;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(y<=1.5||x===min.x||x===max.x||y===max.y||z===min.z||z===max.z)keep[i]=1;
    }
    const indices=geometry.index.array;
    const [simplified,error]=MeshoptSimplifier.simplifyWithAttributes(
      indices,position.array,3,normal.array,3,[.003,.003,.003],keep,
      3*Math.floor(indices.length*.32/3),.012,['ErrorAbsolute']);
    if(!simplified.length||simplified.length>=indices.length||error>.0121)return geometry;
    const result=new BufferGeometry();
    for(const [key,attribute] of Object.entries(geometry.attributes))result.setAttribute(key,attribute);
    result.setIndex(new BufferAttribute(simplified,1));
    result.boundingBox=geometry.boundingBox.clone();
    if(geometry.boundingSphere)result.boundingSphere=geometry.boundingSphere.clone();
    return result;
  } catch(error) {
    console.warn('Using the original tree bark',error);
    return geometry;
  }
}
