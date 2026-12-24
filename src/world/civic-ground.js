// Ground cover of the open Agora and the Acropolis summit. One chart per
// place, read by the terrain shader and by the planting in civic-growth.js,
// so that a plant always stands in the soil drawn for it.
//
// red   growth: how far summer grass and herbs hold the soil
// green Agora: earth packed by feet. Summit: bare limestone
//
// No survey records the cover of either place in 406 BCE. The buildings
// and the Panathenaic Way are fitted to plans. The lines people walked
// between them, and the soil pockets, are conjecture from that layout.
import {baked} from '../core/baked.js';
import {rimDistance,summitWay} from '../data/summit-survey.js';
import {dressedRock} from '../data/summit-east.js';
import {marketPaths} from '../city/road-sections.js';
import {agoraCounters,marketPitches,potteryTables,stripedStalls} from '../city/market-pitches.js';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {MONUMENTS_406BCE as monuments} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {hall,kitchen,yardWalls} from '../arch/prytaneis-hall.js';
import {openDrain,coveredDrain} from './agora-drain.js';
import {openCourt,southFrames,terraceWorld,terraceLocal,nearSouthTerraces} from './south-terraces.js';
import {seatFrame,seatDistance} from '../arch/kolonos-benches.js';

export const civicCharts={
  agora:{x:-450,z:-560,w:200,d:280,scale:2,left:0,top:864},
  summit:{x:-180,z:-100,w:326,d:180,scale:2.5,left:640,top:864},
  // The courts before the fountain house and the Mint, past the corner of the
  // Agora's chart and at twice its detail.
  south:{x:-262,z:-312,w:56,d:50,scale:4,left:408,top:864},
};
const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way').pts;
// [half width in metres, wear, points]
const walks=[
  [5.5,1,way],
  // The road down the west side passes in front of the council houses, over
  // the covered drain, and leaves the square by the boundary stones. Below
  // the first stone it runs between Simon's terrace and the tribal heroes.
  [3.6,.95,[[-393,-502],[-391,-450],[-384,-425],[-381.2,-405],[-380.6,-390],[-384,-364]]],
  // In front of the old council house, west of the covered drain.
  [2.1,.85,[[-391,-455],[-390.3,-430],[-390.8,-402]]],
  // The main street up the east side of the wedge, past the boundary stones.
  [2.9,1,[[-384.5,-365],[-388.8,-357.5],[-391.4,-346],[-393.4,-339.5],[-395.4,-334],[-399,-326.5],[-401.4,-318],[-402.8,-311]]],
  // The Street of the Marble Workers, and the side street at the second stone.
  [2.2,.9,[[-388,-362.6],[-398,-362],[-409,-357.8],[-419.5,-353.4],[-426.4,-344.6]]],
  [4.2,.9,[[-396,-312],[-348,-301],[-295,-295],[-254,-292]]],
  [3.8,.85,[[-356,-528],[-318,-520],[-286,-494]]],
  [2.6,.85,[[-391,-476],[-370,-474],[-350,-460],[-331,-446]]],
  [2.4,.8,[[-402,-415],[-380,-422],[-356,-431],[-328,-434]]],
  // From the door of the Tholos through the north gate of its yard.
  [1.7,1,[[-409,-372],[-402.5,-378],[-400.5,-384.8],[-396.5,-392]]],
  [4.4,1,[[-411,-360],[-403,-364],[-398.5,-372],[-402,-379]]],
  [2.1,.75,[[-388,-400],[-374,-401],[-352,-404],[-322,-418]]],
  [1.8,.7,[[-393,-341],[-368,-338],[-330,-322],[-296,-297]]],
  [1.6,.65,[[-372,-476],[-368,-440],[-362,-396],[-356,-340],[-350,-302]]],
  // The climb to the Hephaisteion, worn across the slope round the north end
  // of the councillors' seats. Its line is ours.
  [1.5,1,[[-447,-453],[-440,-448.5],[-434,-454],[-426,-463],[-418,-466],[-412.6,-464.6],[-410.6,-460.5],[-408,-455],[-403,-449]]],
  [1.5,.6,[[-322,-420],[-298,-438],[-274,-452]]],
  ...marketPaths.map(p=>[p.width*.5,.9,p.pts]),
];
// The stalls stand on both sides of the way. Trade wears a whole patch.
const trade=[[-350,-448,17],[-362,-478,13],[-322,-402,13],[-338,-372,11],[-300,-420,11]];

// Nobody sells or buys knee-deep in grass. Every stall stands on worn earth
// that reaches about two metres past the counter, further on the open side.
let stands;
function stallWear(x,z){
  if(!stands){
    stands=new Map();
    // The tents and single tables under the planes wear a smaller patch each.
    const light=[...stripedStalls,...agoraCounters,...potteryTables].map(({x,z,ry})=>({x,z,rotY:ry,less:1.15}));
    for(const s of [...marketPitches().stalls,...light]){
      const c=civicCharts.agora;
      if(s.x<c.x-8||s.x>c.x+c.w+8||s.z<c.z-8||s.z>c.z+c.d+8)continue;
      const p=[s.x+.9*Math.sin(s.rotY),s.z+.9*Math.cos(s.rotY),s.less??0];
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const key=(Math.floor(p[0]/8)+i)+','+(Math.floor(p[1]/8)+j);
        if(!stands.has(key))stands.set(key,[]);
        stands.get(key).push(p);
      }
    }
  }
  let best=8;
  for(const [a,b,less] of stands.get(Math.floor(x/8)+','+Math.floor(z/8))??[])best=Math.min(best,Math.hypot(x-a,z-b)+less);
  return best;
}

// Between the great lines people, handcarts and goats wear narrow ones. Each
// leads somewhere: from a group of stalls to the nearest great line and to the
// neighbours a buyer sees from it. Which of them were worn is invented.
let links;
function narrowWays(){
  if(links)return links;
  const c=civicCharts.agora,groups=[];
  for(const s of [...marketPitches().stalls,...stripedStalls,...agoraCounters,...potteryTables]){
    const yaw=s.rotY??s.ry,x=s.x+2.1*Math.sin(yaw),z=s.z+2.1*Math.cos(yaw);
    if(x<c.x||x>c.x+c.w||z<c.z||z>c.z+c.d)continue;
    const near=groups.find(g=>Math.hypot(g.x/g.n-x,g.z/g.n-z)<8);
    if(near){near.x+=x;near.z+=z;near.n++}else groups.push({x,z,n:1});
  }
  const at=groups.map(g=>[g.x/g.n,g.z/g.n]),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pairs=[];
  for(const a of at){
    let best=null,least=30;
    for(const [,,pts] of walks)for(let i=1;i<pts.length;i++){
      const p=pts[i-1],q=pts[i],u=q[0]-p[0],v=q[1]-p[1],t=clamp(((a[0]-p[0])*u+(a[1]-p[1])*v)/(u*u+v*v));
      const foot=[p[0]+t*u,p[1]+t*v],d=far(a,foot);
      if(d<least){least=d;best=foot}
    }
    if(best&&least>2)pairs.push([a,best]);
    // Neighbours with nobody standing between them.
    for(const b of at)if(a[0]<b[0]&&far(a,b)<34&&!at.some(o=>o!==a&&o!==b&&Math.max(far(a,o),far(b,o))<far(a,b)))pairs.push([a,b]);
  }
  links=[];
  for(const [i,[a,b]] of pairs.entries()){
    const d=far(a,b),n=Math.max(2,Math.round(d/2.5)),u=[(b[1]-a[1])/d,(a[0]-b[0])/d];
    const pts=Array.from({length:n+1},(_,k)=>{
      const t=k/n,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
      const sway=Math.sin(Math.PI*t)*Math.min(2.6,d*.10)*(2.6*(cloud(x*.09+i,z*.09-i)-.5)+.35*(i%2?1:-1));
      return [x+u[0]*sway,z+u[1]*sway];
    });
    if(pts.every(([x,z])=>wallDistance(x,z)>.9))links.push([.52+.30*hash(i,7),.62+.24*hash(i,3),pts]);
  }
  return links;
}

// Plain distance to a line of points, with a cheap rejection per segment.
function lineDistance(x,z,pts,reach){
  let best=reach*reach;const r=reach;
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i],a=p[0],u=q[0];
    if(a<u?x<a-r||x>u+r:x<u-r||x>a+r)continue;
    const b=p[1],v=q[1];
    if(b<v?z<b-r||z>v+r:z<v-r||z>b+r)continue;
    const dx=u-a,dz=v-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
  }
  return Math.sqrt(best);
}

const clamp=v=>Math.min(1,Math.max(0,v));
const step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
function hash(i,j){
  let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
  const a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}
const cloud=(x,z)=>.55*noise(x,z)+.3*noise(2.07*x+9.2,2.07*z-3.1)+.15*noise(4.3*x-5,4.3*z+8);

// Which plant holds a patch. Seed falls near its parent, so each kind forms
// drifts several metres wide with thinner ground between them.
export const drift=(x,z,k)=>cloud(x*.105+17.3*k,z*.105-9.1*k);

const places=['parthenon','erechtheion','great_altar_athena','brauroneion','arrephorion','zeus_polieus',
  'royal_stoa','stoa_zeus','old_bouleuterion_metroon','new_bouleuterion','altar_twelve_gods'].map(key=>{
  const m=monuments[key],yaw=bearingToRotY(m.bearingDeg);
  return {key,x:m.enu[0],z:m.enu[1],c:Math.cos(yaw),s:Math.sin(yaw),w:m.W/2,l:(m.L??m.D)/2};
});
// The Tholos with its kitchen and yard walls, and the stone of the drain.
const round=monuments.tholos,turn=bearingToRotY(round.bearingDeg),cr=Math.cos(turn),sr=Math.sin(turn);
function tholosDistance(x,z){
  const dx=x-round.enu[0],dz=z-round.enu[1];
  if(Math.abs(dx)+Math.abs(dz)>60)return 99;
  const p=dx*cr-dz*sr,q=dx*sr+dz*cr,{x:[a,b],z:[c,d]}=kitchen;
  const u=Math.max(a-p,p-b),v=Math.max(c-q,q-d);
  let best=Math.min(Math.hypot(p,q)-hall.outer,Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v)));
  for(const line of yardWalls)best=Math.min(best,lineDistance(p,q,line,8)-.24);
  return best;
}
const seating=seatFrame(monuments.hephaisteion);
export const drainDistance=(x,z)=>Math.min(lineDistance(x,z,openDrain.pts,20)-openDrain.width/2-.36,lineDistance(x,z,coveredDrain,20)-.74);

// Distance to the nearest wall. Negative inside the plan.
export function wallDistance(x,z){
  let best=Math.min(tholosDistance(x,z),drainDistance(x,z),seatDistance(seating,x,z)-1);
  for(const p of places){
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx)+Math.abs(dz)>90)continue;
    const a=Math.abs(dx*p.c-dz*p.s)-p.w,b=Math.abs(dx*p.s+dz*p.c)-p.l;
    best=Math.min(best,Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b)));
  }
  return best;
}

// The open square inside its buildings. Officials kept it clear, and sellers,
// buyers and the August sun kept it bare: grass is left at wall feet, along the
// drain and in a few corners nobody crosses.
const square=[[-398,-512],[-352,-520],[-318,-498],[-292,-452],[-268,-402],[-240,-346],[-236,-300],[-262,-284],[-300,-292],[-396,-306],[-402,-330],[-392,-366],[-396,-440]];
export function squareDepth(x,z){
  let inside=false;
  for(let i=0,j=square.length-1;i<square.length;j=i++){
    const [a,b]=square[i],[c,d]=square[j];
    if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  const d=lineDistance(x,z,[...square,square[0]],12);
  return inside?d:-d;
}

// Ways worn to the draw basins and to the door of the Mint, off the Panathenaic
// Way and up from the square. Fetching water was daily work for hundreds.
const drawn=[
  [2.6,[[-246.5,-302],[-249.6,-293],[-252.6,-285]]],
  [2.0,[[-280,-309],[-264,-307.5],[-255.6,-298],[-252.9,-286]]],
  [1.9,[[-235.4,-292.5],[-236.4,-285],[-237.1,-278]]],
];
export function southTread(x,z){
  if(x<-290||x>-222||z<-318||z>-262)return 0;
  const ragged=cloud(x*.55,z*.55)-.5,court=openCourt(x,z);let feet=0;
  for(const [half,pts] of drawn)feet=Math.max(feet,1-step(half*.5,half*1.5,lineDistance(x,z,pts,8)+1.6*ragged));
  if(court&&x>-265.5)feet=Math.max(feet,step(.30,.86,court[3]+.5*ragged));
  return feet;
}
// Whether a plant a metre or so across would stand in a trodden court or terrace.
export const inTheWay=(x,z)=>[[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]].some(([a,b])=>Math.max(southTread(x+a,z+b),terraceTread(x+a,z+b))>.35);
// Ways worn on the terrace of South Stoa I: along its front, up the two openings
// in the retaining course, and in from the law court at the west end. From the
// foot of each opening a path leaves for the square or for the Way.
const long=southFrames.stoa,onTerrace=(...p)=>p.map(q=>terraceWorld(long,...q));
const terraced=[
  [2.3,1,onTerrace([-44,10.4],[-20,10],[10,10.3],[38,10.2],[50,12.5])],
  [2.0,1,[...onTerrace([9.3,9],[9.3,17],[9.6,24]),[-316,-318.5],[-322,-333]]],
  [1.8,1,[...onTerrace([-12,9],[-12,17],[-12.4,24]),[-281,-323],[-262,-331]]],
  [1.5,.8,onTerrace([-12,13],[-24,15.6],[-33,18],[-44,21])],
  [1.6,.8,onTerrace([20,15.8],[29,15.6])],
];
export function terraceTread(x,z){
  let feet=0;const ragged=cloud(x*.5,z*.5)-.5;
  for(const [half,wear,pts] of terraced)feet=Math.max(feet,wear*(1-step(half*.5,half*1.45,lineDistance(x,z,pts,half*2+1)+1.5*ragged)));
  // The rest of the court was levelled, rammed and swept.
  if(nearSouthTerraces(x,z)){const [u,v]=terraceLocal(long,x,z);
    if(u>-41&&u<41&&v>long.d&&v<long.edge)feet=Math.max(feet,.74+.22*ragged-.30*step(long.edge-1.1,long.edge,v))}
  return feet;
}
// The strip between the street and the Painted Stoa. People come to the hall
// along its steps and by the street; the turf between them is left (conjectural).
const painted=monuments.stoa_poikile,pc=Math.cos(bearingToRotY(painted.bearingDeg)),ps=Math.sin(bearingToRotY(painted.bearingDeg));
export function paintedGreen(x,z){
  const dx=x-painted.enu[0],dz=z-painted.enu[1],u=dx*pc-dz*ps,v=dx*ps+dz*pc-painted.D/2;
  return (1-step(20,25,Math.abs(u)))*step(2.2,4.2,v)*(1-step(25,32,v));
}
export function agoraCover(x,z){
  let feet=Math.max(southTread(x,z),terraceTread(x,z));
  const ragged=1.7*(cloud(x*.21,z*.21)-.5);
  for(const [half,wear,pts] of walks){
    const d=lineDistance(x,z,pts,half*1.6+2)+ragged*Math.min(2,half*.5);
    feet=Math.max(feet,wear*(1-step(half*.55,half*1.55,d)));
  }
  for(const [a,b,r] of trade)feet=Math.max(feet,.34*(1-step(r*.32,r*1.1,Math.hypot(x-a,z-b)+3*ragged)));
  // The narrow ways stay within the square: the green before the Painted Stoa has none.
  const depth=squareDepth(x,z),spared=paintedGreen(x,z);
  if(depth>-9&&spared<1)for(const [half,wear,pts] of narrowWays()){
    const d=lineDistance(x,z,pts,2.6);
    if(d<2.6)feet=Math.max(feet,wear*(1-spared)*(1-step(half*.5,half*1.9,d+.5*ragged)));
  }
  feet=Math.max(feet,.95*(1-step(2.7,4.7,stallWear(x,z)+1.2*ragged)));
  // Buyers stand and handcarts wait in a wider belt. It is thin, never bare.
  feet=Math.max(feet,.55*(1-step(3.6,8,stallWear(x,z)+3.4*ragged)));
  // A person rounds a building about a metre off its wall. The foot of
  // the wall itself is left alone, and keeps the run-off from the eaves.
  // Along the drain only what the walker spares can stand.
  const wall=wallDistance(x,z),foot=(1-step(.35,1.5,wall))*(drainDistance(x,z)<=wall?1-feet:1);
  const patch=cloud(x*.083+4,z*.083-7);
  const swept=step(-3,7,depth+5*ragged)*(1-spared),corner=step(.60,.72,patch)*(1-step(.02,.20,feet));
  const growth=Math.max(.9*foot*step(.3,.55,cloud(x*.4,z*.4)),
    step(.24-.2*spared,.46-.2*spared,patch)*(1-step(.28,.74,feet))*(1-swept),.62*corner*swept);
  // Between the worn lines the bare square is looser, with drifts of dust.
  const bare=.24*(1-swept)+(.20+.36*step(.46,.70,cloud(x*.12-6,z*.12+2)))*swept;
  return [clamp(growth),clamp(Math.max(feet,bare*(1-growth)))];
}

const southWalk=[[-52,24],[-10,29],[34,22],[46,2]];
// The floor cut level in the rock round the precinct of Zeus and on to the
// courts in the corner. Gravel lies thin and in patches on it.
const cutFloor=[...dressedRock,dressedRock[0]];
function cutLevel(x,z){
  if(x<28||x>100||z<-41||z>-9)return 0;
  let inside=false;
  for(let i=1;i<cutFloor.length;i++){const [a,b]=cutFloor[i-1],[c,d]=cutFloor[i];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside}
  const d=lineDistance(x,z,cutFloor,4);
  return step(-1.2,1.6,(inside?d:-d)+2.6*(cloud(x*.5,z*.5)-.5))*step(.12,.36,cloud(x*.17+5,z*.17));
}
export function summitCover(x,z){
  // The crest of the hill runs north of the Parthenon and east to the
  // altar. South of the temple the ground is fill behind the wall.
  const crest=Math.max(1-Math.abs(z+44+.12*x)/27,.92*(1-Math.hypot((x-58)/36,(z+22)/30)),
    .75*(1-Math.hypot((x+112)/28,(z+20)/22)));
  const rock=Math.max(step(.40,.56,.62*cloud(x*.105,z*.105)+.48*Math.max(-.35,crest)),.95*cutLevel(x,z));
  const feet=Math.max(1-step(2,5.4,lineDistance(x,z,summitWay,8)),
    .8*(1-step(1.1,3.8,lineDistance(x,z,southWalk,8))));
  const wall=wallDistance(x,z),foot=1-step(.4,1.7,wall);
  // The sanctuary was walked, swept and built over for a century. What grows
  // is a tuft in a crack, and a dry strip under the circuit wall.
  const inside=-rimDistance(x,z).d,strip=(1-step(1.8,7.5,inside))*step(.36,.58,cloud(x*.19-3,z*.19+6));
  const tuft=.30*step(.60,.70,cloud(x*.9+11,z*.9-2))*step(.45,.62,cloud(x*.14+2,z*.14-9));
  const growth=Math.max(.72*strip,tuft,.26*foot*step(.52,.70,cloud(x*.6,z*.6)))*(1-.96*feet);
  return [clamp(growth),clamp(rock)];
}

export function civicCover(x,z){
  for(const [name,cover] of [['agora',agoraCover],['summit',summitCover]]){
    const c=civicCharts[name];
    if(x>c.x&&z>c.z&&x<c.x+c.w&&z<c.z+c.d)return [name,...cover(x,z)];
  }
  return null;
}

const charts=[['agora',agoraCover],['summit',summitCover],['south',agoraCover]];
/** The charts one behind the other, two numbers a texel. More than a second of work: tools/bake-city.mjs does it beforehand. */
export function civicTexels(){
  const out=[];
  for(const [name,cover] of charts){
    const {x,z,w,d,scale}=civicCharts[name];
    for(let j=0;j<d*scale;j++)for(let i=0;i<w*scale;i++){const [a,b]=cover(x+(i+.5)/scale,z+(j+.5)/scale);out.push(Math.round(255*a),Math.round(255*b))}
  }
  return Uint8Array.from(out);
}
let ready=null;
/** Asked for with the first files, long before the ground is drawn. */
export const loadCivicCharts=()=>baked('civic').then(b=>{if(b)ready=new Uint8Array(b.words.buffer)});
// Store the charts in the unused blue and alpha texels below the camp plan.
export function drawCivicCharts(atlas,n){
  const texels=ready??civicTexels();let at=0;ready=null;
  for(const [name] of charts){
    const {w,d,scale,left,top}=civicCharts[name];
    for(let j=0;j<d*scale;j++)for(let i=0;i<w*scale;i++){const k=4*((top+j)*n+left+i);atlas[k+2]=texels[at++];atlas[k+3]=texels[at++]}
  }
}

const f=v=>v.toFixed(1);
// Fade each chart out over its last eight metres.
export const civicZones=/* glsl */`
  float agora=0.,summit=0.;
  vec2 zone=vec2(0.);
  #ifndef ATTIC_TERRACE
  {
    vec2 zoneDx=dFdx(p),zoneDy=dFdy(p),texel=1./vec2(textureSize(arFields,0));
    ${Object.entries(civicCharts).map(([name,c])=>`{
      vec2 q=p-vec2(${f(c.x)},${f(c.z)}),size=vec2(${f(c.w)},${f(c.d)});
      vec2 rim=min(q,size-q);
      if(min(rim.x,rim.y)>0.${name==='summit'?'&&pos.y>126.':''}){
        float inside=smoothstep(0.,${name==='south'?'5.':'8.'},min(rim.x,rim.y));
        ${name==='south'?'agora=max(agora,inside)':name+'=inside'};
        zone=mix(zone,textureGrad(arFields,(q*${f(c.scale)}+vec2(${f(c.left)},${f(c.top)}))*texel,
          zoneDx*${f(c.scale)}*texel,zoneDy*${f(c.scale)}*texel).ba,inside);
      }
    }`).join('\n')}
  }
  #endif
  float civic=max(agora,summit);
  chart.g=max(chart.g,.72*agora*zone.g);`;
