// Find which of many turned boxes {x,z,yaw,w,d} (half sizes) hold a point.
export function placeAt(boxes,size=16){
  const grid=new Map();
  for(const o of boxes){
    const c=Math.abs(Math.cos(o.yaw)),s=Math.abs(Math.sin(o.yaw)),a=c*o.w+s*o.d,b=s*o.w+c*o.d;
    for(let i=Math.floor((o.x-a)/size);i<=Math.floor((o.x+a)/size);i++)
      for(let j=Math.floor((o.z-b)/size);j<=Math.floor((o.z+b)/size);j++){
        const key=i*4096+j;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(o);
      }
  }
  return (x,z,pad=0)=>(grid.get(Math.floor(x/size)*4096+Math.floor(z/size))??[]).filter(o=>{
    const u=x-o.x,v=z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    return Math.abs(u*c-v*s)<=o.w+pad&&Math.abs(u*s+v*c)<=o.d+pad;
  });
}
