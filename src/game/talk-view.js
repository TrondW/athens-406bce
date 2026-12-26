// Is somebody's face really in a picture? A close shot is made for the place
// where a head should be. Whether it is there, whole, inside the frame, clear
// of the dark bars and with nothing in between, is asked here, before the
// picture is used (B125: a door, out of focus, and nobody in front of it).
const REST=.25;
/** So far from the eyes of anybody whom the picture is not for, or the lens stands in his hair. */
export const ROOM=.36;
/** Where a point stands in the picture {eye,aim,fov}: [x,y] from -1 to 1, and how deep. */
export function project(f,p,aspect){
  let x=f.aim.x-f.eye.x,y=f.aim.y-f.eye.y,z=f.aim.z-f.eye.z;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
  const h=Math.hypot(x,z)||1e-6,rx=-z/h,rz=x/h,a=p.x-f.eye.x,b=p.y-f.eye.y,c=p.z-f.eye.z,deep=a*x+b*y+c*z,t=Math.tan(f.fov*Math.PI/360)*Math.max(deep,1e-3);
  // right = (rx,0,rz); up = right x forward
  return [(a*rx+c*rz)/(t*aspect),(a*-rz*y+b*(rz*x-rx*z)+c*rx*y)/t,deep];
}
/** head: his eyes. others: heads that must not stand before it. reach(a,b): the free share of the way from a to b.
 *  slack: so much farther out is still well, for a picture that is already there. */
export function shows(f,head,{aspect=16/9,reach=null,others=[],slack=0}={}){
  if(!(Number.isFinite(head.x)&&Number.isFinite(head.y)&&Number.isFinite(head.z)))return true; // nobody knows where he is: then nothing can be said
  const [x,y,deep]=project(f,head,aspect);if(!(deep>.45))return false;
  const t=Math.tan(f.fov*Math.PI/360)*deep;
  if(Math.abs(x)+.07/(t*aspect)>.98+slack||y+.13/t>.92+slack||y-.10/t<-.80-slack)return false;
  const dx=f.eye.x-head.x,dy=f.eye.y-head.y,dz=f.eye.z-head.z,d=Math.hypot(dx,dy,dz);
  for(const o of others){if(Math.hypot(f.eye.x-o.x,f.eye.y-o.y,f.eye.z-o.z)<ROOM)return false;const s=((o.x-head.x)*dx+(o.y-head.y)*dy+(o.z-head.z)*dz)/(d*d);if(s>.08&&s<1&&Math.hypot(head.x+dx*s-o.x,head.y+dy*s-o.y,head.z+dz*s-o.z)<.17)return false}
  // From a hand's breadth before the face: he may lean on a wall.
  if(reach&&d>REST+.05){const k=REST/d;if(reach({x:head.x+dx*k,y:head.y+dy*k,z:head.z+dz*k},f.eye)<.97)return false}
  return true;
}
