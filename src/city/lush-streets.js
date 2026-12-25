// The green of the lived-in streets: climbers on house fronts, growth heaped
// over the yard walls, mallows beside doors and vines led across the lanes.
// It fills the gaps between the household ivy (house-ivy.js) and the flowers
// of public-places.js, and never moves either.
//
// Evidence for the kinds is noted in plants/climbers.js. Vines trained up trees
// and houses are ordinary in Aristophanes and Theophrastus; every single spot
// here is conjectural.
//
// All places are fixed. Only what is near the walker is drawn: full plants
// within 30 m, a tenth of the leaves out to 95 m, one draw for each kind.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {cityPlan,lowWall} from './city-plan.js';
import {blossoms,kerbDistance,publicPlaces} from './public-places.js';
import {climbableFronts,FEET,footOf,ivyRoot} from './house-ivy.js';
import {placeAt} from './place-index.js';
import {onPlot} from '../world/home-site.js';
import {atHerm} from '../data/reserved-ground.js';
import {contains} from './city-plan.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {restingTrees} from '../world/city-gardens.js';
import {treeIn} from '../world/tree-room.js';
import {COPING,climberMaterial,climberShape} from '../plants/climbers.js';
import {bankClimbers} from '../world/hill-banks.js';
import {gateAt,wallTop,yardWalls} from './planned-quarter.js';

export const NEAR=30,REACH=95;
const wallKinds=['vine','ivy','rose','honeysuckle','vine','rose'],spillKinds=['rose','honeysuckle','oleander','pomegranate','caper','vine','myrtle','rose'];

// Shrubs stand up behind the wall; trailing kinds hang down its face.
const over=kind=>({kind,shape:/oleander|pomegranate|myrtle/.test(kind)?'lean':'spill'});

export function lushSites(ground,fronts=climbableFronts){
  const sites=[],{blocks,lots,streets}=cityPlan(),grid=new Map();
  const near=(x,z,r)=>{
    for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++)
      for(const [u,v] of grid.get(i+','+j)??[])if(Math.hypot(u-x,v-z)<r)return true;
    return false;
  };
  const note=(x,z)=>{const k=Math.floor(x/8)+','+Math.floor(z/8);if(!grid.has(k))grid.set(k,[]);grid.get(k).push([x,z])};
  // Nothing hangs over a herm, nor over him who stands before it.
  const add=(s,rng)=>{note(s.x,s.z);if(atHerm(s.x,s.z,1.9))return;sites.push({tone:rng.range(.86,1.12),scale:rng.range(.86,1.12),...s})};
  for(const f of blossoms())note(f.x,f.z);
  // House fronts. The piers are already clear of doors, windows and benches.
  for(const f of fronts){
    const rng=new RNG(`front/${f.x.toFixed(2)}/${f.z.toFixed(2)}`);
    if(rng.random()>(f.slim?.78:.92)||near(f.x,f.z,f.slim?1.3:1.9))continue;
    const kind=rng.pick(wallKinds),high=f.slim?2.75:3.1;
    // It takes root in the ground before the stone foot of the wall. Where that
    // is out of reach, or a stair lies there, the wall stays bare.
    const drop=f.y-ground(f.x+.36*Math.sin(f.yaw),f.z+.36*Math.cos(f.yaw)),bare=f.bare||drop>1.75,seed=rng.int(0,1);
    if(bare){note(f.x,f.z);continue}
    add({x:f.x,y:f.y,z:f.z,yaw:f.yaw,kind,shape:f.slim?'slim':'wall',seed,high:Math.min(1.12,f.height/high),drop},rng);
  }
  // Yard walls, over the top from the garden behind.
  const drawn=new Map(yardWalls().map(w=>[w.a.join()+'/'+w.c.join(),w]));
  for(const b of blocks)for(const wall of b.low?[]:b.walls??[]){
    if(lowWall(b,wall))continue; // nothing to hang over
    const [p,q]=wall;
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<2.6)continue;
    const rng=new RNG(`spill/${b.id}/${p[0].toFixed(1)}/${p[1].toFixed(1)}`),gate=gateAt(p,q)??-9;
    let nx=-(q[1]-p[1])/L,nz=(q[0]-p[0])/L;
    if(contains(b.polygon,[(p[0]+q[0])/2+nx*.7,(p[1]+q[1])/2+nz*.7])){nx=-nx;nz=-nz}
    const w=drawn.get(p.join()+'/'+q.join()),top=w&&wallTop(ground,w);
    if(w?.doubled)continue;
    for(let s=1.3;s<L-1.1;s+=rng.range(2.2,3.6)){
      const x=p[0]+(q[0]-p[0])*s/L,z=p[1]+(q[1]-p[1])*s/L;
      if(Math.abs(s-gate)<2.3||rng.random()<.08||near(x,z,1.75))continue;
      add({x,y:ground(x,z),z,yaw:Math.atan2(nx,nz),...over(rng.pick(spillKinds)),seed:rng.int(0,1),high:1},rng);
      if(!top)continue;
      // It lies on the tiles, however high they are here and however tall it has
      // grown, and falls with them along the slope.
      const o=sites.at(-1),way=Math.sign((q[0]-p[0])*nz-(q[1]-p[1])*nx);
      o.y=top(s)-COPING*(o.shape==='lean'?Math.max(1,o.scale):o.scale);o.fall=way*(top(s+1)-top(s-1))/2;
    }
  }
  // Mallows by the doors, where neither jars nor a fitting stand.
  const taken=[...publicPlaces().doors,...publicPlaces().benches],busy=placeAt(taken.map(o=>({...o,w:(o.w??.6)+.35,d:(o.d??.4)+.35})));
  for(const l of lots)if(!l.civic&&l.w>2.6){
    const rng=new RNG('door mallow/'+l.id);
    if(rng.random()>.68)continue;
    const s=rng.sign(),u=s*(l.w-.42),v=l.d+.26,c=Math.cos(l.yaw),n=Math.sin(l.yaw),x=l.x+c*u+n*v,z=l.z-n*u+c*v;
    if(near(x,z,1.1)||busy(x,z).length)continue;
    add({x,y:ground(x,z),z,yaw:rng.range(0,6.28),kind:'mallow',shape:'spire',seed:rng.int(0,1),high:1},rng);
  }
  // A vine on a rope from house to house, well above a man with a load.
  const houses=placeAt(lots.filter(l=>!l.civic));
  for(const st of streets)if(st.width<=4.9&&st.quarter!=='attested'){
    const rng=new RNG('swag/'+st.id),[a,b]=st.pts,L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;
    for(let s=rng.range(6,15);s<L-5;s+=rng.range(9,18)){
      if(rng.random()<.15)continue;
      const x=a[0]+dx*s,z=a[1]+dz*s;
      const wall=q=>{for(let d=st.width/2;d<st.width/2+2.2;d+=.12)if(houses(x-dz*d*q,z+dx*d*q).length)return d;return 0};
      const l=wall(1),r=wall(-1);
      if(!l||!r||sites.some(o=>o.shape.endsWith('swag')&&Math.hypot(o.x-x,o.z-z)<8)||near(x,z,1.2))continue;
      const u=x-dz*(l-r)/2,w=z+dx*(l-r)/2;
      add({x:u,z:w,y:Math.max(ground(x,z),ground(x-dz*l,z+dx*l),ground(x+dz*r,z-dx*r))+3.45,yaw:Math.atan2(-dx,-dz),kind:rng.random()<.72?'vine':'rose',shape:l+r>4.7?'longswag':'swag',seed:rng.int(0,1),wide:(l+r+.1)/(l+r>4.7?6:4),high:1,scale:1},rng);
    }
  }
  // The hero's house has a wall and plants of its own there (world/home-plot.js).
  return sites.filter(s=>!onPlot(s.x,s.z,.6));
}

// A plain slab on two blocks in the shade of a tree by a well or a gate.
export function shadeBenches(trees,clear){
  const out=[];
  // An old plane spreads its roots: there the bench stands a step farther out.
  for(const t of trees)for(let i=0;i<16;i++){
    const a=t.yaw+i*Math.PI/4,d=i<8?1.75:2.2,x=t.x+d*Math.cos(a),z=t.z+d*Math.sin(a),yaw=Math.PI/2-a;
    if(!clear(x,z,yaw))continue;
    out.push({x,z,yaw});break;
  }
  return out;
}
function placeBenches(root,ground,collisionWorld){
  const flat=(x,z)=>[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>Math.abs(ground(x+a,z+b)-ground(x,z))<.14);
  const free=(x,z,yaw)=>!treeIn({cx:x,cz:z,halfW:.95,halfD:.3,rotY:yaw,minY:ground(x,z)+.05,maxY:ground(x,z)+1.5});
  const spots=shadeBenches(restingTrees,(x,z,yaw)=>free(x,z,yaw)&&flat(x,z)&&kerbDistance(x,z)>1.1&&!collisionWorld?.resolveCapsule(x,z,ground(x,z),.85,.5)?.hitCount);
  if(!spots.length)return spots;
  const box=(w,h,d,x,y)=>new T.BoxGeometry(w,h,d).translate(x,y,0),shape=mergeGeometries([box(1.7,.13,.44,0,.385),box(.22,.62,.36,-.58,.02),box(.22,.62,.36,.58,.02)]);
  const material=new T.MeshStandardMaterial({color:0xc9c2b0,roughness:.9});material.name='poros-bench';
  declareFinish(material,{kind:'stone'});
  const mesh=new T.InstancedMesh(shape,material,spots.length),m=new T.Object3D();mesh.name='shade-benches';mesh.castShadow=mesh.receiveShadow=true;
  spots.forEach((b,i)=>{
    const y=ground(b.x,b.z);m.position.set(b.x,y,b.z);m.rotation.y=b.yaw;m.updateMatrix();mesh.setMatrixAt(i,m.matrix);
    collisionWorld?.addOBB({tag:'shade-bench',blocksCamera:false,cx:b.x,cz:b.z,halfW:.85,halfD:.24,rotY:b.yaw,minY:y-.3,maxY:y+.46});
  });
  root.add(mesh);return spots;
}

let stockWood;
const footWood=()=>{
  if(stockWood)return stockWood;
  stockWood=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});stockWood.name='climber-foot';
  return declareFinish(stockWood,{kind:'bark'});
};
/** Where a climber covers a house wall: [x, z, reach, true]. Nothing is hung there. */
export const greenWalls=sites=>sites.filter(s=>s.shape==='wall'||s.shape==='slim').flatMap(s=>[[s.x,s.z,s.shape==='slim'?.5:1.05,true],[s.x+.33*Math.sin(s.yaw),s.z+.33*Math.cos(s.yaw),.36,false]]);
export function growLushStreets({engine,ground,collisionWorld}){
  const root=engine.worldRoot,sites=lushSites(ground).concat(bankClimbers()),cells=new Map(),kinds=new Map(),group=new T.Group();group.name='lush-streets';
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),tint=new T.Color(),looks={};
  for(const o of sites){
    const k=Math.floor(o.x/32)+','+Math.floor(o.z/32);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o);
    const id=`${o.kind}/${o.shape}/${o.seed}`;o.id=id;if(!kinds.has(id))kinds.set(id,{o,near:[],far:[]});
    const wide=(o.wide??1)*o.scale;
    o.matrix=m.compose(p.set(o.x,o.y,o.z),q.setFromAxisAngle(up,o.yaw),s.set(wide,o.high*(o.wide?1:o.shape==='lean'?Math.max(1,o.scale):o.scale),o.wide?1:o.scale)).toArray();
    // What lies on a yard wall falls with it down the slope.
    if(o.fall)o.matrix[1]=o.fall*wide;
    if(!(o.drop>.05))continue;
    // The old wood from its ring of stones up over the foot of the wall.
    const size=footOf(o.drop),foot='foot/'+size,twin={x:o.x,z:o.z,id:foot,tone:o.tone,matrix:m.compose(p,q,s.set(1,o.drop/FEET[size],1)).toArray()};
    if(!kinds.has(foot))kinds.set(foot,{foot:size,near:[],far:[]});
    cells.get(Math.floor(o.x/32)+','+Math.floor(o.z/32)).push(twin);
  }
  for(const [id,k] of kinds){
    const stock=k.foot!==undefined,shape=stock?{near:ivyRoot(733+k.foot,FEET[k.foot],{wood:0x745a41,thick:1.7,leafy:false})}:climberShape(k.o.kind,k.o.shape,k.o.seed);
    const material=stock?footWood():looks[k.o.kind]??=climberMaterial(k.o.kind);
    for(const tier of stock?['near']:['near','far']){
      const cap=stock?120:tier==='near'?40:160,mesh=new T.InstancedMesh(shape[tier],material,cap);
      mesh.name=`lush-${id}:${tier}`;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
      mesh.castShadow=mesh.userData.castShadow=tier==='near';mesh.receiveShadow=true;
      k[tier+'Mesh']=mesh;group.add(mesh);
    }
  }
  const benches=placeBenches(group,ground,collisionWorld);
  engine.addWorld(group,{outsideTemple:true});
  const last=new T.Vector3(1e9,0,0),aim=new T.Vector3(),old=new T.Vector3();
  const pack=(mesh,list)=>{
    const n=Math.min(list.length,mesh.instanceMatrix.count);mesh.visible=n>0;
    if(!n){mesh.count=0;return}
    for(let i=0;i<n;i++){const o=list[i],t=o.tone;mesh.instanceMatrix.array.set(o.matrix,i*16);tint.setRGB(t,t,t*.97).toArray(mesh.instanceColor.array,i*3)}
    mesh.count=n;
    for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  };
  const update=()=>{
    const c=engine.camera,x=c.position.x-root.position.x,z=c.position.z-root.position.z;
    c.getWorldDirection(aim);aim.y=0;aim.normalize();
    if(Math.hypot(x-last.x,z-last.z)<.8&&aim.dot(old)>.985)return;
    last.set(x,0,z);old.copy(aim);
    for(const k of kinds.values())k.near.length=k.far.length=0;
    for(let i=Math.floor((x-REACH)/32);i<=Math.floor((x+REACH)/32);i++)for(let j=Math.floor((z-REACH)/32);j<=Math.floor((z+REACH)/32);j++)for(const o of cells.get(i+','+j)??[]){
      const dx=o.x-x,dz=o.z-z,d=Math.hypot(dx,dz);if(d>REACH)continue;
      const k=kinds.get(o.id);
      // Behind the walker only what can throw a shadow forward is kept.
      if(d<NEAR){if(d<16||dx*aim.x+dz*aim.z>-.2*d)k.near.push(o)}
      else if(dx*aim.x+dz*aim.z>.30*d)k.far.push(o);
    }
    for(const k of kinds.values()){pack(k.nearMesh,k.near);if(k.farMesh)pack(k.farMesh,k.far)}
  };
  engine.onUpdate(update);
  return {group,sites,benches,update};
}
