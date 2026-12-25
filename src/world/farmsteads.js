// Builds the land of farmstead-plan.js: trodden yards and tracks, threshing
// floors with straw, kitchen plots, pens, firewood, dung heaps, small fields and
// their edges, and what thieves and weeds left of the deserted farms.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {placeShape} from '../city/place-shapes.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {cutStump,oliveLooks} from '../plants/old-olives.js';
import {dryFennel} from '../plants/waste-ground.js';
import {declareFinish} from '../materials/finish.js';
import {mullein,thistle} from './civic-plants.js';
import {shovel,soot,straw,strawStack} from './farm-kit.js';
import {farmLocal,farmPoint,farms,farmTracks,HOUSE,isField,onFarmTrack,outsideYard} from './farmstead-plan.js';
import {blockStone,LONG,look,shade,stoneWall,strip,tones} from './great-grove.js';
import {openSolids} from './open-ground-kit.js';
import {at,scatter,scatterSteps} from './port-kit.js';
import {kitMaterial} from './sanctuary-surface.js';
import {kit} from './small-kit.js';
import {heap} from './wayside-land.js';

const {wood,stone}=tones,FLOOR=5.1;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// The floor of beaten clay with its kerb, the post, and a heap still to be winnowed.
function threshingFloor(far){
  const k=kit('farm threshing floor'),{rng}=k,pos=[],col=[],ix=[],N=far?24:48,R=far?3:9;
  for(let j=0;j<=R+1;j++)for(let i=0;i<N;i++){
    const d=j>R?FLOOR+.12:FLOOR*j/R,a=i/N*6.2832,m=rng.range(.92,1.08),t=Math.min(.6,Math.max(0,.3+.4*Math.sin(3*a+1.3*d)*Math.sin(1.9*d-a)));
    pos.push(d*Math.cos(a),j>R?-.45:.07+.03*(1-(d/FLOOR)**2),d*Math.sin(a));col.push(...[.33,.255,.165].map((v,n)=>(v+([.52,.40,.21][n]-v)*t)*m));
    if(j){const p=j*N+i,q=j*N+(i+1)%N;ix.push(p-N,q-N,p,q-N,q,p)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);
  // The kit gives colour by the piece; the clay keeps its own.
  const clay=g.toNonIndexed();clay.computeVertexNormals();if(clay.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix)}
  const n=far?20:40;for(let i=0;i<n;i++){const a=i/n*6.2832;if(i/n>.2&&i/n<.28)continue;k.add(far?new T.BoxGeometry(1,1,1):blockStone(rng),shade(stone,rng.range(.72,1.15)),[(FLOOR+.17)*Math.cos(a),rng.range(-.02,.04),(FLOOR+.17)*Math.sin(a)],[0,-a,rng.range(-.08,.08)],[far?.34:.19,far?.26:.15,far?1.45:rng.range(.3,.44)],.05)}
  k.rod([0,-.4,0],[.04,1.3,0],.07,wood,far?5:9,.055);
  const cone=(x,z,w,h,c)=>{const q=new T.SphereGeometry(1,far?10:24,far?4:10,0,6.2832,0,Math.PI/2),p=q.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i),m=1+.1*Math.sin(3*X+4*Z);p.setXYZ(i,w*X*m,h*(1-Math.pow(Math.hypot(X,Z),1.25))*m,w*.85*Z*m)}q.computeVertexNormals();k.add(q,c,[x,.08,z])};
  cone(-1.9,-1.3,1.45,.6,straw);cone(1.7,2.4,.8,.24,shade(straw,1.15));
  if(!far){shovel(k,[1.55,1.4,1.5],[1.3,.45,1.8]);
    for(let i=0;i<520;i++){const d=FLOOR*Math.sqrt(rng.random()),a=rng.range(0,6.283),b=rng.range(0,6.283),l=rng.range(.06,.17),x=d*Math.cos(a),z=d*Math.sin(a),y=.085+.03*(1-(d/FLOOR)**2);k.rod([x,y,z],[x+l*Math.cos(b),y+.01,z+l*Math.sin(b)],.005,shade(straw,rng.range(.6,1.3)),3)}}
  const things=k.done(),plain=things.index?things.toNonIndexed():things,floor=g.toNonIndexed();floor.computeVertexNormals();
  for(const q of [plain,floor])for(const name of Object.keys(q.attributes))if(!['position','normal','color'].includes(name))q.deleteAttribute(name);
  return mergeGeometries([floor,plain]);
}
// Two metres of a reaped field: tufts of cut straw in the rows they were sown in.
function stubblePatch(){
  const k=kit('stubble'),{rng}=k;
  for(let row=0;row<5;row++)for(let i=0;i<15;i++){const x=-1+i/7+rng.range(-.05,.05),z=-.8+row*.4+rng.range(-.05,.05);for(let j=0;j<3;j++)k.rod([x+rng.range(-.03,.03),-.05,z+rng.range(-.03,.03)],[x+rng.range(-.09,.09),rng.range(.10,.22),z+rng.range(-.09,.09)],.0055,shade(straw,rng.range(.6,1.2)),3)}
  return k.done();
}
function charred(){
  const k=kit('burnt beams'),{rng}=k;
  for(let i=0;i<7;i++){const a=rng.range(-.5,.5)+(i%2)*1.2,l=rng.range(1.1,2.6),x=rng.range(-.7,.7),z=rng.range(-.6,.6);k.rod([x-l/2*Math.cos(a),.05+.05*i,z-l/2*Math.sin(a)],[x+l/2*Math.cos(a),.08+rng.range(0,.4),z+l/2*Math.sin(a)],.075,shade(soot,rng.range(.7,1.6)),7,.05)}
  for(let i=0;i<16;i++)k.add(blockStone(rng),shade(stone,rng.range(.35,.8)),[rng.range(-1.4,1.4),.03,rng.range(-1.1,1.1)],[0,rng.range(0,3),0],[rng.range(.09,.2),.08,rng.range(.08,.15)]);
  return k.done();
}
/** A sheet of earth over a rectangle in the frame of `o`; `paint` gives colour, alpha and height. */
function sheet(o,ground,[u0,u1,nu],[v0,v1,nv],paint){
  const pos=[],col=[],ix=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=u0+(u1-u0)*i/nu,v=v0+(v1-v0)*j/nv,[x,z]=farmPoint(o,u,v),[r,g,b,a,h=.03]=paint(u,v,x,z);
    pos.push(x,ground(x,z)+h,z);col.push(r,g,b,i&&j&&i<nu&&j<nv?a:0);
    if(i&&j){const p=j*(nu+1)+i,q=p-nu-1;if(col[4*p+3]+col[4*q+3]+col[4*p-1]+col[4*q-1]>0)ix.push(q-1,p-1,q,q,p-1,p)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(ix);g.computeVertexNormals();return g;
}
const earth=[.34,.262,.172];
function yardSheet(f,ground){
  const r=new RNG('farm yard/'+f.id),W=HOUSE.yard*f.sx+4.5,B=-HOUSE.d*f.sz-6.5,F=HOUSE.front*f.sz+6,full=f.waste?.55:1;
  return sheet(f,ground,[-W,W,Math.ceil(2*W/.8)],[B,F,Math.ceil((F-B)/.8)],(u,v,x,z)=>{
    const d=outsideYard(f,x,z),m=r.range(.90,1.09)*(1+.09*Math.sin(x*1.3)*Math.sin(z*1.1)),path=Math.exp(-(((u-HOUSE.doorX*f.sx)/1.1)**2))*(v>HOUSE.d*f.sz?1:0);
    return [...earth.map((c,i)=>(c+path*[.07,.058,.042][i])*m),full*smooth(1.5,-1.3,d+.5*r.range(-1,1))];
  });
}
function fieldSheet(p,ground){
  const r=new RNG('farm field/'+p.farm.id+p.i),plough=p.use==='fallow',vines=p.use==='vines',rows=plough?Math.ceil(2*p.d/.42)&~1:Math.ceil(2*p.d/.95);
  return sheet(p,ground,[-p.w,p.w,Math.ceil(p.w/.9)],[-p.d,p.d,rows],(u,v,x,z)=>{
    const j=Math.round((v+p.d)/(2*p.d)*rows)&1,e=Math.min(p.w-Math.abs(u),p.d-Math.abs(v))+.5*Math.sin(u*.9+v)*Math.sin(v*1.7),m=r.range(.88,1.1);
    const c=plough?(j?[.215,.145,.088]:[.315,.225,.145]):vines?[.325,.235,.152]:[.47,.372,.212];
    return [...c.map(q=>q*m),(plough?.96:vines?.88:.80)*smooth(0,1.1,e),plough?(j?.035:.115):.035];
  });
}

export function* growFarmsteads({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='farmsteads';if(!farms.length)return {group,farms};
  const small=look('small-kit',{roughness:.88,side:T.DoubleSide}),masonry=declareFinish(look('farm-poros-stone',{roughness:.94}),{kind:'stone'}),
    soil=declareFinish(look('farm-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{kind:'earth'});
  yield;
  /** Set on the slope, as whoever built it did. */
  const lie=(x,z,yaw,w=1.5,d=1.5,o={})=>{const c=Math.cos(yaw),s=Math.sin(yaw),g=(u,v)=>ground(x+c*u+s*v,z-s*u+c*v);
    return at(x,(g(-w,0)+g(w,0)+g(0,-d)+g(0,d))/4+(o.lift??0),z,yaw,{...o,roll:Math.atan2(g(w,0)-g(-w,0),2*w),pitch:-Math.atan2(g(0,d)-g(0,-d),2*d)})};
  const box=(o,u,v,w,d,h,tag)=>{const [x,z]=farmPoint(o,u,v),y=ground(x,z);collisionWorld?.addOBB({cx:x,cz:z,halfW:w,halfD:d,rotY:o.yaw,minY:y-1,maxY:y+h,tag,blocksCamera:false})};
  const round=(x,z,radius,h,tag)=>collisionWorld?.addCylinder({cx:x,cz:z,radius,minY:ground(x,z)-1,maxY:ground(x,z)+h,tag,blocksCamera:false});

  // Earth, joined in squares of 480 metres: few draws, and seen from the hills.
  const squares=new Map(),lay=(x,z,g)=>{const k=Math.floor(x/480)+','+Math.floor(z/480);if(!squares.has(k))squares.set(k,[]);squares.get(k).push(g)};
  for(const f of farms){lay(f.x,f.z,yardSheet(f,ground));yield;for(const p of f.parts)if(isField(p)){lay(p.x,p.z,fieldSheet(p,ground));yield}}
  for(const t of farmTracks){
    const ruts=t.w>1.9,color=q=>{const e=Math.abs(q),k=ruts?1-.17*Math.exp(-(((e-.5)/.2)**2))-.12*Math.exp(-((e/.16)**2)):1;return earth.map(c=>1.04*c*k)};
    // In lengths, so that each lies in its own square.
    for(let i=0;i<t.pts.length-1;i+=14){const part=t.pts.slice(Math.max(0,i-(i?1:0)),i+15);if(part.length<2)continue;lay(...part[part.length>>1],strip(part,t.w*1.5,ground,{point:(x,z)=>[x,z],across:ruts?8:5,step:1.4,color,dip:ruts?q=>-.02*Math.exp(-(((Math.abs(q)-.5)/.2)**2)):()=>0,soft:.55,ends:.5}));yield}
  }
  for(const [k,parts] of squares){const m=new T.Mesh(mergeGeometries(parts),soil);parts.forEach(p=>p.dispose());m.name='farmsteads:earth-'+k;m.receiveShadow=true;m.renderOrder=1;m.userData.streetDetailMaxDist=900;group.add(m);yield}

  // Plots and heaps of the shared kit for open ground, in two forms each.
  const lived=farms.filter(f=>!f.waste),parts=farms.flatMap(f=>f.parts),of=use=>parts.filter(p=>p.use===use);
  for(const use of ['garden','pen','wood','dump','hives'])for(const v of [0,1]){
    const some=of(use).filter((p,i)=>i%2===v);if(!some.length)continue;
    const seats=some.map(p=>lie(p.x,p.z,p.yaw,p.w,p.d)),near=use==='garden'||use==='pen'?60:42;
    group.add(scatter(`farmsteads:${use}-${v}`,placeShape(`open/${use}/${v}`),kitMaterial(),seats,{tier:'near',reach:near,spread:6,cast:true}));yield;
    group.add(scatter(`farmsteads:${use}-${v}-far`,placeShape(`open/${use}/${v}/far`),kitMaterial(),seats,{tier:'far',reach:near,spread:6,max:use==='garden'||use==='pen'?420:240}));yield;
    for(const p of some)for(const [a,b,w,d,h] of openSolids[use](v))box(p,a,b,w,d,h,'farm-'+use);
  }
  // Threshing floors and the straw beside them.
  {const list=of('floor'),seats=list.map(p=>lie(p.x,p.z,p.yaw,FLOOR,FLOOR));
    group.add(scatter('farmsteads:threshing-floor',threshingFloor(false),small,seats,{tier:'near',reach:48,spread:6,cast:true}));yield;
    group.add(scatter('farmsteads:threshing-floor-far',threshingFloor(true),small,seats,{tier:'far',reach:48,spread:6,max:600}));yield;
    for(const p of list)round(p.x,p.z,.08,1.3,'threshing-post');
    const stacks=of('straw').map((p,i)=>at(p.x,ground(p.x,p.z),p.z,p.yaw+i,{sx:.9+.1*(i%3),sz:.9+.1*(i%3),sy:.82+.1*(i%4)}));
    for(const far of [false,true]){const k=kit('farm straw stack');strawStack(k,1.65,2.7,far);group.add(scatter('farmsteads:straw-stack'+(far?'-far':''),k.done(),small,stacks,far?{tier:'far',reach:45,spread:5,max:700}:{tier:'near',reach:45,spread:5,cast:true}));yield}
    of('straw').forEach(p=>round(p.x,p.z,1.55,2.4,'straw-stack'))}
  // Vines on the little plots, each with its stake or low and free as the soil allows.
  for(const [kind,forms] of [['gobelet',2],['staked',1]])for(let form=0;form<forms;form++){
    const seats=[],tints=[];
    for(const p of of('vines')){
      if((p.v===0)!==(kind==='staked'))continue;const r=new RNG('farm vines/'+p.farm.id);let n=0;
      for(let v=-p.d+1.3;v<=p.d-1.2;v+=2.1)for(let u=-p.w+1.3;u<=p.w-1.2;u+=1.75){
        const gone=r.chance(.06),[x,z]=farmPoint(p,u+r.range(-.13,.13),v+r.range(-.1,.1)),s=r.range(.74,.95),k=r.range(.82,1.1);
        if(gone||n++%forms!==form)continue;seats.push(at(x,ground(x,z),z,r.range(0,6.283),{sx:s,sy:s*r.range(.92,1.08),sz:s}));tints.push(new T.Color(k,k,k*.92));
      }
    }
    if(!seats.length)continue;yield;
    const leaf=climberMaterial('vine'),shape=climberShape('vine',kind,form),name=`farmsteads:vine-${kind}-${form}`;
    group.add(yield* scatterSteps(name,shape.near,leaf,seats,{tier:'near',reach:22,spread:6,cast:true,colors:tints}));
    group.add(yield* scatterSteps(name+'-mid',shape.far,leaf,seats,{tier:'far',reach:22,spread:6,until:85,ending:15,colors:tints}));
    group.add(yield* scatterSteps(name+'-hill',shape.hill,leaf,seats,{tier:'far',reach:85,spread:15,max:460,colors:tints}));
  }
  // Stubble, thick enough close by; farther off the colour of the ground does it.
  {const seats=[],r=new RNG('farm stubble');for(const p of of('stubble')){for(let u=-p.w+1.4;u<=p.w-1.3;u+=2)for(let v=-p.d+1.4;v<=p.d-1.3;v+=2){const [x,z]=farmPoint(p,u,v);seats.push(lie(x,z,p.yaw+(r.chance(.5)?Math.PI:0),1,1,{sy:r.range(.75,1.2)}))}yield}
    if(seats.length)group.add(yield* scatterSteps('farmsteads:stubble',stubblePatch(),small,seats,{max:34}))}
  // Cleared stone along the edges, low and gapped, and heaped in a corner.
  {const walls=[[],[],[]],greys=[[],[],[]],heaps=[[],[]];let n=0;
    for(const p of parts.filter(isField)){
      const r=new RNG('farm edge/'+p.farm.id+p.i),sides=[[-p.w,-p.d-.45,p.w,-p.d-.45],[p.w+.45,-p.d,p.w+.45,p.d*.4]];
      for(const [a,b,c,d] of sides){const L=Math.hypot(c-a,d-b),m=Math.max(1,Math.round(L/LONG));
        for(let i=0;i<m;i++){
          if(r.chance(.17))continue;const P=farmPoint(p,a+(c-a)*i/m,b+(d-b)*i/m),Q=farmPoint(p,a+(c-a)*(i+1)/m,b+(d-b)*(i+1)/m),x=(P[0]+Q[0])/2,z=(P[1]+Q[1])/2;
          if(onFarmTrack(x,z,1.5))continue;const y0=ground(...P),y1=ground(...Q),yaw=Math.atan2(P[1]-Q[1],Q[0]-P[0]),h=r.range(.38,.62),k=n++%3;
          walls[k].push(at(x,(y0+y1)/2-.05,z,yaw,{roll:Math.atan2(y1-y0,L/m),sx:L/m/LONG*1.01,sy:h}));greys[k].push(new T.Color().setScalar(r.range(.82,1.04)));
          collisionWorld?.addOBB({cx:x,cz:z,halfW:L/m/2,halfD:.3,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+h,tag:'field-edge',blocksCamera:false});
        }}
      const [x,z]=farmPoint(p,-p.w+.6,p.d+.2),s=r.range(.8,1.35);if(!onFarmTrack(x,z,2)){heaps[p.i%2].push(at(x,ground(x,z)-.04,z,p.yaw,{sx:s,sy:s*.85,sz:s*.9}));round(x,z,s*.8,.45*s,'stone-heap')}
    }
    for(const [k,list] of walls.entries()){yield;if(list.length)stoneWall(group,'farmsteads',k,list,masonry,{colors:greys[k],max:260})}
    for(const [k,list] of heaps.entries()){yield;if(list.length)group.add(scatter('farmsteads:heap-'+k,heap('farm'+k,false),masonry,list,{tier:'near',spread:3,reach:9,cast:true}),scatter('farmsteads:heap-mid-'+k,heap('farm'+k,true),masonry,list,{tier:'far',spread:3,reach:9,max:220}))}}
  yield;
  // Deserted farms: stumps of felled olives, burnt beams at the gate, weeds in the yard.
  {const {bark}=oliveLooks(),stumps=of('stump').map((p,i)=>at(p.x,ground(p.x,p.z)-.06,p.z,i*2.1,{sx:.8+.1*(i%3),sy:.8+.12*(i%2),sz:.8+.1*(i%3)}));
    if(stumps.length){group.add(scatter('farmsteads:stump',cutStump(false),bark,stumps,{tier:'near',reach:22,spread:4,cast:true}),scatter('farmsteads:stump-far',cutStump(true),bark,stumps,{tier:'far',reach:22,spread:4,max:200}));for(const p of of('stump'))round(p.x,p.z,.48,.6,'tree-stump')}
    yield;
    const waste=farms.filter(f=>f.waste),burnt=[],weeds={thistle:[],mullein:[],fennel:[]};
    for(const f of waste){const r=new RNG('waste/'+f.id),[x,z]=farmPoint(f,3.2*f.sx,8.6*f.sz);burnt.push(lie(x,z,f.yaw+r.range(-.5,.5),1.2,1));
      for(let i=0;i<46;i++){const [a,b]=farmPoint(f,r.range(-9.5,9.5)*f.sx,r.range(-9,14)*f.sz),[u,v]=farmLocal(f,a,b);if(Math.abs(u)<(HOUSE.w+.5)*f.sx&&Math.abs(v)<(HOUSE.d+.5)*f.sz||Math.abs(u-HOUSE.doorX*f.sx)<.8&&v>0)continue;const s=r.range(.6,1.25);weeds[r.pick(['thistle','thistle','mullein','fennel'])].push(at(a,ground(a,b)-.02,b,r.range(0,6.283),{sx:s,sy:s,sz:s}))}}
    if(burnt.length)group.add(scatter('farmsteads:burnt-beams',charred(),small,burnt,{max:110,cast:true}));
    for(const [kind,make] of [['thistle',thistle],['mullein',mullein],['fennel',dryFennel]]){yield;if(weeds[kind].length)group.add(scatter('farmsteads:'+kind,make(),small,weeds[kind],{max:60}))}}
  yield;
  engine.addWorld(group,{outsideTemple:true});return {group,farms,lived:lived.length};
}
