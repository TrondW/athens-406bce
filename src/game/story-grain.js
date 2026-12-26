// What the grain road puts down for its scenes: Chrysis' table on the morning
// when meal costs double, and Nauson's boat on the beach with her forty sacks.
// Sacks, wood and rope are the port's own (world/port-cargo.js).
import * as THREE from 'three/webgpu';
import {trays,sack,openSack,stool} from '../world/port-cargo.js';
import {boat,pile,light,strand,beach} from '../life/grain/ashore.js';
import {table,market,pitch,sack as open} from '../life/grain/queue.js';
const group=k=>{const g=new THREE.Group();for(const p of k.done()){const m=new THREE.Mesh(p.geometry,p.material);m.castShadow=m.receiveShadow=m.userData.castShadow=true;g.add(m)}return g};

/** A plank table, the measure on it, a heap of groats in a cloth, and the last open sack. All in her frame: x along the table, z towards whoever is buying. */
export function counter(_,S){
  const k=trays('counter'),{w,d,h}=table,[tu,tv]=table.at,lies=(u,v)=>S.cast.ground(...market.at(u,v))-S.cast.ground(...pitch),on=(u,v)=>k.move(new THREE.Matrix4().makeTranslation(0,lies(u,v),0));
  for(let i=0;i<3;i++)k.box('wood',w,.032,d/3-.006,i%2?'pine':'oak',[tu,h-.016,tv+(i-1)*d/3]);
  for(const x of [-1,1]){for(const z of [-1,1])k.rod('wood',[tu+x*(w/2-.05),lies(tu+x*w/2,tv)-.02,tv+z*(d/2-.02)],[tu+x*(w/2-.15),h-.03,tv+z*(d/2-.09)],.021,'oak',8);k.rod('wood',[tu+x*(w/2-.09),.26,tv-.17],[tu+x*(w/2-.09),.26,tv+.17],.012,'oak',6)}
  // The measure, not quite full, with the stick that levels it.
  k.turn('clay',[[0,.006],[.062,.004],[.068,.012],[.076,.075],[.079,.130],[.073,.131],[.069,.075],[.060,.020],[0,.018]],'buff',[tu-.16,h,tv+.02],[0,0,0],28);
  k.turn('food',[[0,.108],[.040,.103],[.070,.092]].reverse(),'barley',[tu-.16,h,tv+.02],[0,0,0],20);
  k.rod('wood',[tu-.36,h+.010,tv+.10],[tu-.08,h+.010,tv+.17],.009,'willow',7);
  // The cloth on which it is poured out.
  k.add('cloth',new THREE.CylinderGeometry(.170,.182,.010,22),'flax',[tu+.24,h+.005,tv+.02],[0,.4,0],[1,1,.86]);
  k.turn('food',[[.128,0],[.090,.026],[.045,.050],[0,.060]],'barley',[tu+.24,h+.008,tv+.02],[0,0,0],20,[1,1,.88]);
  on(...open);openSack(k,open[0],open[1],'barley',.92);
  k.turn('clay',[[0,.44],[.042,.44],[.050,.47],[.056,.50],[.050,.50],[.040,.455],[0,.455]],'clay',[open[0]+.05,.04,open[1]+.02],[.25,0,.15],16);
  // Two more, empty, folded over one another.
  on(open[0],open[1]-.62);
  for(const [i,y] of [[0,.03],[1,.075]])k.add('cloth',new THREE.BoxGeometry(.52,.040,.36),i?'flax':'sack',[open[0]-.10+.04*i,y,open[1]-.62],[0,.2+.25*i,.02]);
  return group(k);
}

/** The barber's stool, when nobody is sitting on it. */
export function seat(){const k=trays('barber');stool(k,0,0);return group(k)}

/** Forty sacks as they were put down, and the lamp behind them. */
export function sacks(_,S,lamp){
  const k=trays('ashore'),y0=S.cast.ground(...beach);
  pile.forEach(([u,v,l],i)=>{const [x,z]=strand.at(u,v),up=l==='low'?-.13:l==='seat'?.125:l*.295;sack(k,x-beach[0],S.cast.ground(x,z)-y0+up,z-beach[1],(i%2)*Math.PI+k.rng.range(-.09,.09),i%7===3?'flax':'sack')});
  const g=group(k);
  g.lit=S=>{const [x,z]=strand.at(light[0],light[1]);lamp(S,'ashore',g,x-beach[0],S.cast.ground(x,z)-y0+light[2],z-beach[1])};return g;
}

// ---- the boat ----
// Double-ended, a mast that comes down, four oars and two at the stern: small
// enough to be rowed over the sunk hulls at the mouth, and big enough for this.
const L=boat.long/2,B=boat.wide/2,half=t=>B*Math.pow(Math.max(0,1-Math.pow(Math.abs(t),2.5)),.72),keel=t=>.62*Math.pow(Math.abs(t),5),rail=t=>.74+(t>0?.44:.34)*Math.pow(Math.abs(t),2.4);
const skin=(t,s,side,off=0)=>{const a=s*Math.PI/2,b=Math.max(0,half(t)-off),y=keel(t)+off,h=rail(t)-y;return [L*t,y+h*Math.pow(1-Math.cos(a),.92),side*b*Math.pow(Math.sin(a),.72)]};
/** One plank from stem to stern: from s0 to s1 round the section. */
function plank(s0,s1,side,off,out){
  const n=44,m=3,p=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)p.push(...skin(-.995+1.99*i/n,s0+(s1-s0)*j/m,side,off));
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(...(side*out>0?[a,b,a+1,b,b+1,a+1]:[a,a+1,b,b,a+1,b+1]))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function hull(){
  const k=trays('nauson'),N=8,at=(t,s,side,off)=>skin(t,s,side,off);
  for(const side of [-1,1])for(let i=0;i<N;i++){
    k.add('wood',plank(i/N+.004,(i+1)/N-.004,side,0,1),i===N-1?'madder':i<4?'tar':'dark');
    if(i%2===0)k.add('wood',plank(i/N,(i+2)/N,side,.035,-1),'oak');
  }
  // Rail, keel, stem and stern: she turns up at both ends.
  for(const side of [-1,1])k.cord(Array.from({length:21},(_,i)=>at(-.985+1.97*i/20,1,side,.010)),.030,'oak',60,8,'wood');
  const post=(e,h)=>Array.from({length:12},(_,i)=>{const s=i/11,t=e*(.62+.40*Math.min(1,s*1.35));return [L*t+e*(s>.74?.16*(s-.74)/.26:0),keel(Math.min(1,Math.abs(t)))-.02+(s>.74?(h-.60)*(s-.74)/.26:0),0]});
  k.cord([[-L*.62,keel(.62)-.02,0],[0,-.02,0],[L*.62,keel(.62)-.02,0]],.040,'dark',30,8,'wood');
  k.cord(post(1,1.72),.042,'dark',34,8,'wood');k.cord(post(-1,1.95),.042,'dark',34,8,'wood');
  // Ribs, floor, benches.
  for(let i=0;i<9;i++){const t=-.72+.18*i;for(const side of [-1,1])k.cord([.10,.34,.58,.80,.97].map(s=>at(t,s,side,.050)),.022,'oak',12,6,'wood')}
  for(let i=0;i<4;i++)k.box('wood',L*1.12,.020,.17,'pine',[0,.155,(i-1.5)*.185]);
  for(const t of [-.56,-.22,.12,.46]){const [,y,z]=at(t,.80,1,.06);k.box('wood',.22,.036,2*Math.abs(z),'pine',[L*t,y,0])}
  // Mast and yard lie along the benches, with the sail rolled round the yard.
  k.rod('wood',[-L*.78,.64,.24],[L*.70,.70,.18],.052,'pine',10,.036);k.rod('wood',[-L*.60,.66,-.16],[L*.60,.70,-.14],.030,'willow',8);
  k.cord(Array.from({length:9},(_,i)=>[L*(-.52+.13*i),.70+.02*Math.sin(i*2.1),-.15+.02*Math.cos(i*1.7)]),.082,'flax',40,9,'cloth');
  for(let i=0;i<6;i++)k.add('rope',new THREE.TorusGeometry(.088,.008,5,16),'rope',[L*(-.46+.184*i),.70,-.15],[0,Math.PI/2,0]);
  // Four oars, two shipped on each side, and the steering oars drawn up.
  for(const side of [-1,1]){
    for(const [i,x] of [[0,-.9],[1,.5]]){const z=side*(.62-.10*i),y=.62+.03*i;k.rod('wood',[x-1.75,y,z],[x+1.15,y+.03,z*.96],.024,'pine',8,.021);k.box('wood',.62,.016,.125,'pine',[x+1.42,y+.036,z*.95],[.12*side,0,.01])}
    const [x,y,z]=at(-.80,1,side,-.05);k.rod('wood',[x+.35,y+.62,z],[x-.42,y-.60,z+side*.05],.026,'oak',8);k.box('wood',.13,.62,.020,'oak',[x-.53,y-.76,z+side*.055],[0,0,-.56]);
    // The eye with which she finds her way.
    const [ex,ey,ez]=at(.80,.86,side,-.004),[fx,,fz]=at(.84,.86,side,-.004),turn=Math.atan2(-(fz-ez),fx-ex);
    for(const [r,c,f,o] of [[.082,'marble','stone',0],[.040,'black','wood',.006]]){const e=new THREE.CylinderGeometry(r,r,.012,24).rotateX(Math.PI/2);e.rotateY(turn);k.add(f,e,c,[ex,ey,ez+side*o])}
  }
  return k;
}
/** Her nose on the sand, her stern afloat. The point is the one at which the keel touches. */
export function ashore(_,S){
  const [u,v]=boat.bow,[x,z]=strand.at(u,v),y0=S.cast.ground(x,z),g=new THREE.Group(),b=group(hull()),t=.62,reach=L*(1+t);
  // The bow points at the land, which is where v comes from.
  const pitch=Math.atan2(y0+boat.draught,reach);b.rotation.set(0,Math.PI/2,0);const tilt=new THREE.Group();tilt.rotation.x=pitch;b.position.set(0,-keel(t),L*t);tilt.add(b);g.add(tilt);
  // A line to a stone, higher up.
  const k=trays('line'),far=[-1.5,-2.2],[fx,fz]=strand.at(u+far[0],v+far[1]),fy=S.cast.ground(fx,fz)-y0;
  k.cord([[0,.98,-L*.40],[-.35,.42,-L*.40-.35],[-.9,fy*.6+.02,-1.75],[far[0]+.05,fy+.06,far[1]+.05]],.014,'rope',30,6);
  k.ball('stone',.19,'stone',[far[0],fy+.05,far[1]],[1.2,.7,1],[.2,.4,.1],2);
  g.add(group(k));return g;
}
