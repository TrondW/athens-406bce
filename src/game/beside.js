// Where a companion, on two legs or four, comes to stand when Lykos has been
// carried across the map: beside him, on free ground, with nothing between
// them, and out of the line from the lens to his back.
//
// The lens stands behind him, at (sin yaw, cos yaw) of the walker's own yaw.
const sides=[1.75,-1.75,1.3,-1.3,2.2,-2.2,2.7,-2.7,1.0,-1.0];
/**
 * free(x,z,r): may somebody of that radius stand there? taken: [{x,z,r}] others
 * who came along. Returns [x,z], or null when there is no room at all.
 */
export function beside({x,z,yaw=0,free=()=>true,radius=.3,gap=1.6,taken=[]}){
  for(const far of [1,1.35,.8,1.8,2.4])for(const a of sides){
    const d=gap*far,s=Math.sin(yaw+a),c=Math.cos(yaw+a),X=x+s*d,Z=z+c*d;
    if(taken.some(o=>Math.hypot(o.x-X,o.z-Z)<radius+(o.r??.3)+.15))continue;
    // Behind a wall is not beside him.
    let open=free(X,Z,radius);for(let k=.5;open&&k<d;k+=.35)open=free(x+s*k,z+c*k,.18);
    if(open)return [X,Z];
  }
  return null;
}
