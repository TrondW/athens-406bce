// Pieces made for the larger houses alone, beside the fittings that every house
// shares (home-fittings.js). Each is called with the builders of its room:
//   wood, clay, paint   coloured corner by corner
//   metal, stone        one tint, shaded
//   goods               woven things
// and stands at the origin, its back towards -z. FORMS follow vase paintings and
// finds as the comments say; that a piece stood in these houses is CONJECTURE.
import {Matrix4} from 'three';
import {boxC,lathe,tube} from '../arch/geom.js';
import {paint,vessel} from './household-objects.js';
import {coarse,klismos} from '../sculpt/wares.js';
import {garland} from '../plants/garlands.js';
import {dishOf,paintFruit,paintHerbs} from '../plants/table-fruit.js';

export const C={cream:0xe9dcc0,white:0xefe7d6,plain:0xd9c6a4,red:0x9a3524,deep:0x7d2a1f,ochre:0xc58d3e,blue:0x39536b,black:0x2a2523,line:0xf0e5cb,sealed:0x9c5a41,
  wood:0x855a35,dark:0x553621,beam:0x6d4527,pale:0xb98a57,bronze:0x9a7440,poros:0xcdb68f,marble:0xe7e0d0,clay:0xb56f49,ash:0x8b8378,straw:0xbfa05c};
export const P=Object.fromEntries(Object.entries(C).map(([k,v])=>[k,paint(v)]));
export const tone=v=>[v,0,0,0];
const tau=Math.PI*2,hash=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};
const turned=(m,x,y,z,profile,n=14)=>{m.push().translate(x,y,z);vessel(m,profile,n);m.pop()};
let chair=null;

// What a small altar keeps of its last fires: a low heap of ash, darker in
// the middle, with the charred ends of split wood lying in it.
export function ashes(m,y,w,d,seed=5){
  // Rings of a wavering outline, so the edge thins out into the scorched stone.
  const n=40,rings=[[0,.052,0x6b6560],[.22,.050,0x7d766e],[.45,.042,0x8f887e],[.68,.028,0x99928a],[.86,.012,0x857e76],[1,.0008,0x544d47]];
  const at=(k,i)=>{const [r,h]=rings[k],a=i/n*tau,q=r*(1+.07*Math.sin(3*a+seed)+.045*Math.sin(7*a+2)+.02*Math.sin(13*a)),b=k&&k<5?.006*(hash(i%n*7+k*31+seed)-.5):0;return [Math.cos(a)*q*w/2.2,y+h+b,-Math.sin(a)*q*d/2.2]};
  for(let k=0;k<5;k++)for(let i=0;i<n;i++){const c=paint(rings[k+1][2],.94+.12*hash(i*13+k*5+seed));if(k)m.quadP(at(k,i),at(k+1,i),at(k+1,i+1),at(k,i+1),c);else m.triP(at(0,0),at(1,i),at(1,i+1),c)}
  for(let i=0;i<9;i++){
    const a=hash(seed+i*3)*tau,r=.05+.16*hash(seed+i),l=.07+.09*hash(seed+i*5),s=.010+.006*hash(seed+i*9);
    m.push().translate(Math.cos(a)*r*w/.46,y+.038,Math.sin(a)*r*d/.46*.8).rotateY(hash(seed+i*11)*tau).rotateZ(Math.PI/2+(hash(seed+i*2)-.5)*.4);
    const c=i%4?0x211c19:0x4a3324;vessel(m,[[.001,-l/2,c],[s*.8,-l/2,c],[s*1.1,0,c],[s*.9,l/2,c],[.001,l/2,c]],8);m.pop();
  }
}
export const made={
  // High chair with arms and a footstool: the seat of the man who answers.
  throne({wood:w,metal,goods}){
    const b=(x,y,z,a,h,d,k=P.wood)=>boxC(w,x,y,z,a,h,d,0,k);
    for(const x of [-.31,.31]){b(x,.36,.27,.075,.72,.075,P.dark);b(x,.66,-.28,.075,1.32,.065,P.dark);b(x,.74,0,.07,.05,.62);for(const y of [.16,.46])b(x,y,0,.045,.05,.5);
      for(const y of [.10,.40,.62])b(x,y,.27,.10,.035,.10,P.ochre)}
    b(0,.47,0,.66,.06,.60);b(0,.14,.27,.56,.05,.04);b(0,1.24,-.285,.70,.16,.045);b(0,.90,-.285,.56,.34,.022);b(0,1.335,-.285,.76,.035,.075,P.dark);
    for(const x of [-.31,.31]){metal.push().translate(x,1.352,-.285);lathe(metal,[[.036,0],[.04,.02],[.02,.05],[.0001,.07]],10,{});metal.pop()}
    b(0,.115,.62,.50,.05,.28);for(const x of [-.2,.2])for(const z of [.52,.72])b(x,.045,z,.06,.09,.06,P.dark);
    goods.stuffed('pillow-rays',{x:0,y:.545,w:.56,h:.13,d:.50,seed:91});
  },
  bench({wood:w},{length=1.8}={}){
    const n=Math.max(2,Math.round(length/1.2)+1);
    for(let i=0;i<n;i++)boxC(w,-length/2+.12+(length-.24)*i/(n-1),.20,0,.09,.40,.34,0,P.dark);
    boxC(w,0,.425,0,length,.055,.42,0,P.wood);boxC(w,0,.33,.12,length-.2,.07,.03,0,P.dark);
  },
  // Clay tub of the hip-bath form known from houses, with a seat and a sunk foot.
  tub({clay:w}){
    const at=(a,s,y)=>[Math.cos(a)*s*(.44+.12*Math.cos(a)),y,Math.sin(a)*s*.36];
    const rings=[[.72,0],[.86,.22],[1,.50],[1.04,.53],[.92,.53],[.86,.45],[.74,.16],[.6,.10]];
    for(let k=0;k+1<rings.length;k++)for(let i=0;i<28;i++){const a=i*Math.PI/14,b=(i+1)*Math.PI/14;w.quadP(at(b,...rings[k]),at(a,...rings[k]),at(a,...rings[k+1]),at(b,...rings[k+1]),P.clay)}
    for(let i=0;i<28;i++)w.triP([.05,.10,0],at((i+1)*Math.PI/14,.6,.10),at(i*Math.PI/14,.6,.10),P.clay.map(v=>v*.7));
  },
  // Bedding for guests on the floor: a sack of wool, covers, a fleece.
  pallet({goods},{seed=1}={}){
    goods.stuffed('ticking',{y:.07,w:1.75,h:.15,d:.74,full:6,seed});goods.stuffed(['pillow-linen','pillow-blue'][seed%2],{x:-.68,y:.20,w:.44,h:.17,d:.56,seed});
    goods.m.multiply(new Matrix4().makeTranslation(.12,.155,0));goods.rug(['cover-brown','cover-plain','cover-chequers'][seed%3],{w:1.45,d:1.0,seed,thick:.02,fringe:true});goods.m.multiply(new Matrix4().makeTranslation(-.12,-.155,0));
  },
  // Light chair with curved legs (klismos), a cushion on it.
  chair({wood,goods},{pillow='pillow-blue',seed=3}={}){
    chair??=coarse(klismos,.3);
    for(const [part,g] of chair)wood.merge(g,null,[...(part==='seat'?P.straw:P.wood),0]);
    if(pillow)goods.stuffed(pillow,{y:.455,w:.40,h:.09,d:.38,seed,nu:10,nv:8});
  },
  // Low round table on three legs, with a jug, two cups and figs in a bowl.
  sidetable({wood,clay}){
    turned(wood,0,.47,0,[[.27,0,C.dark],[.30,.012,C.wood],[.30,.035,C.wood],[.285,.045,C.pale],[.002,.045,C.pale]],24);
    for(let i=0;i<3;i++){const a=i*tau/3+.3;wood.push().rotateY(a).translate(.20,.235,0).rotateZ(.10);boxC(wood,0,0,0,.05,.48,.045,0,P.dark);boxC(wood,.025,-.21,0,.09,.06,.055,0,P.dark);wood.pop()}
    turned(clay,-.10,.515,-.10,[[.045,0,C.black],[.072,.05,C.black],[.075,.10,C.clay],[.045,.155,C.black],[.040,.185,C.black],[.055,.20,C.black],[.040,.198,C.black],[.002,.12,C.black]],16);
    for(const [x,z] of [[.13,-.09],[-.04,.17]])turned(clay,x,.515,z,[[.032,0,C.black],[.010,.012,C.black],[.012,.035,C.black],[.070,.062,C.black],[.074,.075,C.clay],[.064,.070,C.black],[.002,.045,C.black]],14);
    turned(clay,.10,.515,.10,[[.05,0,C.clay],[.095,.045,C.clay],[.10,.055,C.ochre],[.088,.050,C.clay],[.002,.02,C.clay]],16);
    dishOf(clay,'fig',.10,.535,.10,7,{R:.050,rise:.33});
  },
  // Oven of clay on a stone bench, its mouth to the front, loaves beside it.
  // Domed ovens in a bench are drawn after terracotta models of bakers; a
  // house more often used a clay bell set over the hearth.
  oven({clay,stone,paint:col}){
    boxC(stone,0,.27,.10,1.36,.54,1.16,.014,tone(.96));
    const R=.52,n=40,m=16,shade=y=>paint(0xa9764f,.70+.24*(1-Math.exp(-3*y)));
    // Open only below the arch, whole above it. The clay is darkest at the mouth.
    const at=(i,j)=>{const e=j/m*Math.PI/2,h=Math.sin(e)**.92*.60,open=.68*Math.sqrt(Math.max(0,1-(h/.35)**2)),a=open+(tau-2*open)*i/n;return [Math.sin(a)*R*Math.cos(e)**.8,.54+h,Math.cos(a)*R*Math.cos(e)**.8]};
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)clay.quadP(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),shade(j/m));
    // The mouth: a low arch with a raised lip, blackness behind it.
    const lip=(t,r,z)=>{const a=Math.PI*t;return [Math.cos(a)*r,.55+Math.sin(a)*r*1.06,z]};
    for(let k=0;k<12;k++){
      const a=k/12,b=(k+1)/12,c=paint(0x8f5f41,.55+.35*Math.abs(a-.5));
      clay.quadP(lip(a,.25,.55),lip(a,.32,.52),lip(b,.32,.52),lip(b,.25,.55),c);clay.quadP(lip(a,.32,.52),lip(a,.34,.40),lip(b,.34,.40),lip(b,.32,.52),c);
      clay.quadP(lip(a,.34,.40),lip(a,.36,.20),lip(b,.36,.20),lip(b,.34,.40),shade(.2));
      clay.quadP(lip(b,.25,.55),lip(b,.22,.30),lip(a,.22,.30),lip(a,.25,.55),paint(0x2a1d15));col.triP([0,.55,.31],lip(a,.23,.31),lip(b,.23,.31),paint(0x0e0907));
    }
    for(let i=0;i<12;i++)boxC(col,(hash(i)-.5)*.32,.565,.36+.12*hash(i+9),.05+.04*hash(i+3),.03,.04,0,paint(i%4?0x2b2320:0xd8571c,i%4?1:1.4));
    for(const [x,z,s] of [[.55,.50,1],[.52,.26,.94],[-.55,.46,1.04]]){turned(clay,x,.54,z,[[.09*s,0,0xb07a3a],[.115*s,.03,0xc58f48],[.085*s,.065,0xd3a35c],[.002,.075,0xdcb06a]],14);for(const r of [0,1]){clay.push().translate(x,.617,z).rotateY(r*Math.PI/2+.4);boxC(clay,0,-.004,0,.15*s,.006,.010,0,paint(0x8a5a2a));clay.pop()}}
  },
  // Work bench with a fish on a board, a knife, onions and a mortar's pestle.
  // Fish was what an Athenian cook was sent out to buy (Aristophanes, passim).
  cooktable({wood,clay,paint:col}){
    for(const x of [-.62,.62])for(const z of [-.22,.22])boxC(wood,x,.38,z,.07,.76,.07,0,P.dark);
    boxC(wood,0,.79,0,1.44,.06,.58,0,P.wood);boxC(wood,0,.22,0,1.2,.035,.42,0,P.wood);
    boxC(wood,-.22,.83,.04,.62,.022,.30,0,P.pale);
    const fish=(x,z,l,turn,back,side)=>{
      clay.push().translate(x,.842,z).rotateY(turn);const n=11,k=8,w=t=>l*.135*Math.sin(Math.PI*Math.min(1,t*1.08))**.62*(1-.42*t),at=(i,j)=>{const t=i/n,a=j/k*tau,r=w(t)+.002;return [(t-.5)*l,r*.55+Math.sin(a)*r*.62,Math.cos(a)*r]};
      for(let i=0;i<n;i++)for(let j=0;j<k;j++){const c=paint(j<k/2?back:side,.85+.25*hash(i*7+j));clay.quadP(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c);clay.quadP(at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j),c)}
      const T=[l*.47,.012,0];for(const s of [-1,1]){clay.triP(T,[l*.64,.016,s*l*.13],[l*.55,.012,0],paint(back));clay.triP(T,[l*.55,.012,0],[l*.64,.016,s*l*.13],paint(back))}
      for(const s of [0,1])boxC(col,-l*.40,w(.1)*1.05,(s?-1:1)*.012,.010,.006,.010,0,s?P.black:P.line);clay.pop();
    };
    fish(-.24,.10,.40,.16,0x5d6f78,0xc9c6b4);fish(-.20,-.03,.34,.05,0x6b5b52,0xcdb7a0);fish(-.27,-.11,.30,.24,0x9a4b3d,0xd99a84);
    boxC(col,.06,.846,.08,.20,.008,.028,0,paint(0x9aa0a0));boxC(wood,.20,.848,.085,.10,.020,.026,0,P.dark);
    for(let i=0;i<6;i++)paintFruit(clay,'onion',.34+.10*(i%3),i%3===1?.85:.846,-.14+.11*(i>>1&1)+.05*(i%2),{turn:i*2.1,lie:i%3===1?1.45:.10,s:.94+.03*(i%4),pick:i});
    turned(clay,.52,.82,.12,[[.07,0,C.clay],[.12,.06,C.clay],[.13,.075,C.ochre],[.115,.07,C.clay],[.002,.02,C.clay]],16);
    for(const [x,h] of [[-.42,.16],[-.10,.20],[.25,.14]])turned(clay,x,.24,0,[[.06,0,C.clay],[.12,h*.4,0x7a4a30],[.09,h*.9,C.clay],[.10,h,C.clay],[.085,h,C.clay],[.002,h*.5,C.black]],14);
  },
  // Cooking pots, one in another, as they are kept.
  potstack({clay},{seed=1}={}){
    for(let c=0;c<3;c++){let y=0;const x=(c-1)*.33,z=.05*Math.sin(c*3+seed);
      for(let i=0;i<4-c%2;i++){const r=(.155-.014*i)*(1+.06*hash(seed+c)),k=[0x6b4030,0x9b5c3e,0x54372b][(i+c+seed)%3];turned(clay,x,y,z,[[r*.6,0,k],[r,.05,k],[r*1.02,.075,C.clay],[r*.94,.075,k],[r*.55,.035,C.black],[.002,.03,C.black]],16);y+=.052}}
  },
  // Wide jars of barley and wheat with their measures; the grain shows.
  grain({clay,wood}){
    for(const [x,z,s,k] of [[-.34,0,1,0xcaa45a],[.36,.03,.92,0xd9bd7c]]){
      turned(clay,x,0,z,[[.18*s,0,C.clay],[.30*s,.22,0x9e5736],[.33*s,.46,C.clay],[.27*s,.66,C.clay],[.31*s,.71,C.ochre],[.31*s,.74,C.clay],[.25*s,.73,C.clay],[.25*s,.64,C.black]],22);
      turned(clay,x,.62*s,z,[[.25*s,0,k],[.16*s,.035,k],[.002,.055,k]],18);
    }
    turned(wood,.32,.67,.05,[[.05,0,C.wood],[.055,.08,C.wood],[.045,.08,C.dark],[.002,.03,0xd9bd7c]],12);
  },
  // Bunches of oregano, thyme and bay under the beams.
  herbs({wood,paint:col},{length=1.4}={}){
    boxC(wood,0,2.52,0,length,.028,.028,0,P.pale);
    for(let i=0;i<Math.round(length/.2);i++)paintHerbs(col,-length/2+.1+i*.2,2.40,0,{turn:i*1.9,l:.24+.03*(i%2),pick:[2,3,0,4][i%4],seed:i*31+5})
  },
  // Stone seat built against the wall, for people who wait for the door.
  seat({stone},{length=1.7}={}){
    boxC(stone,0,.40,0,length,.10,.44,.014,tone(1.07));for(const s of [-1,1])boxC(stone,s*(length/2-.17),.0,.0,.22,.72,.36,.012,tone(.98));
  },
  // Three steps of poros for getting on a horse; Greeks had no stirrups.
  mount({stone}){
    for(const [y,z,d] of [[.62,-.26,.34],[.42,.0,.86],[.21,.22,1.30]])boxC(stone,0,(y-.4)/2,-.43+d/2,.74,y+.4,d,.016,tone(.94+z*.2));
  },
  // A ring of bronze in a block of the wall for the halter.
  ring({metal}){
    metal.push().translate(0,0,.02);boxC(metal,0,.055,0,.075,.075,.03,.004,tone(.9));tube(metal,(t,o)=>{const a=t*tau;o[0]=Math.sin(a)*.075;o[1]=-.02+Math.cos(a)*.075;o[2]=.03+.02*(1-Math.cos(a))},.010,20,7,{aux:tone(1)});metal.pop();
  },
  // Base of dark and light stone for a small bronze.
  base({stone,paint:col},{h=.86,w=.62}={}){
    boxC(stone,0,.06,0,w+.22,.14,w+.22,.012,tone(1.05));boxC(stone,0,h/2+.05,0,w,h-.16,w,.012,tone(1.14));boxC(stone,0,h-.02,0,w+.10,.08,w+.10,.012,tone(1.2));
    garland(col,[-w*.40,h*.80,w/2],[w*.40,h*.80,w/2],{sag:.13,leaves:44,seed:7});
  },
  // Net and cage for tame quails, a common gift between men on the vases.
  cage({wood}){
    for(const y of [.02,.36])boxC(wood,0,y,0,.42,.025,.32,0,P.pale);
    for(let i=0;i<26;i++){const t=i/26*4,k=Math.floor(t),f=t-k,[x,z]=k===0?[-.2+.4*f,.15]:k===1?[.2,.15-.3*f]:k===2?[.2-.4*f,-.15]:[-.2,-.15+.3*f];boxC(wood,x,.19,z,.009,.33,.009,0,P.pale)}
    for(const [x,z,r] of [[-.07,.02,0],[.09,-.03,2.2]]){wood.push().translate(x,.09,z).rotateY(r);boxC(wood,0,0,0,.115,.075,.065,0,paint(0x8d6f4b));boxC(wood,.06,.05,0,.04,.045,.036,0,paint(0x7a5a3c));boxC(wood,.09,.048,0,.022,.010,.012,0,P.black);boxC(wood,-.07,.01,0,.04,.03,.045,0,paint(0x6a4e35));wood.pop()}
  },
};
