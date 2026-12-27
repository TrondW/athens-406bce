// What people carry in the film: water jars and baskets on the head, things
// hanging from a hand, and an older man's stick. All are everyday objects of
// the time, many of them on painted pots. Who carries what is invented.
// Shapes are in metres. A head load stands on y = 0, a hand load hangs from it.
import * as T from 'three';
import {kit,palette} from '../world/house-front-kit.js';

const {wood,pale,clay,buff,soot,lime,straw,green,iron}=palette,rush=[.24,.20,.085],bronze=[.36,.215,.07],hide=[.20,.10,.045],wine=[.20,.03,.055],slip=[.215,.085,.045],blue=[.07,.12,.20];
// The coiled cloth that keeps a load steady.
const pad=(k,c)=>{for(let i=0;i<2;i++)k.add(new T.TorusGeometry(.072-.008*i,.019,7,18),c,[0,.012+.026*i,0],[Math.PI/2,0,0],1,.1)};
const jar=(k,c,band)=>{
  k.turn([[.001,.05],[.066,.05],[.072,.066],[.058,.078],[.115,.15],[.158,.235],[.163,.285],[.135,.335],[.075,.372],[.056,.40],[.054,.455],[.088,.482],[.090,.494],[.074,.494],[.045,.45]],c,[0,0,0],[],26);
  for(const [y,r] of [[.225,.158],[.30,.162]])k.add(new T.TorusGeometry(r,.0045,5,30),band,[0,y,0],[Math.PI/2,0,0]);
  for(const s of [-1,1])k.cord([[s*.150,.262,0],[s*.196,.285,0],[s*.196,.318,0],[s*.142,.322,0]],.0115,c,10,7);
  k.cord([[0,.325,-.14],[0,.40,-.142],[0,.465,-.118],[0,.482,-.082]],.0125,c,10,7);
};
// Coiled rush, stitched: thin rows, so it holds up a pace from the lens.
const coil=(k,r,h,c,y,{fill,lump=.03}={})=>{
  const rows=Math.round(h/.0125);
  for(let i=0;i<rows;i++){const t=i/(rows-1);k.add(new T.TorusGeometry(r*(.80+.20*Math.sqrt(t)),.0078,6,44),c.map(v=>v*(i%5===2?.62:1)),[0,y+h*(i+.5)/rows,0],[Math.PI/2,0,i*.7],1,.14)}
  k.add(new T.CylinderGeometry(r*.93,r*.80,h*.72,28),c.map(v=>v*.45),[0,y+h*.36,0]);
  if(fill)for(let i=0;i<Math.round(r*r*.8/(lump*lump));i++){const a=i*2.4,d=r*.84*Math.sqrt(k.rng.random());k.ball(lump*k.rng.range(.8,1.15),fill,[Math.cos(a)*d,y+h*.82+.5*(r-d)*.35,Math.sin(a)*d],[1,k.rng.range(.72,1),1],[k.rng.range(0,3),0,0],lump<.02?1:2)}
};
const hanging=(k,drop,w,c)=>k.cord([[0,-drop,-w],[0,-drop*.42,-w*.88],[0,-.012,-w*.30],[0,0,0],[0,-.012,w*.30],[0,-drop*.42,w*.88],[0,-drop,w]],.0075,c,22,6);

export const head={
  hydria(k){pad(k,lime);jar(k,clay,soot)},
  darkHydria(k){pad(k,wine);jar(k,soot,clay)},
  loaves(k){pad(k,lime);coil(k,.175,.12,rush,.05,{fill:[.42,.25,.10],lump:.050})},
  figs(k){pad(k,blue);coil(k,.165,.15,rush,.05,{fill:[.115,.045,.075],lump:.030})},
  linen(k){pad(k,lime);coil(k,.18,.10,straw,.05);for(let i=0;i<7;i++)k.ball(.075,[lime,blue,wine,buff,lime][i%5],[.085*Math.cos(i*2.4),.17+.045*(i%3),.085*Math.sin(i*2.4)],[1.25,.62,1],[.3*i,i,0],2)},
  brushwood(k){pad(k,hide);for(let i=0;i<34;i++){const a=i*2.4,d=.105*Math.sqrt(i/34);k.rod([-.46+k.rng.range(-.09,.09),.155+Math.sin(a)*d,Math.cos(a)*d],[.46+k.rng.range(-.09,.09),.155+Math.sin(a)*d+k.rng.range(-.03,.03),Math.cos(a)*d+k.rng.range(-.03,.03)],.011,i%3?wood:pale,5,.006)}
    for(const x of [-.22,.22])k.add(new T.TorusGeometry(.115,.008,5,18),straw,[x,.155,0],[0,Math.PI/2,0])},
};
export const hand={
  basket(k){coil(k,.13,.15,rush,-.34,{fill:[.16,.19,.06],lump:.034});hanging(k,.20,.128,straw)},
  olives(k){coil(k,.12,.14,straw,-.33,{fill:[.075,.085,.028],lump:.017});hanging(k,.20,.118,rush)},
  jug(k){k.turn([[.001,-.225],[.043,-.225],[.046,-.215],[.080,-.15],[.082,-.115],[.052,-.062],[.032,-.035],[.034,-.008],[.047,.006],[.040,.004],[.026,-.03]],soot,[0,0,.055],[],20);k.cord([[0,-.10,-.024],[0,-.045,-.040],[0,.0,-.014],[0,.004,.022]],.0085,soot,12,7)},
  bucket(k){k.turn([[.001,-.36],[.070,-.36],[.105,-.27],[.122,-.175],[.130,-.17],[.122,-.165],[.10,-.27]],bronze,[0,0,0],[],22);hanging(k,.175,.122,bronze)},
  // An athlete's oil flask and scraper on their cord.
  oilFlask(k){k.cord([[0,0,0],[.012,-.09,.01],[.014,-.19,.012]],.003,hide,8,5);k.ball(.040,soot,[.014,-.232,.012],[1,1,1],[],2);k.turn([[.012,-.20],[.010,-.185],[.026,-.176]],soot,[.014,0,.012],[],12);k.cord([[0,0,0],[-.01,-.10,-.02],[-.012,-.17,-.045],[-.01,-.25,-.045],[0,-.29,-.005],[0,-.262,.03]],.0055,bronze,18,5)},
  fish(k){k.cord([[0,0,0],[0,-.07,0]],.003,straw,4,5);for(let i=0;i<4;i++)k.ball(.052,i%2?[.30,.34,.36]:[.42,.40,.36],[.020*(i-1.5),-.175-.018*(i%2),.018*(i%2)],[.30,2.0,.72],[.06*(i-1.5),i*.5,0],2)},
  // For the story: a big jar by its side handle, a jug fresh from the wheel, olive prunings on a cord.
  hydria(k){
    jar(k,clay,soot);
    // The hand load is seen down the neck. Continue the turned wall
    // to a closed, thick foot. Interior thickness is conjectural.
    k.turn([[.045,.45],[.046,.40],[.068,.366],[.128,.328],[.152,.28],[.147,.237],[.105,.155],[.05,.092],[0,.083]],clay,[0,0,0],[],26);
  },
// The wine jug before the fire, foot down: slip over the belly, bare clay at the foot. Held in both arms, by its middle.
  pot(k){const s=1.32,at=l=>l.map(([r,y])=>[r*s,(y-.135)*s]);k.turn(at([[.001,0],[.045,0],[.049,.012],[.041,.022],[.050,.036]]),buff,[0,0,0],[],28);
    k.turn(at([[.050,.036],[.078,.07],[.086,.115],[.070,.165],[.036,.20],[.032,.23],[.050,.262],[.044,.262],[.026,.23],[.028,.205]]),slip,[0,0,0],[],28);
    for(const y of [.122,.131])k.add(new T.TorusGeometry(.0862*s,.0028,5,36),buff,[0,(y-.135)*s,0],[Math.PI/2,0,0]);
    k.cord([[0,.255],[0,.285],[0,.24],[0,.17],[0,.155]].map(([,y],i)=>[0,(y-.135)*s,[.045,.075,.105,.090,.076][i]*s]),.0112,slip,16,7)},
  billet(k){k.rod([0,-.23,0],[.012,.23,.008],.023,wood,8,.019);k.rod([.01,.05,0],[.055,.12,.02],.008,wood,6)},
  wood(k){for(let i=0;i<19;i++){const a=i*2.4,d=.088*Math.sqrt(i/19),x=Math.cos(a)*d,y=-.155+Math.sin(a)*d;k.rod([x,y,-.33+k.rng.range(-.05,.05)],[x+k.rng.range(-.02,.02),y+k.rng.range(-.02,.02),.33+k.rng.range(-.05,.05)],.0135,i%3?wood:pale,6,.010)}
    for(const z of [-.15,.15])k.add(new T.TorusGeometry(.105,.006,5,18),straw,[0,-.155,z]);k.cord([[0,-.055,-.15],[0,-.012,-.05],[0,0,0],[0,-.012,.05],[0,-.055,.15]],.007,straw,12,6)},
  leeks(k){for(let i=0;i<9;i++){const a=i*2.4,d=.030*Math.sqrt(i/9);k.rod([Math.cos(a)*d,.10,Math.sin(a)*d],[Math.cos(a)*d*1.6,-.20,Math.sin(a)*d*1.6],.0105,lime,6);k.rod([Math.cos(a)*d,.10,Math.sin(a)*d],[Math.cos(a)*d*4,.34,Math.sin(a)*d*4],.010,green,5,.004)}k.add(new T.TorusGeometry(.036,.005,5,14),straw,[0,-.03,0],[Math.PI/2,0,0])},
  skin(k){k.cord([[0,0,0],[.0,-.055,.03]],.0055,straw,5,5);k.ball(.115,hide,[0,-.24,0],[.72,1.35,.92],[.12,0,0],2);k.rod([0,-.10,.02],[0,-.055,.035],.024,hide,8,.017);for(const s of [-1,1])k.rod([s*.05,-.34,.01],[s*.085,-.40,.02],.020,hide,7,.010)},
};
// Held in both hands before the breast (game/hero-carry.js): the middle of the thing is the middle of the hands.
export const both={
  coals(k){k.turn([[.001,-.105],[.060,-.105],[.066,-.094],[.104,-.035],[.112,.015],[.101,.052],[.108,.066],[.096,.066],[.088,.050],[.096,.012],[.080,-.012],[.001,-.012]],clay,[0,0,0],[],28);
    for(let i=0;i<30;i++){const a=i*2.4,d=.078*Math.sqrt((i+.5)/30);k.ball(k.rng.range(.014,.021),i%4===3?[.30,.28,.26]:[.055,.05,.048],[Math.cos(a)*d,.002+.016*(1-d/.08),Math.sin(a)*d],[1.2,.8,1],[k.rng.range(0,3),i,0],1)}},
  // A store jar for oil: narrow foot, two handles, a clay lid under a cloth that is tied down.
  oil(k){k.turn([[.001,-.235],[.050,-.235],[.056,-.222],[.050,-.205],[.078,-.165],[.118,-.095],[.143,-.015],[.140,.045],[.112,.092],[.068,.122],[.052,.142],[.049,.185],[.066,.198],[.070,.212],[.060,.218]],clay,[0,0,0],[],30);
    for(const [y,r] of [[-.055,.133],[-.040,.137],[.062,.134]])k.add(new T.TorusGeometry(r,.0035,5,36),soot,[0,y,0],[Math.PI/2,0,0]);
    for(const z of [-1,1])k.cord([[0,.186,z*.050],[0,.196,z*.092],[0,.160,z*.122],[0,.098,z*.108]],.0115,clay,12,7);
    k.ball(.064,lime,[0,.216,0],[1,.36,1],[],2);k.add(new T.CylinderGeometry(.0565,.064,.034,22,1,true),lime,[0,.186,0]);k.add(new T.TorusGeometry(.0585,.0046,5,26),straw,[0,.184,0],[Math.PI/2,0,0])},
  // The first basket of barley and chaff off the threshing floor, and what lies in it (game/story-tools.js).
  winnow(k){coil(k,.205,.22,rush,-.11);for(const s of [-1,1])k.cord([[s*.196,.09,-.055],[s*.236,.135,-.03],[s*.244,.15,0],[s*.236,.135,.03],[s*.196,.09,.055]],.0085,straw,12,6)},
  barley(k){k.ball(.182,[.50,.37,.17],[0,0,0],[1,.20,1],[],3);for(let i=0;i<70;i++){const a=i*2.4,d=.170*Math.sqrt(i/70);k.rod([Math.cos(a)*d,.034-.030*(d/.17)**2,Math.sin(a)*d],[Math.cos(a)*d+k.rng.range(-.035,.035),.040-.026*(d/.17)**2+k.rng.range(0,.012),Math.sin(a)*d+k.rng.range(-.035,.035)],.0022,k.rng.chance(.4)?[.62,.52,.30]:[.46,.32,.12],3)}},
  lump(k){k.ball(.098,clay,[0,0,0],[1.02,.80,.92],[.2,.4,0],3);k.ball(.050,clay,[.045,.045,.02],[1.1,.7,1],[0,.7,.3],2);k.ball(.044,clay,[-.05,.035,-.02],[1,.75,1.1],[.3,0,0],2)},
};
// Held at the grip, foot on the ground.
export const stick={
  plain(k){k.cord([[0,0,0],[.006,.45,.004],[-.004,.9,0],[.002,1.24,0]],.0125,wood,20,8);k.ball(.022,wood,[.002,1.25,0],[1,1,1],[],1)},
  crook(k){k.cord([[0,0,0],[.004,.6,0],[0,1.18,0],[0,1.30,.02],[0,1.345,.075],[0,1.30,.125]],.0125,pale,28,8)},
};
// A jar that rests on the head by its foot hangs from the hand by its handle.
const hangs={handhydria:[-.10,-.315,-.155]};
const kinds={head,hand,both,stick},made=new Map();
export function load(kind,name){
  const key=kind+name;
  if(!made.has(key)){const k=kit('load/'+key);kinds[kind][name](k);const g=k.done();if(hangs[key])g.translate(...hangs[key]);made.set(key,g)}
  return made.get(key);
}
