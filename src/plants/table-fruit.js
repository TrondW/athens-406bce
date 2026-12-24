// Fruit, bulbs and herbs as a house keeps them: in a dish, in a basket, on a
// string or under the beams. One shape of each kind for every table in the city:
//   olives(), figs(), onions() …  a finished piece as a Thing (sculpt/household.js),
//                                 its skin drawn by materials/household-ware.js
//   paintFruit(), dishOf(),       the same shapes in plain corner colours, for
//   paintHerbs()                  furniture built with a MeshBuilder (arch/geom.js)
// Colours come from species.js. The sizes are ordinary ones, and what lay in which
// dish is conjecture. Bunches of grapes are in grape-bunch.js.
import {Thing,basket,blend,bowl,dice,laid} from '../sculpt/household.js';
import {STUFF} from '../materials/household-ware.js';
import {tube} from '../arch/geom.js';
import {linear,species} from './species.js';

const tau=2*Math.PI,{sin,cos,abs,min,sqrt,PI}=Math,string=0xb99a68;
// line: [radius, height] up the axis in units of r, which is in metres.
// few: sides of the painted form. neck: the colour it runs into at the stalk.
const forms={
  olive:{r:.0088,line:[[0,-1.25],[.60,-.90],[1,0],[.66,.90],[0,1.22]],few:6,how:{sides:10,step:2,wobble:0}},
  fig:{r:.023,line:[[0,-.95],[.55,-.84],[1,-.25],[.90,.22],[.48,.80],[.20,1.22],[.13,1.45],[0,1.47]],few:9,neck:species.fig.neck,
    how:{sides:18,step:3,wobble:.03,shape:(P,a)=>{const k=1+.035*cos(a*9);return [P[0]*k,P[1],P[2]*k]}}},
  // The crown stands up in six points.
  pomegranate:{r:.041,line:[[0,-.92],[.60,-.80],[1,-.05],[.93,.42],[.55,.82],[.22,.90],[.20,1.05],[.31,1.30],[.22,1.24],[.12,1.02],[0,1.0]],few:10,
    how:{sides:24,step:3,give:.0007,wobble:.012,shape:(P,a)=>{const q=P[1]>.043?1:0,k=1+.025*cos(a*6)*(1-q);return [P[0]*k,P[1]+q*.007*cos(a*6),P[2]*k]}}},
  quince:{r:.040,line:[[0,-.80],[.30,-.95],[.80,-.72],[1,-.05],[.80,.56],[.46,.90],[.26,1.05],[.10,.97],[0,.94]],few:9,
    how:{sides:22,step:3,give:.0007,wobble:.02,shape:(P,a)=>{const k=1+.03*cos(a*5);return [P[0]*k,P[1],P[2]*k]}}},
  onion:{r:.030,line:[[0,-.86],[.30,-.86],[.86,-.52],[1,0],[.76,.55],[.32,.90],[.13,1.25],[.09,1.75],[0,1.78]],few:9,neck:species.onion.dry,
    how:{sides:20,step:3,give:.0017,kind:'fibre',wobble:.02,scale:.22}},
  garlic:{r:.023,line:[[0,-.70],[.45,-.78],[.96,-.30],[1,.05],[.62,.62],[.22,.98],[.13,1.5],[.12,2.0],[0,2.02]],few:8,
    how:{least:10,step:3,give:.0016,kind:'fibre',wobble:.01,scale:.25,shape:(P,a)=>{const k=1+.075*abs(cos(a*4))*(P[1]<.018?1:.2);return [P[0]*k,P[1],P[2]*k]}}},
};
const tones={olive:species.olive.table,fig:species.fig.skins,pomegranate:species.pomegranate.harvest,quince:species.quince.fruit,onion:species.onion.skin,garlic:species.garlic.skin};

// Each form is made once, in white. laid() gives every fruit its own tone.
const made=new Map();
function form(kind){
  let t=made.get(kind);if(t)return t;
  const {r,line,how}=forms[kind];made.set(kind,t=new Thing().turn(line.map(([a,b])=>[a*r,b*r]),{kind:'skin',tint:0xffffff,...how}));
  // The dry roots of an onion.
  if(kind==='onion')for(let i=0;i<2;i++){const a=i*2.6;t.rod([[sin(a)*.004,-.025,cos(a)*.004],[sin(a)*.008,-.030,cos(a)*.008],[sin(a+.4)*.011,-.032,cos(a+.4)*.011]],.0007,{sides:4,n:3,kind:'fibre',tint:0x8c7a55})}
  return t;
}
const fruit=(t,kind,...at)=>laid(t,form(kind),tones[kind],...at);
const heap=(t,kind,n,r,y,size,rnd,{lie=1.2,dome=.5}={})=>{for(let i=0;i<n;i++){const a=i*2.39996+rnd()*.3,q=r*sqrt((i+.4)/n);fruit(t,kind,sin(a)*q,y+dome*r*(1-(q/r)**2)+size*(.35+.25*rnd()),cos(a)*q,rnd,{lie:lie*(i%3?1:.3)})}};

export function olives({n=17,ring=11}={}){const t=bowl({r:.085,h:.050,glaze:true}),d=dice(11);heap(t,'olive',n,.056,.024,.012,d,{dome:.34});for(let i=0;i<ring;i++){const a=i*tau/ring;fruit(t,'olive',sin(a)*.062,.034+.004*d(),cos(a)*.062,d,{lie:1.4})}return t}
export function figs(){const t=bowl({r:.135,h:.036}),d=dice(21);for(let i=0;i<9;i++){const a=i*tau/9;fruit(t,'fig',sin(a)*.082,.032,cos(a)*.082,d,{lie:1.1+.3*d()})}for(let i=0;i<4;i++){const a=i*tau/4+.3;fruit(t,'fig',sin(a)*.034,.058,cos(a)*.034,d,{lie:.7})}return t}
export function fruitBowl(){const t=bowl({r:.150,h:.075}),d=dice(31);const k=['pomegranate','quince','pomegranate','quince','pomegranate'];for(let i=0;i<5;i++){const a=i*tau/5;fruit(t,k[i],sin(a)*.082,.062,cos(a)*.082,d,{lie:.5+.9*d()})}fruit(t,'pomegranate',.006,.112,-.004,d,{lie:.7});return t}
export function onions(){const t=basket({r:.13,h:.10,sides:28}),d=dice(51);heap(t,'onion',9,.082,.070,.026,d,{dome:.40,lie:1.0});return t}
export function produce(){const t=basket({r:.19,h:.17}),d=dice(61);for(let i=0;i<12;i++){const a=i*2.4,q=.145*sqrt((i+.4)/12);fruit(t,i%5===4?'quince':'pomegranate',sin(a)*q,.150+.07*(1-(q/.145)**2),cos(a)*q,d,{lie:.4+d()})}return t}
// Garlic or onions plaited by their own dry leaves, y = 0 at the peg.
export function garlicBraid({l=.52,kind='garlic'}={}){const t=new Thing(),d=dice(71);for(let k=0;k<3;k++)t.rod(Array.from({length:15},(_,i)=>{const y=-l*i/14,a=i*1.5+k*tau/3;return [sin(a)*.0085,y,.026+cos(a)*.006]}),.0062,{sides:6,n:34,kind:'fibre',tint:species[kind].dry});
  t.rod([[0,0,.026],[.004,.05,.022],[-.002,.085,.004]],.0026,{sides:5,n:6,kind:'fibre',tint:string});
  for(let i=0;i<10;i++){const y=-.055-(l-.07)*i/10,s=i%3-1;const g=t.t.length;t.set(form(kind),s*.030,y,.030+(s?.0:.022),d()*6,kind==='onion'?.9:1,PI*.72+.2*d(),-s*.9);const c=linear(tones[kind][d()*3|0]);for(let q=g;q<t.t.length;q+=3)for(let j=0;j<3;j++)t.t[q+j]*=c[j]}return t}
// The fourteen twigs of a bunch of sage, thyme or bay: foot, bend and tip of each,
// and four corners and a colour for every leaf. It hangs head down from y = 0.
// pick: how green it still is, by the list in species.js.
function bunch({l=.30,pick=2,seed=5}={}){
  const {leaf,dry}=species['drying-herbs'],d=dice(seed),stalks=[],leaves=[];
  const twigs=Array.from({length:14},(_,i)=>{const a=i*2.4,q=.018+.055*sqrt(i/14),L=l*(.75+.3*d());stalks.push([[sin(a)*.007,.02,cos(a)*.007],[sin(a)*q*.45,-L*.4,cos(a)*q*.35],[sin(a)*q,-L,cos(a)*q*.75]]);return L});
  twigs.forEach((L,i)=>{const end=stalks[i][2];for(let j=0;j<8;j++){
    const v=.30+.70*j/7,b=d()*tau,s=.022+.014*d(),x=end[0]*v,z=end[2]*v,y=-L*v,D=[sin(b)*s*.8,-s*(.5+.6*d()),cos(b)*s*.8],w=s*.30;
    leaves.push({j,tone:blend(leaf[pick],dry,d()*.8),P:[[x,y,z],[x+D[0]*.5+cos(b)*w,y+D[1]*.5,z+D[2]*.5-sin(b)*w],[x+D[0],y+D[1],z+D[2]],[x+D[0]*.5-cos(b)*w,y+D[1]*.5,z+D[2]*.5+sin(b)*w]]})}});
  return {stalks,leaves};
}
export function herbs(o){
  const t=new Thing(),{stalks,leaves}=bunch(o),{stem}=species['drying-herbs'];
  // Thinner than any slack: a stalk is never thinned, or it would vanish.
  for(const line of stalks)t.rod(line,.0013,{n:2,cap:false,give:0,kind:'fibre',tint:stem});
  const corner=t.p.length/3,run=t.i.length;
  // Both faces, each with its own light.
  for(const {j,tone,P} of leaves)for(const s of [1,-1]){const [u,v]=[1,2].map(q=>P[q].map((c,i)=>c-P[0][i])),G=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=s/Math.hypot(...G),N=G.map(c=>c*l),k=P.map(p=>t.point(p,N,[p[0]*3,p[1]*3,p[2]*3+j],tone,STUFF.fibre));if(s>0)t.i.push(k[0],k[1],k[2],k[0],k[2],k[3]);else t.i.push(k[0],k[2],k[1],k[0],k[3],k[2])}
  t.part(corner,run,0);
  for(let k=0;k<4;k++)t.rod(Array.from({length:9},(_,i)=>{const a=i/8*tau;return [sin(a)*.0125,-.004+k*.004+.001*sin(a),cos(a)*.0125]}),.0022,{sides:5,n:12,cap:false,kind:'fibre',tint:string});t.rod([[0,.01,0],[.004,.06,0],[0,.11,0]],.0018,{sides:4,n:5,kind:'fibre',tint:string});return t}
/** The same bunch in corner colours, for furniture built with a MeshBuilder. */
export function paintHerbs(m,x,y,z,{turn=0,...o}={}){
  const {stalks,leaves}=bunch(o),stem={aux:linear(species['drying-herbs'].stem)},bast={aux:linear(string)};
  m.push().translate(x,y,z).rotateY(turn);
  for(const line of stalks)tube(m,(t,o)=>{const k=t<.5?0:1,f=2*t-k;for(let q=0;q<3;q++)o[q]=line[k][q]+(line[k+1][q]-line[k][q])*f},.0017,2,3,stem);
  for(const {P:[a,b,c,d],tone} of leaves){m.quadP(a,b,c,d,tone);m.quadP(a,d,c,b,tone)}
  tube(m,(t,o)=>{o[0]=o[2]=0;o[1]=.014-.030*t},t=>.011+.003*sin(PI*t),2,7,bast);tube(m,(t,o)=>{o[0]=.004*sin(PI*t);o[1]=.01+.10*t;o[2]=0},.0022,2,3,bast);
  m.pop();
}

/** One fruit in corner colours: axis upright, or laid over by `lie`. The far form of a room (m.light) gets fewer corners. */
export function paintFruit(m,kind,x,y,z,{turn=0,lie=0,s=1,pick=0}={}){
  const {r,line,few,neck}=forms[kind],rows=m.light?line.filter((q,i)=>!(i%2)||i===line.length-1):line,n=m.light?5:few;
  const list=tones[kind],skin=linear(list[pick%list.length]),stalk=neck?linear(neck):skin;let last;
  m.push().translate(x,y,z).rotateY(turn).rotateX(lie).scale(r*s);
  rows.forEach(([q,h],j)=>{
    const a=rows[Math.max(0,j-1)],b=rows[min(rows.length-1,j+1)],up=b[1]-a[1],out=a[0]-b[0],k=Math.max(0,min(1,(h-.55)/.6))*.75;
    const tint=i=>skin.map((v,c)=>(v+(stalk[c]-v)*k)*(.94+.08*sin(i*2.3+pick)));
    const ring=q?Array.from({length:n},(_,i)=>{const e=i/n*tau,C=cos(e),S=sin(e);return m.v(C*q,h,S*q,C*up,out,S*up,tint(i))}):Array(n).fill(m.v(0,h,0,0,h,0,tint(0)));
    // Where a row is a single point the strip closes into a fan.
    if(last)for(let i=0;i<n;i++){const o=(i+1)%n;if(ring[i]!==ring[o])m.t(last[i],ring[i],ring[o]);if(last[i]!==last[o])m.t(last[i],ring[o],last[o])}
    last=ring;
  });
  m.pop();
}
/** n of a kind in a dish whose floor lies at y in the middle and rises by `rise` a metre towards the rim. */
export function dishOf(m,kind,x,y,z,n,{R=.05,rise=.2,seed=0}={}){
  const {r}=forms[kind],put=(a,d,up,i)=>paintFruit(m,kind,x+sin(a)*d,y+rise*d+r*up,z+cos(a)*d,{turn:a+1.2+i*2.4,lie:1.15+.25*sin(i*3.1+seed),s:.94+.10*sin(i*5.3+seed),pick:i*3+seed});
  // Small fruit lies about, one deep. Large fruit makes a ring with the rest on top.
  if(r<.012){for(let i=0;i<n;i++)put(i*2.39996+seed,R*sqrt((i+.5)/n),.95,i);return}
  const ring=min(n,Math.floor(tau*R/(2.1*r)),n>5?5:n);
  for(let i=0;i<n;i++)i<ring?put(i*tau/ring+seed,R,.95,i):put(i*tau/(n-ring)+seed+.6,n-ring>1?R*.42:0,2.35,i);
}
