// The gap between two blocks of ship-sheds at Zea, on a morning after the
// fleet of 406 has come home: a shingle beach with a storm line, one warship
// hauled half out, and what her crew has laid out to dry and to be counted.
//
// Attested: the sheds and their slips (Loven 2011), hulls hauled up stern
// first, gear counted by the dockyard officers in two classes, wooden (oars,
// steering oars, ladders, poles, mast, yards) and hanging (girding cables,
// sail, ropes, anchors): IG II2 1604-1632, with earlier lists in IG I3.
// Ours: that this gap was open beach, its shingle, and every place below.
//
// World metres, x east and inland, z south. Pure, so that the crowd, the
// walker and the tests can read it without a picture.

const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export const BEACH={x0:-6687,x1:-6635,z0:3842.3,z1:3884,centre:[-6656,3862]};
// The rear edge of the southern sheds runs away from the water.
const south=x=>3873.6+Math.max(0,x+6667)*.262;
/** How far inside the beach a point lies, in metres; below nothing it is outside. */
export function beachInside(x,z){
  const back=-6638.6+1.5*Math.sin(z*.41)+.9*Math.sin(z*1.07+2);
  return Math.min(x-BEACH.x0,back-x,z-BEACH.z0,south(x)-z);
}

/** The hauled-up trireme: middle of the hull, bow to the water, keel on the slope. */
export const HULL={x:-6667.2,z:3851.3,yaw:-Math.PI/2+.035,pitch:Math.atan(1/12),half:[2.35,17.4]};
export const BOAT={x:-6663.6,z:3864.6,yaw:-Math.PI/2-.22,half:[.95,3.1]};
// Oars drawn ashore lie side by side. One can walk over them.
export const OARS=[{x:-6654.4,z:3872.6,yaw:.10,high:.30,half:[.85,2.1]},{x:-6646.2,z:3876.6,yaw:1.35,high:.24,half:[.7,2.1]}];
// The hauling cable, made fast at the stern and carried up to the men.
export const CABLE={from:[-6649.5,4.2,3851.8],to:[-6634.4,.95,3853.6],sag:.70};
/** The cable in the air, 0 at the stern and 1 where it comes to the last man. `foot` is the soil there. */
export const cableAt=(t,foot)=>{const {from:[a,b,c],to:[d,e,f],sag}=CABLE;return [a+(d-a)*t,b+(foot+e-b)*t-sag*4*t*(1-t),c+(f-c)*t]};
export const SAIL={x:-6640.6,z:3864.6,yaw:1.42,wide:5.4,high:2.9};
export const FLATSAIL={x:-6644.6,z:3868.9,yaw:.3,half:[1.9,1.35]};
export const CART={x:-6635.4,z:3857.6,yaw:.6};
export const FIRES=[[-6643.6,3858.4],[-6653.6,3865.6],[-6638.0,3872.2]];
export const ROWS={x0:-6650.2,x1:-6635.6,z0:3843.4,z1:3846.9};

const local=(o,x,z)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),dx=x-o.x,dz=z-o.z;return [dx*c-dz*s,dx*s+dz*c]};
/** What lies on the soil here: shingle, a storm ridge, cusps cut by the last swell. */
export function shingle(x,z,soil){
  const inside=beachInside(x,z);if(inside<=0)return 0;
  const cusp=.5+.5*Math.sin(z*.83+.7*Math.sin(z*.31));
  const ridge=.10*Math.exp(-(((soil-1.18-.10*cusp)/.17)**2)),low=.045*Math.exp(-(((soil-.34-.12*cusp)/.10)**2));
  return step(0,1.3,inside)*(.035+ridge+low+.012*Math.sin(x*1.9+z*.7)*Math.sin(z*1.6-x*.6));
}
/** The height to walk on, or null where the beach has no say. */
export function beachSurface(x,z,ground){
  if(x<BEACH.x0||x>BEACH.x1||z<BEACH.z0||z>BEACH.z1)return null;
  if(beachInside(x,z)<=0)return null;
  const soil=ground(x,z);let top=soil+shingle(x,z,soil);
  for(const o of OARS){const [u,v]=local(o,x,z),e=Math.min(o.half[0]-Math.abs(u),o.half[1]-Math.abs(v));if(e>0)top+=o.high*step(0,.42,e)}
  return top;
}
/** Things that stop a body. */
export function beachObstacles(world){
  const box=(o,minY=-3,maxY=9)=>world.addOBB({cx:o.x,cz:o.z,rotY:o.yaw,halfW:o.half[0],halfD:o.half[1],minY,maxY,tag:'port:beach'});
  box(HULL,-3,4.6);box(BOAT,-1,2);box({...CART,half:[.72,1.05]},0,3);
  for(const s of [-1,1])world.addCylinder({cx:SAIL.x+s*SAIL.wide/2*Math.cos(SAIL.yaw),cz:SAIL.z-s*SAIL.wide/2*Math.sin(SAIL.yaw),radius:.16,minY:0,maxY:5,tag:'port:beach'});
  for(const [x,z] of FIRES)world.addCylinder({cx:x,cz:z,radius:.42,minY:-1,maxY:3,tag:'port:beach'});
}
/** Where feet and keels keep the grass down. */
export function beachTread(tread){
  for(let x=-6656;x<=-6638;x+=6)for(let z=3844;z<=3880;z+=6)if(beachInside(x,z)>-3)tread(x,z,8.5);
  for(let z=3846;z<=3882;z+=6){tread(-6634,z,9);tread(-6630,z,6)}
}

// The boy's way with the bag: under the hauling cable, down along the hull,
// through the edge of the water, over the oars, round the women, behind the
// sail and the water-seller's cart, and up to where the houses begin.
export const CHASE=[[-6646.6,3851.0],[-6648.2,3856.6],[-6658.2,3857.8],[-6659.4,3866.6],[-6665.2,3869.0],[-6660.4,3871.6],
  [-6654.4,3872.6],[-6649.4,3877.0],[-6643.0,3873.4],[-6637.2,3868.6],[-6637.0,3861.6],[-6631.4,3856.2],
  // North of the yard behind the beach, round the carter's cart, and down the outside of its wall.
  [-6631.5,3850.5],[-6629.5,3846.2],[-6621.5,3845.0],[-6618.8,3850.0],[-6622.5,3853.6],[-6630.4,3857.0],[-6630.6,3866.0],[-6629.0,3873.4],[-6619.0,3874.6],[-6613.8,3877.0],[-6620.0,3879.2]];
