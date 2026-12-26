// The places before the eight stalls that sell clothes, as they stood in the city on the evening of 25 December 2026: what is
// drawn there within six metres (in the cells of src/life/wear/sight.js), what one runs into, the ground, the people and the sun.
// Read off the running game; a stall that is built anew has to be read off again.
//   const s=await stallAt('melitta',{he:[x,z],people:[{x,z,…}]})    he: from the seller, in metres; as a rule where a journey sets him down
//   s.life s.hero s.walker s.mirror(o)  s.run(mirror,seconds)       everything goes on by itself, pictures of a sixtieth of a second
import {readFileSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {Group,Vector3} from 'three';
import {AthensCollisionWorld} from '../../src/core/collision_world.js';
import {CELL,HIGH,LOW,REACH,Sight} from '../../src/life/wear/sight.js';
import {Mirror} from '../../src/life/wear/mirror.js';
const all=JSON.parse(readFileSync(new URL('./clothes-stalls.json',import.meta.url),'utf8')),H=Math.ceil((HIGH-LOW)/CELL);
export const stalls=Object.keys(all);
export function stallAt(id,{he=null,people=[],hour=null}={}){
  const o=all[id],raw=inflateRawSync(Buffer.from(o.cells,'base64')),world=new AthensCollisionWorld(),has=(i,j,k)=>{if(i<0||k<0||i>=o.n||k>=o.n)return 0;const a=(k*o.n+i)*H+j;return raw[a>>3]>>(a&7)&1};
  for(const b of o.boxes)if(b[0]==='c')world.addCylinder({cx:b[1],cz:b[2],radius:b[3],minY:b[4],maxY:b[5],tag:b[6],blocksCamera:!!b[7]});
    else world.addOBB({cx:b[1],cz:b[2],halfW:b[3],halfD:b[4],rotY:b[5],minY:b[6],maxY:b[7],tag:b[8],blocksCamera:!!b[9]});
  const g=inflateRawSync(Buffer.from(o.ground,'base64')),G=new Int16Array(g.buffer.slice(g.byteOffset,g.byteOffset+g.byteLength)),M=Math.sqrt(G.length),at=(i,k)=>G[Math.max(0,Math.min(M-1,k))*M+Math.max(0,Math.min(M-1,i))]/1e3;
  const ground=(x,z)=>{const u=x/.25+(M-1)/2,v=z/.25+(M-1)/2,i=Math.floor(u),k=Math.floor(v),a=u-i,b=v-k;return (at(i,k)*(1-a)+at(i+1,k)*a)*(1-b)+(at(i,k+1)*(1-a)+at(i+1,k+1)*a)*b};
  const [x,z]=he??[o.he[0],o.he[2]],y=ground(x,z),engine={camera:{aspect:16/9},sunDir:new Vector3(...o.sun)};
  const walker={worldPos:new Vector3(x,y+1.62,z),_feetY:y,_groundYAt:ground,engine,velocity:new Vector3(),playerRadius:.42,collisionWorld:world,yaw:Math.atan2(x,z),laden:null,stepping:false};
  const hero={walker,world,body:{height:.955,root:new Group(),reset(){}},motion:{yaw:walker.yaw+Math.PI,place(X,Y,Z,a){this.yaw=a}},going:[0,0],talks:[],locks:new Set(['life']),lock(k){this.locks.add(k)},release(k){this.locks.delete(k)}};
  const folk=[...o.folk.map(f=>({shown:true,...structuredClone(f)})),...people.map(f=>({shown:true,look:{age:'adult'},y,...f}))];
  const life={host:{hero,folk,cast:{people:new Map(folk.filter(f=>/^[mp]-/.test(f.id??'')).map(f=>[f.id,{id:f.id,p:f}]))}}};
  /** What is drawn there, in the cells of a Sight that has the middle and the reach of the real one. */
  const drawn=mid=>{
    const s=new Sight({},[x,y,z],{mid});for(let k=0;k<s.N;k++)for(let i=0;i<s.N;i++){const a=Math.floor(((i+.5)*CELL-REACH+s.mid[0]+o.reach)/CELL),b=Math.floor(((k+.5)*CELL-REACH+s.mid[2]+o.reach)/CELL),up=Math.round((s.at[1]-0)/CELL);
      for(let j=0;j<H;j++)if(has(a,j+up,b))s.cells[(k*s.N+i)*H+j]=1}return s};
  const behind=()=>{const p=walker.worldPos,a=walker.yaw;return {x:p.x+Math.sin(a)*3.3,y:walker._feetY+1.75,z:p.z+Math.cos(a)*3.3,dx:-Math.sin(a),dy:-.08,dz:-Math.cos(a),fov:50}};
  const mirror=({seller=id,sold=[]}={})=>{const m=new Mirror(hero,life);m.seller=seller;m.sells=sold;m.free(0,.03,.62,.97);m.sight=drawn(Mirror.middle(hero,m.she));// A busy machine needs more pictures for it, and is given them.
    m.looks=-1e3;hero.talks.push(m);return m};
  const frame=(m,dt=1/60)=>{
    const w=walker,p=w.worldPos,v=w.velocity,want={x:0,z:0,amount:0,slow:0};w.laden?.(want,0);const top=w.stepping&&!hero.locks.size&&want.amount>.05?want.slow:0;
    const ex=want.x*top-v.x,ez=want.z*top-v.z,l=Math.hypot(ex,ez),k=l>1e-6?Math.min(1,4*dt/l):0;v.x+=ex*k;v.z+=ez*k;
    if(Math.hypot(v.x,v.z)>1e-4){const r=world.resolveCapsule(p.x+v.x*dt,p.z+v.z*dt,w._feetY,w.playerRadius,1.72,null),dx=r.x-p.x-v.x*dt,dz=r.z-p.z-v.z*dt,push=Math.hypot(dx,dz),most=.02;p.x+=v.x*dt+dx*Math.min(1,most/(push||1));p.z+=v.z*dt+dz*Math.min(1,most/(push||1));w._feetY=ground(p.x,p.z)}
    w.playerRadius=.42;m.body(dt);return m.lens(dt,behind());
  };
  const run=(m,sec,each=null)=>{let q;for(let t=0;t<sec;t+=1/60){q=frame(m);each?.(q)}return q};
  return {life,hero,walker,world,folk,mirror,frame,run,drawn,ground,she:folk.find(f=>f.id==='m-'+id||f.id==='p-'+id)};
}
