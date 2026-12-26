// Builds the vineyard of vintage-plan.js: bush vines and vines on props in
// three forms, vines led between small elms, the yard where grapes are trodden,
// the jars, the mats where they dry, the watch platform, walls and the things
// pickers leave at the ends of the rows.
//
// Treaders work in a basket on a legged tray with a spout and a jar beneath it:
// the Amasis Painter's amphora in Wuerzburg, about 530 BCE (L 265, cited from
// memory). A plastered floor with a sunk tank is the farm form of the same work.
// The arrangement here is conjectural. No screw press and no barrels: both are later.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {hangFruit} from '../plants/year.js';
import {climberMaterial,climberShape,closeVine} from '../plants/climbers.js';
import {grapeBunch,grapeHeap,vineFruit} from '../plants/grape-bunch.js';
import {growTree} from '../plants/trees.js';
import {LONG,blockStone,ladder,look,shade,strip,tones,stoneWall,watchHut} from './great-grove.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {bladeBuilder,bladeMaterial} from '../plants/leaf-blades.js';
import {species} from '../plants/species.js';
import {hewnVessel} from './hewn-vessel.js';
import {innerVines,plots as innerPlots} from './inner-fields-plan.js';
import {at,scatter,scatterSteps} from './port-kit.js';
import {hideBehindWall,outline} from './wall-sight.js';
import {kit} from './small-kit.js';
import {kitMaterial,surfaced} from './sanctuary-surface.js';
import {breaches,drying,extent,floor,jars,lane,path,platform,trays,treeRow,vines,vintagePoint,vintageYaw,walls,yard} from './vintage-plan.js';

const {wood,pale,reed,clay,stone,lime,hemp}=tones,bark=[.205,.142,.088];
const must=[.075,.012,.028],skins=[.055,.010,.024],wet=[.030,.0012,.0046],foam=[.34,.15,.19],stem=[.085,.055,.022],plaster=[.50,.46,.38],stained=[.20,.055,.075],pitch=[.035,.026,.020],linen=[.50,.44,.33];
const NEAR=26,MID=95,HILL=460;

const raw=(k,...g)=>{const a=k.done(),out=mergeGeometries([a,...g]);a.dispose();g.forEach(q=>q.dispose());return out};
const plainColour=(g,c)=>{const q=g.index?g.toNonIndexed():g;for(const n of Object.keys(q.attributes))if(!['position','normal'].includes(n))q.deleteAttribute(n);const a=new Float32Array(q.attributes.position.count*3);for(let i=0;i<a.length;i++)a[i]=c[i%3];q.setAttribute('color',new T.BufferAttribute(a,3));return q};
const jar=(k,c,[x,y,z],s=1,tilt=[0,0,0])=>{
  k.turn([[0,0],[.05,.02],[.16,.26],[.185,.48],[.14,.68],[.062,.76],[.055,.92],[.077,.95],[.05,.96]].map(p=>p.map(v=>v*s)),c,[x,y,z],tilt,24);
  for(const e of [-1,1]){const p=[[e*.056,.90],[e*.13,.88],[e*.15,.78],[e*.12,.68]].map(([a,b])=>new T.Vector3(a*s,b*s,0).applyEuler(new T.Euler(...tilt)));k.cord(p.map(v=>[x+v.x,y+v.y,z+v.z]),.013*s,c,10,6)}
};
const cloth=(k,c,[x,y,z],w,d,turn=0)=>{
  const g=new T.PlaneGeometry(w,d,10,10).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.018+.018*Math.sin(9*p.getX(i)+3*p.getZ(i))*Math.cos(7*p.getZ(i)));g.computeVertexNormals();k.add(g,c,[x,y,z],[0,turn,0]);
};

// The plastered floor, 3.8 x 3.2 m, with grapes on it, its spout and the tank below.
function treadingFloor(){
  const k=kit('vintage floor'),{rng}=k;
  // Rubble footing shows under the plaster.
  for(let i=0;i<52;i++){const t=i/52*4,s=Math.floor(t),q=(t%1)*2-1,[x,z]=s===0?[2.02*q,1.72]:s===1?[2.02,1.72*q]:s===2?[-2.02*q,-1.72]:[-2.02,-1.72*q];k.add(blockStone(rng),shade(stone,rng.range(.7,1.05)),[x,.09+rng.range(-.03,.03),z],[0,rng.range(0,3),0],[.21,.17,.17],.05)}
  const tank=hewnVessel({seed:'vintage floor',half:[1.95,1.65],height:.92,wall:.17,depth:.42,batter:.05,round:.10,chips:18,wear:.015,rough:.012,colour:plaster,stain:[.27,.20,.15],inner:stained,line:.72,leaks:[[1.95,.45,.22],[-.8,1.65,.10]],n:148});
  // Trodden grapes: a dark, wet bed with whole bunches still at the back, foam where it has been driven against the rim.
  const bed=new T.PlaneGeometry(3.46,2.86,96,80).rotateX(-Math.PI/2),p=bed.attributes.position,c=new Float32Array(p.count*3),lies=(x,z)=>.60+Math.max(0,.17-.10*Math.hypot(x-.8,z-.2))+.012*Math.sin(7*x)*Math.sin(6*z)+.0045*Math.sin(23*x+5*z)*Math.sin(19*z-4*x)+.0034*Math.sin(41*x-17*z)*Math.sin(37*z+13*x);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),rim=Math.max(Math.abs(x)/1.73,Math.abs(z)/1.43),froth=Math.max(0,rim-.93+.05*Math.sin(9*x+4*z)*Math.sin(8*z-3*x))*9,f=rng.range(.80,1.25);p.setY(i,lies(x,z)+.0025*rng.random());c.set(wet.map((v,k)=>v*f+(foam[k]-v*f)*Math.min(.82,froth)),3*i)}
  bed.computeVertexNormals();const mash=bed.toNonIndexed();mash.deleteAttribute('uv');{const n=mash.attributes.position.count,q=new Float32Array(3*n);for(let i=0;i<n;i++){const j=bed.index.array[i];q.set(c.subarray(3*j,3*j+3),3*i)}mash.setAttribute('color',new T.BufferAttribute(q,3))}
  // What the feet leave of a bunch: burst skins and bare stems, half under; and a few leaves that came along in the baskets.
  const bits=kit('vintage bits'),litter=bladeBuilder(),r=bits.rng,spot=()=>[r.range(-1.62,1.62),r.range(-1.32,1.32)];
  for(let i=0;i<1300;i++){const [x,z]=spot(),s=r.range(.008,.014);bits.ball(s,shade(skins,r.range(.18,.75)),[x,lies(x,z)+.0015,z],[1.3,.34,1],[r.range(-.12,.12),r.range(0,6),r.range(-.12,.12)],0)}
  for(let i=0;i<46;i++){const [x,z]=spot(),a=r.range(0,6.28),l=r.range(.05,.09),q=t=>[x+Math.cos(a)*l*(t-.5),lies(x,z)+.006+.006*Math.sin(3*t),z+Math.sin(a)*l*(t-.5)];bits.cord([q(0),q(.5),q(1)],.0019,stem,6,4);for(const t of [.3,.55,.8]){const [u,y,w]=q(t),b=a+r.sign()*r.range(.6,1.2);bits.cord([[u,y,w],[u+Math.cos(b)*l*.28,y+.003,w+Math.sin(b)*l*.28]],.0012,stem,3,3)}}
  for(let i=0;i<24;i++){const [x,z]=spot(),a=r.range(0,6.28),k=r.range(.13,.25);litter.leaf('vine',new T.Vector3(x,lies(x,z)+.005,z),new T.Vector3(Math.cos(a),r.range(-.10,.02),Math.sin(a)),new T.Vector3(r.range(-.12,.12),1,r.range(-.12,.12)),r.range(.058,.082),{droop:.10,cup:-.10,fold:.05,wave:.07,turn:i,color:[k*1.35,k*.80,k*.55],canopy:[.55,1,.2]})}
  const heap=[];for(let i=0;i<30;i++){const g=grapeBunch(rng,{lying:true,white:i%8===3});g.rotateY(rng.range(0,6)).translate(-1.45+.75*rng.random()*(i%3+1)*.6,.70+.05*rng.random(),-1.15+rng.range(0,2.2));heap.push(g)}
  // Rail for the treaders: two forked posts and a pole across.
  for(const z of [-1.95,1.95]){k.rod([-.2,-.3,z],[-.15,2.12,z],.055,bark,10,.045);k.rod([-.15,2.05,z],[-.27,2.28,z],.028,bark,7);k.rod([-.15,2.05,z],[-.03,2.27,z],.028,bark,7)}
  k.rod([-.15,2.15,-2.25],[-.15,2.17,2.2],.042,pale,10);for(const z of [-.7,.5])k.cord([[-.15,2.2,z],[-.12,1.95,z+.02],[-.15,1.62,z],[-.13,1.5,z+.03]],.012,hemp,12,6);
  for(const z of [-1.95,1.95])k.cord([[-.22,2.12,z],[-.08,2.2,z+.05],[-.06,2.1,z],[-.22,2.18,z-.05],[-.22,2.08,z]],.011,hemp,18,5);
  // Lead spout over the tank.
  k.box(.62,.045,.24,shade(lime,.8),[2.2,.60,.45],[0,0,-.12]);for(const s of [-1,1])k.box(.62,.12,.05,shade(lime,.85),[2.2,.645,.45+s*.115],[0,0,-.12]);k.box(.6,.02,.17,must,[2.21,.632,.45],[0,0,-.12]);
  k.cord([[2.50,.60,.45],[2.60,.54,.45],[2.65,.36,.45],[2.66,.05,.45]],.028,[.14,.02,.045],14,7);
  // Sieve of wicker where the must falls.
  k.basket(.16,.10,reed,[2.66,.13,.45]);
  // Step, foot basin, pitcher and cloths.
  k.box(.75,.22,.42,shade(stone,1.05),[-.6,.11,2.02],[0,.05,0]);k.box(.7,.42,.34,shade(stone,.95),[-.6,.21,1.88-.02],[0,.02,0]);
  k.turn([[0,.02],[.25,.03],[.31,.13],[.33,.17],[.30,.17],[.23,.07],[0,.06]],clay,[-1.45,0,2.25],undefined,28);k.box(.42,.004,.42,[.10,.085,.075],[-1.45,.105,2.25]);
  jar(k,shade(clay,.9),[-1.95,0,2.3],.62);cloth(k,linen,[-.62,.42,1.92],.5,.36,.2);
  return [raw(k,tank),mergeGeometries([...heap]),raw(bits,mash),litter.done('must')];
}
const tankTop=()=>{const k=kit('vintage tank'),{rng}=k;for(let i=0;i<22;i++){const a=i/22*6.283;k.add(blockStone(rng),shade(stone,rng.range(.75,1.05)),[1.02*Math.cos(a)*1.03,.03,.86*Math.sin(a)*1.03],[0,-a,0],[.17,.10,.19],.05)}
  return raw(k,hewnVessel({seed:'vintage tank',half:[.88,.72],height:.13,wall:.10,depth:.62,batter:.01,round:.2,chips:10,colour:plaster,inner:stained,stain:stained,line:.95}))};

// Basket on a legged tray, the jar beneath the spout: as on the vases.
function treadingTray(){
  const k=kit('vintage tray'),{rng}=k,h=.62;
  for(const [x,z] of [[-.62,-.38],[-.62,.38],[.62,-.38],[.62,.38]])k.rod([x*1.12,0,z*1.12],[x*.92,h,z*.9],.045,wood,9,.05);
  for(const z of [-.38,.38])k.rod([-.66,.22,z],[.66,.22,z],.024,wood,7);
  k.box(1.62,.06,.98,pale,[0,h+.03,0],[0,0,-.03]);for(const z of [-.49,.49])k.box(1.62,.14,.05,wood,[0,h+.10,z],[0,0,-.03]);k.box(.05,.14,.98,wood,[-.80,h+.12,0]);for(const s of [-1,1])k.box(.05,.13,.36,wood,[.80,h+.07,s*.31]);
  k.box(1.5,.012,.86,must,[0,h+.068,0],[0,0,-.03]);
  k.box(.44,.035,.22,pale,[1.0,h+.015,0],[0,0,-.2]);for(const s of [-1,1])k.box(.44,.08,.03,pale,[1.0,h+.05,s*.10],[0,0,-.2]);k.box(.44,.01,.15,must,[1.0,h+.036,0],[0,0,-.2]);
  k.cord([[1.20,h,0],[1.28,h-.05,0],[1.31,h-.16,0],[1.31,.30,0]],.016,[.14,.02,.045],12,6);
  k.basket(.44,.46,reed,[-.12,h+.09,0],{flare:.10});for(const s of [-1,1])k.cord([[-.12+s*.16,h+.54,.42],[-.12+s*.13,h+.68,.45],[-.12-s*.0,h+.70,.45]],.014,hemp,10,6);
  const heap=grapeHeap(rng,.38,16);heap.translate(-.12,h+.36,0);
  // Pithos sunk to its shoulder in the ground.
  k.turn([[.30,-.1],[.34,.06],[.27,.17],[.21,.20],[.235,.235],[.27,.25],[.25,.275],[.19,.255],[.17,.12],[.17,-.1]],clay,[1.31,0,0],undefined,34);k.turn([[0,.10],[.175,.10]],must,[1.31,0,0],undefined,24);
  for(let i=0;i<9;i++)k.ball(.02,[.28,.10,.13],[1.31+.11*Math.cos(i*2.4),.10,.11*Math.sin(i*2.4)],[1,.25,1]);
  jar(k,shade(clay,1.05),[.95,0,.72],1);jar(k,clay,[1.35,.06,.85],.95,[0,.6,1.42]);
  k.basket(.27,.32,reed,[-1.25,0,.5]);
  return [raw(k),heap];
}

// Eight jars sunk in a row under a reed shade; two are filling.
function jarRow(){
  const k=kit('vintage jars'),{rng}=k;
  for(let i=0;i<8;i++){
    const x=-3.4+.97*i,z=rng.range(-.06,.06),s=rng.range(.92,1.08),open=i===2||i===5;
    k.turn([[.37,-.2],[.415,.08],[.34,.24],[.25,.29],[.275,.325],[.325,.345],[.305,.38],[.235,.355],[.21,.22],[.20,-.1]].map(p=>p.map(v=>v*s)),shade(clay,rng.range(.8,1.12)),[x,0,z],[0,i,0],36);
    k.turn([[.24,.351],[.30,.383],[.245,.36]].map(p=>p.map(v=>v*s)),pitch,[x,0,z],undefined,30);
    if(open){k.turn([[0,.17],[.21,.17]],must,[x,0,z],undefined,24);for(let j=0;j<14;j++)k.ball(.026,[.34,.14,.17],[x+.15*Math.sqrt(j/14)*Math.cos(j*2.4),.172,z+.15*Math.sqrt(j/14)*Math.sin(j*2.4)],[1.3,.25,1.1])}
    else k.turn([[0,.02],[.33,0],[.345,.03],[.29,.055],[.07,.065],[.055,.11],[0,.115]],shade(i%3?stone:clay,rng.range(.9,1.1)),[x,.375*s,z],[rng.range(-.03,.03),i,0],28);
  }
  for(const x of [-4.2,0,4.0])for(const z of [-1.15,1.25]){const y=z<0?2.35:2.0;k.rod([x,-.4,z],[x+.03,y,z],.055,bark,9,.045)}
  for(const [z,y] of [[-1.15,2.36],[1.25,2.01]])k.rod([-4.6,y,z],[4.4,y+.02,z],.042,bark,8);
  for(let i=0;i<13;i++)k.rod([-4.45+i*.73,2.47,-1.5],[-4.45+i*.73+.03,1.97,1.65],.026,pale,6);
  for(let i=0;i<190;i++){const x=-4.6+9*i/189;k.rod([x,2.53+rng.range(-.015,.015),-1.62+rng.range(-.08,.05)],[x+rng.range(-.04,.04),2.02+rng.range(-.015,.015),1.75+rng.range(-.05,.12)],.024,shade(reed,rng.range(.62,1.1)),4,.013)}
  // Mixing pole, funnel and dipper, amphoras stacked against the post.
  k.rod([-2.0,0,.75],[-1.75,2.05,1.18],.02,pale,7);k.basket(.13,.05,reed,[-1.3,.36,0]);
  for(const [x,z,t] of [[2.9,.95,-.18],[3.28,1.0,-.2],[3.62,.92,-.16],[3.1,1.32,-.24]])jar(k,shade(clay,rng.range(.85,1.12)),[x,0,z],rng.range(.93,1.04),[t,x*3,0]);
  k.turn([[0,0],[.07,.01],[.10,.06],[.085,.10],[.075,.09],[.06,.03],[0,.02]],pitch,[-.45,.49,.05],undefined,18);
  return k.done();
}
// Rush mats of about 2.3 x 1.25 m, tied in bundles. Worn ones curl at a corner
// or an edge, and a rush or two has slipped out.
function mat(form){
  const k=kit('drying mat '+form),{rng}=k,curl=(x,z)=>form===0?.16*Math.max(0,(x/1.15+z/.62)/2-.55)/.45:form===1?.10*Math.max(0,-x/1.15-.72)/.28+.05*Math.max(0,z/.62-.6):.09*Math.max(0,(-x/1.15+z/.62)/2-.5)/.5,wave=(x,z)=>.018+.010*Math.sin(3.1*x+form*2)*Math.cos(4*z)+curl(x,z);
  for(let i=0;i<40;i++){const z=-.62+.0318*i,a=-1.15-rng.range(-.02,.06),b=1.15+rng.range(-.03,.07),slip=rng.chance(.06)?.12*rng.sign():0;k.cord([0,.25,.5,.75,1].map(t=>{const x=a+(b-a)*t+slip;return [x,wave(x,z),z+.012*Math.sin(5*t+i)+slip*.2*t]}),.0165,shade(reed,rng.range(.62,1.2)),8,5)}
  for(const x of [-.95,-.32,.32,.95])k.cord([-.65,-.3,0,.3,.65].map(z=>[x+.01*z,wave(x,z)+.019,z]),.006,hemp,10,4);
  return k.done();
}
const ends={
  full(k,far){k.basket(.30,.34,reed,[0,0,0],{flare:.22});for(const s of [-1,1])k.cord([[s*.27,.30,-.08],[s*.31,.44,0],[s*.27,.30,.08]],.012,hemp,10,5);return [grapeHeap(k.rng,.27,15,{light:far}).translate(0,.27,0)]},
  cloak(k){
    // A cloak on a stake, a jar in its shade, a cup and a pruning hook.
    k.rod([0,-.3,0],[.04,1.42,.02],.026,pale,8,.02);k.rod([-.20,1.24,.03],[.24,1.27,.0],.013,pale,6);
    const g=new T.PlaneGeometry(.62,.95,18,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),t=.5-y/.95;p.setX(i,x*(.62+.45*t));p.setZ(i,.045*Math.sin(17*x+2*y)*t+.05*Math.cos(3*x)-.10*t)}g.computeVertexNormals();
    const b=g.clone();b.rotateY(Math.PI);k.add(g,[.30,.105,.062],[.02,.80,.07]);k.add(b,[.27,.09,.055],[.02,.80,-.02]);
    jar(k,shade(clay,1.1),[.42,0,.12],.55);k.turn([[0,0],[.05,.004],[.055,.03],[.075,.065],[.069,.066],[.045,.03],[0,.02]],pitch,[.62,0,.34],undefined,20);
    k.rod([.12,.02,.42],[.26,.03,.49],.014,wood,7);k.cord([[.26,.03,.49],[.33,.032,.53],[.39,.03,.49],[.38,.028,.42]],.0085,[.07,.066,.06],10,5);
    return [];
  },
  stack(k){for(let i=0;i<4;i++)k.basket(.29,.30,shade(reed,k.rng.range(.85,1.1)),[.01*i,.075*i,0],{flare:.24});k.basket(.29,.30,reed,[.66,.0,.2]);return []},
  meal(k){
    cloth(k,linen,[0,0,0],.62,.5,.3);k.turn([[0,.0],[.13,.004],[.14,.035],[.09,.062],[0,.07]],[.36,.21,.09],[-.09,.03,.02],undefined,18);k.turn([[0,.0],[.12,.004],[.125,.03],[.08,.055],[0,.06]],[.33,.19,.08],[.13,.03,-.10],undefined,18);
    for(let i=0;i<9;i++)k.ball(.018,i%3?[.05,.045,.03]:[.14,.15,.05],[.13+.05*Math.cos(i*2.4),.045,.10+.05*Math.sin(i*2.4)],[1,.9,1.2]);
    // Sun hat of felt, and the forked pole two men carry baskets on.
    k.turn([[.0,.115],[.07,.11],[.095,.06],[.10,.02],[.21,.0],[.215,.008],[.10,.03]],[.40,.30,.17],[-.42,.0,.42],[.1,0,.08],28);k.rod([-.9,.03,-.42],[1.1,.03,-.55],.026,pale,8);
    return [];
  },
};

const barkMaps=()=>{if(typeof document==='undefined')return {};const {map,normalMap,roughnessMap}=getPbrSet('bark_brown_02');return {map,normalMap,roughnessMap}};

// Every leaf whole, then folded once, then sprays on cards.
// Nothing within 4 m of the eye is ever a coarse form (test/near-plants.test.mjs).
const CLOSE=4.4,LEAFY=9.5;
export function* growVintage({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='great-vineyard';
  // The treading yard's gear, props and ladder in the grain of the finer kit. The fruit keeps its own.
  const gear=kitMaterial();
  // The small vineyards inside the city wall (inner-fields-plan.js) grow in the same batches.
  const list=[...vines(),...innerVines()],small=look('small-kit',{roughness:.86,side:T.DoubleSide}),masonry=declareFinish(look('vintage-poros-stone',{roughness:.93}),{kind:'stone'}),fruitSkin=hangFruit(look('vintage-berries',{roughness:.52}),'vine'),harvest=hangFruit(small.clone(),'vine') /* full baskets: only while there are grapes */,
    soil=declareFinish(look('vintage-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{kind:'earth'}),leaf=climberMaterial('vine');
  yield;
  const place=(u,v,yaw=0,o)=>{const [x,z]=vintagePoint(u,v);return at(x,ground(x,z),z,vintageYaw+yaw,o)};
  yield;
  // The same, tilted with the slope and clear of the painted ground.
  const up=new T.Vector3(0,1,0),n=new T.Vector3(),spin=new T.Quaternion(),tilt=new T.Quaternion();
  yield;
  const rest=(u,v,yaw=0,o)=>restAt(...vintagePoint(u,v),vintageYaw+yaw,o);
  const restAt=(x,z,yaw,{lift=.05,s=1}={})=>{const e=.9;n.set(ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)).normalize();
    return new T.Matrix4().compose(new T.Vector3(x,ground(x,z)+lift,z),tilt.setFromUnitVectors(up,n).multiply(spin.setFromAxisAngle(up,yaw)),new T.Vector3(s,s,s))};
  yield;
  // Vines, by kind and form.
  for(const kind of ['gobelet','staked','cutting'])for(let form=0;form<(kind==='gobelet'?3:1);form++){
    yield;
    const some=list.filter(q=>q.kind===kind&&q.form===form),shape=climberShape('vine',kind,form),seats=some.map(q=>at(q.x,ground(q.x,q.z),q.z,q.yaw,{sx:q.scale*.88,sy:q.scale*(kind==='staked'?1.05:.95),sz:q.scale*.88}));
    // Dust dulls the leaves; a few plants turn yellow or red early.
    const tints=some.map(q=>new T.Color(q.tone,q.tone,q.tone*.93).multiply(new T.Color(...(q.turn<.05?[1.32,.72,.62]:q.turn<.17?[1.22,1.04,.72]:[.98,.97,.92])))),name=`great-vineyard:${kind}-${form}`;
    // Two tiers that meet switch at the same metre; `ring` cuts the inner edge.
    const ring=(name,g,m,from,to,spread,o={})=>{
      const mesh=scatter(name,g,m,seats,{tier:from?'far':'near',reach:from||to,spread:from?spread[0]:spread[1],until:from?to:undefined,ending:spread[1],colors:tints,...o});group.add(mesh)};
    if(kind==='cutting'){
      ring(name+'-close',closeVine(kind,form),bladeMaterial(),0,NEAR,[0,8],{cast:true});
      ring(name+'-hill',shape.hill,leaf,NEAR,0,[8,8],{max:MID});continue;
    }
    ring(name+'-close',closeVine(kind,form),bladeMaterial(),0,CLOSE,[0,1]);
    ring(name+'-leafy',closeVine(kind,form,true),bladeMaterial(),CLOSE,LEAFY,[1,2]);
    ring(name,shape.near,leaf,LEAFY,NEAR,[2,8]);
    ring(name+'-mid',shape.far,leaf,NEAR,MID,[8,15]);
    ring(name+'-hill',shape.hill,leaf,MID,0,[15,15],{max:HILL});
    // The cards throw the shadow for every form.
    ring(name+'-shade',shape.near,leaf,0,6,[0,1],{cast:true,shade:true});
    ring(name+'-shade-mid',shape.far,leaf,6,0,[1,1],{cast:true,shade:true,max:36});
  }
  yield;
  for(const white of [false,true])for(const high of [false,true]){
    const some=list.filter(q=>q.fruit&&q.white===white&&(q.kind==='staked')===high);
    if(!some.length)continue;
    yield;
    const seats=some.map(q=>at(q.x,ground(q.x,q.z),q.z,q.yaw,{sx:q.scale*.88,sy:q.scale*.95,sz:q.scale*.88})),name=`great-vineyard:grapes-${+white}${+high}`,o={white,high,count:high?6:7};
    group.add(scatter(name,vineFruit(`${white}/${high}`,o),fruitSkin,seats,{tier:'near',reach:4.5,spread:1}),scatter(name+'-plain',vineFruit(`${white}/${high}`,{...o,light:true}),fruitSkin,seats,{tier:'far',reach:4.5,spread:1,max:15}));
  }
  yield;
  const props=list.filter(q=>q.kind!=='gobelet'),pk=kit('vine prop');pk.rod([0,-.3,0],[.02,1.52,.01],.024,bark,8,.02);pk.rod([.02,1.48,.01],[.08,1.66,.03],.013,bark,6);pk.rod([.02,1.48,.01],[-.05,1.64,-.01],.013,bark,6);
  yield;
  for(const y of [.55,1.0,1.3])pk.cord([[.03,y,.03],[.09,y+.01,0],[.03,y,-.03],[-.03,y+.01,0],[.03,y,.03]],.006,hemp,10,4);
  group.add(scatter('great-vineyard:props',surfaced(pk.done()),gear,props.map(q=>at(q.x,ground(q.x,q.z),q.z,q.yaw,{sy:q.kind==='cutting'?.55:1,sx:q.kind==='cutting'?.7:1,sz:q.kind==='cutting'?.7:1})),{max:58}));

  // Elms along the lane, kept low, with a vine on each and swags between them.
  {
    const [crown,stem]=growTree('elm',{...barkMaps(),roughness:.95}),r=new RNG('vintage/elms'),k=.36,seats=[],slim=[],swags=[];
    for(const v of treeRow)for(const s of [-1,1]){
      const y=vintagePoint(lane+s*3.2,v),turn=r.range(0,6.28),h=k*r.range(.92,1.1);seats.push(at(y[0],ground(...y)-.03,y[1],turn,{sx:h*1.05,sy:h*.98,sz:h*1.05}));slim.push(place(lane+s*3.2,v,s>0?-Math.PI/2:Math.PI/2,{sy:.8}));
      collisionWorld?.addCylinder({cx:y[0],cz:y[1],radius:.17,minY:ground(...y)-1,maxY:ground(...y)+3,tag:'tree',blocksCamera:false});
      if(v<treeRow.at(-1)){const a=y,b=vintagePoint(lane+s*3.2,v+5),L=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,ya=ground(...a),yb=ground(...b);
        swags.push(at(x,(ya+yb)/2+2.05,z,Math.atan2(a[1]-b[1],b[0]-a[0]),{sx:L/4,roll:Math.atan2(yb-ya,L)}))}
    }
    crown.material.name='great-vineyard-elm-fol-0';declareFinish(crown.material,{kind:'leaf'});Object.assign(crown.material,{alphaTest:.36});stem.material.name='great-vineyard-elm-bark-0';declareFinish(stem.material,{kind:'bark'});stem.material.color.setRGB(1.05,1.0,.92);
    group.add(scatter('great-vineyard:elm-leaf',crown.geometry,crown.material,seats,{tier:'near',reach:40,cast:true}),scatter('great-vineyard:elm-leaf-mid',crown.far,crown.material,seats,{tier:'far',reach:40,max:HILL}),
      scatter('great-vineyard:elm-wood',stem.geometry,stem.material,seats,{tier:'near',reach:40,cast:true}),scatter('great-vineyard:elm-wood-mid',stem.far,stem.material,seats,{tier:'far',reach:40,max:HILL}));
    for(const [name,shape,where] of [['trunk-vine','slim',slim],['swag','swag',swags]]){const s=climberShape('vine',shape,3);group.add(scatter('great-vineyard:'+name,s.near,leaf,where,{tier:'near',reach:36,cast:true}),scatter('great-vineyard:'+name+'-mid',s.far,leaf,where,{tier:'far',reach:36,max:240}))}
    const hung=[],hr=new RNG('vintage/hung');for(const m of swags)for(let i=0;i<5;i++){const t=hr.range(.08,.92),q=new T.Vector3((t-.5)*4,-.34*Math.sin(Math.PI*t)-.02,hr.range(-.1,.1)).applyMatrix4(m);hung.push(at(q.x,q.y,q.z,hr.range(0,6)))}
    group.add(scatter('great-vineyard:hung-grapes',grapeBunch(new RNG('hung'),{length:.23}),fruitSkin,hung,{max:26}));
  }

  // Hoed ground. One coarse sheet with frayed edges, and darker cups at the stocks.
  const speck=new RNG('vintage/soil'),brown=()=>{const k=.86+.20*speck.random();return [.098*k,.062*k,.038*k]},worn=t=>{const k=1-.16*Math.abs(Math.abs(t)-.42)/.58;return [.40*k,.31*k,.21*k]},rut=t=>-.035*Math.exp(-(((Math.abs(t)-.42)/.2)**2)),lay=(p,w,o)=>strip(p,w,ground,{point:vintagePoint,...o});
  yield;
  const sheets=[];for(const [a,b] of [[1.5,lane-3],[lane+3,198.5]])for(const [c,d] of [[10,path-1.8],[path+1.8,134]])sheets.push(lay([[a,(c+d)/2],[b,(c+d)/2]],d-c,{across:40,step:2.1,color:brown,lift:.022,soft:.05,ends:2.5}));
  yield;
  const ways=[lay([[lane,.5],[lane,135]],4.0,{color:worn,dip:rut}),lay([[2,path],[lane-1.6,path]],2.1,{color:worn}),lay([[lane+1.6,path],[198,path]],2.1,{color:worn}),
    lay([[yard.u[0]-1.5,29],[lane-1,29]],29,{across:44,color:()=>{const k=.86+.24*speck.random();return [.36*k,.275*k,.185*k]},soft:.24,ends:4}),lay([[lane+1,22.5],[drying.u[1]+1.5,22.5]],16.5,{across:30,color:()=>{const k=.92+.14*speck.random();return [.43*k,.345*k,.245*k]},soft:.25,ends:3})];
  yield;
  for(const [name,parts,order] of [['tilth',sheets,1],['ways',ways,2]]){const m=new T.Mesh(mergeGeometries(parts),soil);parts.forEach(g=>g.dispose());m.name='great-vineyard:'+name;m.receiveShadow=true;m.renderOrder=order;m.userData.streetDetailMaxDist=650;group.add(m)}
  yield;
  // Ploughed close to the eye: ridges along the rows and a hoed dish at each stock.
  const furrow=(u,v)=>{const dish=Math.exp(-((Math.hypot(u,v*1.1)/.34)**2)),ridge=.5+.5*Math.cos(v*2*Math.PI/.47+.35*Math.sin(3*u));return {ridge,dish,h:.075*ridge*(1-dish)}},beds=new Map(),bedKey=(u,v)=>Math.floor(u/1.5)+','+Math.floor(v/1.5);
  yield;
  for(const q of vines()){const k=bedKey(q.u,q.v);beds.has(k)?beds.get(k).push(q):beds.set(k,[q])}
  /** Height of the ploughed earth over the plot at one spot. */
  const tilth=(u,v)=>{let h=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of beds.get(bedKey(u+1.5*i,v+1.5*j))??[]){const a=u-q.u,b=v-q.v;if(Math.abs(a)<1.15&&Math.abs(b)<1.35)h=Math.max(h,.036+furrow(a,b).h)}return h};
  yield;
  const plots=list.map(q=>restAt(q.x,q.z,q.row??vintageYaw,{lift:0}));
  yield;
  for(const [name,nu,nv,o] of [['furrows',9,33,{tier:'near',reach:11}],['furrows-plain',3,20,{tier:'far',reach:11,max:34}]]){const pos=[],col=[],ix=[],r=new RNG('vintage/furrows');
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=(i/nu-.5)*2.5,v=(j/nv-.5)*2.9,{ridge,dish,h:even}=furrow(u,v),h=even+.012*r.range(-1,1)*(1-dish),k=(.66+.62*ridge)*r.range(.82,1.18)*(1-.25*dish);
      pos.push(u,.028+h,v);col.push(.086*k,.053*k,.032*k,Math.min(1,(1.25-Math.abs(u))/.30)*Math.min(1,(1.45-Math.abs(v))/.35));if(i&&j){const a=(i-1)*(nv+1)+j-1,b=a+1,c=a+nv+1,e=c+1;ix.push(a,b,c,b,e,c)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(nv+4)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix);g.computeVertexNormals()}
    const m=scatter('great-vineyard:'+name,g,soil,plots,{spread:3,...o});m.renderOrder=3;group.add(m)}
  yield;
  // Clods and stones the hoe threw up.
  const pr=new RNG('vintage/clods'),clod=plainColour(new T.IcosahedronGeometry(1,0),[1,1,1]);
  yield;
  const clods=[],greys=[];for(const q of list)for(let i=0;i<3;i++){const a=pr.range(0,6.28),d=pr.range(.3,1.2),x=q.x+d*Math.cos(a),z=q.z+d*Math.sin(a),s=.018+.055*pr.random()**2;clods.push(at(x,ground(x,z)+.05+.35*s,z,a,{sx:s,sy:s*.7,sz:s*.85}));const l=pr.range(.7,1.2);greys.push(pr.chance(.7)?new T.Color(.12*l,.078*l,.048*l):new T.Color(.40*l,.38*l,.33*l))}
  group.add(scatter('great-vineyard:clods',clod,masonry,clods,{colors:greys,max:15}));

  // Walls.
  const pieces=[[],[],[]],greysW=[[],[],[]];let w=0;
  yield;
  for(const [[a,b],[c,d]] of walls){
    const L=Math.hypot(c-a,d-b),m=Math.round(L/LONG)||1,s=L/m/LONG;
    for(let i=0;i<m;i++){
      const p=vintagePoint(a+(c-a)*i/m,b+(d-b)*i/m),q=vintagePoint(a+(c-a)*(i+1)/m,b+(d-b)*(i+1)/m),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),k=w++%3;
      const mu=a+(c-a)*(i+.5)/m,mv=b+(d-b)*(i+.5)/m,fall=Math.min(...breaches.map(e=>Math.hypot(e[0]-mu,e[1]-mv))),stand=fall<1.6?.45:fall<3.8?.72:.90+.12*Math.sin(w*1.7)+.05*Math.sin(w*.41);
      pieces[k].push(at(x,(y0+y1)/2-.02,z,yaw,{roll:Math.atan2(y1-y0,L/m),sx:s*1.01,sy:stand}));greysW[k].push(new T.Color().setScalar(.90+.15*Math.sin(w*2.3)));
      collisionWorld?.addOBB({cx:x,cz:z,halfW:L/m/2+.03,halfD:.34,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+stand,tag:'vineyard-wall',blocksCamera:false});
    }
  }
  yield;
  for(let k=0;k<3;k++){yield;stoneWall(group,'great-vineyard',k,pieces[k],masonry,{max:420,colors:greysW[k]})}

  // The yard.
  const set=(name,geometry,material,u,v,yaw=0,{cast=true,max,lift=0}={})=>{const [x,z]=vintagePoint(u,v),m=new T.Mesh(geometry,material);m.name='great-vineyard:'+name;m.position.set(x,ground(x,z)+lift,z);m.rotation.y=vintageYaw+yaw;m.castShadow=m.userData.castShadow=cast;m.receiveShadow=true;if(max)m.userData.streetDetailMaxDist=max;group.add(m);return m};
  yield;
  const block=(u,v,hu,hv,h,yaw=0)=>{const [x,z]=vintagePoint(u,v),y=ground(x,z);collisionWorld?.addOBB({cx:x,cz:z,halfW:hu,halfD:hv,rotY:vintageYaw+yaw,minY:y-1,maxY:y+h,tag:'vineyard-yard',blocksCamera:false})};
  const [basin,trodden,mash,litter]=treadingFloor(),mashed=hangFruit(look('vintage-mash',{roughness:.13}),'vine');set('floor',surfaced(basin),gear,floor.u,floor.v,0,{max:170});set('trodden',trodden,harvest,floor.u,floor.v,0,{max:90,cast:false});set('mash',mash,mashed,floor.u,floor.v,0,{max:90,cast:false});set('mash-leaves',litter,bladeMaterial(),floor.u,floor.v,0,{max:30,cast:false});block(floor.u,floor.v,2.05,1.75,.9);
  yield;
  set('tank',surfaced(tankTop()),gear,floor.u+3.15,floor.v+.45,0,{max:90});block(floor.u+3.15,floor.v+.45,1.1,.95,.3);
  yield;
  const juice=new T.MeshStandardMaterial({color:0x32060f,roughness:.10});juice.name='must-liquid';hangFruit(juice,'vine');
  set('must',new T.CircleGeometry(1,40).rotateX(-Math.PI/2).scale(.76,1,.6),juice,floor.u+3.15,floor.v+.45,0,{cast:false,max:60,lift:-.03});
  const [tray,inBasket]=treadingTray();set('tray',surfaced(tray),gear,trays.u,trays.v,.35,{max:120});set('in-basket',inBasket,harvest,trays.u,trays.v,.35,{max:60,cast:false});block(trays.u,trays.v,.85,.52,1.2,.35);
  yield;
  set('jars',surfaced(jarRow()),gear,jars.u,jars.v,0,{max:170});block(jars.u,jars.v,3.8,.36,.45);
  set('watch',surfaced(watchHut()),gear,platform.u,platform.v,Math.PI/2,{max:330});block(platform.u,platform.v,1.1,1.15,1.9);
  yield;
  // A ladder in the vines on the elms.
  const lk=kit('vintage ladder');ladder(lk,[0,-.05,0],[-.75,2.7,0]);set('ladder',surfaced(lk.done()),gear,lane+4.3,98.2,0,{max:80});

  // Drying floor.
  const matKinds=[[],[],[]],lying=[],dr=new RNG('vintage/drying');
  yield;
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    if(dr.chance(.13))continue;
    const u=drying.u[0]+3+3.1*i+dr.range(-.38,.38),v=drying.v[0]+2.3+3.4*j+dr.range(-.62,.62),yaw=dr.range(-.42,.42)+(dr.chance(.16)?1.35:0);matKinds[dr.int(0,2)].push(rest(u,v,yaw,{lift:.05+.012*dr.random()}));
    if(i===5&&j>1)continue;
    // Spread by hand: thin at one end, heaped at the other, some already gathered.
    const full=dr.range(.45,1),lean=dr.range(-1,1);
    for(let n=0;n<34;n++){if(dr.random()>full+.35*lean*((n%9)/4-1))continue;const a=-1.0+.255*(n%9)+dr.range(-.11,.11),b=-.46+.30*Math.floor(n/9)+dr.range(-.13,.13),c=Math.cos(yaw),s=Math.sin(yaw);lying.push({m:rest(u+a*c+b*s,v-a*s+b*c,dr.range(0,6.28),{lift:.082}),dry:i<3})}
  }
  matKinds.forEach((m,i)=>{if(m.length)group.add(scatter('great-vineyard:mats-'+i,mat(i),small,m,{max:85}))});
  yield;
  for(const dry of [true,false]){const m=lying.filter(q=>q.dry===dry).map(q=>q.m),lump=plainColour(new T.IcosahedronGeometry(1,0).scale(.095,.028,.05).translate(0,.02,0),dry?[.10,.04,.035]:[.075,.022,.05]);
    group.add(scatter('great-vineyard:drying-'+dry,grapeBunch(new RNG('drying/'+dry),{lying:true,dry:dry?.8:.15}),fruitSkin,m,{tier:'near',reach:13}),scatter('great-vineyard:drying-far-'+dry,lump,fruitSkin,m,{tier:'far',reach:13,max:75}))}

  // Trodden into the yard: damp, spilt must, stalks, leaves and husks.
  const tr=new RNG('vintage/yard litter'),spill=new T.CircleGeometry(1,18).rotateX(-Math.PI/2);{const m=spill.attributes.position.count,c=new Float32Array(4*m);for(let i=0;i<m;i++)c.set([1,1,1,i?0:.9],4*i);spill.setAttribute('color',new T.BufferAttribute(c,4))}
  yield;
  const pools=[],poolTint=[],about=[[floor.u+3.6,floor.v+.6,2.4],[floor.u+3.1,floor.v-1.1,1.6],[trays.u+1.2,trays.v-.2,1.7],[jars.u-1,jars.v-.9,2.2],[jars.u+1.6,jars.v-1.0,1.8],[floor.u-.7,floor.v+2.3,1.6],[84.5,30.6,1.5]];
  yield;
  for(const [u,v,s] of about)for(let i=0;i<4;i++){pools.push(rest(u+tr.range(-.8,.8),v+tr.range(-.8,.8),tr.range(0,6.28),{lift:.035,s:s*tr.range(.35,.8)}));poolTint.push(i%2?new T.Color(.17,.115,.075):new T.Color(.13,.055,.05))}
  yield;
  const stains=scatter('great-vineyard:stains',spill,soil,pools,{colors:poolTint,max:110});stains.renderOrder=4;group.add(stains);
  yield;
  const bits=[[],[]],bitTint=[[],[]];
  yield;
  for(let i=0;i<4600;i++){const near=i%3,[u,v,s]=tr.pick(about),a=tr.range(0,6.28),d=near?s*1.5*Math.sqrt(tr.random()):0,U=near?u+d*Math.cos(a):tr.range(yard.u[0],lane),W=near?v+d*Math.sin(a):tr.range(yard.v[0],yard.v[1]),k=i%4?1:0;
    bits[k].push(rest(U,W,tr.range(0,6.28),{lift:Math.max(.047,tilth(U,W)+.004),s:tr.range(.7,1.35)}));const c=k?tr.pick([[.24,.17,.07],[.14,.16,.05],[.30,.21,.09],[.17,.10,.05]]):tr.pick([[.09,.02,.04],[.20,.15,.07],[.07,.03,.04]]);bitTint[k].push(new T.Color(...c))}
  yield;
  // Under each vine lie the first leaves of late summer, thickest near the stock.
  {const r=new RNG('vintage/litter');let n=0;for(const q of vines()){if(++n%200===0)yield;for(let i=r.int(12,30);i--;){const a=r.range(0,6.28),d=.12+1.05*r.random()**.8,U=q.u+d*Math.cos(a),W=q.v+d*Math.sin(a),k=r.range(.75,1.25);bits[1].push(rest(U,W,r.range(0,6.28),{lift:tilth(U,W)+.004,s:r.range(.8,1.5)}));bitTint[1].push(new T.Color(...r.pick([[.30,.20,.075],[.24,.15,.06],[.34,.27,.09],[.16,.17,.055],[.26,.12,.05]]).map(c=>c*k)))}}}
  yield;
  const stalk=plainColour(mergeGeometries([[.042,.0025,.0025,0,0],[.018,.002,.002,.8,.010],[.018,.002,.002,-.8,-.010],[.007,.005,.007,0,.021]].map(([a,b,c,turn,x])=>new T.BoxGeometry(a,b,c).rotateY(turn).translate(x,.003,turn*.008))),[1,1,1]);
  yield;
  // Dry leaves use the painted blade, rolled up at the edges. The tint turns its
  // green into straw and rust: wanted colour over the blade's own.
  const curl=bladeBuilder();curl.leaf('vine',new T.Vector3(0,.004,-.014),new T.Vector3(0,.12,1),new T.Vector3(0,1,0),.044,{fine:false,droop:-.10,cup:.42,fold:.10,wave:.07,turn:1.3});
  yield;
  const own=new T.Color(species.vine.leaf[2]),dry=[];
  for(const c of bitTint[1]){dry.push(new T.Color(Math.min(3.2,1.2*c.r/own.r),Math.min(2,1.2*c.g/own.g),Math.min(3,1.2*c.b/own.b)));if(dry.length%16000===0)yield}
  yield;
  group.add(scatter('great-vineyard:stalks',stalk,small,bits[0],{colors:bitTint[0],max:16}));
  yield;
  group.add(yield* scatterSteps('great-vineyard:fallen',curl.done('fallen'),bladeMaterial(),bits[1],{colors:dry,max:18}));

  // What the pickers left where the rows meet the paths.
  const er=new RNG('vintage/row ends'),spots={full:[],cloak:[],stack:[],meal:[]},names=Object.keys(spots);
  yield;
  for(let i=0;i<46;i++){const cross=i%3===0,u=cross?er.range(8,192):lane+er.sign()*2.3,v=cross?path+er.sign()*1.25:er.range(12,72);if(cross&&Math.abs(u-lane)<4||!cross&&u<lane&&v<45)continue;spots[er.pick(['full','full','full','cloak','stack','meal'])].push(place(u,v,er.range(-.5,.5)+(u>lane?0:Math.PI)))}
  yield;
  for(const [u,v] of [[76.2,20.2],[77,19.9],[75.7,21],[84.4,30],[85.1,30.5],[74.2,36.6],[82.4,27.2],[83.2,27.5],[88.6,34.6]])spots.full.push(place(u,v,u));
  spots.stack.push(place(70.5,24,1),place(90,31.5,2),place(77.6,29.4,.6));spots.cloak.push(place(71.4,29.5,.4));spots.meal.push(place(90.2,41.4,.4));
  yield;
  for(const name of names)if(spots[name].length){
    yield;
    const make=far=>{const k=kit('row end '+name),extra=ends[name](k,far);return raw(k,...extra)};
    if(name==='full')group.add(scatter('great-vineyard:left-full',make(false),harvest,spots.full,{tier:'near',reach:7,spread:2,cast:true}),scatter('great-vineyard:left-full-plain',make(true),harvest,spots.full,{tier:'far',reach:7,spread:2,max:40,cast:true}));
    else group.add(scatter('great-vineyard:left-'+name,make(false),small,spots[name],{max:40,cast:true}))}
  yield;
  engine.addWorld(group,{outsideTemple:true});
  // The vines share their batches with the plots inside the wall, so these stay
  // in the picture wherever one of those can be seen. The yard and its gear do not.
  const vinesOnly=new T.Group();vinesOnly.name='great-vineyard:vines';
  for(const m of [...group.children])if(/:(gobelet|staked|cutting|grapes|props|furrows|clods|litter)/.test(m.name))vinesOnly.add(m);
  engine.addWorld(vinesOnly,{outsideTemple:true});
  const edge=outline(extent,vintagePoint,ground,6),within=innerPlots.filter(f=>f.use==='vines');
  hideBehindWall(engine,group,edge);hideBehindWall(engine,vinesOnly,edge,(x,z)=>within.some(f=>Math.hypot(f.x-x,f.z-z)<HILL+f.w));
  return {group,vines:vines()};
}
