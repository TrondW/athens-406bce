// The house and shop behind the first boundary stone of the Agora, "Simon's",
// with its terrace, two small neighbours and both stones.
// H. A. Thompson, Hesperia 23 (1954), pp. 51-55, pl. 13b; Thompson and
// Wycherley, Agora XIV (1972), pp. 117-118, 173-174, pls. 5, 64, 88.
// Attested: the plan noted in agora-layout.js; hobnails and small bone rings; a
// cup foot scratched with Simon's name; a terrace of fitted limestone with
// squared end blocks. The first stone (Agora I 5510) stands with its back to
// that wall, its inscription across the top and down the right side of the
// north-east face. The second (I 7039) stood 21 m south where a side street
// came in, inscribed right to left across the top and down the left side.
// CONJECTURE: doors, roofs, furniture, height of the terrace, the neighbours,
// widths of the stones and how much of them the rising road left clear in 406.
import {placeRelief} from '../sculpt/relief-library.js';
import {isCut} from '../data/relief-cut.js';
import {Group} from 'three/webgpu';
import {boxC} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {simonPlot,forkPlots,quarterPoint} from './agora-layout.js';
import {buildCourt,quarterColliders,quarterParts,finish} from './agora-quarters.js';
import {polygonSeeds,polygonCell} from '../arch/polygonal.js';

// Both stones, in the frame of the house (x east, z south).
export const horoi=[
  {x:3.55,z:-8.95,yaw:3*Math.PI/4,height:.62,mirror:false},
  {x:3.55,z:12.6,yaw:Math.PI/2,height:.68,mirror:true},
];
// The filled corner of the terrace beyond the shed: east, north, west, back.
export const terraceTip=[[3,-8.55],[-.3,-7.6],[-3,-6.5],[3,-6.46]];
export function simonColliders(ground){
  const own=(x,z,w,d)=>{const [cx,cz]=quarterPoint(simonPlot,x,z);return {cx,cz,halfW:w,halfD:d,rotY:simonPlot.rotY}};
  return [...forkPlots.flatMap(p=>quarterColliders(p).flat()),
    ...horoi.map(h=>({...own(h.x,h.z,.17,.11),rotY:simonPlot.rotY+h.yaw})),
    own(1.3,-7.3,1.85,.95),own(-1.6,-6.8,1.3,.4)].map(b=>{
    const y=ground(b.cx,b.cz);
    return {...b,minY:y-1,maxY:y+3.4};
  });
}

// Old Attic letters in a unit cell: H is the aspirate, gamma a pointed roof.
const glyphs={
  H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],O:[[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]],
  R:[[0,0,0,1],[0,1,1,.8],[1,.8,0,.52],[.25,.52,.9,.28]],
  S:[[1,1,0,.75],[0,.75,.8,.5],[.8,.5,0,.25],[0,.25,1,0]],
  E:[[0,0,0,1],[0,1,1,1],[0,.5,.6,.5],[0,0,1,0]],I:[[.5,0,.5,1]],
  M:[[0,0,0,1],[0,1,.5,.45],[.5,.45,1,1],[1,1,1,0]],T:[[0,1,1,1],[.5,0,.5,1]],
  A:[[0,0,.5,1],[.5,1,1,0],[.22,.42,.78,.42]],G:[[0,0,.5,1],[.5,1,1,0]],
};

const text='HOROSEIMITESAGORAS';
// One stone in its own frame, inscribed face to +z. Letters run along the top,
// then turn down one side. The second stone reads the other way.
function boundaryStone(parts,x,y,z,yaw,height,mirror){
  // Agora XIV, pl. 64: I 5510 is 0.31 m wide, I 7039 0.315 m.
  const {'mudbrick-plaster':marble,'beaten-earth':cut}=parts,w=mirror?.315:.31,size=.030,step=.0365,side=mirror?-1:1;
  for(const m of [marble,cut])m.push().translate(x,y,z).rotateY(yaw);
  boxC(marble,0,(height-.3)/2,0,w,height+.3,.17,.012,[1.12,0,0,0]);
  const red=[.62,0,0,0],top=Math.floor((w-.03)/step);
  for(const [i,letter] of [...text].entries()){
    const down=i>=top,u0=side*(-w/2+.024+Math.min(i,top-.35)*step),v0=height-.05-(down?(i-top+1.1)*step:0);
    for(const [a,b,c,d] of glyphs[letter]){
      const at=(p,q)=>down?[u0+side*q*size,v0-p*size*.72]:[u0+side*p*size*.72,v0+q*size];
      const [x0,y0]=at(a,b),[x1,y1]=at(c,d),n=Math.hypot(x1-x0,y1-y0)||1,dx=(y0-y1)/n*.0022,dy=(x1-x0)/n*.0022;
      cut.quadP([x0-dx,y0-dy,.087],[x1-dx,y1-dy,.087],[x1+dx,y1+dy,.087],[x0+dx,y0+dy,.087],red);
    }
  }
  for(const m of [marble,cut])m.pop();
}

// A face of polygonal limestone from a to b, seen from its left hand side.
function fittedFace(mb,random,a,b,depth,foot,top){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  mb.push().translate(a[0],0,a[1]).rotateY(Math.atan2(a[1]-b[1],b[0]-a[0]));
  const at=s=>[a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L],head=s=>top(...at(s));
  let high=0;
  for(let s=0;s<=L;s+=.25)high=Math.max(high,head(s)-foot(...at(s))+.12);
  // The body of the wall, which keeps the joints dark and closes the top.
  const n=Math.max(1,Math.round(L/.6));
  for(let i=0;i<n;i++){
    const s=(i+.5)*L/n,y=head(s);
    boxC(mb,s,y-high/2-.012,0,L/n+.004,high,depth,0,[.42,0,0,0]);
  }
  const seeds=polygonSeeds(random,L,Math.ceil(high/.33)+1,.55,.33),z=depth/2;
  for(const seed of seeds){
    const cell=polygonCell(seeds,seed,L,[0,high],.002);
    if(!cell)continue;
    const mid=[0,1].map(k=>cell.reduce((t,p)=>t+p[k],0)/cell.length),swell=.016+.014*random(),shade=.8+.28*random();
    const point=(p,h)=>[p[0],head(p[0])-high+p[1],z+h];
    const inner=cell.map(p=>{const dx=mid[0]-p[0],dy=mid[1]-p[1],l=Math.hypot(dx,dy),f=Math.min(.3,.014/l);return [p[0]+dx*f,p[1]+dy*f]});
    const face=inner.map(p=>point(p,swell)),rim=cell.map(p=>point(p,.002));
    for(let i=2;i<face.length;i++)mb.triP(face[0],face[i-1],face[i],[shade,0,0,0]);
    for(let i=0;i<face.length;i++){
      const j=(i+1)%face.length;
      mb.quadP(rim[i],rim[j],face[j],face[i],[shade*.86,0,0,0]);
      // The upper bed runs back to the earth behind.
      if(cell[i][1]>high-.001&&cell[j][1]>high-.001)
        mb.quadP(rim[i],[rim[i][0],rim[i][1],-z],[rim[j][0],rim[j][1],-z],rim[j],[shade,0,0,0]);
    }
  }
  mb.pop();
}

export function buildSimon(ground){
  const random=mulberry32(40614),group=buildCourt(simonPlot,ground,random);
  const level=group.position.y,parts=quarterParts();
  const grade=(x,z)=>ground(...quarterPoint(simonPlot,x,z))-level;
  const {fieldstone,'beaten-earth':cut}=parts;
  // The terrace facing along the east street, either side of the door, and
  // round the tip of the fork.
  const face=2.925+.235,high=(x,z)=>grade(x,z)+.74;
  const house=[[[face,6.42],[face,.3+.57]],[[face,.3-.57],[face,-6.42]],[[face,-6.435],[-3.16,-6.435]]];
  for(const [a,b] of house)fittedFace(fieldstone,random,a,b,.05,grade,high);
  const tipTop=Math.max(...terraceTip.map(q=>grade(...q)))+.42;
  const [p,q,r]=terraceTip;
  for(const [a,b] of [[[p[0],-6.46],p],[p,q],[q,r]])fittedFace(fieldstone,random,a,b,.36,grade,()=>tipTop);
  const lid=terraceTip.map(([x,z])=>[x,tipTop-.05,z]);
  for(const [a,b,c] of [[0,1,2],[0,2,3]])cut.triP(lid[a],lid[b],lid[c],[.96,0,0,0]);
  // Trodden earth over the work yard.
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const at=(a,b)=>{const u=-2.7+a*.9,v=-2.9+b*.89;return [u,grade(u,v)+.03,v]};
    cut.quadP(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),[.96,0,0,0]);
  }
  for(const h of horoi){
    // The stone found beside this house (Agora I 5510): its words cut round a middle left rough. The other, I 7039, runs from right to left.
    if(!h.mirror&&isCut('horos-agora'))placeRelief({name:'horos-agora',parent:group,x:h.x,y:grade(h.x,h.z)-.17,z:h.z,ry:h.yaw,scale:.92,size:1.3,worn:0});
    else boundaryStone(parts,h.x,grade(h.x,h.z),h.z,h.yaw,h.height,h.mirror);
  }
  finish(group,parts,random);
  // A carved sign beside the street door: a man cuts soles at his bench. That shops had such boards is ours; a slab given by a
  // shoemaker with a picture of his shop was found in the Agora (I 7396, about 350).
  placeRelief({name:'sign-shoes',parent:group,x:2.925+.225+.036,y:grade(3.3,1.45)+1.34,z:1.45,ry:Math.PI/2,worn:.3});
  group.userData.archaeology={id:'agora-simon',placement:'fitted',
    source:'Thompson, Hesperia 23 (1954) pp. 51-55, pl. 13b; Agora XIV pp. 117-118, 173-174, pl. 5',
    plan:simonPlot.note,conjecture:'depths, doors, roofs, furniture, terrace height'};
  const block=new Group();
  block.name='agora-fork';
  block.add(group);
  for(const [i,plot] of forkPlots.slice(1).entries()){
    const g=buildCourt(plot,ground,mulberry32(40650+i));
    g.userData.archaeology.placement='conjectural';
    block.add(g);
  }
  return block;
}
