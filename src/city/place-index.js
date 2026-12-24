// Find which of many turned boxes {x,z,yaw,w,d} (half sizes) hold a point.
const NOTHING=Object.freeze([]);
export function placeAt(boxes,size=16){
  const grid=new Map(),turned=new Map();
  for(const o of boxes){
    const c=Math.abs(Math.cos(o.yaw)),s=Math.abs(Math.sin(o.yaw)),a=c*o.w+s*o.d,b=s*o.w+c*o.d;
    for(let i=Math.floor((o.x-a)/size);i<=Math.floor((o.x+a)/size);i++)
      for(let j=Math.floor((o.z-b)/size);j<=Math.floor((o.z+b)/size);j++){
        const key=i*4096+j;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(o);
      }
  }
  for(const list of grid.values())for(const o of list)if(!turned.has(o))turned.set(o,[Math.cos(o.yaw),Math.sin(o.yaw)]);
  // Asked for every foot in every picture: nothing is made when nothing lies there.
  return (x,z,pad=0)=>{
    const near=grid.get(Math.floor(x/size)*4096+Math.floor(z/size));if(near===undefined)return NOTHING;
    let found=NOTHING;
    for(let i=0;i<near.length;i++){
      const o=near[i],u=x-o.x,v=z-o.z,t=turned.get(o),c=t[0],s=t[1];
      if(Math.abs(u*c-v*s)<=o.w+pad&&Math.abs(u*s+v*c)<=o.d+pad){if(found===NOTHING)found=[];found.push(o)}
    }
    return found;
  };
}
