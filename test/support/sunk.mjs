// How many points of a gown lie inside its wearer: cloth through which an arm has passed.
import {readFileSync} from 'node:fs';
import {sexOf,person,reader,T} from './folk-rig.mjs';
import {parseCloth,restOf} from '../../src/living/cloth.js';

const half=T.DataUtils.fromHalfFloat,C=.04,key=(x,y,z)=>(Math.floor(x/C)+500)*1e6+(Math.floor(y/C)+500)*1e3+Math.floor(z/C)+500;
const bodies={};
async function bodyOf(sex){
  const S=await sexOf(sex),P=[],N=[],BI=[],BW=[],v=new T.Vector3();S.rig.relax();
  S.rig.scene.traverse(m=>{if(!m.isSkinnedMesh)return;
    const g=m.geometry,s=m.skeleton,at=s.bones.map(b=>S.rig.index[b.name.replace('Bip01_','')]??0),M=s.bones.map((b,i)=>new T.Matrix4().multiplyMatrices(b.matrixWorld,s.boneInverses[i]).multiply(m.bindMatrix)),{skinWeight:sw,skinIndex:si}=g.attributes;
    for(let i=0;i<g.attributes.position.count;i++){const p=[0,0,0],n=[0,0,0];let sum=0;for(let k=0;k<4;k++)sum+=sw.getComponent(i,k);
      for(let k=0;k<4;k++){const w=sw.getComponent(i,k)/(sum||1),b=si.getComponent(i,k);BI.push(at[b]);BW.push(w);if(!w)continue;
        v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(M[b]);p[0]+=w*v.x;p[1]+=w*v.y;p[2]+=w*v.z;v.fromBufferAttribute(g.attributes.normal,i).transformDirection(M[b]);n[0]+=w*v.x;n[1]+=w*v.y;n[2]+=w*v.z}
      P.push(...p);N.push(...n)}});
  const n=P.length/3,arm=Uint8Array.from({length:n},(_,i)=>{let w=0;for(let k=0;k<4;k++)if((sex==='men'?/^L_(UpperArm|Forearm|Hand|Finger)/:/UpperArm|Forearm|Hand|Finger/).test(S.rig.names[BI[4*i+k]]))w+=BW[4*i+k];return w>.6});
  return {S,P,N,BI,BW,n,arm,read:reader(S)};
}
const turned=(o,P,n,at,W,move)=>{const out=new Float32Array(3*n);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const w=W[4*i+k];if(!w)continue;const a=12*at[4*i+k];for(let c=0;c<3;c++)out[3*i+c]+=w*(o[a+4*c]*P[3*i]+o[a+4*c+1]*P[3*i+1]+o[a+4*c+2]*P[3*i+2]+move*o[a+4*c+3])}return out};
const gowns={};
async function worn(name,act,sex){
  const B=bodies[sex]??=await bodyOf(sex),d=gowns[name]??=await (async()=>{const b=readFileSync(new URL(`../../assets/dress/${name}.cloth`,import.meta.url)),d=await parseCloth(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),at=d.bones.map(n=>B.S.rig.index[n]);return {...d,at:Array.from(d.joints,j=>at[j]),share:Float32Array.from(d.weights,w=>w/255)}})();
  const r=restOf(d,act),q=Float32Array.from(d.position);if(r)for(let v=0;v<d.vertices;v++)for(let c=0;c<3;c++)q[3*v+c]+=half(d.moment.position[4*((r-1)*d.rows*1024+v)+c]);
  return {B,d,q};
}
/** Points above the thighs more than 8 mm deep in an arm, the most at three moments of the gesture. Of a man in a mantle the left arm, which is the one under it.
 * from: only the cloth from there on along its length; what was thrown over last, and is seen, begins at 1.4. */
export async function sunk(name,act,sex='women',twist=0,from=0){
  const {B,d,q}=await worn(name,act,sex);
  let most=0;
  for(const u of [.1,.4,.7]){
    B.read.solve(person(sex==='men'?{sex,dress:name}:{sex},{act,was:act,time:u*B.S.clips[act].seconds,walk:0,planted:false,twist}));const o=B.read.out,cloth=turned(o,q,d.vertices,d.at,d.share,1),skin=turned(o,B.P,B.n,B.BI,B.BW,1),out=turned(o,B.N,B.n,B.BI,B.BW,0),grid=new Map();
    for(let i=0;i<B.n;i++){const k=key(skin[3*i],skin[3*i+1],skin[3*i+2]);(grid.get(k)??grid.set(k,[]).get(k)).push(i)}
    let deep=0;
    for(let v=0;v<d.vertices;v++){const [x,y,z]=[cloth[3*v],cloth[3*v+1],cloth[3*v+2]];if(y<.75||d.uv[2*v]<from)continue;let best=1e9,n=-1;
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)for(const i of grid.get(key(x+a*C,y+b*C,z+c*C))??[]){const e=(skin[3*i]-x)**2+(skin[3*i+1]-y)**2+(skin[3*i+2]-z)**2;if(e<best){best=e;n=i}}
      if(n<0||!B.arm[n])continue;const l=Math.hypot(out[3*n],out[3*n+1],out[3*n+2])||1;
      if(((x-skin[3*n])*out[3*n]+(y-skin[3*n+1])*out[3*n+1]+(z-skin[3*n+2])*out[3*n+2])/l<-.008)deep++}
    most=Math.max(most,deep);
  }
  return most;
}
/** A mantle lies double on the left shoulder. Of the looks at that shoulder from above and from the left, the share that meet the round below before the one thrown over it. */
export async function crossed(act){
  const {B,d,q}=await worn('himation',act,'men');B.read.solve(person({sex:'men',dress:'himation'},{act,was:act,time:.4*B.S.clips[act].seconds,walk:0,planted:false}));
  const P=turned(B.read.out,q,d.vertices,d.at,d.share,1),c=B.read.joint('L_UpperArm'),at=v=>new T.Vector3(P[3*v],P[3*v+1],P[3*v+2]),near=[],t=d.lists[0],ray=new T.Ray(),hit=new T.Vector3();
  for(let i=0;i<t.length;i+=3)if(Math.hypot(P[3*t[i]]-c[0],P[3*t[i]+1]-c[1],P[3*t[i]+2]-c[2])<.24)near.push([at(t[i]),at(t[i+1]),at(t[i+2]),d.uv[2*t[i]]<1.4]);
  let all=0,wrong=0;
  for(let e=.35;e<1.55;e+=.1)for(let a=-1.2;a<1.25;a+=.12){
    const u=new T.Vector3(Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a));ray.origin.set(...c).addScaledVector(u,.4);ray.direction.copy(u).negate();
    const first=[1e9,1e9];for(const [x,y,z,low] of near)if(ray.intersectTriangle(x,y,z,false,hit))first[+low]=Math.min(first[+low],hit.distanceTo(ray.origin));
    if(Math.abs(first[0]-first[1])<.03){all++;if(first[1]<first[0])wrong++}
  }
  return all?wrong/all:0;
}
