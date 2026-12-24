// Beside the page, and long before the page can ask, every program of the city is translated and drawn once
// (pipeline-log.js). The card's own store then has them, and the page finds them in milliseconds. Whoever has been
// here lately has them already, and this takes a second or two; but that store is the computer's, shared by
// all windows, and what it has lost is made again here and not while the page stands still.
import {readPrograms,unpack,askExtensions} from './shader-store.js';
import {drawOnce} from './pipeline-log.js';

self.onmessage=async({data:{version}})=>{
  const t0=performance.now(),times={},mark=k=>{times[k]=Math.round(performance.now()-t0)};
  try{
    const kept=await readPrograms(version,{own:false});
    if(!kept){self.postMessage({none:true});return}
    const rows=unpack(kept.buffer);mark('read');
    const gl=new OffscreenCanvas(4,4).getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'high-performance'});if(!gl){self.postMessage({none:true});return}
    const along=gl.getExtension('KHR_parallel_shader_compile');
    // First those that the gate draws, where a free walk begins; then the beach at Zea and the homestead; then the rest.
    const {draws=[],gate=draws.length,...forms}=rows.draws??{layouts:[],targets:[]},upTo=n=>draws.slice(0,n).reduce((m,d)=>Math.max(m,d[0]+1),0),drawn=rows.draws?upTo(gate):rows.length,far=Math.max(drawn,upTo(draws.length));
    askExtensions(gl);
    const shaders=new Map(),shader=(type,text)=>{const k=type+text;let s=shaders.get(k);if(!s){shaders.set(k,s=gl.createShader(type));gl.shaderSource(s,text);gl.compileShader(s)}return s};
    const programs=[],link=([v,f,a])=>{
      const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));
      for(const b of a?a.split(','):[]){const [i,name]=b.split(' ');gl.bindAttribLocation(p,+i,name)}
      gl.linkProgram(p);programs.push(p);
    };
    const over=new Set(),linked=p=>{if(!along||over.has(p))return true;if(!gl.getProgramParameter(p,along.COMPLETION_STATUS_KHR))return false;over.add(p);return true};
    const all=async()=>{gl.flush();while(!programs.every(linked))await new Promise(done=>setTimeout(done,20))};
    rows.slice(0,drawn).forEach(link);gl.flush();mark('handed');
    // Linking is done on many hands, drawing on one. So what is linked is drawn while the rest is being linked.
    const slow=[],sum={done:0,failed:0};
    const draw=async list=>{
      const steps=drawOnce(gl,programs,{...forms,draws:list},linked);let s,known=0;
      // One at a time: the page shares the card's one ear, and is never kept waiting for more than one.
      // finish() is an order and no wait on some browsers, so one point is read back.
      for(let n=0,point=new Uint8Array(4);;){
        const t=performance.now();s=steps.next();if(s.done)break;
        while(known<programs.length&&linked(programs[known]))known++;
        if(!times.linked&&known===programs.length){mark('linked');self.postMessage({linked:true})}
        if(!s.value){await new Promise(done=>setTimeout(done,20));continue}
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,point);slow.push([Math.round(performance.now()-t),n++]);
      }
      for(const k in sum)sum[k]+=s.value[k];
      if(!times.linked){await all();mark('linked');self.postMessage({linked:true})}
    };
    const answer=new Promise(done=>{self.onmessage=({data})=>done(data)});
    await draw(draws.slice(0,gate));mark('drawn');self.postMessage({drawn:true});
    // Who walks off from the gate at once is not disturbed by a card busy with places a mile away.
    if(gate<draws.length&&(await answer).far){rows.slice(drawn,far).forEach(link);await draw(draws.slice(gate));mark('far')}
    self.postMessage({far:true});
    rows.slice(programs.length).forEach(link);await all();mark('all');
    slow.sort((a,b)=>b[0]-a[0]);self.postMessage({times,slow:slow.slice(0,40),...sum,error:gl.getError()});
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }catch(e){self.postMessage({times,failed:String(e)})}
  finally{self.close()}
};
