// People of the south side of the Agora: the line at the fountain house, the
// watch at the Mint, and officials and money-changers in the South Stoa. That
// such people worked here is attested or likely (src/arch/south-stoa-life.js,
// src/arch/south-forecourts.js). Who stands where is conjectural.
import {MONUMENTS_406BCE as sites} from '../data/monuments_406bce.js';
import {southFrames} from '../world/south-terraces.js';
import {heightAt} from '../world/athens_heightfield.js';
import {southStoaPlan} from '../arch/south-stoa.js';
import {deskPlan,messPlan} from '../arch/south-stoa-life.js';
import {jarLine,mintGoods,terraceSeats,terraceBooths,terraceBoards} from '../arch/south-forecourts.js';

const citizen={sex:'men',dress:'himation'},slave={sex:'men',dress:'tunic',bare:true,shod:false},woman={sex:'women'};
// The archers' dress is that of src/living/folk-stages.js.
const archer={sex:'men',age:'adult',dress:'tunic',cloth:0x7d5a30,border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true};
export function southPosts(){
  const posts=[],place=(f,y)=>(u,v,turn,act,who,things=[],more={})=>({x:f.x+f.c*u+f.s*v,z:f.z-f.s*u+f.c*v,y,yaw:Math.atan2(f.s,f.c)+turn,act,who,things,trusted:true,room:.3,...more});
  const add=(when,talk,...people)=>posts.push({x:people[0].x,z:people[0].z,when,talk,people});
  const {stoa,fountain,mint}=southFrames,p=southStoaPlan(sites.south_stoa_i),back=Math.PI;

  const floor=place(stoa,stoa.level+p.floor);
  for(const [i,d] of deskPlan(p).entries()){
    const sit=floor(d.x-.1,d.z-.72,0,'sit',{...citizen,age:d.kind==='bank'?'adult':'elder'},['stool'],{sit:true});
    const guest=floor(d.x+.2,d.z+.95,back-.15,'idle',d.kind==='measures'?{sex:'men',dress:'tunic',wears:['pilos']}:citizen,d.kind==='measures'?['sack']:[]);
    add('work',true,sit,guest);
    if(i%2)add('rest',false,floor(d.x+1.25,d.z+1.2,back+.5,'lean',{...citizen,age:'elder'},['staff']));
  }
  // A servant between the aisle and the first laid room, another by the second.
  for(const m of messPlan(p))add('rest',false,floor(m.room.door-.95,m.room.north+.95,.4,'idle',{...slave,age:'youth'},['hand-jug']));
  add('rest',true,floor(5.6,4.55,.6,'idle',citizen),floor(6.4,4.95,-1.9,'idle',{...citizen,age:'elder'}));

  // On the terrace: sellers behind their boards, idlers on the benches with the
  // square before them, and two who read what is posted.
  const front=place(stoa,stoa.level-stoa.step);
  for(const [i,{u,v}] of terraceBooths.entries())
    add('street',true,front(u+.1,v-.35,0,'idle',i?{sex:'men',dress:'tunic',wears:['pilos']}:woman),front(u-.55,v+1.45,back+.25,'idle',i?woman:citizen,i?[]:['staff']));
  for(const [i,{u,v}] of terraceSeats.entries())if(i!==2)
    add('street',i===0,front(u-.42,v+.02,.1,'sit',{...citizen,age:i===1?'elder':'adult'},[],{sit:true}),...(i===0?[front(u+.48,v+.02,-.25,'sit',citizen,[],{sit:true})]:[]));
  add('street',false,front(terraceBoards[0].u-.35,terraceBoards[0].v+1.25,back+.1,'idle',{...citizen,age:'elder'},['staff']));
  add('street',false,front(terraceBoards[1].u+.4,terraceBoards[1].v+1.3,back-.1,'idle',citizen));

  // Those whose jars stand in the line keep beside them.
  const court=place(fountain,fountain.level-fountain.step);
  for(const [i,j] of jarLine.entries())if(i%2===0)add('street',i%4===0,court(j.u-.62-.12*(i%4),j.v+.1,back+.35*Math.sin(i),'idle',i===4?{sex:'women',dress:'tunic'}:{...woman,wears:i===2?['veil']:[]}));
  add('street',false,court(-1.7,5.0,.25,'balance',woman,['head-hydria']));
  add('street',false,court(1.6,4.6,back,'idle',woman,['hand-jug']));
  // Going home with the water, and the talk on the way: the path to the square
  // leaves the court by its open north side.
  const slope=(...a)=>{const q=court(...a);return {...q,y:heightAt(q.x,q.z)}};
  add('street',true,slope(-.9,12.2,.25,'balance',woman,['head-hydria']),slope(-1.7,12.9,.7,'idle',{...woman,age:'elder'}));
  add('street',false,slope(.5,15.6,.1,'balance',{sex:'women',dress:'tunic'},['head-hydria']));
  add('rest',true,court(5.4,7.6,-.5,'idle',{...slave,age:'youth'},['hand-jug']),court(6.3,8.2,-2.3,'idle',citizen,['staff']));

  const door=place(mint,mint.level-mint.step);
  add('watch',false,door(-2.15,7.75,.12,'idle',archer));
  add('watch',false,door(2.15,7.75,-.16,'idle',{...archer,cloth:0x6e3a26}));
  const [u,v]=mintGoods.charcoal;add('work',false,door(u+1.75,v+.95,-2.2,'sweep',{...slave,dark:true},['broom']));
  return posts;
}
