// Round Bath before the Dipylon, first system. Isolated inner lining in metres.
// Stroszeck, e-Forschungsberichte 2014/2 pp. 48–49, figs. 3–7.
// No datum transfer to the city. See docs/coordination/BATH29.md for the
// discrepancy between the printed bar, descriptive measurements and spot levels.
import {Group,Mesh,MeshStandardMaterial,BufferGeometry,Float32BufferAttribute,
  DoubleSide,CatmullRomCurve3,Vector3} from 'three';

export const bathDatum=41.52;
export const bathShafts=Object.freeze([
  {id:'Z18',x:0,z:0,floor:41.52},
  {id:'Z21',x:3.70,z:1.30,floor:41.67},
  {id:'Z19',x:2.40,z:2.65,floor:41.89}
].map(s=>Object.freeze({...s,depth:2.535,mouth:.81,base:1.45})));

const lip=.018,half=.375,tau=2*Math.PI;
const radial=(s,h)=>s.base/2+(s.mouth-s.base)/2*Math.max(0,h-lip)/(s.depth-lip);
const origin=s=>s.floor-bathDatum;
const point=(s,h,a)=>[s.x+radial(s,h)*Math.cos(a),origin(s)+h,s.z+radial(s,h)*Math.sin(a)];
const lerp=(a,b,t)=>a+(b-a)*t;
const profile=[[lip,half],[lip+.51,half],[lip+.795,.25],[lip+1.05,0]];
const inlet=[[1.77,.095],[1.94,.095],[2.02,0]];
const width=(p,h)=>{
  const i=p.findIndex(([y])=>y>=h);
  if(i<1)return h===p[0][0]?p[0][1]:0;
  const [a,b]=p[i-1],[c,d]=p[i];
  return lerp(b,d,(h-a)/(c-a));
};
function mesh(name,colour,draw){
  const data=[];
  const tri=(a,b,c)=>data.push(...a,...b,...c);
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
  draw(quad,tri);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(data,3));
  g.computeVertexNormals();
  const m=new Mesh(g,new MeshStandardMaterial({color:colour,roughness:.83,side:DoubleSide}));
  m.name=name;
  m.userData.surface='hydraulic mortar · inner face only';
  return m;
}
function port(s,a,p=profile){
  return {s,a,p,edge:(h,sign)=>a+sign*Math.asin(width(p,h)/radial(s,h))};
}
// Each open angular interval between successive ports forms one wall panel.
// The intervals vanish at the pointed crowns. The floor fans stop at the
// passage sill so the connecting meshes share its curved boundary.
function chamber(s,ports){
  const ordered=[...ports].sort((a,b)=>a.a-b.a);
  const levels=[...new Set([lip,s.depth,...ports.flatMap(p=>p.p.map(([h])=>h))])].sort((a,b)=>a-b);
  return mesh(s.id,0xceb38b,(quad,tri)=>{
    const centre=[s.x,origin(s),s.z];
    function fan(a,b,n){
      for(let j=0;j<n;j++)tri(centre,point(s,lip,lerp(a,b,j/n)),point(s,lip,lerp(a,b,(j+1)/n)));
    }
    for(const [i,p] of ordered.entries()){
      const q=ordered[(i+1)%ordered.length],turn=i===ordered.length-1?tau:0;
      const n=Math.ceil((q.a+turn-p.a)*18);
      const line=(h,t)=>point(s,h,lerp(p.edge(h,1),q.edge(h,-1)+turn,t));
      fan(p.edge(lip,1),q.edge(lip,-1)+turn,n);
      if(p.p===profile)fan(p.edge(lip,-1),p.edge(lip,1),12);
      else {
        const h=p.p[0][0],below=levels[levels.indexOf(h)-1];
        tri(point(s,below,p.a),point(s,h,p.edge(h,-1)),point(s,h,p.edge(h,1)));
      }
      for(let k=1;k<levels.length;k++){
        const lo=levels[k-1],hi=levels[k];
        for(let j=0;j<n;j++)quad(line(lo,j/n),line(lo,(j+1)/n),line(hi,(j+1)/n),line(hi,j/n));
      }
    }
  });
}
function portalRing(p,direction){
  const {s,edge}=p;
  const a=edge(lip,-direction),b=edge(lip,direction);
  const r=Array.from({length:13},(_,i)=>point(s,lip,lerp(a,b,i/12)));
  for(const i of [1,2,3,-2,-1]){
    const h=profile[Math.abs(i)][0];
    r.push(point(s,h,edge(h,direction*Math.sign(i))));
  }
  return r;
}
function link(from,to,knots){
  const curve=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)));
  // Stop each spline just inside the first free cross-section at either end.
  return mesh(from.s.id+'–'+to.s.id,0xb89975,quad=>{
    let previous=portalRing(from,1);
    function join(r){
      for(let i=0;i<r.length;i++){
        const j=(i+1)%r.length;
        quad(previous[i],previous[j],r[j],r[i]);
      }
      previous=r;
    }
    for(let i=0;i<=64;i++){
      const u=i/64,p=curve.getPointAt(u),v=curve.getTangentAt(u);
      const floor=lerp(origin(from.s),origin(to.s),.04+.92*u);
      const at=(w,h)=>[p.x-v.z*w,floor+h,p.z+v.x*w];
      const r=Array.from({length:13},(_,j)=>at((j-6)*half/6,lip+Math.min(.018,Math.abs(j-6)*.009)));
      for(const j of [1,2,3,-2,-1]){
        const [h,w]=profile[Math.abs(j)];
        r.push(at(w*Math.sign(j),h));
      }
      join(r);
    }
    join(portalRing(to,-1));
  });
}
export function buildRoundBathStudy(){
  const group=new Group();
  group.name='Round Bath · first water system';
  group.userData={id:'east-bath-cisterns',studyOnly:true,datum:bathDatum,
    phase:'Second half of fifth century BCE. End-of-century destruction date uncertain.',
    limits:'Illustrative local fit. No world placement, inferred supply stub, no hydraulic or access claim.',
    drawingPoint:{AGO2976:'Z21',DAI2014:'Z19'}};
  const [a,b,c]=bathShafts;
  const supply=port(a,-.75,inlet),start=port(a,.90),west=port(b,Math.PI+.06);
  const out=port(b,.635),back=port(c,.69);
  group.add(chamber(a,[supply,start]),chamber(b,[west,out]),chamber(c,[back]));
  group.add(link(start,west,[[.59,.74],[.92,1.01],[1.48,1.08],[2.24,1.21],[2.74,1.242]]));
  // Keep the inner shoulder clear by using a broad turn tangent to the legs.
  const arc=Array.from({length:11},(_,i)=>{
    const a=.635-Math.PI/2+i*(Math.PI+.055)/10;
    return [5.24+.96*Math.cos(a),3.625+.96*Math.sin(a)];
  });
  group.add(link(out,back,[[4.48,1.875],[5.14,2.36],...arc,[4.12,3.96],[3.16,3.28]]));
  group.add(mesh('Public feed · inferred cut end',0x779da0,quad=>{
    const p=[[-1,1.77],[1,1.77],[1,1.94],[1,2.02],[-1,1.94]].map(([j,h])=>point(a,h,supply.edge(h,j)));
    const end=p.map(([x,y,z])=>[x+Math.cos(supply.a)*1.2,y+.05,z+Math.sin(supply.a)*1.2]);
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length;
      quad(p[i],p[j],end[j],end[i]);
    }
  }));
  return group;
}
