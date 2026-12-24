// Straight array loops for the seven geometry calls the city makes millions of
// times while it is built. Three reads and writes each vertex through a vector
// and four method calls. The arithmetic and its order are unchanged, so the
// results are the same to the last bit (test/fast-geometry.test.mjs).
import {Box3,BufferAttribute,BufferGeometry,Sphere} from 'three';
const plain=a=>a&&a.array instanceof Float32Array&&a.itemSize===3&&!a.normalized&&!a.isInterleavedBufferAttribute;
const A=BufferAttribute.prototype,G=BufferGeometry.prototype;
const slow={applyMatrix4:A.applyMatrix4,applyNormalMatrix:A.applyNormalMatrix,computeVertexNormals:G.computeVertexNormals,normalizeNormals:G.normalizeNormals,
  computeBoundingSphere:G.computeBoundingSphere,toNonIndexed:G.toNonIndexed,setFromBufferAttribute:Box3.prototype.setFromBufferAttribute};
export const original=slow;

function unit(a,n){
  for(let i=0;i<n;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1);
    a[i]=x*s;a[i+1]=y*s;a[i+2]=z*s;
  }
}
export function install(){
  A.applyMatrix4=function(m){
    if(!plain(this))return slow.applyMatrix4.call(this,m);
    const a=this.array,n=this.count*3,e=m.elements;
    const e0=e[0],e1=e[1],e2=e[2],e3=e[3],e4=e[4],e5=e[5],e6=e[6],e7=e[7],e8=e[8],e9=e[9],e10=e[10],e11=e[11],e12=e[12],e13=e[13],e14=e[14],e15=e[15];
    for(let i=0;i<n;i+=3){
      const x=a[i],y=a[i+1],z=a[i+2],w=1/(e3*x+e7*y+e11*z+e15);
      a[i]=(e0*x+e4*y+e8*z+e12)*w;
      a[i+1]=(e1*x+e5*y+e9*z+e13)*w;
      a[i+2]=(e2*x+e6*y+e10*z+e14)*w;
    }
    return this;
  };
  A.applyNormalMatrix=function(m){
    if(!plain(this))return slow.applyNormalMatrix.call(this,m);
    const a=this.array,n=this.count*3,e=m.elements;
    const e0=e[0],e1=e[1],e2=e[2],e3=e[3],e4=e[4],e5=e[5],e6=e[6],e7=e[7],e8=e[8];
    for(let i=0;i<n;i+=3){
      const x=a[i],y=a[i+1],z=a[i+2];
      const u=e0*x+e3*y+e6*z,v=e1*x+e4*y+e7*z,w=e2*x+e5*y+e8*z,s=1/(Math.sqrt(u*u+v*v+w*w)||1);
      a[i]=u*s;a[i+1]=v*s;a[i+2]=w*s;
    }
    return this;
  };
  G.normalizeNormals=function(){
    const a=this.attributes.normal;
    if(plain(a))unit(a.array,a.count*3);else slow.normalizeNormals.call(this);
  };
  G.computeVertexNormals=function(){
    const P=this.attributes.position;let N=this.attributes.normal;const index=this.index;
    if(!plain(P)||(N&&N.count===P.count&&!plain(N))||(index&&index.normalized))return slow.computeVertexNormals.call(this);
    if(!N||N.count!==P.count)this.setAttribute('normal',N=new BufferAttribute(new Float32Array(P.count*3),3));
    else N.array.fill(0,0,N.count*3);
    const p=P.array,q=N.array,at=index?.array,n=index?index.count:P.count;
    for(let i=0;i<n;i+=3){
      const a=3*(at?at[i]:i),b=3*(at?at[i+1]:i+1),c=3*(at?at[i+2]:i+2);
      const bx=p[b],by=p[b+1],bz=p[b+2];
      const ux=p[c]-bx,uy=p[c+1]-by,uz=p[c+2]-bz,vx=p[a]-bx,vy=p[a+1]-by,vz=p[a+2]-bz;
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      if(at){
        // Read all three before writing, as Three does for a folded triangle.
        const ax=q[a]+x,ay=q[a+1]+y,az=q[a+2]+z,dx=q[b]+x,dy=q[b+1]+y,dz=q[b+2]+z,fx=q[c]+x,fy=q[c+1]+y,fz=q[c+2]+z;
        q[a]=ax;q[a+1]=ay;q[a+2]=az;q[b]=dx;q[b+1]=dy;q[b+2]=dz;q[c]=fx;q[c+1]=fy;q[c+2]=fz;
      }else{
        q[a]=q[b]=q[c]=x;q[a+1]=q[b+1]=q[c+1]=y;q[a+2]=q[b+2]=q[c+2]=z;
      }
    }
    unit(q,N.count*3);
    N.needsUpdate=true;
  };
  Box3.prototype.setFromBufferAttribute=function(a){
    if(!plain(a))return slow.setFromBufferAttribute.call(this,a);
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;const p=a.array;
    for(let i=0,n=a.count*3;i<n;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2];
      x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);
    }
    this.min.set(x0,y0,z0);this.max.set(x1,y1,z1);return this;
  };
  const box=new Box3();
  G.computeBoundingSphere=function(){
    const P=this.attributes.position;
    if(!plain(P)||this.morphAttributes.position)return slow.computeBoundingSphere.call(this);
    const s=this.boundingSphere??=new Sphere(),c=box.setFromBufferAttribute(P).getCenter(s.center),{x,y,z}=c,p=P.array;let most=0;
    for(let i=0,n=P.count*3;i<n;i+=3){const u=x-p[i],v=y-p[i+1],w=z-p[i+2];most=Math.max(most,u*u+v*v+w*w)}
    s.radius=Math.sqrt(most);
    if(isNaN(s.radius))slow.computeBoundingSphere.call(this);
  };
  G.toNonIndexed=function(){
    if(!this.index||Object.keys(this.morphAttributes).length||Object.values(this.attributes).some(a=>a.isInterleavedBufferAttribute||a.isGLBufferAttribute))return slow.toNonIndexed.call(this);
    const g=new BufferGeometry(),at=this.index.array,n=at.length;
    for(const name in this.attributes){
      const {array:from,itemSize:k,normalized}=this.attributes[name],to=new from.constructor(n*k);
      if(k===3)for(let i=0,j=0;i<n;i++,j+=3){const s=3*at[i];to[j]=from[s];to[j+1]=from[s+1];to[j+2]=from[s+2]}
      else if(k===2)for(let i=0,j=0;i<n;i++,j+=2){const s=2*at[i];to[j]=from[s];to[j+1]=from[s+1]}
      else for(let i=0,j=0;i<n;i++)for(let s=k*at[i],e=s+k;s<e;)to[j++]=from[s++];
      g.setAttribute(name,new BufferAttribute(to,k,normalized));
    }
    g.morphTargetsRelative=this.morphTargetsRelative;
    for(const {start,count,materialIndex} of this.groups)g.addGroup(start,count,materialIndex);
    return g;
  };
}
install();
