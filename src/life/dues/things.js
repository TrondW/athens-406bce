// What stands beside the person while something is due, and how it looks when
// it was paid or not: one small mesh, made when he comes near. Not solid.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const paint=(g,col,i=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new Float32Array(n*3),c=new T.Color(col).multiplyScalar(.86+.26*grain(i,17));for(let j=0;j<n;j++)k.set([c.r,c.g,c.b],j*3);g.setAttribute('color',new T.BufferAttribute(k,3));return g};
const box=(w,h,d,x,y,z,col,i=0,ry=0)=>paint(new T.BoxGeometry(w,h,d).rotateY(ry).translate(x,y,z),col,i);
const turned=(pts,x,y,z,col,i=0)=>paint(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),20).translate(x,y,z),col,i);
const ball=(r,x,y,z,col,i=0,sy=1)=>paint(new T.SphereGeometry(r,14,10).scale(1,sy,1).translate(x,y,z),col,i);
const clay=0xb0623a,wood=0x7d5a3a,straw=0xc9ab5c,mud=0x9a7a54;
const logs=rows=>{const p=[];for(let r=0;r<rows;r++)for(let i=0;i<7-(r%2);i++){const k=i+r*7,R=.062+.022*grain(k);p.push(paint(new T.CylinderGeometry(R,R*1.08,1.05+.12*grain(k,3),9).rotateX(Math.PI/2).translate(-.5+i*.155+(r%2)*.078,.07+r*.128,(grain(k,5)-.5)*.08),k%4?wood:0x94714a,k))}return p};
const jug=[[0,0],[.075,0],[.08,.012],[.125,.09],[.118,.15],[.06,.20],[.05,.225],[.068,.255],[.055,.25],[0,.21]],basket=[[0,.01],[.20,0],[.26,.17],[.275,.18],[.25,.17],[.19,.03],[0,.03]],bench=()=>[box(1.1,.05,.42,0,.60,0,wood,2),...[[-.46,-.14],[.46,-.14],[-.46,.14],[.46,.14]].map(([x,z],i)=>box(.055,.58,.055,x,.29,z,wood,i))];
const sack=(x,z,col,i)=>[ball(.24,x,.25,z,col,i,1.12),ball(.09,x,.54,z,col,i+3,.7)];
const bricks=n=>{const p=[];for(let k=0;k<n;k++){const r=Math.floor(k/4),i=k%4;p.push(box(.43,.095,.42,-.7+i*.46+(r%2)*.10,.05+r*.105,(grain(k,2)-.5)*.03,mud,k))}return p};
const heap=(R,H)=>{const p=[];for(let i=0;i<90;i++){const r=Math.sqrt(grain(i)),a=grain(i,2)*6.283;p.push(box(.46,.025,.05,Math.cos(a)*r*R,.03+H*(1-r)*(.35+.65*grain(i,3)),Math.sin(a)*r*R*.8,straw,i,grain(i,4)*3.1))}return [...p,ball(R*.82,0,0,0,0xb3964c,1,H/R*.95)]};
const wheel=(col,crack)=>[paint(new T.CylinderGeometry(.36,.36,.07,28).rotateX(Math.PI/2-.25).translate(0,.37,0),col,1),...(crack?[box(.02,.62,.012,.05,.38,.045,0x2a1a10,2)]:[])];
// open: while he is waited for; paid, later: afterwards; missed: when the day has gone by.
const make={
  wood:s=>logs(s==='open'?2:s==='missed'?1:7),
  bread:s=>[turned(basket,0,0,0,0xa88450),...(s==='open'||s==='missed'?[]:[0,1,2,3].map(i=>ball(.105,Math.cos(i*1.6)*.11,.15+(i===3?.08:0),Math.sin(i*1.6)*.11,0xb5803f,i,.6)))],
  wheel:s=>wheel(s==='open'||s==='missed'?0x6a4a30:0xc8a372,s==='open'||s==='missed'),
  pot:s=>[...bench(),s==='open'?turned(basket,0,.62,0,0xa88450):s==='missed'?ball(.07,0,.66,0,clay,1,.6):turned(jug,0,.625,0,clay,3),...(s==='paid'||s==='later'?[turned([[.062,.20],[.066,.205],[.066,.222],[.056,.226]],0,.625,0,0x9c2f3a,4)]:[])],
  madder:s=>s==='paid'||s==='later'?[...sack(-.25,0,0x9a3b2c,1),...sack(.28,.06,0x9a3b2c,5)]:sack(0,0,0x4a5f86,2),
  bricks:s=>bricks(s==='missed'?12:s==='open'?28:12),
  hay:s=>s==='paid'||s==='later'?heap(.95,.95):heap(.45,.22),
  oven:s=>s==='open'?[...bricks(4),...heap(.3,.16).map(g=>g.translate(.9,0,.3))]:s==='missed'?bricks(16):[turned(basket,0,0,0,0xa88450),...[0,1,2].map(i=>ball(.11,Math.cos(i*2.1)*.1,.15,Math.sin(i*2.1)*.1,0xb5803f,i,.6))],
};
export class Stage{
  constructor(life,id,state,[x,z]){
    this.id=id;this.state=state;const parts=make[id](state),g=mergeGeometries(parts);parts.forEach(p=>p.dispose());
    const m=this.mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}));m.name='due:'+id;m.castShadow=m.receiveShadow=m.userData.castShadow=true;m.position.set(x,life.host.ground(x,z),z);
    const e=life.host.engine;e?.addWorld?e.addWorld(m):life.host.world.add(m);
  }
  end(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
export {make};
