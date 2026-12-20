// Keep the same footprint for permanent trees and the worker's grass.
// The two vineyard plots bracket the Kerameikos kiln compound.
export function isInsideKerameikosFarmOrKilns(x,z,pad=0){
  if(x> -662-pad&&x< -618+pad&&z> -836-pad&&z< -806+pad)return true;
  if(x> -700-pad&&x< -590+pad&&z> -892-pad&&z< -838+pad)return true;
  return x> -815-pad&&x< -775+pad&&z> -852-pad&&z< -820+pad;
}

// The stair approach extends beyond the circular civic reservation.
export function agraiApproach(x,z){
  return x>752&&x<795&&z>424&&z<448;
}

// Pure coordinates shared by the roadside stone and planting worker.
export const itonianOffering={x:143.46,z:652.46,rotY:Math.atan2(95,345),halfW:.66,halfD:.56};
const offeringRadius=Math.hypot(itonianOffering.halfW,itonianOffering.halfD);
export function nearItonianOffering(x,z,pad=.5){
  return (x-itonianOffering.x)**2+(z-itonianOffering.z)**2<(offeringRadius+pad)**2;
}
