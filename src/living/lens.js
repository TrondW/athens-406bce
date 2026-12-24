// What a talk keeps clear for the picture. folk-life.js sets the wedge between
// the lens and the one who speaks; whatever else goes about the streets asks here.
export const lens={inside:null,shot:0};
/** inside(x,z,pad) or null when the talk is over. Counts every change of picture. */
export function setLens(inside){if(inside||lens.inside)lens.shot++;lens.inside=inside}

/** Does a cart and its ox reach into the picture? (x,z): the axle. (tx,tz): the way it goes. ahead: metres further on. */
export function cartInLens(x,z,tx,tz,ahead=0){
  if(!lens.inside)return false;
  for(let s=-1.4;s<=3.7;s+=.6)for(const o of [-.9,0,.9])if(lens.inside(x+tx*(s+ahead)-tz*o,z+tz*(s+ahead)+tx*o,.1))return true;
  return false;
}
/** At a change of picture a cart that stands in it is left out until the next. Otherwise it halts short of the edge. */
export function minded(c,{x,z,tx,tz}){
  if(c.shot!==lens.shot){c.shot=lens.shot;c.root.visible=!cartInLens(x,z,tx,tz)}
  return lens.inside!==null&&c.root.visible&&(cartInLens(x,z,tx,tz,.45)||cartInLens(x,z,tx,tz,1.0));
}
