// How much of his back has no wool over it: for every test that asks whether a tunic covers him.
import {T} from './hero-rig.mjs';
const SUNK=.004,OUT=.25;
/** One point for each square of 14 mm of the skin that a tunic covers from behind: the back between the armholes, nape and blades, and the shoulders down to where the shortest sleeve ends. */
export const skin=body=>{const g=body.parts.body.geometry,rest=g.userData.rest,cells=new Set(),out=[];for(let i=0;i<rest.length/3;i++){const [x,y,z]=[Math.abs(rest[3*i]),rest[3*i+1],rest[3*i+2]];
  if(!(z<0&&x<.115&&y>1.12&&y<1.47||z<.02&&x>=.05&&x<.22&&y>1.37&&y<1.47))continue;const k=[0,1,2].map(k=>Math.floor(rest[3*i+k]/.014)).join();if(!cells.has(k)){cells.add(k);out.push(i)}}return out};
/**
 * The share of it that has no wool over it: from just under the skin outwards, for the picture draws wool that sank in by a few millimetres.
 * before: a set of the triangles of a panel. Then only that skin counts which has come out before the panel: nothing over it, and the panel behind it, through a thigh and not farther.
 */
export function bare(body,use,tris,sunk=SUNK,before=null){
  body.pose.write();body.root.updateMatrixWorld(true);const B=body.parts.body,C=body.parts.chiton,M=body.root.matrixWorld.clone().invert().multiply(B.matrixWorld),memo=[],at=i=>memo[i]??=C.getVertexPosition(i,new T.Vector3());B.skeleton.update();
  const F=.04,cell=new Map(),key=(x,y,z)=>((Math.floor(x/F)+99)*200+Math.floor(y/F)+20)*200+Math.floor(z/F)+99,lo=new T.Vector3(),hi=new T.Vector3();
  for(const t of tris){const p=t.map(at);p.t=t;lo.copy(p[0]).min(p[1]).min(p[2]);hi.copy(p[0]).max(p[1]).max(p[2]);for(let x=Math.floor(lo.x/F);x<=Math.floor(hi.x/F);x++)for(let y=Math.floor(lo.y/F);y<=Math.floor(hi.y/F);y++)for(let z=Math.floor(lo.z/F);z<=Math.floor(hi.z/F);z++){const k=((x+99)*200+y+20)*200+z+99;let l=cell.get(k);if(!l)cell.set(k,l=[]);l.push(p)}}
  const g=B.geometry,N=g.attributes.normal,I=g.attributes.skinIndex,G=g.attributes.skinWeight,v=new T.Vector3(),n=new T.Vector3(),e=new T.Vector3(),q=new T.Vector3(),m=new T.Matrix4(),ray=new T.Ray(),hit=new T.Vector3();let bad=0;const where=[];
  for(const i of use){
    B.getVertexPosition(i,v).applyMatrix4(M);n.set(0,0,0);const own=new T.Vector3().fromBufferAttribute(N,i);for(let c=0;c<4;c++){const w=G.getComponent(i,c);if(w){m.multiplyMatrices(B.skeleton.bones[I.getComponent(i,c)].matrixWorld,B.skeleton.boneInverses[I.getComponent(i,c)]);e.copy(own).transformDirection(m);n.addScaledVector(e,w)}}n.transformDirection(new T.Matrix4().copy(body.root.matrixWorld).invert());
    const meets=(from,way,far,of)=>{ray.set(from,way);for(let d=0;d<far;d+=F/2){ray.at(d,q);for(let X=-1;X<2;X++)for(let Y=-1;Y<2;Y++)for(let Z=-1;Z<2;Z++)for(const p of cell.get(key(q.x+X*F/2,q.y+Y*F/2,q.z+Z*F/2))??[])if((!of||of.has(p.t))&&ray.intersectTriangle(...p,false,hit)&&hit.distanceTo(from)<far)return true}return false};
    const over=meets(v.clone().addScaledVector(n,-sunk),n.clone(),sunk+OUT)||before&&!meets(v.clone().addScaledVector(n,-sunk),n.clone().negate(),.30,before);
    if(!over){bad++;where.push(i)}
  }
  return {share:bad/use.length,where};
}
/** The triangles of his tunic above the skirt. */
export const wool=body=>{const C=body.parts.chiton,ci=C.geometry.index,cp=C.geometry.attributes.position,tris=[];for(let i=0;i<ci.count;i+=3){const t=[ci.getX(i),ci.getX(i+1),ci.getX(i+2)];if(cp.getY(t[0])>1)tris.push(t)}return tris};
/** One point for each square of 20 mm of the front of both thighs, where it looks forward and not at the other leg, from under the belt to the kneecap, or as far as this tunic reaches. */
export const thighs=body=>{const cloth=body.parts.chiton.geometry.attributes.position;let hem=9;for(let i=0;i<cloth.count;i++)hem=Math.min(hem,cloth.getY(i));const low=Math.max(.52,hem+.03),g=body.parts.body.geometry,rest=g.userData.rest,N=g.attributes.normal,cells=new Set(),out=[];for(let i=0;i<rest.length/3;i++){const x=Math.abs(rest[3*i]),y=rest[3*i+1];
  if(y<low||y>.86||x<.03||x>.20||rest[3*i+2]<0||N.getZ(i)<.60||N.getX(i)*rest[3*i]<-.2*x)continue;const k=[0,1,2].map(k=>Math.floor(rest[3*i+k]/.020)).join();if(!cells.has(k)){cells.add(k);out.push(i)}}return out};
/** All triangles of the tunic, and those of the front of its skirt. */
export const skirt=body=>{const C=body.parts.chiton,ci=C.geometry.index,cp=C.geometry.attributes.position,all=[],front=new Set();for(let i=0;i<ci.count;i+=3){const t=[ci.getX(i),ci.getX(i+1),ci.getX(i+2)];all.push(t);if(cp.getY(t[0])<1.0&&cp.getZ(t[0])>.03)front.add(t)}return {all,front}};
