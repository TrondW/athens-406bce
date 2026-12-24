// The city's fixed shapes lie twice in memory: once with the graphics card,
// where they are drawn from, and once in the page. This lets go of the page's
// copy of the lists that nobody reads again. Those are chosen by who reads:
// - the maker of distant forms reads every list of a shape once, and says when
//   it is done with it or will never want it (`settled`);
// - the dresser of house fronts reads where the walls stand, again and again as
//   the walker comes by, so positions and indices of walls stay (`reads`);
// - ground, water, moving and batched shapes stay whole.
// Should anybody ask for a list all the same, he gets the old one if it is
// still held somewhere, or the bytes back from the card, and that list then
// stays. That is a wait for the card, so it must remain the rare exception:
// `stats.back` counts it and `?cold=check` says who asked.
import {BufferAttribute,StaticDrawUsage} from 'three';
import {roleOf} from './roles.js';

const LEAST=2048,REST=12000,STEP=40,DELAY=60; // a few at a time, or one frame pays for a thousand
/** One store for each renderer. `gl` must be a WebGL 2 context. */
export function createColdStore(gl,{now=()=>performance.now(),check=false}={}){
  const shapes=new WeakMap(),states=new WeakMap(),owners=new WeakMap(),orphans=new WeakSet(),held=new WeakSet(),users=new WeakMap();
  const stats={kept:0,bytes:0,back:0,backMs:0,found:0,written:0};
  const drop=gl.deleteBuffer.bind(gl),make=gl.createBuffer.bind(gl),fill=gl.bufferData.bind(gl);
  let line=[],next=[],reads=null,settled=()=>true;
  // three.js makes a buffer, fills it and then calls the attribute.
  let made=null,filled=null;
  gl.createBuffer=()=>{filled=null;return made=make()};
  gl.bufferData=(target,data,...rest)=>{filled=data;return fill(target,data,...rest)};
  // Forms for the distance share lists with the full shape, and either may be
  // thrown away first. A buffer that alone holds the numbers stays until the
  // last user of the attribute has gone too.
  const gone=new FinalizationRegistry(s=>{if(s.cold){s.cold=false;stats.kept--;stats.bytes-=s.bytes}if(orphans.has(s.buffer))drop(s.buffer)});
  gl.deleteBuffer=buffer=>{
    const s=buffer&&owners.get(buffer);
    if(s?.cold)orphans.add(buffer);else{if(s)s.buffer=null;drop(buffer)}
  };
  // `?cold=check` compares every list that comes back with the one that left.
  const sum=list=>{const b=new Uint8Array(list.buffer,list.byteOffset,list.byteLength);let h=0;for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619);return h};
  if(check){stats.wrong=0;stats.who={}}
  function read(s){
    const old=s.weak.deref();if(old){stats.found++;return old}
    const start=now(),list=new s.type(s.length);
    // This target is no part of the drawing state.
    gl.bindBuffer(gl.COPY_READ_BUFFER,s.buffer);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,list);gl.bindBuffer(gl.COPY_READ_BUFFER,null);
    if(check){
      if(sum(list)!==s.sum)stats.wrong++;
      const k=s.name+' < '+Error().stack.split('\n').slice(4,8).map(l=>(l.trim().split(' ')[1]??'').slice(0,40)+' '+(l.match(/[\w-]+\.js:\d+/)?.[0]??'')).join(' < ');stats.who[k]=(stats.who[k]??0)+1;
    }
    stats.back++;stats.backMs+=now()-start;return list;
  }
  function warm(a,s,value=read(s)){
    s.cold=false;stats.kept--;stats.bytes-=s.bytes;held.add(a);
    Object.defineProperty(a,'array',{value,writable:true,enumerable:true,configurable:true});
    if(orphans.has(s.buffer)){orphans.delete(s.buffer);owners.delete(s.buffer);drop(s.buffer);s.buffer=null}
    return value;
  }
  function release(a,name=''){
    const s=states.get(a);
    if(!s?.buffer||s.cold||held.has(a)||s.version!==a.version||a.array?.byteLength!==s.bytes)return;
    if(check){s.sum=sum(a.array);s.name=name}
    s.weak=new WeakRef(a.array);s.cold=true;stats.kept++;stats.bytes+=s.bytes;
    Object.defineProperty(a,'array',{enumerable:true,configurable:true,get:()=>warm(a,s),set:value=>{warm(a,s,value);s.buffer=null}});
  }
  function uploaded(a){
    const list=a.array;
    if(a.usage!==StaticDrawUsage||a.isInstancedBufferAttribute||!list||list.byteLength<LEAST)return;
    // Written after its first journey: this is no fixed shape.
    if(filled!==list){const s=states.get(a);if(s){s.buffer=null;stats.written++}return}
    const s={buffer:made,bytes:list.byteLength,length:list.length,type:list.constructor,version:a.version,at:now(),weak:null,cold:false};
    made=filled=null;gone.register(a,s);states.set(a,s);owners.set(s.buffer,s);
  }
  // Names and lists of a shape, without looking into any list.
  const lists=g=>[...Object.entries(g.attributes),...g.index?[['index',g.index]]:[]];
  /** A mesh that is about to be drawn for the first time. */
  function know(o){
    const g=o.geometry,r=roleOf(o),q=shapes.get(g);
    if(o.isBatchedMesh||o.isSkinnedMesh||o.morphTargetInfluences||r.ground||r.water||r.moves){for(const [,a] of lists(g))held.add(a);return}
    const copies=o.isInstancedMesh?o.instanceMatrix.count:1;
    if(q){q.copies=Math.max(q.copies,copies);if(reads)q.walls||=!!reads(o);else q.meshes.push(new WeakRef(o));return}
    // Sections of a district share one large list. It goes with the last of them.
    const shared=lists(g).map(([,a])=>{let u=users.get(a);if(!u)users.set(a,u={n:0});u.n++;return u});
    const entry={shape:new WeakRef(g),shared,copies,walls:!!reads?.(o),meshes:reads?null:[new WeakRef(o)]};
    shapes.set(g,entry);line.push(entry);
  }
  // Sent long enough ago. What was never sent may still go.
  const rested=(all,t)=>{let any=false;for(const [,a] of all){const s=states.get(a);if(!s?.buffer)continue;if(t-s.at<REST)return false;any=true}return any};
  let last=-Infinity;
  /** Every frame. Looks through the shapes a little at a time. */
  function tend(){
    const t=now();if(!reads||t-last<DELAY)return;last=t;
    for(let n=0;n<STEP&&line.length;n++){
      const q=line.pop(),g=q.shape.deref();if(!g){if(q.shared)for(const u of q.shared)u.n--;continue}
      if(q.lone){if(rested([['',g]],t))release(g,'form');else next.push(q);continue}
      if(q.meshes){for(const w of q.meshes){const o=w.deref();if(o&&reads(o))q.walls=true}q.meshes=null}
      const all=lists(g);
      if(!settled(g,q.copies)||!rested(all,t)){next.push(q);continue}
      // Another shape may share its positions with this wall.
      if(q.walls)for(const [name,a] of all)if(name==='position'||name==='index')held.add(a);
      for(const u of q.shared)u.n--;
      for(const [name,a] of all)if(!a.isInterleavedBufferAttribute&&!(users.get(a)?.n>0))release(a,name);
    }
    if(!line.length){line=next;next=[]}
  }
  return {stats,uploaded,know,tend,release,
    /** Nothing leaves the page before the readers are known. */
    open(rule){reads=rule??(()=>false)},
    /** `rule(shape, copies)`: no distant form of it will be made any more. */
    settle(rule){settled=rule},
    /** A list that nobody but the card reads. */
    lone(a){line.push({shape:new WeakRef(a),lone:true})}};
}
/** From here on every buffer that three.js uploads is known to the store. */
export function keepCold(gl,check=false){
  const store=createColdStore(gl,{check});
  BufferAttribute.prototype.onUploadCallback=function(){store.uploaded(this)};
  return store;
}
