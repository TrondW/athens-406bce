// Interpretive metopes. Reuse the project's statuary with short depth and
// varied poses, without implying that lost individual scenes are known.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function readFigures(bytes){
  const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(b.getUint32(0)!==0x4d455432)throw Error('Unrecognised reliefs');
  let start=4;
  const figures=[];
  for(let k=0;k<9;k++){
    const n=b.getUint32(start,true),t=b.getUint32(start+4,true);
    start+=8;
    if(!n||!t||n>65535||start+12*n+6*t>bytes.byteLength)throw Error('Invalid carving');
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes.buffer.slice(bytes.byteOffset+start,bytes.byteOffset+start+12*n)),3));
    start+=12*n;
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer.slice(bytes.byteOffset+start,bytes.byteOffset+start+t*6)),1));
    start+=6*t;
    if(!g.attributes.position.array.every(Number.isFinite)||!g.index.array.every(i=>i<n))
      throw Error('Invalid carving data');
    figures.push(g);
  }
  if(start!==bytes.byteLength)throw Error('Extra relief bytes');
  return figures;
}

export async function loadReliefs(){
  try{
    const r=await fetch(new URL('../data/parthenon-relief.bin?v=2',import.meta.url));
    if(!r.ok)throw Error('HTTP '+r.status);
    return readFigures(new Uint8Array(await r.arrayBuffer()));
  }catch(error){
    console.warn('Parthenon using plain reliefs',error);
    return null;
  }
}

// Catalogue numbers run from the viewer's left to right. Each row has its
// own rhythm. Do not derive a subject from the order of instance uploads.
export function metopeSubject(wall,n) {
  if(wall==='east'){
    if([5,7,10,14].includes(n))return 'chariot';
    return n===4||n===11?'trio':'gods';
  }
  // West 8 breaks the rhythm: a rider again. Source of every field: data/history/parthenon-sculpture.json.
  if(wall==='west')return n%2||n===8?'amazon':'duel';
  if(wall==='south')return n>=13&&n<=21?'hall':'centaur';
  if(n===1)return 'chariot';
  if(n===29)return 'selene';
  return n>=30?'assembly':'troy';
}

// Scale, yaw and overlap follow the action across each field. The six
// original casts are stride, kneel, seated, maiden, elder and recline.
const eastPairs=[[0,1],[8,5],[1,0],null,null,[8,1],null,[8,0],[0,5],null,null,[1,8],[0,1]];
const westPairs=[[0,1],[1,0],[0,5],[0,1],[5,0],[1,0],[0,5]];
const halls=[[4,2],[3,4],[0,3],[3,2],[4,3],[2,4],[3,0],[4,2],[3,3]];
const troy=[[3,1],[1,4],[0,3],[3,5],[2,4],[5,0],[0,1],[4,5],[3,4],[1,5],[4,0],[5,3],[3,2],[4,1],[1,0],[4,3],[3,5],[5,4],[0,1],[1,3],[4,5],[2,3],[0,5],[3,0],[4,1],[0,3],[3,4]];
const sizes=[.92,.72,.71,.91,.91,.47,.85,.9,.9];

function carve(figures,frame,w,h,wall,n,subject,stone,metal){
  const wave=Math.sin(n*2.4), pitch=Math.sin(n*1.72);
  const sign=n%4<2?1:-1;
  function set(g,dst=stone){
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    if(dst===stone && !g.hasAttribute('color')){
      const n=g.attributes.position.count,col=new Float32Array(n*3);
      for(let i=0;i<n;i++){col[i*3]=0.82;col[i*3+1]=0.68;col[i*3+2]=0.48;}
      g.setAttribute('color',new T.BufferAttribute(col,3));
    }
    dst.push(g.applyMatrix4(frame));
  }
  // Anchor the bottom of a pose rather than its centre, then compress only
  // its depth. The backs penetrate the field so a shadow doesn't detach it.
  // Paint Classical polychromy vertex colors (Verri et al., Antiquity 2023;
  // Brinkmann & Koch-Brinkmann): warm terracotta flesh, madder/cinnabar cloaks,
  // Egyptian-blue accents, russet horses/centaurs, and recessed crevice AO.
  const POLYS={
    0:[0.86,0.68,0.50], // heroic stride: warm ochre-terracotta flesh
    1:[0.74,0.34,0.26], // kneeling warrior: cinnabar/madder chlamys
    2:[0.30,0.44,0.62], // seated deity: Egyptian blue mantle
    3:[0.88,0.72,0.50], // maiden: warm golden-ochre peplos
    4:[0.76,0.38,0.28], // elder: madder/crimson himation
    5:[0.82,0.66,0.48], // fallen/reclining: sun-warmed flesh ochre
    6:[0.64,0.46,0.32], // horse: warm bay-ochre coat
    7:[0.58,0.40,0.28], // centaur: darker chestnut hide
    8:[0.28,0.42,0.60], // heroic stride B: Egyptian blue drapery accent
  };
  function cast(id,x,y,height,span,yaw,lean,depth=.216,mirror=1,front=.17){
    const g=figures[id].clone();
    g.rotateY(yaw).rotateZ(lean);
    g.computeBoundingBox();
    const size=g.boundingBox.getSize(new T.Vector3());
    y=Math.max(y,-.45);
    const H=Math.min(height,.44-y)*h;
    const W=Math.min(w*span, w*(.958-2*Math.abs(x)),size.x*H/size.y*1.12);
    g.center();
    g.scale(mirror*W/size.x,H/size.y,depth/size.z);
    if(mirror<0){
      const idx=g.index.array;
      for(let i=0;i<idx.length;i+=3){
        const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t;
      }
    }
    g.translate(x*w,y*h+H/2,front-depth/2);
    // Simply cutting a flattened cast at the wall amputates the far limbs.
    // Ease the receding side forward and key only its rear-facing facets
    // into the painted ground. Retain the full depth of the near surface.
    g.computeVertexNormals();
    const {position,normal}=g.attributes;
    const baseCol=POLYS[id]||[0.86,0.74,0.58];
    const colors=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++){
      const z=position.getZ(i);
      const back=T.MathUtils.smoothstep(-normal.getZ(i),.55,.98);
      const surface=.5*(z+Math.sqrt(z*z+.0036))+.008;
      position.setZ(i,surface-(surface+.007)*back);
      // Warm crevice AO modulation + subtle ivory highlight on high projecting relief
      const proud=T.MathUtils.clamp((position.getZ(i))/Math.max(.08,depth),0,1);
      const ao=0.58+0.42*proud;
      const hi=proud*0.18;
      colors[i*3]  =Math.min(1,(baseCol[0]+hi)*ao);
      colors[i*3+1]=Math.min(1,(baseCol[1]+hi*0.85)*ao);
      colors[i*3+2]=Math.min(1,(baseCol[2]+hi*0.65)*ao);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    set(g);
  }
  function pair(ids,quiet=false){
    ids.forEach((id,j)=>{
      const side=j?1:-1;
      const wide=id===5||id===8;
      const yaw=id===5?1.38:id===8?.69:id===0||id===1?1.08+.34*wave:.67+.37*pitch;
      const action=quiet?.046:.226;
      const angle=id===5?-.045+.025*wave:action*(.3+Math.sin(n*2.19+j*2.8));
      const span=wide?.615:.49;
      const x=side*(wide?.17:.187+.027*pitch);
      cast(id,x,-.46,sizes[id]+.039*Math.cos(n+j),span,yaw,angle,.216, -side,j?.184:.135);
    });
  }
  if(subject==='gods')return pair(eastPairs[n-1]);
  if(subject==='duel')return pair(westPairs[n/2-1]);
  if(subject==='hall')return pair(halls[n-13],true);
  if(subject==='troy')return pair(troy[n-2],true);
  if(subject==='assembly')return pair([[4,2],[2,3],[3,2]][n-30],true);
  if(subject==='trio'){
    const d=n===4?1:-1;
    cast(0,-d*.242,-.46,.86,.436,.84,-.28,.17,d,.127);
    cast(1,d*.266,-.46,.715,.42,1.22,-.11,.175,-d,.117);
    cast(5,.018*d,-.452,.346,.62,1.48,-.01,.176,d,.236);
    return;
  }
  if(subject==='centaur'){
    // Women on 10, 12, 22, 25 and 29: the same table, from the stones and the drawings of 1674.
    const foe=[10,12,22,25,29].includes(n)?3:[0,1,0,5,1,0,5,1,0,1,0,1][(n-1)%12];
    const down=foe===5;
    const d=n%3===0?-sign:sign;
    cast(7,-d*(down?.045:.117),-.453,.87+.042*pitch,down?.86:.718,
      -.26+.27*wave,.18+.29*wave,.249,d,.175);
    cast(foe,d*(down?.151:.267),-.46,down?.378:sizes[foe]-.084,down?.63:.403,
      down?1.52:1.16,foe===3?.074:.22*pitch,.184,-d,.211);
    return;
  }
  if(subject==='amazon'||subject==='selene'){
    const moon=subject==='selene', d=moon?-1:sign;
    const fallen=!moon&&n!==1;
    const foot=fallen?-.439:-.446, H=fallen?.704:.742;
    if(fallen)cast(5,.05*d,-.466,.314,.659,1.48,.05*wave,.15,-d,.114);
    cast(6,0,foot,H,.90,-.19+.16*pitch,moon?-.11:.245+.206*pitch,.236,d,.158);
    cast(moon?3:0,(-.092-.025*pitch)*d,foot+H*.422,.558,.368,.89+.27*wave,.075+.21*wave,.148,d,.213);
    return;
  }
  // Chariots. Keep the overlapping horses in separate depths, with the
  // driver's lower body behind the curved front rail and bronze wheel.
  const d=wall==='north'||n>7?-1:1;
  const count=n===14?4:2;
  const x=-.283*d;
  cast(n===14?8:n===7?3:0,x,-.338,n===5?.698:.75,.39,n===5?.82:1.19,-.17+.11*wave,.16,d,.127);
  for(let i=0;i<count;i++){
    const t=i/(count-1);
    cast(6,d*(.18-.132*t),-.424+.061*(1-t),.779-.121*t,
      .57+.078*t,.04+.24*pitch,.225+.19*(1-t)+.173*pitch,.164,d,.084+.102*t);
  }
  const scale=frame.elements;
  const unit=w*Math.hypot(scale[0],scale[2]);
  const radius=Math.min(.155*unit,.151*h);
  const hubY=-.438*h+radius, hubX=x*w;
  const at=(a,b,c)=>new T.Vector3(a*w,b*h,c);
  function tube(points,r,steps=8,dst=metal){
    const curve=new T.CatmullRomCurve3(points);
    set(new T.TubeGeometry(curve,steps,r,6,false),dst);
  }
  const rim=new T.TorusGeometry(radius,.013,6,28);
  rim.scale(w/unit,1,1).translate(hubX,hubY,.207);
  set(rim,metal);
  for(let k=0;k<3;k++){
    const a=k*Math.PI/3+.14;
    const v=new T.Vector3(Math.cos(a)*radius*w/unit,Math.sin(a)*radius,0);
    const hub=new T.Vector3(hubX,hubY,.207);
    tube([hub.clone().sub(v),hub.clone().add(v)],.009,1);
  }
  set(new T.CylinderGeometry(.024,.029,.26,10).rotateX(Math.PI/2).translate(hubX,hubY,.105),metal);
  tube([at(-.41*d,-.33,.14),at(-.222*d,-.325,.155),
    at(-.141*d,-.241,.164),at(-.167*d,-.075,.151)],.029,8,stone);
  tube([at(-.36*d,-.078,.151),at(-.184*d,-.053,.151),at(-.135*d,-.12,.147),
    at(-.125*d,-.23,.14)],.015);
  tube([at(-.22*d,.069,.091),at(-.079*d,.024,.16),at(.13*d,.068,.189),
    at(.281*d,.158+.046*pitch,.132)],.006);
}

export function reliefStrip(figures,slots,width,height,marble,bronze){
  const strips=new Map();
  for(let i=0;i<slots.count;i++){
    const frame=new T.Matrix4();
    slots.getMatrixAt(i,frame);
    const m=frame.elements, axis=Math.abs(m[10])>.5?'z':'x';
    const face=m[axis==='z'?14:12];
    const wall=axis==='z'?(face>0?'east':'west'):(face>0?'north':'south');
    if(!strips.has(wall))strips.set(wall,{axis,face,slots:[]});
    const along=axis==='z'?m[12]*Math.sign(face):-m[14]*Math.sign(face);
    strips.get(wall).slots.push({along,frame});
  }
  const group=new T.Group();
  group.name='Parthenon:stone-reliefs';
  for(const [wall,{axis,face,slots}] of strips){
    const stone=[],metal=[];
    const panels=slots.sort((a,b)=>a.along-b.along).map(({frame,along},i)=>{
      const n=i+1, subject=metopeSubject(wall,n);
      const first=stone.length;
      carve(figures,frame,width,height,wall,n,subject,stone,metal);
      return {n,subject,along,parts:stone.length-first};
    });
    for(const [label,carvings,material] of [['relief',stone,marble],['inlay',metal,bronze]]){
      if(!carvings.length)continue;
      // Limbs and props added as tubes carry no paint. Give them plain marble
      // so they can join the painted casts.
      if(carvings.some(g=>g.attributes.color))for(const g of carvings)if(!g.attributes.color)
        g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.86),3));
      const geometry=mergeGeometries(carvings);
      geometry.computeVertexNormals();
      // Enable Classical polychromy vertex colors on the carved relief strip
      // without mutating shared architectural marble materials.
      const mat=label==='relief'&&geometry.hasAttribute('color')&&material
        ? (()=>{const c=material.clone(); c.vertexColors=true; return c;})()
        : material;
      const strip=new T.Mesh(geometry,mat);
      strip.name='Parthenon:'+label+'-'+axis+(face>0?'+':'-');
      strip.userData={noMerge:true,axis,face,wall,panels};
      strip.castShadow=strip.receiveShadow=true;
      group.add(strip);
    }
  }
  return group;
}
