// Project the actual low courses onto the two paved courts before their
// meshes are batched. No sunlight is baked into this ambient visibility.
import {DataTexture,RedFormat,LinearFilter,LinearMipMapLinearFilter,Matrix4,Vector3,Box3} from 'three/webgpu';

const density=16;
export const courtBounds={x:-126,z:-52,width:96,depth:64};
const {x:x0,z:z0,width,depth}=courtBounds, w=width*density,h=depth*density;

export function summitContact(sculpture,ground){
  const mask=new Uint8Array(w*h);
  // All triangles contribute at their real orientation. Long narrow bases
  // would cast a conspicuous rectangular patch if we used their AABBs.
  function project(a,b,c){
    if(Math.min(a.y,b.y,c.y)>1.15||Math.max(a.y,b.y,c.y)<-.28)return;
    const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z;
    const det=dx*ez-dz*ex;
    if(Math.abs(det)<1e-5)return;
    const lo=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));
    const hi=Math.min(w-1,Math.floor(Math.max(a.x,b.x,c.x)));
    const near=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z)));
    const far=Math.min(h-1,Math.floor(Math.max(a.z,b.z,c.z)));
    for(let z=near;z<=far;z++)for(let x=lo;x<=hi;x++){
      const u=((x-a.x)*ez-(z-a.z)*ex)/det,v=((z-a.z)*dx-(x-a.x)*dz)/det;
      if(u< -1e-5||v< -1e-5||u+v>1.00001)continue;
      const y=a.y+u*(b.y-a.y)+v*(c.y-a.y);
      const weight=Math.max(0,1-Math.max(0,y-.24)/1.12);
      const k=z*w+x;
      if(y>=-.42)mask[k]=Math.max(mask[k],Math.round(255*weight));
    }
  }
  const bounds=new Box3(),centre=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3(),mat=new Matrix4();
  function draw(geo,world){
    if(!geo.boundingBox)geo.computeBoundingBox();
    bounds.copy(geo.boundingBox).applyMatrix4(world);
    if(bounds.max.x<x0||bounds.min.x>x0+width||bounds.max.z<z0||bounds.min.z>z0+depth)return;
    bounds.getCenter(centre);
    const level=ground(centre.x,centre.z);
    if(bounds.min.y>level+1.8 || bounds.max.y<level-1.2)return;
    const pos=geo.attributes.position,ids=geo.index?.array;
    function vertex(v,i){
      v.fromBufferAttribute(pos,ids?ids[i]:i).applyMatrix4(world);
      v.x=(v.x-x0)*density-.5;
      v.y-=level;
      v.z=(v.z-z0)*density-.5;
      return v;
    }
    const n=ids?.length??pos.count;
    for(let i=0;i<n;i+=3)project(vertex(a,i),vertex(b,i+1),vertex(c,i+2));
  }
  sculpture.updateMatrixWorld(true);
  sculpture.traverse(o=>{
    if(!o.isMesh || !o.geometry.attributes.position)return;
    if(!o.isInstancedMesh)return draw(o.geometry,o.matrixWorld);
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,mat);
      draw(o.geometry,mat.premultiply(o.matrixWorld));
    }
  });
  // A tight contact edge and wider penumbra. Transparent border pixels
  // prevent clamp-to-edge samples from leaking outside the paved area.
  const scratch=new Uint8Array(mask.length);
  function blur(src,dst,n,lines,stride,step,radius){
    for(let row=0;row<lines;row++){
      let sum=0;
      for(let i=-radius;i<n;i++){
        if(i+radius<n)sum+=src[row*step+(i+radius)*stride];
        if(i>radius)sum-=src[row*step+(i-radius-1)*stride];
        if(i>=0)dst[row*step+i*stride]=Math.round(sum/(2*radius+1));
      }
    }
  }
  function soften(data,r){
    blur(data,scratch,w,h,1,w,r);
    blur(scratch,data,h,w,w,1,r);
  }
  soften(mask,2);
  const broad=mask.slice();
  soften(broad,6);
  soften(broad,6);
  for(let i=0;i<mask.length;i++){
    const x=i%w;
    mask[i]=x<2||x>w-3||i<2*w||i>=(h-2)*w?0:Math.round(.56*mask[i]+.44*broad[i]);
  }
  const tex=new DataTexture(mask,w,h,RedFormat);
  tex.name='Acropolis · monument contact';
  tex.generateMipmaps=true;
  tex.magFilter=LinearFilter;
  tex.minFilter=LinearMipMapLinearFilter;
  tex.needsUpdate=true;
  return tex;
}
