// The level court at the foot of the great ramp, where the Panathenaic Way and
// the ring road arrive. Paved to a cut border, with a retaining wall on the
// downhill side. The court and its size are conjectural (D22).
import {BufferAttribute,Mesh,Vector3} from 'three';
import {MeshBuilder} from './geom.js';
import {mulberry32} from '../core/rng.js';
import {courtFrame,pavedCourt} from '../world/paved-court.js';
import {forecourt,forecourtOutline,rampPoint} from '../world/way-grading.js';

const lift=.13;
// MeshBuilder carries a stone's tone in `aux`. The marble shaders read it as a
// vertex colour, and want texture coordinates in metres.
export function tinted(g){
  const {position:p,normal:n,aux}=g.attributes,color=new Float32Array(p.count*3),uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    color.set([aux.getX(i),aux.getY(i),aux.getZ(i)],i*3);
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    const [a,b]=ay>ax&&ay>az?[p.getX(i),p.getZ(i)]:ax>az?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];
    uv.set([a*.35,b*.35],i*2);
  }
  g.setAttribute('color',new BufferAttribute(color,3));g.setAttribute('uv',new BufferAttribute(uv,2));g.deleteAttribute('aux');
  return g;
}
export function forecourtPlan(){
  const {v:[,d]}=forecourt,from=84.3;
  const [x,z]=rampPoint(0,from),[a,b]=rampPoint(1,from);
  // Drop the grid square to the ramp.
  return {...pavedCourt({frame:courtFrame(x,z,-Math.atan2(b-z,a-x)),outline:forecourtOutline(0,from),size:[1.5,1.2]}),from,to:d};
}
export function addForecourt(group,ground,material,obstacles){
  if(!ground(...rampPoint(0,87)))return;
  const m=new MeshBuilder(),rng=mulberry32(406022),plan=forecourtPlan(),level=forecourt.level+lift;
  group.updateMatrixWorld(true);
  const inverse=group.matrixWorld.clone().invert(),v=new Vector3();
  const at=([x,z],y)=>v.set(x,y,z).applyMatrix4(inverse).toArray();
  const slab=(pts,tone)=>{
    // A narrow joint between stones, and the sides carried into the bed.
    const cx=pts.reduce((s,p)=>s+p[0],0)/4,cz=pts.reduce((s,p)=>s+p[1],0)/4;
    const q=pts.map(([x,z])=>{const l=Math.hypot(x-cx,z-cz);return [x-(x-cx)/l*.008,z-(z-cz)/l*.008]});
    if((q[1][0]-q[0][0])*(q[3][1]-q[0][1])-(q[1][1]-q[0][1])*(q[3][0]-q[0][0])>0)q.reverse();
    const c=[tone,tone*(.975+.02*rng()),tone*(.93+.03*rng()),1],y=level+.006*(rng()-.5);
    m.quadP(...q.map(p=>at(p,y)),c);
    q.forEach((p,i)=>{const n=q[(i+1)%4];m.quadP(at(p,y-.5),at(n,y-.5),at(n,y),at(p,y),c.map((t,j)=>j<3?t*.8:t))});
  };
  // Bedding close under the joints.
  const bed=plan.outline.map(p=>at(p,level-.014));
  const up=(plan.outline[1][0]-plan.outline[0][0])*(plan.outline[3][1]-plan.outline[0][1])-(plan.outline[1][1]-plan.outline[0][1])*(plan.outline[3][0]-plan.outline[0][0])<0;
  m.quadP(...(up?bed:bed.reverse()),[.55,.52,.47,1]);
  for(const c of plan.field)slab(c.pts,.86+.12*rng());
  for(const k of plan.kerb)slab(k,.96+.05*rng());
  // Dressed blocks along the drop, with a coping at sitting height.
  const {u:[a,b],v:[,d]}=forecourt,n=Math.round((b-a-9)/1.4),from=a+9,w=.56,top=level+.52;
  const block=(u0,u1,v0,v1,y0,y1,tone)=>{
    const p=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(q=>rampPoint(...q)),c=[tone,tone*.98,tone*.93,1];
    m.quadP(...p.map(q=>at(q,y1)).reverse(),c);
    p.forEach((q,i)=>{const r=p[(i+1)%4];m.quadP(at(r,y0),at(q,y0),at(q,y1),at(r,y1),c)});
  };
  for(let i=0;i<n;i++){
    const u0=from+(b-from)*i/n,u1=from+(b-from)*(i+1)/n;
    const foot=Math.min(ground(...rampPoint(u0,d+3)),ground(...rampPoint(u1,d+3)))-.6;
    for(let y=top-.14,k=0;y>foot;y-=.48,k++){
      const s=k%2?.5*(u1-u0):0;
      block(Math.min(b,u0+s)+.004,Math.min(b,u1+s)-.004,d+.02,d+.02+w+.012*rng(),y-.474,y,.82+.13*rng());
    }
    block(u0+.004,u1-.004,d-.05,d+w+.09,top-.14,top,.95+.06*rng());
  }
  const mesh=new Mesh(tinted(m.geometry()),material);
  mesh.name='monument:approach-forecourt';
  Object.assign(mesh.userData,{walkable:true,noMerge:true,conjectural:true});
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  const [cx,cz]=rampPoint((from+b)/2,d+w/2),[ex,ez]=rampPoint(b,d+w/2);
  obstacles.push({cx,cz,halfW:(b-from)/2,halfD:w/2+.08,rotY:-Math.atan2(ez-cz,ex-cx),
    minY:forecourt.level-6,maxY:top,tag:'propylaea:forecourt-wall'});
}
