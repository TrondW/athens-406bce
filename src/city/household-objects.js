import {Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {ensureStoneUV} from '../arch/temple-distance.js';

export const paint=(hex,gain=1)=>new Color(hex).multiplyScalar(gain).toArray();
const tau=Math.PI*2;

// A turned earthen vessel. Store the slip bands and soot at the rings,
// keeping a rolled lip, dark inside return and closed inner floor.
export function vessel(m,profile,count=20){
  let last;
  for(const [i,[radius,y,tint]] of profile.entries()){
    const a=profile[Math.max(0,i-1)],b=profile[Math.min(i+1,profile.length-1)];
    const ring=[],cap=[],floor=i===profile.length-1;
    for(let j=0;j<count;j++){
      const c=Math.cos(j*tau/count),s=Math.sin(j*tau/count);
      const r=radius*(1+.016*Math.sin(3*j*tau/count));
      ring.push(m.v(c*r,y,s*r,c*(b[1]-a[1]),a[0]-b[0],s*(b[1]-a[1]),
        paint(tint,.96+.04*Math.sin(j*.91))));
      // Flat bases and the bowl interior have their own axial normals.
      if(!i||floor)cap.push(m.v(c*r,y,s*r,0,floor?1:-1,0,paint(tint,.77)));
    }
    if(last)for(let j=0;j<count;j++){
      const k=(j+1)%count;
      m.q(last[j],ring[j],ring[k],last[k]);
    }
    for(let j=1;j<cap.length-1;j++){
      if(floor)m.t(cap[0],cap[j+1],cap[j]);
      else m.t(cap[0],cap[j],cap[j+1]);
    }
    last=ring;
  }
}

// Small painted props use linear RGB in the builder's first three
// auxiliary channels. Keep material instances shared where provided.
const tintedGeometry=m=>{
  const g=m.geometry(),{aux}=g.attributes,rgb=[];
  for(let i=0;i<aux.count;i++)rgb.push(aux.getX(i),aux.getY(i),aux.getZ(i));
  g.deleteAttribute('aux');
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  return g;
};
export const paintedGeometry=m=>{const g=tintedGeometry(m);ensureStoneUV(g);return g};
export function paintedMesh(m,name,material){
  const g=tintedGeometry(m);
  const mat=material??new MeshStandardMaterial({name,side:DoubleSide,vertexColors:true,roughness:.86});
  if(material)ensureStoneUV(g);
  const mesh=new Mesh(g,mat);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
