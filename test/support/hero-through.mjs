// How far his thighs stand out through the skirt, millimetres. A point of the skin is through if no cloth lies outside it
// along its own slope, and some lies inside it. What the page draws of him under cloth is 13 mm slimmer (hero-skin.js), and
// the last two and a half centimetres before the hem do not count: there a knee may look out.
import * as T from 'three';
const D=.05,cellOf=v=>Math.floor(v/D),key=(a,b,c)=>a*73856093^b*19349663^c*83492791,IN=.013;
export function through(body){
  const B=body.parts.body,G=B.geometry,rest=G.userData.rest,J=G.attributes.skinIndex.array,W=G.attributes.skinWeight.array,names=B.skeleton.bones.map(b=>b.name),use=[],seen=new Set();
  for(let i=0;i<rest.length/3;i++){
    const [x,y,z]=rest.subarray(3*i,3*i+3);if(y<.46||y>.92||Math.abs(x)>.24)continue;let w=0;for(let c=0;c<4;c++)if(/Thigh|knee|hip|Calf/.test(names[J[4*i+c]]))w+=W[4*i+c]/255;
    const k=[x,y,z].map(v=>Math.floor(v/.018)).join();if(w>=.5&&!seen.has(k)){seen.add(k);use.push(i)}
  }
  const nrm=G.attributes.normal,v=new T.Vector3(),n=new T.Vector3(),o=new T.Vector3(),e=new T.Vector3(),m=new T.Matrix4(),ray=new T.Ray(),[a,b,c,hit]=[0,1,2,3].map(()=>new T.Vector3());
  const look=()=>{look.count=0;look.spot=null;
    body.pose.write();body.root.updateMatrixWorld(true);B.skeleton.update();const inv=body.root.matrixWorld.clone().invert(),C=body.parts.chiton,p=C.userData.points(),ix=C.geometry.index,g=C.geometry.groups[0],thread=C.geometry.attributes.aThread,cells=new Map(),tri=[];
    for(let i=g.start;i<g.start+g.count;i+=3){
      const q=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];if(p[3*q[0]+1]>1.02)continue;const t=tri.push(q)-1,lo=[0,1,2].map(k=>cellOf(Math.min(...q.map(j=>p[3*j+k])))),hi=[0,1,2].map(k=>cellOf(Math.max(...q.map(j=>p[3*j+k]))));
      for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const k=key(x,y,z);cells.has(k)?cells.get(k).push(t):cells.set(k,[t])}
    }
    let which=0;const cast=(from,to,far)=>{
      let best=9;const done=new Set();ray.set(from,to);
      for(let r=0;r<far&&best>r-.03;r+=.02)for(const t of cells.get(key(cellOf(from.x+to.x*r),cellOf(from.y+to.y*r),cellOf(from.z+to.z*r)))??[]){if(done.has(t))continue;done.add(t);const q=tri[t];if(ray.intersectTriangle(a.fromArray(p,3*q[0]),b.fromArray(p,3*q[1]),c.fromArray(p,3*q[2]),false,hit)){const l=hit.distanceTo(from);if(l<best){best=l;which=q[0]}}}
      return best<far?best:9};
    let deep=0;for(const i of use){
      B.getVertexPosition(i,v).applyMatrix4(B.matrixWorld).applyMatrix4(inv);n.fromBufferAttribute(nrm,i);o.set(0,0,0);
      for(let k=0;k<4;k++){const w=W[4*i+k]/255,j=J[4*i+k];if(w)o.addScaledVector(e.copy(n).transformDirection(m.multiplyMatrices(B.skeleton.bones[j].matrixWorld,B.skeleton.boneInverses[j])),w)}
      const u=Math.max(0,Math.min(1,(rest[3*i+1]-.6)/.1));o.normalize();v.addScaledVector(o,-IN*u*u*(3-2*u));if(cast(v,o,.40)<9)continue;
      const back=cast(v,e.copy(o).negate(),.035);if(back<9&&thread.getW(which)>800){look.count++;if(back>deep){deep=back;look.spot={rest:[...rest.subarray(3*i,3*i+3)],at:v.clone(),n:o.clone(),count:0}}}
    }
    if(look.spot)look.spot.count=look.count;return 1000*deep};return look;
}
