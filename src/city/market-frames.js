import {stallBearings} from './market-pitches.js';
// Temporary pitches in the Agora. One set of bearings drives the timber,
// stitched awning, lashings and stakes. All coordinates are in metres.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const {PI,sin,cos}=Math;
// The sloping rails are rigid. Allow the cloth to belly between them and
// turn *over* each outer beam, with gathers along the unsupported hems.
export function linenRoof(type,bearings=stallBearings[type]){
  const [width,depth,rear,front]=bearings,phase=type*1.76;
  const positions=[],colors=[],uv=[],indices=[];
  const nx=36,nz=20;
  function sample(u,v){
    const gathered=.010*sin(27*u+6*v+phase)+.006*sin(44*v-18*u);
    const tension=sin(u*PI)*sin(v*PI);
    const sag=.26+.05*sin(phase)+.07*sin(4*u+3*v+phase);
    const seam=.010*(cos(8*PI*u)**16);
    return [(u-.5)*width,rear+(front-rear)*v-.020+tension*(gathered-sag+seam),(v-.5)*depth];
  }
  function grid(cols,rows,point){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,u,v,tint]=point(i/cols,j/rows,j);
      const ix=positions.length/3;
      positions.push(x,y,z);
      colors.push(tint,tint,tint);
      uv.push(u,v);
      if(i&&j)indices.push(ix-cols-2,ix-1,ix-cols-1,ix-cols-1,ix-1,ix);
    }
  }
  grid(nx,nz,(u,v)=>[...sample(u,v),u,v,.97+.03*cos(8*PI*u)]);
  const selvage=[.94,.98,.95,.99,.72,.94,.68,.84];
  for(const [side,sign] of [[false,1],[false,-1],[true,-1],[true,1]]){
    const edge=(sign+1)/2;
    grid(side?nz:nx,7,(t,f,j)=>{
      const u=side?edge:t,v=side?t:edge;
      const [x,y,z]=sample(u,v);
      const ripple=sin(26*t+phase+f+sign)+.42*sin(49*t-2*f+phase);
      const loose=sin(PI*t);
      const arc=Math.min(1,f*4);
      const out=.103*arc+.053*ripple*f*loose;
      const length=(side?.20:sign<0?.12:.27)+.03*sin(phase)
        +loose*(.044*sin(7*t+phase+sign)+.018*ripple);
      // The first row shares the roof coordinates and UVs exactly.
      // The two narrow, darker rows read as woven edge stripes in WebGL too.
      const dy=length*Math.max(0,f-.17)/.83+.016*arc;
      return [x+(side?sign*out:0),y-dy,z+(side?0:sign*out),
        side?u-sign*f*.11:u,side?v:v-sign*f*.21,selvage[j]];
    });
  }
  const g=new T.BufferGeometry();
  for(const [name,array,stride] of [['position',positions,3],['uv',uv,2],['color',colors,3]]){
    g.setAttribute(name,new T.Float32BufferAttribute(array,stride));
  }
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function guyPoints({x,y,z,type,rotY},ground){
  const [width,depth,rear,front]=stallBearings[type];
  const s=sin(rotY),c=cos(rotY),points=[];
  const point=(u,v)=>new T.Vector3(x+c*u+s*v,y,z-s*u+c*v);
  for(const i of [-1,1])for(const j of [-1,1]){
    const top=point(i*width/2,j*depth/2);
    top.y+=(j>0?front:rear)-.13;
    const foot=point(i*(width/2+.52),j*(depth/2+.45));
    foot.y=ground(foot.x,foot.z);
    points.push({top,foot});
  }
  return points;
}

function winding(radius,spacing,turns){
  const n=turns*10;
  const points=Array.from({length:n+1},(_,i)=>{
    const a=PI*i/5;
    return new T.Vector3(radius*cos(a),spacing*(i/10-turns/2),radius*sin(a));
  });
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),n,spacing*.54,5,false);
}

export function rigStalls(stalls,ground,timber){
  const group=new T.Group();
  const rope=new T.MeshStandardNodeMaterial({color:0x967049,roughness:.93});
  const lines=stalls.flatMap(s=>guyPoints(s,ground));
  const up=new T.Vector3(0,1,0),d=new T.Object3D();
  function add(name,geo,mat,pose){
    const im=new T.InstancedMesh(geo,mat,lines.length);
    im.name=name;
    im.receiveShadow=true;
    im.userData.streetDetailMaxDist=95;
    d.quaternion.identity();
    d.scale.set(1,1,1);
    lines.forEach(({foot,top},i)=>{
      pose(foot,top);
      d.updateMatrix();
      im.setMatrixAt(i,d.matrix);
    });
    group.add(im);
  }
  add('agora-peg-timber',new T.CylinderGeometry(.036,.028,.32,7),timber,foot=>{
    d.position.copy(foot);
    d.position.y-=.024;
  });
  add('agora-peg-rope',winding(.036,.015,2),rope,foot=>{
    d.position.copy(foot);
    d.position.y+=.078;
  });
  add('agora-post-rope',winding(.073,.018,3),rope,(_,top)=>d.position.copy(top));
  add('agora-canopy-guys',new T.CylinderGeometry(.011,.011,1,5,1,true),rope,(foot,top)=>{
    const end=foot.clone();
    end.y+=.078;
    const axis=top.clone().sub(end);
    d.position.lerpVectors(end,top,.5);
    d.scale.y=axis.length();
    d.quaternion.setFromUnitVectors(up,axis.normalize());
  });
  return group;
}

// Tables are built from narrow boards with a leg at each corner. Extend
// the legs into the soil so a level work surface can stand on a grade.
export function potteryBench(){
  const parts=[];
  function plank(x,y,z,w,h,d,angle=0){
    parts.push(new RoundedBoxGeometry(w,h,d,1,.006).rotateZ(angle).translate(x,y,z));
  }
  function board(x,y,z,w,d,n){
    for(let i=0;i<n;i++)plank(x,y-.031,z+d*((i+.5)/n-.5),w,.062,d/n-.004);
  }
  for(const [level,depth,z] of [[.61,.62,-1.18],[1.23,.54,-1.28],[1.83,.46,-1.36]]){
    board(0,level,z,3.9,depth,3);
    for(const x of [-1.85,0,1.85]){
      plank(x,level-.082,z,.09,.04,depth-.01);
    }
  }
  for(const x of [-1.85,0,1.85]){
    for(const z of [-1.52,-1.10])plank(x,.772,z,.10,2.0,.095);
  }
  const rise=.88,run=1.78;
  for(const sign of [-1,1]){
    plank(.91*sign,.78,-1.595,Math.hypot(rise,run),.077,.06,sign*Math.atan2(rise,run));
  }
  for(const [x,y,z,w,d,n] of [[.25,.89,.65,2.80,.95,4],[-1.78,.52,.15,.75,1.96,6]]){
    board(x,y,z,w,d,n);
    for(const i of [-1,1]){
      const sx=x+i*(w/2-.117);
      plank(sx,y-.103,z,.103,.083,d-.08);
      for(const j of [-1,1])plank(sx,(y-.30)/2,z+j*(d/2-.134),.105,y+.061,.105);
      plank(x,y-.108,z+i*(d/2-.134),w-.30,.092,.074);
    }
  }
  return mergeGeometries(parts);
}

// Attic black-glazed skyphos. The Met, 74.51.5875, c.450–400 BCE,
// gives a height of 76 mm, width of 140 mm and clay reserved at the foot.
export function skyphos(){
  const profile=[
    [.002,.005],[.021,.004],[.023,.000],[.029,.000],[.029,.005],
    [.025,.007],[.029,.014],[.037,.027],[.043,.044],[.046,.065],
    [.047,.071],[.047,.074],[.047,.076],[.043,.076],[.042,.067],
    [.039,.045],[.033,.029],[.023,.015],[.002,.011],
  ];
  const parts=[new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),
    new T.CylinderGeometry(.0023,.0023,.006,20).translate(0,.008,0)];
  for(const side of [-1,1]){
    const path=[[-.016,.055,.039],[-.019,.061,.054],[-.014,.065,.065],
      [0,.066,.068],[.014,.065,.065],[.019,.061,.054],[.016,.055,.039]]
      .map(([z,y,x])=>new T.Vector3(side*x,y,z));
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.0035,6,false));
  }
  const g=mergeGeometries(parts);
  const p=g.attributes.position,tint=new T.Color(),colors=[];
  for(let i=0;i<p.count;i++){
    const h=p.getY(i);
    tint.set(h<.006||(h>.070&&h<.075)?0xb9693c:0x30241f);
    colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

// Shoulder and neck receive the two ends of each raised handle. The dark
// return inside the neck and the flared ring-foot remain visible close up.
export function handledAmphora(){
  const profile=[
    [.098,.013],[.127,0],[.159,0],[.159,.023],[.113,.055],[.109,.110],
    [.135,.197],[.211,.413],[.228,.501],[.228,.581],[.202,.653],
    [.158,.703],[.099,.737],[.086,.773],[.085,.848],[.092,.887],
    [.121,.904],[.122,.936],[.083,.936],[.069,.89],[.067,.77],
    [.085,.72],[.147,.68],[.190,.62],[.196,.54],[.098,.22],
  ];
  const parts=[new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),
    new T.CylinderGeometry(.105,.105,.01,20).translate(0,.219,0)];
  for(const side of [-1,1]){
    const path=[[.167,.675],[.193,.733],[.190,.816],[.165,.845],[.13,.856],[.08,.847]]
      .map(([x,y])=>new T.Vector3(side*x,y,0));
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.018,7,false));
  }
  return mergeGeometries(parts);
}

// Each entry gives the source mesh, local support point and scale.
// Allow hand-set rotation and scale variation without striking the board above.
export const potteryStock=[
  ['ceramicVase2',-1.35,.61,-1.16,.58],
  ['ceramicVase3',-.55,.61,-1.16,.52],
  ['antiqueVases',.41,.61,-1.16,.59],
  ['ceramicVase4',1.25,.61,-1.16,.78],
  ['smallVases',-1.25,1.23,-1.26,.74],
  ['jugs',-.48,1.23,-1.26,.88],
  ['ceramicPot',.53,1.23,-1.26,.63],
  ['ceramicVase2',1.30,1.23,-1.26,.56],
  ['jugs',-1.10,1.83,-1.35,.82],
  ['ceramicVase4',.08,1.83,-1.35,.74],
  ['ceramicPot',1.05,1.83,-1.35,.66],
  ['ceramicVase3',-.45,.89,.58,.82],
  ['ceramicVase2',.35,.89,.66,.78],
  ['jugs',1.02,.89,.62,.95],
  ['antiqueVases',-1.78,.52,.55,.96],
  ['ceramicVase3',1.95,0,1.02,.87],
  ['ceramicPot',-1.52,0,1.54,.77],
];

export const cupPositions=[
  [-.96,.89,.951],[.03,.89,.973],[.84,.89,.94],[1.07,.89,.92],[1.31,.89,.942],
  [-.66,1.83,-1.34],[.52,1.83,-1.32],
];
