// Read finished surface heights before monument geometry is merged into
// city districts. The western stair stands well above the bare hillside.
export function stairSurface(profile,x,z){
  if(!profile || Math.abs(x-profile.x)>90 || Math.abs(z-profile.z)>90)return null;
  const {cos,sin,base,upper,lower,landing}=profile;
  const dx=x-profile.x,dz=z-profile.z;
  const side=Math.abs(dx*cos-dz*sin),distance=dx*sin+dz*cos;
  if(distance<upper.from||side>upper.width)return null;
  if(distance>=upper.from+upper.rows.length*upper.depth&&distance<lower.from)return base+landing;
  const flight=distance<lower.from?upper:lower;
  if(side>flight.width)return null;
  const index=Math.floor((distance-flight.from)/flight.depth);
  if(index<0||index>=flight.rows.length)return null;
  return base+flight.rows[index]+(side<flight.track?.01:0);
}

// Keep the walk destination and the survey lens together on the centre
// track below the landing. World axes are east and south in metres.
export const gatewayArrival={x:-191.54,z:-13.9,yaw:-1.36136,pitch:.21};
export const riverArrival={x:539,z:472,yaw:-1.51,pitch:-.118};
