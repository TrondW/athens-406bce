// Keeps the sounds that are needed near by and lets the others go.
// `get` never waits: it answers with a take that is ready, or asks for one and
// answers null. The caller tries again a moment later.
import {voices} from './voices.js';
import {recordings} from './recordings.js';
export class Bank{
  constructor(ctx,{budget=32e6,sync=null}={}){
    Object.assign(this,{ctx,budget,sync});this.have=new Map();this.asked=new Map();this.bytes=0;this.clock=0;this.last=new Map();this.waiting=[];
    this.stats={takes:0,ms:0,slowest:0,freed:0,errors:[]};
  }
  _worker(){
    if(this.worker||this.sync||this.dead)return this.worker;
    try{
      const w=this.worker=new Worker(new URL('./bank-worker.js',import.meta.url),{type:'module'});
      w.onmessage=e=>this._take(e.data);
      w.onerror=e=>{e.preventDefault?.();this.stats.errors.push(e.message||'sound worker');this.dead=true;w.terminate();this.worker=null};
    }catch(e){this.dead=true;this.stats.errors.push(String(e))}
    return this.worker;
  }
  _take({key,sr,chans,loud,ms=0,error}){
    const job=this.asked.get(key);if(!job)return;
    if(error){this.stats.errors.push(key+' '+error);job.failed=true;return}
    this.asked.delete(key);const b=this.ctx.createBuffer(chans.length,chans[0].length,sr);
    chans.forEach((c,i)=>b.copyToChannel?b.copyToChannel(c,i):b.getChannelData(i).set(c));
    const bytes=chans.length*chans[0].length*4;this.have.set(key,{buffer:b,loud,bytes,used:++this.clock,keep:job.keep});this.bytes+=bytes;
    this.stats.takes++;this.stats.ms+=ms;this.stats.slowest=Math.max(this.stats.slowest,ms);if(this.bytes>this.budget)this._free();
    if(this.waiting.length){const now=performance.now(),id=key.slice(0,key.lastIndexOf('/')),mine=this.waiting.filter(w=>w.id===id&&now<=w.until);this.waiting=this.waiting.filter(w=>w.id!==id&&now<=w.until);for(const w of mine)w.go(this.have.get(key)??{buffer:b,loud})}
  }
  /** Call `go` with the first take that comes in, if it comes soon enough to belong to what was done. */
  when(id,go,late=.16){this.waiting.push({id,go,until:performance.now()+late*1000})}
  _free(){
    for(const [k,h] of [...this.have].filter(([,h])=>!h.keep&&!(h.playing>0)).sort((a,b)=>a[1].used-b[1].used)){
      if(this.bytes<this.budget*.8)break;this.have.delete(k);this.bytes-=h.bytes;this.stats.freed++}
  }
  /** rank: lower comes first. */
  ask(id,i,rank=5,keep=false){
    const key=id+'/'+i;if(this.have.has(key)||this.asked.has(key))return;
    const job={key,id,i,rank,keep};this.asked.set(key,job);
    if(this.sync){const x=this.sync(id,i);this._take({key,...x});return}
    const file=recordings[id]?.[i%recordings[id].length];
    if(file)fetch(file).then(r=>r.ok?r.arrayBuffer():Promise.reject(new Error(file+' '+r.status))).then(b=>this.ctx.decodeAudioData(b))
      .then(b=>this._send({key,rank,sr:b.sampleRate,chans:Array.from({length:Math.min(2,b.numberOfChannels)},(_,c)=>b.getChannelData(c).slice())}))
      .catch(e=>{this.stats.errors.push(String(e.message??e));this._send({key,id,i,rank})});
    else this._send({key,id,i,rank});
  }
  _send(job){
    if(!this.out){this.out=[];Promise.resolve().then(()=>{const o=this.out;this.out=null;const w=this._worker();if(w)w.postMessage(o,o.flatMap(j=>j.chans?.map(c=>c.buffer)??[]))})}
    this.out.push(job);
  }
  count(id){return recordings[id]?.length??voices[id].n}
  /** A take that is ready, never the one just used; asks for the rest. */
  get(id,rank=5,only=null){
    if(this.sync)for(let i=0;i<this.count(id);i++)this.ask(id,i);
    const n=this.count(id);let ready=null,missing=-1;
    const last=this.last.get(id)??[],start=only??Math.floor(Math.random()*n);
    for(let j=0;j<n;j++){const i=(start+j)%n,h=this.have.get(id+'/'+i);
      if(h){if(!ready||last.includes(ready.i)&&!last.includes(i))ready={h,i}}else if(missing<0)missing=i;if(only!==null)break}
    if(missing>=0)this.ask(id,missing,rank+(ready?3:0));
    if(!ready)return null;
    ready.h.used=++this.clock;this.last.set(id,[ready.i,...last].slice(0,Math.min(2,n-1)));return ready.h;
  }
  room(id,then){
    const key='room/'+id;if(this.have.has(key))return then(this.have.get(key).buffer);
    if(this.asked.has(key))return;this.asked.set(key,{key,keep:true});
    if(this.sync){this._take({key,...this.sync(null,0,id,this.ctx.sampleRate)});return then(this.have.get(key).buffer)}
    this._send({key,room:id,rank:0,sr:this.ctx.sampleRate});
  }
  close(){this.worker?.terminate();this.worker=null;this.have.clear();this.asked.clear();this.waiting.length=0;this.bytes=0}
}
