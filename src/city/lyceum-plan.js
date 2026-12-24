// The ground plan of the Lyceum, outside the wall to the east, between the end
// of the road from the city and the Ilissos.
//
// Known: a sanctuary of Apollo Lykeios with an exercise ground, an undressing
// room and a covered track (Plato, Euthydemos 271-273), a spring close by
// (Strabo 9.1.19), open ground wide enough for the army and the cavalry to
// draw up (Aristophanes, Peace 351-357; Xenophon, Hellenika 1.1.33 and
// Hipparchikos 3.6-7). Nothing of the fifth century has been excavated, so
// where each part lies and how large it is, is conjecture. The wrestling school
// dug up in Rigillis Street is a century younger and is left out.
//
// A frame of its own: u along the race track to the east-north-east, v across
// it towards the river. `lyceumPoint(u,v)` gives world x and z.
export const lyceumFrame={x:1473,z:-258,yaw:.587};
const c=Math.cos(lyceumFrame.yaw),s=Math.sin(lyceumFrame.yaw);
export const lyceumPoint=(u,v)=>[lyceumFrame.x+c*u+s*v,lyceumFrame.z-s*u+c*v];
export const lyceumLocal=(x,z)=>{const a=x-lyceumFrame.x,b=z-lyceumFrame.z;return [c*a-s*b,s*a+c*b]};

// The stade of 600 Attic feet of 29.6 cm, between the starting sill and the end.
export const STADE=600*.296;
export const track={start:4,end:4+STADE,v:18,width:7.4};
const run=u=>94.9+.006*u;

// Level ground. [u0,u1,v0,v1, height or height along u, width of the bank]
export const terraces=[
  {id:'sanctuary',u:[5,39.4],v:[-38,-8],h:96.4,bank:9},
  {id:'forecourt',u:[6,30],v:[-5,12],h:95.5,bank:7},
  {id:'gymnasium',u:[27.5,113],v:[-2.5,10.6],h:95.6,bank:8},
  {id:'wrestling ground',u:[39.6,113],v:[-18.5,10.6],h:95.6,bank:9},
  {id:'fountain',u:[-6,4.6],v:[-20.5,-10.5],h:96.25,bank:6},
  {id:'horses',u:[-15,-1],v:[1,11],h:95.55,bank:7},
  {id:'race track',u:[-6,190],v:[12.6,23.4],h:run,bank:7},
  {id:'turf bank',u:[42,148],v:[26.7,29.6],h:u=>run(u)+.75,bank:3.6},
  {id:'drill ground',u:[-28,26],v:[27,44.5],h:94.3,bank:8},
];
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
/** The graded height at a point of the frame, over the natural height `base`. */
export function gradedAt(u,v,base){
  let sum=0,all=0,most=0;
  for(const t of terraces){
    const du=Math.max(t.u[0]-u,0,u-t.u[1]),dv=Math.max(t.v[0]-v,0,v-t.v[1]),d=Math.hypot(du,dv);
    if(d>=t.bank)continue;
    const h=typeof t.h==='number'?t.h:t.h(Math.min(t.u[1],Math.max(t.u[0],u)));
    if(d<=0)return h;
    const q=1-d/t.bank,k=q*q/d;sum+=k*h;all+=k;most=Math.max(most,ease(q));
  }
  return all?base+(sum/all-base)*most:base;
}

// Trodden ways: [points, width]. The road from the city ends at the first point.
export const lyceumPaths=[
  {id:'avenue',width:4.6,pts:[[-32.5,-35.9],[-27.5,-33.4],[-18.5,-25],[-9.5,-15],[-3,-7.5],[6,-2.6],[13,1.5],[22,3.6],[29.6,4.4]]},
  {id:'temple way',width:2.6,pts:[[20.4,2.8],[21,-4],[21,-13],[20.8,-19.5],[20.6,-25]]},
  {id:'fountain way',width:2.4,pts:[[-4.5,-9],[-1.4,-11.4],[.6,-13.4]]},
  {id:'to the horses',width:2.6,pts:[[4,-2.8],[-2,2],[-5,6.4]]},
  {id:'to the start',width:3.2,pts:[[14,2.6],[11,9],[8,14]]},
  {id:'to the drill ground',width:3,pts:[[3,-3],[-5,10],[-9.5,20],[-8,30]]},
  {id:'front walk',width:2.6,pts:[[28,10.9],[60,11.2],[110,11.2],[128,8.5],[150,9.4],[180,11]]},
  {id:'back way',width:2.4,pts:[[22,-6],[36,-4.6],[41,-6],[44,-10.6],[56,-3.6],[68,-4],[84,-5],[100,-5.5],[114,-6]]},
  {id:'grove walk',width:2.8,pts:[[41,-10],[41.6,-20],[46,-26.4],[60,-30.6],[80,-31],[104,-30.8],[119,-27],[123,-14],[121,2],[116,10]]},
  {id:'spring path',width:1.8,pts:[[98,-30.8],[100.4,-33],[101.6,-34.8]]},
  {id:'river path',width:2.2,pts:[[-14,42],[4,46.5],[24,45.4],[36,37],[60,33.6]]},
];
// Water from the spring runs along the slope to the wash place.
export const lyceumRunnel=[[103.4,-36.5],[92,-36.2],[72,-35.8],[56,-33.4],[47.5,-27.5],[45.2,-20.5],[45,-17.3]];
/** Closed outlines nobody plants in: buildings, sand, track, drill ground. [u0,u1,v0,v1] */
const kept=[[101,109,-40,-33.4],[28,106,-1,9.6],[47,70,-17.5,-1],[38,50,-18.5,-8],[7,30,-6,12],[-8,190,12,24.6],[-29,27,27,45],[-6,6,-20,-11],[-13,-1,2,10]];

/** Whether a world place is built on, trodden or a way: nothing planted for the wider country stays here. */
export function lyceumBuilt(x,z,m=0){
  const [u,v]=lyceumLocal(x,z);if(u<-46||u>206||v<-62||v>58)return false;
  return kept.some(([a,b,c,d])=>u>a-m&&u<b+m&&v>c-m&&v<d+m)||u>5-m&&u<39+m&&v>-38-m&&v<-8+m||lyceumPaths.some(p=>fromLine(u,v,p.pts)<p.width/2+m)||fromLine(u,v,lyceumRunnel)<.7+m;
}

const from=(p,q,r)=>{const [a,b]=q,[e,f]=r,dx=e-a,dz=f-b,t=Math.max(0,Math.min(1,((p[0]-a)*dx+(p[1]-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(p[0]-a-dx*t,p[1]-b-dz*t)};
export const fromLine=(u,v,pts)=>{let d=Infinity;for(let i=1;i<pts.length;i++)d=Math.min(d,from([u,v],pts[i-1],pts[i]));return d};
// The Ilissos, from geo/attic-waters.js, in this frame.
export const riverLine=[[1850,-375],[1729,-381],[1553,-264],[1465,-117]].map(([x,z])=>lyceumLocal(x,z));
export const toRiver=(u,v)=>fromLine(u,v,riverLine);

// The trees, each with a reason. Kimon-like rows of planes give shade to walks
// and water; olives stand on the dry upper ground; white poplars and elms on the
// damp side by the river; bays belong to Apollo.
const wob=(i,k)=>Math.sin(i*2.399+k*1.7);
function row(kind,u0,v0,u1,v1,step,scale=1,sway=.7){
  const L=Math.hypot(u1-u0,v1-v0),n=Math.round(L/step);
  return Array.from({length:n+1},(_,i)=>({u:u0+(u1-u0)*i/n+sway*wob(i,u0),v:v0+(v1-v0)*i/n+sway*wob(i+3,v0),kind:Array.isArray(kind)?kind[(i*5+Math.round(u0)+400)%kind.length]:kind,scale:scale*(1+.11*wob(i+7,v0+u0))}));
}
// The last stretch of the road from the gate of Diochares.
const roadIn=[[1250,-322],[1360,-286],[1432,-271]].map(([x,z])=>lyceumLocal(x,z));
let trees;
export function lyceumTrees(){
  if(trees)return trees;
  const all=[
    // The avenue from the end of the road, and shade for the horses.
    ...row('plane',-26,-40.5,-5.5,-22.5,8.8,1.02),...row('plane',-31,-27,-11,-6.5,9.2,1.0),
    ...row(['plane','elm'],-17,-2,-17,12,7.4,1.0),{u:-5,v:12.6,kind:'plane',scale:1.05},{u:1.6,v:9.6,kind:'plane',scale:.95},
    // Forecourt: one great plane by the way in, and one at the corner of the room.
    {u:24.6,v:9.4,kind:'plane',scale:1.12},{u:9.2,v:-3.4,kind:'plane',scale:.92},
    // In the sanctuary: bays round the temple and an old olive by the altar.
    ...[[8.9,-33.6],[13.6,-34.4],[8.9,-16.6],[13.8,-14.2],[34.8,-34],[35,-21.4]].map(([u,v],i)=>({u,v,kind:'laurel',scale:.86+.06*(i%4)})),
    {u:30.6,v:-15,kind:'oliveA',scale:.95},{u:28.6,v:-31.2,kind:'oliveB',scale:.8},
    // Behind the sanctuary.
    ...row(['plane','elm','plane'],0,-42,38,-42.5,8.6,.98),...row(['oliveA','oliveB'],-6,-50,40,-50.5,8.2,.96),...row(['elm','plane'],1.2,-37,1,-24.5,6.2,.9,.4),
    // Three rows along the runnel, the shade of the walks.
    ...row('plane',52,-22.6,110,-22.6,8.3,1.05),...row(['plane','plane','elm'],52,-41,112,-41,8.4,1.05),...row('plane',70,-26.7,112,-27,9.1,.95),
    ...row(['oliveA','oliveB','oliveB'],44,-50,122,-50,8.1,1),...row(['oliveB','oliveA'],48,-58.4,120,-58.4,8.6,.98),
    // Between the wrestling ground and the first row.
    ...row(['plane','oliveB'],74,-14.4,110,-14.6,7.6,.94),
    // East of the covered track: elms and planes over benches.
    ...row(['elm','plane','poplar'],116.6,-19,117,5,8,.98),...row(['plane','elm'],127,-22,127.4,4,8.4,1.05),...row(['elm','oliveA','plane'],136,-26,136,4,8.6,1),...row(['oliveA','oliveB'],145.5,-24,145.5,4,8,1),
    ...row(['oliveB','oliveA','plane'],122,8.4,186,8,8.6,.95,.5),...row(['oliveA','oliveB'],154,-1.4,190,-1,8.8,1),...row(['oliveB','oliveA'],154,-11,190,-11,8.8,1),...row(['oliveB','oliveA','elm'],130,-34,186,-34,9,1),...row(['oliveA','oliveB'],132,-44,188,-44,9,1),...row(['oliveB','oliveA'],155,-22,190,-22,9,1),
    // Shade behind the turf bank, thinning to poplars at the water.
    ...row(['poplar','plane','poplar','elm'],38,32.2,152,31.2,6.9,.96,.4),
    ...row(['poplar','willow'],48,41,64,34.6,6.5,.9,.3),
    // Round the drill ground.
    ...row(['elm','oliveA','plane'],-33.5,20,-33.5,50,7.8,1),...row(['poplar','plane'],-27,49.4,18,49.6,7.4,.98),...row(['oliveA','elm','oliveB'],-42,14,-42,54,8.4,1),
    {u:30.5,v:28.6,kind:'elm',scale:.95},{u:32,v:36.6,kind:'plane',scale:1.02},{u:30.6,v:45.4,kind:'poplar',scale:.95},
    ...row(['plane','elm'],-16,24.2,2,25,9,.88,.2),
    // Between the avenue and the drill ground.
    ...row(['oliveA','oliveB','elm'],-26,-14,-26,12,7.6,.96),...row(['oliveB','oliveA'],-35,-18,-35,10,8.2,1),...row(['oliveB','oliveA'],-44,-20,-44,6,8.4,1),
    // The finish.
    ...row(['plane','elm','plane'],193.5,4,193.5,28,7.8,.98),...row(['oliveA','oliveB'],202,-20,202,24,8.6,1),
    // Myrtles and pomegranates beside the walks.
    ...[[41,-23.6],[63.6,-33.6],[86,-33.4],[125.4,-8],[119.6,-3.4],[-10.4,-23.2],[-23.6,-19.8],[113.6,-9],[36.6,12]].map(([u,v],i)=>({u,v,kind:i%3===1?'pomegranate':'myrtle',scale:.86+.08*(i%3)})),
  ];
  // Beyond the walks the ground of the god goes on as open olive rows, thinner
  // outward, with elms and poplars where the river is near.
  const wide=[];
  for(let v=-126,j=0;v<=104;v+=9.6,j++)for(let u=-112,i=0;u<=222;u+=10.4,i++){
    if(v>-61&&v<54&&u>-52&&u<204)continue;
    const [x,z]=lyceumPoint(u,v),far=Math.hypot((x-1535)/205,(z+296)/155),k=Math.abs(wob(i*3+j*11,1.3)),d=toRiver(u,v);
    if(far>1||k>1.12-.45*far)continue;
    wide.push({u:u+(j%2)*4.4+1.3*wob(i+j*7,2),v:v+1.1*wob(i*2+j,5),kind:d<17?(i+j)%3?'poplar':'elm':(i*2+j)%9===0?'elm':(i+j*2)%3?'oliveA':'oliveB',scale:.98+.13*wob(i+j*3,3)});
  }
  trees=[];
  for(const t of all.concat(wide)){
    const bush=t.kind==='myrtle'||t.kind==='pomegranate',r=bush?.9:1.5;
    if(toRiver(t.u,t.v)<6.6)continue;
    if(t.kind!=='laurel'&&!bush&&kept.some(([a,b,c,d])=>t.u>a-r&&t.u<b+r&&t.v>c-r&&t.v<d+r)&&!(t.u===24.6||t.u===9.2||t.u===1.6||t.u===-5||t.u>27))continue;
    if(fromLine(t.u,t.v,roadIn)<4.6||lyceumPaths.some(p=>fromLine(t.u,t.v,p.pts)<p.width/2+(bush?.5:.9))||fromLine(t.u,t.v,lyceumRunnel)<1)continue;
    if(trees.some(q=>Math.hypot(q.u-t.u,q.v-t.v)<(bush?2:4.6)))continue;
    const [x,z]=lyceumPoint(t.u,t.v);trees.push({...t,x,z});
  }
  return trees;
}

// Fifteen of them go the way of the other sanctuaries' trees (lost-sites.js), as
// many as the older plan had, so that the seeds of all later trees stay as they were.
const shared=t=>/^(plane|olive[AB])$/.test(t.kind);
export const lyceumSiteTrees=()=>lyceumTrees().filter(shared).slice(0,15);
export const lyceumGrove=()=>{const own=new Set(lyceumSiteTrees());return lyceumTrees().filter(t=>!own.has(t))};

// Ground that feet keep bare, for the grass: [u,v,radius]
export function lyceumWorn(){
  const out=[];
  for(const p of lyceumPaths)for(let i=1;i<p.pts.length;i++){const [a,b]=p.pts[i-1],[e,f]=p.pts[i],n=Math.ceil(Math.hypot(e-a,f-b)/1.6);for(let k=0;k<n;k++)out.push([a+(e-a)*k/n,b+(f-b)*k/n,p.width*.62])}
  for(let u=-4;u<=188;u+=3.4)for(const v of [14.8,17,19,21.2])out.push([u,v,3.7]);
  for(let u=-24;u<=22;u+=5)for(const v of [31,36,41])out.push([u,v,4.6]);
  for(let u=9;u<=28;u+=4)for(const v of [-2.6,2,6.6,10])out.push([u,v,3.4]);
  for(let u=29;u<=107;u+=3)for(const v of [1.6,4.4,7.2])out.push([u,v,3.8]);
  for(let u=50;u<=64;u+=3.5)for(const v of [-14,-10,-6])out.push([u,v,3.6]);
  for(const q of [[44.6,-12.6,3.6],[41,-12.6,2.6],[48,-12.6,2.6],[-1,-13,3],[2,-13,3],[-7,5.6,4.4],[-10.6,5.6,3.4],[25,-25,5.4],[19.5,-25,5],[29.6,-25,4.4],[21,-17.4,3.6],[-16,-26.6,2],[-1,1.6,2.4]])out.push(q);
  // Round the sand, and in front of the seats of the colonnade.
  for(let u=48;u<=70;u+=2.6)for(const v of [-16.6,-3])out.push([u,v,2.4]);for(let v=-15;v<=-4;v+=2.4)for(const u of [48.6,65.6,68])out.push([u,v,2.4]);
  for(let u=46;u<=107;u+=2.4)out.push([u,10.7,2.4]);
  // Little grows at the foot of a big plane.
  for(const t of lyceumTrees())if(t.kind==='plane'&&t.v>-46&&t.v<34)out.push([t.u,t.v,2.1]);
  return out;
}

const sand=[.52,.415,.27];
export const earth=[.37,.285,.185],worn=[.43,.335,.215];
// Bare ground, [name, middle line, width, colour, soft edge, length of the ends]
export const bare=[
  ['race-track',[[-3,track.v],[188.5,track.v]],8.8,sand,.22,2],
  ['forecourt',[[7,2.6],[30.5,3.6]],14.5,earth,.55,4],
  ['horses',[[-14,5.4],[-1.5,5.6]],7.5,earth,.6,3],
  ['drill-ground',[[-28,35.6],[26,35.8]],17,worn,.6,6],
  ['wash-place',[[38.6,-12.4],[52,-12.4]],5.4,earth,.6,2.4],
  ['fountain',[[-5.6,-12.6],[5.6,-12.6]],4.4,earth,.6,2],
  ['altar',[[16.8,-25],[32.4,-25]],10.4,worn,.55,3],
  ['sand-edge',[[45.6,-9.8],[70.4,-9.8]],15.4,earth,.5,3],
  ['room-front',[[29,10.9],[108,10.9]],4.4,earth,.6,3],
  ['room-back',[[28,-3],[107,-3]],3.2,earth,.6,3],
];
