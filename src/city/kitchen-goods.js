// Household goods where someone would put them down. Pieces come from
// src/sculpt/household.js, fruit, bulbs and herbs from src/plants/table-fruit.js;
// furnish() in home-fittings.js calls the entries below by name. All of one
// room ends up in a single mesh.
//
// kitchenItems({rect,doors,windows}) furnishes a kitchen or storeroom from its
// walls: hearth away from the door, water by it, mill where its bar can swing,
// a table to work at under the light, wine and jars along the cool wall. The
// arrangement is conjectural; Greek kitchens are known from their hearths,
// flues, mills and broken pots (Olynthus VIII, 1938; Agora XII, 1970), and
// from red-figure and terracotta kitchen scenes.
import * as ware from '../sculpt/household.js';
import * as larder from '../plants/table-fruit.js';
const H={...ware,...larder};

// The stations of a kitchen are looked into from half a metre and keep their
// form to 3.4 mm; the same goods standing in a store or a bedroom, to 6.5 mm.
const shapes=new Map();let slack=.0065;
export const thing=(name,...args)=>{const key=name+slack+JSON.stringify(args);let t=shapes.get(key);if(!t){t=H[name](...args).spare(slack,.001);t.tag=name+t.triangles;if(H.canThin())shapes.set(key,t)}return t};
// The same piece for an eye some steps off (room-detail.js), to two centimetres.
const plain=new Map(),far=t=>{let q=plain.get(t);if(!q)plain.set(t,q=Object.assign(new H.Thing(),t).spare(.02,.0002));return q};
const at=(m,name,x=0,y=0,z=0,turn=0,s=1,args=[],rx=0,rz=0)=>{const t=thing(name,...args);return m.things.set(m.light?far(t):t,x,y,z,turn,s,rx,rz)};
const plank=(m,...a)=>m.things.block(...a);
const wood=0x9a7048,old=0x745236,bronze=0xa87a40;
// Whatever hangs on a wall hangs from something.
const peg=(m,x,y,l=.075)=>m.things.rod([[x,y,-.01],[x,y+.006,l*.6],[x,y+.016,l]],q=>.0085+.0025*q,{sides:6,n:3,kind:'wood',tint:old});
const rail=(m,y,w)=>{plank(m,0,y,.012,w,.070,.024,{edge:.005,tint:wood});for(const s of [-1,1])m.things.turn([[.007,0],[.006,.003],[0,.005]],{sides:8,step:1,kind:'iron',tint:0x4a4541,shape:P=>[s*(w/2-.05)+P[0],y-P[2],.024+P[1]]})};
const shelfBoard=(m,y,w,d=.25)=>{plank(m,0,y,d/2,w,.034,d,{edge:.005,tint:wood,div:3});for(const s of [-1,1]){plank(m,s*(w/2-.13),y-.115,.020,.050,.21,.036,{tint:old,grain:'y'});m.things.rod([[s*(w/2-.13),y-.19,.03],[s*(w/2-.13),y-.10,.10],[s*(w/2-.13),y-.022,d*.78]],.017,{sides:8,n:6,tint:old})}};
const stump=(m,x,z,h,r)=>{m.things.turn([[r*1.06,0],[r*1.02,h*.1],[r*.98,h*.5],[r,h-.006],[r*.985,h,1],[r*.6,h],[0,h]],{sides:30,step:2,wobble:.03,kind:'wood',tint:0x6a4a30,shape:P=>[x+P[0],P[1],z+P[2]],dress:(P,a,y,i,n)=>n[1]>.7?{tint:0xa37a4c}:{tint:0x59422f}})};

export const goodsKit={
  // ---- single pieces, under the names the house plans already use
  // Small houses ground on their knees at a saddle quern; the hopper mill on
  // its bench needs the room of a large kitchen (grind, below).
  quern(m){at(m,'saddle');const x=.42,z=.04;at(m,'bowl',x,0,z,.3,1,[{r:.12,h:.075}]);m.things.push(x,0,z);m.things.turn([[.098,.050],[.05,.066],[0,.074]],{step:4,kind:'crust',tint:0xd9ccb0,dress:()=>({meal:.6})});m.things.pop();
    at(m,'basket',-.44,0,.03,.5,1,[{r:.13,h:.16,handles:false,sides:28}]);m.things.push(-.44,.105,.03);m.things.turn([[.142,0],[.10,.024],[0,.045]],{step:4,kind:'grain',tint:0xcfae6c,wobble:.02});m.things.pop()},
  mill(m){at(m,'mill')},
  mortar(m){stump(m,0,0,.36,.17);at(m,'mortar',0,.36,0,.3)},
  hearth(m){at(m,'hearth')},
  brazier(m){at(m,'stove');at(m,'lopas',0,.318,0,.5);at(m,'ladle',.27,.012,.10,.9,1,[],-Math.PI/2)},
  jars(m,r){const k=r()<.5;at(m,'waterJar',-.25,0,0,r()*2-1);at(m,'storeJar',.17,0,-.05,r(),1,[{h:k?.32:.29,glaze:false}]);at(m,'storeJar',.06,0,.27,r()*3,1,[{h:.19,glaze:true}])},
  amphorae(m,r){
    // A low rack holds the pointed jars upright, as in a ship's hold.
    for(const z of [-.075,.125])plank(m,0,.150,z,1.06,.05,.034,{tint:old});for(const x of [-.50,-.165,.165,.50]){plank(m,x,.070,.025,.040,.14,.24,{tint:old,grain:'z',edge:0})}
    [['XA',0],['KP',1],['AD',0]].forEach(([mark,type],i)=>{const x=(i-1)*.335;at(m,'wineJar',x,.012,.025+.01*Math.sin(i*4),(r()-.5)*.7,.98+.05*r(),[{mark,type}],(r()-.5)*.05,(r()-.5)*.05)})},
  basket(m,r){at(m,'wool',0,0,0,r()*6);at(m,'spindle',.27,0,.10,r()*3)},
  shelf(m,r){shelfBoard(m,1.32,1.34);
    at(m,'jug',-.55,1.337,.12,.5);r();at(m,'bowl',-.02,1.337,.125,0,1,[{r:.075,h:.045,glaze:true}]);
    at(m,'storeJar',.22,1.337,.125,.4,1,[{h:.19,glaze:true}]);at(m,'lampLit',.40,1.337,.14,.6);at(m,'jug',.55,1.337,.12,-.6,.92,[{h:.17,glaze:false}]);
    peg(m,-.30,1.03);at(m,'strainer',-.30,.94,.05,0,1,[],Math.PI/2)},
  vessels(m){rail(m,1.66,1.20);for(let i=0;i<5;i++)peg(m,-.48+i*.24,1.655);
    at(m,'pan',-.48,1.645,.020);at(m,'ladle',-.24,1.655,.045);at(m,'pan',.0,1.645,.020,0,.86);at(m,'ladle',.24,1.655,.045,0,1,[{holes:true,r:.046,l:.33}]);at(m,'garlicBraid',.48,1.65,.018,0,1,[{kind:'onion',l:.46}])},
  firewood(m){at(m,'firewood');at(m,'broom',.66,.03,-.06,.4,1,[],-.09,.04)},
  hangbasket(m){m.things.rod([[0,3.10,0],[.004,2.6,0],[0,2.20,0]],.0045,{sides:6,n:5,kind:'fibre',tint:0xb99a68});for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;m.things.rod([[0,2.21,0],[Math.sin(a)*.10,2.02,Math.cos(a)*.10],[Math.sin(a)*.172,1.835,Math.cos(a)*.172]],.0032,{sides:5,n:5,kind:'fibre',tint:0xb99a68})}
    at(m,'basket',0,1.69,0,0,1,[{r:.155,h:.15,handles:false,sides:28}]);},
  // Horse and doll are carved pieces (small-places.js); knucklebones, a rattle and a top lie about them.
  toys(m){at(m,'toys',0,0,0,0,1,[{horse:false}]);m.things.turn([[0,0],[.006,.004],[.035,.050],[.040,.070],[.012,.085,1],[.008,.110],[0,.112]],{sides:22,kind:'wood',tint:0xb98f5e,shape:P=>[.34+P[0],P[1],.12+P[2]],dress:(P,a,y)=>y>.40&&y<.66?{tint:0x8e2f22}:{}})},
  weights(m){at(m,'weights',-.08);at(m,'weights',.30,0,.10,1,1,[4])},
  lampstand(m){at(m,'lampOnStand',0,0,0,0,1,[{h:1}])},
  table(m,r){at(m,'table3',0,0,0,0,1,[{w:.78,d:.45,h:.50}]);at(m,'cup',-.24,.50,.07,.5);at(m,'cheese',.02,.50,-.07,.4);at(m,'loaf',.21,.50,.04,r()*3,.82);at(m,'jug',-.20,.50,-.12,2.6,.95)},
  counter(m){at(m,'bench',0,0,0,0,1,[{w:1.66,h:.90,d:.62}]);const y=.90;
    // A balance on its post, pans on three cords, weights of bronze.
    const b={kind:'bronze',tint:bronze};m.things.turn([[.07,y],[.072,y+.006,1],[.030,y+.018],[.010,y+.035],[.0085,y+.36],[.013,y+.37],[0,y+.385]],{sides:24,...b,shape:P=>[P[0]+.42,P[1],P[2]]});m.things.rod([[.20,y+.345,0],[.42,y+.362,0],[.64,y+.345,0]],q=>.0055-.0025*Math.abs(2*q-1),{sides:8,n:10,...b});
    for(const s of [-1,1]){const x=.42+s*.215;m.things.turn([[0,y+.075],[.055,y+.080],[.078,y+.095],[.080,y+.097,1]],{inner:[[.054,y+.084],[0,y+.079]],sides:28,...b,shape:P=>[P[0]+x,P[1],P[2]]});for(let k=0;k<3;k++){const a=k*2.094+.4;m.things.rod([[x,y+.345,0],[x+Math.sin(a)*.077,y+.097,Math.cos(a)*.077]],.0013,{sides:4,n:2,kind:'fibre',tint:0xb99a68})}}
    for(let i=0;i<4;i++){const q=.027-.004*i,x=.0+i*.066;plank(m,x,y+q*.55,.19,q*2,q*1.1,q*2,{edge:.003,kind:'bronze',tint:bronze})}
    at(m,'figs',-.52,y,.04,.4);at(m,'olives',-.24,y,.14,0,1);at(m,'jug',-.14,y,-.14,.7,1.1);at(m,'produce',-.62,y,-.14,0,.62)},

  // ---- stations of a kitchen, backs against the wall (z = 0)
  // Hearth with its pots, pans above it, wood and a jug of oil in reach.
  cook(m){at(m,'hearth',-.10,0,.60);m.things.push(0,.02,0);goodsKit.vessels(m);m.things.pop();at(m,'jug',.52,0,.42,-.4,1.1,[{glaze:false,h:.2}]);at(m,'firewood',.90,0,.24,.0,1,[{w:.50,rows:4}])},
  bake(m){at(m,'stove',-.42,0,.36,.2);at(m,'lopas',-.42,.318,.36,.9,1,[{fill:0x9a6a34,lid:false}]);at(m,'cookLid',-.76,.045,.10,1,1,[.12],-1.2);at(m,'bellOven',.12,0,.36,.3);at(m,'grill',.66,0,.40,.08);at(m,'peel',.98,0,.05)},
  grind(m){at(m,'mill',0,0,.52);at(m,'basket',-.86,0,.26,.5,1,[{r:.18,h:.24}]);m.things.push(-.86,.13,.26);m.things.turn([[.205,.0],[.16,.030],[0,.062]],{sides:30,step:4,kind:'grain',tint:0xcfae6c,wobble:.02});m.things.pop();at(m,'broom',1.02,.02,.05,.3,1,[],-.07)},
  pound(m){stump(m,0,.30,.40,.18);at(m,'mortar',0,.40,.30,.35)},
  work(m){const w=1.5,y=.74;at(m,'bench',0,0,.33,0,1,[{w,h:y,d:.56,shelf:true}]);
    // Dough on a floured board, bread just come out, onions half cut.
    plank(m,-.34,y+.011,.36,.46,.022,.32,{tint:0xb08a58,edge:.005,div:6,dress:(P,N)=>({meal:N[1]>.5?Math.max(0,.86-Math.hypot(P[0]/.23,P[2]/.17)*.55):.1})});
    m.things.push(-.38,y+.022,.36);m.things.turn([[0,0],[.075,.002],[.095,.030],[.078,.058],[.04,.070],[0,.072]],{sides:34,step:4,kind:'dough',tint:0xead9b4,wobble:.02,shape:P=>[P[0],P[1]-.008*Math.max(0,Math.sin(P[0]*70)*Math.cos(P[2]*60)),P[2]],dress:()=>({meal:.40})});m.things.pop();
    at(m,'bowl',-.62,y,.20,0,1,[{r:.085,h:.055}]);m.things.push(-.62,y,.20);m.things.turn([[.070,.036],[.04,.048],[0,.054]],{sides:22,kind:'crust',tint:0xd9ccb0,dress:()=>({meal:.6})});m.things.pop();
    slack=.0065;at(m,'loaf',.10,y,.20,.4);slack=.0034;at(m,'loaf',.27,y,.17,1.7,.92,[{cuts:8}]);at(m,'ringLoaf',.17,y+.058,.20,.3,.95,[],.10);
    at(m,'cheese',.14,y,.45,.2);at(m,'knife',.30,y+.021,.47,.5,1,[],Math.PI/2);at(m,'olives',.44,y,.40);at(m,'eggs',.60,y,.24,.4);
    rail(m,1.62,.95);for(const x of [-.36,-.02,.32])peg(m,x,1.615);
    at(m,'strainer',-.36,1.50,.05,0,1,[],Math.PI/2);at(m,'herbs',-.02,1.60,.075,.4);at(m,'garlicBraid',.32,1.61,.016,0,.95);
    at(m,'onions',-.40,.225,.33,.5);at(m,'waterJar',.36,.225,.33,2,.72)},
  water(m){at(m,'waterJar',-.32,0,.30,.2);at(m,'waterJar',.08,0,.26,-.9,.93);at(m,'bowl',.45,0,.32,0,1,[{r:.20,h:.11,sides:48}]);
    m.things.push(.45,0,.32);m.things.turn([[.166,.069],[.10,.070],[0,.070]],{sides:32,step:2,kind:'glaze',tint:0x1b1a14,wobble:0,dress:()=>({wet:1})});m.things.pop();at(m,'sponge',.60,.108,.40,0,.9);
    // Two cloths on a line above the jars, where they may drip.
    m.things.rod([[-.66,1.985,.0],[-.655,1.98,.20]],.011,{sides:7,n:2,kind:'wood',tint:old});m.things.rod([[.66,1.985,.0],[.655,1.98,.20]],.011,{sides:7,n:2,kind:'wood',tint:old});
    m.things.rod([[-.655,1.975,.175],[-.2,1.935,.175],[.25,1.935,.175],[.655,1.975,.175]],.0034,{sides:5,n:14,kind:'fibre',tint:0xb99a68});
    at(m,'washing',-.29,1.944,.175,0,1,[{w:.54,l:.66,band:0x8a2f25}]);at(m,'washing',.31,1.944,.175,0,1,[{w:.40,l:.48,tint:0xc9b48a,seed:4}]);
  },
  wine(m,r){m.things.push(0,0,.16);goodsKit.amphorae(m,r);m.things.pop();at(m,'jug',.72,0,.24,.8,1.15)},
  larder(m){shelfBoard(m,1.36,1.40,.27);
    at(m,'storeJar',-.54,1.377,.135,.3,1,[{h:.21,cloth:0xa9553c}]);at(m,'storeJar',-.32,1.377,.135,2,1,[{h:.19,glaze:false,cloth:0xc9b48a}]);for(let i=0;i<2;i++)at(m,'bowl',.09,1.377+i*.026,.13,i,1-.03*i,[{r:.085,h:.045}]);at(m,'cup',.27,1.377,.14,.6);at(m,'lampLit',.58,1.377,.15,-.5);
    for(const x of [.0,.45])peg(m,x,1.06);at(m,'driedFish',0,1.03,.03);at(m,'herbs',.45,1.04,.07,1,.85,[{pick:1,seed:12}]);
    at(m,'storeJar',-.45,0,.27,.4,1,[{h:.36}]);at(m,'storeJar',-.06,0,.25,1.4,1,[{h:.31,cloth:0xa9553c}]);at(m,'chytra',.50,0,.27,2.6,1,[{h:.23}])},
  // The table where the household eats, and what it sits on.
  meal(m){at(m,'table3',0,0,0,0,1,[{w:.86,d:.48,h:.50}]);at(m,'fruitBowl',.20,.50,.01);at(m,'cup',-.10,.50,.13,.5);at(m,'cup',-.32,.50,-.10,2);at(m,'jug',-.12,.50,-.13,-1);at(m,'barleyCake',-.27,.50,.09,1);at(m,'barleyCake',-.255,.519,.085,2,.95);
    at(m,'foldStool',.12,0,-.66,.1);at(m,'stool4',-.86,0,-.05,1.5)},
  // Wool work between two meals: a chair, a mat, the basket, the spindle laid
  // down, and a tablet with the day's account (conjectural).
  spin(m){at(m,'rushMat');at(m,'chair',.02,0,-.72,-.12);slack=.0065;at(m,'wool',-.38,.008,-.08,.6);slack=.0034;at(m,'spindle',-.02,.012,.12,.5);at(m,'tablet',.34,.010,.10,-.4)},
};
// Its lid is .552 above the floor: vases and images are placed on it by that height.
goodsKit.chest=(m,r)=>{at(m,'chest',0,0,0,0,1,[{h:.531}])};
goodsKit.stool=(m,r)=>{const q=r();at(m,q<.4?'chair':q<.7?'foldStool':'stool4')};
// Stations reach this far from the wall. Their own origin is the middle of that
// depth, so that a walker meets the bench and not the plaster behind it.
const deep={cook:1.06,bake:.62,grind:.90,pound:.50,work:.62,water:.54,wine:.40,larder:.44};
for(const [name,d] of Object.entries(deep)){const draw=goodsKit[name];goodsKit[name]=(m,r,o)=>{m.things.push(0,0,-d/2);slack=.0034;draw(m,r,o);slack=.0065;m.things.pop()}}
for(const name of ['meal','hangbasket','spin','shelf']){const draw=goodsKit[name];goodsKit[name]=(m,r,o)=>{slack=.0034;draw(m,r,o);slack=.0065}}
// Half sizes for walkers.
export const goodsSize={mill:[.62,.33],cook:[1.08,.53],bake:[.98,.31],grind:[.95,.45],pound:[.20,.25],work:[.76,.31],water:[.62,.27],wine:[.56,.20],larder:[.68,.22],meal:[.42,.25],spin:[.26,.26]};

// What stands where, by wall. rect is the clear floor inside the plaster;
// doors [{at:[x,z],w,into}] lie on its edge, `into` when the leaf swings in.
const stations=[ // name, run of wall, depth, liking
  ['cook',2.32,'far'],['work',1.55,'light'],['grind',2.05,'long'],['water',1.35,'near'],['larder',1.45,'any'],['bake',2.05,'far'],['wine',1.32,'any'],['pound',.46,'any'],['firewood',1.35,'any'],
];
export function kitchenItems({rect:[x0,z0,x1,z1],doors=[],windows=[],skip=[],centre=true}){
  const w=x1-x0,d=z1-z0,out=[],free=[];
  const sides=[{a:[x0,z0],u:[1,0],n:[0,1],l:w},{a:[x1,z1],u:[-1,0],n:[0,-1],l:w},{a:[x0,z1],u:[0,-1],n:[1,0],l:d},{a:[x1,z0],u:[0,1],n:[-1,0],l:d}];
  const main=doors.find(q=>q.into)??doors[0],far=(s,t)=>main?Math.hypot(s.a[0]+s.u[0]*t-main.at[0],s.a[1]+s.u[1]*t-main.at[1]):0;
  for(const s of sides){
    // Corners belong to the long walls; a leaf needs its swing.
    const corner=(s.l===w&&s.u[0])?.06:.98;let runs=[[corner,s.l-corner]];
    for(const q of doors){const t=(q.at[0]-s.a[0])*s.u[0]+(q.at[1]-s.a[1])*s.u[1],o=Math.abs((q.at[0]-s.a[0])*s.n[0]+(q.at[1]-s.a[1])*s.n[1]);const near=o<.4?q.w/2+(q.into?.42:.20):0;
      if(near)runs=runs.flatMap(([a,b])=>[[a,Math.min(b,t-near)],[Math.max(a,t+near),b]]).filter(([a,b])=>b-a>.4);
    }
    for(const [a,b] of runs)free.push({s,a,b});
  }
  const light=(s,t)=>windows.length?-Math.min(...windows.map(q=>Math.hypot(s.a[0]+s.u[0]*t-q[0],s.a[1]+s.u[1]*t-q[1]))):far(s,t);
  for(const [name,need,liking] of stations){
    if(skip.includes(name))continue;let best,score=-1e9;
    for(const f of free){if(f.b-f.a<need)continue;for(const end of [0,1]){const t=end?f.b-need/2:f.a+need/2,v=liking==='far'?far(f.s,t):liking==='near'?-far(f.s,t):liking==='light'?light(f.s,t):liking==='long'?(f.b-f.a)*.3:-(f.b-f.a)*.2;if(v>score){score=v;best=[f,end,t]}}}
    if(!best)continue;const [f,end,t]=best;if(end)f.b-=need+.08;else f.a+=need+.08;
    const {a,u,n}=f.s,o=(deep[name]??.48)/2;out.push([name,a[0]+u[0]*t+n[0]*o,a[1]+u[1]*t+n[1]*o,Math.atan2(n[0],n[1])]);
  }
  if(centre&&w>3.6&&d>3.6)out.push(['meal',(x0+x1)/2+.1,(z0+z1)/2+.05,.12]);
  // The free quarter of a large floor, clear of every way through it.
  if(centre&&w>5&&d>5){let best,room=1.45;for(const x of [x0+w*.27,x1-w*.28])for(const z of [z0+d*.30,z1-d*.27]){const q=Math.min(...doors.map(o=>Math.hypot(o.at[0]-x,o.at[1]-z)),...out.filter(o=>o[0]==='cook'||o[0]==='meal'||o[0]==='grind').map(o=>Math.hypot(o[1]-x,o[2]-z)+.15));if(q>room){room=q;best=[x,z]}}
    if(best)out.push(['spin',...best,Math.atan2((x0+x1)/2-best[0],(z0+z1)/2-best[1])])}
  if(w>3&&d>3)out.push(['hangbasket',x0+w*.30,z0+d*.36,.3]);
  return out;
}
