// The buildings and gear of a fifth-century exercise ground, for the Lyceum
// (src/city/lyceum-plan.js). Plato's Euthydemos 271-273 knows an undressing room with
// a seat and a covered track there; jars of oil, strigils, washing basins, the
// dug sand and its pick, jumping weights and javelins are on Attic vases of the
// time. The forms, sizes and colours here are conjecture: plain Doric timber-
// roofed work of poros, plaster and paint, as on the smaller stoas of the city.
// Metres, ground at y = 0, front towards +z. Linear colours.
import {BufferAttribute,BufferGeometry,CircleGeometry,CylinderGeometry,PlaneGeometry} from 'three';
import {bowl,doric,fluted,frieze,jug,lines,moulded,palmette,plaque,polygonalWall,roof,slab,swag,wreath,write} from './sanctuary-kit.js';
import {aspis,coarse,prizeJar} from '../sculpt/wares.js';

const marble=[.66,.63,.57],poros=[.52,.44,.31],lime=[.40,.385,.35],plaster=[.68,.64,.55],wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],
  clay=[.46,.20,.093],buff=[.52,.36,.20],soot=[.024,.021,.019],bronze=[.30,.19,.07],iron=[.055,.05,.047],earth=[.30,.225,.145],sand=[.46,.37,.25],water=[.05,.075,.07],
  red=[.33,.065,.038],blue=[.055,.12,.27],ochre=[.47,.29,.075],linen=[.56,.50,.38],leaf=[.085,.15,.05],hemp=[.41,.31,.17],straw=[.52,.39,.17],white=[.64,.61,.54],plum=[.26,.075,.12],green=[.10,.17,.09];
const tau=2*Math.PI,cloths=[linen,[.42,.14,.07],white,[.12,.17,.25],ochre,[.40,.36,.27],plum];

// ---- parts

// A wall along x or z: a poros foot, stucco above, a red line and a painted band.
function wall(k,x,z,w,d,H,{band=true}={}){
  k.box(w+.05,.78,d+.05,poros,[x,.37,z]);k.box(w,H-.76,d,plaster,[x,.76+(H-.76)/2,z]);
  k.box(w+.016,.06,d+.016,red,[x,.80,z]);
  if(band){k.box(w+.014,.035,d+.014,ochre,[x,2.36,z]);k.box(w+.016,.10,d+.016,blue,[x,2.46,z]);k.box(w+.014,.035,d+.014,ochre,[x,2.56,z])}
}
// A cloak on its peg: a sheet drawn together at the top and falling in folds.
function cloak(k,x,y,z,c,l=.95,w=.44){
  const g=new PlaneGeometry(1,1,14,8),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i),t=.5-p.getY(i),q=.16+.84*Math.min(1,t*1.7)**.7,fold=.030*Math.sin(u*19+x*7)*Math.min(1,t*2.4);p.setXYZ(i,u*w*q,-t*l+.05*Math.cos(u*3)*t,fold+.05*(1-t)*(1-4*u*u))}
  g.computeVertexNormals();k.as('cloth',()=>{k.add(g,c,[x,y,z+.05],[],1,.05);k.add(new PlaneGeometry(w*.96,.035,6,1),red,[x,y-l+.09,z+.062],[],1,.05)});
  k.rod([x,y+.02,z-.03],[x,y+.05,z+.09],.013,pale,7);
}
// A strigil and an oil flask on their ring.
function strigil(k,x,y,z){
  k.as('bronze',()=>{k.cord([[x,y-.04,z],[x+.01,y-.16,z+.012],[x+.03,y-.24,z+.035],[x+.075,y-.275,z+.03]],.009,bronze,9,4);k.turn([[.032,0],[.038,.004],[.032,.008]],bronze,[x,y,z],[Math.PI/2,0,0],16)});
  k.rod([x,y+.02,z-.03],[x,y+.035,z+.05],.010,pale,6);k.rod([x-.02,y-.03,z],[x-.07,y-.16,z+.01],.0035,hemp,4);
  k.as('clay',()=>k.turn([[0,0],[.022,.004],[.038,.034],[.036,.062],[.012,.080],[.011,.092],[.026,.100],[.026,.106],[0,.106]],soot,[x-.075,y-.26,z+.01],[],14));
}
// A big jar for the common oil, with its ladle.
function oilJar(k,x,z,h=.78,y=0){
  const r=h*.30;k.turn([[0,0],[r*.44,0],[r*.46,h*.03],[r*.90,h*.34],[r,h*.56],[r*.84,h*.76],[r*.52,h*.86],[r*.50,h*.92],[r*.66,h*.97],[r*.64,h],[r*.46,h*.985],[0,h*.94]],clay,[x,y,z],[],26);
  k.turn([[r*1.004,0],[r*1.006,h*.03]],soot,[x,y+h*.545,z],[],26);k.rod([x+.03,y+h*.9,z],[x+r*.7,y+h*1.18,z+.05],.008,bronze,5);
}
function bench(k,L,x,z,turn=0,y=0){
  const c=Math.cos(turn),s=Math.sin(turn),n=Math.max(2,Math.round(L/1.25));
  k.box(L,.09,.42,marble,[x,y+.43,z],[0,turn,0]);
  for(let i=0;i<n;i++){const u=-L/2+.22+(L-.44)*i/(n-1);k.box(.16,.40,.34,lime,[x+c*u,y+.19,z-s*u],[0,turn,0])}
}
// Boards and rafters under the roof.
function ceiling(k,W,D,y,gap=.75){
  const n=Math.round(W/gap);for(let i=0;i<=n;i++)k.box(.10,.15,D,wood,[-W/2+.05+(W-.1)*i/n,y+.05,0]);
  const m=Math.round(D/.42);for(let i=0;i<m;i++)k.box(W,.028,D/m-.008,i%3?pale:wood.map(v=>v*1.5),[0,y+.14,-D/2+D*(i+.5)/m]);
}
// The row of stone over the columns: architrave, painted frieze, cornice.
function entablature(k,W,D,y,front){
  k.box(W,.30,.46,marble,[0,y+.15,front]);k.box(W+.02,.05,.50,red,[0,y+.32,front]);
  const h=.27,n=Math.round(W/.62);k.box(W,h,.42,white,[0,y+.345+h/2,front]);
  for(let i=0;i<n;i++){const u=-W/2+W*(i+.5)/n;for(const e of [-1,0,1])k.box(h*.16,h*.92,.03,blue,[u+e*h*.21,y+.345+h*.48,front+.212]);k.box(h*.66,h*.10,.034,blue,[u,y+.345+h*.95,front+.214]);
    const m=u+W/n/2;if(i<n-1){k.add(new CircleGeometry(h*.25,14),i%2?ochre:red,[m,y+.345+h*.48,front+.214]);k.add(new CircleGeometry(h*.12,10),i%2?blue:ochre,[m,y+.345+h*.48,front+.217])}}
  k.box(W+.1,.09,.62,marble,[0,y+.66,front+.05]);
}
const floor=(k,W,D,z=0,c=earth)=>k.box(W,.16,D,c,[0,-.045,z]);

// A stretch of the covered track, fifteen metres of it. The wall stands to the
// north, the columns look on the open track. `door` breaks the wall, `end`
// closes the east side.
/** A bed of raked sand: low wavering ridges, scuffed out where people stand and turn. */
function raked(k,w,d,y,[x0,z0],{cols,rows,trod=.35}){
  const g=new PlaneGeometry(w,d,cols,rows).rotateX(-Math.PI/2),p=g.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),worn=trod*Math.min(1,Math.max(0,.55+.6*Math.sin(x*.9+1.3*Math.sin(z*.8))*Math.sin(z*1.1+.7*Math.sin(x*.6)))),a=1-worn;
    const h=Math.sin((z+.05*Math.sin(x*1.7)+.03*Math.sin(x*4.1))*2*Math.PI/.42)*a,edge=Math.min(1,(w/2-Math.abs(x))/.2,(d/2-Math.abs(z))/.2);
    p.setY(i,(.010*h+.012*worn*Math.sin(x*5.3+z*3.1)*Math.sin(z*6.1-x*2.2)-.004)*Math.max(0,edge));
    const t=1+.055*h-.075*worn+.03*Math.sin(x*2.3+z*1.9);for(let j=0;j<3;j++)c[i*3+j]=t;
  }
  g.computeVertexNormals();g.setAttribute('color',new BufferAttribute(c,3));k.add(g,sand,[x0,y,z0],[],1,.06);
}
function stoa(k,{door=0,end=false,row=0}={}){
  const W=15,D=6.4,H=3.55,t=.42,back=-D/2+t/2,front=D/2-.34;
  floor(k,W,D-.5,-.05);k.box(W,.30,.74,poros,[0,-.05,front]);
  // The lane for bad weather: sand between two lines of stone.
  k.box(W,.02,2.6,sand,[0,.040,.55]);for(const z of [-.80,1.90])k.box(W,.05,.10,lime,[0,.038,z]);
  raked(k,W,2.58,.080,[0,.55],{cols:46,rows:26});
  if(door){const a=door-.95,b=door+.95;wall(k,(-W/2+a)/2,back,a+W/2,t,H);wall(k,(b+W/2)/2,back,W/2-b,t,H);k.box(1.94,H-2.5,t,plaster,[door,2.5+(H-2.5)/2,back]);
    for(const s of [-1,1])k.box(.16,2.5,t+.1,marble,[door+s*.95,1.25,back]);k.box(2.3,.2,t+.12,marble,[door,2.58,back]);k.box(2.4,.06,t+.2,red,[door,2.71,back]);wreath(k,door,2.98,back+t/2+.03,.15)}
  else wall(k,0,back,W,t,H);
  if(end){wall(k,W/2-t/2,-.36,t,D-1.2,H);k.box(t+.1,H,.46,marble,[W/2-t/2,H/2,front]);k.box(t+.2,.14,.54,marble,[W/2-t/2,H-.07,front])}
  for(let i=0;i<5;i++){const x=-6+3*i;if(end&&i===4)continue;doric(k,x,front,H,.205,marble,.08);}
  // A seat along the wall, and over it pegs, gear, painted boards and wreaths.
  const seat=(a,b)=>{if(b-a>1.5)bench(k,b-a,(a+b)/2,back+t/2+.27)},face=back+t/2;
  if(door){seat(-W/2+.4,door-1.4);seat(door+1.4,W/2-.4)}else{seat(-W/2+.5,-1.1);seat(1.1,W/2-(end?.8:.5));
    // A small image of Hermes stood in many a gymnasium; here a table before a picture of him.
    k.box(1.5,1.15,.04,wood,[0,1.72,face+.02]);k.box(1.38,1.03,.03,white,[0,1.72,face+.035]);hermes(k,0,1.24,face+.055);k.box(.9,.05,.36,marble,[0,.74,face+.24]);for(const s of [-1,1])k.box(.08,.72,.3,marble,[s*.36,.36,face+.22]);bowl(k,-.2,.77,face+.26,.09,bronze);jug(k,.2,.77,face+.24,.2,soot)}
  for(let i=0;i<9;i++){const x=-6.6+1.65*i,q=(i*7+row*3)%6;if(Math.abs(x-door)<1.5&&(door||true)&&Math.abs(x)<1.2+Math.abs(door))if(Math.abs(x-door)<1.4)continue;
    if(q<2)cloak(k,x,1.95,face,cloths[(i*3+row)%7]);else if(q===2){strigil(k,x-.15,1.85,face+.03);strigil(k,x+.17,1.85,face+.03)}
    else if(q===3)wreath(k,x,1.78,face+.04,.16);else if(q===4)plaque(k,x,1.75,face+.02,.44,.34,i+row);else strigil(k,x,1.85,face+.03)}
  // Olive sprays between the columns, as on the day after a victory.
  for(let i=0;i<4;i++)swag(k,[-5.8+3*i,3.12,front+.05],[-3.2+3*i,3.12,front+.05],.20);
  ceiling(k,W,D-.5,H-.02);entablature(k,W,D,H+.05,front);k.box(W,.72,t,plaster,[0,H+.36,back]);
  if(end)k.box(t,.72,D-.8,plaster,[W/2-t/2,H+.36,-.1]);
  roof(k,W+(end?.5:.02),D+.7,H+.74,.27);
}
/** The walk along a practice court in the town: a lean-to on six plain Doric posts, a plastered wall with a painted foot, a seat and the gear on its pegs. */
export function shadedWalk(k){
  const W=12.5,back=-1.7,t=.35,face=back+t/2;
  k.box(W+.04,.92,t+.05,poros,[0,.02,back]);
  // Under its roof: no rain has ever run down this coat.
  k.as('coat',()=>k.box(W,2.95,t,plaster,[0,1.95,back]));
  // Ochre to the height of a seated man's head, a dark red line and a white one over it.
  k.box(W+.008,.80,t+.010,[.42,.265,.085],[0,.88,back]);k.box(W+.012,.055,t+.016,red,[0,1.305,back]);k.box(W+.010,.022,t+.013,white,[0,1.365,back]);
  for(let i=0;i<7;i++)doric(k,-6+2*i,1.6,2.78,.135,marble,.0);
  k.box(W+.1,.20,.24,wood,[0,2.88,1.6]);k.box(W+.12,.035,.27,red,[0,2.995,1.6]);
  // Rafters, boards on them, tiles over the boards.
  const pitch=.2,slope=u=>3.545-(u+1.55)*Math.tan(pitch);
  for(let i=0;i<13;i++)k.rod([-6+i,slope(-1.8)-.045,-1.8],[-6+i,slope(2.12)-.045,2.12],.045,wood,7);
  for(let i=0;i<11;i++){const z=-1.68+.36*i;k.box(W+.12,.026,.352,i%3?pale:wood.map(v=>v*1.6),[0,slope(z)+.015,z],[pitch,0,0],1,.10)}
  for(let j=0;j<8;j++)for(let i=0;i<18;i++){const z=-1.60+.52*j;k.box(W/18-.006,.030,.56,clay,[-W/2+W/18*(i+.5),slope(z)+.060+.004*(j%2),z],[pitch+.03,0,0],1,.09)}
  for(let i=0;i<=18;i++)k.rod([-W/2+W/18*i,slope(-1.86)+.085,-1.86],[-W/2+W/18*i,slope(2.22)+.085,2.22],.042,clay,6);
  bench(k,W-1.2,0,face+.24);
  // The rail with its pegs: cloaks of those who wrestle, scrapers with their
  // flasks, a wreath; between them the board with the names, a painted athlete's
  // gift and Hermes of the wrestling grounds.
  k.box(W-.9,.085,.03,wood,[0,1.98,face+.016]);
  for(const [i,x] of [-5.4,-4.75,-4.1,-2.2,-1.75,1.55,2.1,4.35,4.95,5.45].entries())if(i%3===1)strigil(k,x,1.94,face+.045);else cloak(k,x,1.97,face+.02,cloths[(i*5+1)%7],.62+.05*(i%3),.36);
  const board=k.box(.72,.96,.028,white,[-3.15,1.95,face+.045]);for(const s of [-1,1])k.box(.035,1.02,.036,wood,[-3.15+s*.375,1.95,face+.045]);
  write(k,'ΠΑΙΔΕΣ',[-3.15,2.35,face+.060],{size:.055,gap:1.5});lines(k,.62,.62,[-3.15,2.22,face+.060],.042,2,{host:board});
  k.box(1.22,1.10,.03,wood,[0,2.04,face+.035]);k.box(1.12,1.0,.02,white,[0,2.04,face+.046]);hermes(k,-.05,1.63,face+.060);
  plaque(k,3.15,1.95,face+.05,.62,.48,2);wreath(k,3.72,1.86,face+.05,.13);wreath(k,.95,1.86,face+.05,.13);
  for(const [x,h] of [[-5.75,.74],[5.75,.66]])oilJar(k,x,face+.33,h,.05);
  for(let i=0;i<4;i++){const x=-3.6+2.3*i;k.as('clay',()=>k.turn([[0,0],[.024,.004],[.042,.035],[.040,.09],[.014,.125],[.013,.15],[.030,.17],[0,.17]],soot,[x,.475,face+.2],[],14))}
  k.as('cloth',()=>{for(let i=0;i<3;i++)k.box(.32,.045,.28,cloths[(i*2+3)%7],[1.3,.50+.046*i,face+.24],[0,.07*i,0])});
}
// Hermes of the wrestling grounds, in outline and wash: hat, cloak, staff.
function hermes(k,x,y,z){
  const flat=(w,h,c,u,v,r=0,d=0)=>k.box(w,h,.004,c,[x+u,y+v,z+d],[0,0,r]);
  flat(.24,.42,red,0,.42,.06);flat(.30,.16,plum,.02,.56,-.14,.003);flat(.07,.32,[.42,.20,.10],-.05,.12,.10);flat(.07,.32,[.42,.20,.10],.08,.12,-.12);
  k.add(new CircleGeometry(.062,14),[.42,.20,.10],[x,y+.74,z+.004]);flat(.22,.028,ochre,0,.785,0,.006);flat(.10,.045,ochre,0,.81,0,.006);flat(.24,.05,[.42,.20,.10],.20,.56,.35,.006);
  k.rod([x+.32,y+.02,z],[x+.32,y+.80,z],.007,ochre,5);k.turn([[.045,0],[.052,.004],[.045,.008]],ochre,[x+.32,y+.84,z+.004],[Math.PI/2,0,0],14);flat(.10,.03,soot,-.05,-.03);flat(.10,.03,soot,.11,-.03);flat(1.1,.02,red,0,-.055);
}
// The undressing room: a hall with a door to the forecourt on the west and one to
// the covered track on the east, open to the south between four columns.
function apodyterion(k){
  const W=13,D=7.4,H=3.95,t=.44,front=D/2-.36,back=-D/2+t/2;
  floor(k,W,D-.3,-.1);k.box(W+.1,.30,.80,poros,[0,-.05,front]);
  const n=11,m=6;for(let i=0;i<n;i++)for(let j=0;j<m;j++)k.box((W-1)/n-.012,.03,(D-1.3)/m-.012,(i*3+j)%4?lime:poros,[-(W-1)/2+(W-1)/n*(i+.5),.04,back+.3+(D-1.3)/m*(j+.5)]);
  wall(k,0,back,W,t,H);
  for(const s of [-1,1]){
    const x=s*(W/2-t/2),z0=-D/2+t,z1=front+.2,at=.45,h=1.15; // door from -.70 to 1.60
    wall(k,x,(z0+at-h)/2,t,at-h-z0,H);wall(k,x,(at+h+z1)/2,t,z1-at-h,H);k.box(t,H-2.7,2*h,plaster,[x,2.7+(H-2.7)/2,at]);
    for(const e of [-1,1])k.box(t+.12,2.7,.18,marble,[x,1.35,at+e*(h-.02)]);k.box(t+.16,.22,2*h+.5,marble,[x,2.78,at]);k.box(t+.26,.07,2*h+.62,red,[x,2.92,at]);
    k.box(t+.12,H,.48,marble,[x,H/2,front]);k.box(t+.24,.16,.58,marble,[x,H-.08,front]);
    // Over the door outside a wreath, and two boards given by winners.
    for(const e of [-1,1]){const g=e>0?1:-1;k.turn([[.12,0],[.15,.012],[.12,.024]],leaf,[x+s*(t/2+.03),3.32,at+g*.55],[0,0,Math.PI/2],20)}
  }
  for(let i=0;i<4;i++)doric(k,-3.9+2.6*i,front,H,.225,marble,.08);
  const face=back+t/2;
  bench(k,W-1.6,0,face+.27);for(const s of [-1,1])bench(k,2.2,s*(W/2-t-.27),-1.95,Math.PI/2);
  // Pegs in a painted rail. Under the seat the sandals of those outside.
  k.box(W-1.2,.13,.035,wood,[0,1.98,face+.02]);
  for(let i=0;i<14;i++){const x=-5.5+.846*i;if(i%5===3)strigil(k,x,1.93,face+.05);else if(i%7!==5)cloak(k,x,1.97,face+.03,cloths[(i*5)%7],.88+.1*(i%3),.42);
    if(i%3)for(const s of [-1,1])k.box(.09,.03,.25,s>0||i%2?bark:pale,[x+s*.07,.075,face+.22+.05*(i%2)],[0,.12*s+.2*(i%2),0])}
  for(const [x,z,h] of [[-5.55,2.35,.86],[-4.95,2.5,.70],[5.5,2.35,.82]])oilJar(k,x,z,h,.05);
  // A stand with flasks and folded cloths, a table for the wreaths.
  k.box(1.5,.05,.42,pale,[3.3,.80,.35]);for(const s of [-1,1])for(const e of [-1,1])k.rod([3.3+s*.66,.05,.35+e*.14],[3.3+s*.62,.8,.35+e*.12],.022,wood,6);
  for(let i=0;i<7;i++)k.as('clay',()=>k.turn([[0,0],[.024,.004],[.036,.03],[.036,.10],[.014,.13],[.013,.17],[.028,.19],[0,.19]],i%3?soot:white,[2.68+.13*i,.825,.30+.09*(i%2)],[],12));
  k.as('cloth',()=>{for(let i=0;i<4;i++)k.box(.30,.045,.28,cloths[i*2%7],[3.78,.85+.046*i,.34],[0,.05*i,0])});
  k.box(.9,.05,.5,marble,[-1.2,.74,-.2]);for(const s of [-1,1])k.box(.10,.70,.42,marble,[-1.2+s*.32,.38,-.2]);wreath(k,-1.35,.80,-.18,.14,Math.PI/2);wreath(k,-1.0,.82,-.22,.14,Math.PI/2);
  k.basket(.24,.30,[.27,.175,.078],[1.25,.05,2.2],{fill:linen,lump:.07});
  // A painted band of palmettes, a pattern any painter of the time had by heart.
  for(let i=0;i<24;i++)palmette(k,-5.9+.513*i,2.72,face+.02,.17);
  ceiling(k,W,D-.5,H-.02);entablature(k,W,D,H+.05,front);k.box(W,.72,t,plaster,[0,H+.36,back]);
  for(const s of [-1,1])k.box(t,.72,D-.7,plaster,[s*(W/2-t/2),H+.36,-.05]);
  roof(k,W+.7,D+.8,H+.74,.29);
  for(const s of [-1,1])for(const y of [H+1.15])k.as('gold',()=>k.turn([[0,0],[.26,0],[.32,.04],[.27,.07],[0,.07]],ochre,[s*(W/2+.24),y+.12,0],[0,0,-s*Math.PI/2],26));
}
// The dug ground for the wrestlers: a bed of sand, raked, in a kerb of stone.
function skamma(k){
  const W=13,D=10;floor(k,W,D,0,sand);
  raked(k,W-.3,D-.3,.082,[0,0],{cols:64,rows:96,trod:.75});
  for(const s of [-1,1]){for(let i=0;i<9;i++){const l=W/9;k.box(l-.015,.26,.26,i%4?poros:lime,[-W/2+l*(i+.5),.02,s*D/2])}for(let i=0;i<7;i++){const l=D/7;k.box(.26,.26,l-.015,i%3?poros:lime,[s*W/2,.02,-D/2+l*(i+.5)])}}
  // Heaps of fresh sand, the pick that loosened it, a rake, sieve and baskets.
  k.ball(.72,sand.map(v=>v*1.08),[-5.4,.0,-3.9],[1.3,.42,1],[0,.4,0],3);k.rod([-4.55,.10,-3.5],[-3.55,.14,-2.9],.021,pale,7);k.box(.46,.055,.07,iron,[-4.6,.12,-3.53],[0,.55+Math.PI/2,.1]);
  k.rod([5.9,.06,4.1],[4.4,.10,3.2],.018,pale,7);k.box(.07,.05,.62,wood,[4.36,.10,3.17],[0,.55,0]);for(let i=0;i<7;i++)k.rod([4.52-.05*i,.1,2.94+.077*i],[4.52-.05*i,.0,2.94+.077*i],.009,wood,4);
  k.basket(.27,.24,[.27,.175,.078],[-6.1,.0,-2.5],{fill:sand,lump:.05});k.basket(.25,.22,[.27,.175,.078],[-5.4,.0,-2.35]);
}
// The wash place: water from the runnel falls from three lions' heads into a
// long trough; two basins on stands and jars for pouring stand before it.
function lionSpout(k,x,y,z,s=1,drop=.5){
  k.as('bronze',()=>{k.ball(.13*s,bronze,[x,y,z+.05*s],[1,1.02,.72],[],2);for(let i=0;i<13;i++){const a=i/13*tau;k.ball(.045*s,bronze.map(v=>v*.82),[x+Math.cos(a)*.135*s,y+Math.sin(a)*.135*s,z+.025*s],[1.4,.62,.8],[0,0,a],1)}
    k.ball(.062*s,bronze,[x,y-.035*s,z+.14*s],[1,.72,1],[],1);for(const e of [-1,1]){k.ball(.034*s,bronze,[x+e*.075*s,y+.095*s,z+.09*s],[1,1,.6],[],1);k.ball(.012*s,soot,[x+e*.042*s,y+.030*s,z+.137*s],[1,1,1],[],0)}});
  k.cord([[x,y-.05*s,z+.18*s],[x,y-.10*s,z+.27*s],[x,y-drop*.55,z+.32*s],[x,y-drop,z+.34*s]],.013*s,[.34,.42,.43],12,5);
}
// Spring water a span deep: the pale stone of the trough seen through it.
const clear=[.255,.265,.205];
function trough(k,W,D,h,z,y=0){
  for(const s of [-1,1])k.box(W,h,.14,marble,[0,y+h/2,z+s*(D/2-.07)]);for(const s of [-1,1])k.box(.14,h,D-.28,marble,[s*(W/2-.07),y+h/2,z]);
  k.box(W-.2,.08,D-.2,lime,[0,y+.06,z]);k.as('water',()=>k.box(W-.26,.012,D-.26,clear,[0,y+h-.07,z]));k.box(W+.03,.05,.17,red,[0,y+h*.2,z+D/2-.07]);
}
function washPlace(k){
  const W=6.4;polygonalWall(k,W,1.35,lime,.42,[0,-.62]);k.box(W+.24,.14,.66,marble,[0,1.54,-.62]);
  for(const x of [-2,0,2])lionSpout(k,x,1.12,-.40,1,.58);trough(k,W-.6,.72,.56,-.02);
  k.box(W+1.4,.14,3.2,lime,[0,-.02,.95]);for(let i=0;i<10;i++)for(let j=0;j<4;j++)k.box((W+1.3)/10-.014,.035,.74,(i*3+j)%4?poros:lime,[-(W+1.3)/2+(W+1.3)/10*(i+.5),.055,-.14+.77*j+.0]);
  for(const x of [-2.5,2.5]){k.turn([[0,0],[.32,0],[.29,.09],[.13,.18],[.115,.68],[.22,.78],[.56,.90],[.61,.99],[.56,1.01],[.46,.93],[0,.87]],marble,[x,.06,1.75],[],32);k.add(new CylinderGeometry(.50,.50,.01,30),water,[x,1.02,1.75])}
  oilJar(k,-.7,1.75,.62,.06);for(const [x,z] of [[.1,1.55],[.45,1.9]])k.as('clay',()=>k.turn([[0,0],[.08,0],[.09,.03],[.17,.20],[.16,.30],[.07,.38],[.065,.44],[.10,.46],[0,.46]],x>.3?clay:soot,[x,.07,z],[],20));
  k.cord([[-2.7,1.58,-.32],[-2.5,1.2,-.28],[-2.35,1.62,-.35]],.018,linen,8,5);
}
// A small fountain house for the road: three spouts under a porch.
function krene(k){
  const W=5,D=3.3,H=2.65,t=.36;
  for(let i=0;i<2;i++)k.box(W+.8-.5*i,.18,D+.8-.5*i,i?poros:lime,[0,.0+.17*i,0]);
  for(let i=0;i<8;i++)for(let j=0;j<5;j++)k.box(W/8-.012,.03,D/5-.012,(i+j*3)%4?lime:marble,[-W/2+W/8*(i+.5),.275,-D/2+D/5*(j+.5)]);
  const y=.26,put=(x,z,w,d)=>{k.box(w+.04,.9,d+.04,poros,[x,y+.45,z]);k.box(w,H-.9,d,plaster,[x,y+.9+(H-.9)/2,z]);k.box(w+.014,.06,d+.014,red,[x,y+.93,z])};
  put(0,-D/2+t/2,W,t);for(const s of [-1,1])put(s*(W/2-t/2),-.2,t,D-.8);
  for(const s of [-1,1]){k.box(t+.08,H,.36,marble,[s*(W/2-t/2),y+H/2,D/2-.3]);k.box(t+.18,.13,.46,marble,[s*(W/2-t/2),y+H-.06,D/2-.3]);doric(k,s*.82,D/2-.3,H,.165,marble,y)}
  for(const x of [-1.35,0,1.35])lionSpout(k,x,y+1.15,-D/2+t,1,.56);trough(k,W-2*t-.06,.86,.62,-D/2+t+.44,y);
  k.box(W-2*t-.1,.10,.10,blue,[0,y+1.62,-D/2+t+.02]);for(let i=0;i<14;i++)palmette(k,-1.98+.305*i,y+1.70,-D/2+t+.02,.15);
  // The architrave names the gift, not a giver.
  k.box(W+.08,.28,.46,marble,[0,y+H+.14,D/2-.3]);k.box(W+.06,.28,D-.5,poros,[0,y+H+.14,-.2]);write(k,'ΝΥΜΦΟΝ',[0,y+H+.17,D/2-.068],{size:.10,gap:2.2});
  frieze(k,W+.06,D+.06,.24,y+H+.30);k.box(W+.42,.09,D+.42,marble,[0,y+H+.58,0]);
  gable(k,W+.36,D+.36,y+H+.63);
  for(const [x,h] of [[-1.72,.44],[-.35,.40],[1.62,.44]])k.as('clay',()=>k.turn([[0,0],[h*.20,0],[h*.22,h*.05],[h*.42,h*.46],[h*.40,h*.66],[h*.15,h*.84],[h*.14,h*.95],[h*.23,h],[0,h]],x>0?clay:soot,[x,.285,.55+.14*x],[],22));
  jug(k,.62,.285,.95,.26,clay);
}
// A tiled roof with its ridge front to back and a painted gable.
function gable(k,W,D,y,pitch=.30){
  const half=W/2,len=half/Math.cos(pitch),rise=half*Math.tan(pitch);
  for(const e of [-1,1]){const z=e*(D/2-.16),g=new BufferGeometry(),v=e>0?[-half,0,z,half,0,z,0,rise,z]:[half,0,z,-half,0,z,0,rise,z];g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();k.add(g,blue,[0,y,0],[],1,0);
    for(const s of [-1,1]){k.box(len+.05,.11,.2,marble,[s*half/2,y+rise/2+.03,e*(D/2-.04)],[0,0,-s*pitch]);k.box(len+.05,.035,.21,red,[s*half/2,y+rise/2-.045,e*(D/2-.04)],[0,0,-s*pitch])}
    k.turn([[0,0],[.20,0],[.25,.03],[.21,.05],[0,.05]],ochre,[0,y+rise*.42,z+e*.02],[e*Math.PI/2,0,0],24);palmette(k,0,y+rise+.08,e*(D/2-.04),.36);for(const s of [-1,1])palmette(k,s*half,y+.08,e*(D/2-.04),.24)}
  const rows=Math.round(D/.46);
  for(const s of [-1,1]){for(let r=0;r<5;r++)k.box(len/5+.05,.035,D,clay,[s*(len*(r+.5)/5)*Math.cos(pitch),y+rise-(len*(r+.5)/5)*Math.sin(pitch)+.05+.006*(r%2),0],[0,0,-s*(pitch-.02)]);
    for(let i=0;i<=rows;i++){const z=-D/2+D*i/rows;k.rod([0,y+rise+.08,z],[s*half,y+.07,z],.052,clay,7);if(i<rows)palmette(k,s*(half+.01),y+.05,z+D/rows/2,.15,s*Math.PI/2)}}
  k.rod([0,y+rise+.1,-D/2],[0,y+rise+.1,D/2],.085,clay,9);
}

export const gymnasiumTrades={
  apodyterion,skamma,washPlace,krene,
  // The covered track in four lengths, west to east.
  xystosWest(k){stoa(k,{door:4.2,row:0})},
  xystosPicture(k){stoa(k,{row:1})},
  xystosMid(k){stoa(k,{door:-4.4,row:2})},
  xystosEast(k){stoa(k,{end:true,row:3})},
  // The boundary stone, in Attic letters. No stone with these words is known.
  lykeionHoros(k){k.box(.42,1.5,.20,marble,[0,.27,0]);k.box(.37,.035,.15,marble,[0,1.035,0]);k.box(.54,.12,.34,lime,[0,-.02,0]);write(k,'ΗΟΡΟΣΤΟΛΥΚΕΙΟ',[0,.89,.103],{size:.062,columns:5});for(let i=0;i<3;i++)k.ball(.10,lime,[-.28+.27*i,.0,.22],[1.2,.6,.9],[0,i,0],1)},
  // A rail for horses, with a trough hewn from one block and hay in a net of willow.
  tetherRail(k){
    for(let i=0;i<4;i++){const x=-3+2*i;k.rod([x,-.4,0],[x,1.22,0],.07,bark,9,.058);k.turn([[.045,0],[.055,.006],[.045,.012]],bronze,[x+.02,.92,.07],[Math.PI/2,0,0],14)}
    for(const y of [.62,1.12])k.rod([-3.3,y,.01],[3.3,y+.02,-.01],.046,pale,8,.040);
    for(const x of [-2,0,2])k.cord([[x+.05,1.14,.03],[x+.12,.86,.18],[x+.16,.80,.42]],.010,hemp,8,5);
    k.box(1.9,.42,.62,lime,[1.7,.18,-.72]);k.as('water',()=>k.box(1.66,.02,.40,clear,[1.7,.385,-.72]));k.box(1.68,.03,.42,lime.map(v=>v*.6),[1.7,.372,-.72]);
    k.ball(.46,straw,[-1.5,.12,-.75],[1.5,.62,.9],[0,.3,0],3);k.as('leaf',()=>{for(let i=0;i<60;i++){const a=i*2.4,d=.62*Math.sqrt(i/60);k.rod([-1.5+Math.cos(a)*d*1.2,.12+.24*(1-d),-.75+Math.sin(a)*d*.8],[-1.5+Math.cos(a)*(d+.22)*1.2,.10+.2*(1-d),-.75+Math.sin(a)*(d+.18)*.8],.006,straw,3,.003)}});
    k.basket(.2,.22,[.27,.175,.078],[-.1,0,-.62],{fill:[.42,.30,.08],lump:.03});
  },
  // Shade on the turf bank: posts, poles and reed, open to the race.
  bankShade(k){
    for(let i=0;i<4;i++)for(const s of [-1,1]){const x=-3.6+2.4*i;k.rod([x,-1.1,s*1.05],[x+.02*i,s>0?2.72:2.38,s*1.05],.065,bark,9,.052)}
    for(const s of [-1,1])k.rod([-3.95,s>0?2.75:2.41,s*1.05],[3.95,s>0?2.75:2.41,s*1.05],.055,wood,8);
    for(let i=0;i<10;i++)k.rod([-3.8+.844*i,2.36,-1.5],[-3.8+.844*i,2.86,1.5],.030,pale,6);
    k.as('leaf',()=>{for(let i=0;i<54;i++){const x=-3.95+.149*i;k.rod([x,2.39+.012*(i%3),-1.62-.05*(i%4)],[x+k.rng.range(-.05,.05),2.92+.012*(i%3),1.62+.07*(i%5)],.052,i%4?[.36,.28,.14]:[.27,.21,.10],5,.036)}});
    k.box(6.6,.07,.34,pale,[0,.42,-.55]);for(let i=0;i<5;i++)k.box(.09,.9,.28,wood,[-3+1.5*i,-.02,-.55]);
    k.as('cloth',()=>{k.box(.6,.02,.42,cloths[1],[-1.6,.47,-.55]);k.box(.55,.02,.42,cloths[3],[1.1,.47,-.55])});jug(k,2.6,.46,-.55,.24,clay);
  },
  // Drill gear. A post to cut at, bound with rope and scarred at two heights.
  pell(k){
    k.rod([0,-.5,0],[0,1.78,0],.095,pale,12,.082);k.ball(.082,pale,[0,1.78,0],[1,.4,1],[],2);for(const y of [.98,1.36])for(let i=0;i<5;i++)k.turn([[.088,0],[.100,.010],[.088,.020]],hemp,[0,y+.021*i,0],[],14);
    for(let i=0;i<16;i++){const a=(i*2.4)%tau,y=.7+.9*((i*.37)%1);k.box(.012,.02,.10,wood.map(v=>v*.6),[Math.sin(a)*.088,y,Math.cos(a)*.088],[0,a+Math.PI/2,.5])}
    for(let i=0;i<4;i++){const a=i*tau/4+.4;k.ball(.12,lime,[Math.sin(a)*.2,.0,Math.cos(a)*.2],[1.1,.7,1],[0,a,0],1)}
  },
  // An old shield on a cross of timber, the riders' mark for the javelin.
  javelinMark(k){
    k.rod([0,-.5,0],[0,2.05,0],.075,wood,10,.062);k.rod([-.62,1.55,0],[.62,1.58,0],.038,wood,8);for(const s of [-1,1])k.rod([s*.5,-.1,-.7],[0,1.25,-.03],.036,bark,7);
    for(const [part,g] of aspis(.46,'star'))k.as(part==='rim'?'bronze':part==='back'?'wood':'paint',()=>k.add(g,{face:red,rim:bronze,sign:white,back:wood}[part],[0,1.52,.10],[-.05,0,.2],1,.05));
    for(const [x,y,a,b] of [[.12,1.62,.22,.10],[-.2,1.42,-.16,.02],[.05,1.24,.05,.16]]){k.rod([x,y,.16],[x+a,y+b+.18,1.45],.0105,pale,5,.007)}
    k.rod([.9,.0,.6],[1.5,.95,2.0],.0105,pale,5,.007);k.rod([-.9,.0,1.1],[-1.3,1.05,2.1],.0105,pale,5,.007);
  },
  // Spears stood together on their butts, helmets on their crests of rail.
  armsRack(k){
    for(const x of [-1.9,0,1.9]){k.rod([x,-.4,0],[x,1.55,0],.055,wood,8)}for(const y of [.75,1.45])k.rod([-2.05,y,0],[2.05,y,0],.034,pale,7);
    for(let i=0;i<13;i++){const x=-1.72+.287*i;k.rod([x,.02,.30],[x+.02,2.42,-.10],.0135,pale,6);k.as('bronze',()=>{k.turn([[.018,0],[.030,.05],[.011,.22],[0,.25]],bronze,[x+.02,2.42,-.10],[-.16,0,0],8);k.turn([[0,0],[.018,.07],[.015,.10]],bronze,[x,-.04,.31],[-.16,0,0],7)})}
    for(let i=0;i<4;i++){const x=-1.35+.9*i;for(const [part,g] of aspis(.40,['bull','star','dolphin','legs'][i]))k.as(part==='rim'?'bronze':part==='back'?'wood':'paint',()=>k.add(g,{face:[ochre,blue,white,red][i],rim:bronze,sign:i===2?blue:i===0?soot:white,back:wood}[part],[x,.42,.52],[-.22,0,0],1,.05))}
  },
  hermPlinth(k){k.box(.86,.16,.80,lime,[0,.0,0]);k.box(.64,.15,.58,marble,[0,.15,0]);wreath(k,0,.17,.42,.13,1.1);bowl(k,.26,.08,.34,.07)},
  // Figs, bread rings and a jar of watered wine on a trestle, under a cloth.
  figs(k){
    k.box(1.7,.05,.62,pale,[0,.74,0]);for(const s of [-1,1])for(const e of [-1,1])k.rod([s*.72,-.05,e*.24],[s*.66,.73,e*.20],.024,wood,6);k.as('cloth',()=>{k.box(1.74,.012,.66,linen,[0,.772,0]);k.box(1.74,.20,.012,linen,[0,.68,.335]);k.box(1.74,.03,.016,red,[0,.61,.337])});
    k.basket(.19,.12,[.27,.175,.078],[-.55,.78,.02],{fill:[.16,.07,.12],lump:.032});k.basket(.17,.11,[.27,.175,.078],[-.13,.78,.05],{fill:[.42,.26,.09],lump:.045});
    for(let i=0;i<6;i++)k.turn([[.050,0],[.075,.012],[.080,.026],[.066,.040],[.044,.034],[.040,.016],[.050,0]],[.44,.27,.10],[.28+.10*(i%3),.782+.030*(i>2),-.05+.09*(i%2)],[],16);
    jug(k,.68,.78,.02,.26,soot);bowl(k,.62,.78,.2,.07,clay);oilJar(k,1.15,.1,.66);
    k.rod([-.86,0,-.3],[-.86,2.1,-.3],.028,wood,6);k.rod([.86,0,-.3],[.86,2.1,-.3],.028,wood,6);k.rod([-.95,2.1,-.3],[.95,2.1,-.3],.022,wood,6);k.rod([-.86,2.1,-.3],[-.86,1.86,.75],.020,pale,5);k.rod([.86,2.1,-.3],[.86,1.86,.75],.020,pale,5);
    k.as('cloth',()=>{for(let i=0;i<6;i++){const t=(i+.5)/6;k.box(1.9,.012,.20,i%2?linen:[.42,.14,.07],[0,2.10-.24*t-.05*Math.sin(Math.PI*t),-.34+1.12*t],[.21,0,0])}});
  },
  // Leather balls and bags of meal hung from a beam, to strike at.
  oilSkins(k){
    for(const s of [-1,1]){k.rod([s*1.3,-.4,0],[s*1.3,2.45,0],.065,wood,9,.055);for(const e of [-1,1])k.rod([s*1.3,-.05,e*.75],[s*1.3,1.4,0],.035,bark,7)}k.rod([-1.5,2.42,0],[1.5,2.44,0],.055,wood,9);
    for(const [x,h,r] of [[-.7,1.32,.20],[.05,1.05,.26],[.75,1.42,.16]]){k.rod([x,2.42,0],[x,h+r,0],.008,hemp,5);k.ball(r,[.205,.098,.044],[x,h,0],[.86,1.3,.86],[0,x,0],3);k.turn([[r*.3,0],[r*.36,.02],[r*.2,.06]],hemp,[x,h+r*1.16,0],[],14)}
  },
  // What a victor gave: a prize jar on a fluted column, the sash still on it.
  victorColumn(k){
    k.box(.96,.18,.96,lime,[0,.03,0]);k.box(.74,.16,.74,marble,[0,.19,0]);fluted(k,0,0,1.75,.19,marble,.27);k.turn([[.152,0],[.16,.03],[.26,.12],[.27,.15],[0,.15]],marble,[0,1.99,0],[],28);k.box(.60,.10,.60,marble,[0,2.19,0]);
    k.as('clay',()=>coarse(()=>k.add(prizeJar(.62),soot,[0,2.24,0]),.6));k.as('clay',()=>{k.turn([[.176,0],[.180,.13]],clay,[0,2.56,0],[],26)});
    k.cord([[-.17,2.0,.10],[0,1.92,.22],[.17,2.0,.10]],.015,red,10,5);k.cord([[.15,1.98,.12],[.19,1.8,.16],[.17,1.62,.17]],.013,red,8,5);lines(k,.44,.10,[0,.24,.372],.03);
  },
  // Names of victors and of the year's young men, on marble. Too small to read.
  victorStele(k){slab(k,.72,1.55,.16,[0,0],{cols:2,head:'ΝΙΚΑΙ'});palmette(k,0,1.80,0,.34);wreath(k,0,.62,.115,.15)},
  // Benches in the shade, for the grove: a slab of poros on two blocks.
  groveBench(k){k.box(2.3,.14,.50,poros,[0,.40,0]);for(const s of [-1,1])k.box(.30,.52,.42,lime,[s*.78,.08,0]);for(const s of [-1,1])k.box(2.2,.03,.02,lime,[0,.47,s*.2])},
};
export const gymnasiumSolid={apodyterion:[6.5,3.7],skamma:[6.6,5.1],washPlace:[3.3,.95],krene:[2.8,1.95],xystosWest:[7.5,3.2],xystosPicture:[7.5,3.2],xystosMid:[7.5,3.2],xystosEast:[7.5,3.2],
  lykeionHoros:[.27,.17],tetherRail:[3.4,.55],bankShade:[3.9,1.1],pell:[.24,.24],javelinMark:[.65,.4],armsRack:[2.1,.55],victorColumn:[.48,.48],victorStele:[.5,.25],groveBench:[1.15,.25],hermPlinth:[.43,.4],figs:[1.3,.45],oilSkins:[1.5,.75]};
export const gymnasiumReach={apodyterion:330,xystosWest:330,xystosPicture:330,xystosMid:330,xystosEast:330,skamma:230,washPlace:190,krene:280,tetherRail:150,bankShade:230,pell:130,javelinMark:170,armsRack:150,victorColumn:190,victorStele:120,groveBench:120,lykeionHoros:120};
/** Walked into or over: their solid parts are listed in gymnasiumWalls. */
export const gymnasiumOpen=['apodyterion','xystosWest','xystosPicture','xystosMid','xystosEast','skamma','bankShade'];
const stoaWalls=(...backs)=>[...backs.map(([a,b])=>[(a+b)/2,-2.99,(b-a)/2,.21,4]),...backs.map(([a,b])=>[(a+b)/2,-2.51,(b-a)/2-.4,.21,.47]),...[-6,-3,0,3,6].map(x=>[x,2.86,.2,.2,4])];
/** Solid parts of those, in the frame of the piece: [x, z, half width, half depth, height]. */
export const gymnasiumWalls={
  apodyterion:[[0,-3.48,6.5,.22,4],[0,-2.99,5.7,.21,.47],...[-1,1].flatMap(s=>[[s*6.28,-1.98,.22,1.28,4],[s*6.28,2.58,.22,.98,4]]),...[-3.9,-1.3,1.3,3.9].map(x=>[x,3.34,.23,.23,4]),[-1.2,-.2,.45,.25,.8],[3.3,.35,.75,.22,.85],[-5.3,2.42,.55,.3,.9],[5.5,2.35,.3,.3,.85]],
  xystosWest:stoaWalls([-7.5,3.25],[5.15,7.5]),xystosPicture:stoaWalls([-7.5,7.5]),xystosMid:stoaWalls([-7.5,-5.35],[-3.45,7.5]),
  xystosEast:[...stoaWalls([-7.5,7.5]).filter(([x,z])=>x!==6||z<0),[7.29,-.2,.21,3,4]],
  bankShade:[...[-3.6,-1.2,1.2,3.6].flatMap(x=>[[x,1.05,.07,.07,2.4],[x,-1.05,.07,.07,2.4]]),[0,-.55,3.3,.17,.46]],
};
