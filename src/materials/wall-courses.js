// Squared blocks for the soft limestone walls of the public buildings.
//
// Merged monument walls arrive as large flat faces with nothing to say how
// they were built. Measure each face once: metres along it, metres above its
// own foot, and a block that divides the face exactly, so courses finish at
// the top and every corner closes on a whole or half block. Regular courses
// of about half a metre follow common fifth-century practice. The individual
// block sizes are ours unless a building's own report gives them.
import * as T from 'three';

export const COURSE={height:.48,length:2.45,minHeight:.85,minLength:.7};
export const coursedStone=/^stone:(?:poros|limestone)$/;

export function layCourses(mesh) {
  const g=mesh.geometry;
  if(mesh.isInstancedMesh||mesh.isSkinnedMesh||g.attributes.bond||g.userData.uncoursed)return !!g.attributes.bond;
  const P=g.attributes.position,N=g.attributes.normal,aux=g.attributes.aux;
  if(!P||!N||g.isInstancedBufferGeometry)return false;
  const count=P.count,index=g.index?.array,n=index?.length??count,link=new Int32Array(count);
  for(let i=0;i<count;i++)link[i]=i;
  const root=i=>{while(link[i]!==i){link[i]=link[link[i]];i=link[i]}return i};
  for(let i=0;i<n;i+=3){
    const a=root(index?index[i]:i),b=root(index?index[i+1]:i+1),c=root(index?index[i+2]:i+2);
    link[b]=a;link[root(c)]=a;
  }
  // foot, top, start, end, normal x and z, whether the patch is one flat wall
  const faces=new Map();
  for(let i=0;i<count;i++){
    const r=root(i),nx=N.getX(i),nz=N.getZ(i);
    let f=faces.get(r);
    if(!f){
      const l=Math.hypot(nx,nz)||1;
      faces.set(r,f={foot:1e9,top:-1e9,from:1e9,to:-1e9,x:nx/l,z:nz/l,flat:l>.98});
    }
    if(!f.flat)continue;
    if(nx*f.x+nz*f.z<.999||(aux&&aux.getW(i)>=2.8)){f.flat=false;continue}
    const y=P.getY(i),u=P.getX(i)*f.z-P.getZ(i)*f.x;
    f.foot=Math.min(f.foot,y);f.top=Math.max(f.top,y);
    f.from=Math.min(f.from,u);f.to=Math.max(f.to,u);
  }
  let any=false;
  for(const f of faces.values()){
    const H=f.top-f.foot,L=f.to-f.from;
    if(!f.flat||H<COURSE.minHeight||L<COURSE.minLength){f.flat=false;continue}
    any=true;
    f.h=H/Math.max(1,Math.round(H/COURSE.height));
    f.w=L/Math.max(1,Math.round(L/(f.h*COURSE.length)));
  }
  if(!any){g.userData.uncoursed=true;return false}
  const bond=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    const f=faces.get(root(i));
    if(f.flat)bond.set([P.getX(i)*f.z-P.getZ(i)*f.x-f.from,P.getY(i)-f.foot,f.h,f.w],i*4);
  }
  g.setAttribute('bond',new T.BufferAttribute(bond,4));
  return true;
}
