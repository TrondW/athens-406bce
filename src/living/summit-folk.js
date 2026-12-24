// People east and south-east of the Parthenon: those who serve the place, those
// who bring something, and those who only came to look.
//
// Customs, not persons, have sources. A slave of the god swept and sprinkled
// before a temple in the morning (Euripides, Ion 102-150). Decrees were cut to
// be read by whoever wished. Vessels of water stood where a holy place began
// (Hippokrates, On the Sacred Disease 1). Who stands here, and where, is ours.
// There is no dog among them: dogs were kept off the rock (Philochoros, FGrH
// 328 F 67, in Dionysios of Halikarnassos, Deinarchos 3). These three places
// are given from memory; nobody has looked them up again for this file.
import {heightAt} from '../world/athens_heightfield.js';
import {benchTop,courtPoint,courts,eastPath,smallGifts,southBenches} from '../data/summit-east.js';

const men=(age,more={})=>({sex:'men',age,...more}),women=(age='adult',more={})=>({sex:'women',age,...more});
const slave={dress:'tunic',bare:true},robe={dress:'himation'};
const at=(x,z,yaw,act,who,things=[],more={})=>({x,z,yaw,act,who,things,room:.3,...more});
const face=(x,z,a,b)=>Math.atan2(a-x,b-z);
const post=(when,people,more={})=>({x:people[0].x,z:people[0].z,when,talk:false,people,...more});
const SEAT=.485;

export function summitPeople(ground=heightAt){
  const out=[],pediment=[21.3,-6.9],altar=smallGifts.find(o=>o.kind==='altar').at;
  // The temple servant with his broom, and the boy who fetches the water.
  out.push(post('work',[at(56.4,-20.4,face(56.4,-20.4,60,-21.8),'sweep',men('adult',{...slave,cloth:0xcfc3a4}),['broom'],{front:.75})]));
  {const who=men('youth',{dress:'tunic',cloth:0xd8ceb2}),[basin]=smallGifts.filter(o=>o.kind==='basin'),[bx,bz]=basin.at,a=[41.6,-25.2],b=[bx-1.0,bz+.55],way=eastPath.slice(1,-1).map(([x,z])=>[x,z+.9]);
    out.push(post('work',[{...at(...a,face(...a,...altar),'standR',who),round:[
      {...at(...a,face(...a,...altar),'standR',who),wait:[14,28],gait:'walk',take:[],via:way},
      {...at(...b,face(...b,bx,bz),'breath',who),wait:[10,18],gait:'walk',take:['hand-bucket'],via:[...way].reverse()}],pace:.82}]))}
  // A family from the country, all with their heads back. The father explains.
  {const [x,z]=[42.2,-10.4],f=(dx,dz,act,who,things,turn=0)=>at(x+dx,z+dz,face(x+dx,z+dz,...pediment)+turn,act,who,things);
    out.push(post('daylight',[f(0,0,'talk',men('adult',{dress:'tunic',wears:['petasos']}),[],.5),f(.35,1.25,'peer',women('adult',{wears:['veil']})),f(-.75,1.0,'peer',men('child')),f(.75,2.2,'standR',women('elder',{cap:true}),['hand-basket'])],{talk:true}));}
  // Before the bronze Apollo.
  out.push(post('daylight',[at(48.5,-4.6,face(48.5,-4.6,51.4,-3.2),'chin',men('adult',robe)),at(48.2,-3.2,face(48.2,-3.2,51.4,-3.2),'peer',men('youth',{dress:'tunic',cloth:0x8a4a34}))],{talk:true}));
  // One copies a decree. Another reads it aloud to himself, as everybody does.
  out.push(post('forenoon',[at(51.45,-25.3,Math.PI+.02,'write',men('adult',{dress:'tunic',shod:true}),['tablet','stylus'])]));
  out.push(post('rest',[at(48.3,-25.0,face(48.3,-25.0,48.2,-26.6),'lean',men('elder',robe),['staff'])]));
  // An offering at the small altar: a cup of wine, a basket, a girl who watches.
  out.push(post('forenoon',[at(39.0,-24.85,face(39.0,-24.85,...altar),'libate',women('adult',{wears:['veil'],rich:true}),['phiale']),
    at(40.2,-24.5,face(40.2,-24.5,...altar),'standR',women('youth',{dress:'peplos'}),['hand-basket'])]));
  // Strangers at the long base in the south-east.
  {const base=smallGifts.find(o=>o.kind==='row').at,f=(x,z,act,who,things=[],turn=0)=>at(x,z,face(x,z,...base)+turn,act,who,things);
    out.push(post('daylight',[f(41.5,19.4,'behind',men('adult',{dress:'tunic',cloth:0xa65f3a,wears:['petasos'],shod:true})),f(41.2,20.6,'chin',men('elder',robe),[],.2),f(41.6,21.7,'peer',men('child'))],{talk:true}));}
  // The old man has the bench under the south wall, which is in the shade from
  // noon on. The boy would like to go.
  {const [,b]=southBenches,s=Math.sin(b.yaw),c=Math.cos(b.yaw),seat=(u,who,more={})=>{const x=b.x+c*u+.03*s,z=b.z-s*u+.03*c;return at(x,z,b.yaw+(more.turn??0),'sit',who,[],{y:ground(b.x,b.z)+benchTop-SEAT,sit:true,trusted:true})};
    out.push(post('rest',[seat(-.9,men('elder',robe),{turn:.15}),seat(-.05,men('child'),{turn:-.25})]));}
  // Two who stroll from the corner of the temple along the wall and back.
  for(const [i,who] of [men('adult',robe),men('youth',robe)].entries()){
    const o=1.0*i,near=[45.5+.2*i,5.6+o],far=[79.5,24.0+o],mid=[[55.5,8.4+o],[65,19+o]];
    out.push(post('rest',[{...at(...near,2.0-2.4*i,'talk',who),round:[
      {...at(...near,face(...near,...pediment)+.4*i,'peer',who),wait:[16,20],gait:'walk',take:[],via:mid},
      {...at(...far,i?Math.PI*.9:-.4,'behind',who),wait:[18,22],gait:'walk',take:[],via:[...mid].reverse()}],pace:.80}]));
  }
  // Two of the mason's men rest beside the sledge: one drinks, one stands.
  {const {at:[x,z]}=smallGifts.find(o=>o.kind==='sledge'),a=[x-1.9,z-1.0],b=[x-2.1,z+.55];
    out.push(post('work',[at(...a,face(...a,...b)+.5,'drink',men('adult',slave),['cup']),at(...b,face(...b,x,z)-.4,'lean',men('adult',{...slave,cloth:0xb79a72}),['staff'])]));}
  // The mason in the rear court squares a block that was left over.
  {const [x,z]=courtPoint(1.6,-32.6);out.push(post('work',[at(x,z,courts.yaw+Math.PI/2,'chisel',men('adult',slave),['mallet','chisel','block'],{front:.62,span:.36})]));}
  // The watchman by the porch is there at every hour, and at night alone.
  {const [x,z]=courtPoint(5.6,1.5);out.push(post('watch',[at(x,z,courts.yaw,'guard',men('adult',{dress:'tunic',cloth:0x8f3a2a,border:0xe0cfa4,pattern:1,shod:true,wears:['helmet','corslet']}),['spear'])]));}
  return out;
}
