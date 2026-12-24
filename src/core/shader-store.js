// The graphics card needs longer to translate the city's programs than the page needs to
// build the city, and it can only begin when their texts are known: at the very end. So the
// texts of one visit are kept, and the next one hands them over in its first second. The
// card then works while the city is being built, and three.js, when it asks for a program
// with the same two texts, gets the one that is ready. A text that has changed simply finds
// no partner and is translated as before.
//   src/data/baked/shaders.bin   the programs of a first visit (tools/bake-shaders.mjs)
//   IndexedDB athens/shaders     those of the last visits in this browser
// Most lines occur in hundreds of texts, so a text is stored as a list of line numbers.
const DROP=3; // visits without use after which a program is forgotten

/** A text that names an extension is refused where nobody has asked for it yet, and three.js asks late: with the first object that needs it. */
export const EXTENSIONS=['EXT_color_buffer_float','EXT_color_buffer_half_float','OES_texture_float_linear','WEBGL_multi_draw','WEBGL_clip_cull_distance'];
export const askExtensions=gl=>{for(const e of EXTENSIONS)gl.getExtension(e)};

/** Texts and programs as one buffer. `programs` is a list of [vertex text, fragment text, attributes, age], and may carry `draws` (pipeline-log.js). */
export function*packing(programs){
  const lines=new Map(),texts=new Map(),lists=[],number=text=>{
    let n=texts.get(text);if(n!==undefined)return n;
    const own=text.split('\n'),list=new Uint16Array(own.length);
    for(let i=0;i<own.length;i++){let k=lines.get(own[i]);if(k===undefined){k=lines.size;if(k>65535)return -1;lines.set(own[i],k)}list[i]=k}
    texts.set(text,n=lists.push(list)-1);return n;
  };
  const rows=[];
  for(const [v,f,attributes,age=0] of programs){const a=number(v),b=number(f);if(a>=0&&b>=0)rows.push([a,b,attributes,age]);yield}
  const head=new TextEncoder().encode(JSON.stringify({draws:programs.draws,sizes:lists.map(l=>l.length),rows,lines:[...lines.keys()].join('\n')})),pad=(4-head.length%4)%4;
  yield;
  const out=new Uint8Array(4+head.length+pad+lists.reduce((n,l)=>n+l.byteLength,0));
  new DataView(out.buffer).setUint32(0,head.length,true);out.set(head,4);
  let at=4+head.length+pad;for(const l of lists){out.set(new Uint8Array(l.buffer),at);at+=l.byteLength}
  return out.buffer;
}
export function*unpacking(buffer){
  const n=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),lines=head.lines.split('\n'),texts=[];
  let at=4+n+(4-n%4)%4;yield;
  for(const size of head.sizes){
    const list=new Uint16Array(buffer,at,size),own=new Array(size);at+=size*2;
    for(let i=0;i<size;i++)own[i]=lines[list[i]];
    texts.push(own.join('\n'));yield;
  }
  const out=head.rows.map(([v,f,attributes,age])=>[texts[v],texts[f],attributes,age]);if(head.draws)out.draws=head.draws;return out;
}
/** The programs of several starts as one list: those that the first one draws in front, then what the others draw besides, then the rest. */
export function join(starts){
  const key=([v,f,a])=>a+'\u0000'+v.length+'\u0000'+v+f,all=new Map(),layouts=[],targets=[],draws=[],found=new Set();let gate=0;
  const place=(list,x)=>{const t=JSON.stringify(x),i=list.findIndex(y=>JSON.stringify(y)===t);return i<0?list.push(x)-1:i};
  const at=r=>{const k=key(r);if(!all.has(k))all.set(k,{i:all.size,r});return all.get(k).i};
  for(const [n,rows] of starts.entries()){
    for(const [row,l,t,...how] of rows.draws.draws){
      const d=[at(rows[row]),place(layouts,rows.draws.layouts[l]),place(targets,rows.draws.targets[t]),...how],k=d.join('|');
      if(!found.has(k)){found.add(k);draws.push(d)}
    }
    if(!n)gate=draws.length;
  }
  for(const rows of starts)rows.forEach(at);
  const out=[...all.values()].map(x=>x.r);out.draws={gate,layouts,targets,draws};return out;
}
const whole=g=>{for(;;){const s=g.next();if(s.done)return s.value}};
export const pack=programs=>whole(packing(programs)),unpack=buffer=>whole(unpacking(buffer));

/** Puts itself before `gl`: whoever links a program whose texts were handed over early is given the ready one as the answer of linkProgram. */
export function keepPrograms(gl,{pause=()=>new Promise(done=>setTimeout(done,0)),now=()=>performance.now()}={}){
  askExtensions(gl); // before the first text is translated, for shared-shaders.js keeps every translation, a refused one too
  const rowOf=new WeakMap();
  const {createShader,shaderSource,attachShader,bindAttribLocation,linkProgram}=gl,text=new WeakMap(),kind=new WeakMap(),made=new WeakMap(),ready=new Map(),used=new Map();
  const stats={early:0,given:0,late:0,old:0,done:0},key=(v,f,a)=>a+'\u0000'+v.length+'\u0000'+v+f,part=p=>{let m=made.get(p);if(!m)made.set(p,m={v:'',f:'',a:[]});return m};
  // Remembered here, because asking the card means waiting for it.
  gl.createShader=function(type){const s=createShader.call(this,type);if(s)kind.set(s,type);return s};
  gl.shaderSource=function(s,t){text.set(s,[t,kind.get(s)===gl.VERTEX_SHADER]);return shaderSource.call(this,s,t)};
  gl.attachShader=function(p,s){const t=text.get(s);if(t)part(p)[t[1]?'v':'f']=t[0];return attachShader.call(this,p,s)};
  gl.bindAttribLocation=function(p,i,name){part(p).a.push(i+' '+name);return bindAttribLocation.call(this,p,i,name)};
  const after=new Set();let early=false;
  gl.linkProgram=function(p){
    const m=made.get(p);made.delete(p);
    if(!m||early)return void linkProgram.call(this,p);
    const a=m.a.join(),k=key(m.v,m.f,a),list=ready.get(k),has=list?.pop();
    if(list&&!list.length)ready.delete(k);
    let u=used.get(k);if(u)u.n++;else used.set(k,u={row:[m.v,m.f,a,0],n:1});
    if(has){stats.given++;gl.deleteProgram(p);rowOf.set(has,u.row);return has}
    rowOf.set(p,u.row);
    stats.late++;if(after.has(k))p.later=true;linkProgram.call(this,p);
  };
  return {stats,
    /** Hand the kept programs over, a few milliseconds at a time. */
    async warm(rows,{ms=6,first=Infinity,rest}={}){
      let end=now()+ms;const slow=async()=>{if(now()>end){gl.flush();await pause();end=now()+ms}};
      const all=[];let n=0;for(const [v,f,a] of rows.slice(first))after.add(key(v,f,a));
      for(const [v,f,a,age] of rows){
        // Those behind `first` are not in the first pictures. They are linked when `rest` allows it, and nobody waits for them.
        const later=n++>=first;if(later&&rest){await rest;rest=null;end=now()+ms}
        const k=key(v,f,a);if(used.has(k))continue;
        const p=gl.createProgram();
        early=true;
        try{
          for(const [type,t] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,t);gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s)}
          for(const b of a?a.split(','):[]){const [i,name]=b.split(' ');gl.bindAttribLocation(p,+i,name)}
          gl.linkProgram(p);
        }finally{early=false}
        p.age=age;p.later=later;const list=ready.get(k);if(list)list.push(p);else ready.set(k,[p]);
        stats.early++;all.push(p);await slow();
      }
      gl.flush();return all;
    },
    /** The programs of this visit, and those of earlier ones that were not wanted this time. */
    rows(old=[]){
      const out=[];for(const {row,n} of used.values())for(let i=0;i<n;i++)out.push(row);
      const seen=new Set(used.keys());
      for(const [v,f,a,age] of old)if(age+1<DROP&&!seen.has(key(v,f,a)))out.push([v,f,a,age+1]);
      return out;
    },
    /** Each program once, those drawn first in front, with the ways in which they are drawn. */
    drawn(log){
      const all=[...used.values()].map(u=>u.row),place=new Map(all.map((r,i)=>[r,i])),found=log.list(p=>place.get(rowOf.get(p))??-1);
      const order=[...new Set([...found.draws.map(d=>d[0]),...all.keys()])],to=new Map(order.map((o,i)=>[o,i])),out=order.map(i=>all[i]);
      found.draws=found.draws.map(([r,...rest])=>[to.get(r),...rest]);out.draws=found;return out;
    },
  };
}

const open=()=>new Promise((done,fail)=>{const r=indexedDB.open('athens-shaders',1);r.onupgradeneeded=()=>r.result.createObjectStore('kept');r.onsuccess=()=>done(r.result);r.onerror=()=>fail(r.error);r.onblocked=()=>fail(Error('blocked'))});
const ask=(db,mode,work)=>new Promise((done,fail)=>{const t=db.transaction('kept',mode),r=work(t.objectStore('kept'));t.oncomplete=()=>done(r.result);t.onerror=t.onabort=()=>fail(t.error)});
/** The kept programs of this version of the city: from the last visit, or those that come with the city. */
export async function readPrograms(version,{own=true}={}){
  if(own)try{const db=await open(),kept=await ask(db,'readonly',s=>s.get('programs'));db.close();if(kept?.version===version&&kept.buffer)return {buffer:kept.buffer,own:true}}catch{}
  try{
    const r=await fetch('/src/data/baked/shaders.bin');if(!r.ok)return null;
    const packed=await r.arrayBuffer(),mark=new TextDecoder().decode(new Uint8Array(packed,0,16));
    if(mark!==version){console.info('[athens] the kept shaders belong to another version of the city (tools/bake-shaders.mjs)');return null}
    return {buffer:await new Response(new Blob([new Uint8Array(packed,16)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),own:false};
  }catch{return null}
}
export async function writePrograms(version,buffer){
  try{const db=await open();await ask(db,'readwrite',s=>s.put({version,buffer},'programs'));db.close();return true}catch{return false}
}
/** The generator to its end, a few milliseconds at a time. */
export async function slowly(steps,ms=4,pause=()=>new Promise(done=>setTimeout(done,0))){
  for(let end=performance.now()+ms;;){const s=steps.next();if(s.done)return s.value;if(performance.now()>end){await pause();end=performance.now()+ms}}
}
