// The groves, vineyards, hedges and river trees of the plain, seen from a hill
// or from the air. One small form each, in one instanced draw per crop. They
// stand where plain-layout.js puts their plot, and draw back near the eye: on
// foot the plain keeps its own trees, and nobody meets these simple ones.
//
// The layout is conjectural; see plain-layout.js for what is known.
import * as T from 'three';
import {declareRole} from '../core/roles.js';
import {frameShare} from '../core/frame-share.js';
import {RNG} from '../core/rng.js';
import {isCivicOrWaterExcluded,isInsideThemistocleanWall,LONG_WALLS,distToPolylineWithTangent,queryNearestRoad} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {ATTIC_RIVERS,waterDistance} from '../geo/attic-waters.js';
import {onTilledLand} from './tilled-land.js';
import {FALLOW,GRAIN,LONG,OLIVES,PASTURE,REGION,VINES,WIDE,cropUnder,regionPlots} from './plain-layout.js';

const walls=Object.values(LONG_WALLS),HEART=[-100,-160],NEAR=930,MID=1350,FAR=2500;
const clear=(x,z,pad)=>queryNearestRoad(x,z).clearance>pad&&!isInsideThemistocleanWall(x,z)&&!onTilledLand(x,z,pad)&&
  !isCivicOrWaterExcluded(x,z,pad)&&!touchesBurialPlot(x,z,pad)&&!walls.some(w=>distToPolylineWithTangent(x,z,w).dist<pad+4);
// No row crosses a river bed: d metres from the middle of the stream.
const dry=(at,as,bs,d)=>as.every(a=>bs.every(b=>waterDistance(...at(a,b))>d)),ALONG=[-36,-24,-12,0,12,24,36];

// Farms like the Dema house below Aigaleos, 22 by 16 m round a court, burnt in
// the war and never rebuilt (Jones, Sackett and Graham, BSA 57, 1962, 75-114).
// A tower beside the house was common in Attica. Folds of field stone for the
// flocks. Conjectural: where these few stand.
/** What stands in one region, added to the lists in `out`. */
export function plantRegion(i,j,ground,out){for(const _ of plantPlots(i,j,ground,out));return out}
// The same plot by plot, so that a caller can stop between two frames.
export function* plantPlots(i,j,ground,out){
  const rng=new RNG('Far plain '+i+' '+j);
  for(const p of regionPlots(i,j)){
    yield;
    const r=Math.hypot(p.x-HEART[0],p.z-HEART[1]);
    if(r<NEAR||r>FAR)continue;
    const at=(a,b)=>[p.x+p.dx*a-p.dz*b,p.z+p.dz*a+p.dx*b],y=ground(p.x,p.z);
    const ends=[at(-LONG/2,0),at(LONG/2,0),at(0,-WIDE/2),at(0,WIDE/2)].map(q=>ground(...q));
    if(!(Math.min(y,...ends)>3)||Math.max(...ends)-Math.min(...ends)>7||y>190)continue;
    if(p.crop===OLIVES){
      // Farther out one form stands for four trees; it is a few pixels wide.
      const far=r>MID,gap=far?18:9,k=far?1.8:1,list=far?out.clumps:out.crowns,open=r>1350&&clear(p.x,p.z,52);
      for(let a=-LONG/2+gap*.55;a<LONG/2-2;a+=gap)for(let b=-WIDE/2+gap*.55;b<WIDE/2-2;b+=gap){
        if(rng.chance(.12))continue;
        const [x,z]=at(a+rng.range(-.15,.15)*gap,b+rng.range(-.15,.15)*gap);
        if(cropUnder(x,z)===OLIVES&&(open||clear(x,z,5*k))&&waterDistance(x,z)>9)list.push([x,ground(x,z),z,k*rng.range(.82,1.2),rng.range(.85,1.12)/k,0]);
      }
    }else if(p.crop===VINES&&clear(p.x,p.z,26)&&[[-1,-1],[1,-1],[-1,1],[1,1]].every(([a,b])=>cropUnder(...at(a*(LONG/2-12),b*(WIDE/2-8)))===VINES)&&dry(at,ALONG,[-20,-10,0,10,20],7)){
      out.vines.push([p.x,y,p.z,p.dx,p.dz,ends[1]-ends[0],ends[3]-ends[2],rng.range(.85,1.15)]);
    }
    const stead=p.crop===PASTURE&&p.tone>.885?'folds':(p.crop===GRAIN||p.crop===FALLOW)&&p.tone>.945?'farms':'';
    if(stead&&out[stead]&&Math.max(...ends)-Math.min(...ends)<3.5&&clear(p.x,p.z,24))
      out[stead].push([p.x,Math.min(y,...ends),p.z,Math.atan2(-p.dz,p.dx)+(p.tone*50%1<.5?Math.PI:0),1,1]);
    if(p.tone>.52){
      const side=p.v%2?1:-1,[x,z]=at(0,side*WIDE/2),h=[at(-LONG/2,side*WIDE/2),at(LONG/2,side*WIDE/2)].map(q=>ground(...q));
      if(clear(x,z,8)&&clear(...at(LONG/2,side*WIDE/2),4)&&clear(...at(-LONG/2,side*WIDE/2),4)&&dry(at,ALONG,[side*WIDE/2],11))out.hedges.push([x,(h[0]+h[1])/2,z,p.dx,p.dz,h[1]-h[0],0,rng.range(.7,1.35)]);
    }
  }
  return out;
}

// Planes, poplars, willows and reeds follow the Kephisos and the lower Ilissos.
export function plantBanks(ground,out){for(const _ of plantBankTrees(ground,out));return out}
function* plantBankTrees(ground,out){
  const rng=new RNG('Far plain rivers');
  for(const {width,pts} of [ATTIC_RIVERS.kephisos,ATTIC_RIVERS.ilissos])for(let k=1;k<pts.length;k++){
    const [x,z]=pts[k-1],[u,v]=pts[k],l=Math.hypot(u-x,v-z);
    yield;
    for(let s=0;s<l;s+=7)for(const side of [-1,1]){
      if(rng.chance(.16))continue;
      const o=side*(width/2+rng.range(2,13)),t=s+rng.range(-3,3),a=x+(u-x)*t/l-(v-z)*o/l,b=z+(v-z)*t/l+(u-x)*o/l,r=Math.hypot(a-HEART[0],b-HEART[1]);
      if(r<1150||r>4300)continue;
      const y=ground(a,b);
      if(y>2.2&&clear(a,b,5))(r>MID?out.clumps:out.crowns).push([a,y,b,rng.range(1.05,2.1),rng.range(1,1.7),1]);
    }
  }
  return out;
}

// Leaves let light through, so every normal leans to the sky.
// Two uneven lumps on a short stem: 32 triangles, or 16 for the farther ones.
function crown(fine){
  const p=[],n=[],rng=new RNG('Far crown');
  for(const [x,y,z,r,h] of [[-.55,2.5,.2,2.15,1.65],[1.0,2.95,-.4,1.55,1.25]]){
    const g=fine&&r>2?new T.IcosahedronGeometry(1,0):new T.OctahedronGeometry(1,0),q=g.attributes.position,seen=new Map();
    for(let i=0;i<q.count;i++){
      const v=[q.getX(i),q.getY(i),q.getZ(i)],k=v.map(c=>c.toFixed(2)).join();
      if(!seen.has(k))seen.set(k,rng.range(.84,1.16));
      const f=seen.get(k);p.push(x+v[0]*r*f,y+v[1]*h*f,z+v[2]*r*f);
      n.push(v[0]*.8,v[1]*.8+.75,v[2]*.8);
    }
  }
  if(fine)for(let i=0;i<4;i++){const a=i*Math.PI/2,b=a+Math.PI/2,c=[Math.cos(a)*.3,Math.sin(a)*.3],d=[Math.cos(b)*.3,Math.sin(b)*.3];
    p.push(c[0],-.3,c[1],0,2,0,d[0],-.3,d[1]);for(let k=0;k<3;k++)n.push(c[0],.2,c[1])}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.normalizeNormals();
  return g;
}
// Ridges along x: a vineyard's rows, or one hedge.
function ridges(offsets,parts,width,height,ragged){
  const p=[],n=[],rng=new RNG('Far ridges'+offsets.length);
  for(const z of offsets){
    const line=[];
    for(let k=0;k<=parts;k++)line.push([(k/parts-.5)*(LONG-3),height*rng.range(1-ragged,1+ragged),z+rng.range(-ragged,ragged)*width,width*rng.range(1-ragged,1+ragged)]);
    for(let k=0;k<parts;k++)for(const s of [-1,1]){
      const [a,h,o,w]=line[k],[b,i,q,v]=line[k+1];
      const A=[a,-.3,o+s*w],B=[b,-.3,q+s*v],C=[a,h,o],D=[b,i,q];
      for(const c of s>0?[A,B,C,C,B,D]:[A,C,B,C,D,B]){p.push(...c);n.push(0,1,s*.30)}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  return g;
}

// Boxes, gables and lumps with their own colours, for a farm or a fold.
function yard(){
  const p=[],n=[],c=[];
  const face=(q,k,up)=>{
    const [a,b,d]=q,u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),m=up??[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...m);
    for(const v of q){p.push(...v);n.push(...m.map(x=>x/l));c.push(...k)}
  };
  const quad=(a,b,d,e,k)=>{face([a,b,d],k);face([a,d,e],k)};
  const box=(x0,x1,z0,z1,h,k,top=k)=>{
    quad([x0,-1.5,z1],[x1,-1.5,z1],[x1,h,z1],[x0,h,z1],k);quad([x1,-1.5,z0],[x0,-1.5,z0],[x0,h,z0],[x1,h,z0],k);
    quad([x1,-1.5,z1],[x1,-1.5,z0],[x1,h,z0],[x1,h,z1],k);quad([x0,-1.5,z0],[x0,-1.5,z1],[x0,h,z1],[x0,h,z0],k);
    quad([x0,h,z1],[x1,h,z1],[x1,h,z0],[x0,h,z0],top);
  };
  // One slope of tiles, falling from z0 to z1.
  const roof=(x0,x1,z0,z1,hi,lo,k)=>quad(...(z1>z0?[[x0,lo,z1],[x1,lo,z1],[x1,hi,z0],[x0,hi,z0]]:[[x1,lo,z1],[x0,lo,z1],[x0,hi,z0],[x1,hi,z0]]),k);
  const lump=(x,y,z,r,h,k)=>{for(let i=0;i<5;i++){const a=i*1.2566,b=a+1.2566,A=[x+r*Math.cos(b),y,z+r*Math.sin(b)],B=[x+r*Math.cos(a),y,z+r*Math.sin(a)];
    face([A,B,[x,y+h,z]],k,[Math.cos(a+.63)*.6,.8,Math.sin(a+.63)*.6]);face([B,A,[x,y-h*.6,z]],k,[Math.cos(a+.63),.3,Math.sin(a+.63)])}};
  return {box,roof,lump,done(){const g=new T.BufferGeometry();for(const [k,v] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));return g}};
}
const LIME=[.52,.45,.34],TILE=[.40,.175,.085],EARTH=[.30,.225,.145],STONE=[.34,.31,.25],LEAF=[.075,.120,.038],WOOL=[.55,.50,.40];
export function farmForm(){
  const y=yard();
  // Rooms to the north and west, a walled court, a tower at the corner.
  y.box(-11,11,-8,-2.2,3.1,LIME);y.roof(-11.5,11.5,-5.1,-8.6,4.5,3.0,TILE);y.roof(-11.5,11.5,-5.1,-1.6,4.5,3.0,TILE);
  y.box(-11,-6.4,-2.2,8,2.7,LIME);y.roof(-11.4,-6,-2,8.3,3.5,2.6,TILE);
  y.box(-6.4,11,7.5,8,2.1,LIME);y.box(10.5,11,-2.2,7.5,2.1,LIME);y.box(-6.4,10.5,-2.2,7.5,.06,EARTH);
  y.box(11,16.4,-8,-2.6,7.2,STONE,TILE);
  y.lump(6.5,2.9,4,2.3,1.6,LEAF);y.lump(-1,2.5,.4,1.7,.7,LEAF);y.lump(1.6,2.5,.4,1.7,.7,LEAF);
  y.lump(19,3.2,4,2.6,2,LEAF);y.lump(-15,3.4,2,2.9,2.2,LEAF);y.lump(-14,2.8,-6,2.2,1.8,LEAF);
  // Beds of greens behind the house, a heap of straw, a threshing floor.
  for(let i=0;i<4;i++)y.box(-10+i*4.6,-6.6+i*4.6,-15,-10,.22,[.075+.02*i,.150,.036]);
  y.lump(17,1,11,2.3,2.4,[.44,.33,.13]);
  return y.done();
}
export function foldForm(){
  const y=yard(),rng=new RNG('Far fold');
  // Three pens of stone with thorn on the wall, and a hut under brushwood.
  const wall=(x0,x1,z0,z1)=>y.box(Math.min(x0,x1)-.35,Math.max(x0,x1)+.35,Math.min(z0,z1)-.35,Math.max(z0,z1)+.35,1.35,STONE,[.17,.15,.08]);
  wall(-9,9,-6,-6);wall(-9,-9,-6,6);wall(9,9,-6,6);wall(-9,3,6,6);wall(0,0,-6,3);
  y.box(-8.6,8.6,-5.6,5.6,.05,[.24,.185,.118]);y.box(5,9,-10,-6.4,2,STONE);y.roof(4.7,9.3,-6.2,-10.4,2.9,1.9,[.21,.165,.085]);
  for(let i=0;i<26;i++){const x=i<9?rng.range(-8,-1):rng.range(5,24),z=i<9?rng.range(-5,5):rng.range(-3,17);y.lump(x,.62,z,.52,.42,i%6===2?[.13,.09,.06]:WOOL)}
  y.lump(-13,3.3,-3,2.9,2.1,LEAF);
  return y.done();
}

const SECTORS=8,sectorOf=(x,z)=>((Math.floor(Math.atan2(z-HEART[1],x-HEART[0])/(Math.PI/4))%SECTORS)+SECTORS)%SECTORS;
const lists=()=>({crowns:[],clumps:[],vines:[],hedges:[],farms:[],folds:[]});
export function growFarPlain({engine,ground,heightAt}){
  const group=new T.Group();group.name='far-plain';declareRole(group,{mirrored:false});
  const lift={value:0},stats={longest:0,frames:0};
  const surface=(name,painted=false)=>{
    const m=new T.MeshStandardMaterial({roughness:.93,side:T.DoubleSide,vertexColors:painted});m.name=name;m.userData.keepShader=true;
    m.customProgramCacheKey=()=>'far-plain-1';
    m.onBeforeCompile=s=>{
      s.uniforms.fpLift=lift;
      // From higher up the simple forms may stand closer to the eye.
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float fpLift;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          {
            float fpRange=distance((modelMatrix*instanceMatrix[3]).xyz,cameraPosition),fpFrom=mix(260.,110.,smoothstep(45.,110.,fpLift));
            float fpHere=smoothstep(fpFrom,fpFrom+80.,fpRange)*smoothstep(16.,42.,fpLift);
            transformed.y=mix(-6.,transformed.y,fpHere);
          }`);
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;');
    };
    return m;
  };
  const rows=[];for(let b=-WIDE/2+2.6;b<WIDE/2-1.5;b+=2.6)rows.push(b);
  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s=new T.Vector3(),c=new T.Color();
  const tree=([x,y,z,w,h,wet],rng)=>{
    m4.compose(v.set(x,y,z),q.setFromEuler(e.set(0,rng.range(0,6.28),0)),s.set(w,h*w,w));
    const k=rng.range(.8,1.2);
    if(wet)c.setRGB(.118*k,.176*k,.056*k);else c.setRGB(.158*k,.178*k,.104*k);
  };
  const strip=tone=>([x,y,z,dx,dz,along,across,k])=>{
    m4.set(dx,0,-dz,x,along/LONG,k,across/WIDE,y,dz,0,dx,z,0,0,0,1);c.setRGB(tone[0]*k,tone[1]*k,tone[2]*k);
  };
  const stead=([x,y,z,yaw],rng)=>{
    m4.compose(v.set(x,y,z),q.setFromEuler(e.set(0,yaw,0)),s.set(1,1,1));const k=rng.range(.88,1.1);c.setRGB(k,k,k);
  };
  const kinds=[['crowns',()=>crown(true),tree],['clumps',()=>crown(false),tree],['vines',()=>ridges(rows,3,.46,1.15,.25),strip([.150,.215,.062])],
    ['hedges',()=>ridges([0],10,.95,1.7,.66),strip([.122,.148,.062])],['farms',farmForm,stead,true],['folds',foldForm,stead,true]];
  const looks=new Map(),look=(kind,shape,painted)=>{
    if(!looks.has(kind))looks.set(kind,{geometry:shape(),material:surface('far-plain-'+kind,painted)});
    return looks.get(kind);
  };
  // An eighth of the plain at a time, the one before the eye first, so that
  // what lies behind it is neither waited for nor drawn. Every `yield` is a
  // place to stop until the next frame.
  function* build(){
    const banks=Array.from({length:SECTORS},lists),rivers=lists();
    yield* plantBankTrees(ground,rivers);
    for(const kind of ['crowns','clumps'])for(const t of rivers[kind])banks[sectorOf(t[0],t[2])][kind].push(t);
    yield;
    const regions=Array.from({length:SECTORS},()=>[]),reach=Math.ceil(FAR/REGION)+1,left=new Set(regions.keys());
    for(let i=-reach;i<reach;i++)for(let j=-reach;j<reach;j++){
      const x=Math.max(i*REGION-80-HEART[0],0,HEART[0]-(i+1)*REGION-80),z=Math.max(j*REGION-80-HEART[1],0,HEART[1]-(j+1)*REGION-80);
      if(Math.hypot(x,z)<FAR)regions[sectorOf((i+.5)*REGION,(j+.5)*REGION)].push([i,j]);
    }
    while(left.size){
      const o=engine.worldRoot.position,p=engine.camera.position;engine.camera.getWorldDirection(v);
      const ahead=sectorOf(p.x-o.x+v.x*1500,p.z-o.z+v.z*1500);
      const next=[...left].sort((a,b)=>{const far=k=>{const d=Math.abs(k-ahead);return Math.min(d,SECTORS-d)};return far(a)-far(b)})[0];
      left.delete(next);
      const own=banks[next],rng=new RNG('Far plain tones '+next);
      for(const [i,j] of regions[next])yield* plantPlots(i,j,ground,own);
      for(const [kind,shape,set,painted] of kinds){
        const list=own[kind];if(!list.length)continue;
        const {geometry,material}=look(kind,shape,painted);yield;
        const mesh=new T.InstancedMesh(geometry,material,list.length),box=new T.Box3();mesh.name='far-plain-'+kind;declareRole(mesh,{mirrored:false,whole:true});
        for(let n=0;n<list.length;n++){set(list[n],rng);mesh.setMatrixAt(n,m4);mesh.setColorAt(n,c);box.expandByPoint(v.setFromMatrixPosition(m4));if(n%64===63)yield}
        // Large enough for a whole plot round the outermost one.
        mesh.boundingSphere=box.getBoundingSphere(new T.Sphere());mesh.boundingSphere.radius+=48;
        mesh.castShadow=false;mesh.userData.castShadow=false;mesh.receiveShadow=false;
        // Its buffers go to the graphics card by themselves, in the next frame.
        group.add(mesh);yield 'shown';
      }
    }
  }
  const work=build();engine.worldRoot.add(group);
  let ready=false;
  const field={group,stats,get ready(){return ready},
    update(){
      const {x,y,z}=engine.camera.position,o=engine.worldRoot.position,up=y-o.y-heightAt(x-o.x,z-o.z);
      // On the ground a hill also gives the view: count from the plain's level.
      lift.value=Math.max(up,Math.min(y-o.y-75,60));
      const seen=lift.value>16;group.visible=seen;
      if(ready)return;
      // Built quietly while one walks, and faster when the view opens first.
      // Stills wait for the whole of it.
      const still=!frameShare.playing;
      frameShare.give('far plain',still&&seen?1e6:seen?5:1.5,ms=>{
        const start=performance.now();let step;
        do step=work.next();while(!step.done&&(still&&seen||step.value!=='shown'&&performance.now()-start<ms));
        ready=!!step.done;stats.frames++;if(!still)stats.longest=Math.max(stats.longest,performance.now()-start);
      },true);
    }};
  engine.onUpdate(()=>field.update());
  return field;
}
