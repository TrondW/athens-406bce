// The people and animals of the farms outside the wall (world/farmstead-plan.js).
// The deserted ones have nobody. Conjectural: each of these people, and which
// farm keeps a donkey or a dog.
//
// Late summer 406 on the land within sight of the wall. Read in translation: the
// vintage when Orion and Sirius stand high (Hesiod, Works and Days 609-611), the
// ploughman with one hand on the stilt behind two oxen and the slave with a
// mattock after him (467-471); the horsemen who rode out every day against
// Dekeleia and to guard the land (Thucydides 7.27.5). Nobody works farther than
// a run from the gates: that distance is conjectural, as is every person here.
import {farmPoint,farms,HOUSE,roadsOn} from '../world/farmstead-plan.js';
import {THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent} from '../city/athens_master_plan.js';

const lived=farms.filter(f=>!f.waste),part=(f,use)=>f.parts.find(p=>p.use===use);
const man=(o,u,v,a,b,act,who,things=[])=>{const [x,z]=farmPoint(o,u,v),[p,q]=farmPoint(o,a,b);return {x,z,yaw:Math.atan2(p-x,q-z),act,who,things,room:.25}};
const slave={sex:'men',dress:'tunic',bare:true},hat={wears:['strawHat']},cap={sex:'women',cap:true};
const post=(m,more={})=>({x:m.x,z:m.z,when:'work',talk:false,people:[m],...more});

/** `ground(x,z)`: the drawn soil, by which the fields for the plough are chosen. */
export function farmPosts(ground=()=>0){
  const out=[];
  for(const [i,f] of lived.entries()){
    const garden=part(f,'garden'),floor=part(f,'floor'),pen=part(f,'pen');
    if(garden&&i%2===0)out.push(post(man(garden,2.2,1.6,1.1,1,'hoe',{...slave,...hat,age:i%4?'elder':'adult'},['mattock'])));
    // Barley comes to the floor in June; the last of it is swept up before the rains.
    if(floor&&i%3===1)out.push(post(man(floor,1.9,-.9,.6,.3,'sweep',{...cap,age:'adult',...hat},['broom']),{days:[150,292]}));
    if(pen&&i%4===3)out.push(post(man(pen,.4,3.6,.3,0,'lean',{...slave,...hat,age:'youth'},['staff'])));
    if(i%5===2)out.push(post(man(f,(HOUSE.doorX+1.5)*f.sx,HOUSE.front*f.sz-1.6,HOUSE.doorX*f.sx,HOUSE.front*f.sz+4,'standR',{...cap,age:i%2?'adult':'elder'},['hand-basket'])));
  }
  return [...out,...landWork(ground)];
}
const wool=[0xc7b48f,0x9a8f80,0xd9cfb6,0x7c6a55,0xa7705a,0xb99a68],felt={wears:['pilos']};
/** Metres from the wall within which people still dare to work a field. */
export const REFUGE=340;
const field=(p,u,v,du,dv)=>{const [x,z]=farmPoint(p,u,v),[a,b]=farmPoint(p,u+du,v+dv);return {x,z,yaw:Math.atan2(a-x,b-z)}};
const near=use=>lived.flatMap(f=>f.parts.filter(p=>p.use===use)).filter(p=>distToPolylineWithTangent(p.x,p.z,THEMISTOCLEAN_WALL_RING).dist<REFUGE);
const going=(who,round,pace,more={})=>{const first=round[more.from??0];return {x:first.x,z:first.z,when:'work',talk:false,people:[{...first,who,round,pace,...more}]}};

/** The long bout of a team: up one furrow, round the headland, down another. `p` is a fallow field. */
export function furrow(p){
  const E=p.w-5.4,V=2.5,arc=s=>[[E*s,-V*s],[(E+1.5)*s,-1.8*s],[(E+2.1)*s,0],[(E+1.5)*s,1.8*s]].map(([u,v])=>farmPoint(p,u,v));
  return [{...field(p,-E,-V,1,0),act:'standStaff',things:['ard'],take:['ard'],gait:'walkStaff',wait:[3,8],via:arc(1)},
    {...field(p,E,V,-1,0),act:'standStaff',things:['ard'],take:['ard'],gait:'walkStaff',wait:[3,8],via:arc(-1)}];
}
function landWork(ground){
  const out=[];
  // Two pick along their rows and a third looks after the baskets.
  for(const [i,p] of near('vines').entries())for(let n=0;n<3;n++){
    const row=-p.d+1.3+2.1*(2+n*2),from=-p.w+1.3+1.75*(3+(i*3+n*4)%7),woman=(i+n)%2===0;if(row+.7>p.d-1)continue;
    const stops=[0,1,2,3].map(k=>({...field(p,from+1.75*k,row+.68,0,-1),act:'pick',things:['hook','bunch','groundBasket'],wait:[22,46],take:['hand-basket']}));
    if(n===2)stops.push({...field(p,from-.8,row+1.0,-1,.4),act:'hip',things:[],wait:[8,16]});
    out.push({...going({...(woman?cap:slave),...hat,age:['adult','youth','elder'][(i+n)%3],cloth:wool[(i*2+n)%6]},stops,.62+.05*n),days:[240,288]});
  }
  // The level fallows are broken up; one follows with a mattock for the clods. A beam and two oxen follow no steep furrow.
  const level=p=>furrow(p).every(s=>[0,5,10].every(k=>{const at=d=>ground(s.x+Math.sin(s.yaw)*d,s.z+Math.cos(s.yaw)*d);return Math.abs(at(k+3.4)-at(k))<.135}));
  for(const [i,p] of near('fallow').filter(level).slice(0,8).entries()){
    out.push(going({...slave,...(i%4?hat:felt),age:'adult',cloth:wool[i%6]},furrow(p),.66,{herd:['ox','ox'],from:0}));
    out.push(post({...field(p,-p.w*.3,p.d-1.6,1,-.3),act:'hoe',things:['mattock'],who:{...slave,...hat,age:'youth',cloth:wool[(i+3)%6]}}));
  }
  // Water is drawn at the sweep of a kitchen plot, and a neighbour waits with her jar.
  for(const [i,f] of lived.entries()){
    const g=part(f,'garden');if(!g||i%4!==1||distToPolylineWithTangent(g.x,g.z,THEMISTOCLEAN_WALL_RING).dist>REFUGE)continue;
    out.push(post({...field(g,3.55,-1.0,0,-1),act:'draw',things:['wellRope'],who:{...cap,age:'adult',cloth:wool[i%6]}}),
      post({...field(g,2.5,-.7,.9,-.9),act:'standR',things:['hand-jug'],who:{...cap,age:i%8===1?'youth':'elder',cloth:wool[(i+2)%6]}}));
  }
  // On the cart tracks beyond the gates: loads on their way in, goats, and horsemen who look towards Dekeleia.
  const way=(id,side,a,b)=>{
    const r=roadsOn.find(r=>r.id===id);if(!r)return null;const pts=[...r.pts].reverse(),at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const on=(d,s)=>{let i=1;while(i<pts.length-1&&at[i]<d)i++;const t=(d-at[i-1])/(at[i]-at[i-1]),[x,z]=pts[i-1],[X,Z]=pts[i],l=Math.hypot(X-x,Z-z);return [x+(X-x)*t-(Z-z)/l*s,z+(Z-z)*t+(X-x)/l*s]};
    const line=(s,d0,d1)=>{const o=[],n=Math.ceil(Math.abs(d1-d0)/8);for(let i=1;i<n;i++)o.push(on(d0+(d1-d0)*i/n,s));return o},stop=(d,s,e)=>{const [x,z]=on(d,s),[X,Z]=on(d+e,s);return {x,z,yaw:Math.atan2(X-x,Z-z)}};
    return [{...stop(b,-side,-1),via:[...line(-side,b,a),on(a-2,0)]},{...stop(a,side,1),via:[...line(side,a,b),on(b+2,0)]}];
  };
  // A man on foot rests his beasts at the end of the way. A horseman has nothing to stop for in the middle of a road: he turns and rides back (B282).
  const travel=(id,who,herd,a,b,pace,more={})=>{const w=way(id,more.mount?.9:.5,a,b);if(w)out.push(going(who,w.map((s,k)=>({...s,act:more.mount?'ride':'standR',things:[],wait:more.mount?[0,.4]:[10,24]})),pace,{from:1,...(herd?{herd}:{}),...more}))};
  travel('phaleron_road',{...slave,...hat,age:'adult',cloth:wool[1]},['pack','mule'],12,96,.84);
  travel('south_gate_road',{...slave,...felt,age:'elder',cloth:wool[3]},['pack'],14,90,.78);
  travel('melitides_road',{...slave,...hat,age:'youth',cloth:wool[4]},['goat','goat','goat','goat','goat','goat'],20,96,.6);
  travel('sacred_way',{...slave,...hat,age:'adult',cloth:wool[5]},['mule','pack'],10,92,.84);
  travel('northeast_road',{...slave,...felt,age:'youth',cloth:wool[0]},['goat','goat','goat','goat','goat'],16,84,.6);
  const horseman={sex:'men',dress:'tunic',rich:true,shod:true,wears:['petasos']};
  for(const [n,[id,b]] of [['acharnian_road',120],['eriai_road',116],['olympieion_road',110]].entries())travel(id,{...horseman,age:n===1?'youth':'adult'},null,14,b,1.5,{mount:true});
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
