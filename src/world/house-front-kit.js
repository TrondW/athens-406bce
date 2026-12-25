// Things kept, dried, mended and hung along a house wall in late summer.
// The kinds are attested on vases, in the Attic Stelai lists or in Agora
// finds, or are plain necessities. Which house has which is invented.
//
// Shapes are in metres. The wall is the plane z = 0, +z points to the street.
// A standing thing has its foot at y = 0. A hung thing has its peg at y = 0.
import {CylinderGeometry,PlaneGeometry,SphereGeometry,TorusGeometry} from 'three';
import {kit} from './small-kit.js';
import {stackWood} from './trade-parts.js';
import {outline} from '../sculpt/wares.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],willow=[.27,.175,.078],rush=[.20,.175,.075],
  clay=[.46,.20,.093],buff=[.52,.37,.21],soot=[.024,.021,.019],hemp=[.41,.31,.17],hide=[.205,.098,.044],
  lime=[.72,.70,.65],iron=[.055,.05,.047],bronze=[.30,.19,.07],linen=[.50,.43,.31],garlic=[.68,.60,.50],
  onion=[.33,.125,.045],straw=[.52,.39,.17],green=[.14,.17,.06],grey=[.17,.18,.10],fig=[.085,.035,.065],
  grape=[.15,.03,.055],red=[.36,.075,.045],blue=[.07,.13,.22],ochre=[.52,.30,.075],brick=[.38,.27,.165],
  water=[.05,.07,.07],stone=[.45,.42,.36],earth=[.27,.19,.115];
const cloths=[linen,red,blue,ochre,lime,[.23,.25,.13],[.27,.085,.13]];

// ---------------------------------------------------------------- shared shapes
// A thrown body has no corners between the points it is drawn from.
const thrown=points=>outline(points,2).flatMap((run,i)=>i?run.slice(1):run);
function jar(k,x,z,h,c=clay,y=0,rot=[0,0,0]){
  k.turn(thrown([[0,0],[h*.14,0,1],[h*.2,h*.12],[h*.31,h*.42],[h*.33,h*.58],[h*.27,h*.76],[h*.14,h*.86],[h*.13,h*.92],[h*.19,h,1],[h*.165,h,1],[h*.11,h*.92],[0,h*.86]]),c,[x,y,z],rot,24);
}
// A stuffed seat: full in the middle, thin at the seam, with a dent where somebody sat.
function cushion(k,w,h,d,colour,at){
  const g=new SphereGeometry(1,28,14),p=g.attributes.position,e=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=e(x,.42),v=e(z,.42);p.setXYZ(i,u*w/2,h*(.42+.58*y*(y>0?1-.30*Math.exp(-((u*u+v*v)*4)):.72))+.004*Math.sin(9*u+5*v)*y,v*d/2)}
  g.computeVertexNormals();k.add(g,colour,at,[],1,.03,.02);
}
// A transport jar on its toe, leaning back.
function amphora(k,x,z,c=buff,lean=-.2,roll=0){
  const h=.72,at=[x,.01,z],r=[lean,0,roll];
  k.turn(thrown([[0,0],[.028,.01],[.035,.05],[.085,.12],[.152,.32],[.165,.42],[.13,.50],[.055,.56],[.048,.67],[.062,.70],[.058,h,1],[.04,.70],[0,.66]]),c,at,r,22);
  const tip=(u,v)=>[x+u*Math.cos(roll)-v*Math.sin(roll),.01+(v*Math.cos(roll)+u*Math.sin(roll))*Math.cos(lean),z+v*Math.sin(lean)];
  for(const s of [-1,1])k.cord([tip(s*.05,.67),tip(s*.115,.655),tip(s*.125,.59),tip(s*.125,.505)],.0125,c,8,6);
}
function bowl(k,x,y,z,r,c){k.turn([[0,0],[r*.4,0],[r*.44,.012],[r*.9,r*.42],[r,r*.5],[r*.93,r*.5],[r*.4,r*.13],[0,r*.1]],c,[x,y,z],[],16)}
// Cloth with folds that deepen towards the hem, woven in one or more bands.
function cloth(k,w,h,at,colour,{fold=.028,n=5,band,rot=[0,0,0],swell=0}={}){
  const strips=band?[[0,.80,colour],[.80,.90,band],[.90,1,colour]]:[[0,1,colour]],p0=k.rng.range(0,6);
  for(const [a,b,c] of strips){
    const g=new PlaneGeometry(w,h*(b-a),18,Math.max(2,Math.round(10*(b-a)))),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)/w,v=a+(b-a)*(.5-p.getY(i)/(h*(b-a)));
      p.setXYZ(i,p.getX(i)*(1-.10*v)+.012*Math.sin(5*v+p0),-v*h-.02*Math.cos(2*Math.PI*u)*v,fold*(.25+v)*Math.sin(n*Math.PI*2*u+p0+.9*v)+swell*Math.sin(Math.PI*v));
    }
    g.computeVertexNormals();k.add(g,c,at,rot,1,.05);
  }
}
function sack(k,x,z,s,full=buff,yaw=0){
  const c=[.33,.255,.155];
  k.turn([[0,0],[.19*s,.008],[.235*s,.08*s],[.232*s,.26*s],[.20*s,.42*s],[.17*s,.47*s],[.185*s,.50*s],[.155*s,.495*s],[.14*s,.45*s]],c,[x,0,z],[0,yaw,k.rng.range(-.05,.05)],12);
  k.ball(.155*s,full,[x,.44*s,z],[1,.36,1],undefined,2);
}
function plankTable(k,w,d,h){
  for(let i=0;i<3;i++)k.box(w,.032,d/3-.006,pale,[0,h,d*(i+.5)/3+.06]);
  for(const x of [-w/2+.09,w/2-.09])for(const z of [.12,d])k.rod([x,h-.02,z],[x*1.05,0,z+.01],.024,wood,6,.019);
  for(const x of [-w/2+.09,w/2-.09])k.box(.05,.05,d-.05,wood,[x,h-.04,d/2+.06]);
}
function stool(k,x,z,h=.38,seat=rush){
  for(const a of [-1,1])for(const b of [-1,1])k.rod([x+a*.15,h,z+b*.12],[x+a*.19,0,z+b*.155],.017,wood,6);
  for(const b of [-1,1]){k.rod([x-.17,h,z+b*.125],[x+.17,h,z+b*.125],.018,wood,6);k.rod([x-.17,.13,z+b*.145],[x+.17,.13,z+b*.145],.010,wood,5)}
  for(let i=0;i<9;i++)k.rod([x-.145+.036*i,h+.012,z-.13],[x-.145+.036*i,h+.012,z+.13],.0165,seat,5);
}
function leaves(k,x,y,z,r,c,n=20){
  for(let i=0;i<n;i++){const a=i*2.4,d=r*Math.sqrt(i/n);k.ball(r*.30,c,[x+Math.cos(a)*d,y+k.rng.range(0,r*.9),z+Math.sin(a)*d*.9],[1.1,.35,.7],[k.rng.range(-.8,.8),a,k.rng.range(-.8,.8)],0)}
}

// ---------------------------------------------------------------- on the ground
// [half width along the wall, depth into the street, trades that keep it, model]
export const standing={
  jars:[.78,.62,'any wine potter',k=>{
    amphora(k,-.56,.20);amphora(k,-.24,.17,clay,-.17,.04);amphora(k,.06,.19,buff,-.2,-.05);
    jar(k,.47,.27,.56,clay);k.turn([[0,0],[.10,0],[.115,.012],[.02,.03],[.018,.05],[0,.055]],clay,[.47,.56,.27],[],14);
    jar(k,-.36,.48,.27,soot);
  }],
  pithos:[.62,.78,'any farm wine',k=>{
    k.turn([[0,0],[.17,0],[.28,.16],[.37,.46],[.375,.64],[.31,.84],[.21,.94],[.205,.97],[.275,1.0],[.275,1.05],[.215,1.06],[.18,.96],[0,.90]],clay,[-.12,0,.42],[],26);
    for(const y of [.40,.60,.78])k.add(new TorusGeometry(y>.7?.338:.379,.011,6,30),clay,[-.12,y,.42],[Math.PI/2,0,0]);
    k.add(new CylinderGeometry(.255,.255,.045,20),pale,[-.10,1.075,.42],[.03,0,.02]);k.box(.05,.05,.34,wood,[-.10,1.12,.42],[0,.4,0]);
    k.turn([[0,0],[.045,0],[.07,.07],[.062,.12],[.03,.15],[.038,.18]],soot,[.02,1.10,.34],[],12);jar(k,.42,.30,.40,buff);
  }],
  bench:[.86,.52,'any',k=>{
    k.box(1.62,.10,.40,stone,[0,.40,.24]);for(const x of [-.58,.58])k.box(.20,.36,.32,stone,[x,.18,.24]);
    const c=cloths[k.rng.int(0,6)];
    cushion(k,.64,.085,.38,c,[-.38,.446,.24]);cloth(k,.50,.19,[-.38,.49,.435],c,{band:lime,fold:.014,n:3});
    jar(k,.30,.20,.25,soot,.45);bowl(k,.52,.45,.26,.075,soot);bowl(k,.66,.45,.17,.07,clay);
  }],
  timberBench:[.80,.46,'any wood',k=>{
    k.box(1.5,.055,.33,pale,[0,.42,.22]);for(const x of [-.56,.56])for(const z of [.10,.34])k.rod([x,.41,z],[x*1.09,0,z+(z>.2?.05:-.04)],.025,wood,6);
    k.basket(.13,.13,rush,[.42,.45,.21],{fill:cloths[k.rng.int(1,6)],lump:.035});k.box(.24,.035,.2,cloths[k.rng.int(0,6)],[-.40,.465,.22],[0,.2,0]);
  }],
  // Figs and raisins put out on reed trays. This is their season.
  drying:[.92,.80,'any farm',k=>{
    for(const [x,c,n] of [[-.45,fig,80],[.45,grape,130]]){
      for(let i=0;i<22;i++)k.rod([x-.40+.038*i,.34,.10],[x-.40+.038*i,.27,.74],.011,rush,4);
      for(const z of [.14,.42,.70])k.rod([x-.43,.355-.11*z,z],[x+.43,.355-.11*z,z],.013,willow,5);
      for(const e of [-1,1]){k.rod([x+e*.36,.33,.13],[x+e*.36,0,.13],.022,bark,6);k.rod([x+e*.36,.25,.71],[x+e*.36,0,.71],.022,bark,6)}
      for(let i=0;i<n;i++){const z=k.rng.range(.13,.71);k.ball(c===fig?.021:.0125,c,[x+k.rng.range(-.36,.36),.375-.11*z,z],[1,.55,1],[0,i,0],0)}
    }
  }],
  // An upright loom with a cloth begun, clay weights on the warp.
  loom:[.78,.66,'weaver',k=>{
    for(const s of [-1,1]){k.rod([s*.66,0,.42],[s*.66,1.78,.10],.032,wood,8);k.box(.10,.09,.12,wood,[s*.66,1.76,.13])}
    k.rod([-.74,1.80,.13],[.74,1.80,.13],.034,pale,10);k.rod([-.66,.62,.33],[.66,.62,.33],.020,wood,7);k.rod([-.70,1.08,.33],[.70,1.08,.33],.014,pale,6);
    const c=cloths[k.rng.int(1,3)];
    for(let i=0;i<8;i++)k.box(1.12,.066,.012,i%4===2?ochre:i%4===3?c:linen,[0,1.75-.066*i,.135+.0115*i],[-.18,0,0],1,.04);
    for(let i=0;i<28;i++){const x=-.55+.0407*i;k.rod([x,1.25,.225],[x+k.rng.range(-.006,.006),.34,.30+.05*(i%2)],.0028,lime,3)}
    for(let i=0;i<14;i++)for(const f of [0,1])k.turn([[0,0],[.032,0],[.030,.012],[.014,.075],[0,.078]],clay,[-.53+.082*i,.265+.012*(i%3),.30+.05*f],[],7);
    k.basket(.15,.17,willow,[.50,0,.55],{fill:c,lump:.045});
  }],
  wool:[.74,.62,'weaver',k=>{
    stool(k,-.38,.32);k.basket(.19,.30,willow,[.12,0,.32],{flare:.34,fill:lime,lump:.06});k.basket(.14,.15,rush,[.50,0,.26],{fill:cloths[k.rng.int(1,6)],lump:.042});
    k.rod([-.48,.40,.30],[-.24,.41,.38],.006,pale,5);k.add(new CylinderGeometry(.022,.022,.016,10),clay,[-.26,.41,.375],[0,0,1.4]);k.ball(.032,lime,[-.36,.405,.345],[1.5,.9,.9]);
  }],
  washing:[.82,.70,'any weaver fuller',k=>{
    k.turn([[0,0],[.27,0],[.34,.24],[.37,.27],[.33,.27],[.27,.05],[0,.05]],clay,[-.32,0,.40],[],24);k.add(new CylinderGeometry(.312,.312,.008,22),water,[-.32,.205,.40]);
    for(let i=0;i<5;i++)k.ball(.09,i%2?lime:linen,[-.32+.13*Math.cos(i*1.3),.21,.40+.13*Math.sin(i*1.3)],[1.3,.45,.9],[0,i,0],1);
    k.box(.60,.09,.34,stone,[.42,.05,.34],[0,.08,0]);for(let i=0;i<4;i++)k.ball(.085,[lime,linen,blue,lime][i],[.25+.12*i,.125,.34+.02*(i%2)],[.8,.55,1.6],[0,.3*i,0],1);
    jar(k,.66,.16,.45,buff);
  }],
  woodPile:[.84,.50,'any baker smith',k=>{
    stackWood(k,[0,0,.25],{wide:1.56,high:.62,long:.40,tones:{bark,wood,pale}});
  }],
  sacks:[.66,.60,'any farm baker',k=>{sack(k,-.40,.28,1,buff,.3);sack(k,.02,.26,.92,[.42,.33,.16],1);sack(k,.38,.32,.78,green,2);k.turn([[0,0],[.085,0],[.09,.13],[.078,.13],[.07,.02]],pale,[.03,.45,.26],[.2,0,.3],12)}],
  mill:[.62,.62,'baker farm any',k=>{
    k.box(.78,.36,.46,stone,[-.12,.18,.32],[0,.03,0]);k.box(.56,.075,.36,[.17,.155,.14],[-.12,.40,.32]);k.box(.42,.075,.30,[.14,.13,.12],[-.12,.475,.31],[0,.06,0]);
    k.box(.26,.012,.05,soot,[-.12,.516,.31]);k.rod([-.12,.525,.10],[-.12,.525,.62],.018,pale,7);
    for(let i=0;i<40;i++)k.ball(.007,ochre,[-.12+k.rng.range(-.36,.36),.366,.32+k.rng.range(-.2,.2)],[1.6,.8,1],[0,i,0],0);
    k.basket(.13,.12,rush,[.44,0,.30],{fill:ochre,lump:.03});
  }],
  tools:[.52,.42,'any farm builder',k=>{
    const t=(x,top)=>{k.rod([x,.02,.36],[x*.9,top,.035],.0155,pale,7)};
    t(-.38,1.36);k.box(.17,.030,.11,iron,[-.38,.06,.385],[.5,0,0]);
    t(-.12,1.52);k.rod([-.12,.06,.355],[-.02,.03,.44],.017,iron,6,.004);k.rod([-.12,.06,.355],[-.22,.07,.30],.017,iron,6,.010);
    t(.13,1.42);for(const s of [-1,0,1])k.rod([.13,.20,.32],[.13+s*.075,.02,.375],.009,wood,5,.005);
    t(.36,1.28);k.box(.135,.20,.014,iron,[.36,.10,.350],[-.24,0,0]);
  }],
  ladder:[.40,.62,'any builder',k=>{
    for(const s of [-1,1])k.rod([s*.21,0,.58],[s*.17,2.75,.05],.027,pale,7);for(let i=0;i<8;i++){const t=(i+.7)/8.4;k.rod([-.23+.03*t,2.75*t,.58-.53*t],[.23-.03*t,2.75*t,.58-.53*t],.016,wood,6)}
  }],
  // A wall under repair: bricks, lime in a trough, sieve and floats.
  bricks:[.92,.72,'builder',k=>{
    for(let r=0;r<5;r++)for(let i=0;i<3-(r>3);i++)k.box(.42,.092,.42,brick,[-.62+.435*i+.02*(r%2),.047+.096*r,.27+k.rng.range(-.012,.012)],[0,k.rng.range(-.025,.025),0],1,.12);
    for(const [w,h,d,x,y,z] of [[.62,.06,.36,.50,.05,.45],[.62,.13,.03,.50,.11,.28],[.62,.13,.03,.50,.11,.62],[.03,.13,.36,.20,.11,.45],[.03,.13,.36,.80,.11,.45]])k.box(w,h,d,wood,[x,y,z]);
    k.ball(.25,lime,[.50,.10,.45],[1.05,.32,.60],undefined,2);k.rod([.62,.16,.45],[.84,.62,.12],.013,pale,6);k.box(.13,.012,.10,iron,[.60,.15,.47],[.3,.4,0]);
    k.turn([[0,0],[.10,.0],[.125,.17],[.115,.17],[.09,.02]],clay,[.14,0,.60],[],14);
  }],
  tiles:[.74,.58,'builder any',k=>{
    for(let i=0;i<9;i++)k.box(.52,.022,.66,clay,[-.34+.045*i*.6,.34+.0,.12+.026*i],[-1.36,0,0],1,.13);
    for(let i=0;i<5;i++)for(let r=0;r<=i%3;r++)k.add(new CylinderGeometry(.085,.095,.58,10,1,true,0,Math.PI),clay,[.34+.02*r,.06+.05*r,.14+.10*i-.05*(i%3)],[0,0,Math.PI/2],1,.12);
  }],
  marbleWork:[.86,.80,'mason',k=>{
    k.box(.72,.30,.42,lime,[-.28,.24,.40],[0,.06,0]);for(const x of [-.5,-.06])k.box(.10,.09,.5,wood,[x,.045,.40]);
    k.box(.40,.86,.11,[.66,.63,.57],[.50,.43,.15],[-.10,0,0]);k.box(.46,.09,.14,[.66,.63,.57],[.50,.88,.10],[-.10,0,0]);
    k.box(.26,.36,.012,[.56,.53,.47],[.50,.54,.205],[-.10,0,0]);
    for(let i=0;i<4;i++)k.rod([-.46+.09*i,.398,.33],[-.42+.09*i,.398,.50],.008,iron,6,.005);k.add(new CylinderGeometry(.048,.055,.11,10),wood,[-.02,.44,.42],[Math.PI/2,.5,0]);k.rod([-.02,.44,.42],[.14,.415,.52],.013,pale,6);
    for(let i=0;i<150;i++){const a=k.rng.range(0,6.28),r=.75*Math.sqrt(k.rng.random());k.ball(k.rng.range(.006,.026),lime,[-.18+Math.cos(a)*r*1.1,.007,.44+Math.sin(a)*r*.46],[1.3,.45,.9],[0,a*3,0],0)}
  }],
  // Drying ware on boards, a wheel head and wedged clay.
  potterRack:[.90,.60,'potter',k=>{
    for(const x of [-.80,0,.80]){k.rod([x,0,.10],[x,1.42,.10],.028,wood,7);k.rod([x,0,.44],[x,1.42,.44],.028,wood,7)}
    for(const y of [.34,.84,1.32])k.box(1.72,.034,.42,pale,[0,y,.27]);
    for(let r=0;r<3;r++)for(let i=0;i<7;i++){
      const x=-.70+.235*i,y=[.357,.857,1.337][r],c=[[.42,.27,.17],clay,[.38,.24,.15]][(r+(i>4))%3];
      if(r===0)jar(k,x,.27,.34+.05*(i%2),c,y);else if(r===1){for(let j=0;j<4;j++)bowl(k,x,y+.030*j,.26,.092,c)}
      else k.turn([[0,0],[.035,0],[.075,.06],[.07,.13],[.028,.16],[.03,.205],[.05,.215],[.036,.205]],c,[x,y,.25],[],14);
    }
  }],
  potterWheel:[.72,.86,'potter',k=>{
    k.add(new CylinderGeometry(.31,.31,.06,26),pale,[-.18,.40,.46]);k.add(new CylinderGeometry(.05,.07,.38,10),wood,[-.18,.19,.46]);k.add(new CylinderGeometry(.15,.19,.09,14),stone,[-.18,.045,.46]);
    k.turn([[0,0],[.075,0],[.115,.07],[.13,.15],[.10,.21],[.105,.235],[.09,.23],[.115,.15],[0,.02]],[.40,.25,.155],[-.18,.43,.46],[],20);
    stool(k,-.18,.10,.30);bowl(k,.20,0,.62,.13,clay);for(const [x,y,z] of [[.40,.10,.22],[.56,.10,.28],[.48,.27,.24]])k.ball(.125,[.36,.225,.14],[x,y,z],[1,.8,1],[0,x*9,0],1);
  }],
  // A cobbler or saddler working out of doors.
  leather:[.78,.72,'leather',k=>{
    plankTable(k,.86,.42,.56);k.box(.52,.006,.32,hide,[-.12,.58,.27],[0,.15,0]);k.box(.12,.02,.05,iron,[.20,.585,.20],[0,.6,0]);k.rod([.22,.59,.20],[.33,.595,.14],.012,wood,6);
    for(const [x,z,a] of [[-.32,.36,.2],[-.22,.38,.3],[.32,.34,-.3]]){k.box(.09,.016,.25,hide,[x,.593,z],[0,a,0]);k.cord([[x-.04,.60,z-.05],[x,.65,z-.03],[x+.04,.60,z-.05]],.005,hide,7,4);k.cord([[x-.04,.60,z+.05],[x,.64,z+.05],[x+.04,.60,z+.05]],.005,hide,7,4)}
    stool(k,.62,.36,.36,hide);k.turn([[0,0],[.11,0],[.15,.18],[.14,.18],[.10,.02]],clay,[-.62,0,.36],[],14);
  }],
  // A board of five lines, counters and dice, two stools drawn up.
  game:[.72,.76,'any',k=>{
    k.box(.42,.40,.38,stone,[0,.20,.40]);k.box(.46,.05,.44,stone,[0,.425,.40]);
    for(let i=0;i<5;i++)k.box(.34,.002,.006,soot,[0,.451,.28+.06*i]);
    for(let i=0;i<9;i++)k.ball(.013,i%2?soot:lime,[k.rng.chance(.5)?-.165:.165-.03*(i%3),.459,.28+.06*(i%5)],[1,.6,1],undefined,1);
    for(const [x,z] of [[.06,.36],[.10,.41]])k.box(.014,.014,.014,lime,[x,.458,z],[0,x*20,0]);
    stool(k,-.48,.40);stool(k,.48,.38);bowl(k,-.14,.45,.24,.052,soot);
  }],
  cookStand:[.74,.66,'any baker',k=>{
    k.turn([[.17,0],[.16,.03],[.12,.08],[.115,.16],[.175,.24],[.20,.33],[.195,.35],[.17,.335],[.14,.25],[0,.235]],clay,[-.34,0,.36],[],20);
    for(let i=0;i<16;i++)k.ball(.03,i%4?soot:[.30,.13,.07],[-.34+.11*Math.cos(i*2.4)*Math.sqrt(i/16),.27,.36+.11*Math.sin(i*2.4)*Math.sqrt(i/16)],[1,.7,1],[i,0,0],0);
    k.turn([[0,.36],[.09,.365],[.15,.42],[.155,.48],[.12,.535],[.105,.555],[.125,.59],[.112,.59],[.09,.55],[0,.53]],[.075,.045,.032],[-.34,0,.36],[],20);
    k.rod([-.30,.50,.36],[-.12,.80,.30],.009,wood,5);k.basket(.17,.15,rush,[.14,0,.28],{fill:onion,lump:.036});
    k.box(.40,.05,.28,pale,[.50,.30,.32]);for(const s of [-1,1])k.box(.05,.28,.24,wood,[.50+s*.16,.14,.32]);bowl(k,.42,.326,.32,.08,clay);k.box(.16,.004,.03,iron,[.60,.328,.33],[0,.5,0]);
    for(let i=0;i<4;i++)k.ball(.026,garlic,[.55+.03*i,.34,.25+.02*(i%2)],[1,.8,1],undefined,1);
  }],
  // Herbs in old jars cut down as pots, and a vine cutting.
  pots:[.74,.42,'any',k=>{
    for(const [x,z,r,h,c] of [[-.52,.22,.17,.32,grey],[-.16,.20,.13,.23,green],[.12,.27,.12,.19,[.18,.20,.13]],[.46,.22,.185,.35,green]]){
      k.turn([[0,0],[r*.62,0],[r*.98,h*.8],[r*1.12,h*.9],[r*1.12,h],[r*.95,h],[r*.86,h*.86],[0,h*.85]],k.rng.chance(.4)?buff:clay,[x,0,z],[],16);
      k.add(new CylinderGeometry(r*.87,r*.87,.01,12),earth,[x,h*.88,z]);leaves(k,x,h+.02,z,r*1.15,c,26);
      for(let i=0;i<6;i++)k.rod([x,h*.88,z],[x+k.rng.range(-r,r)*.8,h+r*.9,z+k.rng.range(-r,r)*.7],.004,bark,4);
    }
  }],
  baskets:[.72,.62,'any farm',k=>{k.basket(.24,.32,willow,[-.42,0,.32],{fill:[.17,.19,.05],lump:.026});k.basket(.19,.22,rush,[.03,0,.28],{fill:grape,lump:.028});k.basket(.16,.17,willow,[.36,0,.36],{fill:[.55,.40,.10],lump:.045});k.basket(.21,.25,rush,[.40,.17,.16],{})}],
  wheel:[.62,.42,'smith wood builder',k=>{
    for(const [x,z,r,lean] of [[-.12,.16,.50,-.17]]){
      const at=[x,.50,z];k.add(new TorusGeometry(r-.045,.045,8,34),wood,at,[lean,0,0]);k.add(new TorusGeometry(r,.013,5,34),iron,at,[lean,0,0]);k.add(new CylinderGeometry(.075,.075,.17,14),pale,at,[Math.PI/2+lean,0,0]);
      k.box(.10,.92,.045,pale,at,[lean,0,.3]);for(const s of [-1,1])k.box(.055,.80,.04,pale,[x+s*.21,.50,z],[lean,0,.3+Math.PI/2],1);
    }
    k.rod([.44,.0,.34],[.36,1.18,.05],.03,pale,8);k.basket(.13,.12,rush,[.52,0,.24],{fill:iron,lump:.028});
  }],
  anvil:[.72,.72,'smith',k=>{
    k.add(new CylinderGeometry(.19,.21,.46,14),bark,[-.26,.23,.42]);k.box(.24,.11,.13,iron,[-.26,.515,.42]);k.rod([-.14,.525,.42],[.02,.53,.42],.045,iron,8,.012);
    k.rod([-.34,.59,.40],[-.10,.60,.56],.012,pale,6);k.box(.07,.07,.13,iron,[-.35,.60,.39],[0,.55,0]);
    k.turn([[0,0],[.17,0],[.20,.22],[.185,.22],[.15,.03]],bark,[.32,0,.36],[],16);k.add(new CylinderGeometry(.175,.175,.006,16),water,[.32,.17,.36]);
    for(let i=0;i<6;i++)k.rod([.30+.06*i,0,.12+.02*(i%2)],[.32+.055*i,.72+.07*(i%3),.03],.0085,iron,5);for(let i=0;i<20;i++)k.ball(.022,soot,[k.rng.range(-.5,.6),.012,k.rng.range(.4,.68)],[1,.6,.8],[i,0,0],0);
  }],
  // Nets with clay weights, corks and an oar.
  nets:[.76,.58,'fisher',k=>{
    for(let i=0;i<30;i++){const a=i*2.4,r=.38*Math.sqrt(i/30);k.cord([[-.25+Math.cos(a)*r,.02+.24*(1-r/.4),.32+Math.sin(a)*r*.6],[-.25+Math.cos(a+1.2)*r*1.05,.06+.25*(1-r/.4),.32+Math.sin(a+1.2)*r*.62],[-.25+Math.cos(a+2.4)*r,.02+.22*(1-r/.4),.32+Math.sin(a+2.4)*r*.6]],.010,i%3?hemp:[.30,.23,.13],7,4)}
    for(let i=0;i<13;i++)k.add(new TorusGeometry(.021,.012,5,9),clay,[-.62+.075*i,.02,.52+.03*Math.sin(i*2)],[1.4,i,0]);for(let i=0;i<7;i++)k.ball(.035,pale,[-.5+.1*i,.22-.03*Math.abs(i-3),.28+.04*(i%2)],[1.2,.6,1],[0,i,0],0);
    k.rod([.42,0,.38],[.52,2.05,.04],.021,pale,7);k.box(.13,.55,.018,pale,[.435,.28,.335],[-.16,0,-.05]);k.basket(.18,.13,willow,[.50,0,.44],{flare:.3});
  }],
  sherds:[.50,.40,'any potter',k=>{
    for(let i=0;i<34;i++){const a=i*2.4,r=.36*Math.sqrt(i/34);k.add(new CylinderGeometry(.14,.14,k.rng.range(.05,.13),6,1,true,0,k.rng.range(.4,1.0)),[clay,buff,soot,clay][i%4],[Math.cos(a)*r*1.1-.0,.03+.10*(1-r/.36),.24+Math.sin(a)*r*.5],[k.rng.range(-1.4,1.4),a,k.rng.range(-1,1)],1,.1)}
    k.turn([[0,0],[.09,0],[.15,.13],[.17,.27],[.155,.27],[.13,.13],[0,.03]],clay,[.30,.05,.16],[0,0,1.2],14);
  }],
};

// ---------------------------------------------------------------- on the wall
// [half width, hangs down, trades, height of the peg above the street, model]
const peg=(k,x,y=0)=>k.rod([x,y-.012,-.02],[x,y+.012,.085],.011,wood,6);
// No name may stand in both lists: the model is found by it. (Baskets and tools did, and stood in the air at the height of the peg.)
export const hung={
  garlic:[.30,.75,'any farm',1.95,k=>{
    for(const [x,n,red] of [[-.17,8,0],[.02,6,1],[.19,7,0]]){peg(k,x);k.cord([[x,0,.05],[x+.01,-.3,.05],[x,-.085*n,.045]],.009,straw,8,5);
      for(let j=0;j<n;j++)for(const s of [-1,1])k.ball(red?.038:.029,red?onion:garlic,[x+s*.032,-.07-.083*j-(s>0?.03:0),.052+k.rng.range(-.01,.018)],[1,red?.82:.95,1])}
  }],
  herbs:[.46,.42,'any',2.02,k=>{
    k.rod([-.46,0,.06],[.46,0,.06],.012,pale,6);peg(k,-.40);peg(k,.40);
    for(let i=0;i<7;i++){const x=-.36+.12*i,c=[grey,green,[.26,.20,.09],grey][i%4];k.add(new TorusGeometry(.017,.005,4,8),hemp,[x,-.05,.06],[1.57,0,0]);
      for(let j=0;j<11;j++){const a=j*2.4;k.rod([x,-.02,.06],[x+.05*Math.cos(a),-.30-.05*(j%3),.065+.03*Math.sin(a)],.0036,c,4);k.ball(.022,c,[x+.045*Math.cos(a),-.24-.045*(j%4),.065+.028*Math.sin(a)],[.8,1.7,.6],[0,a,.3],0)}}
  }],
  hungBaskets:[.44,.42,'any farm weaver',1.92,k=>{for(const [x,r,c] of [[-.24,.17,willow],[.18,.21,rush]]){peg(k,x,.0);for(let i=0;i<7;i++)k.add(new TorusGeometry(r*(1-.12*i),.012,5,22),c,[x,-r,.035+.026*i],[0,0,0],1,.18);k.add(new CylinderGeometry(r*.28,r*.28,.012,10),c,[x,-r,.20],[Math.PI/2,0,0])}}],
  hungTools:[.55,.62,'farm builder smith wood',1.72,k=>{
    k.box(1.06,.07,.026,wood,[0,.02,.014]);for(let i=0;i<5;i++)peg(k,-.44+.22*i,.02);
    k.cord([[-.44,.01,.06],[-.36,-.18,.06],[-.44,-.36,.06],[-.60+.04,-.40,.06]],.010,iron,14,5);k.rod([-.44,.02,.06],[-.445,-.10,.06],.013,pale,6);
    k.rod([-.22,.0,.06],[-.22,-.40,.06],.013,pale,6);k.box(.13,.05,.035,iron,[-.20,-.40,.06]);
    k.rod([0,.0,.06],[0,-.16,.06],.013,wood,6);k.box(.055,.42,.004,iron,[0,-.36,.06]);
    for(const [x,r] of [[.22,.085],[.42,.105]])for(let i=0;i<4;i++)k.add(new TorusGeometry(r-.004*i,.009,5,18),hemp,[x+.004*i,-r,.045+.013*i],[0,0,.2*i]);
  }],
  rug:[.62,1.15,'weaver any',2.12,k=>{
    const a=cloths[k.rng.int(1,6)],b=cloths[k.rng.int(0,6)];k.rod([-.66,0,.075],[.66,0,.075],.016,pale,7);for(const x of [-.58,.58])peg(k,x,-.01);
    for(let i=0;i<9;i++)k.box(1.06,.112,.010,[a,a,b,linen,a,linen,b,a,a][i],[0,-.07-.112*i,.094],[0,0,0],1,.05);
    for(const y of [.40,.62])for(let i=0;i<9;i++)k.box(.055,.055,.004,b,[-.46+.115*i,-y,.101],[0,0,Math.PI/4]);for(let i=0;i<27;i++)k.rod([-.52+.04*i,-1.02,.094],[-.52+.04*i,-1.09,.092],.0035,linen,3);
  }],
  cloth:[.52,.95,'any weaver fuller',2.05,k=>{k.rod([-.56,0,.09],[.56,0,.09],.014,pale,7);for(const x of [-.48,.48])peg(k,x,-.005);const c=cloths[k.rng.int(0,6)];cloth(k,.88,.90,[0,.012,.115],c,{band:cloths[k.rng.int(0,6)],n:4})}],
  net:[.62,.90,'fisher',2.0,k=>{
    for(const x of [-.55,0,.55])peg(k,x);const at=(u,v)=>[-.55+1.1*u,-.10*Math.sin(Math.PI*2*u)**2-v*(.62+.16*Math.sin(3*u)),.05+.03*Math.sin(9*u+4*v)];
    for(let i=0;i<=15;i++){k.cord([0,.25,.5,.75,1].map(v=>at(Math.min(1,Math.max(0,i/15+.09*Math.sin(v*9))),v)),.0032,hemp,10,3)}
    for(let j=0;j<=10;j++)k.cord([0,.2,.4,.6,.8,1].map(u=>at(u,j/10)),.0032,hemp,14,3);for(let i=0;i<12;i++){const p=at(i/11,1);k.add(new TorusGeometry(.018,.010,5,8),clay,p,[0,i,0])}
  }],
  // A yoke, collar ropes and a feed bag on two pegs.
  harness:[.58,.55,'farm',1.78,k=>{
    for(const x of [-.32,.32])peg(k,x);k.cord([[-.52,-.03,.07],[-.30,.04,.07],[0,-.03,.07],[.30,.04,.07],[.52,-.03,.07]],.034,wood,18,8);
    for(const s of [-1,1])k.cord([[s*.40,.0,.08],[s*.44,-.28,.10],[s*.28,-.42,.10],[s*.16,-.26,.10],[s*.20,.0,.08]],.012,hide,18,5);k.ball(.10,linen,[0,-.28,.085],[.8,1.25,.6],undefined,2);k.cord([[-.06,-.18,.08],[0,-.02,.07],[.06,-.18,.08]],.007,hemp,8,4);
  }],
  // Jugs, a gourd flask and ladles kept to hand by the door.
  pegs:[.52,.42,'any wine baker',1.82,k=>{
    k.box(1.0,.075,.024,wood,[0,.01,.012]);for(let i=0;i<5;i++)peg(k,-.40+.20*i,.015);
    const hang=(x,h,c)=>{k.turn(thrown([[0,0],[h*.22,0,1],[h*.36,h*.3],[h*.34,h*.52],[h*.15,h*.72],[h*.14,h*.86],[h*.2,h*.95,1],[h*.14,h*.9]]),c,[x,-h*1.02,.085],[],28);k.cord([[x+h*.33,-h*.52,.085],[x+h*.36,-h*.2,.085],[x+h*.1,-h*.12,.085]],h*.045,c,12,9);k.cord([[x,.0,.075],[x+.02,-h*.12,.085]],.004,hemp,3,3)};
    hang(-.40,.25,soot);hang(-.20,.20,clay);k.ball(.085,[.45,.28,.10],[0,-.24,.08],[1,1.1,.9],undefined,2);k.ball(.045,[.45,.28,.10],[0,-.13,.08],[1,1.2,1],undefined,1);
    for(const x of [.20,.32]){k.rod([x,.01,.07],[x,-.24,.07],.007,bronze,5);bowl(k,x,-.27,.09,.045,bronze)}hang(.44,.17,buff);
  }],
  // Skins stretched to cure.
  hide:[.56,1.0,'leather',2.0,k=>{
    for(const s of [-1,1])k.rod([s*.50,.06,.05],[s*.50,-1.0,.05],.018,pale,6);for(const y of [.02,-.96])k.rod([-.54,y,.05],[.54,y,.05],.018,pale,6);
    const g=new PlaneGeometry(.78,.80,14,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/.39,v=p.getY(i)/.40,s=1-.24*(1-Math.abs(u))*v*v*(Math.abs(v)>.5?1:.6);p.setXYZ(i,p.getX(i)*(1-.20*(1-v*v)),p.getY(i)*s,.012*Math.sin(7*u+3*v))}
    g.computeVertexNormals();k.add(g,hide,[0,-.47,.06],[],1,.05);
    for(let i=0;i<14;i++){const a=i/14*6.283,c=Math.cos(a),q=Math.sin(a);k.cord([[c*.33,-.47+q*.36,.06],[Math.max(-.5,Math.min(.5,c*.62)),-.47+Math.max(-.48,Math.min(.48,q*.62)),.055]],.004,hemp,3,3)}
  }],
  // An olive bough bound with wool, hung at the door at the harvest feast.
  eiresione:[.26,.62,'any',2.05,k=>{
    peg(k,0);k.cord([[0,.02,.06],[.03,-.25,.075],[-.02,-.56,.07]],.010,bark,10,5);
    for(let i=0;i<40;i++){const v=i/40,s=i%2?1:-1;k.ball(.030,i%5?[.17,.20,.11]:[.27,.30,.19],[s*(.05+.07*Math.sin(v*3.1))+.02*Math.sin(i),-.06-.48*v,.075+.022*Math.cos(i*2)],[1.7,.28,.55],[.3*Math.sin(i),0,s*(.7+.3*Math.sin(i*3))],0)}
    for(let i=0;i<4;i++)k.add(new TorusGeometry(.020,.008,5,10),i%2?red:lime,[.01,-.10-.12*i,.072],[1.4,.2,0]);for(const [x,y,c] of [[.09,-.30,fig],[-.10,-.38,fig],[.06,-.47,[.50,.33,.08]]])k.ball(.026,c,[x,y,.085],[1,1.15,1],undefined,1);
    for(const s of [-1,1])k.box(.018,.26,.004,s>0?red:lime,[s*.03,-.66,.07],[0,0,s*.1]);
  }],
  // A painted clay tablet such as potters hung up (Penteskouphia, sixth century):
  // a black-figured amphora between two uprights of a kiln. Conjectural on a house, so only theirs has one.
  plaque:[.22,.32,'potter',1.75,k=>{
    k.box(.30,.24,.020,clay,[0,-.13,.012]);k.box(.268,.208,.004,buff,[0,-.13,.0235]);for(const s of [-1,1])k.ball(.008,iron,[s*.115,-.028,.027]);
    k.ball(.036,soot,[0,-.137,.026],[1,1.32,.08],undefined,2);for(const [w,h,y] of [[.040,.007,-.194],[.020,.016,-.184],[.024,.030,-.086],[.042,.007,-.069]])k.box(w,h,.003,soot,[0,y,.0265]);
    for(const s of [-1,1])k.cord([[s*.013,-.078,.026],[s*.031,-.080,.026],[s*.032,-.100,.026],[s*.028,-.113,.026]],.0028,soot,8,4);
    for(const y of [-.040,-.220])k.box(.25,.005,.002,soot,[0,y,.0262]);
  }],
  // A lamp set in a small niche, with its smoke on the plaster.
  lampNiche:[.17,.36,'any',1.62,k=>{
    k.box(.24,.028,.10,brick,[0,-.30,.045]);k.box(.028,.28,.05,brick,[-.115,-.15,.02]);k.box(.028,.28,.05,brick,[.115,-.15,.02]);k.box(.27,.035,.07,brick,[0,.0,.03]);k.box(.20,.26,.004,soot,[0,-.15,.004]);
    k.turn([[0,0],[.042,0],[.052,.018],[.038,.032],[.018,.024]],soot,[0,-.285,.055],[],12);k.rod([0,-.27,.09],[0,-.262,.125],.014,soot,6,.010);for(let i=0;i<5;i++)k.ball(.06-.006*i,[.20,.175,.14],[.01*Math.sin(i),.05+.05*i,-.006],[1,1.3,.13],undefined,1);
  }],
};

// Models are shared between houses. `seed` picks one of a few versions.
export function frontModel(table,name,seed){
  const k=kit(`front/${name}/${seed}`),spec=table[name];
  spec.at(-1)(k);
  return k.done();
}
export const palette={wood,pale,bark,clay,buff,soot,iron,lime,brick,stone,earth,straw,green};
export {kit};
