// Four sizes of street and precinct marker in the scene. A square
// shaft and separately seated arms follow the surviving socket on
// Agora S 2452 (Hesperia 42, p. 165 n. 96). Sizes, locations and
// offerings are scenic. The shared bearded face is a later study.
import {DoubleSide,Float32BufferAttribute,MeshStandardNodeMaterial} from 'three/webgpu';
import {MeshBuilder,box,tube} from './geom.js';
import {mulberry32} from '../core/rng.js';
import {linear,species} from '../plants/species.js';

export const stoneHerms={
  court:{base:[.37,.37,.245],foot:[.19,.19],cap:[.21,.21],
    seat:1.825,arm:[.30,1.50,.055,.055],faceScale:1.17},
  sanctuary:{base:[.34,.34,.22],foot:[.205,.205],cap:[.187,.187],
    seat:1.69,arm:[.31,1.44,.07,.08],faceScale:1.04},
  corner:{base:[.31,.28,.20],foot:[.21,.18],cap:[.24,.21],
    seat:1.62,arm:[.28,1.38,.07,.08],faceScale:1.13},
  roadside:{base:[.28,.28,.18],foot:[.16,.14],cap:[.19,.17],
    seat:1.555,arm:[.23,1.32,.055,.07],faceScale:1.06},
};

export function hermShaft(type){
  const m=new MeshBuilder();
  const {base:[bw,bd,base],foot:[w,d],cap:[cw,cd],seat,arm:[tip,y,h,z]}=type;
  const slab=(x,z,from,to,draft)=>box(m,[-x,from,-z],[x,to,z],draft);
  if(type===stoneHerms.sanctuary)slab(.40,.40,-1.325,0,.008);
  slab(bw,bd,type===stoneHerms.sanctuary?0:-.805,base,.007);
  const sill=base+(type===stoneHerms.court?.085:.052);
  slab(w+.051,d+.051,base,sill,.005);
  const first=m.count,top=seat-.077;
  slab(w,d,sill,top,.0045);
  const p=m.P.array;
  for(let i=first;i<m.count;i++){
    const t=(p[i*3+1]-sill)/(top-sill);
    p[i*3]*=1-.159*t;
    p[i*3+2]*=1-.159*t;
  }
  slab(w*.87,d*.87,top,top+.023,.002);
  slab(cw,cd,top+.023,seat,.005);
  // Dress the ends independently and let each block into the shaft.
  for(const sign of [-1,1]){
    m.push().scale(sign,1,1);
    box(m,[w*.8,y-h,-z],[tip,y+h,z],.004);
    m.pop();
  }
  const g=m.geometry();
  g.computeVertexNormals();
  return g;
}

// A bent branch with pairs of pointed folded leaves. The first and
// last bends hook over the projecting stone blocks at both shoulders.
const leaf=linear(species.olive.leaf[1]);

export function hermGarland(type){
  const {arm:[tip,y,h,z],foot:[,d]}=type;
  const m=new MeshBuilder(),colors=[],rand=mulberry32(4062452);
  const end=tip-.048,crest=y+h+.006,face=d+.021;
  const nodes=[
    [end,crest-.124,-z-.024],[end,crest-.024,-z-.018],
    [end,crest,-z],[end,crest,0],[end,crest,z],
    [end,crest-.012,z+.022],[end,crest-.055,face-.048],
    [end,crest-.09,face-.018],
  ];
  const parts=22;
  for(let i=0;i<=parts;i++){
    const u=1-2*i/parts;
    nodes.push([end*u,crest-.34+.204*u*u,face+.007*Math.sin(u*6)]);
  }
  for(let i=7;i>=0;i--){
    const [x,v,w]=nodes[i];
    nodes.push([-x,v,w]);
  }
  tube(m,(t,v)=>{
    const c=nodes[Math.round((nodes.length-1)*t)];
    for(let j=0;j<3;j++)v[j]=c[j];
  },.008,nodes.length-1,5);
  const paint=(r,g,b)=>{while(colors.length<m.count*3)colors.push(r,g,b)};
  paint(.103,.062,.032);
  for(let i=6;i<=10+parts;i++)for(const side of [-1,1]){
    const [x,v,w]=nodes[i];
    const a=Math.atan2(nodes[i-1][1]-nodes[i+1][1],nodes[i-1][0]-nodes[i+1][0]);
    const size=.046+.028*rand(),width=.008+.006*rand();
    m.push().translate(x,v,w).rotateZ(a+side*(.31+.7*rand())+(x<0?Math.PI:0));
    m.rotateY(-.42*rand()).rotateX(1.4*rand()-.7);
    const base=[0,0,0],ridge=[.48*size,0,.005],tip=[size,0,-.001];
    const light=.71+.59*rand();
    for(const k of [-1,1]){
      const edge=[.47*size,width*k,-.002];
      m.triP(base,ridge,edge);
      m.triP(ridge,tip,edge);
      paint(...leaf.map(v=>v*light));
    }
    m.pop();
  }
  // A narrow fillet binds each hook to the stone. Both ends fall
  // clear of the shaft. Turn the hem out in the last fold.
  if(type===stoneHerms.court)for(const sign of [1,-1]){
    const x=sign*end;
    const path=[
      [x,y-.154,-z-.014],[x,y+h-.02,-z-.011],[x,y+h+.011,-z-.009],
      [x,y+h+.015,0],[x,y+h+.011,z+.009],[x,y+h-.02,z+.011],
      [x+.001,y-.063,z+.008],[x+.007,y-.114,z+.016],
      [x+.012,y-.166,z+.029],[x+.006,y-.214,z+.035],
      [x-.008,y-.276+.021*sign,z+.028],
    ];
    const edge=(i,u)=>{
      const [a,b,c]=path[i];
      const wave=.008*Math.max(i-6,0)*.25;
      return [a+u*.014,b,c+u*wave];
    };
    for(let j=1;j<path.length;j++){
      m.quadP(edge(j-1,1),edge(j-1,-1),edge(j,-1),edge(j,1));
      paint(.312,.049,.026);
    }
  }
  const g=m.geometry();
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  return g;
}

export function hermLeaves(){
  return new MeshStandardNodeMaterial({
    name:'offering:olive-sprigs',roughness:.73,vertexColors:true,side:DoubleSide
  });
}
