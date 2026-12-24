// The people of the Lyceum on a morning in late summer, 406. Where they belong is
// set in city/lyceum-plan.js.
//
// Read in translation: Sokrates sits by himself in the undressing room, two
// foreign teachers take two or three turns in the covered track with a crowd of
// pupils, Kleinias comes in with his admirers, and all of them gather round the
// seat (Plato, Euthydemos 271-274). Boys go to and from the wrestling ground
// with a slave to mind them (Lysis 208c, 223a). The troops were drawn up here
// (Xenophon, Hellenika 1.1.33), and the horsemen threw javelins (Hipparchikos 3.6).
// Conjectural: each person, their number, and the custom shown here: all are
// clothed for sport, in a short tunic off one shoulder. Attic vases show
// athletes naked; the visitor meets them dressed.
import {lyceumFrame,lyceumPoint,track} from '../city/lyceum-plan.js';

const {yaw:Y}=lyceumFrame,P=(u,v)=>lyceumPoint(u,v);
/** A bearing in the frame of the plan as one in the world: 0 looks to +v, a quarter turn to +u. */
const turned=a=>Y+a;
const men=(age='adult',more={})=>({sex:'men',age,...more}),women=(age='adult',more={})=>({sex:'women',age,...more});
const wool=[0xc7b48f,0xe2dac6,0xa7705a,0xd9cfb6,0x7f93a3,0xb99a68,0xa5483a,0xcfc4a0],edge=[0x5b2333,0x3f4a55,0x9b3a26,0x33506d];
const sport=(n,age='youth',more={})=>men(age,{dress:'tunic',bare:true,cloth:wool[n%8],border:edge[n%4],...more});
const slave=(n,age='adult',more={})=>men(age,{dress:'tunic',bare:true,cloth:[0xb79c70,0x9a8f80,0xa58a5f][n%3],...more});
const robe=(age='adult',more={})=>men(age,{dress:'himation',...more});
const armed=(n,more={})=>men(n%4===3?'youth':'adult',{dress:'tunic',cloth:[0x8f3a2a,0xc9b88c,0x9c4530,0x6d7f8c][n%4],border:0xe0cfa4,pattern:1,shod:true,wears:n%3===2?['helmet']:['helmet','corslet'],...more});
/** One person: place, bearing in the plan, movement. */
const at=(u,v,a,act,who,things=[],more={})=>{const [x,z]=P(u,v);return {x,z,yaw:turned(a),act,who,things,room:.28,...more}};
const to=(u,v,U,V,...more)=>at(u,v,Math.atan2(U-u,V-v),...more);
const post=(when,people,more={})=>({x:people[0].x,z:people[0].z,when,talk:false,people,...more});
/** A round of errands. Stops are [u,v,bearing,act,wait,{…}], `via` in the frame of the plan. */
const round=(when,who,stops,more={})=>{
  const list=stops.map(([u,v,a,act,wait,{via=[],things=[],...rest}={}])=>({...at(u,v,a,act,who,things),wait,via:via.map(q=>P(...q)),...rest}));
  const {x,z,...person}=more;return post(when,[{...list[0],who,round:list,from:0,...person}],x===undefined?{}:{x,z});
};
const E=Math.PI/2,N=Math.PI;

export function lyceumPosts(){
  const out=[];
  // ---- The end of the road.
  // Two friends have met by the herm. A boy is brought to his lessons.
  out.push(post('work',[to(-14.6,-25.6,-15.6,-24.5,'talk',robe('adult')),to(-15.6,-24.3,-14.6,-25.6,'folded',robe('elder'),['staff'])],{talk:true}));
  const way=[[-18.5,-25],[-9.5,-15],[-3,-7.5],[6,-2.6],[13,1.5],[22,4.4]],home=[...way].reverse();
  out.push(round('street',robe('elder',{cloth:0x8d7c5e}),[[-25.6,-31.4,.8,'hip',[10,24],{via:way}],[27.2,4.9,E,'standR',[12,30],{via:home}]],{pace:.78}));
  out.push(round('street',men('child',{dress:'tunic',cloth:0xe2dac6}),[[-24.4,-30.4,.8,'stand',[11,24],{via:way.map(([u,v])=>[u+.7,v+.7])}],[26.4,5.8,E,'standR',[12,28],{via:home.map(([u,v])=>[u+.7,v+.7])}]],{pace:.8}));
  // Water from the fountain to the undressing room, on the head of a slave woman.
  const jar=[[-1.6,-10.8],[-1.8,-8],[6,-2.6],[13,1.5],[22,3.8],[28.4,4.6],[31,5.1]];
  out.push(round('street',women('adult',{cap:true}),[[-.6,-12.9,N,'idle',[16,30],{via:jar,gait:'carry',take:['head-hydria']}],[32.1,6.3,.2,'standR',[14,26],{via:[...jar].reverse(),take:['hand-jug']}]],{pace:.82}));
  out.push(post('work',[to(-2.9,-12.7,-.4,-14,'balance',women('youth'),['head-darkHydria']),to(1.5,-12.6,0,-13.6,'hip',women('adult',{wears:['veil']}))]));
  // The groom with the horses of men who rode out here.
  out.push(post('watch',[to(-11.9,3.9,-9.6,3.4,'hip',slave(1,'youth',{wears:['pilos']})),to(-3.9,7.2,-6,4.6,'lean',slave(2,'elder',{wears:['pilos']}),['staff'])]));
  // Oil for the skin, figs and bread rings: sellers and those who buy.
  out.push(post('work',[to(12.4,10.35,12.4,8,'talk',men('adult',{dress:'tunic',wears:['pilos']})),to(12.2,8,12.4,10,'chin',robe('youth'),['hand-oilFlask'])]));
  out.push(post('work',[to(17.2,10.75,17.2,8,'show',women('elder',{cap:true})),to(16.8,8.25,17.2,10,'standR',men('child',{dress:'tunic'})),to(18.1,8.1,17.2,10,'point',sport(3))]));
  // ---- In the undressing room. The older man on the seat asks, the crowd leans in.
  const seat={sit:true,trusted:true,lift:.0};
  out.push(post('watch',[at(36.2,1.93,0,'sitTalk',robe('elder',{shod:false,head:'B',cloth:0xb9a27a}),[],seat),at(37.15,1.93,.1,'sitClasp',men('youth',{dress:'himation',cloth:0xe2dac6,rich:true}),[],seat),at(35.2,1.93,.2,'sitChin',robe('adult'),[],seat),at(38.5,1.93,-.3,'sitLean',robe('youth'),[],seat),
    to(36.7,4.0,36.4,2,'point',robe('elder',{cloth:0x7f93a3,rich:true})),to(37.9,4.1,36.6,2,'folded',robe('adult',{cloth:0xa7705a,rich:true})),
    to(33.7,3.4,36.2,2.2,'listen',robe('youth')),to(38.6,5.6,36.6,2.4,'cloak',robe('youth')),to(36.6,5.4,36.5,2.4,'behind',robe('adult')),to(35.0,5.9,36.3,2.4,'chin',robe('youth'))]));
  out.push(post('work',[at(40.9,2.5,N,'show',slave(0,'youth'))]));
  // ---- Turns in the covered track, and a runner who keeps off the sun.
  for(const [i,[a,b,v,p]] of [[45,101,4.35,.72],[45.6,101.6,5.25,.72],[99,46,4.9,.76]].entries())
    out.push(round('rest',i===1?robe('adult',{rich:true}):robe(i?'youth':'elder'),[[a,v,a<b?E:-E,'talk',[5,9]],[b,v,a<b?-E:E,'standR',[5,9]]],{pace:p,...(i<2?{x:P(60,v)[0],z:P(60,v)[1]}:{x:P(80,v)[0],z:P(80,v)[1]})}));
  out.push(round('work',sport(4),[[47,6.35,E,'hip',[6,12],{gait:'run'}],[100.5,6.35,-E,'hip',[6,14],{gait:'run'}]],{pace:2.5}));
  out.push(post('rest',[at(69.6,2.62,0,'sitTalk',robe('adult'),[],seat),at(70.6,2.62,.2,'sit',sport(6),[],seat),at(86.4,2.62,0,'sitLean',robe('elder'),[],seat),at(59.5,2.62,-.2,'sitClasp',sport(1),[],seat)]));
  // ---- The sand. Two pairs, their teacher with his stick, those whose turn is next.
  out.push(post('work',[at(55.3,-10.2,E,'grapple',sport(0,'youth')),at(56.32,-10.2,-E,'grapple',sport(6,'youth'))],{sure:true,whole:true}));
  out.push(post('work',[at(60.2,-12.5,.4,'grapple',sport(5,'adult')),at(60.6,-11.56,.4+N,'grapple',sport(2,'youth'))],{sure:true,whole:true}));
  out.push(post('work',[to(58.4,-8.2,56.5,-10.2,'lean',robe('adult',{cloth:0xa5483a,rich:true}),['staff'])],{sure:true}));
  out.push(post('work',[to(52.6,-13.2,51.4,-13.8,'hoe',slave(1),['mattock'])]));
  out.push(post('rest',[to(56.2,-15.9,56,-10.4,'folded',sport(7)),to(57.5,-15.7,57,-10.4,'hip',sport(1)),to(62.6,-7,60.4,-11,'peer',men('child',{dress:'tunic',cloth:0xcfc4a0}))]));
  out.push(post('work',[to(74.4,-5.15,74.4,-6.6,'handUp',sport(3,'adult'))]));
  // ---- Washing after it.
  out.push(post('work',[to(42.1,-12.95,42.1,-14,'knead',sport(4)),to(47.1,-12.95,47.1,-14,'knead',sport(0)),to(44.4,-12.4,45,-14,'folded',robe('youth'))]));
  // ---- The open track: a heat of four out and back, the starter, the judge.
  const mid=P(84,18),lanes=[15.35,16.75,19.3,20.7],past=track.end-3;
  for(const [i,v] of lanes.entries())out.push(round('work',sport(i*3+1,i===2?'adult':'youth'),[[track.start+2.2,v,E,'stand',[6+i*.4,7+i*.4],{gait:'run'}],[past-i*.8,v,-E,'hip',[9,12],{gait:'run'}]],{pace:3.35-.10*i,x:mid[0],z:mid[1],trusted:true}));
  out.push(post('work',[to(7.6,13.2,8,18,'handUp',robe('adult',{cloth:0xa5483a,rich:true}),['staff']),to(10,12.9,12,18,'folded',robe('elder'))]));
  out.push(post('work',[to(track.end-1,12.8,170,18,'lean',robe('elder',{rich:true}),['staff']),to(track.end+1.8,12.6,170,18,'point',robe('adult'))]));
  // On the turf bank, under the reeds and on the grass before them.
  const on={sit:true,trusted:true},say=['sitCheer','sitPoint','sitLean','sitTalk','sitChin','sitClasp'];
  for(const [i,c] of [64,88,112].entries())out.push(post('rest',[-2.0,-.7,1.2].slice(i%2).map((d,k)=>at(c+d,28.72,N,say[(i*3+k)%6],k%2?robe(['elder','adult'][i%2]):sport(i+k),[],on))));
  for(const [i,[u,v]] of [[56,26.7],[58.2,27.2],[76.2,26.8],[78,27.4],[99.4,27.1]].entries())
    out.push(post('rest',[at(u,v,N+.2*Math.sin(i*2),['groundHug','groundCross','groundTalk'][i%3],i%4===2?men('child',{dress:'tunic'}):i%2?robe('youth'):sport(i))]));
  // ---- The drill ground: a rank of young hoplites, their officer, two at the posts.
  for(let i=0;i<6;i++)out.push(post('work',[at(-8.4+1.7*i,33.4,0,'guard',armed(i),['spear',['shieldA','shieldB','shieldC'][i%3]])],{sure:true}));
  out.push(post('work',[to(-4.1,37,-4.1,33,'shout',men('elder',{dress:'tunic',cloth:0x8f3a2a,border:0xe0cfa4,pattern:1,shod:true,rich:true,wears:['corslet']}))],{sure:true}));
  out.push(post('work',[at(-20,39.62,0,'thrust',armed(3),['spear','shieldB']),at(-15.9,39.62,0,'thrust',armed(1),['spear','shieldA']),to(-22.6,38,-20,40,'folded',sport(6))],{sure:true}));
  out.push(post('work',[to(13.8,33.0,23,36,'thrust',sport(2,'adult'),['spear']),to(12.2,31.4,23,36,'standR',sport(7))]));
  // Two horsemen take turns past the other mark, one way round.
  const east=[-4,43.2,E,'ride',[4,9],{via:[[8,43.4],[16,43.2],[19.4,41.6],[19.2,39.6],[15,38.7]]}],west=[6,38.5,-E,'ride',[3,7],{via:[[-2,38.6],[-8,39],[-10.6,40.9],[-8.6,42.9]]}];
  for(const [i,ring] of [[east,west],[west,east]].entries())out.push(round('work',men(i?'youth':'adult',{dress:'tunic',rich:true,shod:true,cloth:i?0x7f93a3:0xc7b48f,border:0x9b3a26,wears:['petasos']}),ring,{mount:true,pace:2.1,room:.6}));
  // ---- The sanctuary. A bride's family with ribbons, an old man before the god.
  out.push(post('work',[to(20.2,-24.2,17,-24.8,'pray',women('adult',{wears:['veil']})),to(20.7,-25.9,17,-25.2,'pray',robe('elder')),to(21.8,-22.9,17,-25,'idle',women('youth'),['hand-basket'])]));
  out.push(post('work',[to(34.4,-29.2,36,-29.2,'idle',women('adult'),['hand-basket'])]));
  out.push(round('work',slave(2,'elder'),[[14.6,-19,E,'sweep',[24,40],{things:['broom'],take:['broom'],via:[[17,-17.4]]}],[29.4,-20.4,-E,'sweep',[22,40],{things:['broom'],take:['broom'],via:[[24,-17.6],[17,-17.4]]}]],{pace:.6}));
  // ---- The grove. A reading, a lyre, a quarrel about words, a walk with the dog.
  const bench=(u,v,a,...list)=>list.map(([d,act,who,things=[]])=>at(u+d*Math.cos(a)+.05*Math.sin(a),v-d*Math.sin(a)+.05*Math.cos(a),a,act,who,things,seat));
  out.push(post('work',[...bench(74,-28.8,0,[-.45,'sitTalk',robe('elder',{rich:true})],[.5,'sitChin',robe('youth')]),to(73,-26.9,74,-28.6,'groundCross',sport(2)),to(74.4,-26.6,74,-28.6,'groundHug',robe('youth')),to(75.7,-27.1,74,-28.6,'groundCross',men('child',{dress:'tunic'}))]));
  out.push(post('work',[...bench(56,-28.4,0,[-.4,'lyre',robe('adult',{rich:true}),['lyre']],[.55,'sitClasp',men('child',{dress:'tunic'})]),to(55.2,-26.4,55.8,-28.4,'groundHug',sport(4)),to(57.1,-26.5,56,-28.4,'listen',robe('youth'))]));
  out.push(post('work',[to(102.2,-38.2,103.7,-37,'pick',women('youth',{cap:true}),[]),to(100.9,-35.2,103.4,-36.3,'balance',women('adult'),['head-hydria'])]));
  out.push(post('rest',[to(106,-30.2,107.2,-30.6,'talk',robe('adult')),to(107.2,-30.9,106,-30.2,'folded',robe('elder'),['staff'])],{talk:true}));
  out.push(post('rest',[...bench(120.8,-9.4,E,[-.4,'sitLean',robe('elder')],[.5,'sit',sport(1)]),...bench(125.8,-2,-E,[0,'sitClasp',robe('youth')])]));
  out.push(round('rest',robe('adult',{cloth:0x7f93a3}),[[43.4,-21.2,0,'behind',[8,18],{via:[[46,-26.4],[60,-30.6],[80,-31],[100,-30.8]]}],[118.4,-27.4,1,'stand',[10,20],{via:[[104,-30.8],[80,-31],[60,-30.6],[46,-26.4]]}]],{pace:.74,x:P(66,-30)[0],z:P(66,-30)[1]}));
  out.push(round('work',slave(0,'adult',{wears:['strawHat']}),[[90,-34.7,N,'hoe',[22,40],{things:['mattock'],take:['mattock']}],[80,-34.4,N,'hoe',[22,38],{things:['mattock'],take:['mattock']}]],{pace:.6}));
  return out;
}
/** Animals that stand here: at the rail, by the trough, and two dogs in the shade. */
export function lyceumBeasts(){
  const b=(id,u,v,a,...more)=>[id,...P(u,v),turned(a),...more];
  return [b('horse_standing',-9.9,3.0,.06),b('horse_standing',-6.3,3.05,-.05),b('donkey_standing',-13,8.2,1.2),b('horse_standing',9.5,30.6,.5),b('horse_standing',13.5,31.4,-.4),b('dog_standing',27.2,-.4,2.6),b('dog_standing',77.8,-26.2,-2.2)];
}
