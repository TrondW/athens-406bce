// Work in the potters' yard: painters under an awning, clay in its basins,
// a wedging slab, and fired ware packed for the road. Metres, front to +z.
//
// Sources: the potters and painters on the Caputi hydria and the Penteskouphia
// plaques; Noble, The Techniques of Painted Attic Pottery (1988); Papadopoulos,
// Ceramicus Redivivus (Hesperia Suppl. 31, 2003) for test pieces and wasters.
// The layout of this yard is conjectural.
import {TorusGeometry} from 'three';
import {kit} from './small-kit.js';
import {sheet,stool,hydria,lekythos} from './kerameikos-kit.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],glaze=[.016,.014,.014],clay=[.46,.20,.093],fired=[.50,.215,.09],raw=[.31,.185,.105],wet=[.17,.095,.055],
  slip=[.21,.115,.066],dull=[.085,.05,.036],poros=[.50,.42,.30],linen=[.56,.50,.38],willow=[.27,.175,.078],rush=[.30,.245,.11],straw=[.52,.39,.17],hemp=[.41,.31,.17],red=[.36,.05,.032],soot=[.024,.021,.019],water=[.12,.085,.055];
const tau=Math.PI*2;
const shapes={
  krater:[[0,0],[.50,0],[.52,.035],[.40,.07],[.20,.11],[.24,.16],[.60,.27],[.80,.44],[.86,.60],[.88,.80],[.96,.94],[1.03,.965],[1.02,1],[.92,.985],[.80,.80]],
  pelike:[[0,0],[.46,0],[.47,.04],[.40,.06],[.62,.17],[.70,.30],[.64,.46],[.46,.64],[.34,.78],[.36,.90],[.50,.965],[.50,1],[.40,.985],[.28,.85]],
  amphora:[[0,0],[.40,0],[.41,.035],[.30,.06],[.44,.20],[.62,.42],[.64,.54],[.52,.66],[.28,.75],[.24,.80],[.25,.90],[.38,.965],[.38,1],[.29,.985],[.19,.86]],
};
const reachAt=(p,b)=>{const i=Math.max(1,p.findIndex((q,j)=>j>4&&q[1]>=b));const [r,y]=p[i-1],[s,z]=p[i];return r+(s-r)*(z===y?0:(b-y)/(z-y))};
// Red-figure pot. stage 0: figures only sketched on raw clay. 1: ground
// filled in with slip, still matt. 2: fired, glossy black and orange.
export function redFigure(k,x,y,z,h,{form='krater',stage=2,turn=0,scene=0}={}){
  const p=shapes[form],w=h*(form==='krater'?.48:.52),body=stage===2?fired:raw,dark=stage===2?glaze:dull,n=26;
  const P=(a,b,out=0)=>{const r=reachAt(p,b)*w+out,t=a+turn;return [x+r*Math.sin(t),y+b*h,z+r*Math.cos(t)]};
  // The field behind the figures has its own fine net, so they cut into it.
  const wall=(from,to,c,rows=10)=>sheet(k,n,rows,(u,v)=>P(u*tau,to+(from-to)*v),c,.03);
  const low=form==='krater'?.27:.17,high=form==='krater'?.88:.64;
  k.turn([...p.filter(q=>q[1]<=low).map(([r,b])=>[r*w,b*h]),[reachAt(p,low)*w,low*h]],stage?dark:body,[x,y,z],[],n);
  wall(low,high,stage?dark:body);
  k.turn([[reachAt(p,high)*w,high*h],...p.filter(q=>q[1]>high).map(([r,b])=>[r*w,b*h]),...(form==='krater'?[[.7*w,.6*h],[.3*w,.3*h],[0,.25*h]]:[[.2*w,.8*h]])],stage?dark:body,[x,y,z],[],n);
  const line=(pts,c,t=.0045)=>k.cord(pts.map(([a,b])=>P(a,b,.0008)),t*h,c,Math.max(4,pts.length*2),3);
  const flat=(rows,c,o=.0011)=>sheet(k,4,rows.length-1,(u,v)=>{const [a,b,e]=rows[Math.round((1-v)*(rows.length-1))];return P(a+(b-a)*u,e,o)},c,.03);
  // Meander below, tongues or laurel above.
  for(const b of [low+.035,low+.075])line(Array.from({length:25},(_,i)=>[i/24*tau,b]),stage?fired:dark,.005);
  for(let i=0;i<28;i++){const a=i/28*tau;line([[a,low+.043],[a,low+.066],[a+.13,low+.066],[a+.13,low+.052],[a+.06,low+.052]],stage?fired:dark,.0032);const b=high-.02;flat([[a,a+.05,b-.012],[a-.01,a+.09,b],[a+.05,a+.10,b+.012]],stage?fired:dark)}
  const s=high-low-.18,base=low+.095,ink=stage?fired:dark,fold=stage?glaze:dark;
  const person=(a,d,sit)=>{
    const Y=v=>base+v*s,X=v=>a+v*.42*d,row=(l,r,v)=>[Math.min(X(l),X(r)),Math.max(X(l),X(r)),Y(v)];
    if(stage){flat(sit?[row(-.30,.26,0),row(-.26,.30,.22),row(-.30,.34,.40),row(-.24,.10,.52),row(-.16,.14,.72),row(-.10,.10,.80)]:[row(-.22,.26,0),row(-.17,.22,.25),row(-.18,.17,.48),row(-.14,.16,.70),row(-.09,.09,.80)],ink);
      flat([row(-.06,.05,.79),row(-.10,.09,.86),row(-.10,.12,.92),row(-.07,.07,.99)],ink)}
    else line([[X(-.22),Y(0)],[X(-.17),Y(.3)],[X(-.15),Y(.7)],[X(-.06),Y(.8)],[X(-.09),Y(.93)],[X(.02),Y(1)],[X(.11),Y(.92)],[X(.05),Y(.8)],[X(.15),Y(.7)],[X(.17),Y(.4)],[X(.24),Y(0)]],dark,.006);
    line([[X(-.09),Y(.88)],[X(-.10),Y(.95)],[X(0),Y(1.0)],[X(.08),Y(.965)]],stage?glaze:dark,.012);line([[X(.05),Y(.905)],[X(.09),Y(.902)]],fold,.004);
    for(let i=0;i<5;i++){const q=-.13+.07*i;line([[X(q),Y(.66)],[X(q*1.1+.02),Y(.4)],[X(q*1.5+.03),Y(.03)]],fold,.003)}line([[X(-.15),Y(.5)],[X(0),Y(.47)],[X(.16),Y(.52)]],fold,.0035);
    line([[X(.1),Y(.70)],[X(.3),Y(.60)],[X(.44),Y(.72)]],ink,.018);
  };
  const reachy=form==='krater'?.62:.75;
  person(-reachy,1,scene%2);person(reachy*.98,-1,false);
  if(scene%3===0){line([[0,base+.02],[0,base+s*.95]],ink,.007);k.ball(.022*h/.4,ink,P(0,base+s*.97,.002),[1,1.4,.4],[0,turn,0],1)}
  else if(scene%3===1){flat([[-.09,.09,base+s*.02],[-.04,.04,base+s*.12],[-.07,.07,base+s*.36],[-.11,.11,base+s*.42]],ink)}
  else {flat([[-.11,.11,base+s*.45],[-.13,.13,base+s*.56],[-.11,.11,base+s*.67]],ink);line([[-.07,base+s*.56],[.07,base+s*.56]],fold,.005)}
  const grip=(a,b0,b1,o)=>k.cord([P(a,b0),P(a,b0+.03,o),P(a,(b0+b1)/2,o*1.3),P(a,b1-.02,o),P(a,b1)],.024*h,stage?dark:body,12,6);
  if(form==='krater')for(const e of [-1,1])k.cord([P(e*Math.PI/2-.35,.62),P(e*Math.PI/2-.30,.70,.05*h/.4),P(e*Math.PI/2,.76,.075*h/.4),P(e*Math.PI/2+.30,.70,.05*h/.4),P(e*Math.PI/2+.35,.62)],.028*h,stage?dark:body,14,6);
  else for(const e of [-1,1])grip(e*Math.PI/2,form==='pelike'?.52:.62,.93,.05*h/.4);
}
const cup=(k,x,y,z,c=glaze,flip=false)=>{const p=[[0,0],[.042,0],[.043,.007],[.012,.018],[.012,.05],[.05,.062],[.105,.09],[.128,.122],[.122,.122],[.09,.092],[0,.064]];k.turn(flip?p.map(([r,b])=>[r,.122-b]).reverse():p,c,[x,y,z],[],20);
  const b=flip?.028:.10;for(const e of [-1,1])k.cord([[x+e*.108,y+b,z-.035],[x+e*.168,y+b+.012,z-.022],[x+e*.168,y+b+.012,z+.022],[x+e*.108,y+b,z+.035]],.006,c,8,5)};
const brush=(k,a,b)=>{k.rod(a,b,.004,pale,5);const d=[0,1,2].map(i=>b[i]+(b[i]-a[i])*.16);k.rod(b,d,.005,glaze,5,.001)};

export const pottersModels={
  painters(k){
    const w=2.15,d=1.25,h=2.15;
    for(const x of [-w,0,w])for(const z of [-d,d])k.rod([x,-.25,z],[x+k.rng.range(-.03,.03),h+(z<0?.32:0),z],.045,bark,8);
    for(const [z,y] of [[-d,h+.32],[d,h]])k.rod([-w-.2,y,z],[w+.2,y,z],.036,wood,7);
    for(let i=0;i<62;i++){const x=-w-.2+(2*w+.4)*i/61,e=k.rng.range(-.13,.13);k.rod([x,h+.40,-d-.24+e],[x+k.rng.range(-.03,.03),h+.03,d+.3+e],.021,i%4?rush:straw,5,.015)}
    for(const z of [-.7,0,.7])k.rod([-w-.2,h+.235-.13*z+.02,z],[w+.2,h+.235-.13*z+.02,z],.012,hemp,5);
    // Two painters' places: a turntable each, slip, brushes, a pot half done.
    for(const [i,x] of [-1.05,1.0].entries()){
      k.turn([[0,0],[.17,0],[.16,.05],[.06,.10],[.055,.36],[.17,.40],[.0,.40]],wood,[x,0,.35],[],18);k.turn([[0,.405],[.21,.405],[.215,.425],[.205,.44],[0,.44]],pale,[x,0,.35],[],26);
      redFigure(k,x,.44,.35,i?.42:.36,{form:i?'pelike':'krater',stage:i?1:1,scene:i,turn:Math.PI-.2+.4*i});
      stool(k,x+.03,0,-.42,.1*i,i?red:[.06,.125,.27]);
      const s=i?1:-1;k.box(.42,.035,.34,pale,[x+s*.5,.36,.12]);for(const a of [-1,1])for(const b of [-1,1])k.rod([x+s*.5+a*.16,0,.12+b*.12],[x+s*.5+a*.15,.35,.12+b*.11],.014,wood,5);
      for(const [q,c,r] of [[-.11,dull,.05],[.03,slip,.042],[.13,red,.034]])k.turn([[0,.006],[r*.7,0],[r,.03],[r*.93,.032],[r*.6,.012]],clay,[x+s*.5+q,.378,.05],[],14),k.turn([[0,.022],[r*.85,.024]],c,[x+s*.5+q,.378,.05],[],14);
      for(let j=0;j<4;j++)brush(k,[x+s*.5-.12+.05*j,.386,.27],[x+s*.5-.06+.05*j,.386,.14]);
    }
    // Behind them a shelf: sketched, painted and finished pots together.
    for(const y of [.55,1.2]){k.box(3.9,.04,.38,pale,[0,y,-d+.18]);for(const x of [-1.9,0,1.9])k.box(.06,y,.34,wood,[x,y/2,-d+.18])}
    for(const [i,[form,stage]] of [['krater',0],['amphora',1],['pelike',0],['krater',1],['pelike',1]].entries())redFigure(k,-1.55+.78*i,.57,-d+.18,.38,{form,stage,scene:i,turn:.15*(i%3-1)});
    for(let i=0;i<11;i++)i%3===2?lekythos(k,-1.75+.35*i,1.22,-d+.18,.27,{style:i,turn:.2}):cup(k,-1.75+.35*i,1.22,-d+.18,i%2?raw:dull,i%2===0);
  },
  // Dug clay is stirred into water, run off from basin to basin and left to
  // thicken. Sand stays behind in the first.
  basins(k){
    for(const [i,[x,y]] of [[-1.95,.46],[0,.32],[1.95,.18]].entries()){
      const w=.92,d=.98,t=.16;for(const s of [-1,1]){k.box(2*w,y+.3,t,poros,[x,(y-.3)/2,s*d]);k.box(t,y+.3,2*d-t,poros,[x+s*(w-t/2),(y-.3)/2,0])}
      sheet(k,14,10,(u,v)=>{const q=(u-.5)*2*(w-t),e=(v-.5)*2*(d-t/2);return [x+q,y-.13+(i===2?.016*Math.sin(q*9+e*5):.004*Math.sin(q*6)),e]},[water,slip,raw][i],i===2?.12:.03);
      sheet(k,30,1,(u,v)=>{const a=Math.min(3.999,u*4),j=Math.floor(a),f=a-j,c=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],p=c[j],q=c[j+1];return [x+(p[0]+(q[0]-p[0])*f)*(w-t+-.004),y-.13+.09*v+.012*Math.sin(u*70),(p[1]+(q[1]-p[1])*f)*(d-t/2-.004)]},slip);
      if(i<2)k.box(.34,.05,.16,clay,[x+w+.05,y-.06,.3],[0,0,-.16]);
      // Drying cracks and thumbed lumps on the thickest.
      if(i===2)for(let j=0;j<16;j++){const a=x+k.rng.range(-.6,.6),b=k.rng.range(-.8,.8);k.cord([[a,y-.112,b],[a+k.rng.range(-.2,.2),y-.11,b+k.rng.range(-.2,.2)],[a+k.rng.range(-.35,.35),y-.112,b+k.rng.range(-.35,.35)]],.005,wet,6,3)}
    }
    k.rod([-2.2,.3,.2],[-1.35,1.55,.95],.021,pale,7);k.box(.26,.03,.15,wood,[-2.24,.27,.17],[.3,.5,.5]);
    hydria(k,-3.0,0,.75,.46,{glazed:false});hydria(k,-3.12,0,.25,.42,{glazed:false,turn:2});
  },
  // Lumps under a wet cloth, a slab to knead on, a wire to cut with.
  wedging(k){
    k.box(1.25,.5,.72,poros,[0,.25,0]);k.box(1.32,.09,.8,poros.map(v=>v*.9),[0,.54,0]);sheet(k,16,10,(u,v)=>[(u-.5)*1.15,.588+.004*Math.sin(u*20)*Math.sin(v*15),(v-.5)*.68],slip,.12);
    k.ball(.15,raw,[-.25,.69,.02],[1.35,.8,.95],[0,.3,0],2);k.ball(.115,raw,[.15,.67,-.08],[1,.82,1],[],2);k.ball(.115,raw,[.33,.66,.12],[1,.75,1.05],[0,1,0],2);for(let i=0;i<4;i++)k.ball(.012,wet,[-.3+.05*i,.80,.09],[1.2,.5,2.6],[0,.2,0],1);
    k.cord([[-.05,.60,.28],[.12,.60,.31],[.3,.60,.27]],.0025,soot,8,3);for(const x of [-.05,.3])k.rod([x,.60,.25],[x,.60,.32],.01,pale,6);
    for(let i=0;i<46;i++){const a=i*2.4,q=.62*Math.sqrt(i/46);k.ball(k.rng.range(.10,.17),i%3?raw:wet,[1.45+Math.cos(a)*q,.07+.52*(1-q/.62),Math.sin(a)*q*.85],[1.1,.8,1],[i,i,0],1)}
    sheet(k,14,14,(u,v)=>{const a=(u-.5)*1.15,b=(v-.5)*1.05,q=Math.hypot(a,b/.85);return [1.32+a,Math.max(.03,.20+.54*(1-q/.62)+.025*Math.sin(a*17+b*9)),b]},linen,.05);
    k.turn([[0,0],[.15,0],[.2,.14],[.22,.24],[.2,.24],[.17,.12],[0,.03]],clay,[-.95,0,.15],[],18);k.turn([[0,.19],[.195,.19]],water,[-.95,0,.15],[],18);k.ball(.05,[.42,.29,.11],[-.88,.22,.12],[1.3,.6,1],[],1);
  },
  // Fired ware packed in straw for the port, and the waster heap: warped
  // pots, sherds, and draw pieces with a hole to hook them from the kiln.
  packed(k){
    for(const [i,x] of [-1.5,-.35].entries()){
      for(const y of [.1,.3,.5])for(const s of [-1,1]){k.box(1.0,.13,.03,pale,[x,y,s*.33]);k.box(.03,.13,.66,pale,[x+s*.49,y,0])}for(const a of [-1,1])for(const b of [-1,1])k.box(.055,.62,.055,wood,[x+a*.47,.31,b*.31]);
      k.box(.94,.02,.6,straw.map(v=>v*.5),[x,.42,0]);for(let j=0;j<110;j++){const a=x+k.rng.range(-.46,.46),b=k.rng.range(-.29,.29),q=k.rng.range(0,3.1);k.rod([a,.45+k.rng.range(0,.05),b],[a+Math.cos(q)*.16,.47+k.rng.range(0,.09),b+Math.sin(q)*.16],.004,j%3?straw:rush,3,.002)}
      if(i)for(let j=0;j<6;j++)cup(k,x-.3+.3*(j%3),.47,-.14+.28*(j/3|0),glaze,true);else for(let j=0;j<2;j++)redFigure(k,x-.22+.44*j,.42,0,.38,{form:j?'amphora':'pelike',scene:j+1,turn:.2*j});
    }
    redFigure(k,.62,0,.12,.46,{form:'krater',scene:2,turn:-.15});redFigure(k,.55,0,-.42,.42,{form:'amphora',scene:0,turn:.1});
    for(let i=0;i<150;i++){const a=i*2.4,q=.75*Math.sqrt(i/150),y=.30*(1-(q/.75)**1.5)+k.rng.range(-.02,.03),c=[clay,glaze,fired,raw][i%4],s=k.rng.range(.03,.085);k.box(s*1.4,.007,s,c,[1.72+Math.cos(a)*q,y,Math.sin(a)*q*.8],[k.rng.range(-.7,.7),a*3,k.rng.range(-.7,.7)])}
    k.turn([[0,0],[.06,0],[.13,.08],[.15,.19],[.11,.26],[.12,.29],[.10,.29],[.09,.25]],soot,[1.6,.26,.1],[.9,.3,.5],14);cup(k,1.95,.17,.18,[.12,.09,.075]);
    for(let i=0;i<5;i++)k.add(new TorusGeometry(.024,.009,5,12),i%2?fired:glaze,[1.05+.07*i,.012,.55+.03*(i%2)],[Math.PI/2,0,0]);k.rod([1.0,.012,.68],[1.75,.02,.74],.007,soot,5);
  },
};
export const pottersModel=kind=>{const k=kit('potters/'+kind);pottersModels[kind](k);return k.done()};
