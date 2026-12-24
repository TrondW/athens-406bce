// The surviving north circuit contains two different groups of spolia.
// The Old Temple's entablature lies west of the Erechtheion. The unfinished
// marble drums lie to its east. See Martin-McAuliffe and Papadopoulos,
// "Framing Victory", under Sightlines, doi:10.1525/jsah.2012.71.3.332.
// Use the Restoration Service and Ministry count of 26 unfluted drums.
// Kousser, Art Bulletin 91 (2009), p. 271 gives 29. The exact intervals,
// bedding heights, tool marks and remaining colour are interpretations.
// https://www.ysma.gr/en/monuments/circuit-walls/
// https://parthenonalive.culture.gov.gr/exhibit/perimeter-walls
import {declareRole} from '../core/roles.js';
import {Color,Group,InstancedMesh,Matrix4,Mesh} from 'three';
import {MeshBuilder,box,lathe,quadOut} from './geom.js';
import {triglyphFace} from './entablature.js';
import {ensureStoneUV} from './temple-distance.js';
import {mulberry32} from '../core/rng.js';
import {circuitFace,spolia} from '../data/summit-survey.js';
import {mitres} from '../city/peripatos-route.js';

// The line of the wall is surveyed (src/data/summit-survey.js). Run
// coordinates increase clockwise along the summit. Local -Z looks out.
const cell=2.04,glyphPitch=1.76,glyphWidth=.64,halfWall=1.5;

export function circuitRuns(heightAt){
  // The survey gives the outer face. The frames follow the middle of the wall.
  const line=mitres(circuitFace,halfWall).map(([x,z])=>[x,z]);
  const runs=line.slice(0,-1).map(([x,z],id)=>{
    const [a,b]=line[id+1],dx=a-x,dz=b-z;
    const length=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx);
    // Level the crest from the ground inside the wall, clear of the rim.
    const level=t=>heightAt(x+dx*t-dz/length*5,z+dz*t+dx/length*5);
    const top=Math.max(level(.08),level(.5),level(.92),146)+1.6;
    const frame=new Matrix4().makeRotationY(yaw).setPosition(x,top,z);
    const reused=spolia.find(r=>r.run===id);
    const span=reused&&(reused.kind==='frieze'?reused.intervals*glyphPitch+glyphWidth:reused.count*cell);
    const plain=reused?[[0,reused.start],[reused.start+span,length]]:[[0,length]];
    const n=length<16.5?1:Math.max(2,Math.floor(length/16.5));
    const piers=Array.from({length:n},(_,i)=>n===1?length/2:length*(.08+.84*i/(n-1)))
      .filter(s=>length>12&&plain.some(([l,r])=>s>l+1.37&&s<r-1.37));
    return {id,x,z,top,yaw,length,frame,piers,plain,reused};
  });
  for(const [i,r] of runs.entries()){
    // The inner and outer mitres must be computed at each offset.
    // A fixed overlap at a bend produces two coincident cap faces.
    const pre=Math.tan(((runs[i-1]?.yaw??r.yaw)-r.yaw)*.5);
    const post=Math.tan((r.yaw-(runs[i+1]?.yaw??r.yaw))*.5);
    r.left=z=>z*pre;
    r.right=z=>r.length-z*post;
  }
  return runs;
}

function geometry(m){
  const g=m.geometry();
  ensureStoneUV(g);
  return g;
}
function put(group,name,obj,cast=true){
  obj.name='acropolis:'+name;
  obj.receiveShadow=true;
  obj.castShadow=cast;
  if(!cast)obj.userData.castShadow=false;
  group.add(obj);
}
function batch(group,name,m,material,items,cast){
  const mesh=new InstancedMesh(geometry(m),material,items.length);
  const c=new Color();
  for(const [i,{matrix,tone}] of items.entries()){
    mesh.setMatrixAt(i,matrix);
    if(tone)mesh.setColorAt(i,c.setRGB(tone,tone,tone));
  }
  mesh.computeBoundingSphere();
  put(group,name,mesh,cast);
  return mesh;
}
function place(r,x,y,z,w=1,h=1,d=1){
  return new Matrix4().makeScale(w,h,d).setPosition(x,y,z).premultiply(r.frame);
}

// Stack continuous beds with a mitre at the two ends of a run.
// Individual blocks can be shortened at either joint by a few mm.
function course(m,r,l,u,y0,y1,z0,z1,joint=0){
  const edge=(t,z)=>t===0?r.left(z):t===r.length?r.right(z):t;
  const end=(t,j)=>[
    [edge(t,z0)+j,y0,z0],[edge(t,z1)+j,y0,z1],
    [edge(t,z1)+j,y1,z1],[edge(t,z0)+j,y1,z0],
  ];
  const a=end(l,joint),b=end(u,-joint);
  quadOut(m,...a,[-1,0,0]);
  quadOut(m,...b,[1,0,0]);
  for(let k=0;k<4;k++){
    const j=(k+1)%4;
    m.quadP(a[k],b[k],b[j],a[j]);
  }
}

function entablature(body,trim,r,items){
  const {start:l,intervals}=r.reused,u=l+intervals*glyphPitch+glyphWidth;
  const first=l+glyphWidth/2;
  for(let i=0;i<=intervals/2;i++){
    const s=first+2*glyphPitch*i;
    box(body,[Math.max(l,s-glyphPitch)+.002,-1.04,-1.59],
      [Math.min(u,s+glyphPitch)-.002,-.284,-.52],.013);
  }
  box(trim,[l,-.284,-1.65],[u,-.2,-.52],.007);
  for(let i=0;i<=intervals;i++){
    const x=first+i*glyphPitch;
    items.push({matrix:place(r,x,-.2,-1.687),tone:.89+.105*Math.sin(i*3.75+.6)});
    if(i===intervals)break;
    // Recess the undecorated metopes behind the flanks of the glyphs.
    const a=x+glyphWidth/2,b=x+glyphPitch-glyphWidth/2;
    box(body,[a+.002,-.2,-1.585],[b-.002,.751,-.52],.009);
  }
  for(let i=0;i<intervals;i++){
    const a=i===0?l:first+i*glyphPitch;
    const b=i===intervals-1?u:first+(i+1)*glyphPitch;
    box(trim,[a+.002,.751,-1.804],[b-.002,1,-.52],.015);
  }
}

function triglyph(){
  const m=new MeshBuilder(),half=glyphWidth/2;
  // The grooves descend to the bedding face. A short return closes
  // each side between the arris and the block behind the grooves.
  m.rotateY(Math.PI);
  const depth=.052;
  box(m,[-half,0,-1.167],[half,.951,-depth],0,null,{pz:false});
  triglyphFace(m,glyphWidth,.951,{depth});
  for(const side of [-1,1]){
    const x=side*half,h=.951*.91,a=[x,h-.06*.951,-depth];
    const b=[x,h-.02*.951,-depth*.104],c=[x,h,0],d=[x,.951,0];
    quadOut(m,a,b,c,[x,h,-depth],[side,0,0]);
    quadOut(m,c,d,[x,.951,-depth],[x,h,-depth],[side,0,0]);
  }
  box(m,[-half,-.134,-.161],[half,-.084,-.002],.004);
  for(let i=0;i<6;i++){
    m.push().translate((i-2.5)*.104,-.176,-.042);
    lathe(m,[[.03,0],[.027,.042]],8,{capBottom:true});
    m.pop();
  }
  return m;
}

const sectors=48;
function drum(){
  const m=new MeshBuilder();
  // The marble ends are unfinished. Leave the centre of each end
  // slightly lower than the bearing ring and break the exposed arris.
  m.rotateX(Math.PI*.5);
  lathe(m,[[.884,.003,0,0,true],[.91,0,0,0,true],[.984,0,0,0,true],
    [1,.02,0,0,true],[1,1]],sectors,{capBottom:true,capTop:true});
  // Vary the small losses at the exposed arris. Never disturb the
  // cylindrical shank where it meets the cut poros behind it.
  const p=m.P.array;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],t=Math.atan2(y,x);
    if(p[i+2]>.03||Math.hypot(x,y)<.98)continue;
    const chip=.005*(1+Math.sin(t*11+1))+
      .046*Math.max(0,Math.cos(t*3+.37))**17+.016*Math.max(0,Math.cos(t*7))**10;
    if(p[i+2]<.01){p[i]*=1-chip;p[i+1]*=1-chip}
    else p[i+2]+=chip*.77;
  }
  return m;
}

function drumBedding(body,r,items){
  const random=mulberry32(406479+(r.id===5?0:r.id)),{start:drumStart,count:drumCount}=r.reused;
  for(let i=0;i<drumCount;i++){
    const x=drumStart+cell*(i+.5),y=-.02;
    const cx=x+(random()-.5)*.062,cy=y+(random()-.5)*.102;
    const radius=.879+random()*.079,face=-1.68-random()*.081;
    const turn=2*Math.PI*Math.floor(random()*sectors)/sectors;
    const matrix=place(r,cx,cy,face,radius,radius,-.52-face);
    matrix.multiply(new Matrix4().makeRotationZ(turn));
    items.push({matrix,tone:.857+random()*.164});
    // Cut a round socket through each poros bed. The squared outer
    // corners meet at 45 degrees, with no faces across the marble.
    function radial(k){
      const t=k*2*Math.PI/sectors,dx=Math.cos(t),dy=Math.sin(t);
      const extent=cell*.5/Math.max(Math.abs(dx),Math.abs(dy));
      const edge=z=>[x+dx*extent,y+dy*extent,z];
      const cut=z=>[cx+dx*radius,cy+dy*radius,z];
      return [edge(-1.58),cut(-1.58),cut(-.52),edge(-.52)];
    }
    let a=radial(0);
    for(let j=1;j<=sectors;j++){
      const b=radial(j);
      quadOut(body,a[0],b[0],b[1],a[1],[0,0,-1]);
      quadOut(body,a[2],b[2],b[3],a[3],[0,0,1]);
      const inward=[cx-a[1][0],cy-a[1][1],0];
      quadOut(body,a[1],b[1],b[2],a[2],inward);
      if(j>sectors/8&&j<=3*sectors/8)quadOut(body,a[0],b[0],b[3],a[3],[0,1,0]);
      a=b;
    }
  }
}

export function summitCircuit(runs,{wall,stone,cap,marble,poros}){
  const g=new Group(),core=new MeshBuilder(),dress=new MeshBuilder(),trim=new MeshBuilder();
  const drums=[],glyphs=[];
  g.name='AcropolisFortificationWalls';declareRole(g,{front:'own'});
  for(const r of runs){
    const end=r.length;
    for(const m of [core,dress,trim])m.push().apply(r.frame);
    course(core,r,0,end,-22,-11,-2,2);
    course(core,r,0,end,-11,-1.04,-1.5,1.5);
    course(core,r,0,end,-1.04,.025,-.52,1.5);
    course(trim,r,0,end,.025,.555,.94,1.5);
    for(const [l,u] of r.plain){
      course(core,r,l,u,-1.04,-.525,-1.5,-.52);
      course(trim,r,l,u,-.525,.025,-1.825,-.52);
      course(core,r,l,u,.025,1,-1.58,-.52);
    }
    if(r.reused?.kind==='frieze')entablature(dress,trim,r,glyphs);
    if(r.reused?.kind==='drums')drumBedding(dress,r,drums);
    const caps=Math.round(end/2.04);
    for(let i=0;i<caps;i++){
      course(trim,r,end*i/caps,i+1===caps?end:end*(i+1)/caps,1,1.24,-1.72,-.405,.002);
    }
    for(const x of r.piers){
      box(core,[x-1.3,-22,-2.4],[x+1.3,-9,2.4],.033);
      // Buttresses against the slope. The inner face, above the courts, runs on without them.
      box(core,[x-1.1,-9,-2.05],[x+1.1,-.885,1.2],.026);
      box(trim,[x-1.225,-.885,-2.225],[x+1.225,-.525,1.2],.026);
    }
    for(const m of [core,dress,trim])m.pop();
  }
  put(g,'wall-core',new Mesh(geometry(core),wall));
  put(g,'wall-parapet-coping',new Mesh(geometry(trim),cap));
  put(g,'north-wall-spolia-beds',new Mesh(geometry(dress),stone));
  batch(g,'north-wall-spolia-drums',drum(),marble,drums,true);
  batch(g,'north-wall-spolia-triglyphs',triglyph(),poros,glyphs,true);
  return g;
}

// Only the exterior face and its returns are exposed. Do not lay
// additional dark lines on the blocks or across the reused marble.
function ashlar(){
  const m=new MeshBuilder();
  const rim=(x,y,z)=>[[-x,-y,z],[-x,y,z],[x,y,z],[x,-y,z]];
  const face=rim(.492,.482,-1),shoulder=rim(.5,.5,-.835),back=rim(.5,.5,0);
  m.quadP(...face);
  for(const [a,b] of [[face,shoulder],[shoulder,back]]){
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.quadP(a[j],a[i],b[i],b[j]);
    }
  }
  return m;
}

// At distance the narrow returns can catch full sun in an otherwise
// shaded wall, even when only a few millimetres of stone are exposed.
// Integrate those slivers into the face normal. Keep the full depth of
// every return so oblique views still see stone behind each joint.
function distantAshlar(){
  const m=new MeshBuilder();
  const rim=z=>[[-.5,-.5,z],[-.5,.5,z],[.5,.5,z],[.5,-.5,z]]
    .map(p=>m.v(...p,0,0,-1));
  const face=rim(-1),back=rim(0);
  m.q(...face);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.q(face[j],face[i],back[i],back[j]);
  }
  return geometry(m);
}

function trough(){
  const m=new MeshBuilder();
  // A shallow channel over a corbel with the bed dropping towards
  // the outer end. Align the inner end with the cornice face.
  m.rotateX(-.071);
  box(m,[-.208,-.133,-.721],[.208,0,.06],.013);
  for(const side of [-1,1]){
    const x=side*.167;
    box(m,[x-.041,0,-.721],[x+.041,.102,.06],.01);
  }
  m.rotateX(.071);
  const a=[[-.155,-.16,-.373],[.155,-.16,-.373],[.155,-.16,.346],[-.155,-.16,.346]];
  const b=[[-.14,-.8,.098],[.14,-.8,.098],[.14,-.8,.346],[-.14,-.8,.346]];
  // Stretch the top behind the bed so the support is seated at both ends.
  for(const p of a)p[1]=-.118+.071*p[2];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.quadP(a[i],a[j],b[j],b[i]);
  }
  quadOut(m,...b,[0,-1,0]);
  return m;
}

export function circuitFacing(runs,ground,ashlarStone,trim,registerDistant){
  const group=new Group(),stones=[],spouts=[];
  group.name='acropolis-wall-masonry-detail';
  const random=mulberry32(4060512);
  for(const r of runs){
    const c=Math.cos(r.yaw),s=Math.sin(r.yaw);
    const terrain=(x,z)=>ground(r.x+x*c+z*s,r.z-x*s+z*c)-r.top;
    for(const [hi,lo,n,face] of [[-1.04,-11,12,-1.5],[-11,-22,11,-2]]){
      const h=(hi-lo)/n,start=r.left(face),end=r.right(face);
      const count=Math.round((end-start)/1.94);
      for(let row=0;row<n;row++){
        const y=hi-row*h;
        let l=start;
        for(let i=1;i<=count+row%2;i++){
          const t=(i-.5*(row%2)+.09*(random()-.5))/count;
          const u=t>1||i===count+row%2?end:start+t*(end-start);
          const x=(l+u)/2;
          const d=.057+random()*.031;
          const tone=.86+random()*.18;
          // Do not emit buried courses. Allow for a half-block descent
          // between probes along the rougher ledges.
          const edge=face-d;
          if(y>Math.min(terrain(l,edge),terrain(x,edge),terrain(u,edge))-.48){
            stones.push({matrix:place(r,x,y-h/2,face+.023,u-l-.005,h-.004,d+.023),tone});
          }
          l=u;
        }
      }
    }
    for(const [l,u] of r.plain){
      if(u-l<6)continue;
      const n=Math.round((u-l)/10.5);
      for(let i=0;i<n;i++){
        const x=l+(u-l)*(i+.5)/n;
        if(r.piers.every(s=>Math.abs(s-x)>1.48)){
          spouts.push({matrix:place(r,x,.011,-1.825)});
        }
      }
    }
  }
  const blocks=batch(group,'wall-ashlar-quoins',ashlar(),ashlarStone,stones,false);
  blocks.userData.staticPlacements=true;
  // The face projects at most 88 mm beyond the backing. The omitted
  // bevel displaces each corner by under 25 mm, or at most .22 pixels.
  registerDistant?.(blocks,distantAshlar(),{height:.09,enterPixels:.70,leavePixels:.78});
  batch(group,'wall-drainage-gargoyles',trough(),trim,spouts,true);
  return group;
}
