// The lowest flight flares to meet the contour across the path.
// Treads on a given course stay level from one parapet to the other.
export function treadDepth(flight,x){
  if(!flight.depths)return flight.depth;
  const sections=flight.depths;
  let i=1;
  while(i<sections.length-1&&x>sections[i][0])i++;
  const [x0,d0]=sections[i-1],[x1,d1]=sections[i];
  return d0+(d1-d0)*(x-x0)/(x1-x0);
}

// Read finished surface heights before monument geometry is merged into
// city districts. The western stair stands well above the bare hillside.
export function stairSurface(profile,x,z){
  if(!profile || Math.abs(x-profile.x)>90 || Math.abs(z-profile.z)>90)return null;
  if(profile.ramp){
    const {from,wide,to,narrow,edges,height}=profile.ramp,dx=x-profile.x,dz=z-profile.z;
    const u=dx*profile.cos-dz*profile.sin,v=dx*profile.sin+dz*profile.cos;
    if(v<from||v>to||(v<wide?Math.abs(u)>narrow:u<edges[0]||u>edges[1]))return null;
    return height(v);
  }
  const {cos,sin,base,upper,lower,foot,landing}=profile;
  const dx=x-profile.x,dz=z-profile.z;
  const side=Math.abs(dx*cos-dz*sin),distance=dx*sin+dz*cos;
  if(distance<upper.from||side>upper.width)return null;
  if(distance>=upper.from+upper.rows.length*upper.depth&&distance<lower.from)return base+landing;
  const flight=distance<lower.from?upper:foot&&distance>=foot.from?foot:lower;
  if(side>flight.width)return null;
  const index=Math.floor((distance-flight.from)/treadDepth(flight,dx*cos-dz*sin));
  if(index<0||index>=flight.rows.length)return null;
  return base+flight.rows[index]+(side<flight.track?.01:0);
}

// Keep the walk destination and the survey lens together on the axis of
// the ramp. World axes are east and south in metres.
export const gatewayArrival={x:-185.907,z:-13.404,yaw:-1.36136,pitch:.21};
export const riverArrival={x:539,z:472,yaw:-1.51,pitch:-.118};
