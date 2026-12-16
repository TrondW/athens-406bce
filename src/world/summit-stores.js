// Small work areas along the south edge of the plateau. These are scenic
// choices. Keep the western stair landing and the Brauronion wall clear.
export const summitStores=[
  {x:-77,z:22,n:3,yaw:.26},
  {x:-60,z:25,n:4,yaw:.15},
  {x:-83,z:4,n:2,yaw:-.32},
];

// Ring-foot jars and painted pairs have different footprints. Keep two
// shallow ranks with a working gap between the smaller vessels.
export function storeLayout({x,z,n,yaw}){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(x0,z0)=>[x+c*x0+s*z0,z-s*x0+c*z0];
  const back=Array.from({length:n},(_,i)=>at(.76*(i-(n-1)/2),.38+.045*Math.sin(i*4)));
  const front=Array.from({length:n+2},(_,i)=>at(.56*(i-(n+1)/2),-.36+.046*Math.cos(i*2)));
  const [a,b]=at(.76*(n-1)/2+.79,.31);
  return {back,front,painted:[a,b,yaw+.54*n]};
}
