// The dressed verge is a separate ribbon several centimetres above the
// terrain. It is intentionally excluded from the pedestrian collision
// index. Use its real faces for the windrows, in absolute city space.
export function vergeSurface(group,soil){
  if(!group)return soil;
  const cells=new Map(),cell=x=>Math.floor(x/8);
  group.traverse(m=>{
    if(!m.isMesh)return;
    const {index,attributes:{position:p}}=m.geometry;
    for(let i=0;i<(index??p).count;i+=3){
      const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
      const x=p.getX(a),y=p.getY(a),z=p.getZ(a);
      const u=p.getX(b)-x,v=p.getZ(b)-z,s=p.getX(c)-x,t=p.getZ(c)-z;
      const det=u*t-v*s;
      if(Math.abs(det)<1e-7)continue;
      const f={x,y,z,a:t/det,b:-s/det,c:-v/det,d:u/det,h:p.getY(b)-y,k:p.getY(c)-y};
      const right=cell(x+Math.max(0,u,s)),end=cell(z+Math.max(0,v,t));
      for(let col=cell(x+Math.min(0,u,s));col<=right;col++){
        for(let row=cell(z+Math.min(0,v,t));row<=end;row++){
          const key=col+row*2048;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(f);
        }
      }
    }
  });
  return (x,z)=>{
    let y=soil(x,z);
    const faces=cells.get(cell(x)+cell(z)*2048);
    if(faces)for(const f of faces){
      const u=(x-f.x)*f.a+(z-f.z)*f.b,v=(x-f.x)*f.c+(z-f.z)*f.d;
      if(u>=0&&v>=0&&u+v<=1)y=Math.max(y,f.y+f.h*u+f.k*v);
    }
    return y;
  };
}
