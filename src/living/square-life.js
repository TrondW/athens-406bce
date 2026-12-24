// People with a reason to be there: the south half of the Agora on a market
// morning and the ramp to the Acropolis on a day of private offerings.
//
// Sources for the customs, not for the persons, who are all conjectural:
// - Country people sat on the ground behind their own produce (Aristophanes,
//   Acharnians 33-36; Theophrastos, Characters 11). Each trade had its quarter
//   (Eupolis fr. 327 K.-A.; Pollux 9.47).
// - The bread-woman whose loaves a drunken juror knocked down, and who called
//   witnesses in the open market (Aristophanes, Wasps 1388-1414).
// - Sokrates was to be found talking by the tables in the morning (Plato,
//   Apology 17c; Xenophon, Memorabilia 1.1.10).
// - Women and girls fetch water with the jar on the head, on Attic hydriai.
// - Sheep went up to Athena, goats did not: they were kept off the Acropolis
//   but for one day (Varro, De re rustica 1.2.20; Athenaios 13.587a).
import {southFrames} from '../world/south-terraces.js';
import {cord} from './cord.js';

const men=(age,more={})=>({sex:'men',age,...more}),women=(age='adult',more={})=>({sex:'women',age,...more});
const slave={dress:'tunic',bare:true},robe={dress:'himation'};
const at=(x,z,yaw,act,who,things=[],more={})=>({x,z,yaw,act,who,things,room:.3,...more});
const face=(x,z,a,b)=>Math.atan2(a-x,b-z);
const post=(when,people,talk=false)=>({x:people[0].x,z:people[0].z,when,talk,people});
/** People round something, each turned to it. [bearing, distance, act, who, things] */
const about=(x,z,list)=>list.map(([a,r,act,who,things=[],turn=0])=>{const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;return at(px,pz,a+Math.PI+turn,act,who,things)});
const round=(when,who,stops,more={})=>post(when,[{...stops[0],who,round:stops,...more}]);

export function squarePeople(){
  const out=[];
  // The quarrel over the loaves. Those who only want to see come closest.
  {const x=-312.5,z=-322.6;
    out.push(post('work',[at(x-.62,z,Math.PI/2,'talk',women('adult',{cap:true}),['groundBasket']),at(x+.62,z+.1,-Math.PI/2,'sitless',men('elder',robe)),
      ...about(x,z,[[.25,2.0,'folded',men('adult',robe)],[.72,2.35,'hip',men('youth',slave),['hand-basket']],[1.35,1.95,'chin',men('elder',robe)],[2.45,2.1,'talk',men('adult',{dress:'tunic'})],[2.95,2.55,'peer',men('youth',{dress:'tunic'})],
        [3.65,1.9,'clasp',women()],[4.05,2.3,'standR',women('adult',{wears:['veil']}),['hand-basket']],[5.15,2.05,'behind',men('adult',robe)],[5.75,2.6,'stand',men('child')]])]));
    // The archer has heard it too.
    out.push(post('watch',[at(x-4.1,z-2.2,face(x-4.1,z-2.2,x,z),'hip',men('adult',{dress:'tunic',cloth:0x7d5a30,border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true}))]));}
  // A man who asks questions, and the young men who like to hear it done.
  {const x=-300.5,z=-325.5;
    out.push(post('rest',[at(x,z,-.35,'talk',men('elder',{...robe,shod:false,head:'B'})),
      ...about(x,z+.2,[[-1.15,1.75,'chin',men('youth',robe)],[-.62,2.05,'folded',men('adult',robe)],[-.15,1.55,'groundHug',men('youth',{dress:'tunic'})],[.30,1.85,'groundCross',men('youth',robe)],[.75,2.15,'cloak',men('youth',robe)],[1.22,1.75,'listen',men('adult',robe)],[.05,2.75,'behind',men('elder',robe)]])]));}
  // Farm produce on the ground, a row of sellers and those who bend over it.
  for(const [i,[x,z,turn]] of [[-327.5,-327.5,.1],[-325.2,-327.9,-.05],[-322.6,-327.4,.18],[-309.6,-317.1,3.0],[-307.1,-316.6,3.2],[-312.3,-317.0,3.1],[-291.5,-321.5,-1.4],[-291.2,-318.9,-1.7]].entries()){
    const f=[Math.sin(turn),Math.cos(turn)],side=[f[1],-f[0]],w=(u,v)=>[x+side[0]*u+f[0]*v,z+side[1]*u+f[1]*v],seller=i%3===1?women('elder',{cap:true}):men(i%2?'elder':'adult',{...slave,wears:i%2?['strawHat']:['pilos']});
    const [a,b]=w(.25,1.45),[c,d]=w(-.75,1.75),people=[at(x,z,turn,i%3===1?'groundCross':['groundKnees','groundCross','groundTalk'][i%3],seller,['groundBasket'],{room:.25})];
    if(i!==4)people.push(at(a,b,turn+Math.PI+.1,['talk','hip','chin'][i%3],i%2?women('adult',{wears:i%4===1?['veil']:[]}):men('adult',robe),i%2?['hand-basket']:[]));
    if(i%3!==2)people.push(at(c,d,turn+Math.PI-.4,['standR','folded'][i%2],i%2?men('youth',slave):women('adult',{dress:'peplos'}),i%2?['hand-leeks']:['hand-olives']));
    out.push(post('work',people));
  }
  // Water. Down with the jar empty in the hand, back with it full on the head.
  const f=southFrames.fountain,spout=(u,v)=>[f.x+f.c*u+f.s*v,f.z-f.s*u+f.c*v];
  for(const [i,[x,z,who]] of [[-334,-324,women()],[-297,-331,women('adult',{cap:true})],[-319,-334,women('youth')]].entries()){
    const [a,b]=spout(-2.6+i*1.6,7.4),[c,d]=spout(2-i,17),there=[...[[[-325,-319],[-318,-314.3]],[[-288,-326]],[[-306,-331],[-296,-329.4]]][i],[-285+i*1.7,-315-i],[c,d]];
    const home={...at(x,z,face(x,z,a,b),'standR',who),wait:[14,30],gait:'walk',take:['hand-jug'],via:there},well={...at(a,b,face(a,b,f.x,f.z),'idle',who),wait:[16,34],gait:'carry',take:['head-hydria'],via:[...there].reverse()};
    out.push(round('street',who,[home,well],{pace:.84}));
  }
  // Loads for the stalls: a farmer with his ass, porters from the South Stoa.
  {const go=(who,stops,more)=>out.push(round('work',who,stops,more));
    const a={...at(-338,-318,.6,'hip'),wait:[12,26],via:[[-326,-315],[-319.5,-326.8],[-305,-329.6],[-294,-328]]},b={...at(-283,-323,-2.4,'standR'),wait:[14,30],via:[[-294,-328],[-305,-329.6],[-319.5,-326.8],[-326,-315]]};
    go(men('adult',{...slave,wears:['petasos']}),[a,b],{pace:.76,herd:['pack']});
    const c={...at(-287,-330.5,2.2,'folded'),wait:[16,30],via:[[-300,-332],[-316,-328.5]]},d={...at(-331.5,-314.5,.3,'standR'),wait:[10,22],via:[[-316,-328.5],[-300,-332]]};
    go(men('elder',{dress:'tunic',wears:['pilos']}),[c,d],{pace:.72,herd:['mule']});
    for(const [i,[p,q,mid]] of [[[-311,-311],[-329,-333],[-319,-324]],[[-303,-310.5],[-289,-334],[-296,-321]],[[-322,-312],[-296,-335],[-317,-327.5]]].entries()){
      const up={...at(...p,face(...p,...q),'breath'),wait:[4,9],gait:'walk',take:[],via:[mid]},down={...at(...q,face(...q,...p),'hip'),wait:[8,16],gait:'shoulder',take:[i%2?'amphora':'sack'],via:[mid]};
      go(men(i===1?'youth':'adult',{...slave,dark:i===2}),[up,down],{pace:.9});
    }}
  // Friends who came to buy and stay to talk, never two groups alike.
  out.push(post('rest',[at(-333.6,-321.4,1.2,'cloak',men('adult',robe)),at(-332.4,-321.0,-1.9,'talk',men('elder',robe)),at(-332.9,-322.4,.15,'standR',men('youth',slave),['hand-basket'])],true));
  out.push(post('rest',[at(-311.6,-331.4,.4,'folded',women('adult',{wears:['veil']})),at(-311.0,-330.2,-2.6,'clasp',women()),at(-312.5,-330.4,1.9,'hip',women('youth'),['hand-jug'])],true));
  out.push(post('rest',[at(-294.6,-314.6,.3,'lean',men('elder',robe),['staff']),at(-294.0,-313.4,-2.7,'chin',men('adult',robe))],true));
  out.push(post('rest',about(-304.6,-333.2,[[.2,.66,'squat',men('child',{dress:'tunic'})],[2.4,.62,'squat',men('child',{dress:'tunic'}),['bones']],[4.4,.7,'squat',men('child',{dress:'tunic'})],[5.6,1.35,'hip',men('youth',{dress:'tunic'})]])));
  return out.map(clean);
}
// Two of the acts above are words for what the recordings already have.
const clean=p=>{for(const m of p.people)if(m.act==='sitless')m.act='talk';return p};

// ---- The ramp. d runs up it from the court at its foot, s across to the south.
const ramp=(d,s)=>[-234+.9775*d+.2107*s,-2.8-.2107*d+.9775*s],UP=Math.atan2(.9775,-.2107);
const on=(d,s,turn,act,who,things=[],more={})=>{const [x,z]=ramp(d,s);return at(x,z,UP+turn,act,who,things,more)};
/** The sheep that will not walk stands here. */
export const stubborn={place:ramp(30,-3),yaw:UP+.8,hands:ramp(31.9,-4.95)};
export function rampPeople(){
  const out=[],P=Math.PI;
  // One pulls, one pushes, one has been told to be patient with it.
  out.push(post('street',[on(32.21,-5.27,P+.8,'draw',men('adult',{dress:'tunic',wears:['petasos']})),on(29.27,-2.25,.8,'turnOver',men('youth',{dress:'tunic'})),on(31.5,-2.0,2.5,'clasp',women('adult',{wears:['veil']})),on(29.7,-5.0,-1.3,'hip',men('child'))]));
  // A priest going up in white, held up by people who want a word with him.
  out.push(post('rest',[on(49,3.6,P-.25,'talk',men('elder',{...robe,cloth:0xefe8d8,border:0x7c2f22,rich:true}),[]),on(47.6,3.3,.18,'listen',men('adult',robe)),on(47.9,4.7,-.35,'cloak',women('adult',{wears:['veil']}),['hand-basket']),
    on(50.2,4.7,P+.3,'balance',women('youth',{dress:'peplos',cap:false}),['head-loaves']),on(50.4,2.6,P-.3,'standR',men('youth',{dress:'tunic',cloth:0xe6ddc6}),['hand-jug']),on(51.3,3.9,P+.1,'folded',men('adult',{dress:'tunic',cloth:0xe6ddc6}))]));
  // The way is long and steep: the old rest, the young look back at the city.
  out.push(post('rest',[on(21,6.9,P+.5,'lean',men('elder',robe),['staff']),on(20.2,7.7,.9,'standR',women('adult',{cap:true}),['hand-oilFlask'])],true));
  out.push(post('rest',[on(61,-6.6,P-.5,'peer',men('youth',{dress:'tunic'})),on(61.9,-5.7,P-.2,'folded',men('youth',robe)),on(60.4,-5.4,-1.0,'chin',men('adult',robe))],true));
  out.push(post('rest',[on(9,-5.4,.3,'talk',women('adult',{wears:['veil']})),on(10.2,-5.0,P+.5,'clasp',women()),on(10.0,-6.4,-2.2,'balance',women('youth'),['head-figs'])],true));
  // Up with the gifts, down with empty hands. They go as households and neighbours, close together, and rest
  // together: [first halt, party of [who, gait, load, across, behind]].
  const parties=[
    [0,.84,[[men('elder',{...robe,rich:true}),'walk',[],.2,0],[women('adult',{wears:['veil']}),'walk',['hand-basket'],1.2,.5],[women('youth'),'carry',['head-figs'],2.2,1.3],[men('child'),'walk',[],1.7,-.6],[men('adult',slave),'shoulder',['amphora'],.6,2.1]]],
    [1,.80,[[women('adult',{cap:true}),'carry',['head-hydria'],4.6,0],[women(),'walk',['hand-oilFlask'],5.6,.3],[women('youth'),'carry',['head-linen'],5.1,1.4]]],
    [2,.86,[[men('adult',robe),'walk',[],1.6,0],[men('youth',{dress:'tunic'}),'walk',['hand-jug'],2.6,.4],[men('adult',{dress:'tunic',wears:['petasos']}),'walk',['hand-skin'],2.1,1.5]]],
    [4,.80,[[women('adult',{wears:['veil']}),'walk',['hand-basket'],-6.6,0],[women('elder',{cap:true}),'walk',[],-7.3,.3]]],
    // A small procession to an altar above: the girl with the basket goes first (Aristophanes, Acharnians 242; from memory), then the priest in
    // white, the wine, and the house whose offering it is. One behind the other, slowly, all at one pace. How many they are is a guess.
    [3,.60,[[women('youth',{tall:.95,cloth:0xe9dfc8,border:0x7c2f22,rich:true}),'carry',['head-loaves'],-1.45,0],[men('elder',{...robe,tall:.97,cloth:0xefe8d8,border:0x7c2f22,rich:true}),'walk',[],-1.45,1.35],
      [men('youth',{dress:'tunic',tall:.97,cloth:0xe6ddc6}),'walk',['hand-jug'],-1.45,2.55],[women('adult',{tall:.95,wears:['veil']}),'walk',['hand-basket'],-1.55,3.75],[men('adult',{...robe,tall:1}),'walk',[],-1.40,4.95]],'rite']];
  const file={};
  // Nobody halts within two metres of the parapet: somebody who did stood askew against it.
  for(const [n,[from,pace,party,trade]] of parties.entries())for(const [i,[who,gait,load,s,back]] of party.entries()){
    const halts=trade?[[6,0],[27,0],[56,0],[74,0]]:[[6,.1],[29+n*3,.2],[52-n*2,-.1],[74,0]],side=s+[4.5,1.5,4.2,6.6,0][n],stops=[];
    // Whoever rests turns to the others.
    for(const [k,[d,turn]] of halts.entries())stops.push({...on(d-back,s,k===3?P*.9:trade?.1*(i%3-1):turn+(i%2?-.5:.5),gait==='carry'?'balance':gait==='shoulder'?'restLoad':['standR','breath','peer','hip'][(i+k)%4],who,load),wait:trade?[6,6]:[4+back,4.6+back],gait,take:load,trade});
    for(const [k,[d,turn]] of [...halts].reverse().slice(1,3).entries())stops.push({...on(trade?d-back:d+back,side,P+turn,['hip','standR'][k%2],who),wait:trade?[5,5]:[3+back,3.6+back],gait:'walk',take:[],trade});
    stops[3].take=[];stops[3].gait='walk';if(trade){(file.people??=[]).push({...stops[from],who,round:stops,from,pace:pace/(who.sex==='women'?.98:1.08)/Math.sqrt(who.tall)});continue}
    out.push(round('street',who,stops,{pace,from:from%stops.length}));
  }
  out.push(post('street',file.people)); // they come and go together
  return out;
}

export function squareCord(ground){
  const [x,z]=stubborn.place,[a,b]=stubborn.hands,s=Math.sin(stubborn.yaw),c=Math.cos(stubborn.yaw);
  return cord('ramp:halter',[a,ground(a,b)+1.02,b],[x+s*.34,ground(x,z)+.55,z+c*.34],{sag:.05,radius:.009});
}
/** Animals that stand about: [id,x,z,yaw]. */
export function squareBeasts(){
  const out=[['sheep_alert',...stubborn.place,stubborn.yaw],['dog_standing',-314.9,-319.2,-1.1],['dog_resting',-329.4,-329.2,1.4]];
  // Doves on the crumbs of the quarrel.
  for(let i=0;i<9;i++)out.push(['pigeon_perched',-317.0+1.5*Math.cos(i*2.4)*Math.sqrt(i*.3),-320.6+1.3*Math.sin(i*2.4)*Math.sqrt(i*.3),i*1.9]);
  return out;
}
