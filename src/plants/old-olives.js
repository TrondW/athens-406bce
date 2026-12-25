// Old orchard olives: hollow, twisted trunks under a wide crown of narrow
// silver leaves. The limbs grow as in trees.js. The trunk is lofted here, with
// fluted sinews, burrs, a root plate and the rotted hollow of a great age.
// Each specimen comes in a near and a middle form, and a crown for the hills.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {skeleton,shoots,leaves} from './trees.js';
import {leafAtlas} from './leaf-atlas.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {declareFinish} from '../materials/finish.js';

const V=T.Vector3,TAU=Math.PI*2,S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const crown=(k,h)=>[[0,4.7,0,1.7,1.15,1.6],[2.0,4.1,.6,1.5,1.0,1.4],[-1.9,4.2,-.5,1.5,1.05,1.4],[.5,3.8,2.0,1.4,.95,1.35],[-.4,3.7,-2.0,1.45,.95,1.35],[1.7,3.2,-1.6,1.1,.75,1.05],[-1.8,3.1,1.7,1.1,.75,1.05]]
  .map(([x,y,z,a,b,c])=>[x*k,1.4+(y-1.4)*h,z*k,a*k,b*h,c*k]);
// Boughs that hang to hand height, and a leading shoot above the rest. Without
// them all crowns end on one line, above and below.
const hang=[[2.35,2.15,.5,.72,.85,.75],[-1.5,2.3,1.9,.7,.8,.7],[-.9,2.05,-2.25,.75,.9,.7],[1.2,2.35,2.1,.65,.7,.65]];
export const oliveForms={
  hollow:{height:5.8,trunk:.60,fork:1.45,lean:.10,step:.27,droop:.03,tip:.0075,card:.60,points:1500,leafy:.03,masses:[...crown(1,.98),...hang.slice(0,3)],
    twist:.95,flute:1.25,hollow:[.6,.62,.02,1.35,.80],burrs:9},
  split:{height:5.6,trunk:.52,fork:.62,stems:2,lean:.13,step:.27,droop:.03,tip:.0075,card:.60,points:1450,leafy:.03,masses:[...crown(1.02,.90).filter((_,i)=>i!==3),...hang.slice(1,3)],
    twist:-.8,flute:1.1,hollow:[2.2,.42,.1,.85,.6],burrs:6},
  mature:{height:6.2,trunk:.33,fork:1.75,lean:.10,step:.26,droop:.03,tip:.0075,card:.60,points:1450,leafy:.03,masses:[[2.0,4.6,.5,1.25,1.05,1.15],[-1.7,5.2,-.4,1.2,1.15,1.15],[.3,4.2,2.0,1.1,.9,1.1],[-.5,4.0,-2.1,1.15,.9,1.1],[1.9,3.0,-1.5,.9,.7,.9]],twist:.7,flute:1.0,hollow:[2.9,.30,.4,1.2,.5],burrs:6},
  bearing:{height:5.0,trunk:.20,fork:1.15,lean:.07,step:.26,droop:.03,tip:.0075,card:.58,points:1300,leafy:.03,masses:[...crown(.86,.90),...hang.slice(0,2).map(m=>[m[0]*.8,m[1]*.86,m[2]*.8,...m.slice(3)]),hang[3].map((v,i)=>i<3?v*.8:v)],twist:.5,flute:.8,burrs:4},
  upright:{height:6.6,trunk:.165,fork:1.85,lean:.05,step:.26,droop:.02,tip:.0075,card:.56,points:1200,leafy:.03,masses:[[.1,5.6,0,.95,1.15,.9],[.9,4.5,.4,.95,.95,.9],[-.9,4.3,-.3,.95,.9,.9],[.1,3.5,.9,.8,.75,.8],[-.2,3.4,-1.0,.85,.75,.8]],twist:-.4,flute:.7,burrs:3},
  leaning:{height:4.9,trunk:.25,fork:1.05,lean:.42,step:.26,droop:.05,tip:.0075,card:.59,points:1300,leafy:.03,masses:crown(.92,.84).map(m=>[m[0]+.55,...m.slice(1)]),twist:-.6,flute:.9,hollow:[4.1,.34,.3,.95,.5],burrs:5},
  young:{height:3.0,trunk:.062,fork:1.0,lean:.05,step:.2,tip:.006,card:.46,points:420,leafy:.015,masses:[[0,2.3,0,.75,.72,.72],[.45,1.85,.2,.55,.5,.5],[-.4,1.9,-.25,.55,.5,.5]],twist:.2,flute:.2,burrs:0},
  // New shoots from the foot of a cut tree; the stump itself is lofted below.
  stump:{height:1.6,trunk:.028,fork:.12,stems:7,lean:.05,step:.15,tip:.0055,card:.34,points:300,leafy:.02,masses:[[0,1.05,0,.62,.5,.6],[.4,.8,.3,.4,.4,.4],[-.4,.8,-.2,.4,.4,.4]],twist:0,flute:0,burrs:0},
};

function angle(a){a%=TAU;return a>Math.PI?a-TAU:a<-Math.PI?a+TAU:a}
// One closed tube through `line`, a list of {p,r}. Trunks take the whole face.
function tube(out,line,{sides,form,trunk,rng,burrs=[],cut=false,tone}){
  const first=out.pos.length/3,u=new V(1,0,0),v=new V(),t=new V();let run=0;
  line.forEach(({p,r},j)=>{
    t.copy((line[j+1]??line[j]).p).sub((line[j-1]??line[j]).p).normalize();
    if(j)run+=p.distanceTo(line[j-1].p);
    u.addScaledVector(t,-u.dot(t));if(u.lengthSq()<1e-4)u.set(0,0,1).addScaledVector(t,-t.z);u.normalize();v.crossVectors(t,u);
    const size=S(.04,.34,r)*(form.flute??0),turn=form.twist*run;
    for(let s=0;s<=sides;s++){
      const a=s/sides*TAU,b=a+turn;let R=r,shade=1;
      if(sides>8){
        // Sinews wind up the wood. Between them the bark is dark and creased.
        const w=.55*Math.sin(3*b+1.3*Math.sin(1.9*run))+.30*Math.sin(7*b+2.1*run)+.17*Math.sin(13*b-1.2*run+2*Math.sin(3*a));
        R*=1+.15*size*w;shade*=.86+.20*w*Math.min(1,size+.3);
        if(sides>40){const fine=Math.sin(23*b+3*Math.sin(2.3*run+a));R*=1+.014*fine;shade*=1+.05*fine}
      }
      if(trunk){
        const low=S(.85,-.05,p.y);
        R*=1+low*low*(.62+.42*Math.cos(5*b+1)+.24*Math.cos(3*b+.4))*(form.trunk>.3?1:form.trunk>.1?.75:.3);
        for(const [ba,by,bw,bh] of burrs){const d=angle(a-ba)*r,e=p.y-by,g=Math.exp(-(d*d+e*e)/(bw*bw));R+=bh*g;shade*=1-.12*g}
        if(form.hollow){
          // The cave closes slowly upward and runs out as a groove, so no lip stands over it.
          const [ha,hw,y0,y1,deep]=form.hollow,d=angle(b-ha)/hw,m=Math.exp(-d*d*d*d)*S(y0-.3,y0+.16,p.y)*S(y1+.62,y1-.42,p.y);
          R*=1-deep*m;shade*=1-.80*m;
        }
      }
      const nx=u.x*Math.cos(a)+v.x*Math.sin(a),ny=u.y*Math.cos(a)+v.y*Math.sin(a),nz=u.z*Math.cos(a)+v.z*Math.sin(a);
      out.pos.push(p.x+nx*R,p.y+ny*R,p.z+nz*R);
      // The bark goes round as often as the girth asks, not in whole numbers: where the number
      // dropped by one, the whole picture was squeezed sideways between two rings and showed as
      // a pale smeared strap (B179). What is left is one upright joint among the upright cracks.
      out.uv.push((s/sides-.5)*Math.max(1,r*TAU/.8),run/.95);
      const k=shade*tone*(trunk?.92+.12*S(0,2,p.y):1);out.col.push(1.02*k,k,.95*k);
      if(j&&s){const q=first+j*(sides+1)+s,o=q-sides-1;out.index.push(o-1,o,q-1,o,q,q-1)}
    }
  });
  out.seams.push([first,line.length,sides]);
  if(cut){ // a sawn or broken top
    const c=out.pos.length/3,{p}=line.at(-1),from=c-sides-1;
    out.pos.push(p.x,p.y-.05,p.z);out.uv.push(.5,.5);out.col.push(1.5,1.28,.95);
    for(let s=0;s<sides;s++)out.index.push(from+s+1,from+s,c);
  }
}
const blank=()=>({pos:[],uv:[],col:[],index:[],seams:[]});
function finish(out){
  const g=new T.BufferGeometry();
  for(const [n,d,k] of [['position',out.pos,3],['uv',out.uv,2],['color',out.col,3]])g.setAttribute(n,new T.Float32BufferAttribute(d,k));
  // u, v and the way up may come out left-handed: look at one face and turn all.
  const {index}=out,[a,b,c]=[0,1,2].map(k=>new V().fromArray(out.pos,3*index[k])),mid=new V();
  const [f,,n]=out.seams[0];for(let s=0;s<n;s++)mid.add(new V().fromArray(out.pos,3*(f+s)));mid.multiplyScalar(1/n);
  if(b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(mid))<0)for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];
  g.setIndex(index);g.computeVertexNormals();
  const N=g.attributes.normal,q=new V(),w=new V();
  for(const [first,rows,sides] of out.seams)for(let j=0;j<rows;j++){
    const i=first+j*(sides+1),k=i+sides;q.fromBufferAttribute(N,i).add(w.fromBufferAttribute(N,k)).normalize();N.setXYZ(i,q.x,q.y,q.z);N.setXYZ(k,q.x,q.y,q.z);
  }
  return g;
}
function limbs({nodes},form,rng,distant){
  const out=blank(),least=distant?form.trunk*.17:.0075,burrs=Array.from({length:form.burrs},()=>[rng.range(-Math.PI,Math.PI),rng.range(.25,1.5),rng.range(.09,.2),rng.range(.03,.10)]);
  const chain=(start,from)=>{
    const ids=from>=0?[from]:[];let i=start;
    for(;;){
      ids.push(i);const {kids}=nodes[i];if(!kids.length)break;
      const main=kids.reduce((a,b)=>nodes[a].r>=nodes[b].r?a:b);
      for(const k of kids)if(k!==main&&nodes[k].r>=least)chain(k,i);
      if(nodes[main].r<least&&ids.length>3)break;
      i=main;
    }
    if(ids.length<2)return;
    const branch=from>=0,thick=nodes[start].r,raw=ids.map((k,j)=>({p:nodes[k].p,r:branch&&!j?Math.min(nodes[k].r*.9,thick*1.2):nodes[k].r}));
    // Where a limb leaves, the trunk gives up its girth over an arm's length,
    // not between one ring and the next.
    if(!branch)for(let n=0;n<4;n++){const r=raw.map(o=>o.r);for(let j=1;j<raw.length-1;j++)raw[j].r=(r[j-1]+2*r[j]+r[j+1])/4}
    let line=raw;
    if(!distant&&thick>.05){
      const curve=new T.CatmullRomCurve3(raw.map(o=>o.p),false,'centripetal'),L=curve.getLength(),n=Math.ceil(L/(branch?Math.max(.09,thick*.6):.055));
      line=Array.from({length:n+1},(_,j)=>{const f=j/n*(raw.length-1),k=Math.min(raw.length-2,Math.floor(f));return {p:curve.getPoint(j/n),r:raw[k].r+(raw[k+1].r-raw[k].r)*(f-k)}});
    }else line=raw.filter((_,j)=>j%(distant?2:thick<.02?3:2)===0||j===raw.length-1);
    const sides=distant?(branch?(thick>.12?7:4):15):!branch?(form.trunk>.3?52:form.trunk>.1?34:9):thick>.2?28:thick>.09?16:thick>.04?9:thick>.018?5:3;
    tube(out,line,{sides,form,trunk:!branch,burrs,rng,tone:rng.range(.94,1.06)});
  };
  chain(0,-1);
  return finish(out);
}
export function cutStump(distant){
  const rng=new RNG('cut olive'),out=blank(),form={twist:.8,flute:1.2,trunk:.55,hollow:[1,.5,.05,.8,.6]},n=distant?4:16;
  const line=Array.from({length:n+1},(_,j)=>({p:new V(.05*Math.sin(j),-.5+1.12*j/n,0),r:.52-.05*j/n}));
  tube(out,line,{sides:distant?9:48,form,trunk:true,rng,burrs:[[2,.3,.15,.08],[4,.4,.12,.07]],cut:true,tone:.96});
  return finish(out);
}
function join(a,b){
  const g=new T.BufferGeometry(),n=a.attributes.position.count;
  for(const k of ['position','normal','uv','color'])g.setAttribute(k,new T.Float32BufferAttribute([...a.attributes[k].array,...b.attributes[k].array],a.attributes[k].itemSize));
  g.setIndex([...a.index.array,...[...b.index.array].map(i=>i+n)]);return g;
}

const grown=new Map();
/** {wood,farWood,leaves,farLeaves,hillLeaves} in metres, foot of the trunk at y=0. */
export function orchardOlive(kind){
  if(grown.has(kind))return grown.get(kind);
  const form=oliveForms[kind],rng=new RNG('orchard olive/'+kind),frame=skeleton(form,rng);
  let list=shoots(frame,form,rng);
  const pick=n=>{const skip=Math.max(1,list.length/n);return Array.from({length:Math.min(n,Math.floor(list.length/skip))},(_,i)=>list[Math.floor(i*skip)])};
  const big=form.height>4,most=big?2700:480;list=pick(most);
  const shape={leaves:leaves(list,form,1,1),farLeaves:leaves(pick(big?330:90),form,big?1.75:1.7,1),hillLeaves:leaves(pick(big?62:14),form,big?3.3:2.6,1),
    wood:limbs(frame,form,new RNG('burrs/'+kind),false),farWood:limbs(frame,form,new RNG('burrs/'+kind),true),sprays:list.length};
  if(kind==='stump'){shape.wood=join(cutStump(false),shape.wood);shape.farWood=join(cutStump(true),shape.farWood)}
  for(const g of Object.values(shape))if(g.isBufferGeometry){g.computeBoundingBox();g.computeBoundingSphere()}
  grown.set(kind,shape);return shape;
}

let looks;
export function oliveLooks(){
  if(looks)return looks;
  const leaf=new T.MeshStandardMaterial({map:leafAtlas('orchard-olive'),alphaTest:.30,side:T.DoubleSide,roughness:.62});leaf.name='grove-silver-fol-0';declareFinish(leaf,{kind:'leaf',silver:true});leaf.color.setRGB(1.22,1.26,1.30);
  const {map=null,normalMap=null,roughnessMap=null}=typeof document==='undefined'?{}:getPbrSet('bark_brown_02'),bark=new T.MeshStandardMaterial({map,normalMap,roughnessMap,vertexColors:true,roughness:.95});
  bark.name='grove-silver-bark-0';declareFinish(bark,{kind:'bark'});bark.color.setRGB(1.5,1.5,1.46);bark.normalScale.setScalar(.8);
  return looks={leaf,bark};
}
