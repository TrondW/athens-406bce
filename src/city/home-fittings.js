// Furniture, tools and household goods for the excavated houses, workshops
// and shops. INTERPRETATION unless a comment names a find: the reports give
// walls and a few objects, not where anything stood on one day in 406.
// Forms follow Attic vase paintings and the Attic Stelai lists (furniture
// sold in 414): couch, three-legged table, stool, chest, upright loom.
// Local frame of one piece: +y up, its back toward -z.
import {Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {paint,paintedMesh,vessel} from './household-objects.js';
import {vaseGroup,vaseMaterial} from '../world/museum-vases.js';
import {mulberry32} from '../core/rng.js';

const wood=0x8d5a33,dark=0x4f2f1d,pale=0xbd8a55,clay=0xb86e48,slip=0x2f221d,buff=0xd2b07c,
  iron=0x34302c,bronze=0x8a6a3a,linen=0xe3d6b8,red=0x8f3527,ochre=0xc08a36,blue=0x3d5670,
  leather=0x7a4a2a,marble=0xe9e4d8,stone=0x9d9484,ash=0x77716a,charcoal=0x231e1a,straw=0xbfa05c,
  bone=0xd8ccae,wool=0xd9cbb0,green=0x5d6b3a;
const tau=Math.PI*2;
// boxC marks chamfers in the second aux channel, which here is the green of
// the tint, so goods are cut without them.
const box=(m,x,y,z,w,h,d,k=wood)=>boxC(m,x,y,z,w,h,d,0,paint(k));
// Turned work. profile: [radius,height,colour].
function turned(m,x,y,z,profile,n=12){
  m.push().translate(x,y,z);
  vessel(m,profile,n);
  m.pop();
}
const post=(m,x,y,z,h,r,k)=>turned(m,x,y,z,[[r*.8,0,k],[r,h*.08,k],[r*.55,h*.16,k],
  [r*1.15,h*.3,k],[r*.7,h*.42,k],[r*.82,h*.8,k],[r*1.05,h*.9,k],[r*.9,h,k]],10);
const disc=(m,x,y,z,r,h,k,n=14)=>turned(m,x,y,z,[[r,0,k],[r,h,k],[.002,h,k]],n);

// A woven cloth with coloured bands and a row of woven squares near each end,
// lying a little creased on a support of w by d, its front edge falling in
// folds. INTERPRETATION: banded textiles as vase painters draw them.
function cloth(m,w,d,y,colours,drop=0,z=0){
  const n=colours.length*3,step=w/n,front=z+d/2;
  const top=(x,v)=>y+.004*Math.sin(x*23+v*17)+.003*Math.sin(v*41-x*9);
  const fold=x=>.017*Math.sin(x*29)+.008*Math.sin(x*71);
  for(let i=0;i<n;i++){
    const a=-w/2+i*step,b=a+step,k=paint(colours[Math.floor(i/3)]);
    for(let j=0;j<4;j++){
      const p=z-d/2+j*d/4,q=p+d/4;
      m.quadP([a,top(a,p),p],[a,top(a,q),q],[b,top(b,q),q],[b,top(b,p),p],k);
    }
    if(drop)m.quadP([a,top(a,front),front],[a,y-drop+fold(a),front+.02+fold(a)],
      [b,y-drop+fold(b),front+.02+fold(b)],[b,top(b,front),front],k);
  }
  for(const s of [.12,.88])for(let i=0;i<Math.floor(d/.09);i++){
    const v=z-d/2+.02+i*.09,u=-w/2+w*s;
    box(m,u+(i%2?.02:-.02),top(u,v)+.005,v,.045,.006,.045,i%2?linen:slip);
  }
}
// A stuffed cushion or mattress: pinched seams, a full belly that sags where
// it is used, and woven bands across it.
function cushion(m,x,y,z,w,h,d,bands){
  const nx=Math.max(12,bands.length),nz=10;
  const at=(i,j,side)=>{
    const u=i/nx*2-1,v=j/nz*2-1,full=Math.pow((1-u**4)*(1-v**4),.4);
    const lift=side>0?.01+(h-.01)*full*(1-.18*Math.exp(-3*(u*u+v*v))):.01-.01*full;
    return [x+u*w/2*(.93+.07*v*v),y+lift,z+v*d/2*(.93+.07*u*u)];
  };
  for(let i=0;i<nx;i++){
    const k=paint(bands[Math.floor(i*bands.length/nx)]);
    for(let j=0;j<nz;j++)for(const side of [1,-1]){
      const q=[at(i,j,side),at(i,j+1,side),at(i+1,j+1,side),at(i+1,j,side)];
      if(side<0)q.reverse();
      m.quadP(...q,k);
    }
  }
}
// Folded garments: each a soft layer with a rounded front fold, drooping
// corners and a coloured border.
function folded(m,x,y,z,w,d,colours,r){
  const profile=[[-.5,.1],[-.3,.95],[.05,.8],[.36,1],[.48,.82],[.52,.5],[.49,.16],[.4,0],[-.46,0]];
  colours.forEach((colour,layer)=>{
    const h=.036,wide=w*(1-.08*layer),deep=d*(1-.1*layer),x0=x+(r()-.5)*.035,z0=z+(r()-.5)*.025;
    const at=(i,p)=>{
      const s=i/10-.5,[v,t]=profile[p%profile.length],end=1-.6*(2*s)**6;
      return [x0+s*wide,y+layer*h*.86+h*t*end*(1+.16*Math.sin(s*11+layer*2)*(t>.5)),
        z0+v*deep*(.95+.05*end)+.006*Math.sin(s*17+layer)];
    };
    const border=colour===linen?red:linen;
    for(let i=0;i<10;i++){
      const k=paint(i===1||i===8?border:colour);
      for(let p=0;p<profile.length;p++)m.quadP(at(i,p),at(i,p+1),at(i+1,p+1),at(i+1,p),k);
    }
    for(const i of [0,10])for(let p=1;p<profile.length-1;p++)m.triP(at(i,0),at(i,p),at(i,p+1),paint(colour));
  });
}
const kit={
  // Wooden couch: turned legs, leather lacing, mattress, woven cover, pillow.
  kline(m,r){
    for(const x of [-.89,.89])for(const z of [-.37,.37])post(m,x,-.08,z,x<0?.68:.52,.055,dark);
    for(const z of [-.37,.37])box(m,0,.37,z,1.86,.09,.06,wood);
    for(const x of [-.89,.89])box(m,x,.37,0,.06,.09,.74,wood);
    for(let i=0;i<9;i++)box(m,-.72+i*.18,.405,0,.04,.012,.72,leather,0);
    cushion(m,0,.405,0,1.78,.12,.74,[linen]);
    const main=[red,ochre,blue,linen][Math.floor(r()*4)];
    cloth(m,1.28,.76,.517,[main,main,linen,slip,main,main,main,slip,linen,main,main],.17,0);
    cushion(m,-.71,.515,0,.34,.14,.64,[red,linen,red,red,slip,red,red,slip,red,red,linen,red]);
    cushion(m,-.73,.625,.01,.27,.11,.5,[ochre,slip,ochre,ochre,linen,ochre,ochre,linen,ochre,ochre,slip,ochre]);
  },
  // Small three-legged table with what is left of a meal.
  table(m,r){
    for(let i=0;i<3;i++){
      const a=i*tau/3+.5;
      post(m,Math.cos(a)*.2,-.03,Math.sin(a)*.15,.5,.032,dark);
    }
    box(m,0,.49,0,.66,.045,.45,wood,.012);
    turned(m,-.17,.514,.03,[[.04,0,slip],[.012,.015,slip],[.014,.05,slip],[.085,.075,slip],[.092,.095,clay],[.075,.092,slip],[.002,.06,slip]],14);
    turned(m,.12,.514,-.05,[[.1,0,clay],[.13,.035,buff],[.115,.03,clay],[.002,.015,clay]],14);
    for(let i=0;i<5;i++)turned(m,.12+(r()-.5)*.11,.53,-.05+(r()-.5)*.11,
      [[.008,0,0x3b2a35],[.022,.02,i%2?0x4a2c44:green],[.002,.042,green]],7);
    disc(m,.21,.514,.13,.055,.022,0xc69a55,9);
  },
  stool(m){
    for(const x of [-.19,.19])for(const z of [-.17,.17])post(m,x,-.04,z,.44,.03,dark);
    for(const z of [-.17,.17])box(m,0,.37,z,.42,.05,.035,wood);
    for(const x of [-.19,.19])box(m,x,.37,0,.035,.05,.36,wood);
    box(m,0,.415,0,.4,.04,.34,leather,.012);
  },
  // Panelled chest on short feet, with bronze studs and a folded garment.
  chest(m,r){
    for(const x of [-.46,.46])for(const z of [-.23,.23])box(m,x,.04,z,.08,.14,.08,dark);
    box(m,0,.3,0,1,.4,.52,wood,.012);
    for(const x of [-.24,.24]){
      box(m,x,.3,.266,.38,.27,.014,pale);
      box(m,x,.3,.276,.3,.19,.012,wood);
      for(const u of [-.13,.13])for(const v of [-.07,.07])disc(m,x+u,.3+v,.281,.012,.01,bronze,8);
    }
    box(m,0,.525,0,1.06,.055,.57,dark,.012);
    folded(m,-.19,.552,0,.48,.38,[linen,red,ochre],r);
  },
  // Upright warp-weighted loom: cloth woven from the top, warp held taut by
  // two rows of clay weights (the common find of Greek houses).
  loom(m,r){
    for(const x of [-.66,.66]){
      box(m,x,.93,-.04,.075,1.94,.075,wood,.012);
      box(m,x,1.76,.04,.06,.06,.2,dark);
    }
    box(m,0,1.83,.02,1.5,.09,.09,dark,.02);
    box(m,0,.73,.06,1.38,.035,.035,pale);
    for(let j=0;j<12;j++){
      const k=[red,red,ochre,slip,linen,linen,slip,red,linen,linen,blue,linen][j];
      box(m,0,1.76-j*.052,.045,1.14,.053,.012,k,0);
      if(j===3)for(let i=0;i<18;i++)box(m,-.53+i*.0625,1.76-j*.052,.054,.028,.028,.008,ochre,0);
    }
    for(let i=0;i<38;i++){
      const x=-.555+i*.03,z=i%2?.09:.02;
      box(m,x,.66,z*.6+.02,.006,1.04,.006,wool,0);
      if(i%2===0||i%3===0){
        const y=.11+(i%2)*.075;
        turned(m,x,y,z,[[.024,0,clay],[.026,.012,clay],[.011,.07,buff],[.002,.075,clay]],5);
      }
    }
  },
  // Twenty loomweights and a spindle whorl lying on the floor, as found.
  weights(m,r){
    for(let i=0;i<20;i++){
      const x=(i%5-2)*.13+(r()-.5)*.07,z=(Math.floor(i/5)-1.5)*.12+(r()-.5)*.07;
      turned(m,x,0,z,[[.035,0,clay],[.037,.014,clay],[.016,.075,buff],[.002,.082,clay]],5);
    }
    disc(m,.38,0,.1,.028,.018,slip,10);
  },
  basket(m,r){
    turned(m,0,0,0,[[.13,0,0x8c6b36],[.17,.06,straw],[.19,.16,0x9b7a40],[.24,.3,straw],[.25,.33,0x8c6b36],[.22,.32,0x6e5329],[.002,.2,0x6e5329]],16);
    for(let i=0;i<7;i++){
      const a=i*2.4,d=i?.11:0,k=[wool,red,wool,ochre,wool,blue,wool][i];
      turned(m,Math.cos(a)*d,.27+(i?0:.04),Math.sin(a)*d,[[.002,0,k],[.055,.03,k],[.06,.06,k],[.035,.1,k],[.002,.11,k]],9);
    }
  },
  // Portable clay brazier with a lidded cooking pot, embers and a ladle.
  brazier(m,r){
    turned(m,0,0,0,[[.17,0,clay],[.13,.08,clay],[.2,.2,0x9c5a3c],[.22,.23,slip],[.17,.22,charcoal],[.002,.17,charcoal]],16);
    for(let i=0;i<9;i++)box(m,(r()-.5)*.2,.19,(r()-.5)*.2,.045,.03,.035,i%3?charcoal:0xd1571f,.008);
    turned(m,0,.22,0,[[.07,0,charcoal],[.14,.05,0x57372a],[.15,.12,clay],[.09,.18,clay],[.11,.2,clay],[.085,.22,clay],[.02,.25,slip],[.002,.26,slip]],16);
    box(m,.34,.02,.14,.34,.018,.025,bronze);
    for(let i=0;i<5;i++)box(m,-.36+i*.02,.035+(i%2)*.03,.02+i*.035,.34,.04,.045,i%2?dark:wood,.014);
  },
  // Saddle quern with its rubber, a heap of barley and a flour dish.
  quern(m,r){
    box(m,0,.16,0,.58,.32,.42,stone,.05);
    box(m,0,.34,0,.46,.055,.3,0x77726a,.026);
    box(m,.03,.39,0,.12,.055,.28,0x6d685f,.026);
    turned(m,.45,0,0,[[.12,0,clay],[.17,.07,clay],[.19,.09,buff],[.15,.07,0xe8dcc0],[.002,.1,0xece2c8]],14);
    turned(m,-.48,0,.06,[[.15,0,straw],[.19,.2,0x9b7a40],[.2,.22,straw],[.17,.21,0xc9a95a],[.002,.27,0xd2b266]],14);
  },
  // Two-handled storage amphora and a water jar standing on the floor.
  jars(m,r){
    for(const [x,z,s] of [[-.27,0,1],[.2,-.04,.82],[.04,.27,.55]]){
      const k=r()<.5?clay:buff;
      disc(m,x,-.01,z,.14*s,.018,0x6b5844,12);
      turned(m,x,0,z,[[.07*s,0,k],[.19*s,.1*s,k],[.25*s,.38*s,k],[.24*s,.5*s,0x8c4a31],[.19*s,.62*s,k],
        [.085*s,.72*s,k],[.075*s,.84*s,k],[.115*s,.87*s,k],[.085*s,.87*s,k],[.06*s,.8*s,slip],[.002,.76*s,slip]],18);
      for(const h of [-1,1]){
        box(m,x+h*.125*s,.775*s,z,.11*s,.035*s,.05*s,k,.012);
        box(m,x+h*.175*s,.69*s,z,.04*s,.19*s,.05*s,k,.012);
      }
    }
  },
  pithos(m){
    disc(m,0,-.01,0,.33,.022,0x6b5844,16);
    turned(m,0,-.12,0,[[.2,0,clay],[.36,.25,0x9e5736],[.45,.66,clay],[.42,.9,0x9e5736],[.27,1.04,clay],[.31,1.09,buff],[.31,1.12,clay]],20);
    disc(m,0,1.0,0,.33,.035,wood,18);
    disc(m,0,1.035,0,.06,.05,dark,10);
  },
  // Wall shelf on brackets, with cups, small jugs, a lamp and a flask.
  shelf(m,r){
    for(const x of [-.55,.55])box(m,x,1.2,-.02,.05,.2,.18,dark);
    box(m,0,1.32,0,1.34,.04,.24,wood);
    for(let i=0;i<6;i++){
      const x=-.54+i*.215,k=r()<.6?slip:clay;
      if(i%3===0)turned(m,x,1.34,0,[[.035,0,k],[.06,.05,k],[.04,.11,k],[.05,.14,k],[.002,.11,slip]],11);
      else if(i%3===1)turned(m,x,1.34,0,[[.035,0,k],[.012,.02,k],[.075,.06,k],[.08,.075,clay],[.002,.05,slip]],12);
      else turned(m,x,1.34,0,[[.05,0,k],[.06,.02,k],[.05,.035,clay],[.012,.04,slip],[.002,.045,charcoal]],10);
    }
    // Strap bag and a string of garlic on pegs below.
    box(m,-.32,.99,-.07,.22,.24,.07,leather,.05);
    box(m,-.32,1.19,-.07,.025,.2,.02,dark);
    for(let i=0;i<8;i++)turned(m,.3+(i%2)*.035,1.16-i*.045,-.055,[[.01,0,linen],[.03,.025,bone],[.002,.055,straw]],7);
  },
  // A woven hanging on a rod: red ground, a key-pattern border above and
  // below and a fringe. Attested in vase painting, its design invented here.
  hanging(m,r){
    const ground=[red,blue,ochre][Math.floor(r()*3)];
    box(m,0,2.02,.02,1.42,.035,.04,dark);
    box(m,0,1.5,0,1.3,.98,.014,ground);
    for(const y of [1.91,1.09]){
      box(m,0,y,.012,1.3,.13,.008,linen);
      for(let i=0;i<11;i++){
        const x=-.55+i*.11;
        box(m,x,y+.035,.019,.075,.016,.004,slip);box(m,x+.03,y,.019,.016,.07,.004,slip);
        box(m,x-.01,y-.035,.019,.065,.016,.004,slip);box(m,x-.035,y-.012,.019,.016,.046,.004,slip);
      }
    }
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){
      const x=-.48+i*.24,y=1.35+j*.3;
      for(const [dx,dy] of [[0,0],[.022,.022],[-.022,.022],[.022,-.022],[-.022,-.022]])box(m,x+dx,y+dy,.01,.022,.022,.006,linen);
    }
    for(let i=0;i<30;i++)box(m,-.63+i*.0435,.96,.004,.012,.11,.006,ground);
  },
  mat(m,r){
    const k=r()<.5?[straw,0xa88a48]:[0x9b5a3c,straw];
    for(let i=0;i<15;i++)box(m,-.7+i*.1,.012,0,.097,.014,.95,k[i%3===0?1:0],0);
    for(const z of [-.44,.44])box(m,0,.021,z,1.48,.006,.05,dark,0);
  },
  // Terracotta basin on a fluted stand, for washing.
  louterion(m){
    turned(m,0,0,0,[[.21,0,buff],[.13,.08,buff],[.09,.3,clay],[.1,.58,buff],[.14,.64,clay],[.36,.71,buff],[.4,.76,buff],[.36,.765,clay],[.32,.72,0x6c8a86],[.002,.7,0x57736f]],22);
  },
  // Small house altar of poros with the ash of the last offering.
  altar(m,r){
    const poros=0xd8c4a0,shade=0xc2ab86;
    box(m,0,.05,0,.52,.16,.52,stone);
    box(m,0,.16,0,.44,.06,.44,shade);
    box(m,0,.42,0,.34,.46,.34,poros);
    for(const [y,w,k] of [[.67,.39,shade],[.71,.47,poros],[.755,.43,poros]])box(m,0,y,0,w,.04,w,k);
    // Side rolls of an Attic house altar, painted red at the ends.
    for(const x of [-.19,.19]){
      box(m,x,.82,0,.09,.09,.43,poros);
      for(const z of [-.218,.218])box(m,x,.82,z,.055,.055,.006,red);
    }
    for(let i=0;i<16;i++)box(m,(r()-.5)*.24,.782+r()*.02,(r()-.5)*.34,.03+r()*.04,.015,.03+r()*.04,i%4?ash:charcoal);
    for(let i=0;i<9;i++){const x=-.14+i*.035;turned(m,x,.46-.055*Math.sin(i/8*Math.PI),.19,[[.002,0,green],[.028,.022,green],[.002,.05,0x6f7b42]],6);}
    turned(m,.33,0,.12,[[.04,0,slip],[.075,.07,clay],[.045,.17,clay],[.02,.2,slip],[.033,.23,slip],[.002,.22,slip]],10);
  },
  // Marble worker: a bench with mallets, point, claw chisel, drill and a
  // pot of emery for rubbing down.
  toolbench(m,r){
    for(const x of [-.62,.62])for(const z of [-.22,.22])box(m,x,.3,z,.09,.68,.09,dark);
    box(m,0,.69,0,1.5,.09,.62,wood,.016);
    for(const x of [-.35,.02]){
      turned(m,x,.735,.02,[[.06,0,dark],[.075,.04,pale],[.07,.1,pale],[.055,.13,dark],[.002,.135,dark]],10);
      box(m,x+.13,.76,.02,.2,.035,.035,pale);
    }
    for(let i=0;i<6;i++){
      box(m,.18+i*.075,.748,-.04+(r()-.5)*.06,.022,.022,.24,iron,.004);
      box(m,.18+i*.075,.748,.1,.028,.028,.06,i%2?dark:bronze,.004);
    }
    box(m,-.62,.752,.18,.19,.012,.014,bone);// a bone stylus, as found
    turned(m,.62,.735,-.14,[[.06,0,clay],[.09,.07,clay],[.085,.1,clay],[.002,.085,0x3d3a38]],12);
  },
  // A block half worked, on two sleepers: drafted margin round a
  // point-picked face, lifting bosses on the ends, claw-chisel furrows on top,
  // the mallet and point laid down and spalls below.
  block(m,r){
    const face=0xd9d2c1,pit=0xb3ac9c,furrow=0xc4bdad;
    for(const x of [-.3,.3])box(m,x,.05,0,.14,.16,.62,wood);
    box(m,0,.37,0,.86,.48,.56,face);
    for(const y of [.165,.575])box(m,0,y,.282,.86,.055,.006,marble);
    for(const x of [-.4,.4])box(m,x,.37,.282,.055,.36,.006,marble);
    for(let i=0;i<170;i++)box(m,(r()-.5)*.72,.37+(r()-.5)*.34,.282,.008+r()*.016,.006+r()*.012,.005+r()*.01,i%3?pit:marble);
    for(const x of [-.445,.445])box(m,x,.4,0,.04,.12,.18,face);
    for(let i=0;i<13;i++)box(m,-.39+i*.065,.611,(r()-.5)*.04,.012,.004,.48+r()*.05,furrow);
    turned(m,.17,.612,.05,[[.045,0,dark],[.065,.025,pale],[.06,.085,pale],[.04,.105,dark],[.002,.108,dark]],10);
    box(m,.29,.655,.05,.18,.028,.028,pale);
    box(m,-.17,.624,-.08,.24,.018,.018,iron);
    for(let i=0;i<34;i++)box(m,(r()-.5)*1.1,.012,.34+r()*.2,.02+r()*.05,.012+r()*.02,.02+r()*.04,i%2?marble:face);
  },
  // A washing basin still being hollowed out, the foot still square.
  roughbasin(m,r){
    box(m,0,.06,0,.5,.18,.5,0xd9d3c4,.05);
    turned(m,0,.14,0,[[.17,0,0xd9d3c4],[.16,.14,marble],[.38,.28,marble],[.4,.36,marble],[.31,.365,0xd2ccbd],[.24,.3,0xc4beb0],[.002,.29,0xbdb7a9]],11);
    box(m,.12,.53,.05,.022,.022,.3,iron,.004);
  },
  // Unfinished statuette: the drapery only blocked out, puntello left.
  statuette(m){
    box(m,0,.3,0,.4,.6,.4,wood,.016);
    box(m,0,.65,0,.24,.09,.2,marble,.012);
    turned(m,0,.69,0,[[.105,0,marble],[.085,.22,0xe1dccf],[.095,.36,marble],[.055,.45,0xe1dccf],[.033,.48,marble],[.065,.54,0xe1dccf],[.05,.6,marble],[.002,.615,marble]],9);
    box(m,.09,.99,.02,.05,.22,.06,marble,.016);
  },
  // Marble chips and dust, the floor of a mason's yard.
  chips(m,r){
    for(let i=0;i<190;i++){
      const a=r()*tau,d=Math.sqrt(r())*.95,s=.012+r()*.04*(1-d*.6);
      const x=Math.cos(a)*d,z=Math.sin(a)*d*.75,k=paint(r()<.8?marble:0xc9c2b2);
      const p=[x+s,.004,z],q=[x-s*.6,.004,z+s*.8],t=[x-s*.5,.004,z-s*.9],u=[x,s*(.35+r()*.5),z];
      m.triP(p,u,q,k);m.triP(q,u,t,k);m.triP(t,u,p,k);
    }
  },
  // A shoemaker's low bench: awls, knife, lasts, hide and a tray of
  // hobnails and bone eyelets (both found at Simon's).
  cobbler(m,r){
    for(const x of [-.42,.42])for(const z of [-.14,.14])box(m,x,.2,z,.06,.46,.06,dark);
    box(m,0,.44,0,1.04,.07,.4,wood,.014);
    for(let i=0;i<3;i++){
      const x=-.34+i*.19;
      box(m,x,.5,-.05,.085,.055,.2,pale,.028);
      box(m,x,.55,-.11,.06,.07,.07,pale,.022);
    }
    for(let i=0;i<4;i++)box(m,.2+i*.045,.486,.06,.012,.014,.17,iron,.003);
    turned(m,.42,.475,-.07,[[.07,0,clay],[.095,.045,clay],[.075,.035,iron],[.002,.045,iron]],12);
    for(let i=0;i<26;i++)box(m,.2+r()*.16,.481,-.16+r()*.11,.012,.012,.012,i%4?iron:bone,.002);
    box(m,-.05,.488,.11,.34,.014,.17,leather,.004);
  },
  // Trodden scatter of hobnails with small bone rings or eyelets, as found in
  // the yard at Simon's (Thompson 1954 p. 54).
  hobnails(m,r){
    for(let i=0;i<70;i++){
      const a=r()*tau,d=.55*r();
      box(m,Math.cos(a)*d,.006,Math.sin(a)*d*.7,.014,.012,.014,i%5?iron:dark,0);
    }
    for(let i=0;i<9;i++){
      const a=r()*tau,d=.4*r();
      turned(m,Math.cos(a)*d,.001,Math.sin(a)*d*.7,
        [[.016,0,bone],[.016,.006,bone],[.007,.006,bone],[.007,0,bone]],9);
    }
  },
  // Black-glazed cup turned over to show the base where the owner scratched
  // his name (Agora P 22998, "of Simon"). The letters are too fine to model.
  cup(m){
    turned(m,0,0,0,[[.082,0,slip],[.078,.012,slip],[.055,.04,slip],[.02,.052,slip],
      [.022,.07,slip],[.044,.078,slip],[.044,.09,slip],[.032,.09,clay],[.002,.088,clay]],18);
  },
  // Finished and half-cut sandals hung on a rail.
  sandals(m,r){
    box(m,0,1.55,-.02,1.1,.04,.05,dark);
    for(let i=0;i<6;i++){
      const x=-.45+i*.18,k=i%2?leather:0x5d361f;
      box(m,x,1.36,0,.085,.25,.028,k,.012);
      for(const y of [1.42,1.3])box(m,x,y,.022,.1,.014,.012,dark,.002);
      box(m,x,1.5,-.005,.008,.09,.008,dark,0);
    }
    for(let i=0;i<4;i++)box(m,.02*(r()-.5),.03+i*.028,.02,.62-i*.05,.026,.46-i*.03,i%2?leather:0x8f6038,.008);
  },
  // Shop counter of planks with a balance and bronze weights.
  counter(m,r){
    for(const x of [-.7,.7])box(m,x,.4,0,.1,.88,.5,dark,.014);
    box(m,0,.87,.02,1.66,.075,.64,wood,.016);
    box(m,0,.42,-.18,1.4,.035,.24,pale);
    box(m,.42,1.09,0,.022,.37,.022,bronze);
    box(m,.42,1.27,0,.42,.018,.018,bronze);
    for(const s of [-1,1]){
      for(const d of [-.045,.045])box(m,.42+s*.2+d,1.16,0,.004,.22,.004,iron,0);
      disc(m,.42+s*.2,1.04,0,.08,.014,bronze,14);
    }
    for(let i=0;i<4;i++)disc(m,.04+i*.075,.91,.18,.03-i*.004,.028,bronze,9);
    turned(m,-.45,.91,0,[[.09,0,clay],[.15,.09,buff],[.13,.085,clay],[.002,.05,clay]],14);
    for(let i=0;i<10;i++)turned(m,-.45+(r()-.5)*.16,.955,(r()-.5)*.16,[[.008,0,0x3b2a35],[.026,.025,i%2?0x6a3b2c:ochre],[.002,.048,ochre]],7);
    turned(m,-.1,.91,-.14,[[.05,0,slip],[.085,.09,clay],[.04,.2,slip],[.055,.23,slip],[.002,.2,slip]],12);
  },
  // Plain storage amphorae stood on their toes against a wall.
  amphorae(m,r){
    for(const [x,s] of [[-.34,.95],[.02,1.05],[.37,.9]]){
      const k=r()<.5?0xb9825a:0xc79a6a;
      m.push().translate(x,0,.1).rotateX(-.2);
      turned(m,0,0,0,[[.012,0,k],[.045*s,.04,k],[.12*s,.22*s,k],[.17*s,.44*s,k],[.16*s,.53*s,k],
        [.09*s,.62*s,k],[.042*s,.67*s,k],[.042*s,.76*s,k],[.066*s,.79*s,k],[.05*s,.8*s,k],[.03,.75*s,slip],[.002,.73*s,slip]],14);
      for(const h of [-1,1]){
        box(m,h*.07*s,.745*s,0,.09*s,.025,.03,k);
        box(m,h*.11*s,.66*s,0,.025,.18*s,.03,k);
      }
      m.pop();
    }
  },
  // Stone mortar with its wooden pestle.
  mortar(m){
    turned(m,0,0,0,[[.16,0,stone],[.12,.05,stone],[.11,.26,stone],[.2,.38,stone],[.215,.46,0xaaa191],
      [.17,.465,stone],[.12,.38,0x7c7568],[.002,.36,0x7c7568]],16);
    m.push().translate(.02,.37,0).rotateZ(-.3);
    turned(m,0,0,0,[[.045,0,wood],[.05,.05,wood],[.022,.14,pale],[.022,.36,pale],[.038,.43,wood],[.002,.45,wood]],10);
    m.pop();
  },
  // A clay lamp on a tall stand with three feet.
  lampstand(m){
    for(let i=0;i<3;i++){
      m.push().rotateY(i*tau/3);
      box(m,.09,.015,0,.18,.03,.028,bronze);
      m.pop();
    }
    turned(m,0,0,0,[[.035,0,bronze],[.015,.06,bronze],[.012,.92,bronze],[.028,.95,bronze],[.085,.975,bronze],[.085,.985,bronze],[.002,.985,bronze]],10);
    turned(m,0,.985,0,[[.04,0,slip],[.062,.018,slip],[.055,.038,slip],[.02,.04,clay],[.002,.035,charcoal]],12);
    box(m,.075,1.01,0,.06,.022,.032,slip);
    box(m,.105,1.028,0,.012,.02,.012,0xd9842b);
  },
  // Wooden trough and paddles for the plastered work court.
  paddles(m){
    for(const x of [-.14,.14]){
      m.push().translate(x,0,.13).rotateX(-.235);
      box(m,0,.72,0,.035,1.45,.035,wood);
      turned(m,0,0,0,[[.03,0,pale],[.085,.05,pale],[.08,.19,pale],[.02,.27,wood],[.002,.27,wood]],8);
      m.pop();
    }
    turned(m,.55,0,0,[[.16,0,clay],[.21,.12,clay],[.23,.24,buff],[.19,.23,clay],[.002,.08,slip]],16);
  },
  // Writing tablets, a lyre on its peg and a game board: a citizen's things.
  lyre(m){
    turned(m,0,1.15,0,[[.02,0,dark],[.14,.04,0x8a5a2c],[.155,.1,0x6e4420],[.11,.17,0x8a5a2c],[.002,.19,dark]],14);
    for(const s of [-1,1]){
      box(m,s*.1,1.46,.02,.028,.42,.028,pale,.01);
      box(m,s*.14,1.63,.02,.025,.14,.025,pale,.008);
    }
    box(m,0,1.62,.02,.34,.028,.028,dark,.008);
    for(let i=0;i<7;i++)box(m,-.06+i*.02,1.41,.045,.0035,.42,.0035,bone,0);
  },
};
// Half sizes of the pieces a walker cannot pass through.
export const fittingSize={kline:[.95,.43],chest:[.53,.29],loom:[.72,.14],pithos:[.4,.4],
  toolbench:[.76,.32],amphorae:[.52,.2],mortar:[.22,.22],block:[.45,.3],roughbasin:[.4,.4],counter:[.83,.33],louterion:[.3,.3],altar:[.25,.25]};

let matte;
const paintMaterial=()=>matte??=new MeshStandardMaterial({name:'home-fittings',side:2,vertexColors:true,roughness:.82});

// list: [kind,u,v,turn,opts]. floor(u,v) gives the floor level in the frame
// of the caller. `pots` lists museum vases as [id,u,lift,v,turn,scale].
export function furnish(name,list,floor,seed,pots=[]){
  const group=new Group(),m=new MeshBuilder(),random=mulberry32(seed);
  group.name=name+':fittings';
  group.userData.interpretation='Furniture, soft goods, their forms and places are conjectural. Finds are named in the source comments.';
  for(const [kind,u,v,turn=0,{lift=0,scale=1}={}] of list){
    if(!kit[kind])throw new Error('unknown fitting '+kind);
    m.push().translate(u,floor(u,v)+lift,v).rotateY(turn);
    if(scale!==1)m.scale(scale,scale,scale);
    kit[kind](m,random);
    m.pop();
  }
  if(!m.empty){
    const mesh=paintedMesh(m,group.name+':goods',paintMaterial());
    group.add(mesh);
  }
  if(pots.length){
    const geometry=vaseGroup(pots.map(([id,u,lift,v,turn=0,scale=1])=>[id,u,floor(u,v)+lift,v,turn,scale]));
    const mesh=new Mesh(geometry,vaseMaterial());
    mesh.name=group.name+':vases';
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  group.traverse(o=>{if(o.isMesh)o.userData.streetDetailMaxDist=48});
  return group;
}
