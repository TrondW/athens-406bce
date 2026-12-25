// Things that stand at the city gates, along the foot of the wall and beside
// the roads out. The kinds are attested, and the sources stand at each one.
// How they looked and where they stood is conjecture. Metres, ground at
// y = 0, front towards +z. Linear colours.
import {CylinderGeometry,PlaneGeometry,SphereGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit,objects} from './small-kit.js';
import {trades} from './trade-kit.js';
import {builder,crops} from './civic-plants.js';
import {RNG} from '../core/rng.js';

const marble=[.66,.63,.57],poros=[.50,.42,.30],lime=[.42,.40,.36],wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],
  clay=[.46,.20,.093],buff=[.52,.36,.20],seam=[.13,.10,.07],soot=[.024,.021,.019],bronze=[.30,.19,.07],red=[.33,.065,.038],blue=[.055,.12,.27],ochre=[.47,.29,.075],
  linen=[.56,.50,.38],willow=[.27,.175,.078],rush=[.30,.245,.11],straw=[.52,.39,.17],mud=[.27,.17,.10],brick=[.36,.235,.135],earth=[.17,.11,.066],
  water=[.05,.075,.07],leaf=[.085,.15,.05],hemp=[.41,.31,.17];
const tau=Math.PI*2,cloths=[[.56,.49,.36],[.44,.16,.09],[.52,.34,.12],[.30,.36,.36],[.62,.57,.46]];

function jar(k,x,z,h,c=clay,y=0){
  const r=h*.27;
  k.turn([[0,0],[r*.42,0],[r*.5,h*.04],[r*.95,h*.36],[r,h*.55],[r*.62,h*.76],[r*.36,h*.84],[r*.38,h*.95],[r*.5,h],[r*.4,h],[r*.28,h*.86]],c,[x,y,z],[],14);
  for(const s of [-1,1])k.cord([[x+s*r*.36,y+h*.92,z],[x+s*r*.92,y+h*.88,z],[x+s*r*.86,y+h*.66,z]],h*.022,c,6,4);
}
// A pointed jar for wine or oil, one of a leaning row.
const amphora=(k,x,z,lean=0)=>k.turn([[0,0],[.035,.05],[.12,.22],[.165,.44],[.15,.56],[.06,.66],[.05,.84],[.07,.88],[.05,.88]],buff,[x,0,z],[lean,0,0],12);
// Bowl of a round shield, painted, with its bronze rim. The front faces +z.
function shield(k,x,y,z,c,lean=-.2,spin=0){
  const r=.43;
  k.add(new SphereGeometry(.62,20,6,0,tau,0,.77).rotateX(Math.PI/2).translate(0,0,-.445),c,[x,y,z],[lean,0,spin],1,.05);
  k.add(new CylinderGeometry(r+.035,r+.035,.02,24,1).rotateX(Math.PI/2),bronze,[x,y,z],[lean,0,0],1,.05);
}
// An awning on four poles. Its front edge is the higher one.
function awning(k,w,d,h,c,rise=.32){
  for(const x of [-w,w]){
    k.rod([x,-.3,-d],[x,h,-d],.035,wood);k.rod([x,-.3,d],[x,h+rise,d],.035,wood);k.rod([x,h,-d-.04],[x,h+rise,d+.05],.027,pale);
  }
  for(const [y,z] of [[h,-d],[h+rise,d]])k.rod([-w-.1,y,z],[w+.1,y,z],.028,pale);
  // One sheet, slack between its poles, with a hem hanging at the front.
  const sheet=new PlaneGeometry(1,1,10,9),p=sheet.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=.5-p.getY(i),t=Math.min(1,v/.9),drop=Math.max(0,v-.9)/.1;
    p.setXYZ(i,u*(w+.08),h+.045+rise*t-(.13*Math.sin(Math.PI*t)+.03*Math.sin(u*9+1)*Math.sin(Math.PI*t))*(1-.25*u*u)-.2*drop*(1+.12*Math.sin(u*13)),-d-.03+(2*d+.07)*t+.03*drop);
  }
  sheet.computeVertexNormals();
  // The lining faces down, and casts the shade.
  const lining=sheet.clone(),index=lining.index.array;for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];lining.computeVertexNormals();
  k.add(sheet,c,[],[],1,.05);k.add(lining,c.map(v=>v*.8),[0,-.015,0],[],1,.05);
}
// A roof of cut reeds on poles.
function reeds(k,w,d,h){
  for(const x of [-w,w])for(const z of [-d,d])k.rod([x,-.3,z],[x,h+(z>0?.3:0),z],.045,bark);
  for(const [y,z] of [[h,-d],[h+.3,d]])k.rod([-w-.15,y,z],[w+.15,y,z],.035,wood);
  const n=Math.round(w*2/.085);
  for(let i=0;i<=n;i++){const x=-w-.1+(2*w+.2)*i/n,e=k.rng.range(-.12,.12);k.rod([x,h+.06-.03,-d-.22+e],[x+k.rng.range(-.03,.03),h+.4,d+.28+e],.03,rush,4,.02)}
}
function bench(k,x,z,w=1.7,c=pale){k.box(w,.055,.32,c,[x,.44,z]);for(const s of [-1,1])k.box(.07,.44,.28,wood,[x+s*(w/2-.18),.22,z])}

// Ribbons were tied round grave stones on the days of the dead, and white
// oil flasks set on the steps, as the lekythoi themselves show.
function ribbon(k,x,y,z,w,t,c){
  k.box(w+.02,.045,t+.02,c,[x,y,z]);
  for(const s of [-1,1])k.cord([[x+.06,y,z+t/2+.012],[x+.06+s*.05,y-.12,z+t/2+.03],[x+.06+s*.035,y-.3,z+t/2+.016]],.011,c,6,4);
}
const lekythos=(k,x,y,z,h)=>{
  const r=h*.17;
  k.turn([[0,0],[r*.75,0],[r*.7,h*.05],[r,h*.12],[r,h*.58]],[.72,.69,.61],[x,y,z],[],14);
  k.turn([[r,h*.58],[r*.35,h*.68],[r*.3,h*.86],[r*.62,h],[0,h]],soot,[x,y,z],[],14);
};
function paintedStele(k,x,z,h,w,kind){
  const t=.17,field=[blue,red,ochre][kind%3],y0=.34;
  k.box(w+.34,.36,t+.4,lime,[x,.14,z]);
  k.box(w,h,t,marble,[x,y0+h/2,z],[],);
  if(kind%2){
    // A plain shaft with two rosettes, a painted band and a palmette above.
    for(const s of [-1,1])for(let i=0;i<8;i++){const a=i*tau/8;k.ball(.026,s>0?red:blue,[x+s*w*.25+.045*Math.cos(a),y0+h*.66+.045*Math.sin(a),z+t/2+.004],[1,1,.35],[],0)}
    k.box(w+.05,.07,t+.05,marble,[x,y0+h+.03,z]);k.box(w+.054,.02,t+.054,field,[x,y0+h+.03,z]);
    for(let i=-4;i<=4;i++){const a=i*.31,l=.3-.018*Math.abs(i);k.ball(l*.5,i%2?red:marble,[x+Math.sin(a)*l*.62,y0+h+.08+Math.cos(a)*l*.62,z],[.19,1,.23],[0,0,-a],1)}
  }else{
    // A gabled stone with a painted scene sunk in its upper part.
    k.box(w-.09,h*.46,.012,field,[x,y0+h*.68,z+t/2+.002]);
    for(const s of [-1,1])k.box(.045,h*.47,.035,marble,[x+s*(w/2-.022),y0+h*.68,z+t/2+.01]);
    const seat=x-w*.17,stand=x+w*.18,base=y0+h*.46,m=h*.36,face=z+t/2;
    k.ball(.05,buff,[seat,base+m*.70,face+.015],[.8,1,.5]);k.ball(.1,linen,[seat,base+m*.42,face+.012],[.62,1.15,.3]);k.ball(.1,linen,[seat+.05,base+m*.2,face+.012],[1,.75,.3]);
    k.box(.035,m*.42,.02,wood,[seat-.06,base+m*.2,face+.01]);
    k.ball(.047,[.38,.2,.11],[stand,base+m*.92,face+.015],[.8,1,.5]);k.ball(.1,[.6,.52,.34],[stand,base+m*.52,face+.012],[.55,1.9,.3]);
    k.rod([seat+.05,base+m*.5,face+.024],[stand-.02,base+m*.58,face+.024],.012,buff,5);
    k.box(w+.08,.06,t+.08,marble,[x,y0+h+.03,z]);
    for(const s of [-1,1])k.box(w*.56,.05,t+.07,marble,[x+s*w*.255,y0+h+.115,z],[0,0,-s*.33]);
    k.ball(.05,red,[x,y0+h+.2,z],[1,1,.8]);
  }
  for(let r=0;r<2;r++)k.box(w*(.62-.14*r),.022,.004,red,[x,y0+h*(kind%2?.52:.38)-.05*r,z+t/2+.003]);
  if(kind%3)ribbon(k,x,y0+h*.27,z,w,t,kind%3===1?[.45,.055,.05]:[.1,.17,.33]);
}

/** Length of a reused stone in the wall, by kind. */
export const spoliaWidth=[2.3,1.0,1.75,1.35];
const aged=[.44,.385,.295];
// The dressed face with rounded edges, before a dark joint.
function reused(k,kind,c){const w=spoliaWidth[kind];k.box(w,.68,.06,seam,[0,0,-.055]);k.box(w-.014,.666,.1,c,[0,0,-.054]);k.box(w-.034,.646,.1,c,[0,0,-.05])}
export const outworks={
  // The watch at a gate. Old and young men and metics kept the walls while
  // Dekeleia was held, and stood in the open by the arms (Thuc. 7.28, 8.69).
  guard(k){
    const c=cloths[k.rng.int(0,4)];awning(k,1.75,1.05,2.05,c);
    bench(k,-.45,-.55,1.9);
    k.rod([-1.75,1.02,-1],[1.75,1.02,-1],.03,wood);
    for(const [i,x] of [-.95,-.05,.85].entries())shield(k,x-.35,.43,.42+(i%2)*.06-.95+.72,[red,[.55,.51,.42],soot][i],-.28);
    k.rod([-.98,.62,-.12],[.3,.62,-.12],.03,wood);for(const x of [-.9,.22])k.rod([x,0,-.12],[x,.62,-.12],.03,wood);
    for(let i=0;i<6;i++){const x=1.1+.09*i;k.rod([x,0,-.5],[x-.04,2.15,-1.02],.012,pale,5);k.turn([[0,0],[.022,.03],[0,.2]],bronze,[x-.04,2.14,-1.02],[-.23,0,0],6)}
    jar(k,1.45,.35,.62);k.turn([[0,0],[.05,0],[.09,.05],[.08,.06]],clay,[1.18,0,.55],[],10);
    // A game of knucklebones left on a board.
    k.box(.5,.03,.34,pale,[.2,.2,.55]);k.box(.3,.2,.24,lime,[.2,.09,.55]);for(let i=0;i<5;i++)k.box(.026,.018,.016,linen,[.06+.07*i,.225,.5+.05*(i%2)],[0,i,0]);
  },
  // Guards' fire, unlit in the day.
  watchfire(k){objects.brazier(k,true);k.box(.34,.4,.34,lime,[.85,.18,-.2],[0,.4,0]);k.box(.36,.4,.3,lime,[-.8,.18,.1],[0,-.6,0]);for(let i=0;i<7;i++)k.rod([-.35+.03*i,.05+.055*(i%3),-.75],[.4-.02*i,.06+.055*(i%3),-.62+.03*(i%2)],.028,bark,5)},
  // Square pillar with a bearded head, for Hermes at the gate. The plain
  // shaft carries painted lines and a garland.
  herm(k){
    k.box(.62,.2,.56,lime,[0,.05,0]);k.box(.3,1.42,.26,marble,[0,.85,0]);
    for(const s of [-1,1])k.box(.1,.1,.12,marble,[s*.19,1.36,0]);
    // The bearded head is a carved piece (small-places.js, herm). A garland hangs from the two arms.
    for(let i=0;i<15;i++){const t=i/14;k.ball(.024,i%4?leaf:ochre,[-.19+.38*t,1.335-.11*Math.sin(Math.PI*t),.142],[1.4,.7,.7],[0,0,i*1.7],0)}
    for(let r=0;r<3;r++)k.box(.21-.03*r,.018,.004,red,[0,1.16-.05*r,.132]);
    k.box(.42,.22,.24,lime,[0,.1,.42]);k.turn([[0,0],[.05,0],[.1,.04],[.09,.05]],clay,[0,.21,.42],[],12);
  },
  // Pointed pillar of Apollo Agyieus, set before doors and wreathed
  // (Aristophanes, Wasps 875).
  agyieus(k){
    k.box(.95,.18,.95,lime,[0,.05,0]);k.box(.7,.2,.7,marble,[0,.23,0]);
    k.turn([[0,0],[.21,0],[.21,.05],[.185,.09],[.165,1.15],[.12,1.42],[.05,1.62],[0,1.68]],marble,[0,.33,0],[],24);
    for(const [y,r] of [[1.0,.2],[1.28,.18]])for(let i=0;i<14;i++){const a=i*tau/14;k.ball(.026,i%5?leaf:ochre,[r*Math.cos(a),y+.03*Math.sin(a*2),r*Math.sin(a)],[1.4,.7,.8],[0,-a,0],0)}
    k.cord([[-.12,1.0,.17],[0,.88,.19],[.05,.62,.2]],.013,[.45,.055,.05],8,4);
    k.box(.5,.36,.34,marble,[0,.16,.66]);for(let i=0;i<4;i++)k.rod([-.1+.05*i,.35,.6],[.05*i-.02,.37,.74],.012,soot,4);
  },
  // Small roofed shrine for a hero or a nymph, with its table and gifts.
  naiskos(k){
    k.box(1.7,.22,1.5,poros,[0,.03,0]);k.box(1.4,.16,1.2,marble,[0,.2,-.05]);
    k.box(1.2,1.35,.12,marble,[0,.95,-.5]);for(const s of [-1,1]){k.box(.13,1.35,.8,marble,[s*.54,.95,-.12]);k.box(.17,.09,.2,marble,[s*.54,1.58,.2])}
    k.box(1.36,.13,1.06,marble,[0,1.69,-.1]);k.box(1.37,.04,1.07,red,[0,1.70,-.1]);
    for(const s of [-1,1])k.box(.8,.05,1.2,clay,[s*.35,1.92,-.1],[0,0,-s*.36]);
    for(const y of [1.76,1.86,1.95])k.box(1.3*(1-(y-1.7)*2.4),.11,.05,marble,[0,y,.4]);
    // A ledge for the carved slab against the back wall (base-reliefs.js).
    k.box(1.0,.41,.34,marble,[0,.485,-.30]);
    k.box(.7,.07,.38,marble,[0,.52,.6]);for(const s of [-1,1])k.box(.09,.5,.3,marble,[s*.26,.26,.6]);
    k.turn([[0,0],[.06,0],[.1,.045],[.09,.05]],clay,[-.17,.555,.6],[],12);k.basket(.11,.09,rush,[.14,.555,.58],{fill:[.16,.022,.045],lump:.028});
    for(const s of [-1,1])lekythos(k,s*.62,.28,.42,.32);
  },
  // Painted grave stones on a stepped base beside the road.
  tombs(k){
    const w=2.3,n=k.rng.int(2,3),start=k.rng.int(0,5);
    k.box(2*w,.5,1.7,poros.map(c=>c*.9),[0,.0,-.1]);k.box(2*w-.24,.22,1.4,lime,[0,.35,-.12]);
    for(let i=0;i<n;i++)paintedStele(shift(k,.42),(i-(n-1)/2)*1.42,-.25,k.rng.range(1.05,1.75),k.rng.range(.46,.62),start+i);
    for(let i=0;i<5;i++)lekythos(k,-1.7+.8*i+k.rng.range(-.1,.1),.46,.32,k.rng.range(.2,.34));
    k.turn([[0,0],[.13,0],[.08,.05],[.24,.38],[.22,.56],[.085,.72],[.075,.98],[.18,1.14],[.16,1.14]],marble,[w-.35,.46,.2],[],20);
  },
  // Plastered mound with one stone on the crown.
  mound(k){
    k.turn([[1.75,-.4],[1.72,.1],[1.5,.42],[1.05,.7],[.5,.85],[0,.9]],[.62,.55,.43],[0,0,0],[],30);k.turn([[1.76,.0],[1.75,.07]],red,[0,0,0],[],30);
    paintedStele(shift(k,.7),0,0,1.25,.5,k.rng.int(0,5));
    for(let i=0;i<4;i++)lekythos(k,-.7+.46*i,.02,1.86,.27);
  },
  // Goods stopped at the gate: jars, sacks, a pack saddle and hurdles.
  goods(k){
    for(let i=0;i<7;i++)amphora(k,-1.15+.3*i,-.32+.02*(i%2),-.2);k.rod([-1.4,.55,-.5],[1.05,.55,-.5],.035,wood);for(const x of [-1.35,1])k.rod([x,-.1,-.5],[x,.58,-.5],.035,wood);
    for(const [x,y,z,s] of [[.6,.17,.3,1],[1.05,.16,.25,.9],[.82,.42,.27,.92],[1.3,.2,-.2,1]]){k.ball(.25*s,linen.map(c=>c*.8),[x,y,z],[1.15,.72,.85],[0,x*3,0],2);k.ball(.06,hemp,[x+.25*s,y+.05,z],[1,1,1],[],0)}
    k.basket(.24,.3,willow,[-.75,0,.35],{fill:[.33,.125,.045],lump:.04});k.basket(.2,.24,willow,[-.22,0,.42],{fill:leaf,lump:.05});
  },
  trough(k){
    k.box(2.1,.1,.72,lime,[0,.02,0]);for(const s of [-1,1]){k.box(2,.5,.11,poros,[0,.3,s*.27]);k.box(.12,.5,.45,poros,[s*.94,.3,0])}
    jar(k,1.35,.15,.55);k.rod([-1.4,0,-.1],[-1.4,1.15,-.1],.045,wood);k.cord([[-1.4,1,-.1],[-1.25,.6,0],[-1.32,.1,.1],[-1.1,.03,.3]],.012,hemp,10,5);
  },
  // Bricks of clay and chaff drying in rows, the mould, the mixing pit and
  // a stack ready for the wall. The repair decree IG II2 463 names the work.
  brickyard(k){
    k.box(7.4,.12,4.6,mud,[0,-.03,0],[],);
    for(let r=0;r<5;r++)for(let i=0;i<9;i++)if(k.rng.random()<.93)k.box(.44,.1,.44,brick,[-3.3+.53*i,.085,-1.8+.57*r],[0,k.rng.range(-.06,.06),0]);
    for(let y=0;y<6;y++)for(let i=0;i<4-(y>4?2:0);i++)for(let j=0;j<2;j++)k.box(.44,.1,.44,brick,[1.9+.46*i,.08+.105*y,-1.7+.46*j],[0,k.rng.range(-.04,.04),0]);
    k.turn([[1.0,-.1],[1.05,.2],[.85,.24],[.72,.1],[0,.09]],earth,[2.3,0,.7],[],22);k.turn([[.74,0],[0,0]],[.12,.078,.045],[2.3,.13,.7],[],22);
    for(const s of [-1,1]){k.box(.52,.11,.03,pale,[.55,.09,1.45+s*.23]);k.box(.03,.11,.46,pale,[.55+s*.245,.09,1.45])}
    k.rod([1.4,.1,1.4],[2.1,.8,.75],.022,pale,6);k.box(.2,.02,.26,pale,[1.36,.07,1.44],[0,.8,.3]);
    k.basket(.3,.3,willow,[.1,.02,1.9],{fill:straw,lump:.05});jar(k,-.6,1.95,.6);k.basket(.27,.3,willow,[-1.3,.02,1.95],{fill:mud,lump:.06});
  },
  // "Many grave stones and worked blocks were built in" (Thuc. 1.93). A
  // heap left over for mending the socle, with a ladder and a sledge.
  stones(k){
    const block=(w,h,d,x,y,z,a=0,c=lime)=>k.box(w,h,d,c,[x,y,z],[0,a,0]);
    block(1.15,.5,.6,-.7,.22,0,.1);block(.95,.48,.62,.35,.2,.1,-.15,poros);block(.9,.46,.55,-.35,.68,.02,.2,poros);block(.6,.4,.5,1.15,.17,-.15,.5);
    for(const [x,z,y] of [[1.85,.3,.31],[2.3,-.35,.31]])k.turn([[0,-.3],[.4,-.3],[.4,.3],[0,.3]],poros,[x,y+.08,z],[Math.PI/2,0,x],20);
    k.box(.5,1.35,.15,marble,[-1.75,.5,-.05],[-.5,.3,0]);for(let r=0;r<3;r++)k.box(.3,.02,.006,red,[-1.75,.78-.06*r,-.02+.03*r],[-.5,.3,0]);
    for(let i=0;i<14;i++)k.ball(k.rng.range(.06,.15),lime,[k.rng.range(-1.9,2.3),.04,k.rng.range(.5,1)],[1.2,.7,1],[i,i,0],0);
    for(const s of [-1,1])k.rod([.2+s*.24,.0,1.05],[.05+s*.2,.25,-1.6+.05],.035,pale,6);for(let i=0;i<7;i++)k.rod([-.05+.02*i,.03+.03*i,.85-.36*i],[.45-.045*i,.03+.03*i,.85-.36*i],.02,pale,5);
  },
  // Threshing floor of beaten earth inside a kerb, sheaves waiting beside it.
  threshing(k){
    k.turn([[3.8,-.5],[3.7,.05],[0,.05]],[.40,.31,.19],[0,0,0],[],36);
    for(let i=0;i<34;i++){const a=i*tau/34;k.box(.66,.34,.24,lime,[3.82*Math.cos(a),.04+k.rng.range(-.03,.03),3.82*Math.sin(a)],[0,-a+Math.PI/2,0])}
    k.turn([[1.5,.05],[1.1,.32],[.55,.52],[0,.6]],straw,[.9,0,-.6],[],18);k.turn([[.8,.05],[.5,.26],[0,.36]],[.56,.42,.2],[-1.3,0,.9],[],14);
    for(let i=0;i<9;i++){const x=-2.1+.42*(i%5),z=-2+.45*(i>4),l=k.rng.range(.8,1);for(let j=0;j<5;j++)k.rod([x+.05*j-.1,.12+.03*(j%2),z-l/2],[x+.06*j-.12,.14+.04*(j%2),z+l/2],.05,straw,5,.035);k.box(.34,.13,.05,hemp,[x,.14,z])}
    k.rod([1.5,.35,.5],[2.2,1.75,.9],.02,pale,6);for(const s of [-1,0,1])k.rod([1.5,.35,.5],[1.36+s*.02,.02,.42+s*.1],.012,pale,5);
    k.rod([-.1,.05,0],[-.1,1.5,0],.06,wood,8);
  },
  // Clay hives laid in a wall of stone, as the hives of the Vari farm lay
  // (Jones, Graham and Sackett, BSA 68 (1973)).
  hives(k){
    k.box(3,.42,.62,lime,[0,.1,0]);
    for(let r=0;r<2;r++)for(let i=0;i<6-r;i++){
      const x=-1.18+.46*i+.23*r,y=.5+.36*r;
      k.add(new CylinderGeometry(.17,.145,.62,16).rotateX(Math.PI/2),clay,[x,y,0]);k.add(new CylinderGeometry(.14,.14,.02,16).rotateX(Math.PI/2),buff,[x,y,.315]);k.box(.05,.018,.012,soot,[x,y-.1,.328]);
    }
    for(let i=0;i<8;i++)k.ball(.13,lime,[-1.3+.37*i,1.06,k.rng.range(-.1,.1)],[1.3,.55,1.2],[0,i,0],0);
  },
  well(k){
    k.turn([[.95,-.3],[.95,.08],[0,.08]],lime,[0,0,0],[],10);k.turn([[.42,0],[.5,0],[.47,.1],[.46,.7],[.54,.76],[.54,.84],[.38,.84],[.36,.1]],poros,[0,.06,0],[],22);k.turn([[.36,0],[0,0]],soot,[0,.4,0],[],16);
    for(const s of [-1,1])k.rod([s*.78,-.2,0],[s*.7,2.05,0],.055,wood,7);k.rod([-.85,2,0],[.85,2,0],.05,wood,7);k.turn([[.05,-.05],[.13,-.05],[.09,0],[.13,.05],[.05,.05]],wood,[0,1.86,0],[0,0,Math.PI/2],14);
    k.cord([[0,1.74,.1],[0,1.2,.12],[.1,.95,.2]],.012,hemp,8,5);jar(k,.8,.7,.6);jar(k,-.95,.45,.45,buff);k.basket(.13,.2,willow,[.14,.9,.22]);
  },
  // A watcher's booth among the plots: poles, brush and reeds.
  kalybe(k){
    reeds(k,1.6,1.25,1.95);
    for(let i=0;i<26;i++){const x=-1.6+.128*i;k.rod([x,-.05,-1.25+k.rng.range(-.04,.04)],[x+k.rng.range(-.06,.06),k.rng.range(1.7,2),-1.25],.024,rush,4)}
    for(let i=0;i<16;i++){const z=-1.2+.15*i;k.rod([-1.6,-.05,z],[-1.6+k.rng.range(-.05,.05),k.rng.range(1.5,1.9),z],.024,rush,4)}
    k.box(1.7,.08,.75,rush,[-.6,.36,-.75]);for(const x of [-1.35,.15])k.box(.09,.35,.7,wood,[x,.17,-.75]);jar(k,1.1,-.8,.7);
    k.rod([1.45,.1,.9],[1.3,1.5,1.2],.02,pale,5);k.box(.24,.035,.12,soot,[1.47,.1,.86],[.4,.2,0]);k.basket(.24,.26,willow,[.6,0,.5],{fill:leaf,lump:.05});
  },
  // Small market garden inside a hurdle fence. Taken over from the plots
  // within the walls, in longer beds.
  garden(k){
    const m=builder(),rng=k.rng,L=8.6,names=Object.keys(crops);let last='';
    for(let r=0;r<5;r++){
      const v=(r-2)*1.45,crop=last=rng.pick(names.filter(c=>c!==last&&c!=='climber'));
      k.add(new CylinderGeometry(.55,.62,L,10,10),earth,[0,-.12,v],[0,0,Math.PI/2],[.42,1,1],.05);
      for(const lane of crop==='gourd'?[0]:[-.24,.24])for(let u=-L/2+.3;u<L/2-.12;u+=({leek:.2,gourd:.95,salad:.4}[crop]??.52))if(rng.random()>.1)crops[crop](m,new RNG('out/'+r+u+lane),u+rng.range(-.03,.03),v+lane);
    }
    const w=4.9,d=4.1;
    for(const [a,b,n] of [[[-w,-d],[w,-d],14],[[-w,d],[-1,d],6],[[.6,d],[w,d],6],[[-w,-d],[-w,d],12],[[w,-d],[w,d],12]]){
      for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;k.rod([x,-.4,z],[x+rng.range(-.03,.03),rng.range(.8,1),z],.025,bark,5)}
      for(const y of [.18,.36,.54,.72])k.cord(Array.from({length:7},(_,i)=>{const t=i/6;return [a[0]+(b[0]-a[0])*t+(a[0]===b[0]?.04*(i%2*2-1):0),y+rng.range(-.03,.03),a[1]+(b[1]-a[1])*t+(a[1]===b[1]?.04*(i%2*2-1):0)]}),.02,willow,12,4);
    }
    const g=m.finish('garden').toNonIndexed();g.translate(0,.13,0);return g;
  },
  // A sally port through the socle. Aineias later warns how such small
  // doors must be watched. The front is the face of the wall.
  postern(k){
    for(const s of [-1,1]){k.box(.36,2.15,.34,poros,[s*.84,1.06,.02]);for(let i=0;i<3;i++)k.box(i%2?.4:.52,.55,.38,poros,[s*(i%2?.86:.92),.35+.74*i,.03])}
    k.box(2.3,.42,.44,poros,[0,2.34,.04]);k.box(1.5,.16,.62,marble.map(c=>c*.8),[0,.04,.16]);
    for(let i=0;i<5;i++)k.box(.262,2.06,.07,wood,[-.53+.265*i,1.12,.06]);for(const y of [.45,1.15,1.85]){k.box(1.32,.13,.05,pale,[0,y,.12]);for(let i=0;i<5;i++)k.ball(.026,bronze,[-.53+.265*i,y,.15],[1,1,.6],[],1)}
    k.box(.16,.1,.05,bronze,[.4,1.3,.13]);
  },
  // Pieces of older monuments in the socle, each a whole stone of its course: the face is flush
  // at z = 0, y from bed to bed, with a thin open joint. Worn and grey, not museum white (B279).
  spolia0(k){// Column drums laid in poros packing: only their round ends show.
    reused(k,0,poros.map(c=>c*.66));
    for(const [x,r,t] of [[-.73,.315,.94],[.0,.325,1],[.73,.31,.88]]){
      k.turn([[r+.012,-.02],[r+.012,.002],[0,.002]],seam,[x,0,0],[Math.PI/2,0,0],32);k.turn([[r,-.02],[r,.004],[r-.012,.008],[0,.008]],poros.map(c=>c*.8*t),[x,0,0],[Math.PI/2,0,0],32);
      k.box(.075,.075,.003,soot,[x,0,.0085],[0,0,.4+x]);}
  },
  // A statue base on its side, like those that came out of this wall (Athens, NM 3476). What was
  // its top faces out: the bed cut for the foot of a statue, with lead still in it.
  spolia1(k){
    reused(k,1,aged);const oval=(r,z,c)=>k.add(new CylinderGeometry(r,r,.004,40),c,[.06,.01,z],[Math.PI/2,0,0],[1,1,.62]);
    oval(.262,.002,aged.map(c=>c*.55));oval(.25,.004,[.10,.092,.078]);
    k.box(.11,.028,.004,[.135,.13,.12],[.12,-.1,.0055],[0,0,.32]);
    for(const y of [-.285,.285])k.box(spoliaWidth[1]-.05,.014,.004,aged.map(c=>c*.6),[0,y,.001]);
  },
  // A grave stone on its side. Of the writing one still reads the first word of so many, SEMA, the grave of.
  spolia2(k){
    reused(k,2,aged);const dark=aged.map(c=>c*.48),groove=(x0,y0,x1,y1)=>k.box(Math.hypot(x1-x0,y1-y0)+.006,.0085,.002,dark,[(x0+x1)/2,(y0+y1)/2,.0012],[0,0,Math.atan2(y1-y0,x1-x0)]);
    // The letters run up the stone as it lies: u along the line, v up the letter.
    const H=.088,glyphs=[[[.8,1,.1,.72],[.1,.72,.8,.4],[.8,.4,.1,0]],[[.1,0,.1,1],[.1,1,.7,.9],[.1,.5,.6,.42],[.1,0,.7,-.06]],[[.05,0,.1,1],[.1,1,.42,.45],[.42,.45,.74,1],[.74,1,.8,0]],[[.02,0,.4,1],[.4,1,.8,0],[.16,.36,.68,.46]]];
    for(const [i,g] of glyphs.entries())for(const [a,b,c,d] of g){const at=(u,v)=>[-.52-v*H,-.2+(i*1.12+u)*H];groove(...at(a,b),...at(c,d))}
    // A plain sunk field, its picture long gone with the paint.
    for(const [x,y,w,h] of [[.2,.215,1.02,.012],[.2,-.215,1.02,.012],[-.31,0,.012,.43],[.71,0,.012,.43]])k.box(w,h,.003,aged.map(c=>c*.45),[x,y,.001]);
    k.box(1.0,.41,.002,aged.map(c=>c*.84),[.2,0,.0005]);
  },
  spolia3(k){// A triglyph between two plain metopes.
    reused(k,3,poros.map(c=>c*.86));const dark=poros.map(c=>c*.36);
    for(const x of [-.115,.115])k.box(.05,.50,.004,dark,[x,-.045,.001]);for(const x of [-.235,.235])k.box(.022,.50,.004,dark,[x,-.045,.001]);
    k.box(spoliaWidth[3]-.05,.014,.004,dark,[0,.235,.001]);for(const x of [-.26,.26])k.box(.007,.62,.004,dark,[x,0,.001]);
  },
};
// Draw into a kit from a raised floor.
function shift(k,y){
  const up=p=>[p[0],p[1]+y,p[2]];
  return {...k,box:(w,h,d,c,p,r)=>k.box(w,h,d,c,up(p),r),ball:(r,c,p,...a)=>k.ball(r,c,up(p),...a),rod:(a,b,...q)=>k.rod(up(a),up(b),...q),
    cord:(pts,...q)=>k.cord(pts.map(up),...q),turn:(pr,c,p,...q)=>k.turn(pr,c,up(p),...q)};
}
// The water in it is a sheet of its own: it ripples and mirrors the sky.
export const troughWater={width:1.78,depth:.44,level:.47};
// Hawkers under an awning. The wares come from the city's market.
const wares={onions:k=>objects.garlicRail(k),cheese:k=>objects.cheeses(k),sausage:k=>trades.sausages(k),wine:k=>trades.wineShop(k),birds:k=>objects.birdCages(k),
  skins:k=>objects.wineskins(k),faggots:k=>objects.faggots(k),charcoal:k=>objects.charcoal(k),lamps:k=>trades.lamps(k),figurines:k=>trades.figurines(k),saddle:k=>objects.packSaddle(k)};
export function outworkModel(name,seed=0){
  const k=kit('outworks/'+name+'/'+seed),[what,ware]=name.split(':');
  if(what==='stall'){
    awning(k,1.35,1.0,1.95,cloths[seed%5]);bench(k,-.75,-.72,1);
    const j=kit('outworks/ware/'+name+seed);wares[ware](j);
    return mergeGeometries([k.done(),j.done().translate(0,0,.12)]);
  }
  const extra=(outworks[what]??trades[what])(k);
  return extra?mergeGeometries([k.done(),extra]):k.done();
}
