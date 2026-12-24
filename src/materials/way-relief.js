// The shape of a used gravel road: wheel ruts with raised shoulders, hollows,
// pressed stones. Within a dozen metres the eye's ray is followed down to that
// shape, so a rut hides its own floor, and a short ray to the sun gives it its
// shadow. Farther off only the slopes remain.
// Ruts lie at the gauge of the ox carts (cart-routes.js). Where they run deep
// and where the menders filled them is conjectural.
import {HALF_TRACK} from '../city/cart-routes.js';

export const wayFunctions=/* glsl */`
struct WayForm{vec2 side;float at,open,old,hollow,lod,pick,hard;};
float wyRut(float c,float deep){
  float d=abs(abs(c)-${HALF_TRACK.toFixed(2)}),s=(d-.185)/.075;
  return deep*(.30*exp(-s*s)-(1.-smoothstep(.020,.135,d)));
}
// Metres above the ribbon without the grain.
float wyForm(WayForm w,vec2 off){
  float c=w.at+dot(w.side,off);
  float h=wyRut(c,.040*w.open)+wyRut(c+4.35,.024*w.old)+wyRut(c+2.05,.013*w.old)-.030*w.hollow;
  return h;
}
float wyGrain(WayForm w,vec2 q){
  const float c=${Math.cos(1.17).toFixed(6)},s=${Math.sin(1.17).toFixed(6)};
  vec2 uv=mat2(c,-s,s,c)*q/2.3;float i=floor(w.pick+.5);
  return (textureLod(arGround,vec3(uv+fract(sin(vec2(i,i+7.3)*12.9898)*4375.85),5.),w.lod).a-.39)*.026*w.hard;
}
`;
