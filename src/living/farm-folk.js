// The people and animals of the farms outside the wall (world/farmstead-plan.js).
// The deserted ones have nobody. Conjectural: each of these people, and which
// farm keeps a donkey or a dog.
import {farmPoint,farms,HOUSE} from '../world/farmstead-plan.js';

const lived=farms.filter(f=>!f.waste),part=(f,use)=>f.parts.find(p=>p.use===use);
const man=(o,u,v,a,b,act,who,things=[])=>{const [x,z]=farmPoint(o,u,v),[p,q]=farmPoint(o,a,b);return {x,z,yaw:Math.atan2(p-x,q-z),act,who,things,room:.25}};
const slave={sex:'men',dress:'tunic',bare:true},hat={wears:['strawHat']},cap={sex:'women',cap:true};
const post=(m,more={})=>({x:m.x,z:m.z,when:'work',talk:false,people:[m],...more});

export function farmPosts(){
  const out=[];
  for(const [i,f] of lived.entries()){
    const garden=part(f,'garden'),floor=part(f,'floor'),pen=part(f,'pen');
    if(garden&&i%2===0)out.push(post(man(garden,2.2,1.6,1.1,1,'hoe',{...slave,...hat,age:i%4?'elder':'adult'},['mattock'])));
    // Barley comes to the floor in June; the last of it is swept up before the rains.
    if(floor&&i%3===1)out.push(post(man(floor,1.9,-.9,.6,.3,'sweep',{...cap,age:'adult',...hat},['broom']),{days:[150,292]}));
    if(pen&&i%4===3)out.push(post(man(pen,.4,3.6,.3,0,'lean',{...slave,...hat,age:'youth'},['staff'])));
    if(i%5===2)out.push(post(man(f,(HOUSE.doorX+1.5)*f.sx,HOUSE.front*f.sz-1.6,HOUSE.doorX*f.sx,HOUSE.front*f.sz+4,'standR',{...cap,age:i%2?'adult':'elder'},['hand-basket'])));
  }
  return out;
}
/** [id, x, z, yaw, seed, more], as living/beasts.js takes them. */
export function farmBeasts(){
  const out=[],put=(o,id,u,v,yaw,seed,more={})=>out.push([id,...farmPoint(o,u,v),o.yaw+yaw,seed,more]);
  for(const [i,f] of lived.entries()){
    const pen=part(f,'pen'),s=i*3.7;
    if(pen){put(pen,'goat_standing',-1.2,.2,.8,s);put(pen,'goat_grazing',.6,.9,-1.7,s+1);if(i%2)put(pen,'goat_standing',2.2,.6,-2.6,s+2,{lies:true})}
    if(i%3===0)put(f,'donkey_standing',3.6*f.sx,8.3*f.sz,2.3,s+3);
    if(i%4===1)put(f,i%8===1?'dog_resting':'dog_standing',(HOUSE.doorX+3.6)*f.sx,HOUSE.front*f.sz+1.7,.7,s+4);
  }
  return out;
}
