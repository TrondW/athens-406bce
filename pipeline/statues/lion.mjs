// The lion that sits beside the Mother of the Gods, as a mesh for figures.py:
//   node lion.mjs OUT      counts, corners (float32), faces (uint32)
// Units: the lion is about 1.1 high, front towards +z, feet on y = 0. After Attic
// marble lions of the fourth century and the votive reliefs of the Mother, where
// a lion sits upright by the throne; the modelling is ours.
import {writeFileSync} from 'node:fs';
import {lionHead} from '../../src/sculpt/grave-marbles.js';
import {meshRegion} from '../../src/sculpt/bakeutil.js';
import {sd,smin,smax,cone,tube,bezier,mv,mmul,rotX,rotY,rotZ} from '../../src/sculpt/sdf.js';

const HC=[0,.895,.150],K=1.22,turn=mmul(rotX(.06),rotY(-.30));   // towards the visitor, a little aside
const oval=(x,y,z,c,r,m)=>{let q=[x-c[0],y-c[1],z-c[2]];if(m)q=mv(m,...q);return sd.ellipsoid(...q,...r)};
const at=(x,y,z)=>mv(turn,(x-HC[0])/K,(y-HC[1])/K,(z-HC[2])/K);
const head=(x,y,z)=>K*lionHead(...at(x,y,z));
function mane(x,y,z){
  const [a,b,c]=at(x,y,z);
  let d=K*smin(sd.ellipsoid(a,b+.02,c+.085,.185,.20,.125),sd.ellipsoid(a,b+.16,c+.10,.165,.20,.13),.07);
  d=smin(d,oval(x,y,z,[0,.60,.115],[.165,.22,.135]),.07);
  // Flame-shaped locks, row over row, from the face outwards and down the chest.
  const r=Math.hypot(a,b*.92),t=Math.atan2(a,b),row=(r*.75-c*.75+.22)*15,k=Math.floor(row),f=row-k,n=9;
  const u=(t*n/Math.PI/2*2+k*.5+.16*Math.sin(f*2.6)),v=u-Math.floor(u)-.5,w=.46*Math.sqrt(Math.max(0,1-f*f*.92));
  const lock=Math.max(0,1-(v/Math.max(.08,w))**2)*Math.sin(Math.PI*Math.min(1,.18+f*.82));
  return (d-.030*lock-.0040*Math.cos(v*30)*lock)/1.5;
}
function body(x,y,z){
  const s=Math.abs(x);
  let d=cone(x,y,z,[0,.27,-.36],[0,.58,-.02],.175,.165);
  d=smin(d,oval(x,y,z,[0,.52,.05],[.165,.23,.16]),.08);
  d=smin(d,oval(s,y,z,[.125,.60,.06],[.065,.13,.095],rotX(-.2)),.05);           // shoulder
  d=smin(d,cone(s,y,z,[.118,.50,.09],[.118,.27,.115],.072,.048),.035);
  d=smin(d,cone(s,y,z,[.118,.27,.115],[.118,.07,.145],.046,.036),.02);
  d=smin(d,oval(s,y,z,[.118,.285,.128],[.044,.045,.040]),.02);                   // wrist
  d=smin(d,sd.roundBox(s-.120,y-.040,z-.185,.050,.036,.068,.030),.025);
  for(let i=-1.5;i<=1.5;i++){d=smin(d,sd.ellipsoid(s-.120-i*.026,y-.036,z-.250+.006*i*i,.0145,.030,.036),.006);d=smin(d,sd.ellipsoid(s-.120-i*.026,y-.020,z-.288+.006*i*i,.005,.009,.012),.003)}
  d=smin(d,oval(s,y,z,[.150,.235,-.235],[.088,.185,.205],rotX(.35)),.045);       // haunch
  d=smin(d,cone(s,y,z,[.185,.175,-.075],[.200,.060,-.22],.058,.042),.03);
  d=smin(d,cone(s,y,z,[.200,.048,-.25],[.205,.042,.00],.042,.040),.025);
  for(let i=-1.5;i<=1.5;i++)d=smin(d,sd.ellipsoid(s-.206-i*.024,y-.034,z-.048+.006*i*i,.0135,.028,.034),.006);
  d=smax(d,-cone(s,y,z,[.232,.30,-.03],[.222,.10,-.17],.010,.006),.03);          // fold in front of the thigh
  for(let i=0;i<4;i++)d+=.0035*Math.exp(-((cone(s,y,z,[.17,.55-.045*i,-.11-.048*i],[.16,.38-.030*i,-.07-.050*i],.001,.001)/.013)**2)); // ribs
  d=smin(d,cone(x,y,z,[0,.69,-.09],[0,.43,-.42],.018,.018),.05);                 // spine
  d=smin(d,tube(x,y,z,bezier([.03,.13,-.50],[.22,.02,-.60],[.36,.05,-.36],[.300,.045,-.02],12),.030,.021),.02);
  return smin(d,oval(x,y,z,[.298,.045,.015],[.036,.036,.070]),.02);
}
const f=(x,y,z)=>Math.max(-y+.001,smin(smin(body(x,y,z),mane(x,y,z),.022),head(x,y,z),.014));
const g=meshRegion(f,{min:[-.42,-.03,-.68],max:[.44,1.24,.56]},.0068,{smooth:1}),p=g.attributes.position,i=g.index;
writeFileSync(process.argv[2],Buffer.concat([Buffer.from(new Uint32Array([p.count,i.count/3]).buffer),Buffer.from(new Float32Array(p.array).buffer),Buffer.from(new Uint32Array(i.array).buffer)]));
