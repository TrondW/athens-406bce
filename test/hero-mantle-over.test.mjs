// A mantle lies over the strap, the belt and the slings of the staff. Leather is drawn nearer to the lens than it is, and so is this wool:
// what counts is which of the two the picture shows. Seen from behind, between the upper edge of the mantle and his hip, no point of the
// strap, of its loops or of their stitches may be drawn before the wool; nor may his bag, from behind and from his left, when he stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
import {PICTURE,wear} from '../src/life/wear/catalogue.js';
import {drapes} from '../src/game/hero-mantle.js';

const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},CELL=.02,v=new T.Vector3();
/** How much nearer to the eye the wool is drawn at each of its points: the line in hero-weave.js. */
function wool(mesh){
  const at=mesh.geometry.attributes.aThread.array,{net,g:{wide}}=mesh.userData.cloth??{net:mesh.userData.net,g:{wide:mesh.userData.solver.g.wide}},n=mesh.geometry.attributes.aThread.count,P=new Float32Array(3*n),near=new Float32Array(n),w=t=>{const a=1-t;return [a*a*a/6,(3*t*t*t-6*t*t+4)/6,(3*a*a*a-6*a*a+4)/6,t*t*t/6]};
  for(let i=0;i<n;i++){mesh.getVertexPosition(i,v).toArray(P,3*i);const x=at[4*i]/512,y=at[4*i+1]/512,ix=Math.floor(x),iy=Math.floor(y),a=w(x-ix),b=w(y-iy);let s=0;for(let r=0;r<4;r++)for(let c=0;c<4;c++)s+=a[c]*b[r]*net[4*((iy+r)*wide+ix+c)+3];
    near[i]=.008-.010*Math.max(0,Math.min(1,s))+(.034+.055*step(.96,.82,v.y))*Math.max(0,Math.min(1,-s))}
  return {P,near};
}
/** Of each part behind him: how many points are drawn before the wool that lies over them, of how many, and by how much the worst, in millimetres. */
export function through(body,parts,lens=[0,0,-1]){
  const mantle=body.parts.mantle,{P,near}=wool(mantle),ix=mantle.geometry.index,cell=new Map(),k=(x,y)=>(Math.floor(x/CELL)+60)*1000+Math.floor(y/CELL),scale=body.height??.955,side=new T.Vector3(...lens).cross(new T.Vector3(0,1,0)),dir=new T.Vector3(...lens),X=(x,z)=>x*side.x+z*side.z,D=(x,z)=>x*dir.x+z*dir.z;
  for(let t=0;t<ix.count;t+=3){const q=[0,1,2].map(c=>{const i=ix.getX(t+c);return [X(P[3*i],P[3*i+2]),P[3*i+1],D(P[3*i],P[3*i+2])*scale+near[i]]});if(!(q[0][2]>-.05))continue;
    const [a,b,c]=q,d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(d)<1e-9)continue;q.d=d;for(let x=Math.floor(Math.min(a[0],b[0],c[0])/CELL);x<=Math.floor(Math.max(a[0],b[0],c[0])/CELL);x++)for(let y=Math.floor(Math.min(a[1],b[1],c[1])/CELL);y<=Math.floor(Math.max(a[1],b[1],c[1])/CELL);y++){const id=(x+60)*1000+y;(cell.get(id)??cell.set(id,[]).get(id)).push(q)}}
  // Where it comes out at the upper edge, two fingers wide, it may be seen.
  const around=(x,y)=>[[1,0],[0,-1],[-1,0],[0,1],[-1,1],[-2,0],[0,2]].every(([a,b])=>cell.has(k(x+a*CELL,y+b*CELL)));
  body.root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(body.root.matrixWorld).invert(),out=[];
  for(const mesh of body.root.children){
    if(!mesh.isMesh||!mesh.visible||!parts.test(mesh.name))continue;const over=mesh.material.userData.over?.value??0,g=mesh.geometry.attributes.position,M=new T.Matrix4().multiplyMatrices(inv,mesh.matrixWorld),seen=new Set(mesh.geometry.index?mesh.geometry.index.array.subarray?.(mesh.geometry.drawRange.start,Number.isFinite(mesh.geometry.drawRange.count)?mesh.geometry.drawRange.start+mesh.geometry.drawRange.count:undefined):[]);mesh.skeleton?.update();const {skinIndex:J}=mesh.geometry.attributes,gone=mesh.skeleton?.bones.map(b=>Math.abs(b.matrix.determinant())<1e-9);
    for(const i of seen){
      if(gone?.[J.getX(i)])continue; // a loop that is not shown is a single point
      mesh.getVertexPosition(i,v).applyMatrix4(M);const x=X(v.x,v.z),y=v.y,z=D(v.x,v.z)*scale+(mesh.userData.nearer?.(i)??over);if(z<0||y<.80||y>1.45)continue;let wool=-9;
      for(const q of cell.get(k(x,y))??[]){const [a,b,c]=q,s=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/q.d,t=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/q.d;if(s>=0&&t>=0&&s+t<=1)wool=Math.max(wool,a[2]+s*(b[2]-a[2])+t*(c[2]-a[2]))}
      if(wool>-9&&around(x,y))out.push({part:mesh.name,by:(z-wool)*1000,x:v.x,y,i});
    }
  }
  // And the other way round: where it is not drawn there has to be wool, or it would end on the open tunic. How much of it does, in joints of 26 mm.
  const band=body.parts.strap.userData.strap,p=new T.Vector3(),o=new T.Vector3();let bare=0;for(let i=12;i<band.bones.length-12;i++){if(!(band.sunk[i]>.02))continue;band.at(i,p,null,o);if(D(o.x,o.z)>.5&&![[0,0],[1,0],[0,-1]].some(([a,b])=>cell.has(k(X(p.x,p.z)+a*CELL,p.y+b*CELL))))bare++}out.bare=bare;
  return out;
}
const say=l=>{const bad=l.filter(p=>p.by>0),at={};for(const p of bad){const q=p.part+' '+[p.x,p.y].map(c=>(Math.round(c/.03)*.03).toFixed(2)).join(' ');at[q]=Math.max(at[q]??-99,p.by)}return `${bad.length} of ${l.length}: `+Object.entries(at).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([q,d])=>q+' +'+d.toFixed(0)).join(', ')};
const mantles=wear.filter(w=>w.place==='mantle'&&drapes(w.make)).map(w=>w.id),PARTS=/^hero-strap(-contact)?$/;

for(const level of ['full','light'])test(`no strap, no loop and no bag comes through the wool (${level})`,async()=>{
  const {body,motion}=await dressed({level});let z=0,speed=0;const go=(n,V)=>{for(let i=0;i<n;i++){speed+=Math.max(-.16,Math.min(.16,V-speed));z-=speed/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:-speed,vy:0,grounded:true,ground:()=>0,look:[Math.PI,-.1],grade:0,face:Math.PI});body.follow(1/60,motion);motion.hands(1/60)}},out=[];motion.wind={x:0,z:0};motion.place(0,0,0,Math.PI,()=>0);
  // All of them are the one cloth, so the first is looked at longest.
  for(const id of ['m-madder',...mantles.filter(m=>m!=='m-madder')]){
    await body.dress(Object.values({...PICTURE,mantle:id}));body.reset();const first=id==='m-madder';
    for(const [name,V,n] of [['standing',0,first?5:1],['walking',1.5,first?8:2],['running',3.7,first?8:2]]){go(first?150:70,V);const all=[];let bare=0;for(let k=0;k<n;k++){go(7,V);const l=through(body,PARTS);all.push(...l);bare=Math.max(bare,l.bare)}if(process.env.SAY)console.log(level,id,name,say(all),'ends before the wool:',bare);assert(all.length>50,'nothing to look at');// At a run the mantle parts at his left hip, and past its edge one sees the last of the strap at the bag: there up to one point in a hundred may lie free.
      const free=all.filter(p=>p.by>0),end=V>3&&free.length<=all.length/100&&free.every(p=>p.x>.10&&p.y<.96);if(free.length&&!end)out.push(`${id} ${name}: ${say(all)}`);
      // Beside his bag the end behind hangs round it, outside and behind it. What stands more than a hand before the wool has it on its far side.
      if(!V)for(const [from,lens] of [['behind',[0,0,-1]],['behind and left',[Math.SQRT1_2,0,-Math.SQRT1_2]],['the left',[1,0,0]]]){const l=through(body,/^hero-(bag|strigil)$/,lens).filter(p=>p.by<90);if(process.env.SAY)console.log('   the bag from',from,say(l));if(l.some(p=>p.by>0))out.push(`${id}, the bag from ${from}: ${say(l)}`)}
      if(bare)out.push(`${id} ${name}: ends ${bare} joints before the wool`)}
  }
  assert.deepEqual(out,[]);
});

test('he girds it and takes it up again: the strap is whole wherever one sees his tunic, and none of it stays sunk from before',async()=>{
  const {body,motion}=await dressed();motion.wind={x:0,z:0};motion.place(0,0,0,Math.PI,()=>0);await body.dress(Object.values({...PICTURE,mantle:'m-madder'}));body.reset();const out=[],band=body.parts.strap.userData.strap;
  const go=(n,w,look)=>{for(let i=0;i<n;i++){motion.wraps=w;motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[Math.PI,-.1],grade:0,face:Math.PI});body.follow(1/60,motion);motion.hands(1/60);if(look&&i%3===2)look(((i+1)/60).toFixed(2))}};
  // One joint of 26 mm at the very edge of the wool may be a moment late.
  const look=name=>t=>{const bare=[[0,0,-1],[0,0,1],[1,0,0],[-1,0,0]].map(l=>through(body,/^hero-strap$/,l).bare),most=Math.max(...bare);if(most&&process.env.SAY)console.log(name,t,bare.join(' '));if(most>1)out.push(`${name} ${t} s: ${bare.join(' ')} joints with no wool over them, from behind, before, left, right`)};
  go(150);assert(band.sunk.some(d=>d>.02),'under the mantle it is sunk');go(120,'girt',look('girding'));go(110,null,look('taking up'));assert(band.sunk.some(d=>d>.02),'and again when it lies on his shoulder');assert.deepEqual(out,[]);
});

test('the light border along the upper edge at his back is drawn over the folds under it, at every step',async()=>{
  const {body,motion}=await dressed();motion.wind={x:0,z:0};motion.place(0,0,0,Math.PI,()=>0);await body.dress(Object.values({...PICTURE,mantle:'m-madder'}));body.reset();const N=130,shown=[];let z=0,speed=0;
  const go=(n,V)=>{for(let i=0;i<n;i++){speed+=Math.max(-.16,Math.min(.16,V-speed));z-=speed/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:-speed,vy:0,grounded:true,ground:()=>0,look:[Math.PI,-.1],grade:0,face:Math.PI});body.follow(1/60,motion);motion.hands(1/60)}};
  // Seen from behind in cells of 7 mm: of the places where there is border between shoulder and hip, in how many is it the nearest wool?
  const look=()=>{const mesh=body.parts.mantle,{P,near}=wool(mesh),{wide}=body.part('cloth').mantle.h.g,th=mesh.geometry.attributes.aThread.array,ix=mesh.geometry.index,all=new Float32Array(N*N).fill(-9),edge=new Float32Array(N*N).fill(-9),at=i=>[(P[3*i]+.45)*150,(P[3*i+1]-.70)*150,-P[3*i+2]*.955+near[i]];
    for(let t=0;t<ix.count;t+=3){const i=ix.getX(t),[a,b,c]=[at(i),at(ix.getX(t+1)),at(ix.getX(t+2))],d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(d)<1e-7)continue;const u=th[4*i]/512/wide,border=th[4*i+1]/512>15.6&&u>.24&&u<.48;
      for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));y<=Math.min(N-1,Math.max(a[1],b[1],c[1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));x<=Math.min(N-1,Math.max(a[0],b[0],c[0]));x++){const s=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,r=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d;if(s<0||r<0||s+r>1)continue;const q=a[2]+s*(b[2]-a[2])+r*(c[2]-a[2]),o=y*N+x;if(q>all[o])all[o]=q;if(border&&q>edge[o])edge[o]=q}}
    let n=0,k=0;for(let o=0;o<N*N;o++)if(edge[o]>-9){n++;if(edge[o]>=all[o]-1e-6)k++}assert(n>50,'no border to look at');return k/n};
  assert(body.part('cloth').mantle.turned.some(Boolean),'some of it is known as border');go(200,0);assert(look()>.7,'standing');go(120,1.5);for(let k=0;k<12;k++){go(5,1.5);shown.push(look())}if(process.env.SAY)console.log('border shown',shown.map(s=>s.toFixed(2)).join(' '));assert(Math.min(...shown)>1/3,'walking: '+shown.map(s=>s.toFixed(2)).join(' '));
});
