// Grown trees and shrubs. The wood grows step by step toward scattered points
// in the crown (space colonisation, Runions, Lane and Prusinkiewicz 2007), so
// limbs fork, thin and reach the light as real ones do. Limb girth sums from
// the twigs down. Painted sprays from leaf-atlas.js hang on every thin twig.
//
// `growTree(kind)` returns the parts that spawnPhotogramSpecies places: a leaf
// mesh and a wood mesh, each with `far`, the shape for the distant tier.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {treeForms} from './tree-forms.js';
import {leafAtlas} from './leaf-atlas.js';
import {grows} from './year.js';

const V=T.Vector3,TAU=Math.PI*2,up=new V(0,1,0);

export function skeleton(form,rng){
  const nodes=[],add=(p,parent)=>{nodes.push({p,parent,kids:[],r:0});if(parent>=0)nodes[parent].kids.push(nodes.length-1);return nodes.length-1};
  const {masses,step,fork,stems=1,lean=0}=form;
  // Points gather toward the outside of each mass, where the light is.
  const targets=[],volume=masses.map(m=>m[3]*m[4]*m[5]),total=volume.reduce((a,b)=>a+b);
  const count=form.points??(form.height>8?1250:760);
  masses.forEach((m,k)=>{
    for(let i=0,n=Math.round(count*volume[k]/total);i<n;i++){
      const d=new V(...rng.sphere()).normalize().multiplyScalar(Math.pow(rng.random(),.30));
      targets.push(new V(m[0]+d.x*m[3],m[1]+d.y*m[4],m[2]+d.z*m[5]));
    }
  });
  add(new V(0,-.95,0),-1);
  const collar=add(new V(0,.02,0),0);
  const heads=[];
  for(let s=0;s<stems;s++){
    let at=collar;
    const a=s*TAU/stems+rng.range(-.4,.4),spread=stems>1?.34:0,bow=rng.range(-1,1);
    const n=Math.max(2,Math.round(fork/step*(stems>1?2.6:1)));
    const rise=stems>1?fork*2.6/n:(fork-.02)/n;
    for(let i=1;i<=n;i++){
      const p=nodes[at].p.clone();
      p.y+=rise;
      p.x+=Math.cos(a)*spread*rise*(1.35-i/n)+lean*rise*Math.sin(i/n*2.6+bow)+rng.range(-.025,.025)*rise*2;
      p.z+=Math.sin(a)*spread*rise*(1.35-i/n)+lean*rise*Math.cos(i/n*2.1+bow)+rng.range(-.025,.025)*rise*2;
      at=add(p,at);
    }
    heads.push(at);
  }
  const first=nodes.length-1,near=new Int32Array(targets.length).fill(-1),far=new Float64Array(targets.length).fill(Infinity);
  const look=i=>{for(let k=0;k<targets.length;k++)if(targets[k]){const d=targets[k].distanceToSquared(nodes[i].p);if(d<far[k]){far[k]=d;near[k]=i}}};
  for(let i=stems>1?collar+1:Math.max(1,first-2);i<nodes.length;i++)look(i);
  const reach=step*1.25,pull=new Map(),dir=new V();
  for(let round=0;round<90&&nodes.length<2600;round++){
    pull.clear();
    for(let k=0;k<targets.length;k++)if(targets[k]){
      const n=near[k];if(!pull.has(n))pull.set(n,new V());
      pull.get(n).add(dir.copy(targets[k]).sub(nodes[n].p).normalize());
    }
    if(!pull.size)break;
    let grew=false;
    for(const [n,d] of pull){
      const node=nodes[n];
      if(node.kids.length>3)continue;
      d.normalize();
      const back=node.parent>=0?dir.copy(node.p).sub(nodes[node.parent].p).normalize():up;
      d.addScaledVector(back,.55);d.y+=(form.rise??.05)-(form.droop??0);
      d.x+=rng.range(-.16,.16);d.y+=rng.range(-.12,.12);d.z+=rng.range(-.16,.16);
      const p=node.p.clone().addScaledVector(d.normalize(),step);
      if(node.kids.some(k=>nodes[k].p.distanceTo(p)<step*.35))continue;
      look(add(p,n));grew=true;
    }
    for(let k=0;k<targets.length;k++)if(targets[k]&&far[k]<reach*reach)targets[k]=null;
    if(!grew)break;
  }
  const e=2.25,tip=form.tip??.011;
  for(let i=nodes.length-1;i>=0;i--){
    const n=nodes[i];n.r=n.kids.length?Math.pow(n.kids.reduce((s,k)=>s+Math.pow(nodes[k].r,e),0),1/e):tip;
  }
  // Twigs keep their girth while the base is brought to the known trunk.
  const base=nodes[collar].r,power=Math.log(form.trunk/tip)/Math.log(Math.max(1.5,base/tip));
  for(const n of nodes)n.r=tip*Math.pow(n.r/tip,power);
  return {nodes,collar};
}

function wood({nodes,collar},form,distant){
  const pos=[],nor=[],uv=[],index=[];
  // Below the collar the roots keep spreading, so that on a slope the downhill
  // side runs out into the earth instead of ending like a sawn post.
  const flare=(y,a)=>y>.9?1:1+(.75*Math.pow(Math.min(1,(.9-y)/.9),2)+(y<0?1.5*Math.min(1,-y/.7):0))*(1+.34*Math.cos(5*a+1)+.2*Math.cos(3*a));
  const least=distant?form.trunk*(form.height<3?2:form.height<6?.36:.24):0;
  const chain=(start,from)=>{
    const line=from>=0?[from]:[];let i=start;
    for(;;){
      line.push(i);const {kids}=nodes[i];if(!kids.length)break;
      const main=kids.reduce((a,b)=>nodes[a].r>=nodes[b].r?a:b);
      for(const k of kids)if(k!==main&&nodes[k].r>=least)chain(k,i);
      if(nodes[main].r<least&&line.length>8)break;
      i=main;
    }
    if(line.length<2)return;
    const branch=from>=0,thick=nodes[start].r;
    let pts=line.map((k,j)=>({p:nodes[k].p,r:branch&&!j?Math.min(nodes[k].r*.92,thick*1.25):nodes[k].r}));
    if(!branch&&!distant&&pts.length>1)pts.splice(1,0,...[.62,.30].map(t=>({p:pts[0].p.clone().multiplyScalar(t).addScaledVector(pts[1].p,1-t),r:pts[1].r})));
    // Straight thin runs need few rings.
    const keep=distant?3:thick<.035?3:thick<.09?2:1;
    pts=pts.filter((_,j)=>j%keep===0||j===pts.length-1||(!branch&&j<(distant?3:5)));
    const sides=distant?(thick>.12?5:3):thick>.16?11:thick>.07?7:thick>.03?5:3;
    const around=form.bark==='plane'?Math.max(.5,Math.round(thick*TAU)/2):Math.max(1,Math.round(thick*TAU/1.1));
    const firstV=pos.length/3;let run=0,u=new V(1,0,0),v=new V();
    pts.forEach(({p,r},j)=>{
      const t=(pts[j+1]??pts[j]).p.clone().sub((pts[j-1]??pts[j]).p).normalize();
      if(j)run+=p.distanceTo(pts[j-1].p);
      u.addScaledVector(t,-u.dot(t));if(u.lengthSq()<1e-4)u.set(0,0,1).addScaledVector(t,-t.z);u.normalize();v.crossVectors(t,u);
      const end=j===pts.length-1&&r<.03?.25:1;
      for(let s=0;s<=sides;s++){
        const a=s/sides*TAU,q=!branch?flare(p.y,a):1,x=Math.cos(a),z=Math.sin(a);
        const lump=distant||thick<.12?1:1+.045*Math.sin(3*a+p.y*1.7)+.03*Math.sin(5*a-p.y*2.6);
        const nx=u.x*x+v.x*z,ny=u.y*x+v.y*z,nz=u.z*x+v.z*z,R=r*q*end*lump;
        pos.push(p.x+nx*R,p.y+ny*R,p.z+nz*R);
        const f=!branch&&p.y<.9?.35*Math.max(0,.9-p.y):0,l=Math.hypot(nx,ny+f,nz);
        nor.push(nx/l,(ny+f)/l,nz/l);
        uv.push(s/sides*around,run/(form.bark==='plane'?3.2:1.15));
        if(j&&s){const b=firstV+j*(sides+1)+s,c=b-sides-1;index.push(c-1,c,b-1,c,b,b-1)}
      }
    });
  };
  chain(0,-1);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  // u × v follows the twig, so check one face and turn all if they look inwards.
  const [a,b,c]=[0,1,2].map(k=>new V().fromArray(pos,3*index[k])),n=new V().fromArray(nor,3*index[0]);
  if(b.sub(a).cross(c.sub(a)).dot(n)<0)for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];
  g.setIndex(index);
  return g;
}

/**
 * How far a kind turns its blades to the light: 1 lays them like roof tiles, up
 * and a little outward, 0 leaves them as the shoot grew. Broad leaves lie flat,
 * the leathery leaves of an olive stand steeper and pine needles brush upward.
 */
export const lay=form=>form.lay??({palm:.95,ovate:.88,needle:.45}[form.spray?.form]??.68);

export function shoots({nodes},form,rng){
  const flat=lay(form);
  const list=[],{masses}=form,out=new V();
  const limit=form.leafy??.024;
  for(let i=2;i<nodes.length;i++){
    const n=nodes[i];
    // Shade kills the inner sprays; the light reaches the outer ones.
    if(n.r>limit||n.p.y<Math.min(...masses.map(m=>m[1]-m[4]))-.3)continue;
    const dir=n.p.clone().sub(nodes[n.parent].p).normalize(),tip=!n.kids.length;
    for(let k=0,m=tip?3:rng.chance(.8)?1:2;k<m;k++){
      let depth=9,mass=masses[0];
      for(const q of masses){const d=Math.hypot((n.p.x-q[0])/q[3],(n.p.y-q[1])/q[4],(n.p.z-q[2])/q[5]);if(d<depth){depth=d;mass=q}}
      out.set((n.p.x-mass[0])/mass[3],(n.p.y-mass[1])/mass[4],(n.p.z-mass[2])/mass[5]);
      if(out.lengthSq()<.02)out.set(0,1,0);
      out.normalize();
      const axis=dir.clone().multiplyScalar(tip?.8:.35).addScaledVector(out,.7);
      axis.x+=rng.range(-.75,.75);axis.y=axis.y*(1-.38*flat)+rng.range(-.5,.5)*(1-.55*flat)+(form.up??.12)-2.2*(form.droop??0);axis.z+=rng.range(-.75,.75);
      list.push({p:n.p,axis:axis.normalize(),out:out.clone(),depth,size:form.card*rng.range(.74,1.2),roll:rng.range(0,TAU),cell:rng.int(0,3),tone:rng.range(.86,1.1),hue:rng.random()});
    }
  }
  return list;
}

export function leaves(list,form,scale=1,cols=2,rows=1){
  const pos=[],nor=[],uv=[],can=[],index=[],side=new V(),face=new V(),sky=new V(),p=new V(),n=new V(),
    // The few large sprays of a distant tree must also fill its outline from the side.
    flat=lay(form)*(scale>1?.72:1),lean=scale>1?1:.74;
  const low=Math.min(...form.masses.map(m=>m[1]-m[4])),high=Math.max(...form.masses.map(m=>m[1]+m[4]));
  for(const s of list){
    const size=s.size*scale,k=pos.length/3,{axis}=s;
    // Leaves lie in tilted layers with their faces to the sky and the open
    // side of the crown, shingled over one another. Under the crown they still
    // look up, so from the ground one sees their undersides.
    face.set(Math.cos(s.roll),Math.sin(s.roll*1.7)*.6,Math.sin(s.roll)).multiplyScalar(.62).addScaledVector(s.out,.85);face.y+=.42;
    sky.set(s.out.x*lean+Math.cos(s.roll)*.30,1,s.out.z*lean+Math.sin(s.roll)*.30);
    face.multiplyScalar(1-flat).addScaledVector(sky,flat);
    side.crossVectors(axis,face);if(side.lengthSq()<1e-3)side.set(axis.z,0,-axis.x);side.normalize();
    face.crossVectors(side,axis).normalize();
    const light=Math.min(1,Math.max(0,(s.depth-.42)/.62)),rise=(s.p.y-low)/(high-low);
    const shade=Math.min(1,.27+.55*light*light+.24*rise);
    for(let j=0;j<=rows;j++)for(let e=0;e<=cols;e++){
      const t=j/rows,u=e/cols,w=(u-.5)*size,ridge=cols===2&&e===1?.16*size:0;
      // The spray bows under its own leaves.
      p.copy(s.p).addScaledVector(axis,(t-.04-.5*(1-1/scale))*size).addScaledVector(side,w).addScaledVector(face,ridge-.16*t*t*size);
      p.y-=.10*t*t*size;
      pos.push(p.x,p.y,p.z);
      n.copy(s.out).multiplyScalar(1.15-.35*flat).addScaledVector(face,.55+.40*flat).addScaledVector(side,(u-.5)*.9).addScaledVector(axis,(t-.3)*.5);n.y+=.12;n.normalize();
      nor.push(n.x,n.y,n.z);
      uv.push(((s.cell%2)+.008+u*.984)/2,((s.cell>>1)+.992-t*.984)/2);
      can.push(shade,s.tone,s.hue);
      if(j&&e){const a=k+(cols+1)*j+e;index.push(a-cols-2,a-cols-1,a-1,a-cols-1,a,a-1)}
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['aCanopy',can,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(index);
  return g;
}

const grown=new Map();
/** Shape of one specimen: near and far wood and leaves, in metres at scale 1. */
export function treeShape(kind){
  if(grown.has(kind))return grown.get(kind);
  const form=treeForms[kind],rng=new RNG('grown-tree/'+kind),frame=skeleton(form,rng),list=shoots(frame,form,rng);
  // Few large sprays stand in for many small ones, taken evenly through the crown.
  const want=form.height<3?20:form.height<6?54:form.spray?.form==='needle'?150:96,skip=Math.max(1,list.length/want);
  const few=[];for(let i=0;i<want&&i*skip<list.length;i++)few.push(list[Math.floor(i*skip)]);
  const shape={leaves:leaves(list,form),farLeaves:leaves(few,form,Math.min(form.height<3?2.2:2.5,Math.sqrt(skip)*.66),1),
    wood:wood(frame,form,false),farWood:wood(frame,form,true),sprays:list.length};
  for(const g of [shape.leaves,shape.farLeaves,shape.wood,shape.farWood]){g.computeBoundingBox();g.computeBoundingSphere()}
  grown.set(kind,shape);
  return shape;
}

/** Two meshes in the form the grove planter expects from a tree model. */
export function growTree(kind,bark){
  const s=treeShape(kind),map=leafAtlas(kind);
  const crown=new T.Mesh(s.leaves,grows(new T.MeshStandardMaterial({map,side:T.DoubleSide}),kind));
  crown.name=crown.material.name='leaf spray '+kind;crown.far=s.farLeaves;crown.farMap={map:treeForms[kind].spray?.form==='needle'?leafAtlas(kind,1024,true):map,userData:{species:kind}};
  const stem=new T.Mesh(s.wood,new T.MeshStandardMaterial({...bark}));
  stem.name=stem.material.name='wood '+kind;stem.far=s.farWood;
  return [crown,stem];
}
