// Scenes in which people sit or stand round something: who is where, what he
// does there, and from where one sees each of them. The conversation itself
// (game/talk.js) knows only two people and a third; where there are more, the
// places come from here.
//
// Everything in one frame: [u,v] in metres. The plot has one of its own
// (world/home-site.js): u along the lane towards Myrto's, v out from the wall.
import {homeAt,homeYaw} from '../../world/home-site.js';
/** level: where the ground is asked for the height of a lens; the neighbour's steps begin at 2.45. */
export const plot={at:homeAt,yaw:homeYaw,level:(u,v)=>[u,Math.min(v,2.3)]};
/** Any other place: v goes from the point in the direction of yaw, u to the left of it. */
export const frameAt=([x,z],yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return {at:(u,v)=>[x+c*u+s*v,z-s*u+c*v],yaw:a=>yaw+a,level:(u,v)=>[u,v]}};
/** seats: id -> [u, v, the point he faces, what he does]. wide: [lens u, v, height over the ground there, aim u, v, height, angle]. faces: [lens u, v, height over his eyes, angle].
 *  whole: pictures of all of them, out of which nobody is sent because he stands before somebody else. before: he stands in front of his place until he is asked to sit. later: where somebody sits down in the course of it. boy: how much lower than the ground his seat is, if he sits on an edge. */
export function round({frame=plot,seats,wide,faces,alias={},before=false,later={},edge=0,first='wide',whole=[]}){
  const at=(u,v)=>frame.at(u,v).map(n=>+n.toFixed(3)),place=([u,v,a,b,clip])=>({at:at(u,v),yaw:+frame.yaw(Math.atan2(a-u,b-v)).toFixed(3),clip});
  const all=o=>Object.fromEntries(Object.entries(o).flatMap(([id,s])=>(id==='friend'?['friend','g-moschion','g-thallos']:[id]).map(n=>[n,place(s)])));
  const places=all(seats),me=seats.lykos,names={'g-moschion':'friend','g-thallos':'friend',...alias};
  return {seats,places,later:all(later),wide,faces,begins:before?null:me[4]==='idle'?null:me[4],
    lykos:[...places.lykos.at,places.lykos.yaw],
    before:n=>before?[...at(me[0],me[1]+n),places.lykos.yaw]:[...places.lykos.at,places.lykos.yaw],
    boy(ground){const p=places.mikon;if(!p)return null;const [x,z]=p.at;return {x,z,y:edge?ground(x,z)-edge:null,yaw:p.yaw,clip:p.clip,ghost:true}},
    /** Where the boy stands up afterwards: he who sat on an edge stands on it. */
    leaves(){const p=places.mikon;if(!p||p.clip==='idle')return null;const n=edge?-.3:.45;return {x:p.at[0]+n*Math.sin(p.yaw),z:p.at[1]+n*Math.cos(p.yaw),yaw:p.yaw,clip:'idle',ghost:true}},
    view(kind,talk){
      const g=talk.game.cast,k=names[kind]??kind,P=(u,v,h)=>{const [x,z]=frame.at(u,v);return {x,y:g.ground(...frame.at(...frame.level(u,v)))+h,z}};
      if(faces[k]){
        const [u,v,up,fov]=faces[k],e=talk._eyes(kind);if(!Number.isFinite(e?.x+e?.y+e?.z))return this.view(first,talk);
        const [x,z]=frame.at(u,v);return {eye:{x,y:e.y+up,z},aim:{x:e.x,y:e.y-.075,z:e.z},focus:{x:e.x,y:e.y,z:e.z},fov,soft:true};
      }
      const f=wide[k]??wide[first],eye=P(...f.slice(0,3)),aim=P(...f.slice(3,6));return {eye,aim,focus:whole.includes(k)?{x:eye.x+(aim.x-eye.x)*.1,y:eye.y+(aim.y-eye.y)*.1,z:eye.z+(aim.z-eye.z)*.1}:aim,fov:f[6],soft:false};
    },
  };
}
