// Things brought to the graves, the ground of the public funeral, and gear of
// the gate district. Seen from about two metres. Metres, y up, front to +z.
//
// Offerings follow the white-ground lekythoi of the later fifth century:
// women carry flat baskets of ribbons, wreaths and oil flasks to a stele and
// leave them on its steps (Oakley, Picturing Death in Classical Athens, 2004,
// ch. 5). Eggs, pomegranates and terracottas come from graves of the period.
// How many lay on a tomb on one day, and which, is conjectural.
import {BufferAttribute,BufferGeometry,TorusGeometry} from 'three';
import {kit} from './small-kit.js';

const marble=[.66,.63,.57],lime=[.60,.57,.50],poros=[.50,.42,.30],wood=[.20,.125,.066],pale=[.37,.265,.155],cypress=[.30,.17,.085],bark=[.115,.083,.055],
  clay=[.46,.20,.093],buff=[.52,.36,.20],soot=[.024,.021,.019],glaze=[.018,.016,.016],bronze=[.30,.19,.07],white=[.70,.66,.57],linen=[.56,.50,.38],
  willow=[.27,.175,.078],rush=[.30,.245,.11],straw=[.52,.39,.17],earth=[.17,.11,.066],hemp=[.41,.31,.17],leaf=[.07,.125,.042],olive=[.13,.17,.09],
  red=[.36,.05,.032],blue=[.06,.125,.27],ochre=[.50,.31,.085],plum=[.17,.04,.075],hair=[.05,.028,.016],hide=[.205,.098,.044];
const dyes=[red,blue,white,plum,ochre],tau=Math.PI*2;

// A free sheet given by its corners. f(u,v) returns a point.
export function sheet(k,nu,nv,f,c,shade=.05){
  const p=[],q=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(...f(i/nu,j/nv));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;q.push(a,a+nu+1,a+1,a+1,a+nu+1,a+nu+2)}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(q);g.computeVertexNormals();
  k.add(g,c,[],[],1,shade);
}
// Woven ribbon along a path of [x,y,z], broad side across `side`, with fringe.
function taenia(k,pts,side,w,c,{fringe=true}={}){
  const n=pts.length-1;
  sheet(k,2,n,(u,v)=>{const p=pts[Math.round(v*n)],s=(u-.5)*w;return [p[0]+side[0]*s,p[1]+side[1]*s,p[2]+side[2]*s]},c);
  if(!fringe)return;
  const a=pts[n],b=pts[n-1],d=[0,1,2].map(i=>a[i]-b[i]),l=Math.hypot(...d)||1;
  for(let i=0;i<5;i++){const s=(i/4-.5)*w*.9,p=[0,1,2].map(j=>a[j]+side[j]*s);k.rod(p,p.map((v,j)=>v+d[j]/l*.045+side[j]*(i-2)*.003),.0022,c,3,.001)}
}
// Laid over the front edge at height 0 and depth z, hanging down.
export function hanging(k,x,z,drop,w,c,lean=0){
  const pts=[];for(let i=0;i<=4;i++)pts.push([x+k.rng.range(-.01,.01)-lean*.2*(1-i/4),.006+.012*Math.sin(i*2),z-.34*(1-i/4)]);
  pts.push([x,.002,z+.012]);
  for(let i=1;i<=7;i++){const t=i/7;pts.push([x+lean*t*.25+.012*Math.sin(t*9+x*7),-drop*t,z+.016+.018*Math.abs(Math.sin(t*7+x*5))])}
  taenia(k,pts,[1,0,0],w,c);
  // Stripes woven along the borders.
  taenia(k,pts.map(([a,b,e])=>[a,b+.0025,e+.0025]),[1,0,0],w*.28,c===white?red:c===ochre?plum:ochre,{fringe:false});
}
export function garland(k,x,y,z,r=.13,{tilt=0,yaw=0,flowers=0}={}){
  const at=(a,q=r)=>{const u=Math.cos(a)*q,v=Math.sin(a)*q;return [x+u*Math.cos(yaw),y+v*Math.sin(tilt),z+v*Math.cos(tilt)-u*Math.sin(yaw)]};
  k.cord(Array.from({length:9},(_,i)=>at(i/8*tau)),.007,bark,20,4);
  const n=Math.round(r*190);
  for(let i=0;i<n;i++){
    const a=i/n*tau,o=at(a,r+(i%2?.016:-.014)),l=k.rng.range(.8,1.15);
    k.ball(.021*l,i%3?leaf:olive,[o[0],o[1]+.007+.006*(i%3),o[2]],[1.75,.28,.62],[k.rng.range(-.5,.5),-a+(i%2?.6:-.6)+Math.PI/2,0],0);
    if(flowers&&i%4===0)k.ball(.013,[white,ochre,[.42,.07,.13]][i/4%3|0],at(a).map((v,j)=>v+(j===1?.017:0)),[1,.7,1],[],0);
  }
}
const profile=h=>[[0,0],[h*.115,0],[h*.12,h*.022],[h*.105,h*.04],[h*.05,h*.055],[h*.052,h*.075],[h*.115,h*.12],[h*.143,h*.2],[h*.150,h*.58],[h*.152,h*.62],[h*.135,h*.645],[h*.055,h*.69],[h*.041,h*.72],[h*.038,h*.84],[h*.05,h*.87],[h*.082,h*.90],[h*.092,h*.985],[h*.088,h],[h*.07,h],[h*.04,h*.93]];
// White-ground oil flask, 25 to 40 cm. Black foot, neck and mouth, a white
// wall, and a scene in matt red and black outline facing `turn`.
export function lekythos(k,x,y,z,h=.32,{turn=0,style=0,plain=false,tipped=0}={}){
  const p=profile(h),r=h*.150+.0006,cs=Math.cos(turn),sn=Math.sin(turn);
  const put=q=>{let [a,b,c]=q;if(tipped){[b,c]=[c*Math.sin(-tipped)+b*Math.cos(tipped),c*Math.cos(tipped)+b*Math.sin(tipped)];b+=h*.15*Math.sin(tipped)}return [x+a*cs+c*sn,y+b,z-a*sn+c*cs]};
  const spin=(rows,c)=>{const n=13;sheet(k,n,rows.length-1,(u,v)=>{const [q,e]=rows[Math.round(v*(rows.length-1))],a=u*tau;return put([q*Math.sin(a),e,q*Math.cos(a)])},c,.03)};
  spin(p.slice(0,7).reverse(),glaze);spin(p.slice(6,11).reverse(),plain?clay:white);spin(p.slice(10,13).reverse(),plain?glaze:white);spin(p.slice(12).reverse(),glaze);
  const s=[0,1,2,3,4,5].map(i=>{const a=i/5*2.7;return put([-(h*.035+h*.10*Math.sin(a)),h*(.86-.235*i/5),0])});k.cord(s,h*.013,glaze,9,5);
  if(plain)return;
  // Figures as brushed lines on the round wall: a along it, b upwards, in units of h.
  const line=(pts,c,w=.0045)=>k.cord(pts.map(([a,b])=>{const t=a*h/r;return put([(r+.0004)*Math.sin(t),b*h,(r+.0004)*Math.cos(t)])}),h*w,c,Math.max(4,pts.length*2),3);
  const flat=(pts,c)=>sheet(k,3,pts.length-1,(u,v)=>{const [a,b,e]=pts[Math.round(v*(pts.length-1))],t=(a+(b-a)*u)*h/r;return put([(r+.0009)*Math.sin(t),e*h,(r+.0009)*Math.cos(t)])},c,.03);
  for(const b of [.215,.60])line(Array.from({length:7},(_,i)=>[-.2+.4*i/6,b]),soot,.006);
  for(let i=0;i<11;i++)line([[-.19+.036*i,.585],[-.175+.036*i,.585],[-.175+.036*i,.572]],soot,.003);
  // The grave stone on its steps, with ribbons tied round it.
  line([[-.045,.232],[.045,.232]],red);for(const e of [-1,1])line([[e*.028,.25],[e*.026,.50]],red);line([[-.036,.25],[.036,.25]],red);line([[-.032,.50],[.032,.50]],red);for(const e of [-1,1])line([[e*.032,.50],[0,.545]],red);
  flat([[-.027,.027,.388],[-.027,.027,.37]],style%2?blue:red);flat([[-.027,.027,.445],[-.027,.027,.43]],plum);line([[.01,.37],[.018,.335],[.014,.30]],style%2?blue:red,.006);
  const person=(a,s,robe)=>{
    flat([[a-.012,a+.016,.475],[a-.027,a+.03,.44],[a-.022,a+.024,.38],[a-.034,a+.036,.235]].map(([p,q,e])=>[Math.min(p,q),Math.max(p,q),e]),robe);
    line([[a-.014,.48],[a-.016,.51],[a,.528],[a+.015,.508],[a+.013,.48]],hair,.007);
    line([[a+s*.016,.46],[a+s*.052,.425],[a+s*.074,.45]],red);for(const e of [-.018,.004,.02])line([[a+e*.6,.43],[a+e*1.5,.245]],soot,.003);
  };
  person(-.125,1,[red,ochre,blue][style%3]);person(.125,-1,[plum,[.33,.30,.22],ochre][style%3]);
  if(style%2)line([[-.06,.445],[-.05,.43],[-.035,.445],[-.05,.455],[-.06,.445]],glaze,.006);
}
export function pomegranate(k,x,y,z,r=.042,open=false){
  k.ball(r,[.33,.055,.035],[x,y+r*.92,z],[1,.93,1],[0,x*9,0],2);
  for(let i=0;i<6;i++){const a=i/6*tau;k.rod([x+Math.cos(a)*r*.2,y+r*1.75,z+Math.sin(a)*r*.2],[x+Math.cos(a)*r*.36,y+r*2.15,z+Math.sin(a)*r*.36],r*.12,[.30,.09,.035],4,.001)}
  if(open)for(let i=0;i<14;i++){const a=i*2.4,q=r*.6*Math.sqrt(i/14);k.ball(r*.17,[.36,.012,.02],[x+Math.cos(a)*q*.8,y+r*.95+Math.sin(a)*q,z+r*.88],[1,1,.8],[],0)}
}
const egg=(k,x,y,z,a=0)=>k.ball(.024,white,[x,y+.021,z],[1.25,.93,.93],[0,a,0],2);
// The flat, wide basket of the lekythoi, with sashes over its edge.
export function kaneon(k,x,y,z,{seed=0,r=.25}={}){
  for(let i=0;i<5;i++)k.add(new TorusGeometry(r*(.72+.07*i),.0125,5,26),i%2?willow:rush,[x,y+.014+.021*i,z],[Math.PI/2,0,0],1,.12);
  k.turn([[0,.016],[r*.72,.018]],willow.map(v=>v*.7),[x,y,z],[],24);
  // Three upright points of the kanoun.
  for(let i=0;i<3;i++){const a=i/3*tau+.4;k.cord([[x+Math.cos(a)*r*.98,y+.08,z+Math.sin(a)*r*.98],[x+Math.cos(a)*r*1.06,y+.15,z+Math.sin(a)*r*1.06],[x+Math.cos(a)*r*.94,y+.215,z+Math.sin(a)*r*.94]],.009,willow,7,5)}
  for(let i=0;i<4;i++){
    const a=i*1.7+seed,c=dyes[(i+seed)%5],s=Math.sin(a),e=Math.cos(a),pts=[];
    for(let j=0;j<=3;j++)pts.push([x+e*r*.9*j/3,y+.075+.035*(j===3)+.01*i,z+s*r*.9*j/3]);
    for(let j=1;j<=4;j++)pts.push([x+e*(r*1.04+.02*Math.sin(j+i)),y+.105-Math.min(.095,.05*j*.6),z+s*(r*1.04+.02*Math.sin(j+i))]);
    taenia(k,pts,[-s,0,e],.036,c,{fringe:false});
  }
  garland(k,x-.05,y+.10,z+.02,.09,{flowers:seed%2});
  lekythos(k,x+.10,y+.06,z-.02,.21,{turn:.5,style:seed,tipped:1.35});
  pomegranate(k,x-.03,y+.055,z-.10,.038);egg(k,x+.02,y+.06,z+.13);egg(k,x+.075,y+.06,z+.14,1);
}
export function hydria(k,x,y,z,h=.42,{glazed=true,turn=0}={}){
  const r=h*.30,c=glazed?glaze:clay,p=[[0,0],[r*.48,0],[r*.5,h*.03],[r*.34,h*.06],[r*.62,h*.2],[r*.97,h*.47],[r,h*.58],[r*.86,h*.68],[r*.45,h*.76],[r*.34,h*.82],[r*.34,h*.94],[r*.56,h*.985],[r*.55,h],[r*.4,h*.985],[r*.27,h*.9]];
  k.turn(p.slice(0,5),c,[x,y,z],[],20);k.turn(p.slice(4,7),glazed?clay.map((v,i)=>[.50,.215,.09][i]):clay,[x,y,z],[],20);k.turn(p.slice(6),c,[x,y,z],[],20);
  if(glazed)for(const b of [.21,.585])k.turn([[r*(b<.3?.63:1.004),h*b],[r*(b<.3?.66:1.0),h*(b+.018)]],red,[x,y,z],[],20);
  const at=(a,q,b)=>[x+Math.cos(a+turn)*q,y+b,z-Math.sin(a+turn)*q];
  for(const s of [0,Math.PI])k.cord([at(s-.28,r*.94,h*.60),at(s-.16,r*1.2,h*.645),at(s+.16,r*1.2,h*.645),at(s+.28,r*.94,h*.60)],h*.019,c,8,5);
  k.cord([at(Math.PI/2,r*.42,h*.95),at(Math.PI/2,r*.95,h*.94),at(Math.PI/2,r*1.02,h*.8),at(Math.PI/2,r*.86,h*.66)],h*.019,c,9,5);
}
// Folding stool with a cushion, left by someone who sat with the dead.
export function stool(k,x,y,z,yaw,c=red){
  const cs=Math.cos(yaw),sn=Math.sin(yaw),at=(a,b,q)=>[x+a*cs+q*sn,y+b,z-a*sn+q*cs];
  for(const e of [-.17,.17])for(const s of [-1,1])k.cord([at(s*.19,.012,e),at(s*.07,.16,e),at(-s*.10,.31,e),at(-s*.2,.41,e)],.013,wood,8,6);
  for(const s of [-1,1])k.rod(at(s*.2,.41,-.21),at(s*.2,.41,.21),.015,wood,7);
  sheet(k,6,4,(u,v)=>at((u-.5)*.4,.415-.035*Math.sin(u*Math.PI),(v-.5)*.36),hide);
  k.ball(.16,c,at(0,.43,0),[1.15,.26,.98],[0,yaw,0],2);
}
// A child's things: feeder jug, wheeled horse and jointed doll.
function childsThings(k,x,y,z){
  k.turn([[0,0],[.022,0],[.045,.025],[.047,.05],[.03,.075],[.024,.083],[.036,.10],[.03,.10],[.02,.088]],clay,[x,y,z],[],16);k.cord([[x+.028,y+.095,z],[x+.06,y+.085,z],[x+.046,y+.045,z]],.0045,glaze,6,4);
  k.rod([x-.04,y+.045,z],[x-.07,y+.072,z],.008,clay,6,.004);
  const hx=x+.2,hz=z+.02;for(const s of [-1,1])for(const e of [-1,1]){k.turn([[0,.007],[.027,.006],[.027,-.006],[0,-.007]],clay,[hx+s*.05,y+.027,hz+e*.036],[Math.PI/2,0,0],14);k.rod([hx+s*.05,y+.027,hz+e*.02],[hx+s*.043,y+.1,hz+e*.012],.011,buff,6)}
  k.ball(.036,buff,[hx,y+.112,hz],[1.75,.86,.78],[],2);k.rod([hx+.045,y+.12,hz],[hx+.082,y+.19,hz],.021,buff,7,.014);k.ball(.02,buff,[hx+.10,y+.193,hz],[1.6,.85,.75],[0,0,-.5],1);k.cord([[hx-.06,y+.12,hz],[hx-.085,y+.10,hz],[hx-.08,y+.06,hz]],.006,soot,6,4);
  for(const t of [-.02,.015])k.turn([[.036,0],[.0365,.008]],red,[hx+t,y+.112,hz],[0,0,Math.PI/2],12);
  const dx=x-.2;k.ball(.026,buff,[dx,y+.022,z],[1,.72,1.7],[0,.4,0],2);k.ball(.021,buff,[dx-.03,y+.026,z-.065],[1,1,1],[],2);k.ball(.022,hair,[dx-.034,y+.032,z-.072],[1.05,.95,.95],[],1);for(const s of [-1,1]){k.rod([dx+s*.012+.012,y+.013,z+.035],[dx+s*.018+.035,y+.01,z+.115],.0085,buff,6);k.rod([dx+s*.028-.02,y+.02,z-.03],[dx+s*.045,y+.01,z+.03],.0065,buff,6)}
}
// Hair cut in mourning, tied with a thread.
const lock=(k,x,y,z)=>{for(let i=0;i<9;i++)k.cord([[x-.03,y+.012+.002*(i%3),z+.002*i],[x+.03,y+.014,z+.003*i-.01],[x+.09+.004*i,y+.008,z+.012*Math.sin(i)]],.0035,hair,7,3);k.rod([x-.005,y+.012,z-.012],[x-.005,y+.014,z+.02],.007,red,5)};

export const giftSites={
  // What lies on a family tomb. y = 0 is the platform top. w and d are half
  // sizes of the top, ledge the drop to the lower course, step its middle line.
  tomb(k,{w,d,ledge,step,shrine,scale=1,variant,left,right,loose}){
    const inner=(shrine?1.18:.72)*scale+.12,front=loose?.95:(shrine?.70:.36)*scale+.2,edge=d-.03,rng=k.rng;
    const lane=(Math.max(front,.4)+edge-.16)/2;
    // Ribbons knotted round the stone's own base, below the figures.
    const bw=(shrine?2.07:1.26)*scale,bd=(shrine?1.17:.60)*scale,by=(shrine?.41:.36)*scale;
    if(!loose)for(const [i,c] of [dyes[variant%5],dyes[(variant+2)%5]].entries()){
      const y=by-.05+.065*i,o=.012;
      sheet(k,16,1,(u,v)=>{const t=u*4,j=Math.min(3,Math.floor(t)),q=t-j,a=bw/2+o,b=bd/2+o,p=[[-a,b],[a,b],[a,-b],[-a,-b],[-a,b]],m=p[j],n=p[j+1];return [m[0]+(n[0]-m[0])*q,y+.02-.04*v+.004*Math.sin(u*40),m[1]+(n[1]-m[1])*q]},c);
      const x=(i?.28:-.3)*bw*.7,z=bd/2+.03;for(const s of [-1,1]){k.cord([[x,y,z],[x+s*.05,y+.035,z+.015],[x+s*.085,y,z+.01],[x+s*.04,y-.014,z+.012],[x,y,z]],.007,c,12,4);taenia(k,[[x,y,z],[x+s*.03,y-.08,z+.022],[x+s*.045,y-.16,z+.016],[x+s*.04,Math.max(.012,y-.25),z+.03]],[1,0,0],.03,c)}
    }
    // Sashes over the front edge, at the height of a walker's eye.
    const n=2+variant%3;for(let i=0;i<n;i++)hanging(k,(i-(n-1)/2)*(w*1.5/n)+rng.range(-.16,.16),d,rng.range(.38,.78),rng.range(.045,.075),dyes[(i*2+variant)%5],rng.range(-.5,.5));
    // The gifts themselves, in a loose row before the stone.
    const slots=[];for(let x=-inner*.95;x<=inner*.95;x+=.36)slots.push(x);
    slots.forEach((x,i)=>{
      const z=lane+rng.range(-.13,.13),t=(i*3+variant*2)%7;x+=rng.range(-.06,.06);
      if(t<3)lekythos(k,x,0,z,rng.range(.25,.38),{turn:rng.range(-.45,.45),style:i+variant,plain:t===2&&i%2===0,tipped:t===1&&variant%2?1.4:0});
      else if(t===3)garland(k,x,.012,z,.12,{flowers:variant%2});
      else if(t===4){pomegranate(k,x,0,z);pomegranate(k,x+.1,0,z+.04,.037,true);egg(k,x-.08,0,z+.03,.6)}
      else if(t===5){k.turn([[0,0],[.03,0],[.055,.012],[.098,.035],[.1,.046],[.094,.044],[.05,.02],[0,.016]],glaze,[x,0,z],[],18);for(let j=0;j<3;j++)egg(k,x+.035*Math.cos(j*2.1),.016,z+.035*Math.sin(j*2.1),j)}
      else lock(k,x,0,z);
    });
    const side=!left?-1:!right?1:0;
    if(side&&variant%3!==1)kaneon(k,side*Math.min(w-.33,inner+.38),0,Math.min(d-.32,lane+.02),{seed:variant});
    if(variant%4===1)childsThings(k,-side*.32*inner,0,d-.20);
    // Lower course: flasks from earlier visits, one fallen and broken.
    for(let i=0;i<4+variant%3;i++){const x=rng.range(-w*.92,w*.92);i===2?garland(k,x,-ledge+.135,step+.005,.13,{tilt:1.32}):lekythos(k,x,-ledge,step,rng.range(.18,.27),{turn:rng.range(-.7,.7),style:i,plain:i%3===1})}
    const x=rng.range(-w*.6,w*.6);for(let i=0;i<9;i++)k.box(.05,.004,.035,i%3?white:glaze,[x+rng.range(-.14,.14),-ledge+.008,step+rng.range(-.08,.08)],[rng.range(-.2,.2),i*2,.1]);
  },
};
export const giftModel=(key,o)=>{const k=kit('gifts/'+key);giftSites.tomb(k,o);return k.done()};

// ------------------------------------------------- the public funeral
function chest(k,x,y,z,yaw=0,c=cypress,sash=0){
  const cs=Math.cos(yaw),sn=Math.sin(yaw),at=(a,b,q)=>[x+a*cs+q*sn,y+b,z-a*sn+q*cs];
  for(const s of [-1,1]){for(let i=0;i<3;i++)k.box(1.72,.155,.028,c,at(0,.15+.16*i,s*.27),[0,yaw,0]);for(const e of [-1,1])k.box(.07,.62,.07,wood,at(e*.85,.31,s*.27),[0,yaw,0])}
  for(const e of [-1,1])k.box(.028,.48,.5,c,at(e*.85,.31,0),[0,yaw,0]);
  k.box(1.84,.04,.7,c,at(0,.575,0),[0,yaw,0]);for(const s of [-1,1])k.box(1.84,.028,.36,c,at(0,.665,s*.165),[s*.42,yaw,0],);
  for(const e of [-1,1])sheet(k,2,1,(u,v)=>at(e*.9,.595+(v?.15:0)*(1-Math.abs(u-.5)*2),(u-.5)*.68),c);
  const d=dyes[sash%5];for(const e of [-.4,.4])sheet(k,1,8,(u,v)=>{const t=(v-.5)*2,q=t*.375;return at(e+(u-.5)*.07,Math.abs(t)<.92?.755-Math.abs(q)*.42:.45-(Math.abs(t)-.92)*2,Math.sign(t)*Math.min(.372,Math.abs(q)+.01))},d);
  garland(k,...at(0,.76,.02),.15,{flowers:sash%2,yaw});
}
function wheel(k,x,y,z,r=.46){
  k.add(new TorusGeometry(r,.035,6,28),wood,[x,y,z],[],1,.06);k.add(new TorusGeometry(r+.032,.012,4,28),bronze.map(v=>v*.5),[x,y,z],[],1,.04);
  k.turn([[0,.13],[.05,.13],[.075,.06],[.075,-.06],[.05,-.13],[0,-.13]],wood,[x,y,z],[Math.PI/2,0,0],14);
  for(let i=0;i<8;i++){const a=i/8*tau;k.rod([x+Math.cos(a)*.07,y+Math.sin(a)*.07,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],.019,pale,6,.015)}
}
export const kerameikosModels={
  // Thucydides 2.34: the bones of the fallen lie under a tent for two days,
  // and people bring what they wish to their own. On the third day cypress
  // chests, one for each tribe, are carried on wagons, with one empty bier,
  // covered, for the missing. In 406 it would have stood for the drowned of
  // Arginusai too. The day chosen, the tent and its size are conjectural.
  prothesis(k){
    const w=4.3,d=2.3,h=2.25,ridge=3.15;
    for(const x of [-w,-w/3,w/3,w])for(const s of [-1,1]){k.rod([x,-.4,s*d],[x,h,s*d],.045,wood,8);k.rod([x,h-.02,s*d],[x*1.02,-.08,s*(d+1.15)],.009,hemp,4);k.rod([x*1.02,-.2,s*(d+1.13)],[x*1.02,.17,s*(d+1.2)],.022,bark,5)}
    for(const x of [-w,0,w])k.rod([x,-.4,0],[x,ridge,0],.055,wood,8);
    k.rod([-w-.2,ridge+.03,0],[w+.2,ridge+.03,0],.05,wood,8);for(const s of [-1,1])k.rod([-w-.12,h,s*d],[w+.12,h,s*d],.032,pale,6);
    // Cloth hangs in a shallow curve between the poles.
    for(const s of [-1,1]){
      const roof=(u,v)=>{const x=(u-.5)*2*(w+.14),bay=Math.abs(Math.sin(u*Math.PI*3));return [x,ridge+.075+(h-ridge)*v-.17*Math.sin(v*Math.PI)*(.55+.45*bay)-.02*Math.sin(u*31+v*4),s*(.02+(d+.05)*v)]};
      sheet(k,26,9,s>0?roof:(u,v)=>roof(1-u,v),linen);
      sheet(k,40,2,(u,v)=>{const q=s>0?u:1-u,p=roof(q,1);return [p[0],p[1]-.30*v*(1+.10*Math.sin(q*52)),p[2]+s*(.02+.03*Math.sin(q*52)*v)]},red);
    }
    for(const x of [-w-.1,w+.1])sheet(k,8,5,(u,v)=>[x+.03*Math.sin(v*9+u*5),(h+(ridge-h)*(1-Math.abs(u*2-1))-.02)*(1-v)+(h*.62)*v,(u-.5)*2*d*(1-.12*v)],linen.map(v=>v*.93));
    // Rushes on the floor, six chests down the back, the bier in front.
    for(let i=0;i<230;i++){const x=k.rng.range(-w,w),z=k.rng.range(-d,d),a=k.rng.range(0,3.1);k.rod([x,.012,z],[x+Math.cos(a)*.38,.014,z+Math.sin(a)*.38],.005,i%3?rush:straw,3,.003)}
    for(let i=0;i<4;i++){const x=-3.05+2.03*i;for(const s of [-.6,.6])k.box(.12,.14,.66,wood,[x+s,.07,-1.35]);chest(k,x,.12,-1.35,0,cypress,i);for(let j=0;j<3;j++)lekythos(k,x-.5+.45*j+k.rng.range(-.08,.08),0,-.76+k.rng.range(-.05,.05),k.rng.range(.24,.34),{style:i+j,turn:k.rng.range(-.4,.4)})}
    for(const [i,x] of [-1.6,1.6].entries())kaneon(k,x,.02,.15,{seed:i+1});
    // The empty couch, spread with a figured cloth, two cushions and a wreath.
    const by=.62;for(const x of [-.95,.95])for(const s of [-1,1])k.turn([[.045,0],[.03,.05],[.055,.10],[.03,.17],[.04,.36],[.06,.44],[.04,.52],[.055,.62]],wood,[x,0,.95+s*.36],[],12);
    k.box(2.1,.09,.86,wood,[0,by,.95]);k.box(2.02,.12,.8,linen,[0,by+.10,.95]);
    sheet(k,24,14,(u,v)=>{const x=(u-.5)*2.16,q=(v-.5)*2,a=Math.abs(q),z=.95+Math.sign(q)*Math.min(.435,a*.66)+Math.sign(q)*.02*Math.max(0,a-.66)*Math.sin(u*44);return [x,by+.175-Math.max(0,a-.66)*1.15+.008*Math.sin(u*23+v*9),z]},plum);
    for(const s of [-1,1])for(const [y,c] of [[.40,ochre],[.36,white]])sheet(k,24,1,(u,v)=>[(u-.5)*2.16,by-.0+y*.0-.13+(y-.40)*1.2-.028*v,.95+s*(.448+.006*Math.sin(u*44))],c);
    for(let i=0;i<8;i++){const x=-.96+.24*i;k.rod([x,by-.05,1.407],[x+.12,by-.11,1.407],.006,ochre,4);k.rod([x+.12,by-.11,1.407],[x+.24,by-.05,1.407],.006,ochre,4)}
    k.ball(.2,ochre,[-.82,by+.27,.95],[.62,.5,1.75],[],2);k.ball(.18,red,[-.72,by+.36,.95],[.6,.45,1.6],[0,0,.15],2);garland(k,.1,by+.19,.95,.2,{flowers:1});
    for(let i=0;i<5;i++)lekythos(k,-1.25+.62*i,0,1.72+.05*(i%2),k.rng.range(.27,.38),{style:i,turn:k.rng.range(-.3,.3)});
    for(const x of [-2.7,2.7]){hydria(k,x,0,1.6,.45,{turn:x});stool(k,x*1.18,0,.75,-x*.4,x>0?red:blue)}
  },
  // One tribe's chest on its wagon. The oxen are at the trough.
  chestWagon(k){
    k.box(2.7,.07,1.06,pale,[0,.70,0]);for(const s of [-1,1]){k.box(2.8,.12,.09,wood,[0,.66,s*.50]);for(let i=0;i<6;i++)k.rod([-1.25+.5*i,.72,s*.52],[-1.25+.5*i,1.02,s*.56],.018,wood,6);k.rod([-1.35,1.03,s*.56],[1.35,1.03,s*.56],.022,wood,6)}
    for(const x of [-.88,.88]){k.rod([x,.49,-.72],[x,.49,.72],.045,wood,8);for(const s of [-1,1])wheel(k,x,.49,s*.66)}
    k.cord([[1.3,.6,0],[2.1,.52,0],[3.05,.34,.05]],.042,wood,12,7);k.box(.09,.09,1.25,wood,[2.98,.40,.05]);for(const s of [-1,1])k.cord([[2.98,.42,.05+s*.32],[3.12,.30,.05+s*.44],[2.98,.22,.05+s*.54]],.014,hide,8,5);
    chest(k,-.1,.735,0,0,cypress,1);
    for(const s of [-1,1])for(let i=0;i<5;i++){const x=-1.1+.55*i;garland(k,x,.86,s*.585,.10,{tilt:1.4,flowers:i%2})}
    for(let i=0;i<14;i++)k.rod([-1.2+.18*i,.75,-.42],[-1.1+.18*i,.76,.45],.012,leaf,4,.004);
  },
  // A high platform, so that he might be heard as far off as possible
  // (Thucydides 2.34.8). Timber, put up for the day.
  speaker(k){
    const h=1.55;for(const x of [-1.15,0,1.15])for(const z of [-.8,.8]){k.rod([x,-.3,z],[x,h,z],.06,wood,8);if(x<1)k.rod([x,.15,z],[x+1.15,h-.15,z],.028,pale,6)}
    for(let i=0;i<9;i++)k.box(.285,.05,1.95,pale,[-1.2+.3*i,h+.02,0],[0,k.rng.range(-.008,.008),0]);
    for(let i=0;i<5;i++)k.box(.95,.05,.27,pale,[0,h-.27*(i+1),-1.05-.25*i]);for(const s of [-1,1])k.rod([s*.42,h-.02,-.92],[s*.42,.02,-2.35],.05,wood,6);
    for(const s of [-1,1]){k.rod([s*1.2,h,.88],[s*1.2,h+.95,.88],.035,wood,7);k.rod([s*1.2,h+.93,.88],[s*1.2,h+.93,-.85],.026,wood,6);k.rod([s*1.2,h,-.85],[s*1.2,h+.95,-.85],.035,wood,7)}
    k.rod([-1.25,h+.93,.88],[1.25,h+.93,.88],.028,wood,7);
    sheet(k,28,5,(u,v)=>[(u-.5)*2.5,h+.95-.9*v-.10*Math.sin(u*Math.PI*3)**2*v,.92+.035*Math.sin(u*46)*v],blue);sheet(k,28,1,(u,v)=>[(u-.5)*2.5,h+.12-.06*v-.10*Math.sin(u*Math.PI*3)**2*.93,.945+.035*Math.sin(u*46)],ochre);
    for(let i=0;i<4;i++)garland(k,-.93+.62*i,h+.99,.93,.15,{tilt:1.4,flowers:1});
  },
  // ------------------------------------------------- the front door
  // Pots left in turn at the early spout of the Dipylon (Gruben and Müller).
  waterQueue(k){
    for(const [i,[x,z,h]] of [[-.95,.1,.44],[-.55,.02,.40],[-.12,.12,.46],[.30,.0,.42],[.72,.13,.38]].entries())hydria(k,x,0,z,h,{glazed:i%3!==1,turn:i*1.3});
    k.turn([[0,0],[.05,.0],[.115,.012],[.125,.03],[.11,.034],[0,.02]],hemp,[.98,.0,-.15],[],16);k.add(new TorusGeometry(.085,.03,6,16),linen,[-.95,.47,.1],[Math.PI/2,0,0],1,.08);
    hydria(k,.2,.13,.55,.42,{turn:2});
  },
  // Altar in the court of the gate. The one found belongs to Zeus Herkeios,
  // Hermes and Akamas (IG II² 4983, later). An earlier one is conjectural.
  gateAltar(k){
    k.box(1.3,.2,1.1,poros,[0,.08,0]);k.box(1.02,.16,.8,marble,[0,.25,0]);k.box(.86,.66,.64,marble,[0,.66,0]);k.box(.96,.07,.74,marble,[0,1.02,0]);k.box(1.06,.09,.84,marble,[0,1.10,0]);
    for(const s of [-1,1])k.turn([[.09,-.42],[.09,.42]],marble,[s*.44,1.19,0],[Math.PI/2,0,0],14);k.box(.98,.022,.012,blue,[0,1.02,.372]);k.box(.98,.022,.012,red,[0,.985,.372]);
    k.turn([[0,.05],[.12,.04],[.26,.005],[.27,0]],[.22,.205,.19],[0,1.145,0],[],18);for(let i=0;i<7;i++){const a=i*1.9;k.rod([Math.cos(a)*.2,1.17,Math.sin(a)*.17],[-Math.cos(a)*.08,1.21,-Math.sin(a)*.06],.013,soot,5)}
    garland(k,0,.68,.345,.2,{tilt:1.5,flowers:1});for(let i=0;i<9;i++)k.ball(.02,[.18,.012,.008],[.18+.035*i,.93-.012*i*i*.6,.327],[.7,2.2,.2],[],0);
    lekythos(k,.62,.18,.3,.28,{plain:true});k.turn([[0,0],[.04,0],[.05,.012],[.13,.035],[.135,.045],[0,.022]],bronze,[-.6,.18,.3],[],20);
  },
  // Assembly ground of the processions between the two gates. The building
  // called Pompeion is about 400 or later (Hoepfner, Das Pompeion, 1976).
  // Levelled ground, a first bedding trench and dressed blocks before it are
  // plausible late in the fifth century, and conjectural here.
  footings(k){
    const L=4.6;for(const s of [-1,1])sheet(k,40,4,(u,v)=>{const x=(u-.5)*2*L;return [x,[.02,.13,.20,.13,-.02][Math.round(v*4)]*(1+.35*Math.sin(x*3.1+s)+.2*Math.sin(x*7.7)),s*(.62+.95*v+.05*Math.sin(x*4))]},earth,.12);
    k.box(2*L,.05,1.3,earth.map(v=>v*.72),[0,.0,0]);
    for(let i=0;i<6;i++)k.box(1.17,.42,.72,poros,[-L+.65+1.19*i,.18,0],[0,k.rng.range(-.01,.01),0]);k.box(1.17,.42,.72,poros,[2.95,.28,.05],[0,.2,.09]);for(const z of [-.2,.25])k.rod([2.4,.05,z],[3.6,.03,z],.05,bark,8);
    k.box(1.17,.42,.72,poros,[-3.6,.60,0]);
    for(const [x,z] of [[-L,.75],[L,.75],[-L,-.75],[L,-.75]]){k.rod([x,-.2,z],[x,.52,z],.02,pale,6)}for(const z of [-.75,.75])k.rod([-L,.44,z],[L,.44,z],.004,linen,3);
    k.rod([3.4,.52,-.16],[4.35,.05,-.42],.024,wood,6);k.ball(.09,[.055,.05,.047],[3.35,.55,-.15],[1.5,.35,.6]);k.basket(.2,.2,willow,[4.1,.05,1.75],{fill:earth,lump:.05});
    k.box(.7,.02,.05,pale,[-2.4,.82,.1],[0,.5,0]);k.rod([-2.4,.41,.1],[-2.4,.82,.1],.006,wood);
  },
  // Pens for the victims, with water and hay, waiting for the next feast.
  victimPen(k){
    const w=2.6,d=1.7;for(const s of [-1,1]){for(let i=0;i<=5;i++)k.rod([-w+2*w*i/5,-.35,s*d],[-w+2*w*i/5+k.rng.range(-.03,.03),1.25,s*d],.045,bark,7);for(const x of [0,1,2])k.rod([s*w,-.35,-d+d*x],[s*w,1.25,-d+d*x],.045,bark,7)}
    for(const y of [.35,.72,1.08]){for(const s of [-1,1])k.rod([-w-.15,y+k.rng.range(-.03,.03),s*(d+.05)],[(s>0?w-1.25:w)+.15,y+k.rng.range(-.03,.03),s*(d+.05)],.033,pale,6);for(const s of [-1,1])k.rod([s*(w+.05),y,-d-.15],[s*(w+.05),y,d+.15],.033,pale,6);k.rod([w-1.2,y,d+.05],[w-.15,y-.16,d+.75],.03,pale,6)}
    k.box(1.7,.36,.5,poros,[-.9,.18,-d+.45]);k.box(1.46,.012,.3,[.05,.075,.07],[-.9,.365,-d+.45]);
    for(let i=0;i<170;i++){const a=k.rng.range(0,tau),q=Math.sqrt(k.rng.random());const x=1.3+Math.cos(a)*q*.8,z=-.6+Math.sin(a)*q*.6,y=.34*(1-q*q);k.rod([x,y,z],[x+k.rng.range(-.25,.25),y+k.rng.range(-.02,.09),z+k.rng.range(-.25,.25)],.006,i%4?straw:rush,3,.003)}
    for(let i=0;i<3;i++)garland(k,-1.7+.9*i,1.0,d+.11,.13,{tilt:1.45,flowers:1});
  },
  // Benches, trestles, baskets and jars stacked ready for a procession.
  processionGear(k){
    for(let i=0;i<4;i++){k.box(2.1,.05,.36,pale,[-1.2,.10+.29*i,-.2],[0,k.rng.range(-.04,.04),0]);if(i<3)for(const x of [-1.95,-.45])k.box(.07,.24,.3,wood,[x,.245+.29*i,-.2])}
    for(const s of [-1,1])for(const e of [-1,1])k.rod([1.25+s*.75,0,-.1+e*.33],[1.25+s*.66,.72,-.1+e*.1],.027,wood,6);k.box(1.95,.045,.74,pale,[1.25,.74,-.1]);
    sheet(k,22,8,(u,v)=>{const x=.25+u*2.0,q=(v-.5)*2,a=Math.abs(q);return [x,.772-Math.max(0,a-.62)*.8,-.1+Math.sign(q)*Math.min(.385,a*.62)+Math.sign(q)*.018*Math.sin(u*37)*Math.max(0,a-.62)*2]},white);
    kaneon(k,.75,.775,-.08,{seed:1});kaneon(k,1.4,.775,-.12,{seed:3,r:.22});hydria(k,1.95,.775,-.08,.4,{turn:1});
    for(let i=0;i<3;i++)hydria(k,-.05+.42*i,0,.72+.06*(i%2),.46,{glazed:i%2===0,turn:i*2});
    // Boughs for the old men (Xenophon, Symposium 4.17) and torches.
    for(let i=0;i<9;i++){const x=-2.35+.11*i;k.rod([x,.02,.55],[x+.1,1.15,-.38],.011,bark,5);for(let j=0;j<9;j++)k.ball(.03,j%2?olive:leaf,[x+.05+.05*j*.12+k.rng.range(-.07,.07),.52+.075*j,.13-.062*j+k.rng.range(-.05,.05)],[1.8,.3,.6],[j,j*2,0],0)}
    for(let i=0;i<5;i++)k.rod([2.62+.05*i,.02,.3],[2.5+.05*i,1.0,-.35],.028,i%2?pale:straw,7,.036);
    stool(k,2.5,0,.75,.4,blue);
  },
};
export const kerameikosModel=kind=>{const k=kit('kerameikos/'+kind);kerameikosModels[kind](k);return k.done()};
