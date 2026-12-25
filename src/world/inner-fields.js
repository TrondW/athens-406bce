// Builds the ground of inner-fields-plan.js: dug earth, beds, stubble and trodden
// lanes in one sheet, wells with their sweeps, threshing floors with straw, and
// what lies at the corner of a field. The rest joins the batches of its kind.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {innerWays} from '../data/inner-fields.js';
import {declareFinish} from '../materials/finish.js';
import {drape,dung,mattock,painted,straw,strawStack,wellHead,wellSweep,willow} from './farm-kit.js';
import {blockStone,look,shade,strip,tones} from './great-grove.js';
import {at,scatter,scatterSteps} from './port-kit.js';
import {kit} from './small-kit.js';
import {bedAt,innerFloors,innerTrees,innerWells,plotPoint,plots,tilth} from './inner-fields-plan.js';

const {reed,stone}=tones;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const dark=[.092,.060,.038],dry=[.215,.155,.100],path=[.33,.25,.165],stubble=[.47,.37,.19];
// [metres along, metres across] between two points, and the cover at the middle.
const greens={cabbage:[.125,.185,.085],beet:[.105,.150,.045],lettuce:[.165,.235,.065],bean:[.085,.150,.040],melon:[.110,.165,.045],gourd:[.090,.155,.040],chickpea:[.130,.170,.060],leek:[.105,.170,.080],onion:[.150,.190,.080]};
const grain={beds:[1.4,.25],fallow:[1.5,.21],vines:[1.5,.36],orchard:[1.1,1.1],stubble:[1.3,.5],camp:[1.2,1.2],floor:[.8,.8]};
function sheet(f,ground,trees){
  const [su,sv]=grain[f.use],nu=Math.ceil(2*f.w/su),nv=Math.ceil(2*f.d/sv),pos=[],col=[],ix=[],r=new RNG('inner soil/'+f.i),own=trees.filter(t=>Math.hypot(t.x-f.x,t.z-f.z)<f.w+f.d),tone=r.range(.88,1.14);
  // The leaves cover the bed: earth between them looks green from farther off than the plants are drawn.
  const planted=f.use==='beds'?Array.from({length:nv+1},(_,j)=>bedAt(f,-f.d+2*f.d*j/nv)):[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=-f.w+2*f.w*i/nu,v=-f.d+2*f.d*j/nv,[x,z]=plotPoint(f,u,v),edge=Math.min(f.w-Math.abs(u),f.d-Math.abs(v))+.16*Math.sin(1.9*u+f.i)+.13*Math.sin(2.7*v),[h,bed]=tilth(f,u,v),broad=.5+.5*Math.sin(.5*u+f.i)*Math.sin(.7*v+2*f.i);
    let c,a=1,y=h;
    if(f.use==='beds'){const b=planted[j];c=mix(shade(path,.62),b&&u<b.to?mix(dark,greens[b.kind],.34+.16*broad):dark,bed)}
    else if(f.use==='fallow')c=mix(dark,shade(dry,1.05),.25+.6*bed*(.5+.5*broad));
    else if(f.use==='vines')c=mix(shade(dark,1.1),dry,.2+.4*broad+.2*bed);
    else if(f.use==='orchard'){const d=Math.min(9,...own.map(t=>Math.hypot(t.x-x,t.z-z)));c=mix(dark,dry,.25+.55*S(.8,1.7,d)*(.5+.5*broad));a=.62+.38*(1-S(1.2,2.6,d))}
    else if(f.use==='stubble'){c=mix(stubble,dry,.5+.42*Math.cos(v*2*Math.PI/1.0+.3*Math.sin(u)));a=.55+.35*broad}
    else if(f.use==='floor'){const d=Math.hypot(x-f.x,z-f.z);c=mix(path,stubble,.25+.4*broad);a=1-S(f.d-1,f.d+.6,d)}
    else{c=mix(path,dry,.6*broad);a=.35+.5*broad}
    const k=tone*r.range(.88,1.10);pos.push(x,ground(x,z)+.018+y*S(.05,.5,edge),z);col.push(...c.map(v=>v*k),a*S(.05,.75,edge));
    if(i&&j){const p=(i-1)*(nv+1)+j-1,q=p+1,m=i*(nv+1)+j-1,n=m+1;ix.push(p,q,m,q,n,m)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(ix);g.computeVertexNormals();return g;
}
function stones(r,seed){
  const k=kit('inner floor '+seed),{rng}=k,n=Math.round(r*7);
  for(let i=0;i<n;i++){const a=i/n*6.2832;if(i>3&&i<7)continue;k.add(blockStone(rng),shade(stone,rng.range(.72,1.15)),[r*Math.cos(a),rng.range(-.02,.045),r*Math.sin(a)],[0,-a+rng.range(-.14,.14),0],[rng.range(.13,.21),.14,rng.range(.24,.46)],.05)}
  k.rod([0,-.4,0],[.03,1.1,0],.07,tones.wood,10,.055);
  const g=new T.SphereGeometry(1,30,12,0,6.2832,0,Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,1.5*x,.55*(1-Math.pow(Math.hypot(x,z),1.25))+.05*rng.range(-1,1)*y,1.2*z)}g.computeVertexNormals();
  return mergeGeometries([k.done(),painted(g.translate(-r*.4,.05,-r*.25),()=>shade(straw,rng.range(.5,.95)))]);
}
// What is left at the edge of a field: brushwood, baskets and a mattock, dung, cleared stones.
const corners=[k=>{const {rng}=k;for(let i=0;i<60;i++){const y=.05+.62*rng.random(),s=.62*(1-y*.9),a=rng.range(-.16,.16);k.rod([-.85+rng.range(-.15,.15),y,rng.range(-s,s)],[.85+rng.range(-.2,.2),y+rng.range(-.06,.08),rng.range(-s,s)+a],rng.range(.014,.034),shade(rng.chance(.6)?tones.bark:willow,rng.range(.7,1.3)),5,.01)}},
  k=>{k.basket(.27,.30,reed,[0,0,0],{fill:[.10,.17,.05],lump:.045});k.basket(.25,.27,reed,[.62,0,.18],{fill:[.24,.10,.07],lump:.04});k.basket(.24,.25,willow,[.25,0,.62]);mattock(k,[-.5,.04,.5],[.35,.06,-.55])},
  k=>{const {rng}=k,g=new T.SphereGeometry(1,22,9,0,6.2832,0,Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const m=1+.1*Math.sin(5*p.getX(i)+3*p.getZ(i))+.05*rng.range(-1,1);p.setXYZ(i,.9*p.getX(i)*m,.48*p.getY(i)*m-.02,.7*p.getZ(i)*m)}g.computeVertexNormals();k.add(g,shade(dung,1.15),[0,0,0],[],1,.25);for(let i=0;i<70;i++){const a=rng.range(0,6.283),d=rng.random(),b=rng.range(0,6);k.rod([.85*d*Math.cos(a),.46*Math.sqrt(1-d*d)+.01,.66*d*Math.sin(a)],[.85*d*Math.cos(a)+.13*Math.cos(b),.46*Math.sqrt(1-d*d)+.03,.66*d*Math.sin(a)+.13*Math.sin(b)],.005,shade(straw,rng.range(.6,1.2)),3)}},
  k=>{const {rng}=k;for(let i=0;i<48;i++){const d=Math.sqrt((i+.5)/48),a=i*2.4,s=rng.range(.10,.2);k.add(blockStone(rng),shade(stone,rng.range(.7,1.15)),[.8*d*Math.cos(a),.34*(1-d)+.03,.7*d*Math.sin(a)],[rng.range(-.6,.6),a,rng.range(-.5,.5)],[s*1.1,s*.72,s*.85],.05)}}];

export function* growInnerFields({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='inner-fields';
  const small=look('small-kit',{roughness:.86,side:T.DoubleSide}),masonry=declareFinish(look('inner-poros-stone',{roughness:.94}),{kind:'stone'}),
    soil=declareFinish(look('inner-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{kind:'earth'});
  // One sheet for each stretch of land, so that what is out of sight is not drawn.
  const blocks=new Map(),trees=innerTrees();
  const file=(x,z,g)=>{const key=Math.floor(x/260)+'/'+Math.floor(z/260);blocks.has(key)?blocks.get(key).push(g):blocks.set(key,[g])};
  for(const f of plots)if(grain[f.use]){yield;file(f.x,f.z,sheet(f,ground,trees))}
  const worn=t=>{const k=1-.16*Math.abs(Math.abs(t)-.42)/.58;return path.map(v=>v*k)};
  for(const [w,pts] of innerWays){yield;file(...pts[pts.length>>1],strip(pts,w,ground,{point:(x,z)=>[x,z],across:6,step:1,color:worn,dip:t=>-.015*(1-t*t),soft:.5,ends:1.2}))}
  for(const [key,parts] of blocks){yield;for(const g of parts)for(const n of Object.keys(g.attributes))if(!['position','normal','color'].includes(n))g.deleteAttribute(n);
    const m=new T.Mesh(mergeGeometries(parts),soil);parts.forEach(g=>g.dispose());m.name='inner-fields:ground-'+key;m.receiveShadow=true;m.renderOrder=1;m.userData.streetDetailMaxDist=900;group.add(m)}
  yield;
  const solid=(x,z,radius,h,tag)=>collisionWorld?.addCylinder({cx:x,cz:z,radius,minY:ground(x,z)-1,maxY:ground(x,z)+h,tag,blocksCamera:false});
  {const wells=innerWells(),a=kit('inner well'),b=kit('inner sweep');wellHead(a,blockStone);wellSweep(b);yield;
    const seats=wells.map(w=>at(w.x,ground(w.x,w.z)+.02,w.z,w.yaw));
    group.add(scatter('inner-fields:wells',a.done(),masonry,seats,{cast:true,max:220}),scatter('inner-fields:sweeps',b.done(),small,wells.map(w=>at(w.x,ground(w.x,w.z)+.02,w.z,w.yaw+Math.PI/2)),{cast:true,max:320}));
    for(const w of wells)solid(w.x,w.z,.62,.8,'field-well')}
  yield;
  {const floors=innerFloors();if(floors.length){
    const parts=[];for(const [i,o] of floors.entries()){parts.push(drape(stones(o.r,i),ground,[o.x,o.z],o.f.yaw).rotateY(o.f.yaw).translate(o.x,ground(o.x,o.z)+.03,o.z));yield}
    const ring=new T.Mesh(mergeGeometries(parts),small);parts.forEach(g=>g.dispose());ring.name='inner-fields:floors';ring.castShadow=ring.userData.castShadow=ring.receiveShadow=true;ring.userData.streetDetailMaxDist=420;group.add(ring);
    for(const far of [false,true]){const k=kit('inner straw');strawStack(k,1.45,2.7,far);group.add(scatter('inner-fields:straw'+(far?'-mid':''),k.done(),small,floors.map(o=>at(o.stack[0],ground(...o.stack),o.stack[1],o.f.i)),far?{tier:'far',reach:45,max:700}:{tier:'near',reach:45,cast:true}));yield}
    for(const o of floors){solid(...o.stack,1.45,2.7,'straw-stack');solid(o.x,o.z,.09,1.1,'threshing-post')}}}
  // Clods on the ploughed plots, cut straw on the reaped ones: for whoever walks there.
  {const clod=painted(blockStone(new RNG('inner clod')),[1,1,1]),k=kit('inner stubble'),{rng}=k;
    for(let i=0;i<26;i++){const x=rng.range(-.42,.42),z=rng.range(-.07,.07),l=rng.range(.09,.24);k.rod([x,-.03,z],[x+rng.range(-.05,.05),l,z+rng.range(-.05,.05)],.0042,shade(straw,rng.range(.62,1.2)),3,.003)}
    for(let i=0;i<9;i++){const x=rng.range(-.5,.5),z=rng.range(-.3,.3),a=rng.range(0,6.28),l=rng.range(.12,.34);k.rod([x,.012,z],[x+l*Math.cos(a),.02+rng.range(0,.04),z+l*Math.sin(a)],.004,shade(straw,rng.range(.6,1.15)),3)}
    const clods=[],tints=[],tufts=[],pale=[];
    for(const f of plots){const r=new RNG('inner litter/'+f.i);
      if(f.use==='fallow'||f.use==='vines')for(let i=f.w*f.d*(f.use==='fallow'?9:2.5);i>0;i--){const u=r.range(-.96,.96)*f.w,v=r.range(-.96,.96)*f.d,[x,z]=plotPoint(f,u,v),s=.016+.05*r.random()**2.4,l=r.range(.7,1.25);clods.push(at(x,ground(x,z)+.02+tilth(f,u,v)[0]+.3*s,z,r.range(0,6.28),{sx:s*1.2,sy:s*.7,sz:s}));tints.push(r.chance(.93)?new T.Color(.14*l,.092*l,.058*l):new T.Color(.30*l,.27*l,.22*l))}
      if(f.use==='stubble')for(let v=-f.d+.5;v<f.d-.4;v+=.5)for(let u=-f.w+.5+r.range(0,.5);u<f.w-.4;u+=.92){if(r.chance(.14))continue;const [x,z]=plotPoint(f,u+r.range(-.1,.1),v+r.range(-.06,.06)),l=r.range(.8,1.15);tufts.push(at(x,ground(x,z)+.02,z,f.yaw+r.range(-.1,.1),{sy:r.range(.75,1.25)}));pale.push(new T.Color(l,l,l*.95))}
      yield}
    group.add(yield* scatterSteps('inner-fields:clods',clod,masonry,clods,{colors:tints,max:26}));yield;
    group.add(yield* scatterSteps('inner-fields:stubble',k.done(),small,tufts,{colors:pale,max:38}));yield}
  const seats=corners.map(()=>[]);
  for(const f of plots){const r=new RNG('inner corner/'+f.i);if(f.well||f.use==='floor'||f.use==='camp'||!r.chance(.55))continue;
    const p=plotPoint(f,f.w-1,-f.d+.95),k=f.use==='beds'?r.int(1,2):r.int(0,3);seats[k].push(at(p[0],ground(...p)+.02,p[1],r.range(0,6.28),{sx:r.range(.85,1.15),sz:r.range(.85,1.15)}))}
  for(const [i,make] of corners.entries())if(seats[i].length){yield;const k=kit('inner corner '+i);make(k);group.add(scatter('inner-fields:corner-'+i,k.done(),i===3?masonry:small,seats[i],{cast:true,max:85}))}
  yield;
  engine.addWorld(group,{outsideTemple:true});return {group};
}
