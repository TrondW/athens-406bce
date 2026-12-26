// The light of lamps is added after the picture (gl-optics-shaders.js). That pass knows only the depth, and out of depth
// every triangle is a flat facet: on walls nobody sees it, on a cheek or a shin it looks like cut glass. So what is round
// and comes near to the eye hands its own normal over in the fourth channel of the picture, which nothing else needs.
//
// The two halves of the normal are one whole number below 14,884, and each such number is one half float from 2 upwards:
// five bits of exponent, ten of mantissa. 1 is an ordinary surface and .25 a statue with shade of its own. A picture
// with eight bits a channel cuts all of it to 1, and then the lamps go by the depth as before.
export const STEPS=122;
/**
 * And one number between the two: hair. A thousand strands have a thousand slopes, half of them are not believed (below), and the lamps
 * made gold grains of the rest. Hair works out for itself what the lamps do to it (src/game/hero-hair-light.js); that pass gives it only
 * the light that comes from everywhere, the same for every strand, and hair can divide by that exactly.
 */
export const HAIR=1.5;
/**
 * Less than nothing: the same number, and this place has just moved over another, so what the pictures before show there is something else. A lid that falls over the
 * eye in four pictures lies where the white and the iris were, at the same depth and on the same head: the smoothing of the picture took them for the lid and spotted it grey.
 */
export const FRESH='gl_FragColor.a=-abs(gl_FragColor.a);';

export const packNormal=/* glsl */`
float ownNormal(vec3 n){
  n.xy/=max(1e-5,abs(n.x)+abs(n.y)+abs(n.z));
  // What is seen looks at the eye. The little that a pore turns away is taken for its mirror image.
  vec2 q=clamp(vec2(n.x+n.y,n.x-n.y),-1.,1.)*.5+.5;
  // A step is a degree or a little more. The grain keeps wide round things free of rings.
  float grain=fract(52.982919*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  ivec2 k=ivec2(clamp(floor(q*${STEPS-1}.+vec2(grain,fract(grain*7.13+.31))),0.,${STEPS-1}.));
  int whole=k.x*${STEPS}+k.y;
  return intBitsToFloat(((128+(whole>>10))<<23)|((whole&1023)<<13));
}
`;
export const hairMark=/* glsl */`
bool isHair(float mark){return abs(mark-${HAIR.toFixed(1)})<.004;}
`;
export const readNormal=hairMark+/* glsl */`
// The normal that the surface gave itself, or the flat one of the depth where there is none. Smoke or a leaf in front
// has mixed its own share into the channel: such a number says something else than the depth, and is not believed.
vec3 ownNormalOr(vec3 flat_,float mark){
  if(isHair(mark))return vec3(0.);
  mark=abs(mark);
  if(!(mark>=2.))return flat_;
  int bits=floatBitsToInt(mark),whole=((((bits>>23)&255)-128)<<10)|((bits>>13)&1023);
  vec2 q=(vec2(float(whole/${STEPS}),float(whole%${STEPS})))/${STEPS-1}.*2.-1.;
  vec3 n=vec3(q.x+q.y,q.x-q.y,0.)*.5;n.z=1.-abs(n.x)-abs(n.y);n=normalize(n);
  return dot(n,flat_)>.35?n:flat_;
}
`;
const hook='#include <dithering_fragment>';
/** Let a standard material hand over its normal. Not for what is see-through, nor for what fades by its fourth channel. */
export function attachOwnNormal(material){
  if(!material.isMeshStandardMaterial||material.transparent||material.alphaToCoverage||material.userData.ownNormal)return false;
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();material.userData.ownNormal=true;
  material.customProgramCacheKey=()=>key+'/own-normal-1';
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+packNormal).replace(hook,hook+'\ngl_FragColor.a=ownNormal(normal);');
  };
  return true;
}
