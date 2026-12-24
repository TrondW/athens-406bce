// What a house shows the lane: doors left ajar, workshop fronts, upper rooms
// and balconies carried out over the street, outside stairs, awnings, small
// windows, shrines, drains and worn corner stones.
//
// Evidence. Upper floors, stairs and railings that ran out over the public
// street were common enough at Athens for Hippias to tax them (Ps.-Aristotle,
// Oeconomica 2, 1347a) and for the city wardens to forbid new ones and drains
// that spill on the road (Ath. Pol. 50.2). Workshops opened on the street
// (Lysias 24.20). The pointed pillar of Apollo of the Street stood at doors
// (Aristophanes, Wasps 875). Forms, sizes, colours and places are conjectural.
//
// Wall at z = 0, street towards +z, ground at y = 0, metres, linear colours.
import {CylinderGeometry,ConeGeometry,PlaneGeometry,TorusGeometry} from 'three';
import {kit} from './small-kit.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],grey=[.27,.235,.19],willow=[.27,.175,.078],rush=[.20,.175,.075],
  clay=[.46,.20,.093],tile=[.43,.175,.085],buff=[.52,.37,.21],soot=[.024,.021,.019],hemp=[.41,.31,.17],
  lime=[.76,.74,.69],iron=[.055,.05,.047],linen=[.56,.49,.37],garlic=[.68,.60,.50],straw=[.52,.39,.17],green=[.12,.17,.06],
  grape=[.15,.03,.055],red=[.40,.075,.045],blue=[.06,.15,.27],ochre=[.56,.33,.08],stone=[.50,.47,.40],poros=[.52,.44,.31],loaf=[.44,.24,.09],
  rose=[.50,.20,.15],sea=[.10,.23,.22];
const joinery=[wood,grey,pale,[.055,.12,.15],[.27,.07,.04],bark];
const jar=(k,x,z,h,c,y)=>k.turn([[0,0],[h*.14,0],[h*.2,h*.12],[h*.31,h*.42],[h*.33,h*.58],[h*.27,h*.76],[h*.14,h*.86],[h*.13,h*.92],[h*.19,h],[h*.165,h],[h*.11,h*.92],[0,h*.86]],c,[x,y,z],[],12);
const bowl=(k,x,z,r,c,y)=>k.turn([[0,0],[r*.4,0],[r*.9,r*.42],[r,r*.5],[r*.93,r*.5],[0,r*.1]],c,[x,y,z],[],12);

// A cloth hung from a level line at y0,z0 out to y1,z1, striped along the
// fall, sagging between its ends, with a loose front edge.
function sheet(k,w,[y0,z0],[y1,z1],colours,{sag=.09,drop=.16,stripes=9,cross=false}={}){
  const at=(s,t)=>[(s-.5)*w*(1-.03*Math.sin(Math.PI*t)),y0+(y1-y0)*t-sag*Math.sin(Math.PI*t)-.035*Math.sin(Math.PI*2*s*2)*t,z0+(z1-z0)*t];
  const n=cross?1:stripes,m=cross?stripes:1;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const g=new PlaneGeometry(1,1,cross?12:2,cross?1:6),p=g.attributes.position;
    for(let q=0;q<p.count;q++)p.setXYZ(q,...at((i+p.getX(q)+.5)/n,(j+.5-p.getY(q))/m));
    g.computeVertexNormals();k.add(g,colours[(i+j)%colours.length],[],[],1,.05);
  }
  if(drop)for(let i=0;i<stripes;i++){
    const g=new PlaneGeometry(1,1,2,2),p=g.attributes.position;
    for(let q=0;q<p.count;q++){const s=(i+p.getX(q)+.5)/stripes,v=.5-p.getY(q),[x,y,z]=at(s,1);p.setXYZ(q,x,y-v*drop*(1+.25*Math.sin(s*23)),z+.03*v*Math.sin(s*31))}
    g.computeVertexNormals();k.add(g,colours[(cross?stripes:i)%colours.length],[],[],1,.05);
  }
}
// Lapped cover tiles on a small lean-to roof.
function pantiles(k,w,y0,z0,y1,z1){
  const len=Math.hypot(y0-y1,z1-z0),a=Math.atan2(y0-y1,z1-z0),n=Math.max(3,Math.round(w/.27));
  k.box(w,.035,len,tile,[0,(y0+y1)/2,(z0+z1)/2],[a,0,0]);
  for(let i=0;i<=n;i++)for(let j=0;j<2;j++)k.add(new CylinderGeometry(.058,.068,len*.52,7,1,true,-Math.PI/2,Math.PI),tile,[(i/n-.5)*w,y0+(y1-y0)*(j+.5)/2+.012+.006*(1-j),z0+(z1-z0)*(j+.5)/2],[a+Math.PI/2,0,0],1,.2);
}
// A leaf of boards on two ledges, thin as such a thing is, hinged at x = 0.
function leaf(k,make,w,h,[x,y,z],turn,c){
  const c1=Math.cos(turn),s1=Math.sin(turn),P=(u,v,d)=>[x+u*c1+d*s1,y+v,z-u*s1+d*c1],r=[0,turn,0];
  if(make===0){for(let i=0;i<3;i++)k.box(Math.abs(w)/3-.004,h,.016,c,P(w*(i+.5)/3,0,0),r);for(const v of [-.32,.32])k.box(Math.abs(w)*.92,.04,.014,c,P(w/2,h*v,.014),r)}
  else if(make===1){for(const u of [.08,.92])k.box(.035,h,.024,c,P(w*u,0,0),r);for(let i=0;i<=7;i++)k.box(Math.abs(w)*.86,.017,.02,c,P(w/2,h*(i/7-.5)*.94,0),[.5,turn,0])}
  else if(make===2){for(const v of [-.47,.02,.47])k.box(Math.abs(w),.045,.022,c,P(w/2,h*v,0),r);for(const u of [.05,.95])k.box(.045,h,.022,c,P(w*u,0,0),r);for(const v of [-.23,.24])k.box(Math.abs(w)*.8,h*.4,.010,c.map(q=>q*1.35),P(w/2,h*v,0),r)}
  else{for(const u of [.05,.95])k.box(.032,h,.022,c,P(w*u,0,0),r);for(const v of [-.48,.48])k.box(Math.abs(w),.032,.022,c,P(w/2,h*v,0),r);
    for(let i=1;i<5;i++){k.box(.011,h*.94,.010,c,P(w*i/5,0,.004),r);k.box(Math.abs(w)*.9,.011,.010,c,P(w/2,h*(i/5-.5),-.004),r)}}
}
function sill(k,w,h,y,c){
  k.box(w+.13,.07,.12,c,[0,y+h/2+.035,.035]);k.box(w+.10,.05,.13,c,[0,y-h/2-.025,.04]);for(const s of [-1,1])k.box(.05,h,.09,c,[s*(w/2+.025),y,.02]);
}
const cardWindow=(x,y,w,h)=>[2,x,y,w,h],pots=(k,x,y,z,n)=>{for(let i=0;i<n;i++){const u=x+.24*i;k.turn([[0,0],[.06,0],[.085,.12],[.10,.13],[.10,.15],[.08,.15],[0,.13]],i%2?clay:buff,[u,y,z],[],9);for(let j=0;j<9;j++)k.ball(.034,green,[u+.06*Math.cos(j*2.4),y+.17+.012*j,z+.05*Math.sin(j*2.4)],[1,.7,1],[0,j,0],0)}};
function doorFrame(k,w,h,c,masonry){
  if(masonry){for(const s of [-1,1])k.box(.20,h,.13,poros,[s*(w/2+.10),h/2,.045]);k.box(w+.56,.20,.15,poros,[0,h+.10,.05])}
  else{for(const s of [-1,1])k.box(.13,h,.12,c,[s*(w/2+.065),h/2,.04]);k.box(w+.46,.15,.14,c,[0,h+.075,.045])}
  k.box(w+.30,.11,.40,stone,[0,.045,.15]);
}
const rail=(k,w,y,z,c,make)=>{
  for(const h of [.05,.84])k.box(w,.055,.05,c,[0,y+h,z]);
  if(make===0)for(let i=0;i<=Math.round(w/.13);i++)k.box(.022,.76,.022,c,[-w/2+i*w/Math.round(w/.13),y+.44,z]);
  else if(make===1){const n=Math.round(w/.42);for(let i=0;i<n;i++)for(const s of [-1,1])k.rod([(i/n-.5)*w,y+(s>0?.07:.82),z],[((i+1)/n-.5)*w,y+(s>0?.82:.07),z],.014,c,4)}
  else for(let i=0;i<5;i++)k.box(w,.125,.018,c,[0,y+.13+.15*i,z]);
};
// Goods on the counter board of a shop, one trade for each version.
const wares=[
  (k,y)=>{for(let i=0;i<7;i++)jar(k,-.9+.3*i,.33+.05*(i%2),.26+.05*(i%3),[clay,soot,buff][i%3],y);for(let i=0;i<4;i++)bowl(k,-.75+.42*i,.50,.085,i%2?soot:clay,y)},
  (k,y)=>{for(const [x,c,l] of [[-.8,loaf,.062],[-.35,loaf,.058],[.12,ochre,.045]]){k.basket(.19,.12,willow,[x,y,.40],{fill:c,lump:l})}for(let i=0;i<9;i++)k.ball(.075,loaf,[.45+.14*(i%4),y+.03+.05*(i>4),.34+.12*(i%2)],[1,.5,1],undefined,1)},
  (k,y)=>{const c=[red,linen,blue,ochre,sea,rose,lime];for(let i=0;i<9;i++)k.box(.36,.05,.30,c[i%7],[-.78+.5*(i%3),y+.03+.052*Math.floor(i/3),.40],[0,.1*(i%3-1),0],1);for(let i=0;i<3;i++)k.rod([.55+.13*i,y+.05,.24],[.55+.13*i,y+.05,.58],.05,c[i+3],8)},
  (k,y)=>{for(const [x,c,l] of [[-.8,green,.045],[-.27,grape,.046],[.27,garlic,.044],[.8,[.33,.125,.045],.05]])k.basket(.18,.13,rush,[x,y,.40],{fill:c,lump:l})},
];
const awnings=[[linen,red],[linen,linen],[ochre,linen,ochre,rose],[blue,linen],[sea,linen,linen],[red,ochre]];

// name: half width, height of wall it needs, clear street before it, number of
// versions, how often, model(k,version). A model may return the openings behind
// it as [kind,x,y centre,width,height]: 0 workshop, 1 court beyond, 2 dark room.
export const fronts={
  doorAjar:{half:.86,wall:2.5,room:1.9,versions:6,often:1.5,solid:[.62,.30],make(k,v){
    const w=v===3?1.24:.94,h=1.94,c=joinery[(v*2+1)%6];doorFrame(k,w,h,c,v===1||v===4);
    if(v===0||v===3){for(const s of [-1,1])k.box(.07,.09,.50,c,[s*(w/2+.16),2.13,.24],[.5,0,0]);pantiles(k,w+.75,2.56,.0,2.26,.66)}
    if(v===2||v===5){const cl=[[red,linen],[blue,ochre]][v===2?0:1];sheet(k,w*.40,[h-.02,.06],[.55,.075],cl,{sag:0,drop:.05,stripes:7,cross:true})}
    if(v===4){k.box(w+.62,.15,.52,stone,[0,.03,.36]);k.box(.42,.36,.34,stone,[.98,.18,.26]);k.box(.30,.05,.26,red,[.98,.385,.26])}
    if(v===1)pots(k,.66,.0,.22,1);
    // A hurdle keeps the hens in.
    for(const y of [.24,.40,.56])k.rod([-w/2,y,.03],[w/2,y+.015,.03],.013,willow,5);for(let i=0;i<8;i++)k.rod([-w/2+.05+i*(w-.1)/7,.10,.045],[-w/2+.05+i*(w-.1)/7,.66,.045],.010,bark,4);
    return [[1,0,.10+h/2,w,h-.10]];
  }},
  shop:{half:1.42,wall:2.6,room:2.4,versions:4,often:1.15,solid:[1.2,.62],make(k,v){
    const w=2.24,h=2.12,c=joinery[(v+3)%6];
    for(const s of [-1,1])k.box(.15,h,.15,c,[s*(w/2+.075),h/2,.05]);k.box(w+.52,.18,.17,c,[0,h+.09,.055]);k.box(.09,h-.86,.10,c,[v%2?.42:-.42,.86+(h-.86)/2,.03]);
    // Low front wall, plastered, under a counter board that lets down.
    k.box(w,.78,.16,v===2?ochre.map(q=>q*1.1):lime,[0,.39,.06]);k.box(w,.16,.17,[red,blue,red,ochre][v],[0,.10,.062]);
    k.box(w,.045,.56,pale,[0,.82,.34]);for(const x of [-.85,0,.85])k.rod([x,.80,.55],[x,.46,.13],.02,c,5);
    wares[v](k,.843);
    // The upper flap is propped up as a shade, or a cloth is drawn out.
    if(v%2){k.box(w,.028,.72,c,[0,2.13,.44],[.36,0,0]);for(const s of [-1,1])k.rod([s*.95,1.98,.74],[s*.95,1.45,.12],.014,c,5)}
    else{sheet(k,w+.4,[2.46,.02],[2.06,1.18],awnings[v===0?0:3],{stripes:11});for(const s of [-1,1])k.rod([s*(w/2+.16),2.44,.02],[s*(w/2+.16),2.07,1.2],.018,wood,5);k.rod([-(w/2+.18),2.07,1.18],[w/2+.18,2.07,1.18],.017,wood,5)}
    for(let i=0;i<4;i++){k.rod([-.8+.5*i,2.1,.10],[-.8+.5*i,1.92-.05*(i%2),.10],.004,hemp,3);k.ball(.055,[garlic,willow,rush,garlic][i],[-.8+.5*i,1.86-.05*(i%2),.10],[1,1.5,1])}
    return [[0,0,.86+(h-.86)/2,w,h-.86]];
  }},
  awning:{half:1.30,wall:2.7,room:2.5,versions:6,often:.8,make(k,v){
    const y=2.52,out=1.25;sheet(k,2.3,[y,.02],[y-.42,out],awnings[v],{stripes:v%3===2?5:9,cross:v%3===2,sag:.10});
    k.rod([-1.22,y,.03],[1.22,y,.03],.02,wood,5);k.rod([-1.24,y-.42,out],[1.24,y-.42,out],.02,wood,5);
    for(const s of [-1,1]){k.rod([s*1.17,y-.02,.0],[s*1.17,y-.42,out],.016,wood,5);k.rod([s*1.17,y-.95,.01],[s*1.17,y-.37,out*.86],.016,wood,5)}
    k.box(1.3,.05,.30,pale,[0,.42,.20]);for(const x of [-.5,.5])k.box(.10,.40,.24,wood,[x,.20,.20]);
    k.box(.36,.05,.28,awnings[v][0],[-.42,.47,.20]);jar(k,.18,.20,.24,v%2?soot:clay,.445);bowl(k,.42,.20,.07,soot,.445);k.basket(.13,.14,rush,[.86,0,.24],{fill:awnings[(v+2)%6][0],lump:.04});
  },solid:[.7,.36]},
  balcony:{half:1.25,wall:4.55,room:2.5,versions:5,often:2.2,high:[2.5,4.4],make(k,v){
    const y=2.72,d=.82,w=2.1,c=joinery[v];
    for(let i=0;i<5;i++)k.box(.09,.11,d+.08,c,[-w/2+.06+i*(w-.12)/4,y-.08,d/2]);for(let i=0;i<5;i++)k.box(w,.028,d/5-.008,pale,[0,y,d*(i+.5)/5]);
    for(const s of [-1,1]){k.rod([s*(w/2-.1),y-.12,d-.08],[s*(w/2-.1),y-.72,.02],.033,c,6);k.box(.06,.9,.06,c,[s*(w/2-.03),y+.45,d-.04]);for(const h of [.05,.84])k.box(.045,.05,d,c,[s*(w/2-.03),y+h,d/2]);for(let i=1;i<5;i++)k.box(.02,.76,.02,c,[s*(w/2-.03),y+.44,d*i/5])}
    rail(k,w,y,d-.04,c,v%3);
    if(v!==3)sheet(k,.72,[y+.87,d-.005],[y+.18,d+.012],[[red,linen,red,ochre],[blue,linen],[ochre,red],[lime,blue],[sea,linen]][v],{sag:0,drop:.06,stripes:6,cross:true});
    pots(k,v%2?.38:-.86,y+.015,.62,2);
    if(v===2||v===4){for(const s of [-1,1])k.box(.06,.95,.06,c,[s*(w/2-.03),y+1.32,d-.04]);pantiles(k,w+.3,y+2.08,.0,y+1.80,d+.12)}
    const h=1.62;for(const s of [-1,1])k.box(.07,h,.10,c,[s*.42,y+h/2,.03]);k.box(1.0,.09,.11,c,[0,y+h+.04,.035]);leaf(k,v%4,.40,h*.96,[.40,y+h/2,.07],-2.75,c);
    return [[2,0,y+h/2,.78,h]];
  }},
  jetty:{half:1.45,wall:5.0,room:2.7,versions:4,often:2.0,high:[2.4,4.9],make(k,v){
    // An upper room run out over the lane on its floor joists.
    const y=2.62,d=[.62,.74,.56,.68][v],w=2.5,top=y+2.05,c=joinery[(v*2)%6],coat=[lime,[.70,.62,.47],lime,[.60,.33,.22]][v];
    for(let i=0;i<7;i++)k.box(.105,.13,d+.17,c,[-w/2+.08+i*(w-.16)/6,y-.075,d/2+.06]);
    k.box(w+.06,.05,d+.05,pale,[0,y+.015,d/2]);
    const W=.74,H=.86,s0=y+.78,band=[red,blue,ochre,lime][v];
    k.box(w,s0-y-.03,d,coat,[0,(s0+y+.05)/2,d/2]);k.box(w,top-s0-H,d,coat,[0,(top+s0+H)/2,d/2]);
    for(const s of [-1,1])k.box((w-W)/2,H,d,coat,[s*(w+W)/4,s0+H/2,d/2]);
    k.box(w+.012,.13,d+.012,band,[0,s0-.20,d/2]);
    for(const s of [-1,1])k.box(.085,top-y,.03,c,[s*(w/2-.045),(top+y)/2,d+.006]);k.box(w,.075,.03,c,[0,top-.04,d+.006]);
    k.box(W+.2,.07,.16,c,[0,s0+H+.035,d+.02]);k.box(W+.18,.05,.20,c,[0,s0-.025,d+.04]);
    for(const s of [-1,1])leaf(k,(v+1)%4,-s*W*.49,H*.98,[s*W/2,s0+H/2,d+.025],s*(v===1?.5:2.35),joinery[(v+3)%6]);
    if(v%2===0)pots(k,-.2,s0+.0,d+.09,2);else sheet(k,.40,[s0+.03,d+.12],[s0-.48,d+.055],[[red,linen],[ochre,sea]][v>>1],{sag:0,drop:.03,stripes:5,cross:true});
    pantiles(k,w+.42,top+.40,-.02,top+.03,d+.26);for(const s of [-1,1]){const g=new PlaneGeometry(1,1),p=g.attributes.position;[[0,top],[0,top+.36],[d,top],[d,top+.05]].forEach(([z,h],i)=>p.setXYZ(i,s*w/2,h,z));g.computeVertexNormals();k.add(g,coat)}
    return [[2,0,s0+H/2,W,H,d*.55]];
  }},
  stair:{half:1.95,wall:4.5,room:2.7,versions:4,often:.75,solid:[1.75,.86],make(k,v){
    const top=2.66,n=13,run=2.55,c=joinery[[1,0,5,2][v]],m=v%2?-1:1,x0=1.85;
    for(const z of [.10,.80])k.rod([m*x0,.06,z],[m*(x0-run-.1),top,z],.045,c,6);
    for(let i=1;i<n;i++)k.box(.25,.032,.74,pale,[m*(x0-run*i/n),top*i/n,.45]);
    k.box(1.18,.05,.86,pale,[-m*1.28,top,.45]);for(const x of [-.75,-1.82])for(const z of [.10,.82])k.box(.085,top,.085,c,[m*x,top/2,z]);
    for(const x of [-.75,-1.82])k.box(.05,.92,.05,c,[m*x,top+.46,.84]);k.box(1.12,.05,.05,c,[-m*1.28,top+.90,.84]);k.box(1.12,.04,.04,c,[-m*1.28,top+.46,.84]);
    k.rod([m*x0,.95,.82],[-m*.75,top+.90,.82],.022,c,6);for(let i=0;i<4;i++)k.rod([m*(x0-run*i/4),top*i/4,.82],[m*(x0-run*i/4),top*i/4+.95,.82],.018,c,5);
    const h=1.58,at=-m*1.28;for(const s of [-1,1])k.box(.08,h,.10,c,[at+s*.42,top+h/2,.03]);k.box(1.02,.10,.12,c,[at,top+h+.05,.035]);leaf(k,0,.74,h*.97,[at-.37,top+h/2,.05],-.5,c);
    jar(k,m*-1.55,.40,.42,clay,.0);k.basket(.18,.2,willow,[m*-1.05,0,.42],{fill:straw,lump:.055});
    return [[2,at,top+h/2,.76,h]];
  }},
  window:{half:.48,wall:2.5,room:1.5,versions:8,often:1.7,make(k,v){
    const make=v%4,w=[.44,.52,.40,.60][make],h=[.56,.44,.62,.40][make],y=[1.92,2.02,1.88,2.06][make],c=joinery[(v*5+v)%6];sill(k,w,h,y,c);
    if(v===5||v===7)for(let i=0;i<=4;i++)k.box(.018,h,.018,iron,[(i/4-.5)*w*.94,y,.03]);
    if(make===1){k.box(w,.018,h,c,[0,y+h*.20,.20],[-1.02+Math.PI/2*0,0,0]);k.rod([0,y-h/2,.07],[0,y+.03,.28],.009,c,4)}
    else if(make===3)leaf(k,3,w,h,[-w/2,y,.05],0,c);
    else for(const s of [-1,1])leaf(k,make,-s*w*.49,h*.98,[s*w/2,y,.07],s*(v>3?2.7:[2.95,1.9][s>0?0:1]),c);
    if(v===2||v===4)pots(k,-.06,y-h/2,.10,1);
    return [[2,0,y,w,h]];
  }},
  // For low yard walls: a reed shade on posts over a seat, washing and rugs
  // aired over the coping, and a gourd or vine pole left leaning.
  arbour:{half:1.35,wall:1.75,room:2.5,versions:4,often:.8,low:true,solid:[.75,.36],make(k,v){
    const out=1.3,y=2.18,c=joinery[(v+1)%6];
    for(const s of [-1,1]){k.rod([s*1.15,0,out],[s*1.13,y,out-.03],.035,bark,6);k.rod([s*1.14,y+.045,-.10],[s*1.14,y+.075,.17],.030,bark,6);k.rod([s*1.13,y+.10,-.03],[s*1.14,y-.01,out+.12],.026,c,5)}
    // The back pole lies on two pegs driven into the wall.
    k.rod([-1.27,y+.115,.10],[1.27,y+.125,.10],.026,bark,6);
    for(let i=1;i<4;i++)k.rod([-1.28,y+.12-.095*i,.12+.38*i],[1.28,y+.12-.095*i,.12+.38*i],.017,pale,4);
    if(v===3)sheet(k,2.3,[y+.15,.0],[y+.02,out+.05],awnings[4],{stripes:7,sag:.07,drop:.12});
    else for(let i=0;i<44;i++)k.rod([-1.24+.0575*i,y+.16+k.rng.range(-.012,.012),k.rng.range(-.06,.02)],[-1.24+.0575*i+k.rng.range(-.03,.03),y+.03,out+k.rng.range(.02,.2)],.019,[rush,straw,willow][v],4);
    k.box(1.5,.09,.38,stone,[0,.41,.22]);for(const x of [-.55,.55])k.box(.2,.37,.32,stone,[x,.185,.22]);
    k.box(.4,.06,.32,[red,blue,ochre,rose][v],[-.42,.485,.22]);jar(k,.25,.20,.26,[soot,clay][v%2],.455);bowl(k,.48,.22,.07,soot,.455);
  }},
  aired:{half:.75,wall:1.6,room:1.3,versions:6,often:.9,low:true,top:true,make(k,v){
    const c=[[red,linen,red,ochre],[blue,linen],[ochre,red,linen],[lime,lime,blue],[sea,linen,linen],[rose,linen,ochre]][v],drop=.75+.12*(v%3);
    sheet(k,1.15,[.055,-.16],[.055,.10],[c[0],c[0]],{sag:-.02,drop:0,stripes:2});sheet(k,1.15,[.05,.10],[-drop,.045],c,{sag:0,drop:.06,stripes:9,cross:v%2===0});
    if(v>2)k.box(.28,.06,.24,c[1],[.44,.09,-.02],[0,.3,0]);
  }},
  jarsOnWall:{half:.6,wall:1.6,room:1.1,versions:3,often:.35,low:true,top:true,make(k,v){
    pots(k,-.42,.03,-.06,v===1?3:4);if(v===1)jar(k,.40,-.06,.34,clay,.03);
  }},
  agyieus:{half:.30,wall:1.5,room:1.7,versions:2,often:.35,solid:[.2,.4],make(k,v){
    k.box(.36,.16,.36,stone,[0,.08,.22]);k.box(.28,.05,.28,stone,[0,.185,.22]);
    k.add(new CylinderGeometry(.05,.115,.86,14),lime,[0,.64,.22]);k.add(new ConeGeometry(.05,.10,14),lime,[0,1.12,.22]);
    for(const y of [.72,.77])k.add(new TorusGeometry(.088,.012,5,16),v?red:[.45,.05,.05],[0,y,.22],[Math.PI/2,0,0]);
    for(let i=0;i<14;i++){const a=i/14*6.28;k.ball(.026,green,[.10*Math.cos(a),.90,.22+.10*Math.sin(a)],[1,.6,1.4],[0,-a,0],0)}
    k.turn([[0,0],[.05,0],[.075,.02],[.07,.03],[0,.012]],soot,[.17,.0,.44],[],10);
  }},
  shrine:{half:.42,wall:2.3,room:1.6,versions:3,often:.45,make(k,v){
    const c=[red,blue,ochre][v];
    k.box(.56,.07,.24,poros,[0,.98,.10]);k.box(.46,.10,.16,poros,[0,.90,.07]);for(const s of [-1,1])k.box(.07,.52,.13,lime,[s*.215,1.27,.06]);k.box(.36,.52,.02,c,[0,1.27,.012]);
    k.box(.58,.06,.20,lime,[0,1.56,.09]);for(const s of [-1,1])k.box(.33,.045,.21,tile,[s*.145,1.665,.09],[0,0,-s*.45]);k.add(new CylinderGeometry(.0,.24,.13,3,1),lime,[0,1.63,.075],[0,Math.PI,0],[1,1,.35]);
    // A lamp and the last offering; the small goddess of clay is a carved piece (small-places.js, setNiche).
    k.turn([[0,0],[.032,0],[.040,.015],[.030,.026],[0,.018]],soot,[.14,1.015,.15],[],9);for(let i=0;i<5;i++)k.ball(.014,[grape,ochre,green][i%3],[-.15+.018*i,1.028,.15],undefined,undefined,0);
    for(let i=0;i<13;i++){const t=i/12;k.ball(.021,i%4===2?[.55,.10,.14]:green,[-.26+.52*t,1.50-.13*Math.sin(Math.PI*t),.17],[1.3,.7,.8],[0,0,i],0)}
  }},
  spout:{half:.24,wall:2.9,room:1.2,versions:2,often:.7,make(k,v){
    k.add(new CylinderGeometry(.055,.062,.44,9,1,true),clay,[0,2.56,.20],[Math.PI/2-.16,0,0]);k.box(.16,.16,.03,clay,[0,2.58,.012]);
    k.box(.42,.07,.50,stone,[0,.015,.36]);k.box(.12,.02,.44,[.24,.23,.20],[0,.052,.38]);if(v)jar(k,.02,.38,.40,buff,.05);
  },stain:[.42,1.9,1.55]},
  drain:{half:.30,wall:1.4,room:1.2,versions:2,often:.45,make(k,v){
    for(const s of [-1,1])k.box(.10,.20,.10,stone,[s*.13,.13,.03]);k.box(.40,.09,.12,stone,[0,.27,.035]);k.box(.17,.17,.02,soot,[0,.13,.008]);
    for(let i=0;i<4;i++)for(const s of [-1,1])k.box(.10,.07,.23,stone,[s*.12,.02,.16+.24*i],[0,.05*(i%3-1),0]);k.box(.14,.02,.96,[.13,.115,.085],[0,.018,.52]);
  },stain:[.5,.5,.35]},
  cornerStone:{half:.2,wall:1.2,room:1,versions:3,often:0,solid:[.16,.3],make(k,v){
    k.turn([[0,0],[.20,0],[.195,.18],[.165,.36],[.17,.50],[.12,.60+.04*v],[0,.63+.04*v]],v===1?poros:stone,[0,-.04,.06],[0,v,.05*(v-1)],9);
  }},
};
// House walls are drawn as one sheet. Nothing of a front may reach behind it, or
// the back of a door frame shows on the wall of the room or yard within.
export function frontPart(name,version){
  const k=kit('street/'+name+version),holes=fronts[name].make(k,version)??[],geometry=k.done(),p=geometry.attributes.position;
  if(!fronts[name].top)for(let i=0;i<p.count;i++)if(p.getZ(i)<.002)p.setZ(i,.002);
  return {geometry,holes};
}
