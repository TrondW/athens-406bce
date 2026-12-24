// The Assembly on the Pnyx, a morning about forty times a year.
//
// What the sources say, and what we make of it:
// - It met at dawn on the Pnyx, and men came late from the market
//   (Aristophanes, Acharnians 19-42; Ekklesiazousai 289-310, 376-393).
// - Scythian archers carried a rope wet with vermilion through the Agora and
//   drove the loiterers before it (Acharnians 21-22 with scholia; Ekkl. 378).
// - The people sat, on the bare rock (Knights 754, 783). The first hillside
//   held some 5,000 on about 2,400 square metres (Kourouniotes and Thompson,
//   Hesperia 1, 1932, 90-217; Hansen, The Athenian Assembly, 1987, 12-18).
//   In 406, with the fleet at sea, we seat about 2,000.
// - A herald opened it: Who wishes to speak? (Acharnians 45; Demosthenes
//   18.170). The fifty presidents of the tribe in office sat facing the people
//   and one of them was in the chair ([Aristotle], Ath. Pol. 44).
// - Citizens only, all men over eighteen. No women, slaves or foreigners sat
//   here, but foreigners could look on from the edge (Aeschines 3.224).
// Rows, lanes, faces, postures and sellers are conjectural.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {random} from './folk-wardrobe.js';
import {cord} from './cord.js';

const {enu:[X,Z],bearingDeg}=MONUMENTS_406BCE.pnyx_phase_1,A=bearingToRotY(bearingDeg),C=Math.cos(A),S=Math.sin(A);
/** The frame of src/arch/pnyx.js: x along the wall, z downhill towards the platform. */
export const toHill=(x,z)=>[X+x*C+z*S,Z-x*S+z*C];
export const fromHill=(x,z)=>[(x-X)*C-(z-Z)*S,(x-X)*S+(z-Z)*C];
const BEMA=[0,17.4];
/** Lanes men leave open to go forward and out. Lines in the hill's frame. */
const lanes=[[[-9,-27],[-11.4,-7.2],[-8,-4.6],[-6.6,3],[-4.6,12.5]],[[3,-30],[4.6,-14],[3.4,-2],[2.2,12.5]],[[24,-20],[17,-4],[9,12]],[[-29,-12],[-20,2],[-9.5,13.5]]];
/** Where late-comers walk: round both wings and along the back. */
export const lateWays=[[[37,17],[33.5,2],[27,-15],[12,-28.5],[-7,-31]],[[-38,15],[-34,-2],[-25,-18],[-9,-29.5]]];
/** Two hands four metres apart; the rope hangs between them. */
export const ropeEnds=[[-31.1,-7.9],[-27.6,-11.1]];
export const ropeYaw=Math.atan2(ropeEnds[0][0]-ropeEnds[1][0],ropeEnds[0][1]-ropeEnds[1][1])+Math.PI/2;
const away=(x,z,line)=>{let best=1e9;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,Math.hypot(x-a-t*u,z-b-t*v))}return best};
/** Inside the ground the crowd takes, with room for the old handful of sitters. */
export const onHill=(x,z)=>{const [u,v]=fromHill(x,z);return Math.abs(u)<40&&v>-34&&v<21.5};

// A quarter of them have their arms round the knees or on them; the rest cross their legs, lean back, sit
// drawn into themselves or prop the chin. Nobody sits like the man beside or before him.
const sitting=['groundCross','groundFold','groundLean','groundChin','groundCrossLeft','groundFoldLeft','groundLeanLeft','groundChinLeft','groundFold','groundHug','groundKnees','groundHugLeft','groundKneesLeft','groundCross','groundFoldLeft'];
const kind=a=>a?.replace(/Left$/,'');
const standing=['cloak','stand','standR','folded','behind','chin','hip','clasp','cloak'];
const citizen=(h,seed)=>{
  const age=h(1)<.12?'youth':h(1)<.40?'elder':'adult',poor=h(2)<.27;
  return {seed,sex:'men',age,dress:poor?'tunic':'himation',bare:poor&&h(3)<.35,shod:h(4)<.6,wears:h(5)<.055?['petasos']:poor&&h(5)<.36||h(5)>.965?['pilos']:[]};
};

/** Everyone in the crowd, or as many as the ground lets sit. ground and hit are the city's own. */
export function assemblyCrowd({ground,hit}){
  const people=[],face=(x,z)=>Math.atan2(BEMA[0]-x,BEMA[1]-z);
  const put=(x,z,turn,o,seed,sits)=>{
    const [wx,wz]=toHill(x,z),y=ground(wx,wz);if(!Number.isFinite(y)||hit(wx,wz,y,.26).hitCount)return false;
    const yaw=A+face(x,z)+turn,p={x:wx,y,z:wz,yaw,...o};
    if(sits){
      // Seat on the ground, feet on the ground, whatever the slope between.
      const fx=wx+Math.sin(yaw)*.44,fz=wz+Math.cos(yaw)*.44,drop=Math.max(-.22,Math.min(.12,ground(fx,fz)-y));p.feet=[drop,drop];p.sits=true;
    }
    p.dice=random(seed*1.9+5)(3);people.push(p);return true;
  };
  let row=0;
  for(let r=7.2;r<45;r+=(r<34?.90:.78)+.07*Math.sin(row*2.4)){
    row++;const back=r>33.5,half=(back?1.02:1.30)-.004*r,step=back?.58:.70;
    for(let a=-half+random(row*7.7)(1)*step/r,n=0;a<half;n++){
      const seed=row*211.3+n*3.17+1,h=random(seed);
      // Friends and demesmen sit close, then comes a gap.
      const knot=Math.sin(a*r*.9+row*.7)*Math.sin(a*r*.37+row*1.9),gap=step*(knot>.25?.86:knot<-.35?1.28:1)*(.92+.2*h(11));
      a+=gap/r;
      const ragged=.22*Math.sin(a*9+row*.45)+.16*Math.sin(a*23+row)+(h(12)-.5)*.24,q=r+ragged;
      const x=BEMA[0]+Math.sin(a)*q,z=BEMA[1]-Math.cos(a)*q;
      if(Math.abs(x)>35.5||z>13.8+.10*Math.max(0,Math.abs(x)-9)||z<-27.5)continue;
      const lane=Math.min(...lanes.map(l=>away(x,z,l)));if(lane<.62+.25*h(13)||lateWays.some(l=>away(x,z,l)<1.5)||away(x,z,ropeEnds)<2)continue;
      const edge=Math.abs(a)/half,full=back?.80-.045*(r-33.5):.97-.0035*r-.32*Math.max(0,edge-.72)/.28;
      if(h(14)>full)continue;
      const stands=back||edge>.93&&h(15)<.6||h(15)<.006,who=citizen(h,seed);
      // Every ninth man has turned to his neighbour.
      const side=h(16)<.5?-1:1,chatty=h(17)<.11;
      if(stands){
        const staff=who.age==='elder'&&h(18)<.75||h(18)<.10;
        put(x,z,(h(19)-.5)*.5+(chatty?side*.5:0),{who:staff?{...who,dress:'himation',bare:false}:who,act:staff?'lean':standing[Math.floor(h(20)*standing.length)],pool:staff?['lean']:standing,still:staff,things:staff?['staff']:[],chat:'listen',to:chatty?side*.85:0},seed,false);
      }else{
        const near=people.slice(-160).filter(p=>p.sits&&Math.hypot(p.x-toHill(x,z)[0],p.z-toHill(x,z)[1])<1.25),taken=new Set(near.map(p=>kind(p.act)));
        let k=Math.floor(h(20)*sitting.length);for(let i=0;i<sitting.length&&taken.has(kind(sitting[k]));i++)k=(k+2)%sitting.length;   // steps of four led too many to the knees
        put(x,z,(h(19)-.5)*.42+(chatty?side*.42:0),{who,act:sitting[k],pool:sitting,chat:side<0?'groundTalk':'groundTalkLeft',cheer:'groundCheer',to:chatty?side*.85:0},seed,true);
      }
    }
  }
  // The presidents who found no room on the benches sit on stools beside them.
  for(const s of [-1,1])for(let k=0;k<17;k++){
    const line=k%2,seed=9000+k*7.1+s*300,h=random(seed),x=s*(7.6+(k>>1)*.98+line*.4),z=19.4+line*1.05-.02*Math.abs(x),[wx,wz]=toHill(x,z),y=ground(wx,wz);
    if(h(1)<.1||hit(wx,wz,y,.26).hitCount)continue;
    people.push({x:wx,y,z:wz,yaw:A+Math.PI+(h(2)-.5)*.3-s*.12,who:{...citizen(random(seed+4),seed),dress:'himation',bare:false,rich:true,wears:[]},act:['sit','sitChin','sitClasp'][Math.floor(h(3)*3)],pool:['sit','sitClasp','sitChin','sitLean','sitTalk'],things:['stool'],dice:0,to:0});
  }
  return people;
}

/** The men in office and the people at the edge. They are folk of their own, always close enough to matter. */
export function assemblyPosts(){
  const posts=[],when='assembly',one=(x,z,yaw,act,who,things=[],more={})=>{const [wx,wz]=toHill(x,z);return {x:wx,z:wz,yaw:A+yaw,act,who:{sex:'men',...who},things,trusted:true,...more}};
  const add=(people,more={})=>posts.push({x:people[0].x,z:people[0].z,when,people,...more}),up=Math.PI,robe={dress:'himation',rich:true};
  add([one(.15,17.35,up+.05,'talk',{...robe,age:'adult',seed:51})],{talk:false});
  add([one(-1.55,18.55,up+.35,'lean',{dress:'himation',age:'adult',cloth:0xe8e0cc,border:0x7c2f22,seed:52},['staff'])]);
  // Benches of src/arch/pnyx.js: places clear of the tablet, jug and cushion.
  for(const [bx,bz,turn,seats] of [[-4.81,19.44,.132,[-1.08,-.40,.28]],[4.67,19.87,-.163,[-.42,.30,1.10]]])
    add(seats.map((u,i)=>one(bx+Math.cos(turn)*u,bz-Math.sin(turn)*u,up+turn+(i-1)*.12,'sit',{...robe,age:i===1?'elder':'adult',seed:60+bx*3+i*7},[],{sit:true})),{talk:true});
  // The clerk writes standing (Ath. Pol. 54.3-5 knows several clerks).
  add([one(-2.95,17.5,up-.5,'write',{dress:'himation',age:'adult',seed:71},['tablet','stylus'])]);
  const archer=i=>({age:'adult',dress:'tunic',cloth:[0x7d5a30,0x6e3a26,0x8a7440][i%3],border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true,seed:80+i*5.3});
  for(const [i,[x,z,yaw]] of [[-7.4,16.2,up+.3],[7.2,16.4,up-.25],[-31,9.5,1.9],[30.5,10.5,-1.9],[-24,-20.5,.5],[21.5,-21.8,-.5]].entries())
    add([one(x,z,yaw,i%2?'hip':'folded',archer(i))]);
  // Two with the red rope come up from the side of the Agora, behind the last late-comers.
  const [p,q]=ropeEnds;add([one(...p,ropeYaw,'ropeL',archer(7)),one(...q,ropeYaw,'ropeR',archer(8))]);
  // Bread, sausages and water at the way in. Sellers there are conjectural.
  add([one(-27.4,-21.6,.75,'sit',{dress:'tunic',age:'elder',bare:true,wears:['pilos'],seed:91},['stool','groundBasket'],{sit:true}),one(-26.1,-20.6,up+.65,'idle',{dress:'himation',seed:92}),one(-27.6,-19.9,up-.2,'idle',{dress:'tunic',age:'youth',seed:93},['hand-basket'])],{talk:true});
  add([one(-18,-26.3,.3,'idle',{dress:'tunic',bare:true,seed:94},['hand-skin']),one(-17.5,-25.2,up+.4,'drink',{dress:'tunic',age:'adult',wears:['petasos'],seed:95},['cup']),one(-18.9,-25.3,up-.5,'idle',{dress:'himation',age:'elder',seed:96})],{talk:true});
  return posts;
}
/** The rope itself, wet with vermilion from Keos. Whoever it touched was fined. */
export function assemblyRope(ground){
  const yaw=A+ropeYaw,[p,q]=ropeEnds.map(([x,z],i)=>{const [a,b]=toHill(x,z),side=i?-.41:.41;
    return [a+Math.cos(yaw)*side+Math.sin(yaw)*.13,ground(a,b)+.985,b-Math.sin(yaw)*side+Math.cos(yaw)*.13]});
  return cord('assembly:red-rope',p,q,{sag:.42,radius:.015,color:0xa8301f,ends:.55});
}
