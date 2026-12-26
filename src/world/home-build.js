// The hero's house beside Myrto's, in eight stages (0 a ruin to 7 a house with
// a painted dining room). One stage is built at a time, merged, and put in the
// place of the last one at night. Where it stands: home-site.js. What can stand
// in it: src/life/home/things.js. The shapes are made here, away from the page
// (home-worker.js); home-plot.js puts them into the city.
//
// The plan is ours. It follows houses of the later fifth and early fourth
// century at Athens and Olynthus: a rubble socle and mudbrick under white
// lime, a street side without low windows, one door from the street into a
// court, a portico on the north side of the court that takes the winter sun,
// living rooms behind it, the men's room at the street with raised borders for
// couches and a door off the middle (Olynthus VIII, 1938; J. E. Jones, Town and
// country houses of Attica, 1975; N. Cahill, Household and City Organization
// at Olynthus, 2002). Colours, planting and everything one can choose: conjecture.
import {Group,Mesh,Matrix4,MeshStandardMaterial,DoubleSide,Color} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';
import {MeshBuilder,boxC,lathe,tube} from '../arch/geom.js';
import {buildSocle} from '../city/house-socle.js';
import {quarterParts,finish,wall,roof,well} from '../city/agora-quarters.js';
import {furnishing} from '../city/home-fittings.js';
import {banquet} from '../city/banquet.js';
import {paintHouse} from '../city/room-paint.js';
import {layPebbles} from '../arch/pebble-floor.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {growTree} from '../plants/trees.js';
import {gardenCrop} from '../plants/garden-crops.js';
import {bladeMaterial} from '../plants/leaf-blades.js';
import {stoneHerms,hermShaft} from '../arch/stone-herm.js';
import {declareFinish} from '../materials/finish.js';
import {fires} from '../materials/fire-kit.js';
import {things} from '../life/home/things.js';
import {ruinWall,yardFloor,gutter,shutters,lattice,plankLeaf,leafAt,washing,herbBed,herbs,nettles,siteOfWork,porchHood,midden,joinery} from './home-yard.js';

export const STAGES=8;
// Middle lines of the walls.
const W=-8.09,E=8.09,B=-12.32,F=-.25,P=4.2,Q=2.55,S=-4.35,M1=-4.45,M2=-8.40;
const HIGH=2.92,UP=5.42,YARD=2.12,LOW=2.45;
const white=1,red=6,blue=7,rose=3,ochre=4;
const tone=(k,wash=0)=>[k,wash?wash+1:0,0,0];

// Every wall: ends, what it is, from which stage to which, openings [along,width].
const all=[
  // The street. The gate stays where the old yard had it.
  {at:[W-.22,F,S,F],yard:1,from:1,to:3},{at:[W-.22,F,S,F],yard:1,from:4,only:['kiln']},
  {at:[W-.22,F,S,F],from:4,only:['workshop','stall'],high:LOW,dado:red},
  {at:[S,F,P,F],yard:1,from:1,gate:[[4.35,1.34]]},
  {at:[P,F,E+.22,F],yard:1,from:1,to:6},{at:[P,F,E+.22,F],from:7,high:HIGH,dado:red},
  // The south side and the back.
  {at:[W,F,W,B],yard:1,from:1,inner:1},
  {at:[W-.22,B,P,B],yard:1,from:1},{at:[P,B,E+.22,B],yard:1,from:1,to:4},{at:[P,B,E+.22,B],from:5,high:HIGH},
  // Beside Myrto's wall.
  {at:[E,F,E,M1],yard:1,from:1,to:6},{at:[E,F,E,M1],from:7,high:HIGH},
  {at:[E,M1,E,M2],yard:1,from:1,to:1},{at:[E,M1,E,M2],from:2,high:HIGH},
  {at:[E,M2,E,B],yard:1,from:1,to:4},{at:[E,M2,E,B],from:5,high:HIGH},
  // The rooms: first the one with the hearth, then the one behind, then the men's room.
  {at:[P,M1-.22,P,M2+.22],from:2,high:HIGH,doors:[[1.73,1.16,blue,true]],dado:red},
  {at:[P-.22,M1,E,M1],from:2,high:HIGH,part:1},{at:[P-.22,M2,E,M2],from:2,to:4,high:HIGH,part:1},
  // The stair stands in front of the second room, so one goes in from the hearth.
  {at:[P-.22,M2,E,M2],from:5,high:HIGH,part:1,doors:[[1.17,1.10,blue]]},
  {at:[P,M2-.22,P,B],from:5,high:HIGH,dado:red},
  {at:[P,F,P,M1+.22],from:7,high:HIGH,doors:[[2.85,1.16,red,true]],dado:red},
  // The workshop, or a stall for the horse.
  {at:[W,M1-.3,S+.22,M1-.3],from:4,only:['workshop','stall'],high:LOW},
  // The upper floor.
  {at:[P,M1,P,B],from:5,high:UP,upper:1},{at:[P-.22,M1,E+.22,M1],from:5,high:UP,upper:1},
  {at:[E,M1,E,B],from:5,high:UP,upper:1},{at:[P-.22,B,E+.22,B],from:5,high:UP,upper:1},
];
const stands=(w,stage,choice)=>stage>=w.from&&stage<=(w.to??99)&&(!w.only||w.only.includes(choice));
export const homeWalls=(stage,choice)=>all.filter(w=>stands(w,stage,choice));

// Stumps of the ruin: ends and the height at even steps along each.
const stumps=[
  {at:[W-.22,F,-.72,F],h:[1.5,1.7,1.1,.75,1.25,.6,.9]},{at:[.72,F,E+.22,F],h:[1.15,.62,.5,1.0,1.55,1.75,1.9],keep:[6.18,.74,1.36,.40]},
  {at:[W,F,W,B],h:[1.6,1.2,1.7,1.3,.9,1.2,1.5]},{at:[W-.22,B,E+.22,B],h:[1.4,1.6,.8,.5,.7,1.4,1.7,1.2]},
  {at:[E,F,E,B],h:[1.9,1.3,1.6,2.0,1.7,1.9,1.2]},
  {at:[P,-4.2,P,-5.7],h:[.8,.55,.3]},{at:[P,-7.0,P,-8.6],h:[.35,.9,1.3]},{at:[P,M2,E,M2],h:[1.3,1.0,.5,.9,1.5]},{at:[P,M1,E,M1],h:[.7,.3,.45,.8]},
];
// Solid pieces: half sizes in x and z, turn, height; the same stages.
const solids=[
  {x:-3.02,z:-6.55,r:.62,h:.75,from:3,id:'well'},{x:-.75,z:-6.35,w:.36,d:.36,h:1.0,from:3,id:'altar'},
  {x:-6.2,z:-10.6,r:.24,h:2.4,from:0,id:'fig'},{x:-5.35,z:-7.35,r:.12,h:2,from:6,id:'pomegranate'},
  {x:6.0,z:-6.35,w:.42,d:.42,h:.3,from:2,id:'hearth'},{x:5.0,z:-6.6,w:.42,d:.42,h:.3,from:1,to:1,id:'hearth'},
  {x:3.42,z:-10.6,w:.46,d:1.65,h:2.4,from:5,id:'stair'},
  ...[-8.25,-6.35,-4.55].map(z=>({x:Q,z,w:.10,d:.10,h:2.4,from:2,id:'post'})),
  ...[-12.0,-10.15].map(z=>({x:Q,z,w:.10,d:.10,h:2.4,from:5,id:'post'})),
  ...[-2.55,-.55].map(z=>({x:Q,z,w:.10,d:.10,h:2.4,from:7,id:'post'})),
  {x:-6.55,z:-2.55,r:1.02,h:1.8,from:4,only:['kiln'],id:'kiln'},{x:-5.0,z:-4.5,w:.5,d:.24,h:.7,from:4,only:['kiln'],id:'wood'},
  {x:-7.35,z:-2.4,w:.34,d:.8,h:.9,from:4,only:['workshop'],id:'bench'},{x:-7.55,z:-2.5,w:.26,d:.9,h:.9,from:4,only:['stall'],id:'manger'},
  {x:S,z:M1-.3,w:.1,d:.1,h:2.4,from:4,only:['workshop','stall'],id:'post'},{x:S,z:-2.5,w:.1,d:.1,h:2.4,from:4,only:['workshop','stall'],id:'post'},
  ...[-3.1,2.2].flatMap(x=>[-9.0,-11.75].map(z=>({x,z,w:.09,d:.09,h:2.5,from:6,id:'pergola'}))),
  {x:-7.45,z:-8.75,w:.45,d:.46,h:.95,from:6,id:'hives'},
  {x:-2.55,z:-2.45,w:1.15,d:.10,h:2.0,turn:-.12,from:1,id:'washing',eye:true},
  {x:3.05,z:-.78,w:.78,d:.18,h:.46,from:1,id:'bench'},{x:-2.45,z:-1.18,w:1.3,d:.36,h:.35,from:1,id:'herbs'},
  // Dining couches and tables along three walls.
  {x:6.2,z:-.95,w:1.55,d:.42,h:.7,from:7,id:'couch'},{x:7.4,z:-2.6,w:.42,d:1.0,h:.7,from:7,id:'couch'},
  {x:7.38,z:-9.15,w:.42,d:.42,h:1.2,from:5,id:'pithos'},{x:7.35,z:-10.9,w:.42,d:.92,h:.6,from:5,id:'bed'},
];
/** Boxes and round pieces in the frame of the plot, for feet and the camera. */
export function homeSolids(){
  const out=[];
  for(const w of all){
    if(w.upper)continue;
    const [x,z,u,v]=w.at,L=Math.hypot(u-x,v-z),a=(u-x)/L,b=(v-z)/L;let start=0;
    for(const [s,wide] of [...(w.gate??w.doors??[]),[L+.6,1.2]]){
      const end=Math.min(L,s-Math.max(wide/2-.05,.56));
      if(end-start>.05)out.push({x:x+a*(start+end)/2,z:z+b*(start+end)/2,w:(end-start)/2,d:.225,turn:Math.atan2(-b,a),h:w.high??YARD,from:w.from,to:w.to,only:w.only,id:'wall',eye:true});
      start=s+Math.max(wide/2-.05,.56);
    }
    // The leaf of each door, standing open as plankLeaf draws it: nobody walks through it, and no lens looks through it.
    for(const [s,wide,,flat] of w.gate??w.doors??[]){
      const {along,back,half,turn}=leafAt(s,wide,flat);
      out.push({x:x+a*along-b*back,z:z+b*along+a*back,w:half,d:.045,turn:Math.atan2(-b,a)+turn,h:1.98,from:w.from,to:w.to,only:w.only,id:'leaf',eye:true});
    }
  }
  for(const {at:[x,z,u,v],h} of stumps){const L=Math.hypot(u-x,v-z);out.push({x:(x+u)/2,z:(z+v)/2,w:L/2,d:.24,turn:Math.atan2(z-v,u-x),h:Math.max(...h),from:0,to:0,id:'wall',eye:false})}
  return [...out,...solids];
}

const sockle=(m,random,a,b,low,high,T,k=1)=>buildSocle({min:[a,low,-T/2],max:[b,high,T/2]},random,(p,q,r,s,edge)=>m.triP(p.toArray(),q.toArray(),r.toArray(),tone((.83+.25*s-.13*edge)*k)));
const turned=(parts,x,z,yaw,draw)=>{for(const m of Object.values(parts))m.push().translate(x,0,z).rotateY(yaw);draw();for(const m of Object.values(parts))m.pop()};

// The floor stands on a bank of rubble where the hill falls away to the back.
function terrace(parts,random,ground){
  for(const [x,z,u,v] of [[W-.22,B-.02,E+.22,B-.02],[W-.02,F,W-.02,B],[E+.02,B,E+.02,F],[E+.2,F+.02,W-.2,F+.02]]){
    const L=Math.hypot(u-x,v-z),n=Math.ceil(L/2.3);
    turned(parts,x,z,Math.atan2(z-v,u-x),()=>{
      for(let i=0;i<n;i++){
        const at=s=>ground(x+(u-x)*s,z+(v-z)*s),low=Math.min(at(i/n),at((i+1)/n))-.35;
        if(low<-.05)sockle(parts.fieldstone,random,i*L/n,(i+1)*L/n,low,.02,.50,.97);
      }
    });
  }
}
// Tiles over a yard wall, laid like a very small roof.
const coping=(parts,random,[x,z,u,v],high,gaps=[])=>{
  const L=Math.hypot(u-x,v-z),runs=[];let a=0;
  for(const [s,w] of gaps){runs.push([a,s-w/2-.2]);a=s+w/2+.2}runs.push([a,L]);
  turned(parts,x,z,Math.atan2(z-v,u-x),()=>{for(const [a,b] of runs)if(b-a>.7)roof(parts,random,{rect:[a+.31,-.02,b-.31,.02],ridge:.14},high-.10)});
};
// The roof of a portico: one slope from the wall down to the beam.
function lean(parts,random,x0,x1,a,b,top,low){
  const wood=parts.timber,clay=parts.terracotta,run=x1-x0+.34,rise=top-low,len=Math.hypot(run,rise),pitch=Math.atan2(rise,run),n=Math.ceil((b-a)/.49),rows=Math.ceil(len/.56);
  for(const m of [wood,clay])m.push().translate((x0+x1)/2-.17,(top+low)/2,(a+b)/2).rotateY(-Math.PI/2).rotateX(pitch);
  const w=b-a;
  boxC(clay,0,0,0,w,.06,len,.008,tone(.95));
  for(let i=0;i<=n;i++){
    const x=-w/2+.06+i*(w-.12)/n;if(i%2===0)boxC(wood,x,-.09,0,.085,.12,len-.03,.007,tone(1.05));
    for(let r=0;r<rows;r++){const z0=-len/2+r*len/rows,z1=z0+len/rows+.03,k=tone(.86+.26*random()),R=.072;
      for(let j=0;j<4;j++){const p=(q,z,o)=>[x+Math.cos(q*Math.PI/4)*(R+o),.022+Math.sin(q*Math.PI/4)*(R+o),z];clay.quadP(p(j,z0,0),p(j+1,z0,0),p(j+1,z1,.01),p(j,z1,.01),k)}}
  }
  for(const m of [wood,clay])m.pop();
}
function post(parts,x,z,top,wash=red){
  boxC(parts['ashlar-poros'],x,.09,z,.36,.20,.36,.015,tone(1.15));
  const m=parts.timber,p=parts['mudbrick-plaster'];
  p.push().translate(x,0,z);lathe(p,[[.115,.18],[.105,.95]],14,tone(1,wash));lathe(p,[[.105,.95],[.092,top-.16]],14,tone(1.02,white));p.pop();
  boxC(m,x,top-.10,z,.34,.12,.24,.01,tone(1.05));
}
function floorOf(m,[l,t,r,b],y,k){
  const nx=Math.ceil((r-l)/2),nz=Math.ceil((b-t)/2),q=(i,j)=>[l+i*(r-l)/nx,y,t+j*(b-t)/nz];
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)m.quadP(q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j),k);
}
const cloth=(parts,points,k)=>{for(let i=0;i+1<points.length;i++)for(let j=0;j+1<points[i].length;j++){const q=[points[i][j],points[i][j+1],points[i+1][j+1],points[i+1][j]];parts.canvas.quadP(...q,k(i,j));parts.canvas.quadP(...q.toReversed(),k(i,j))}};

// Plants of one kind become one mesh each: [geometry, material, matrices].
const place=(x,z,yaw=0,s=1,y=0,sy=s,sz=s)=>new Matrix4().makeRotationY(yaw).scale({x:s,y:sy,z:sz}).setPosition(x,y,z);
function planted(group,name,geometry,material,list,far=95){
  if(!list.length)return;
  const g=list.length===1?geometry.clone().applyMatrix4(list[0]):mergeGeometries(list.map(m=>geometry.clone().applyMatrix4(m)));
  const mesh=new Mesh(g,material);mesh.name='home:'+name;mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;mesh.userData.streetDetailMaxDist=far;group.add(mesh);
}
export const rowLook=()=>look('rows',()=>declareFinish(new MeshStandardMaterial({name:'home rows',roughness:.88,side:DoubleSide,vertexColors:true}),{kind:'leaf'}));
const looks=new Map(),look=(key,make)=>{if(!looks.has(key))looks.set(key,make());return looks.get(key)};
const climb=(group,kind,shape,list,seed=0)=>planted(group,`${kind}-${shape}-${seed}`,climberShape(kind,shape,seed).near,look('climb '+kind,()=>climberMaterial(kind)),list);
function tree(group,kind,m){
  const [crown,stem]=look('tree '+kind,()=>{
    const [a,b]=growTree(kind);a.material.alphaTest=.36;declareFinish(a.material,{kind:'leaf'});b.material.color=new Color(0x8d7c66);b.material.roughness=.95;return [a,b]});
  planted(group,kind+' leaves',crown.geometry,crown.material,[m]);planted(group,kind+' wood',stem.geometry,stem.material,[m]);
}

/**
 * The house as it stands. stage 0..7; choice 'workshop'|'kiln'|'stall' from
 * stage 4; placed: ids of things.js; ground(x,z): the soil around the plot in
 * the frame of the plot (y=0 is the floor). Returns a Group in that frame.
 */
export function buildHome(o){const g=raise(o);for(;;){const {done,value}=g.next();if(done)return value}}
/** The same house in small pieces of work, so that no frame has to wait for it: call next() until done. */
/** Height of the floor for what stands on it. */
export const levelAt=stage=>(x,z)=>x>P&&stage>=2?.036:.004;
export function* raise({stage=0,choice='workshop',placed=[],ground=()=>0,building=false,bare=false}={}){
  const root=new Group(),random=mulberry32(40621+stage),parts={...quarterParts(),canvas:new MeshBuilder(),joinery:new MeshBuilder(),earth:new MeshBuilder()},own=new Set(placed),is=(a,b=99)=>stage>=a&&stage<=b;
  root.name='the house next door';root.userData.conjectural=true;
  const flat=()=>0,plaster=parts['mudbrick-plaster'],wood=parts.timber,stone=parts.fieldstone,poros=parts['ashlar-poros'],soil=parts['clay-floor'];
  terrace(parts,random,ground);
  // Swept clay in the court, lime and clay in the rooms, from wall to wall.
  yardFloor(parts.earth,stage,choice);
  if(is(2))floorOf(soil,[P,M2,E,M1],.035,tone(1.5));
  if(is(5))floorOf(soil,[P,B,E,M2],.035,tone(1.5));
  if(is(7))floorOf(soil,[P,M1,E,F],.035,tone(1.3));

  yield 'floors';
  if(stage===0)for(const s of stumps){ruinWall(parts,random,s);yield 'stump'}
  const painted=[];
  for(const w of homeWalls(stage,choice)){
    const {at,gate,doors=[],yard,high=YARD,dado=0,upper,part}=w,open=gate??doors;
    if(upper){
      const below=()=>HIGH-.04;
      const wide=[];wall(parts,below,random,at,wide,high,{socle:.05,wash:white});
      continue;
    }
    wall(parts,flat,random,at,open.map(([s,wide])=>[s,wide,true,gate?.06:.05,-.2]),high,
      {socle:part?.10:.42,wash:white,dado:yard?(dado||(at[1]===F?blue:0)):dado,thickness:part?.38:.45});
    if(yard)coping(parts,random,at,high+.11,[]);
    for(const [s,wide,wash=blue,flat] of open)plankLeaf(parts,w,s,wide,gate?'blue':wash===red?'red':'blue',flat);
    if(!yard)painted.push(w);
    yield 'wall';
  }
  // Roofs. The first room keeps its own until the upper floor takes it away.
  if(is(2,4)){roof(parts,random,{rect:[P,M2,E,M1],turn:true},HIGH);yield 'roof'}
  if(is(5)){
    roof(parts,random,{rect:[P,B,E,M1],turn:true},UP);yield 'roof';
    boxC(wood,(P+E)/2,HIGH+.02,(B+M1)/2,E-P+.40,.13,M1-B+.40,.01,tone(1.05));   // the floor between the storeys
    for(let z=B+.5;z<M1-.2;z+=.62)boxC(wood,(P+E)/2,HIGH-.10,z,E-P-.2,.13,.11,.008,tone(.95));
    // Small and high: air and a little light, a shutter for the cold. No glass anywhere.
    for(const [z,open] of [[-10.6,.0],[-8.3,1.9],[-6.0,2.2]])shutters(parts,P-.225,4.45,z,-Math.PI/2,.52,.62,'blue',open);
    lattice(parts,6.15,4.55,M1+.225,0,.62,.46);
    shutters(parts,6.15,4.50,B-.225,Math.PI,.50,.56,'red',1.7);
  }
  if(is(7)){
    roof(parts,random,{rect:[P,M1+.12,E,F],turn:true},HIGH);yield 'roof';
    lattice(parts,6.15,2.44,F+.225,0,.52,.36);   // high, small, for air: nobody looks in
  }
  // The portico grows with the rooms behind it.
  const from=is(5)?B+.24:M2,to=is(7)?F-.24:M1;
  if(is(2)){
    lean(parts,random,Q,P-.2,from-.1,to+.1,2.80,2.36);
    boxC(wood,Q,2.23,(from+to)/2,.17,.18,to-from+.2,.01,tone(1.05));
    for(const s of solids)if(s.id==='post'&&s.x===Q&&is(s.from))post(parts,s.x,s.z,2.24);
  }
  yield 'part';
  // Upper windows need a way up: a steep stair at the back of the portico.
  if(is(5)){
    for(let i=0;i<10;i++)boxC(wood,3.42,.20+i*.255,-9.05-i*.30,.82,.05,.28,.006,tone(1.1));
    for(const x of [3.03,3.81]){wood.push().translate(x,1.33,-10.40).rotateX(Math.atan2(2.55,3.0));boxC(wood,0,0,0,.06,.22,3.95,.008,tone(1.0));wood.pop()}
  }
  yield 'part';
  const goods=[],pots=[],pebbles=[],smokes=[],fitsSmoke=true;
  // Stage 0: what fell from the roof, and the beams nobody wanted.
  if(stage===0){
    const clay=parts.terracotta;
    for(let i=0;i<120;i++){
      const heap=i%3,[cx,cz]=[[5.9,-6.4],[3.4,-9.8],[-5.0,-3.1]][heap],a=random()*6.28,r=Math.sqrt(random())*(heap?1.5:1.9),h=.05+Math.max(0,.34-r*.18)*random();
      clay.push().translate(cx+Math.cos(a)*r,h,cz+Math.sin(a)*r).rotateY(random()*6.28).rotateX((random()-.5)*.7).rotateZ((random()-.5)*.7);
      if(i%4)boxC(clay,0,0,0,.30+.16*random(),.028,.24+.2*random(),.006,tone(.85+.35*random()));
      else for(let j=0;j<4;j++){const p=(q,z)=>[.075*Math.cos(q*Math.PI/4),.075*Math.sin(q*Math.PI/4),z];clay.quadP(p(j,-.24),p(j+1,-.24),p(j+1,.24),p(j,.24),tone(1.0));clay.quadP(p(j+1,-.24),p(j,-.24),p(j,.24),p(j+1,.24),tone(.7))}
      clay.pop();
    }
    for(const [x,z,yaw,l,up] of [[5.5,-5.6,.5,2.9,.28],[6.6,-7.0,1.9,2.4,.2],[3.1,-9.4,2.6,2.2,.12]]){wood.push().translate(x,.18,z).rotateY(yaw).rotateZ(up);boxC(wood,0,0,0,l,.13,.13,.012,tone(.75));wood.pop()}
    for(let i=0;i<34;i++){const a=random()*6.28,r=1+random()*6.5;stone.push().translate(Math.cos(a)*r*.98,.05,-6.2+Math.sin(a)*r*.78).rotateY(a);boxC(stone,0,0,0,.18+.2*random(),.14+.1*random(),.16+.14*random(),.03,tone(.85+.3*random()));stone.pop()}
  }
  yield 'part';
  // Stage 1: an awning on four poles, a hearth of stones, a bed of rushes.
  if(stage===1){
    for(const [x,z,h] of [[3.5,-4.9,2.35],[3.5,-8.0,2.3],[7.4,-4.9,2.05],[7.4,-8.0,2.0]]){wood.push().translate(x,0,z);lathe(wood,[[.05,0],[.042,h]],8,tone(1.1));wood.pop()}
    cloth(parts,Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>{const a=i/8,b=j/8;return [3.35+a*4.2,2.34-.30*a-.32*Math.sin(a*Math.PI)*Math.sin(b*Math.PI)*.7-(j===0||j===8?.10:0),-4.75-b*3.4]})),(i,j)=>j%3===1?[1,red+1,0,0]:[1.05,white+1,0,0]);
    goods.push(['mat',6.55,-7.2,0],['hearth',5.0,-6.6,0],['firewood',7.35,-5.5,1.5708],['basket',6.9,-6.1,.5]);
  }
  if(is(2)){
    goods.push(['hearth',6.0,-6.35,0],['firewood',3.62,-7.36,1.5708],['stool',3.62,-5.50,-1.2],['walllamp',P-.235,-7.16,-1.5708]);
    if(!own.has('kline'))goods.push(['mat',7.0,-7.4,1.5708],['cloak',7.86,-6.6,-1.5708]);
    // A shelf inside, by the door; the painted cup stands on it.
    boxC(wood,4.56,1.0,-5.30,.28,.035,.9,.006,tone(1.15));for(const z of [-5.65,-4.95])boxC(wood,4.47,.90,z,.10,.16,.04,.005,tone(1));
  }
  yield 'part';
  // Stage 3: water and the god of the enclosure.
  if(is(3)){
    well(parts,flat,[-3.02,-6.55,.55]);
    for(const s of [-1,1])boxC(wood,-3.02+s*.72,.98,-6.55,.11,1.96,.11,.01,tone(1.05));
    boxC(wood,-3.02,1.94,-6.55,1.78,.12,.13,.01,tone(1.05));
    wood.push().translate(-3.02-.42,1.70,-6.55).rotateZ(-Math.PI/2);lathe(wood,[[.07,0],[.07,.84]],12,tone(1.2));wood.pop();
    tube(parts.canvas,(t,o)=>{o[0]=-3.02;o[1]=1.66-1.02*t;o[2]=-6.47},()=>.012,6,6);
    boxC(poros,-.75,.09,-6.35,.86,.18,.86,.015,tone(1.35));boxC(poros,-.75,.50,-6.35,.56,.66,.56,.01,tone(1.42));boxC(poros,-.75,.88,-6.35,.70,.11,.70,.015,tone(1.42));
    for(const s of [-1,1])boxC(poros,-.75+s*.29,.965,-6.35,.10,.07,.66,.02,tone(1.42));
    goods.push(['jars',-2.05,-7.25,.7]);
    pebbles.push({file:'cobble',tile:true,width:3.3,depth:3.9,x:.85,z:-2.45},{file:'cobble',tile:true,width:1.75,depth:7.7,x:1.625,z:-8.24});
  }
  yield 'part';
  // Stage 4: work of his own, or a dry place for the horse.
  if(is(4)&&choice!=='kiln'){
    roof(parts,random,{rect:[W+.1,M1-.25,S-.05,F],turn:true,ridge:.82},LOW);yield 'roof';
    boxC(wood,S,LOW-.06,(M1-.3+F)/2,.2,.22,F-M1+.2,.01,tone(1.05));
    for(const z of [M1-.3,-2.5])post(parts,S,z,LOW-.08);
    if(choice==='workshop'){
      shutters(parts,-6.2,1.55,F+.225,0,1.3,.78,'blue',2.4,true);
      boxC(wood,-6.2,1.02,F+.42,1.95,.06,.42,.01,tone(1.3));   // the sales board under the hatch
      goods.push(['toolbench',-7.35,-2.4,1.5708],['basket',-5.3,-3.9,.3],['jars',-7.3,-4.0,.2],['stool',-6.45,-2.5,1.2]);
      pots.push(['aic-191',-6.75,1.06,.17,.3],['aic-4182',-6.35,1.06,.17,.1,.8],['cma-457392',-5.85,1.06,.17],['aic-65202',-5.55,1.06,.18,.2]);
    }else{
      floorOf(plaster,[W+.23,M1-.1,-5.1,F-.24],.05,tone(.92,ochre));
      boxC(wood,-7.55,.62,-2.5,.46,.07,1.7,.01,tone(1.1));for(const z of [-3.3,-2.5,-1.7])boxC(wood,-7.55,.31,z,.4,.6,.07,.008,tone(1));
      for(const [x,k] of [[-7.35,1],[-7.75,1]])boxC(wood,x,.80,-2.5,.05,.32,1.7,.008,tone(1.15*k));
      for(let i=0;i<90;i++){plaster.push().translate(-7.55+(random()-.5)*.3,.80+random()*.10,-2.5+(random()-.5)*1.5).rotateY(random()*6.28).rotateZ((random()-.5)*.6);boxC(plaster,0,0,0,.34,.012,.014,0,tone(.9+.4*random(),ochre));plaster.pop()}
      goods.push(['jars',-7.3,-4.1,.2],['hides',-7.82,-.95,1.5708]);
    }
  }
  if(is(4)&&choice==='kiln'){
    // A small updraught kiln: a round firing pit with its mouth to the court, a
    // floor with holes, a dome of clay (R. Hasaki, The Penteskouphia Pinakes, 2021).
    for(const m of [plaster,stone,parts.pottery])m.push().translate(-6.55,0,-2.55);
    lathe(stone,[[1.02,0],[1.0,.35]],22,tone(.95));lathe(plaster,[[.99,.33],[.97,.70],[.90,1.05],[.74,1.38],[.46,1.62],[.24,1.68],[.23,1.80],[.15,1.80],[.14,1.60]],26,tone(1.02,ochre));
    plaster.push().rotateY(-.5);boxC(plaster,1.12,.30,0,.62,.60,.86,.05,tone(1,ochre));boxC(parts['beaten-earth'],1.40,.24,0,.10,.42,.44,.05,tone(.10));plaster.pop();
    for(const m of [plaster,stone,parts.pottery])m.pop();
    goods.push(['firewood',-5.0,-4.5,0],['jars',-7.4,-4.3,.4],['counter',-7.45,-5.35,1.5708]);
    pots.push(['met-250545',-5.05,0,-.85,.1],['aic-65202',-4.7,0,-1.25,.4],['aic-177',-5.5,0,-.80,.1]);
  }
  if(is(5))goods.push(['banquet',7.35,-10.9,-1.5708,{i:3,plain:true}],['shelf',6.1,B+.24,0],['jars',4.72,-11.55,.2],['walllamp',5.0,B+.235,0]);
  yield 'part';
  // Stage 6: the garden. A vine over the back of the court, beds, bees.
  if(is(6)){
    for(const x of [-3.1,2.2])for(const z of [-9.0,-11.75])boxC(wood,x,1.24,z,.15,2.5,.15,.01,tone(1.05));
    for(const z of [-9.0,-11.75])boxC(wood,-.45,2.52,z,6.0,.13,.13,.01,tone(1.05));
    for(let i=0;i<8;i++)boxC(wood,-3.1+i*5.3/7,2.63,-10.38,.08,.09,3.5,.008,tone(1));
    boxC(poros,-.45,.42,-11.55,2.3,.10,.44,.015,tone(1.3));for(const x of [-1.35,.45])boxC(poros,x,.19,-11.55,.24,.40,.36,.02,tone(1.2));
    for(const [a,b,c,d] of [[-7.7,-6.95,-3.95,-6.95],[-3.95,-6.95,-3.95,-11.9]]){const L=Math.hypot(c-a,d-b),n=Math.round(L/.34);for(let i=0;i<n;i++){const t=(i+.5)/n;stone.push().translate(a+(c-a)*t,.05,b+(d-b)*t).rotateY(random()*.5+(a===c?1.57:0));boxC(stone,0,0,0,.31,.16+.05*random(),.17,.03,tone(1.0+.3*random()));stone.pop()}}
    floorOf(parts['beaten-earth'],[-7.86,B+.23,-4.0,-7.0],.03,tone(.62));
    // A hive of clay laid on a bench along the warm wall (Jones, Graham and Sackett, Vari, 1973).
    boxC(poros,-7.40,.20,-8.75,.80,.40,.86,.015,tone(1.2));
    {const p=parts.pottery;p.push().translate(-7.72,.59,-8.75).rotateZ(-Math.PI/2);lathe(p,[[.10,0],[.13,.02],[.185,.55],[.20,.58],[.17,.58],[.05,.565],[0,.565]],16,tone(1.1));p.pop()}
    goods.push(['cushions',-.9,-11.5,0,{lift:.47}],['basket',-4.6,-6.55,.5]);
  }
  yield 'part';
  if(is(7)){
    // Couches along two walls on a raised border, the picture in the middle.
    const poly=[[P+.20,M1+.20],[E-.23,M1+.20],[E-.23,F-.23],[P+.20,F-.23]];
    floorOf(soil,[P+.2,F-1.35,E-.22,F-.22],.085,tone(1.75));floorOf(soil,[E-1.32,M1+.19,E-.22,F-1.35],.085,tone(1.75));
    goods.push(...banquet({poly,doors:[],seats:[0,1,1,0],middle:[5.25,-3.9,.3],seed:4}).map(([k,x,z,t,o])=>[k,x,z,t,{...o,lift:k==='mixing'?0:.05}]),['walllamp',7.86,-1.1,-1.5708]);
    pebbles.push({file:'small-horsecock',width:1.9,depth:1.9,x:5.62,z:-2.62,y:.044,indoor:.8});
  }
  if(bare)root.userData.pebbles=pebbles;
  else for(const p of pebbles){const m=layPebbles({y:.012,name:'home:'+p.file,...p});root.add(m);yield 'pebbles'}
  yield 'part';
  gutter(parts,random,stage);yield 'gutter';
  if(is(1)){midden(parts,random);herbBed(parts,random);washing(parts,random,stage);porchHood(parts,random,stage);yield 'yard'}
  if(building){siteOfWork(parts,random,stage);yield 'site'}
  // Myrto's things on a board inside the gate: she never asks for the space, she uses it.
  if(is(1)){
    boxC(wood,3.05,.42,-.78,1.5,.05,.34,.01,tone(1.15));for(const x of [2.5,3.6])boxC(stone,x,.2,-.78,.26,.40,.28,.03,tone(1.0));
    pots.push(['aic-65202',2.62,.445,-.78,.4],['met-250545',3.08,.445,-.80,1.1],['aic-177',3.52,.445,-.76,2]);
    goods.push(['jars',3.95,-1.30,2.2]);
  }
  if(is(2)&&fitsSmoke)smokes.push([6.75,(is(5)?UP:HIGH)+.95,(M1+M2)/2-.4]);
  // What he has bought, made or been given.
  for(const t of things){
    if(!own.has(t.id)||stage<t.stage)continue;
    const [kind,x,z,turn,options]=t.at;
    if(kind==='vase')pots.push([t.pot[0],x,.04,z,turn,t.pot[1]]);
    else if(kind==='herm'){if(bare)root.userData.herm=[x,z,turn];else root.add(herm(x,z,turn))}
    else if(kind==='hermlet'){const p=parts.pottery;boxC(p,x,.46,z,.10,.03,.09,.004,tone(1.1));boxC(p,x,.565,z,.066,.18,.056,.004,tone(1.0));boxC(p,x,.61,z,.11,.02,.022,.003,tone(1.0));p.push().translate(x,.655,z);lathe(p,[[.016,0],[.034,.018],[.037,.04],[.024,.066],[0,.074]],10,tone(1.05));p.pop()}
    else if(kind==='wreath')climb(root,'myrtle','cushion',[place(P-.25,-5.62,0,.17,1.72,.17,.07)]);
    else goods.push([kind,x,z,turn,options]);
  }
  const {canvas,joinery:joined,earth,...stones}=parts;
  for(const [k,v] of Object.entries(stones))if(!v.empty){finish(root,{[k]:v},random);yield 'finish '+k}
  if(!canvas.empty){
    const hold=new Group();hold.name=root.name;finish(hold,{canvas},random);
    for(const m of [...hold.children]){m.material=look('cloth',()=>declareFinish(new MeshStandardMaterial({name:'home cloth',color:0xe9dfca,roughness:.95,vertexColors:true}),{kind:'cloth'}));root.add(m)}
  }
  yield 'cloth';
  for(const [k,m] of [['joinery',joined],['earth',earth]])if(!m.empty){root.add(joinery(root.name+':'+k,m,k));yield k}
  // Smoke leaves by a tile pushed aside, as long as somebody cooks (the hours: home-plot.js).
  if(smokes.length){const f=fires(smokes.map(([x,y,z])=>['flue',{x,y,z,bowl:.16}]),'home:smoke');f.userData.fireStill=true;root.add(f)}
  if(goods.length||pots.length){root.userData.goods=goods;root.add(yield* furnishing('home-next-door',goods,levelAt(stage),40630,pots))}
  yield 'furnish';
  const paint=roomPaint(painted,stage);if(paint)root.add(paint);
  yield 'paint';
  yield* green(root,stage,choice,is);
  root.traverse(o=>{if(o.isMesh)o.userData.noMerge=true});
  return root;
}
function roomPaint(list,stage){
  if(stage<2)return null;
  const rooms=[{id:'hearth',rank:2,box:[P,M2,E,M1]},stage>=5&&{id:'second',rank:3,box:[P,B,E,M2]},stage>=7&&{id:'andron',rank:4,box:[P,M1,E,F]}].filter(Boolean);
  const at=(x,z)=>rooms.find(({box:[l,t,r,b]})=>x>l&&x<r&&z>t&&z<b)??null;
  const line=[{a:[P,M1],b:[E,M1],half:.19,top:HIGH},{a:[P,M2],b:[E,M2],half:.19,top:HIGH,...(stage>=5?{openings:[[.95,1.10,2.14]]}:{})},{a:[P,M1],b:[P,M2],half:.225,top:HIGH,openings:[[1.95,1.16,2.14]]},{a:[E,M1],b:[E,M2],half:.225,top:HIGH}];
  if(stage>=5)line.push({a:[P,M2],b:[P,B],half:.225,top:HIGH},{a:[E,M2],b:[E,B],half:.225,top:HIGH},{a:[P,B],b:[E,B],half:.225,top:HIGH});
  if(stage>=7)line.push({a:[P,F],b:[P,M1],half:.225,top:HIGH,openings:[[2.85,1.16,2.14]]},{a:[E,F],b:[E,M1],half:.225,top:HIGH},{a:[P,F],b:[E,F],half:.225,top:HIGH});
  return paintHouse('home-next-door',line,()=>.035,at);
}
export function herm(x,z,yaw){
  const type=stoneHerms.court,g=new Group(),marble=look('marble',()=>declareFinish(new MeshStandardMaterial({name:'home herm',color:0xe9e2d3,roughness:.55}),{kind:'marble'}));
  const m=new Mesh(hermShaft(type),marble);m.position.y=-.10;m.castShadow=m.receiveShadow=m.userData.castShadow=true;g.add(m);
  if(typeof document!=='undefined')import('../streaming/doorway-herm.js').then(k=>k.loadDoorwayHerm()).then(s=>{const h=new Mesh(s.geometry,s.material);h.position.y=type.seat-.10;h.scale.setScalar(type.faceScale);h.castShadow=h.receiveShadow=true;g.add(h)}).catch(()=>{});
  g.position.set(x,0,z);g.rotation.y=yaw;g.name='home:herm';return g;
}
// The fig was here before the house fell down, and stays.
function* green(root,stage,choice,is){
  tree(root,'fig',place(-6.2,-10.6,.6,stage<6?1.0:1.08,-.05));yield 'green';
  const wallTop=YARD+.05;
  if(stage===0){
    climb(root,'ivy','wall',[place(7.8,-10.2,-Math.PI/2,.8),place(-7.82,-5.6,Math.PI/2,.62)]);yield 'green';
    climb(root,'caper','spill',[place(-3.4,-.02,0,.8,-.9),place(4.4,-12.05,0,.8,-.8)]);yield 'green';
    climb(root,'mallow','spire',[place(-2.6,-2.0,1,.9),place(1.9,-10.9,2,1.0),place(-1.2,-10.2,4,.8),place(6.9,-3.4,.4,.9),place(3.0,-2.6,2.2,.7),place(-4.0,-8.4,3,.9)]);yield 'green';
    climb(root,'myrtle','bush',[place(2.2,-11.4,0,.8)]);yield 'green';
    // Nettles and pellitory where the walls keep the ground damp.
    const weeds=[];for(let i=0;i<46;i++){const a=Math.sin(i*12.9)*43758.5,q=a-Math.floor(a),b=Math.sin(i*78.2)*9631.7,w=b-Math.floor(b),side=i%4;
      weeds.push(side===0?place(-7.9+15.6*q,-.62-.6*w,i,1.2+.9*w):side===1?place(-7.6+.9*w,-1-10.8*q,i,1.3+.9*w):side===2?place(7.55-.8*w,-1-10.8*q,i,1.2+.8*w):place(-6+12*q,-11.8+1.1*w,i,1.3+.9*w))}
    planted(root,'weeds',nettles(),rowLook(),weeds,60);yield 'green';
    return;
  }
  // Over the wall into the street, where everybody walks by: roses and honeysuckle.
  climb(root,'rose','spill',[place(4.6,F+.23,0,.9,0)],0);yield 'green';
  if(is(2))climb(root,'honeysuckle','spill',[place(-3.6,F+.23,0,.8,0)],1);yield 'green';
  climb(root,'mallow','spire',[place(1.75,-.72,1,.8),place(-1.5,-.70,2.4,.85)]);yield 'green';
  if(is(2))climb(root,'rose','wall',[place(2.62,-.52,Math.PI,.72)],1);yield 'green';
  if(is(3))climb(root,'myrtle','bush',[place(-1.75,-5.25,.4,.5),place(.35,-7.2,1.4,.42)]);yield 'green';
  for(const [kind,g,at] of herbs()){planted(root,'herb-'+kind,g,g.attributes.uv?look('beds',bladeMaterial):rowLook(),at.map(([x,z,s])=>place(x,z,x*7,s,.06)),60);yield 'herbs'}
  if(is(6)){
    tree(root,'pomegranate',place(-5.35,-7.9,2.2,.6,-.04));yield 'green';
    const vine=[];for(let i=0;i<4;i++)vine.push(place(-2.5+i*1.35,-10.38,Math.PI/2,.62,2.56,.55,1.5));
    climb(root,'vine','longswag',vine);yield 'green';
    climb(root,'vine','slim',[place(-3.02,-9.05,0,.8,0,.92),place(2.12,-9.05,0,.8,0,.92),place(-3.02,-11.72,Math.PI,.8,0,.92),place(2.12,-11.72,Math.PI,.8,0,.92)],1);yield 'green';
    climb(root,'ivy','wall',[place(-1.2,B+.24,0,.9)]);climb(root,'rose','wall',[place(W+.24,-6.0,Math.PI/2,.8)],0);yield 'green';
    const beds=[['cabbage',-7.2],['leek',-6.65],['lettuce',-4.95],['onion',-4.45]];
    for(const [kind,x] of beds){
      const g=gardenCrop(kind,0,'mid'),list=[];
      for(let i=0;i<13;i++){const z=-11.75+i*.33;if(Math.hypot(x+6.2,z+10.6)>.7&&Math.hypot(x+5.35,z+7.9)>.5&&!(x<-7&&z>-9.9))list.push(place(x+.05*Math.sin(i*5),z,i*2.4,1.12+.12*Math.sin(i*3)))}
      planted(root,kind,g,g.attributes.uv?look('beds',bladeMaterial):rowLook(),list,60);yield 'bed';
    }
    climb(root,'oleander','bush',[place(-4.1,-5.6,0,.62)]);yield 'green';
  }
}

