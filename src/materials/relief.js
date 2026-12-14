// A procedural height is already evaluated on the surface. Offsetting
// texture UVs cannot change a signal defined in bind-space coordinates.
// Solve dP · gradient = dh in the tangent plane from screen derivatives.
// Positions and displacement are in metres, including under camera zoom.
import {cross,dFdx,dFdy,dot,max,normalView,normalize,positionView,sign,sqrt} from 'three/tsl';

export function surfaceRelief(height,metres,maxSlope=.28){
  const n=normalView;
  const dx=dFdx(positionView),dy=dFdy(positionView);
  const a=cross(dy,n),b=cross(n,dx);
  const det=dot(dx,a);
  const grad=a.mul(dFdx(height)).add(b.mul(dFdy(height))).mul(metres);
  // Limit at grazing angles and across subpixel triangles. In the
  // degenerate case sign(0) leaves the original normal intact.
  const scale=sign(det).div(sqrt(max(1e-24,
    det.mul(det).add(dot(grad,grad).div(maxSlope*maxSlope)))));
  return normalize(n.sub(grad.mul(scale)));
}
