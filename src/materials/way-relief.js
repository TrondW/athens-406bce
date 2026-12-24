// The shape of a used gravel road: wheel ruts with raised shoulders, hollows,
// pressed stones, a row of field stones along the edge. Within a dozen metres
// the eye's ray is followed down to that shape, so a rut hides its own floor
// and a stone its far side, and a short ray to the sun gives each its shadow.
// Farther off only the slopes remain.
// Ruts lie at the gauge of the ox carts (cart-routes.js). Where they run deep,
// where the menders filled them and where edge stones are lost is conjectural.
import {HALF_TRACK} from '../city/cart-routes.js';

export const wayFunctions=/* glsl */`
struct WayForm{vec4 at;vec2 side,on,away;float open,old,hollow,rim,lod,pick,hard;};
float wyRut(float c,float deep){
  float d=abs(abs(c)-${HALF_TRACK.toFixed(2)}),s=(d-.185)/.075;
  return deep*(.30*exp(-s*s)-(1.-smoothstep(.020,.135,d)));
}
// Rough field stones set along the edge: .x the stone, .y its own number.
vec2 wyStones(float brink,float along,float keep){
  float s=along/.46,i=floor(s),r=ahHash(vec2(i,7.)),t=ahHash(vec2(i,19.));
  // Each lies a little askew, tapers to one end and has lost its corners.
  float a=(s-i-.5)*.46+.05*(t-.5),b=brink-.24-.10*(t-.5)-(r-.5)*.55*(s-i-.5)*.46;
  vec2 q=abs(vec2(a,b*(1.+1.6*(t-.5)*a)))-vec2(.085+.075*r,.030+.055*t);
  q+=.007*sin(vec2(b,a)*(13.+9.*r)+6.*t);
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.062;
  return vec2((1.-smoothstep(-.042,.004,d))*step(1.-keep,ahHash(vec2(i,43.))),r);
}
// Metres above the ribbon without the grain.
float wyForm(WayForm w,vec2 off){
  float c=w.at.x+dot(w.side,off);
  float h=wyRut(c,.040*w.open)+wyRut(c+4.35,.024*w.old)+wyRut(c+2.05,.013*w.old)-.030*w.hollow;
  if(w.rim>0.)h+=.044*wyStones(w.at.y-dot(w.away,off),w.at.z+dot(w.on,off),w.rim).x;
  return h;
}
float wyGrain(WayForm w,vec2 q){
  const float c=${Math.cos(1.17).toFixed(6)},s=${Math.sin(1.17).toFixed(6)};
  vec2 uv=mat2(c,-s,s,c)*q/2.3;float i=floor(w.pick+.5);
  return (textureLod(arGround,vec3(uv+fract(sin(vec2(i,i+7.3)*12.9898)*4375.85),5.),w.lod).a-.39)*.026*w.hard;
}
`;
