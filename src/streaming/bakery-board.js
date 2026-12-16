// Local metres on the kneading plank. Keep utensils inside its front edge,
// with the hopper scoop upright between loaves, away from the fruit.
import {LatheGeometry,Vector2,SphereGeometry} from 'three/webgpu';
const turn=profile=>new LatheGeometry(profile.map(p=>new Vector2(...p)),20);
export const board={x:1.92,y:.84*.88+.028,z:.65,w:.58,d:1.34,yaw:.06};

export function bakeryBoard(){
  const {x,y,z}=board;
  const pin=turn([[0,-.18],[.009,-.18],[.011,-.172],[.011,-.14],[.017,-.135],
    [.023,-.13],[.024,-.125],[.024,.125],[.023,.13],[.017,.135],[.011,.14],[.011,.172],[.009,.18],[0,.18]])
    .scale(1,.856,1).rotateZ(Math.PI/2).rotateY(.015).translate(x-.065,y+.024,z+.54);
  // Turn the cup from a closed section, leaving a shallow recess. The
  // short handle enters the shoulder without extending through the bowl.
  const cup=turn([[0,0],[.032,0],[.039,.003],[.052,.016],[.057,.034],[.056,.037],
    [.05,.037],[.046,.024],[.037,.014],[.029,.01],[0,.01]])
    .translate(x+.115,y,z+.003);
  const handle=turn([[0,-.05],[.008,-.05],[.01,-.034],[.009,.029],[.013,.045],[.01,.05],[0,.05]])
    .rotateZ(-Math.PI/2+.07).rotateY(-.25).translate(x+.21,y+.025,z+.028);
  const flour=new SphereGeometry(.046,18,10).scale(1,.42,1).translate(x+.115,y+.029,z+.003);
  return {timber:[pin,cup,handle],flour};
}
