// May two people talk from where they stand? A call goes over a wall, a
// conversation does not (B097). Used by every errand of the story.
/** from: [x,feet,z]; to: [x,z]. Whoever sits on a bench or leans on a wall is not hidden by it. */
export function free({collision,ground,clear},[x,y,z],[a,b]){
  const d=Math.hypot(a-x,b-z);if(d<.6)return true;
  const g=ground(a,b),k=Math.max(0,d-.55)/d,X=x+(a-x)*k,Z=z+(b-z)*k;
  // Whoever sells out of a booth stands in the middle of something solid: then being near is enough.
  if(collision?.raycastCameraArm&&collision.raycastCameraArm(a,g+1.2,b,a+.02,g+1.2,b,.01)<.999)return d<2.8;
  for(const h of [1.5,1.02])if(collision?.raycastCameraArm&&collision.raycastCameraArm(x,y+h,z,X,g+h,Z,.03)<.999)return false;
  // Within two steps a table may stand between them; further off he has to be able to come nearer.
  if(d>2.1){const m=(d-1.7)/d;if(!clear([x,z],[x+(a-x)*m,z+(b-z)*m]))return false}
  return true;
}
