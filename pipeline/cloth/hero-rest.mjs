// node pipeline/cloth/hero-rest.mjs NAME …   after hero_fit.py
//
// In the drape folds lie on folds and wool holds on wool. The net that the game moves has only its threads, his limbs and
// its weight, so left alone it would sink a hand's breadth. Here it is hung on him, standing, and what is wanting is found
// for every thread: a steady small force. With it he stands in the very folds of the drape. Written into the same file.
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {unpack} from '../../src/game/hero-loom.js';
import {ClothSolver,byColumns} from '../../src/game/hero-cloth-solver.js';
import {measure} from '../../src/game/hero-cloth.js';
import {dressed} from '../../test/support/hero-rig.mjs';
const HOME=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {body}=await dressed(),{limbs,plates}=measure({root:body.root,body:null,pose:body.pose});

/** The body stands as in the drape, by numbers instead of a pose. */
function still(g,stance){
  const m9=new Float64Array(9);g.matrices=(_,out)=>{for(const j of g.used)byColumns(stance[j],out,16*j);return out};
  g.limb=l=>{const s=stance[g.bones.indexOf(l.name)];for(let r=0;r<3;r++)for(let k=0;k<3;k++)m9[3*r+k]=s[4*r+k];l.set(m9,s[3],s[7],s[11],0,0,0)};
}
const HOW={sack:{bend:15,damp:1,slack:.085},cream:{bend:9,damp:1.25,slack:.085},madder:{bend:13,damp:1.6,memory:1.2,room:.020,cap:0,home:25,hung:true}};
function wanting(g,st,how){
  const n=g.controls;delete st.way;st.lift=null;still(g,st.stance??g.stance);const c=new ClothSolver(g,limbs,{...how,damp:9},plates),stance=st.stance??g.stance;
  c.stands=M=>{for(const j of plates.used)byColumns(stance[g.bones.indexOf(plates.names[j])],M,16*j);return true};if(st!==g)c.change(st,0);c.reset(1);const F=c.now.lift,{P,T}=c;
  const off=()=>{let m=0,t=0;for(let i=0;i<n;i++){const d=Math.hypot(P[4*i]-T[4*i],P[4*i+1]-T[4*i+1],P[4*i+2]-T[4*i+2]);m+=d/n;t=Math.max(t,d)}return [1e3*m,1e3*t]};
  // A mantle hangs so loosely that it would wander off while one feels for the force: it is laid into the drape again and again, and
  // what moves it in the first moment is what is wanting. Then it is left alone for ten seconds.
  if(how.hung){for(let f=0;f<400;f++){P.set(T);c.Q.set(T);c.V.fill(0);c.quiet=0;c.asleep=false;c.set('home',0);c.calls=0;c.step(1/60,null,1);for(let i=0;i<4*n;i+=4){for(let a=0;a<3;a++)F[i+a]-=900*(P[i+a]-T[i+a])*(f<200?1:.4);const l=Math.hypot(F[i],F[i+1],F[i+2]);if(l>22)for(let a=0;a<3;a++)F[i+a]*=22/l}}
    c.reset(1);c.set('damp',1.35);for(let f=0;f<600;f++){c.quiet=0;c.asleep=false;c.step(1/60,null,1)}}
  else for(let f=0;f<3600;f++){c.quiet=0;c.asleep=false;c.step(1/60,null,1);if(f%4)continue;// No more than is needed: it leaks away where the threads bear the weight themselves.
    const k=5,keep=f<1500?.975:f<2600?.993:.999;
    for(let i=0;i<4*n;i+=4){for(let a=0;a<3;a++)F[i+a]=F[i+a]*keep+k*(T[i+a]-P[i+a]);const l=Math.hypot(F[i],F[i+1],F[i+2]);if(l>16)for(let a=0;a<3;a++)F[i+a]*=16/l}}
  const [m,t]=off();let w=0;st.lift=new Float32Array(3*n);for(let i=0;i<n;i++){for(let a=0;a<3;a++)st.lift[3*i+a]=F[4*i+a];w+=Math.hypot(F[4*i],F[4*i+1],F[4*i+2])/n}if(process.env.WHERE)where(g,st,P,T,c);return {m,t,w};
}
/** Which places miss the drape most, by part and height. */
function where(g,st,P,T,c){
  const b=new Map();for(let i=0;i<g.controls;i++){const k=st.part[i]+' '+(Math.floor(st.rest[3*i+1]*10)/10).toFixed(1)+(st.stray[i]>100?' free':'');const d=[P[4*i]-T[4*i],P[4*i+1]-T[4*i+1],P[4*i+2]-T[4*i+2]],q=b.get(k)??[0,0,0,0];q[0]++;q[1]+=Math.hypot(...d);q[2]+=d[1];q[3]=Math.max(q[3],Math.hypot(...d));b.set(k,q)}
  for(const [k,q] of [...b].sort())console.log('   part',k,q[0],'mean',(1e3*q[1]/q[0]).toFixed(0),'up',(1e3*q[2]/q[0]).toFixed(0),'most',(1e3*q[3]).toFixed(0));
}
/** Another array into the file. */
function add(file,name,a){
  const b=readFileSync(file),n=b.readUInt32LE(0),head=JSON.parse(b.subarray(4,4+n).toString()),old=b.subarray(4+n),had=head.arrays[name];let body;
  if(had&&had[1]===a.length)body=Buffer.from(old),Buffer.from(a.buffer,a.byteOffset,a.byteLength).copy(body,had[0]);
  else{const pad=(4-old.length%4)%4;head.arrays[name]=[old.length+pad,a.length,'f4',3];body=Buffer.concat([old,Buffer.alloc(pad),Buffer.from(a.buffer,a.byteOffset,a.byteLength)])}
  let j=JSON.stringify(head);j+=' '.repeat((4-Buffer.byteLength(j)%4)%4);const l=Buffer.alloc(4);l.writeUInt32LE(Buffer.byteLength(j));writeFileSync(file,Buffer.concat([l,Buffer.from(j),body]));
}
for(const name of process.argv.slice(2)){
  const file=path.join(HOME,'assets/dress',`hero-${name}.bin`),b=readFileSync(file),g=unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  for(const [way,st] of [['',g],...Object.entries(g.ways??{})]){const r=wanting(g,st,HOW[name]??HOW.cream);add(file,(way?way+'.':'')+'lift',st.lift);console.log(name,way,`stands ${r.m.toFixed(1)} mm from the drape, at most ${r.t.toFixed(0)}; force ${r.w.toFixed(1)} m/s² in the mean`)}
}
