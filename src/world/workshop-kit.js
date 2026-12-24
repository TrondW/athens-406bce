// The workplaces of the people who give Lykos work (src/life/trades/places.js):
// a smithy, a letter-cutter's yard, a weaver's lean-to, an oil press, a baker's
// boards and the grain clerk's awning. One model each, one draw, streamed like the other trades
// (src/city/public-places.js); where they stand is in src/city/work-yards.js.
//
// The tools are known: smiths at furnace and anvil on the Foundry Cup (Berlin
// F 2294), hanging tools and stakes; warp-weighted looms on vases and by their
// clay weights; the beam press with stone weights on a black-figure skyphos
// (Boston 99.525). How these places are laid out is ours.
// Metres, ground at y = 0, front towards +z. Linear colours.
import {TorusGeometry} from 'three';
import {brushed,hungCloth,jar,stool} from './trade-parts.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],clay=[.46,.20,.093],buff=[.52,.36,.20],soot=[.024,.021,.019],iron=[.055,.05,.047],
  bronze=[.30,.19,.07],marble=[.70,.69,.66],poros=[.50,.42,.30],willow=[.27,.175,.078],rush=[.20,.175,.075],linen=[.56,.50,.38],red=[.33,.07,.04],blue=[.07,.13,.24],
  hide=[.17,.11,.066],olive=[.055,.06,.035],crust=[.42,.25,.10],water=[.05,.075,.07],ash=[.30,.285,.265];

// Madder and woad on wool: dull in the piece, never a flat red or blue.
const madder=[.27,.085,.065],woad=[.13,.17,.21];
const tinted=(c,q)=>c.map(v=>v*q);
// A lean-to of poles and reeds: high in front, open on three sides.
function shed(k,w,back,front,high,low){
  for(const x of [-w,w]){k.rod([x,-.3,back],[x,low,back],.05,bark,8);k.rod([x,-.3,front],[x+k.rng.range(-.03,.03),high,front],.05,bark,8);k.rod([x,low+.03,back-.1],[x,high+.03,front+.1],.04,wood,7)}
  k.rod([-w-.15,low,back],[w+.15,low,back],.042,wood,7);k.rod([-w-.15,high,front],[w+.15,high,front],.042,wood,7);
  const n=Math.round(w*17),L=front-back;
  for(let i=0;i<n;i++){const x=-w-.12+(2*w+.24)*i/(n-1),e=k.rng.range(-.09,.09);k.rod([x,low+.05,back-.25+e],[x+k.rng.range(-.04,.04),high+.06+k.rng.range(0,.02),front+.28+e],.034,i%3?rush:willow,5,.026)}
  // Mats of rushes laid over them in three courses, each a little over the last, held by thin poles.
  const slope=Math.atan2(high-low,L);
  for(let c=0;c<3;c++)for(let i=0,m=Math.round(w*1.7);i<m;i++){const t=(c+.5)/3,W=(2*w+.34)/m;k.box(W+.07,.022,(L+.62)/3+.16,[.34,.27,.13],[-w-.17+W*(i+.5),low+(high-low)*t+.125+.012*(i%2)+.01*c,back+L*(-.12+1.24*t)],[-slope+k.rng.range(-.02,.02),k.rng.range(-.03,.03),0])}
  for(const t of [.2,.5,.8]){const y=low+(high-low)*t+.17,z=back+L*t;k.rod([-w-.15,y,z],[w+.15,y,z],.014,pale,5)}
}
const bowl=(k,p,r,rot=[],c=bronze)=>k.turn([[0,0],[r*.35,.004],[r*.72,r*.16],[r*.94,r*.36],[r,r*.5],[r*.96,r*.5],[r*.88,r*.36],[r*.66,r*.19],[0,r*.05]],c,p,rot,20);
const hammer=(k,x,y,z,a,l=.32)=>{const c=Math.cos(a),s=Math.sin(a);k.rod([x,y,z],[x+c*l,y,z+s*l],.012,pale,6);k.box(.045,.045,.13,iron,[x+c*l,y+.01,z+s*l],[0,-a,0])};

export const workshopTrades={
  smithy(k){
    shed(k,2.45,-1.65,.55,2.75,2.05);
    // The furnace: a clay shaft on a stone foot, its mouth to the front.
    k.box(1.15,.42,1.0,poros,[-1.55,.21,-1.0]);
    k.turn([[.44,.42],[.47,.75],[.43,1.15],[.31,1.5],[.25,1.62],[.20,1.62],[.22,1.45],[.30,1.1],[.33,.7],[.33,.44]],clay,[-1.55,0,-1.0],[],22);
    k.box(.36,.34,.10,soot,[-1.55,.62,-.545]);k.add(new TorusGeometry(.20,.045,6,14,Math.PI),clay.map(v=>v*.7),[-1.55,.72,-.51]);for(const s of [-1,1])k.box(.08,.30,.10,clay.map(v=>v*.7),[-1.55+s*.20,.58,-.51]);
    // An open hearth of coals before it, where the bowls are made soft again.
    k.box(.95,.5,.62,poros,[-1.55,.25,-.05]);k.turn([[0,.5],[.27,.5],[.33,.60],[.29,.60],[.23,.53],[0,.53]],clay.map(v=>v*.55),[-1.55,0,-.05],[],20);
    for(let i=0;i<26;i++){const a=i*2.4,q=.22*Math.sqrt(i/26);k.ball(k.rng.range(.025,.045),i%4?soot:ash,[-1.55+Math.cos(a)*q,.55+.03*(1-q/.22),-.05+Math.sin(a)*q],[1.2,.8,1],[i,i,0],0)}
    // Two bags of goatskin with their clay nozzle.
    for(const s of [-1,1]){k.ball(.23,hide,[-2.28,.30,-.62+s*.24],[1.5,.85,.85],[0,s*.2,.12],2);k.rod([-2.02,.32,-.62+s*.2],[-1.92,.46,-.86],.035,hide,7);k.rod([-2.5,.46,-.62+s*.24],[-2.36,.52,-.62+s*.24],.022,pale,6)}
    // The anvil on its stump, with the stakes he bends a rim over.
    k.turn([[0,0],[.29,0],[.26,.08],[.235,.5],[.24,.56],[0,.56]],bark,[.35,0,.42],[],15);k.turn([[0,.561],[.225,.561]],pale,[.35,0,.42],[],15);
    k.box(.27,.13,.17,iron,[.35,.63,.42]);k.box(.32,.05,.19,iron,[.35,.71,.42]);k.rod([.51,.70,.42],[.66,.71,.42],.045,iron,9,.012);bowl(k,[.33,.735,.42],.13);
    k.turn([[0,0],[.2,0],[.18,.4],[0,.42]],bark,[1.12,0,.30],[],12);k.rod([1.12,.38,.30],[1.12,.78,.30],.024,iron,8);k.ball(.055,iron,[1.12,.80,.30],[1,.7,1],[],2);k.rod([1.03,.38,.22],[.98,.68,.20],.018,iron,7);k.box(.17,.03,.05,iron,[.98,.69,.20]);
    // Bench with hammers, blank discs and tongs.
    k.box(1.75,.055,.5,pale,[1.25,.80,-1.25]);for(const x of [.5,2.0])for(const z of [-1.42,-1.07])k.rod([x,0,z],[x,.79,z],.035,wood,7);
    for(let i=0;i<4;i++)hammer(k,.55+.23*i,.85,-1.36,.9+.12*i,.26+.03*(i%2));for(let i=0;i<5;i++)k.turn([[0,0],[.13,0],[.13,.008],[0,.008]],bronze,[1.62+.012*i,.83+.010*i,-1.2],[],20);for(const s of [-1,1])k.rod([1.85,.845,-1.40],[2.05,.845,-1.04+.035*s],.009,iron,5);
    bowl(k,[1.98,.835,-1.3],.12);
    // Finished work hangs from a rail, where a buyer sees it.
    k.rod([-.75,1.86,-1.38],[2.42,1.86,-1.38],.022,wood,6);
    for(let i=0;i<8;i++){const x=-.55+.38*i,r=.12+.035*((i*5)%3);k.cord([[x,1.87,-1.36],[x,1.80,-1.33],[x,1.74,-1.33]],.004,rush,4,3);bowl(k,[x,1.74-r,-1.36],r,[Math.PI/2,0,0])}
    k.rod([-.8,2.60,.47],[2.4,2.60,.47],.018,wood,6);for(let i=0;i<4;i++){const x=.95+.36*i,r=.13+.02*(i%2);k.cord([[x,2.60,.48],[x,2.50,.50]],.004,rush,3,3);bowl(k,[x,2.50-r,.47],r,[Math.PI/2,0,0])}
    // Old bronze to be melted: mirrors, handles, a dented jug.
    k.basket(.30,.27,willow,[1.95,0,-.35],{});for(let i=0;i<15;i++){const a=i*2.4,q=.22*Math.sqrt(i/15),x=1.95+Math.cos(a)*q,z=-.35+Math.sin(a)*q;
      if(i%3===0)k.turn([[0,0],[.085,0],[.085,.008],[0,.008]],bronze,[x,.27+.05*(i%2),z],[k.rng.range(-.9,.9),a,k.rng.range(-.9,.9)],14);else if(i%3===1)k.add(new TorusGeometry(.055,.010,5,12,4),bronze,[x,.29,z],[a,a*2,0]);else k.box(.10,.012,.055,bronze,[x,.28,z],[a,i,.5])}
    k.turn([[0,0],[.07,0],[.11,.09],[.10,.17],[.05,.22],[.06,.27],[.045,.27]],bronze.map(v=>v*.7),[2.28,.08,.10],[0,.4,1.3],14);
    // Charcoal, and water to quench in.
    for(let i=0;i<70;i++){const a=i*2.4,q=.44*Math.sqrt(i/70);k.ball(k.rng.range(.04,.075),soot,[-.55+Math.cos(a)*q,.02+.24*(1-q/.44),-1.25+Math.sin(a)*q*.8],[1.4,.8,.8],[i,a,0],0)}
    k.turn([[0,0],[.20,0],[.28,.2],[.29,.42],[.31,.45],[.26,.45],[.25,.3],[0,.1]],buff,[-.55,0,-.25],[],18);k.turn([[0,.39],[.255,.39]],water,[-.55,0,-.25],[],18);
  },
  // Slabs on a trestle and against a rail, ruled in red, half cut; chips round all of it.
  stoneYard(k){
    const text=['ΕΔΟΧΣΕΝΤ','ΕΙΒΟΛΕΙΚ','ΑΙΤΟΙΔΕΜ','ΟΙΑΙΑΝΤΙ','ΣΕΠΡΥΤΑΝ','ΕΥΕΕΥΘΥΚ','ΛΕΣΕΓΡΑΜ','ΜΑΤΕΥΕΝΙ','ΕΡΟΚΛΕΣΕ'];
    const slab=(x,z,w,h,rows,lean,top,done)=>{
      const c=Math.cos(lean),s=Math.sin(lean),at=(y,out)=>[x,y*c+out*s,z+out*c-y*s];
      k.box(w,h,.14,marble,at(h/2,0),[-lean,0,0]);
      if(top){k.box(w+.07,.08,.19,marble,at(h+.04,0),[-lean,0,0]);for(const e of [-1,1])k.box(w*.56,.06,.15,marble,at(h+.15,0).map((v,i)=>i?v:v+e*w*.24),[-lean,0,-e*.34])}
      const size=(w-.12)/(8*1.12),y0=h/2-.12-size;
      for(let i=0;i<=8;i++)k.box(.0025,h*.72,.002,red,at(h*.56,.0715).map((v,j)=>j?v:v-w/2+.06+i*size*1.12-size*.1),[-lean,0,0]);
      k.as('paint',()=>k.add(brushed(text.slice(0,rows),-w/2+.06,y0,size,k.rng),done?red:soot,at(h/2,.0725),[-lean,0,0],1,0));
    };
    k.rod([-2.4,.95,-1.28],[2.4,.95,-1.28],.045,wood,8);for(const x of [-2.2,0,2.2])k.rod([x,-.2,-1.28],[x,.95,-1.28],.05,bark,8);
    slab(-1.75,-.98,.56,1.45,9,.17,true,true);slab(-.85,-.95,.5,1.2,6,.18,false,false);slab(1.85,-.98,.62,1.6,7,.16,true,true);
    k.box(.5,1.05,.16,marble,[.15,.51,-.98],[-.2,0,0]);
    // The one in work lies tilted on two trestles, so that the light rakes over it.
    for(const x of [.05,1.35]){for(const e of [-1,1]){k.rod([x-.03,0,.35+e*.32],[x,.70,.35+e*.08],.035,wood,7);k.rod([x+.03,.2,.35-e*.25],[x+.03,.2,.35+e*.25],.02,wood,6)}k.box(.09,.09,.72,pale,[x,.74,.35],[.22,0,0])}
    k.box(1.65,.13,.62,marble,[.7,.86,.35],[.22,0,0]);
    k.as('paint',()=>k.add(brushed(text.slice(0,4).map(l=>l+l),-.76,.18,.078,k.rng),red,[.7,.929,.365],[.22-Math.PI/2,0,0],1,0));
    // Mallet, chisels, a square, a pot of red.
    k.box(.7,.05,.36,pale,[-.72,.52,.55]);for(const x of [-1,-.44])for(const z of [.42,.68])k.rod([x,0,z],[x,.5,z],.025,wood,6);
    k.rod([-.95,.60,.5],[-.78,.60,.62],.055,wood,10);k.rod([-.78,.60,.62],[-.62,.60,.73],.016,pale,6);for(let i=0;i<5;i++)k.rod([-.66+.06*i,.555,.42],[-.63+.06*i,.555,.60],.008,iron,6,.005);
    k.turn([[0,0],[.045,0],[.06,.05],[.05,.05],[0,.02]],clay,[-.92,.545,.44],[],12);k.turn([[0,.035],[.05,.035]],red,[-.92,.545,.44],[],12);
    // Rough blocks still as the quarry sent them, on rollers.
    k.box(.95,.42,.55,marble,[-1.75,.33,.65],[0,.25,0]);for(const e of [-1,1])k.rod([-1.75+e*.3,.06,.3],[-1.75+e*.3+.1,.06,1.0],.055,bark,8);k.box(.6,.35,.45,marble,[-1.7,.72,.62],[0,-.1,0]);
    for(let i=0;i<230;i++){const a=i*2.4,q=Math.sqrt(i/230),r=k.rng.range(.012,.05);k.box(r*1.6,r*.55,r,marble,[.7+Math.cos(a)*q*1.5,.012+.10*Math.max(0,1-q*2.2),.62+Math.sin(a)*q*.75],[k.rng.range(-.5,.5),a,k.rng.range(-.5,.5)])}
  },
  loomShed(k){
    shed(k,1.75,-1.05,.55,2.6,2.12);
    const dye=[red,red,buff,linen,linen,blue,linen,linen,red,linen,linen,linen,blue,blue];
    for(const x of [-.72,.72]){k.rod([x,-.02,-.55],[x,1.98,-.78],.038,wood,8);k.rod([x,1.72,-.75],[x*1.0,1.75,-.60],.025,wood,6)}
    k.rod([-.88,1.86,-.76],[.88,1.86,-.76],.045,wood,10);k.rod([-.8,.86,-.52],[.8,.86,-.52],.017,pale,6);k.rod([-.8,1.02,-.53],[.8,1.02,-.53],.013,pale,6);
    const zAt=y=>-.775+.115*(1.86-y);
    for(let j=0;j<14;j++)k.as('cloth',()=>k.box(1.18,.048,.014,dye[j],[0,1.80-j*.047,zAt(1.80-j*.047)+.03],[-.115,0,0]));
    for(let i=0;i<40;i++){const x=-.575+i*.0295,f=i%2;k.rod([x,1.16,zAt(1.16)+.03],[x,.30+f*.05,f?-.44:-.60],.0032,linen,3);if(i%2===f&&i%4<2||i%4===3)k.turn([[0,0],[.030,0],[.034,.012],[.014,.075],[0,.08]],i%3?clay:buff,[x,.20+f*.06,f?-.44:-.60],[],8)}
    // Wool in three states: raw, combed, dyed and wound.
    k.basket(.25,.27,willow,[-1.28,0,.05],{fill:linen,lump:.075});k.basket(.19,.22,willow,[-1.30,0,.62],{fill:red,lump:.055});k.basket(.19,.22,rush,[1.28,0,-.45],{fill:blue,lump:.055});
    stool(k,.98,.28);k.ball(.055,linen,[.98,.475,.24],[1,.8,1],[],2);k.rod([.90,.45,.34],[1.10,.45,.40],.006,pale,5);k.turn([[0,0],[.022,.004],[.022,.02],[0,.026]],clay,[.92,.445,.345],[0,0,1.4],10);
    // Cloth that is done hangs in its folds over a cord.
    k.cord([[-1.75,1.92,.45],[-.6,1.84,.47],[.6,1.84,.47],[1.75,1.92,.45]],.007,rush,14,4);
    const line=x=>1.84+.08*Math.max(0,(Math.abs(x)-.6)/1.15)**1.4;
    k.as('cloth',()=>{for(const [x,W,H,c,seed] of [[-1.60,.46,.92,madder,2.1],[.80,.34,.66,[.50,.43,.30],5.3],[1.20,.42,1.02,woad,.7]])hungCloth(k,{x,z:.46,W,H,colour:c,seed,line})});
    k.box(1.3,.035,.26,pale,[-.05,2.0,-1.0]);for(let i=0;i<5;i++)k.as('cloth',()=>k.ball(.07,[red,linen,blue,buff,linen][i],[-.5+.22*i,2.08,-1.0],[1.1,.8,1],[0,i,0],2));
  },
  // A beam held at one end between two posts, stones and a man at the other.
  oilPress(k){
    for(const z of [-.26,.26])k.box(.24,2.0,.18,wood,[-2.75,.85,-.55+z]);k.box(.34,.16,.86,wood,[-2.75,1.86,-.55]);k.rod([-2.75,1.32,-1.0],[-2.75,1.32,-.1],.05,bark,8);
    k.rod([-2.95,1.18,-.55],[2.75,1.46,-.55],.145,bark,12,.10);
    // Bed with its channel and lip; bags of crushed olives; the board on top.
    k.turn([[0,0],[.66,0],[.68,.06],[.68,.30],[.62,.32],[.58,.30],[.55,.27],[.50,.31],[0,.32]],poros,[-1.45,0,-.55],[],30);k.box(.2,.10,.34,poros,[-1.45,.25,.17],[.12,0,0]);k.box(.07,.02,.36,olive,[-1.45,.305,.17],[.12,0,0]);
    for(let i=0;i<6;i++){k.turn([[0,0],[.36,0],[.415,.035],[.41,.07],[.36,.10],[0,.10]],i%2?willow:rush,[-1.45+k.rng.range(-.02,.02),.32+.103*i,-.55+k.rng.range(-.02,.02)],[k.rng.range(-.02,.02),i,0],20);k.turn([[.36,-.004],[.425,.0],[.36,.012]],olive,[-1.45,.325+.103*i,-.55],[],20)}
    k.box(.72,.09,.72,wood,[-1.45,.99,-.55]);k.box(.42,.11,.26,wood,[-1.45,1.09,-.55]);
    k.turn([[0,0],[.13,0],[.25,.22],[.27,.42],[.21,.56],[.23,.60],[.19,.60],[.17,.52],[0,.2]],clay,[-1.45,-.10,.56],[],20);k.turn([[0,.47],[.19,.47]],[.10,.105,.02],[-1.45,-.10,.56],[],18);
    // Stone weights in their ropes, and the loop he pulls on.
    for(const [i,x] of [1.35,1.85].entries()){k.turn([[0,0],[.24,0],[.27,.08],[.25,.36],[.15,.44],[0,.45]],poros,[x,.34+.03*i,-.55],[],12);for(const s of [-1,1])k.cord([[x+s*.10,.76,-.55],[x+s*.06,1.1,-.55],[x,1.52+.02*i,-.55]],.014,rush,6,5);k.cord([[x-.13,1.42,-.55],[x,1.60,-.55],[x+.13,1.42,-.55]],.015,rush,6,5)}
    k.cord([[2.52,1.55,-.55],[2.50,1.15,-.45],[2.44,.92,-.42],[2.56,.92,-.42],[2.60,1.15,-.48],[2.58,1.55,-.55]],.014,rush,14,5);
    // The crusher: a stone standing on edge, walked round its bed.
    k.turn([[0,0],[.60,0],[.62,.42],[.56,.46],[.50,.36],[.14,.36],[.12,.60],[0,.60]],poros,[.15,0,.62],[],28);k.rod([.15,.5,.62],[.15,.95,.62],.045,wood,8);
    k.turn([[0,-.10],[.24,-.10],[.29,-.05],[.29,.05],[.24,.10],[0,.10]],poros,[.50,.66,.62],[0,0,Math.PI/2],22);k.rod([.12,.68,.62],[1.42,.74,.62],.032,pale,8);
    for(let i=0;i<60;i++){const a=i*2.4,q=.17+.31*Math.sqrt(i/60);k.ball(k.rng.range(.014,.024),olive,[.15+Math.cos(a)*q,.375,.62+Math.sin(a)*q],[1,.7,1.2],[],0)}
    k.basket(.29,.33,willow,[1.55,0,.55],{fill:olive,lump:.032});k.basket(.25,.29,willow,[2.12,0,.72],{fill:olive,lump:.032});k.basket(.25,.29,rush,[2.10,0,.12],{});
    for(let i=0;i<4;i++)jar(k,-.75+.42*i,-1.35+.05*(i%2),.62+.07*(i%3),i%2?buff:clay);jar(k,-2.45,.55,.72,buff);jar(k,-2.05,.80,.6,clay);
    k.turn([[0,0],[.10,0],[.15,.12],[.14,.12],[0,.03]],clay,[-.98,0,.72],[],14);k.rod([-.98,.05,.72],[-.80,.36,.66],.011,pale,5);
  },
  // Boards of loaves by the street oven, dough under a cloth, meal, a clay bell.
  bakerBoards(k){
    k.box(2.3,.05,.62,pale,[0,.73,0]);for(const x of [-.95,.95])for(const e of [-1,1])k.rod([x,-.05,e*.30],[x,.72,e*.16],.032,wood,7);k.rod([-.95,.32,0],[.95,.32,0],.024,wood,6);
    const loaf=(x,y,z,r,cross)=>{k.ball(r,tinted(crust,k.rng.range(.8,1.15)),[x,y+r*.40,z],[1,.58,1],[0,k.rng.range(0,3),0],2);if(cross)for(const a of [0,1.57])k.box(r*1.5,.006,.010,crust.map(v=>v*.5),[x,y+r*.985,z],[0,a+.4,0])};
    for(let i=0;i<7;i++)for(const z of [-.18,.03])loaf(-1.0+.18*i,.755,z,.082,true);for(let i=0;i<4;i++)loaf(-.91+.18*i,.83,-.08,.078,true);
    // Dough: a trough, and balls waiting under linen.
    k.box(.72,.03,.40,wood,[.70,.77,-.12]);for(const s of [-1,1]){k.box(.72,.15,.025,wood,[.70,.84,-.12+s*.20],[s*.18,0,0]);k.box(.025,.15,.40,wood,[.70+s*.36,.84,-.12],[0,0,-s*.18])}
    for(let i=0;i<3;i++)k.as('plaster',()=>k.ball(.115,[.60,.52,.38],[.44+.11*i,.845,-.10+.05*i],[1,.65,1.1],[0,i,0],2));
    k.as('cloth',()=>{for(let i=0;i<4;i++)k.box(.13,.012,.30,linen,[.20+.10*i,.775+.012*(i%2),.12],[.04,0,.10*(i%2?1:-1)])});
    // Under the boards: barley meal, wood, the bell-shaped lid of the lesson.
    k.basket(.23,.26,willow,[-.75,0,.02],{fill:[.55,.45,.29],lump:.03});k.basket(.23,.28,willow,[.10,0,.04],{fill:crust,lump:.075});
    k.turn([[.27,0],[.26,.09],[.20,.19],[.09,.25],[.045,.26],[.05,.31],[0,.32]],clay.map(v=>v*.75),[.66,0,.10],[],20);
    for(let i=0;i<14;i++)k.rod([1.32+.05*(i%4)-.02*(i>>2),.05+.085*(i>>2),-.32+k.rng.range(-.03,.03)],[1.34+.05*(i%4),.05+.085*(i>>2),.36+k.rng.range(-.05,.05)],k.rng.range(.028,.042),bark,6);
    k.rod([-1.32,0,.22],[-1.22,1.75,-.12],.018,pale,7);k.box(.30,.42,.022,pale,[-1.21,1.94,-.15],[-.18,0,.05]);
  },
  // The grain clerk's place on the quay: an awning one sees from the ships, a
  // table with the tablets, the jar of pebbles, the bushel, and what has come.
  tallyTable(k){
    for(const x of [-1.15,1.15]){k.rod([x,-.05,-.85],[x,2.05,-.85],.036,wood,7);k.rod([x,-.05,.85],[x,2.4,.85],.036,wood,7);k.rod([x,2.05,-.9],[x,2.4,.95],.026,pale)}
    k.rod([-1.25,2.4,.87],[1.25,2.4,.87],.028,pale);k.rod([-1.25,2.05,-.87],[1.25,2.05,-.87],.028,pale);
    k.as('cloth',()=>{for(let c=0;c<8;c++)for(let i=0;i<5;i++){const t=(i+.5)/5,sag=.09*Math.sin(Math.PI*t);k.box(.318,.014,.40,c%2?linen:red,[-1.113+.318*c,2.075+.35*t-sag,-.9+1.84*t],[-.19+(.5-t)*.30,0,0])}for(let c=0;c<8;c++)k.box(.318,.17+.05*(c%2),.014,c%2?linen:red,[-1.113+.318*c,2.33,.96])});
    k.box(1.05,.045,.55,pale,[.42,.74,.30]);for(const x of [0,.84])for(const e of [-1,1])k.rod([x,-.05,.30+e*.24],[x,.73,.30+e*.13],.028,wood,7);
    for(const [x,z,a] of [[.18,.22,.2],[.34,.40,-.3]]){for(const e of [-1,1])k.box(.17,.016,.24,wood,[x+e*.088*Math.cos(a),.772,z-e*.088*Math.sin(a)],[0,a,0]),k.box(.14,.004,.205,[.24,.05,.03],[x+e*.088*Math.cos(a),.782,z-e*.088*Math.sin(a)],[0,a,0])}
    k.turn([[0,0],[.06,0],[.10,.08],[.105,.16],[.07,.23],[.08,.26],[.065,.26],[.06,.22]],clay,[.62,.765,.25],[],16);for(let i=0;i<9;i++)k.ball(.013,i%2?poros:soot,[.74+.03*(i%3),.775,.30+.035*(i/3|0)],[1.2,.7,1],[],0);
    k.turn([[0,0],[.17,0],[.175,.24],[.16,.24],[.155,.03],[0,.03]],wood,[.0,0,.98],[],20);for(const y of [.05,.19])k.add(new TorusGeometry(.176,.008,5,20),iron,[0,y,.98],[Math.PI/2,0,0]);k.turn([[0,.19],[.155,.21]],[.46,.31,.11],[0,0,.98],[],18);
    // Sacks on two beams, and one open to show what is in it.
    for(const z of [-.62,-.25])k.rod([-1.0,.05,z],[1.0,.05,z],.05,bark,7);
    k.as('cloth',()=>{for(const [i,[x,y]] of [[-.72,.22],[-.24,.22],[.24,.22],[.72,.22],[-.48,.50],[0,.50],[.48,.50]].entries())k.ball(.26,tinted(linen,k.rng.range(.8,1.08)),[x,y,-.45],[.92,.60,1.42],[0,k.rng.range(-.08,.08),k.rng.range(-.05,.05)],2);k.ball(.24,linen,[1.0,.20,.62],[.9,1,.9],[],2)});
    k.turn([[0,.37],[.15,.385],[.17,.42],[.14,.43]],linen,[1.0,0,.62],[],16);k.turn([[0,.41],[.14,.39]],[.46,.31,.11],[1.0,0,.62],[],16);
  },
};
