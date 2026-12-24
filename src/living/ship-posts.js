// Those who come to look at the festival ship, and the man who minds it.
// Conjecture, like the ship's resting place (data/athena-festival.js).
import {festivalShip as S} from '../data/athena-festival.js';
import {heightAt} from '../world/athens_heightfield.js';

export function shipPosts(){
  const c=Math.cos(S.yaw),s=Math.sin(S.yaw),back=Math.PI,citizen={sex:'men',dress:'himation'},boy={sex:'men',age:'child',dress:'tunic'};
  const at=(u,v,turn,act,who,things=[],more={})=>{const x=S.at[0]+c*u+s*v,z=S.at[1]-s*u+c*v;return {x,z,y:heightAt(x,z),yaw:S.yaw+turn,act,who,things,trusted:true,room:.3,...more}};
  const post=(when,talk,...people)=>({x:people[0].x,z:people[0].z,when,talk,people});
  return [
    // On the bench inside the rope.
    post('street',false,at(-5.35,1.77,.15,'sit',{sex:'men',age:'elder',dress:'tunic',wears:['pilos']},[],{sit:true})),
    // A boy at the rope below the painted eye, his father behind him.
    post('street',false,at(3.55,3.0,back+.1,'idle',boy),at(4.35,3.75,back-.1,'idle',citizen)),
    // On the side of the square: a family, and two old men who have seen better.
    post('street',true,at(1.2,-3.6,.1,'idle',{sex:'women',wears:['veil']}),at(.55,-3.15,.25,'idle',{...boy,age:'child'}),at(2.1,-3.75,-.35,'idle',citizen)),
    post('rest',true,at(-3.4,-3.7,.7,'lean',{...citizen,age:'elder'},['staff']),at(-2.5,-3.5,-.8,'idle',{...citizen,age:'elder'})),
  ];
}
