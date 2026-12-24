// The walled courts in the south-east corner of the Acropolis, the dressed rock
// before them, and the small gifts beside the way there. What is attested and
// what is ours is noted at src/data/summit-east.js, with the places.
import {BoxGeometry,CylinderGeometry,ExtrudeGeometry,Group,LatheGeometry,Mesh,Shape,Vector2} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {lines,write} from '../world/sanctuary-kit.js';
import {statueGeometry} from '../world/sanctuary-statues.js';
import {declareRole} from '../core/roles.js';
import {placeSmall} from '../sculpt/small-things.js';
import {columnGeometry} from './orders.js';
import {MeshBuilder,fbm3,vnoise3} from './geom.js';
import {rockBand,upright} from './entrance-court.js';
import {benchTop,courtPoint,courtWalls,courts,door,eastPath,gate,porchColumns,rockBeds,shed,smallGifts,southBenches,stepGifts,stepPoint,templeTurn,thin} from '../data/summit-east.js';

const marble=[.66,.615,.53],poros=[.47,.40,.295],grey=[.37,.35,.315],plaster=[.56,.47,.36],oak=[.24,.16,.10],pale=[.37,.265,.155],clay=[.46,.20,.093],
  red=[.33,.065,.038],blue=[.055,.12,.27],bronze=[.30,.19,.07],ash=[.30,.285,.265],straw=[.42,.33,.19],water=[.05,.075,.07],leaf=[.085,.15,.05];

// ---- Building the courts ----
// Near and far forms take the same parts in the same order, so that every
// stone keeps its tone. Only the rubbed edges and the small things go; those
// have a kit of their own.
const prism=(pts,depth)=>{const s=new Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new ExtrudeGeometry(s,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);return g};
function* spans(a,b,length,off){
  for(let s=a-off;s<b-.01;){let q=s+length;if(b-q<.36)q=b;const p=Math.max(a,s);if(q-p>.02)yield [p,Math.min(q,b)];s=q}
}
// Seven petals over a plain foot, for a gable or the top of a slab.
function bloom(k,[x,y,z],r,colour){
  const n=7;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*2.3,l=r*(1-.22*Math.abs(a));k.ball(.5*l,i%2?colour:marble,[x+Math.sin(a)*l*.56,y+.16*r+Math.cos(a)*l*.56,z],[.30,1,.26],[0,0,-a],1)}
  k.box(r*1.1,r*.24,r*.34,marble,[x,y+r*.06,z]);
}
export function courtsGeometry(ground,fine=true){
  const floor=courtFloor(ground),k=kit('south-east courts'),d=kit('south-east details'),low=(u,v)=>ground(...courtPoint(u,v))-floor;
  const put=(w,h,t,c,p,r)=>fine?k.box(w,h,t,c,p,r):k.add(new BoxGeometry(w,h,t),c,p,r);
  const high=2.78,over=4.42,course=.49;
  // Walls of squared limestone, set in level courses from the top down.
  for(const [a,b,c,e1,kind] of courtWalls){
    const along=a!==c,[p,q]=along?[a,c].sort((x,y)=>x-y):[b,e1].sort((x,y)=>x-y),at=(s,y)=>along?[s,y,b]:[a,y,s],size=(l,h,t)=>along?[l,h,t]:[t,h,l],here=s=>along?low(s,b):low(a,s);
    if(kind!=='yard'){
      const top=kind==='porch'?over:high;
      // Without a core one sees daylight through the joints.
      k.add(new BoxGeometry(...size(q-p-.02,top+.9,.2)),[.20,.17,.125],at((p+q)/2,(top-.92)/2));
      for(let i=0;top-course*i>-1.2;i++)for(const [s,e] of spans(p,q,1.312,i%2?.656:0)){
        const y=top-course*(i+.5),m=(s+e)/2;if(y+course/2<Math.min(here(s),here(m),here(e))-.10)continue;
        put(...size(e-s-.006,course-.005,thin),poros,at(m,y));
      }
      if(kind==='front')for(const [s,e] of spans(p-.03,q+.03,1.312,.3))put(...size(e-s-.006,.15,thin+.13),marble,at((s+e)/2,high+.075));
      continue;
    }
    // The yard is lighter work: a foot of rough stone, clay brick under plaster,
    // and a ridge of tiles that keeps the rain off it.
    for(let i=0;i<4;i++)for(const [s,e] of spans(p,q,.92+.07*(i%3),i*.37%.9)){const y=.12-.32*(i+.5),m=(s+e)/2;if(y+.16<here(m)-.10)continue;k.add(new BoxGeometry(...size(e-s-.016,.312,.46)),i%2?grey:poros,at(m,y))}
    put(...size(q-p,1.92,.38),plaster,at((p+q)/2,1.08));
    for(const [s,e] of spans(p,q,.52,0))for(const j of [-1,1]){const t=.30;k.add(new BoxGeometry(...size(e-s-.012,.034,.36)),clay,along?[(s+e)/2,2.105,b+j*.155]:[a+j*.155,2.105,(s+e)/2],along?[j*t,0,0]:[0,0,-j*t])}
    for(const [s,e] of spans(p,q,1.04,0))k.rod(at(s,2.175),at(e,2.175),.052,clay,fine?7:4);
  }
  // The porch. Columns, beam, painted frieze and gable are Stevens's drawing.
  for(const [s,e] of spans(-4.75,4.75,1.36,0))put(e-s-.005,.42,.95,marble,[(s+e)/2,-.19,3.15]);
  for(const j of [-1,1])for(const [s,e] of spans(.17,2.67,1.25,0))put(1.42,.42,e-s-.005,marble,[j*4.04,-.19,(s+e)/2]);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)put(1.316,.2,1.245,poros,[-2.64+1.32*i,-.10,.80+1.25*j]);
  const plain=()=>{const cap=new BoxGeometry(.68,.105,.68);cap.translate(0,3.427,0);return mergeGeometries([new LatheGeometry([[.31,0],[.292,1.3],[.242,3.2],[.255,3.23],[.335,3.34],[.33,3.375]].map(q=>new Vector2(...q)),14),cap])};
  const shaft=fine?columnGeometry({order:'doric',height:3.48,diameter:.62,detail:.1}).geometry:plain();
  for(const u of porchColumns)k.add(shaft.clone(),marble,[u,.02,3.15],[0,.3*u,0],1,.06);
  for(const j of [-1,1]){put(.50,3.24,.20,marble,[j*4.0,1.64,.26]);put(.60,.24,.30,marble,[j*4.0,3.38,.28])}
  for(const [y,h,t,c] of [[3.72,.44,.54,marble],[4.20,.44,.50,marble]]){
    for(const [a,b] of [[-4.27,-1.42],[-1.42,1.42],[1.42,4.27]])put(b-a-.004,h,t,c,[(a+b)/2,y,3.15]);
    for(const j of [-1,1])put(t,h,2.72,c,[j*4.0,y,1.52]);
  }
  k.box(8.62,.05,.035,red,[0,3.965,3.435]);for(const j of [-1,1])k.box(.035,.05,3.2,red,[j*4.285,3.965,1.82]);
  const glyph=(u,v,turn)=>{const c=Math.cos(turn),s=Math.sin(turn),p=(a,y,b)=>[u+c*a+s*b,y,v-s*a+c*b];
    k.box(.36,.42,.022,blue,p(0,4.20,.011),[0,turn,0]);for(const a of [-.125,0,.125])k.box(.082,.37,.022,blue.map(q=>q*1.25),p(a,4.18,.032),[0,turn,0]);
    k.box(.38,.05,.05,blue,p(0,4.395,.022),[0,turn,0]);k.box(.36,.032,.05,red,p(0,3.925,.025),[0,turn,0]);if(fine)for(let i=0;i<6;i++)d.box(.026,.024,.026,marble,p(-.15+.06*i,3.898,.028),[0,turn,0])};
  for(let i=0;i<10;i++)glyph(-4.09+8.18*i/9,3.402,0);
  for(const j of [-1,1])for(let i=0;i<4;i++)glyph(j*4.252,.46+.90*i,j*Math.PI/2);
  put(9.60,.15,.98,marble,[0,4.495,3.34]);for(const j of [-1,1])put(1.10,.15,2.86,marble,[j*4.25,4.495,1.42]);
  if(fine)for(let i=0;i<19;i++)d.box(.32,.03,.24,blue,[-4.09+8.18*i/18,4.41,3.62]);
  if(fine)for(const j of [-1,1])for(let i=0;i<7;i++)d.box(.24,.03,.32,blue,[j*4.55,4.41,.46+.45*i]);
  const rise=1.20,wide=4.80,tilt=Math.atan(rise/wide),slope=Math.hypot(rise,wide);
  k.add(prism([[-4.5,0],[4.5,0],[0,rise*4.5/wide]],.16),marble,[0,4.57,3.36]);
  k.add(prism([[-4.5,0],[4.5,0],[0,rise*4.5/wide]],.30),poros,[0,4.42,0]);
  // A gilt shield hung in the gable, as victors hung them on temples.
  k.as('bronze',()=>{k.add(new CylinderGeometry(.34,.36,.045,fine?28:12),[.42,.30,.15],[0,4.98,3.46],[Math.PI/2,0,0]);k.ball(.27,[.42,.30,.15],[0,4.98,3.47],[1,1,.30],[],fine?2:1)});
  k.box(8.5,.07,2.9,oak,[0,4.44,1.45]);if(fine)for(let i=0;i<8;i++)d.box(.16,.20,2.74,oak,[-3.6+1.03*i,4.32,1.5]);
  for(const j of [-1,1]){
    put(slope+.05,.17,.40,marble,[j*wide/2,4.60+rise/2,3.60],[0,0,-j*tilt]);
    k.box(slope,.045,.03,red,[j*wide/2,4.615+rise/2,3.812],[0,0,-j*tilt]);
    for(let i=0;i<8;i++){const t=(i+.5)/8;put(slope/8+.05,.035,3.95,clay,[j*wide*(1-t),4.69+rise*t,1.84],[0,0,-j*(tilt-.035)])}
    for(let i=0;i<8;i++){const v=.05+.52*i;k.rod([j*(wide+.02),4.725,v],[j*.03,4.725+rise,v],.055,clay,fine?7:4);if(fine)d.ball(.085,i%2?marble:clay,[j*(wide+.05),4.77,v],[.4,1.25,.9],[],1)}
    bloom(k,[j*(wide-.06),4.70,3.62],.44,red);
  }
  k.rod([0,4.76+rise,-.12],[0,4.76+rise,3.82],.085,clay,fine?9:5);bloom(k,[0,4.80+rise,3.62],.62,blue);
  // The door stands open while the city is awake.
  for(const j of [-1,1]){put(.23,2.94,.42,marble,[j*(door-.005),1.47,.01]);
    k.box(.055,2.80,.84,pale,[j*(door-.05),1.45,-.63],[0,j*.10,0]);
    if(fine)for(const y of [.30,1.45,2.60]){d.box(.09,.16,.84,oak,[j*(door-.05),y,-.63],[0,j*.10,0]);for(let i=0;i<4;i++)d.as('bronze',()=>d.ball(.022,bronze,[j*(door-.10),y,-.33-.20*i],[.6,1,1],[],1))}}
  put(2.42,.30,.44,marble,[0,3.09,.015]);put(2.62,.09,.58,marble,[0,3.285,.05]);put(1.72,.07,.46,grey,[0,-.01,0]);
  // The wall goes on over the lintel.
  for(const y of [3.61,4.15])put(2*door,.535,thin,poros,[0,y,0]);
  // The shed is seen over the wall and through the gate.
  for(const v of [shed[0],(shed[0]+shed[1])/2,shed[1]])k.rod([-5.1,low(-5.1,v)-.1,v],[-5.1,1.62,v],.07,oak,7,.06);
  k.rod([-5.1,1.64,shed[0]-.3],[-5.1,1.64,shed[1]+.3],.075,oak,7);
  for(let i=0;i<9;i++)put(3.2,.035,1.16,clay,[-6.4,1.93+.02*(i%2),shed[0]+.5+1.13*i],[0,0,-.17]);
  for(let i=0;i<19;i++)k.rod([-7.95,2.225,shed[0]+.02+.565*i],[-4.82,1.69,shed[0]+.02+.565*i],.045,clay,5);
  if(fine){inside(d);yard(d,low)}
  const g=fine?mergeGeometries([k.done(),d.done()]):k.done();g.rotateY(courts.yaw);g.translate(courts.x,floor,courts.z);return g;
}
export const courtFloor=ground=>Math.max(...[-4,0,4].flatMap(u=>[0,1.8,3.6].map(v=>ground(...courtPoint(u,v)))))+.02;

// A slab in its socket, drawn about its own foot.
function stele(k,{w,h,t,crown='flat',page='laws'},rows=.62){
  k.box(w+.09,.10,t+.09,grey,[0,-.02,0]);
  const g=k.box(w,h+.4,t,marble,[0,h/2-.2,0]),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-.075*Math.max(0,p.getY(i))/h));
  const u=w*.925;k.box(u+.03,.045,t+.03,marble,[0,h+.02,0]);k.box(u+.07,.05,t+.07,marble,[0,h+.066,0]);k.box(u+.035,.018,.006,red,[0,h+.02,t/2+.017]);
  if(crown==='gable'){k.add(prism([[-u/2-.035,0],[u/2+.035,0],[0,u*.27]],t+.05),marble,[0,h+.09,0]);k.add(prism([[-u/2+.05,.022],[u/2-.05,.022],[0,u*.27-.03]],.006),blue,[0,h+.09,t/2+.026]);for(const e of [-1,0,1])k.ball(.045,marble,[e*(u/2+.01),h+.11+(e?0:u*.27),0],[.8,1.2,.7],[],1)}
  if(crown==='palm')bloom(k,[0,h+.09,0],u*.52,red);
  write(k,'ΘΕΟΙ',[0,h-.09,t/2+.001],{size:.042,gap:2.1});lines(k,w*.84,h*rows,[0,h-.18,t/2],.024,1,{host:g,page});
  return g;
}
function inside(k){
  // An altar, the hero on his base, slabs of his tribe, a seat in the shade.
  k.box(2.0,.16,1.32,marble,[0,.07,-7.6]);k.box(1.62,.70,.94,marble,[0,.50,-7.6]);k.box(1.78,.07,1.10,marble,[0,.885,-7.6]);k.box(1.70,.10,1.02,marble,[0,.97,-7.6]);
  k.as('ash',()=>{k.ball(.36,ash,[.05,1.02,-7.6],[1.5,.16,.9],[],2);for(let i=0;i<9;i++)k.rod([-.35+.08*i,1.05,-7.8+.05*(i%4)],[-.15+.07*i,1.09,-7.4-.04*(i%3)],.016,[.024,.021,.019],5)});
  for(let i=0;i<13;i++){const a=(i-6)*.105;k.ball(.034,leaf,[a,.80-.09*Math.cos(a*2.2),-7.12],[1.5,.8,.8],[0,0,a],0)}
  k.box(1.72,.20,1.72,marble,[0,.09,-15.6]);k.box(1.44,.20,1.44,marble,[0,.29,-15.6]);k.box(1.12,.74,1.12,marble,[0,.76,-15.6]);k.box(1.20,.05,1.20,marble,[0,1.155,-15.6]);k.box(1.30,.08,1.30,marble,[0,1.22,-15.6]);
  write(k,'ΠΑΝΔΙΟΝ',[0,.92,-15.038],{size:.078,gap:1.42});
  k.rod([-.44,1.26,-15.32],[-.44,3.32,-15.32],.015,[.42,.30,.15],7);k.as('gold',()=>{k.ball(.045,[.55,.36,.09],[-.44,3.34,-15.32],[1,1.3,1],[],1);for(let i=0;i<5;i++)k.ball(.034,[.55,.36,.09],[-.44+.035*Math.sin(i*1.26),3.40,-15.32+.035*Math.cos(i*1.26)],[.5,1.4,.5],[],0)});
  for(const [v,h] of [[-5.2,1.22],[-6.9,1.52],[-8.8,1.36]])k.add(turned({w:.54,h,t:.14,crown:h>1.4?'gable':'palm',page:h>1.3?'names':'laws'}),marble,[-7.55,-.12,v]);
  for(let i=0;i<2;i++)k.box(.42,.12,1.93,marble,[7.72,.40,-10.38+1.96*i]);for(let i=0;i<4;i++)k.box(.36,.42,.26,poros,[7.72,.13,-11.1+1.13*i]);
}
// Stelai along a side wall look into the court. A kit has no turned groups,
// so their stones are cut plainly here, without text.
function turned({w,h,t}){const g=[new BoxGeometry(t,h+.3,w),new BoxGeometry(t+.06,.09,w+.06)];g[0].translate(0,h/2-.15,0);g[1].translate(0,h+.04,0);return mergeGeometries(g)}

// The yard of the works. In 406 the temple of the old image was just done:
// the accounts run from 409 to 407 (IG I3 474-479).
function yard(k,low){
  const block=(w,h,d,u,y,v,turn=0)=>{const g=low(u,v);k.box(w,h,d,marble,[u,g+y+h/2,v],[0,turn,0]);if(h>.4)for(const e of [-1,1])k.box(.16,.13,.11,marble,[u+Math.sin(turn)*e*(d/2+.04),g+y+h*.55,v+Math.cos(turn)*e*(d/2+.04)],[0,turn,0])};
  for(const [u,v] of [[3.0,-29.4],[4.25,-29.4]]){k.rod([u-.5,low(u,v)+.05,v-.45],[u+.5,low(u,v)+.05,v-.45],.06,oak,7);k.rod([u-.5,low(u,v)+.05,v+.45],[u+.5,low(u,v)+.05,v+.45],.06,oak,7)}
  block(1.18,.50,1.45,3.0,.11,-29.4,.03);block(1.16,.50,1.42,4.25,.11,-29.4,-.02);block(1.30,.50,1.18,3.55,.62,-29.42,.10);
  block(1.55,.46,1.05,4.5,.02,-34.7,1.50);block(1.20,.42,.95,4.45,.49,-34.6,1.62);block(.95,.60,.80,4.6,.02,-33.3,.35);
  // Scaffold poles and planks from the works, a ladder, ropes and tools.
  for(let i=0;i<13;i++){const r=i<6?0:i<11?1:2,b=[0,6,11][r],n=i-b,v=-36.95+.145*(n+.5*r),y=low(0,v)+.065+.125*r;k.rod([-2.1+.13*(i%3),y,v],[2.8+.17*(i%4),y+.01,v],.062,pale,7,.045)}
  for(let i=0;i<4;i++)k.box(3.6,.045,.25,pale,[-.1,low(0,-36)+.03+.05*i,-35.9+.02*(i%2)],[0,.03*(i%3-1),0]);
  {const f=low(6.2,-37.3);for(const e of [-.2,.2])k.rod([6.2+e,f,-36.9],[6.2+e,2.9,-38.05],.030,oak,6);for(let i=0;i<9;i++){const t=(i+.6)/9.6;k.rod([5.98,f+(2.9-f)*t,-36.9-1.15*t],[6.42,f+(2.9-f)*t,-36.9-1.15*t],.017,oak,5)}}
  const f=low(-7.3,-29.2);k.box(.86,.07,4.1,pale,[-7.35,f+.86,-29.2]);for(const e of [-1,1])for(const u of [-7.05,-7.65])k.box(.09,.84,.09,oak,[u,f+.42,-29.2+e*1.8]);
  k.basket(.24,.26,straw,[-6.35,low(-6.35,-31.6),-31.6]);k.basket(.20,.24,straw,[-6.3,low(-6.3,-26.4),-26.4],{fill:[.62,.585,.52],lump:.035});
  k.rod([-7.35,f+.93,-30.1],[-7.2,f+.93,-29.75],.018,oak,6);k.as('bronze',()=>{k.box(.09,.07,.17,bronze,[-7.36,f+.95,-30.14],[0,.4,0]);for(let i=0;i<4;i++)k.rod([-7.5+.05*i,f+.905,-28.9],[-7.46+.05*i,f+.905,-28.66],.010,bronze,6)});
  const pts=[];for(let i=0;i<72;i++){const a=i*.44,r=.21+.05*(i%14)/14;pts.push([-6.2+Math.cos(a)*r,low(-6.2,-28.6)+.03+.0024*i,-28.6+Math.sin(a)*r])}k.cord(pts,.015,straw,150,5);
  k.turn([[0,0],[.13,0],[.21,.16],[.22,.34],[.12,.50],[.09,.58],[.12,.62]],clay,[-7.6,low(-7.6,-25.4),-25.4],[],14);
  // Chips lie where the block was dressed.
  for(let i=0;i<90;i++){const a=k.rng.range(0,6.28),r=1.9*Math.sqrt(k.rng.random()),u=2.1+Math.cos(a)*r,v=-32+Math.sin(a)*r,q=k.rng.range(.014,.05);k.ball(q,[.62,.585,.52],[u,low(u,v)+q*.3,v],[1.3,.45,1],[0,a,0],0)}
  // The two leaves of the gate, open into the yard.
  for(const e of [0,1]){const v=gate[e]+(e?.06:-.06),g=low(7.5,v);k.box(1.56,1.95,.06,pale,[7.46,g+1.10,v]);for(const y of [.35,1.75])k.box(1.56,.13,.11,oak,[7.46,g+y,v]);k.rod([8.24,g-.05,v],[8.24,g+2.25,v],.07,oak,7)}
}

// ---- The small gifts and the benches ----
const placed=(name,at,y,yaw,f)=>{const k=kit('south-east/'+name);f(k);const g=k.done();g.rotateY(yaw);g.translate(at[0],y,at[1]);return g};
const makers={
  stele(k,o){stele(k,o)},
  altar(k){
    k.box(2.72,.20,2.62,grey,[0,.06,0]);k.box(2.18,.20,2.02,marble,[0,.26,.0]);
    k.box(1.62,.64,1.06,marble,[0,.68,-.12]);k.box(1.74,.05,1.18,marble,[0,1.02,-.12]);k.box(1.84,.09,1.28,marble,[0,1.09,-.12]);k.box(1.66,.018,.012,red,[0,.985,.42]);
    for(const e of [-1,1])k.add(new CylinderGeometry(.085,.085,1.24,14),marble,[e*.83,1.19,-.12],[Math.PI/2,0,0]);
    k.as('ash',()=>{k.ball(.34,ash,[0,1.14,-.12],[1.6,.17,1.1],[],2);for(let i=0;i<8;i++)k.rod([-.3+.08*i,1.16,-.3+.05*(i%4)],[-.12+.07*i,1.20,.06-.04*(i%3)],.015,[.024,.021,.019],5)});
    k.turn([[0,0],[.05,0],[.055,.02],[.11,.05],[.12,.075],[.105,.07],[0,.03]],clay,[.62,.36,.76]);k.turn([[0,0],[.05,0],[.085,.09],[.075,.17],[.032,.22],[.034,.25],[.05,.265]],[.055,.05,.047],[.86,.36,.70],[],14);
    for(let i=0;i<11;i++){const a=(i-5)*.12;k.ball(.034,leaf,[a,.93-.10*Math.cos(a*2.2),.43],[1.5,.8,.8],[0,0,a],0)}
  },
  // A square pillar with a small bronze on it (src/sculpt/small-things.js).
  pillar(k,{w,h}){
    k.box(w+.40,.16,w+.40,grey,[0,.03,0]);k.box(w+.22,.17,w+.22,marble,[0,.19,0]);
    const g=k.box(w,h-.42,w,marble,[0,.27+(h-.42)/2,0]);k.box(w+.05,.04,w+.05,marble,[0,h-.135,0]);k.box(w+.13,.115,w+.13,marble,[0,h-.0575,0]);k.box(w+.052,.016,.006,red,[0,h-.135,w/2+.026]);
    write(k,h>1.2?'ΑΘΕΝΑΙΑΙ':'ΑΠΑΡΧΕ',[0,h-.32,w/2+.001],{size:.046,gap:1.12});if(h>1.2)lines(k,w*.8,.22,[0,h-.42,w/2],.026,1,{host:g,page:'names'});
  },
  // One long base for several gifts of a house: the bronzes stand in a row.
  row(k,{w,d,h}){
    k.box(w+.34,.17,d+.34,grey,[0,.035,0]);k.box(w,h-.20,d,marble,[0,.10+(h-.20)/2,0]);k.box(w+.10,.10,d+.10,marble,[0,h-.05,0]);k.box(w+.02,.014,.006,red,[0,h-.115,d/2+.004]);
    write(k,'ΑΠΑΡΧΕΝ:ΑΘΕΝΑΙΑΙ',[0,h-.30,d/2+.001],{size:.062,gap:1.16});
  },
  // A block of marble with its lifting bosses on a sledge; two rollers, levers
  // and the rope lie where they were dropped.
  sledge(k){
    for(const e of [-1,1]){k.box(.17,.20,3.3,oak,[e*.52,.21,0]);k.box(.17,.24,.32,oak,[e*.52,.31,1.62],[-.45,0,0])}
    for(const z of [-1.25,-.1,1.15])k.box(1.38,.13,.17,oak,[0,.37,z]);for(const z of [-1.05,.05,1.05])k.rod([-.95,.055,z],[.95,.055,z+.05],.055,pale,9);
    k.box(1.02,.68,1.86,marble,[0,.78,-.1]);for(const e of [-1,1])for(const z of [-.55,.40])k.box(.11,.15,.17,marble,[e*.555,.82,z]);
    for(const z of [-.62,.42]){k.cord([[-.60,.42,z],[-.56,1.12,z+.01],[0,1.15,z],[.56,1.12,z-.01],[.60,.42,z]],.017,straw,24,5)}
    k.rod([1.05,.04,-1.5],[1.35,.07,.7],.034,pale,7,.026);k.rod([1.22,.04,-1.3],[1.62,.06,.8],.032,pale,7,.024);
    const pts=[[-.52,.30,1.72]];for(let i=0;i<46;i++){const a=i*.42,r=.24+.05*(i%13)/13;pts.push([.15+Math.cos(a)*r,.03+.0032*i,2.55+Math.sin(a)*r])}pts.push([.52,.30,1.72]);k.cord(pts,.017,straw,170,5);
  },
  basin(k){
    k.box(.66,.12,.66,grey,[0,.02,0]);k.turn([[.25,.06],[.25,.12],[.21,.15],[.22,.18],[.15,.22],[.125,.5],[.13,.72],[.19,.80],[.30,.83],[.44,.90],[.455,.985],[.425,.985],[.40,.93],[0,.905]],marble,[0,0,0],[],28);
    k.add(new CylinderGeometry(.418,.418,.006,28),water,[0,.965,0]);
  },
  // A bronze tripod on a round base, what a chorus or a runner might win.
  tripod(k){
    k.turn([[.66,-.3],[.66,.16],[.60,.18],[.58,.62],[.62,.66],[.68,.70],[.68,.80],[0,.80]],marble,[0,0,0],[],32);
    k.as('bronze',()=>{const c=[.36,.235,.095];
      for(let i=0;i<3;i++){const a=i*2.0944+.3,x=Math.sin(a),z=Math.cos(a);k.rod([x*.46,.82,z*.46],[x*.36,2.12,z*.36],.034,c,8,.026);k.ball(.055,c,[x*.47,.84,z*.47],[1.1,.6,1.1],[],1);
        k.rod([x*.44,1.22,z*.44],[Math.sin(a+2.0944)*.44,1.22,Math.cos(a+2.0944)*.44],.013,c,6);
        const ring=[];for(let j=0;j<=16;j++){const b=j/16*2*Math.PI;ring.push([x*.40+Math.cos(a)*.13*Math.cos(b),2.29+.13*Math.sin(b),z*.40-Math.sin(a)*.13*Math.cos(b)])}k.cord(ring,.016,c,20,6)}
      k.turn([[0,1.70],[.18,1.72],[.33,1.84],[.41,2.02],[.41,2.12],[.45,2.14],[.45,2.165],[.39,2.165],[.38,2.04],[.30,1.88],[0,1.76]],c,[0,0,0],[],28)});
  },
};
export function giftsGeometry(ground){
  const all=[];
  for(const [i,o] of smallGifts.entries())all.push(placed(o.kind+i,o.at,ground(...o.at)+(o.kind==='stele'?.03:0),o.yaw,k=>makers[o.kind](k,o)));
  for(const [i,b] of southBenches.entries())all.push(placed('bench'+i,[b.x,b.z],ground(b.x,b.z),b.yaw,k=>{
    const n=Math.round(b.l/1.9),l=b.l/n;
    for(let j=0;j<n;j++)k.box(l-.012,.13,.42,j%3===1?marble:poros,[-b.l/2+l*(j+.5),benchTop-.065,0]);
    for(let j=0;j<=n;j++){const u=-b.l/2+.20+(b.l-.40)*j/n;k.box(.30,benchTop+.02,.34,j%2?grey:poros,[u,(benchTop-.14)/2-.08,0])}
  }));
  return mergeGeometries(all);
}
/** Low bases on the middle step of the temple. `step` gives the height there. */
export function stepBases(step){
  const all=[];
  for(const [i,[a,side,,,l]] of stepGifts.entries()){const [x,z]=stepPoint(a,side);
    all.push(placed('step'+i,[x,z],step(x,z),templeTurn-side*Math.PI/2,k=>{k.box(l,.21,.46,i%3===1?grey:marble,[0,.10,0]);if(l>1.2)write(k,'ΑΘΕΝΑΙΑΙ',[0,.115,.231],{size:.055,gap:1.3})}))}
  return mergeGeometries(all);
}

// ---- The dressed rock ----
const grain=(v,warm=.95)=>[v,v*(.945-.02*(warm-1)),v*(.885-.06*(warm-1)),1];
function rockBed(m,ground,[cx,cz,a,b,turn,cuts],seed){
  const c=Math.cos(turn),s=Math.sin(turn),step=.22,nu=Math.ceil(2.5*a/step),nv=Math.ceil(2.5*b/step),lines=[];
  const edges=(n,h,axis)=>{const out=Array.from({length:n+1},(_,i)=>-1.25*h+2.5*h*i/n);
    // Set grid lines on both sides of every arris, so cuttings have sharp edges.
    for(const q of cuts)for(const e of [-1,1]){const at=q[axis]+e*q[axis+2];out.push(at-.008,at+.008)}
    return out.sort((x,y)=>x-y).filter((x,i,l)=>!i||x-l[i-1]>.004)};
  const U=edges(nu,a,0),V=edges(nv,b,1);
  for(const v of V){const row=[];for(const u of U){
    const x=cx+c*u+s*v,z=cz-s*u+c*v,r=Math.hypot(u/a,v/b)+.42*(fbm3(x*.42,z*.42,seed)-.5)+.10*(vnoise3(x*2.1,z*2.1,seed)-.5),rim=Math.min(1,Math.max(0,(1.02-r)/.16));
    let sunk=0;for(const q of cuts)if(Math.abs(u-q[0])<q[2]&&Math.abs(v-q[1])<q[3])sunk=1;
    const face=.052+.016*(fbm3(x*.9,z*.9,seed+2)-.5),y=ground(x,z)+(rim>=1?face:-.11+(face+.11)*rim**.7)-sunk*.040;
    // Strokes of the point run across the turn of the work.
    const stroke=.05*(vnoise3((u*.9+v*.35)*9,(v*.9-u*.35)*1.3,seed)-.5),v0=.60+.16*(fbm3(x*.33,z*.33,5)-.5)+.12*(vnoise3(x*2.4,z*2.4,3)-.5)+stroke;
    row.push({p:[x,y,z],t:grain(v0*(sunk?.62:1)*(rim<1?.9:1)),out:rim<=0});
  }lines.push(row)}
  for(let j=1;j<lines.length;j++)for(let i=1;i<U.length;i++){const q=[lines[j-1][i-1],lines[j-1][i],lines[j][i],lines[j][i-1]];if(q.every(e=>e.out))continue;m.quadP(q[3].p,q[2].p,q[1].p,q[0].p,q[0].t)}
}
export function eastRock(ground){
  const m=new MeshBuilder();
  rockBand(m,eastPath,ground,{grooved:()=>false,half:2.0,seed:46});
  rockBeds.forEach((b,i)=>rockBed(m,ground,b,60+i));
  return upright(m.geometry());
}

// ---- In the world ----
export function createSoutheast({root,ground,step}){
  const group=new Group();group.name='summit-southeast';declareRole(group,{front:'own'});root.add(group);
  const stone=kitMaterial(),add=(name,g)=>{const mesh=new Mesh(g,stone);mesh.name='acropolis:'+name;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.castShadow=true;group.add(mesh);return mesh};
  const near=courtsGeometry(ground,true),far=courtsGeometry(ground,false),house=add('south-east-courts',far);
  add('south-east-gifts',mergeGeometries([giftsGeometry(ground),...(step?[stepBases(step)]:[])]));
  for(const {at:[x,z],yaw,h,tops=[]} of smallGifts)for(const [name,tall,u=0,turn=0] of tops)placeSmall({name,x:x+Math.cos(yaw)*u,z:z-Math.sin(yaw)*u,y:ground(x,z)+h-.004,ry:yaw+turn,tall,worn:.2});
  if(step)for(const [a,side,name,tall,,finish] of stepGifts){const [x,z]=stepPoint(a,side);placeSmall({name,x,z,y:step(x,z)+.201,ry:templeTurn-side*Math.PI/2,tall,finish:finish??null,worn:.2})}
  let hero=null;
  // The king himself: the bearded man in a cloak that the city's heroes share.
  if(typeof fetch!=='undefined')statueGeometry('heroBronze').then(g=>{const [x,z]=courtPoint(0,-15.6);hero=add('pandion',g);hero.position.set(x,courtFloor(ground)+1.255,z);hero.rotation.y=courts.yaw;hero.visible=false}).catch(e=>console.warn('pandion',e.message));
  return {group,near,far,update(camera){
    const x=camera.position.x-root.position.x,z=camera.position.z-root.position.z,y=camera.position.y-root.position.y;
    const d=Math.hypot(x-courts.x-6,z-courts.z-4);group.visible=d<420||y>220&&d<700;if(!group.visible)return;
    const g=d<(house.geometry===near?52:46)?near:far;if(house.geometry!==g)house.geometry=g;
    if(hero)hero.visible=d<(hero.visible?60:54);
  }};
}
