// A place is made once, on level ground, and leaned with the slope where it stands. Where the slope
// bends, on the bank of a brook for instance, its stones would hang in the air on one side and be
// buried on the other (B278). Here each piece of it is let down to the drawn ground by itself: a
// stone, a jar, a beam moves as a whole, a long one lies on the ground under its two bearings.
const known=new WeakMap();
/** The separate pieces of a kit model: `of` gives the piece of each vertex, `box` x0, x1, z0, z1, y0 of each piece. */
export function pieces(geometry){
  const had=known.get(geometry);if(had)return had;
  const p=geometry.attributes.position,n=p.count,index=geometry.index?.array,size=2**Math.ceil(Math.log2(2*n+2)),table=new Int32Array(size).fill(-1),up=new Int32Array(n);
  const X=new Int32Array(n),Y=new Int32Array(n),Z=new Int32Array(n),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=0;i<n;i++){
    const x=X[i]=Math.round(p.getX(i)*5000),y=Y[i]=Math.round(p.getY(i)*5000),z=Z[i]=Math.round(p.getZ(i)*5000);
    let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&(size-1);
    while(table[h]>=0&&(X[table[h]]!==x||Y[table[h]]!==y||Z[table[h]]!==z))h=h+1&(size-1);
    if(table[h]<0)table[h]=i;up[i]=table[h];
  }
  const m=index?index.length:n;
  for(let t=0;t<m;t+=3){const a=root(index?index[t]:t),b=root(index?index[t+1]:t+1);up[b]=a;const c=root(index?index[t+2]:t+2);up[c]=root(a)}
  const name=new Int32Array(n).fill(-1),of=new Int32Array(n),box=[];
  for(let i=0;i<n;i++){
    const r=root(i);if(name[r]<0){name[r]=box.length;box.push([1e9,-1e9,1e9,-1e9,1e9])}
    const b=box[of[i]=name[r]],x=p.getX(i),z=p.getZ(i);
    if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;if(z<b[2])b[2]=z;if(z>b[3])b[3]=z;b[4]=Math.min(b[4],p.getY(i));
  }
  const out={of,box};known.set(geometry,out);return out;
}
/** How far the ground lies above (or below) the leaned floor of `mesh`, at x, z of its own frame. */
export function floorGap(mesh,ground){
  mesh.updateMatrix();const e=mesh.matrix.elements;
  return (x,z)=>(ground(e[0]*x+e[8]*z+e[12],e[2]*x+e[10]*z+e[14])-(e[1]*x+e[9]*z+e[13]))/e[5];
}
/** The model as it lies at this one place. The caller disposes of it. */
export function settled(geometry,mesh,ground){
  const {of,box}=pieces(geometry),gap=floorGap(mesh,ground),out=geometry.clone(),p=out.attributes.position;
  // Neighbours ask for the same ground again and again.
  const seen=new Map(),step=.2,node=(i,j)=>{const k=i*4096+j;let v=seen.get(k);if(v===undefined)seen.set(k,v=gap(i*step,j*step));return v};
  const at=(x,z)=>{const i=Math.floor(x/step),j=Math.floor(z/step),u=x/step-i,v=z/step-j;return (node(i,j)*(1-u)+node(i+1,j)*u)*(1-v)+(node(i,j+1)*(1-u)+node(i+1,j+1)*u)*v};
  const lay=box.map(([x0,x1,z0,z1])=>{
    const x=(x0+x1)/2,z=(z0+z1)/2,a=Math.max(.02,.35*(x1-x0)),b=Math.max(.02,.35*(z1-z0)),w=at(x-a,z),e=at(x+a,z),n=at(x,z-b),s=at(x,z+b);
    // A long piece rests on its bearings, a broad one on all four sides.
    const long=a>3*b?(w+e)/2:b>3*a?(n+s)/2:(w+e+n+s)/4;
    return [x,z,long,(e-w)/(2*a),(s-n)/(2*b)];
  });
  for(let i=0;i<p.count;i++){const [x,z,h,u,v]=lay[of[i]];p.setY(i,p.getY(i)+h+u*(p.getX(i)-x)+v*(p.getZ(i)-z))}
  p.needsUpdate=true;out.boundingBox=null;out.boundingSphere=null;return out;
}
