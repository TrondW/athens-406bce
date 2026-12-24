// Light in the depth of a porch that opens on a sunlit square.
//
// The Agora field was traced for a sun of strength 4.1, and the renderer takes
// its bounce at about .75 while the live sun shines with 9.1. Under the open sky
// that is a matter of contrast. Far inside a colonnade it is an error: nothing but
// light thrown back from the square and the front of the floor arrives there, and
// it came out three times too weak beside the sunlit ground it comes from.
//
// This traces the probes that stand inside such a porch once more, in the same
// places, with the same tracer and reflectances, but with the sun and the sky that
// are seen in the city, over the course of a day. No lamp is added. A probe holds only
// four numbers for each colour. They are fitted to the light on the six faces of
// the hall, first of all on the wall that looks out, because the plain projection
// loses about a fifth of the light that comes through one opening.
//
//   node pipeline/bake-agora-light.mjs --draft   (writes the scene, out/cinema/agora-bounce.ati)
//   node pipeline/bake-porch-light.mjs [--samples=2048]
//
// src/core/gl-irradiance.js lays the result over the Agora field when it loads.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,openSync,readSync,closeSync,readFileSync,writeFileSync,renameSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Color,DataUtils,Vector3} from 'three';
import {MONUMENTS_406BCE as monuments} from '../src/data/monuments_406bce.js';
import {computeAthensSkyState} from '../src/geo/ephemeris.js';
import {updateSkyFromSolarAltitude} from '../src/core/webgpu_sky.js';
import {setLight} from '../src/core/sun-and-shade.js';
import {skyColour,luma} from '../src/core/attic-air.js';
import {decodeRegion} from '../src/core/irradiance-data.js';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const spp=+(process.argv.find(a=>a.startsWith('--samples='))?.slice(10)??2048),bounces=5;
const dir='out/cinema',scene=dir+'/agora-bounce.ati',tracer=dir+'/porch-baker',field='src/data/irradiance/agora-bounce.bin';
if(!existsSync(scene))throw Error('Run node pipeline/bake-agora-light.mjs --draft first. It writes the scene.');

// The rooms of each porch in the building's own metres, as [from,to,back,front]:
// along the front between the walls or the axes of the columns at an open side, and
// outwards from the face of the back wall to the axis of the front columns. floor
// and top are metres above sea, measured by rays in the traced scene. look: places
// on the walls to check the outcome against, [along,out,which way the wall looks].
const row=(us,v)=>us.map(u=>[u,v,'out']),zeusWing=s=>[[s*16.5,-4.72,'out'],...[2,6.5,8].map(v=>[s*21.13,v,s<0?'along':'-along'])];
const porches=[
  {id:'stoa_poikile',rooms:[[-19.35,19.35,-5.5,5.9]],floor:55.35,top:61.1,look:row([-15,-9,-3,3,9,15],-5.5)},
  {id:'royal_stoa',rooms:[[-8.22,8.22,-2.95,2.87]],floor:55.88,top:59.05,look:row([-6.5,-4,-1.3,1.3,4,6.5],-2.95)},
  // The hall runs behind both wings. Each wing also opens sideways on the court between them.
  {id:'stoa_zeus',rooms:[[-21.13,21.13,-4.72,4.65],[-21.13,-11.63,4.65,10.5],[11.63,21.13,4.65,10.5]],floor:56.78,top:62.96,
    look:[...row([-9,-3,3,9],-4.72),...[-1,1].flatMap(zeusWing)]},
];
const hours=[9,10.5,12,13.5,15];
const earth=[.38,.28,.18]; // the beaten floor, a28b6e with pale dust

// Sun and shade of one hour as the renderer sets them.
function live(hour){
  const skyState=computeAthensSkyState({localSolarHour:hour}),{dir:d,altitudeDeg}=skyState.sun,params=new URLSearchParams();
  const turn=()=>({y:0}),engine={skyState,params,dateSpec:{localSolarHour:hour},sunDir:new Vector3(),sunLight:{color:new Color(),intensity:0},
    hemiLight:{color:new Color(),groundColor:new Color(),intensity:0},scene:{backgroundRotation:turn(),environmentRotation:turn(),fog:{color:new Color()}},
    atticSky:{setSun:()=>0,uniforms:{airSide:{value:new Color()}}}};
  setLight(engine,updateSkyFromSolarAltitude(d,altitudeDeg));
  const {sunLight:s,_shade:k}=engine;
  return {dir:engine.sunDir.toArray(),altitude:altitudeDeg,shade:k.toArray(),sun:s.color.toArray().map(v=>v*s.intensity)};
}

// How bright the sky between the columns is beside the tracer's own, over the
// part of it that the back wall sees: 65 degrees to either side, 4 to 28 high.
function skyGain(sun,out,along){
  let seen=0,own=0;
  for(let e=4;e<=28;e+=3)for(let q=-65;q<=65;q+=10){
    const E=e*Math.PI/180,A=q*Math.PI/180,ray=[0,1,2].map(i=>(i===1?Math.sin(E):0)+Math.cos(E)*(out[i]*Math.cos(A)+along[i]*Math.sin(A)));
    const w=Math.cos(E)**2*Math.cos(A),f=(1-ray[1])**2;
    seen+=w*luma(skyColour(ray,sun));own+=w*luma([.28*(1+.65*f),.359*(1+.45*f),.48*(1+.2*f)]);
  }
  return seen/own;
}

const agora=(b=>decodeRegion(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)))(readFileSync(field));
const {nx,ny,nz,origin,step,probes}=agora,half=DataUtils.fromHalfFloat;
const height=(i,k)=>half(probes[16*(i+nx*ny*k)+3]);
const stored=(i,j,k,c,l)=>half(probes[16*(i+nx*(j+ny*k))+4*c+l]);

function traced(porch){
  const {enu:[cx,cz],bearingDeg}=monuments[porch.id],a=bearingDeg*Math.PI/180;
  const out=[Math.sin(a),0,-Math.cos(a)],along=[out[2],0,-out[0]],local=(x,z)=>[(x-cx)*along[0]+(z-cz)*along[2],(x-cx)*out[0]+(z-cz)*out[2]];
  const west=Math.min(...porch.rooms.map(r=>r[0])),east=Math.max(...porch.rooms.map(r=>r[1])),rear=Math.min(...porch.rooms.map(r=>r[2]));
  // Probes within the footprint. Those below the floor or in the roof get
  // their light from the nearest ones in the room.
  const room=[],buried=[];
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const x=origin[0]+i*step[0],z=origin[2]+k*step[2],[u,v]=local(x,z);
    // Behind a wall the footprint reaches into the stone, at a row of columns it ends.
    const at=porch.rooms.find(([a,b,c,d])=>u>=a-(a===west?.6:0)&&u<=b+(b===east?.6:0)&&v>=c-(c===rear?.7:0)&&v<=d);
    if(!at)continue;
    const inside=u>west+.05&&u<east-.05&&v>rear+.05;
    for(let j=0;j<ny;j++){
      const y=height(i,k)+origin[1]+j*step[1];
      if(y<porch.floor-2.2||y>porch.top+2.2)continue;
      (inside&&y>porch.floor+.05&&y<porch.top-.05?room:buried).push({i,j,k,p:[x,y,z],wing:at===porch.rooms[0]?0:Math.sign(u)});
    }
  }
  const faces=[out,[0,1,0],[0,-1,0],out.map(v=>-v),along,along.map(v=>-v)],trust=[6,3,2,1.2,1,1];
  // A wing sees the court through its side: there the outer wall counts as much as the back wall of a hall.
  const trusted=wing=>wing<0?[3,3,2,1.2,6,1]:wing>0?[3,3,2,1.2,1,6]:trust;
  // A few places on the walls themselves, to check the outcome against.
  const wall=[],ways={out,along,'-along':faces[5]};
  for(const [u,v,way] of porch.look)for(const y of porch.top-porch.floor>4.6?[1.2,2.6,4]:[.8,1.7,2.6]){
    const n=ways[way];wall.push({u,v,way,y,n,p:[0,1,2].map(d=>d===1?porch.floor+y:(d?cz:cx)+along[d]*u+out[d]*v+.08*n[d])});
  }
  const receivers=new Float32Array(6*(room.length*6+wall.length));let n=0;
  for(const {p} of room)for(const f of faces){receivers.set([...p,...f],n);n+=6}
  for(const {p,n:f} of wall){receivers.set([...p,...f],n);n+=6}

  // Everything within 90 m. The beaten floor counted as marble in the older bake.
  const file=openSync(scene,'r'),head=Buffer.alloc(96);readSync(file,head,0,96,0);
  const count=head.readUInt32LE(4),kept=[];let faceCount=0;
  const block=Buffer.alloc(60*65536);
  for(let at=0;at<count;at+=65536){
    const m=Math.min(65536,count-at);readSync(file,block,0,60*m,96+60*at);
    const t=new Float32Array(block.buffer.slice(block.byteOffset,block.byteOffset+60*m)),keep=new Float32Array(15*m);let o=0;
    for(let q=0;q<m;q++){
      const s=15*q,x=(t[s]+t[s+3]+t[s+6])/3,z=(t[s+2]+t[s+5]+t[s+8])/3;
      if(Math.hypot(x-cx,z-cz)>90)continue;
      keep.set(t.subarray(s,s+15),o);
      const [u,v]=local(x,z),top=Math.max(t[s+1],t[s+4],t[s+7]);
      const e=[t[s+3]-t[s],t[s+4]-t[s+1],t[s+5]-t[s+2]],f=[t[s+6]-t[s],t[s+7]-t[s+1],t[s+8]-t[s+2]];
      const ny_=e[2]*f[0]-e[0]*f[2],len=Math.hypot(e[1]*f[2]-e[2]*f[1],ny_,e[0]*f[1]-e[1]*f[0]);
      if(Math.abs(u)<27&&v>-14&&v<15&&top<porch.floor+.12&&Math.abs(ny_)>.8*len&&Math.abs(t[s+9]-.71)<.002)keep.set(earth,o+9);
      o+=15;
    }
    if(o){kept.push(Buffer.from(keep.buffer,0,4*o));faceCount+=o/15}
  }
  closeSync(file);
  const total=new Float64Array(3*receivers.length/6),day=[],mid=3*(6*room.length+10);
  for(const hour of hours){
    const l=live(hour);day.push({hour,altitude:+l.altitude.toFixed(1),sun:l.sun.map(v=>+v.toFixed(2)),shade:l.shade.map(v=>+v.toFixed(3))});
    const input=dir+'/porch.ati',output=dir+'/porch.ato';
    // The renderer multiplies the field by the shade of the hour. Divide sun and
    // sky by it, so that the product is the light of the ones that are seen.
    const k=skyGain(l.dir,out,along);day.at(-1).sky=+k.toFixed(3);
    writeFileSync(input,Buffer.concat([new Uint32Array([0x31495441,faceCount,receivers.length/6,1,0,0,0,1]),
      new Float32Array([0,0,0,1,1,1,...l.dir,...l.sun.map((v,c)=>v/l.shade[c]),...[.28,.359,.48].map((v,c)=>k*v/l.shade[c]),0])].map(v=>Buffer.from(v.buffer)).concat(kept,Buffer.from(receivers.buffer))));
    execFileSync(tracer,[input,output,String(spp),String(bounces),process.env.ATHENS_THREADS||'8'],{stdio:['ignore','inherit','ignore']});
    const raw=readFileSync(output),light=new Float32Array(raw.buffer.slice(raw.byteOffset+96,raw.byteOffset+96+4*total.length));
    for(let c=0;c<total.length;c++)total[c]+=light[c]/hours.length;
    day.at(-1).wall=[...light.slice(mid,mid+3)].map(v=>+v.toFixed(3));
  }

  // Weighted least squares for c + n.v on the six faces.
  const solve=(E,trust)=>{
    const [w0,w1,w2,w3,w4,w5]=trust,pair=[[0,3,w0,w3],[1,2,w1,w2],[4,5,w4,w5]];
    // For a given c each axis has its own best slope: minimise over it, then over c.
    let top=0,below=0;
    for(const [p,q,a,b] of pair){const s=4*a*b/(a+b);top+=s*(E[p]+E[q])/2;below+=s}
    const c=top/below,slope=pair.map(([p,q,a,b])=>(a*(E[p]-c)-b*(E[q]-c))/(a+b));
    return [c,slope];
  };
  const result=new Map(),key=(i,j,k)=>i+nx*(j+ny*k);
  room.forEach((q,r)=>{
    const value=new Float64Array(12);
    for(let l=0;l<3;l++){
      const [c,[o,up,al]]=solve(faces.map((_,f)=>total[3*(6*r+f)+l]),trusted(q.wing));
      value[l]=c;for(let d=0;d<3;d++)value[3*(d+1)+l]=o*out[d]+(d===1?up:0)+al*along[d];
    }
    result.set(key(q.i,q.j,q.k),value);
  });
  for(let round=0,left=buried;left.length&&round<4;round++){
    const next=[],ready=new Map(result);
    for(const q of left){
      const sum=new Float64Array(12);let w=0;
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){
        const v=ready.get(key(q.i+a,q.j+b,q.k+c));if(!v)continue;
        const g=1/(a*a+b*b+c*c);w+=g;for(let d=0;d<12;d++)sum[d]+=g*v[d];
      }
      if(w)result.set(key(q.i,q.j,q.k),sum.map(v=>v/w));else next.push(q);
    }
    left=next;
  }

  // What the shader will find at the wall, before and after, beside the truth.
  const look=(p,n,get)=>{
    const s=p.map((v,d)=>v+1.5*n[d]),x=(s[0]-origin[0])/step[0],z=(s[2]-origin[2])/step[2],i=Math.floor(x),k=Math.floor(z);
    let g=0;for(const a of [0,1])for(const c of [0,1])g+=height(i+a,k+c)*(a?x-i:1-x+i)*(c?z-k:1-z+k);
    const y=(s[1]-g-origin[1])/step[1],j=Math.floor(y);
    return [0,1,2].map(l=>{let o=0;for(const a of [0,1])for(const b of [0,1])for(const c of [0,1])
      o+=(a?x-i:1-x+i)*(b?y-j:1-y+j)*(c?z-k:1-z+k)*[1,...n].reduce((t,m,h)=>t+m*get(i+a,j+b,k+c,h,l),0);return o});
  };
  const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],fresh=(i,j,k,c,l)=>result.get(key(i,j,k))?.[3*c+l]??stored(i,j,k,c,l);
  const check=wall.map(({u,v,way,y,n,p},r)=>{const at=3*(6*room.length+r);
    return {u,v,way,y,before:+lum(look(p,n,stored)).toFixed(3),after:+lum(look(p,n,fresh)).toFixed(3),traced:+lum([...total.slice(at,at+3)]).toFixed(3)}})
    // A place behind the facing at the foot of the wall lies in stone and gets nothing.
    .filter(c=>c.traced>0);
  return {result,own:new Set(room.map(q=>key(q.i,q.j,q.k))),check,day,probes:room.length,filled:result.size-room.length,triangles:faceCount};
}

execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3','pipeline/radiance/baker.cpp','-o',tracer],{stdio:'inherit'});
const all=new Map(),owned=new Set(),report=[];
for(const porch of porches){
  const {result,own,...rest}=traced(porch);
  // The Royal Stoa and the Stoa of Zeus nearly touch. What is stone for one never overwrites the room of the other.
  for(const [k,v] of result)if(own.has(k)||!owned.has(k))all.set(k,v);
  for(const k of own)owned.add(k);
  report.push({porch:porch.id,...rest});
  console.log(porch.id,rest.triangles,'triangles,',rest.probes,'probes in the room,',rest.filled,'beside it');
  for(const d of rest.day)console.log(JSON.stringify(d));
  console.table(rest.check);
}
// Per probe: its number in the Agora grid, then twelve half floats.
const bytes=new ArrayBuffer(16+28*all.size),head=new Uint32Array(bytes,0,4);head.set([0x48435250,all.size,nx*ny*nz,1]);
let at=16;
for(const [k,v] of [...all].sort((a,b)=>a[0]-b[0])){
  new Uint32Array(bytes,at,1)[0]=k;
  new Uint16Array(bytes,at+4,12).set(Array.from(v,x=>DataUtils.toHalfFloat(x)));
  at+=28;
}
const out='src/data/irradiance/porches',hash=b=>createHash('sha256').update(b).digest('hex');
writeFileSync(out+'.bin.tmp',Buffer.from(bytes));renameSync(out+'.bin.tmp',out+'.bin');
writeFileSync(out+'.json',JSON.stringify({samples:spp*hours.length,bounces,hours,scene:statSync(scene).size,
  grid:[nx,ny,nz],asset:hash(Buffer.from(bytes)),exporter:hash(readFileSync('pipeline/bake-porch-light.mjs')),porches:report},null,1)+'\n');
console.log(out+'.bin',bytes.byteLength,'bytes');
