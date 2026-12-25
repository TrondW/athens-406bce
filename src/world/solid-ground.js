// Is there anything solid here for a plant to come through? Every step, kerb,
// slab, drain, plinth, boulder and house of the finished city, as outlines
// drawn from above. tools/bake-solids.mjs reads them off the city as it is
// really built, so a new floor counts without being named anywhere. All that
// plants grass, herbs or flowers asks here: grass-field.js blade by blade,
// `rooted` for everything that is planted in one piece. Field stones that are
// laid down round the walker are in no file; whoever lays one calls `layStone`.
import {at as addressOf} from '../core/address.js';
export const TILE=64,UNIT=16,FORM=2;// metres a square, steps a metre, version of the file
const key=(i,j)=>(i+512)*1024+j+512;
let tiles=new Map();

/** Outlines of the city: [{i,j,rings:[[x,z,x,z,…],…]}], in steps from the corner of the square. */
export function pack(list){
  const out=[FORM],put=(v,to=out)=>{v=v<0?-2*v-1:2*v;while(v>127){to.push(v&127|128);v>>>=7}to.push(v)};
  put(list.length);let I=0,J=0;
  for(const {i,j,rings} of [...list].sort((a,b)=>a.j-b.j||a.i-b.i)){
    const own=[],add=v=>put(v,own);add(rings.length);
    for(const r of rings){add(r.length/2);let x=0,z=0;for(let k=0;k<r.length;k+=2){add(r[k]-x);add(r[k+1]-z);x=r[k];z=r[k+1]}}
    put(i-I);put(j-J);I=i;J=j;put(own.length);for(const v of own)out.push(v);
  }
  return Uint8Array.from(out);
}
const reader=(bytes,p)=>({take(){let v=0,s=0,b;do{b=bytes[p++];v|=(b&127)<<s;s+=7}while(b&128);return v&1?-(v+1)/2:v/2},at:()=>p,skip(n){p+=n}});
/** The same, read back: a map from squares to where their lines stand in the file. Each is read when it is first asked. */
export function unpack(bytes){
  if(bytes[0]!==FORM)throw Error('Another form of outlines');
  const f=reader(bytes,1),map=new Map();let i=0,j=0;
  for(let n=f.take();n>0;n--){i+=f.take();j+=f.take();const length=f.take();map.set(key(i,j),{i,j,bytes,from:f.at(),e:null,rows:null});f.skip(length)}
  return map;
}
/** The rings of a square from unpack(). */
export function ringsOf(t){
  const {take}=reader(t.bytes,t.from);
  return Array.from({length:take()},()=>{let x=0,z=0;return Array.from({length:take()},()=>[x+=take(),z+=take()]).flat()});
}
export const useSolids=map=>{tiles=map??new Map()};
export const solidSquares=()=>tiles.size;
export const surveyed=(x,z)=>tiles.has(key(Math.floor(x/TILE),Math.floor(z/TILE)));

let asked=null;
/** Read the outlines. Without them nothing counts as solid, and the older rules still hold. */
export const loadSolidGround=()=>asked??=(async()=>{
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('solids')==='0')return;
  try{
    const r=await fetch(addressOf('/src/data/baked/solids.bin'),{priority:'high'});if(!r.ok)throw Error(String(r.status));
    useSolids(unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())));
  }catch(e){console.info('[athens] solids: no outlines of the solid ground. '+e.message)}
})();

// Edges sorted into strips of a metre, when a square is first asked.
function strips(t){
  const rings=ringsOf(t),e=t.e=new Int16Array(2*rings.reduce((n,r)=>n+r.length,0));let q=0;
  for(const r of rings)for(let k=0,n=r.length;k<n;k+=2){e[q++]=r[k];e[q++]=r[k+1];e[q++]=r[(k+2)%n];e[q++]=r[(k+3)%n]}
  const first=new Uint16Array(TILE+1),clamp=v=>Math.min(TILE-1,Math.max(0,v));
  const over=run=>{for(let k=0;k<e.length;k+=4){const a=e[k+1],b=e[k+3];if(a===b)continue;for(let r=clamp(Math.floor(Math.min(a,b)/UNIT));r<=clamp(Math.floor(Math.max(a,b)/UNIT));r++)run(r,k)}};
  over(r=>first[r+1]++);for(let r=0;r<TILE;r++)first[r+1]+=first[r];
  const list=new Uint16Array(first[TILE]),next=first.slice();over((r,k)=>{list[next[r]++]=k/4});
  return t.rows={first,list};
}
// Field stones, as 4×4 bits for each half metre. A stone always comes back to the same place, so none is ever taken up.
const strewn=new Map(),listeners=new Set(),half=(a,b)=>a*65536+b;
/** Call fn(a,b) for every half metre that a new stone covers. Returns how to stop it. */
export const onStone=fn=>{listeners.add(fn);return ()=>listeners.delete(fn)};
/** A stone lies at x,z: half its length and breadth in metres, and its turn about the vertical. */
export function layStone(x,z,rx,rz,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw),w=Math.hypot(rx*c,rz*s),d=Math.hypot(rx*s,rz*c);
  for(let a=Math.floor(2*(x-w));a<=Math.floor(2*(x+w));a++)for(let b=Math.floor(2*(z-d));b<=Math.floor(2*(z+d));b++){
    let bits=0;
    for(let n=0;n<16;n++){const u=a/2+(n%4+.5)/8-x,v=b/2+((n>>2)+.5)/8-z;if(((c*u-s*v)/rx)**2+((s*u+c*v)/rz)**2<1)bits|=1<<n}
    if(!bits)continue;const k=half(a,b),was=strewn.get(k)??0;if((was|bits)===was)continue;
    strewn.set(k,was|bits);for(const fn of listeners)fn(a,b);
  }
}
const onStrewn=(x,z)=>{const a=Math.floor(2*x),b=Math.floor(2*z),v=strewn.get(half(a,b));return v!==undefined&&(v>>(Math.floor(8*z)-4*b)*4+Math.floor(8*x)-4*a&1)===1};
/** Whether the point lies on or in something solid. */
export const solidAt=(x,z)=>strewn.size>0&&onStrewn(x,z)||inOutline(x,z);
function inOutline(x,z){
  const i=Math.floor(x/TILE),j=Math.floor(z/TILE),t=tiles.get(key(i,j));if(!t)return false;
  const {first,list}=t.rows??strips(t),{e}=t,u=(x-i*TILE)*UNIT,v=(z-j*TILE)*UNIT,r=Math.min(TILE-1,Math.floor(v/UNIT));let inside=false;
  for(let q=first[r];q<first[r+1];q++){
    const k=4*list[q],a=e[k+1],b=e[k+3];
    if(a>v!==b>v&&e[k]+(v-a)*(e[k+2]-e[k])/(b-a)>u)inside=!inside;
  }
  return inside;
}
/** Whether anything solid lies within r metres. */
export const solidWithin=(x,z,r)=>solidAt(x,z)||r>0&&(solidAt(x+r,z)||solidAt(x-r,z)||solidAt(x,z+r)||solidAt(x,z-r));

/** A square of half a metre as 4×4 bits, west to east and north to south. */
export const solidBits=(x0,z0)=>outlineBits(x0,z0)|(strewn.get(half(Math.floor(2*x0),Math.floor(2*z0)))??0);
function outlineBits(x0,z0){
  const i=Math.floor(x0/TILE),j=Math.floor(z0/TILE),t=tiles.get(key(i,j));if(!t)return 0;
  const {first,list}=t.rows??strips(t),{e}=t,u=(x0-i*TILE)*UNIT+1,v0=(z0-j*TILE)*UNIT+1,r=Math.min(TILE-1,Math.floor(v0/UNIT)),from=first[r],to=first[r+1];
  if(from===to)return 0;let bits=0;
  for(let q=from;q<to;q++){
    const k=4*list[q],a=e[k+1],b=e[k+3],slope=(e[k+2]-e[k])/(b-a);
    // Each edge turns over all points to the west of it.
    for(let n=0;n<4;n++){
      const v=v0+2*n;if(a>v===b>v)continue;
      const w=Math.ceil((e[k]+(v-a)*slope-u)/2);if(w>0)bits^=((1<<Math.min(4,w))-1)<<4*n;
    }
  }
  return bits;
}

/** Take the copies of a ground plant out of the picture that would come through something solid.
 *  They keep their number, so that all lists that go with the mesh still fit. */
export function rooted(mesh,off=null){
  if(!tiles.size&&!strewn.size||!mesh.isInstancedMesh||mesh.userData.rooted)return 0;
  mesh.userData.rooted=true;const m=mesh.instanceMatrix.array;let gone=0;
  mesh.updateMatrix();const [ox,oz]=[off?.x??0,off?.z??0],w=mesh.matrix.elements;
  for(let i=0;i<mesh.count;i++){
    const k=16*i,x=w[0]*m[k+12]+w[8]*m[k+14]+w[12]+ox,z=w[2]*m[k+12]+w[10]*m[k+14]+w[14]+oz;
    if(!solidWithin(x,z,.05))continue;
    for(let q=0;q<12;q++)m[k+q]=0;gone++;
  }
  if(gone)mesh.instanceMatrix.needsUpdate=true;return gone;
}
/** Grass, herbs and flowers of the ground, not shrubs, trees or what climbs a wall. */
export const groundPlant=mesh=>mesh.isInstancedMesh&&[mesh.material].flat().some(m=>m?.userData?.groundFlora);
