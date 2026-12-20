import { sin, time, positionLocal, uv, vec3 } from 'three/tsl';

// Cloth, ribbons and leafy ties share one wind field. The second UV
// component measures travel and vanishes along a rigid seam or support.
export function festivalWind(material){
  material.userData.festivalWind=true;
  const breeze=time.mul(2.65).add(positionLocal.x.mul(1.6)).add(positionLocal.y.mul(5.2));
  const sway=sin(breeze).mul(.09).add(sin(breeze.mul(.57)).mul(.18));
  material.positionNode=positionLocal.add(vec3(sway.mul(.5),sway.mul(.15),sway).mul(uv().y));
  return material;
}
