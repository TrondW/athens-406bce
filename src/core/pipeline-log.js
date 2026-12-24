// Which programs are drawn with which vertex lists, into which kind of picture, blended how. The graphics card
// finishes a shader only at its first draw with such a combination, and in a browser that has not seen the city
// that takes longer than all linking. tools/bake-shaders.mjs writes the combinations down during one visit
// (?shaderlog=1), and shader-worker.js draws each of them once, unseen, while the city is being built.
export function logDraws(gl){
  const programs=new Map(),layouts=[],targets=[],draws=new Map(),formats=new WeakMap(),frames=new WeakMap(),lists=new WeakMap(),plain={};
  let program=null,frame=null,list=plain,mask='1111',blend=[false,'32774,32774','1,0,1,0'],cover=false,buffers=new WeakMap();
  lists.set(plain,new Map());const own={},numbers=new WeakMap();let count=0;const no=o=>{if(!o)return 0;let n=numbers.get(o);if(!n)numbers.set(o,n=++count);return n};
  const before=(name,f)=>{const old=gl[name];if(!old)return;own[name]=gl[name]=function(...a){f(a);return old.apply(this,a)}};
  const index=(all,v)=>{const s=JSON.stringify(v);let i=all.indexOf(s);if(i<0)i=all.push(s)-1;return i};
  const now=()=>lists.get(list),at=i=>{const m=now();let e=m.get(i);if(!e)m.set(i,e={on:0,size:4,type:gl.FLOAT,normal:0,whole:0,stride:0,offset:0,each:0});return e};
  before('bindVertexArray',([v])=>{list=v??plain;if(!lists.has(list))lists.set(list,new Map())});
  before('enableVertexAttribArray',([i])=>{at(i).on=1});before('disableVertexAttribArray',([i])=>{at(i).on=0});
  before('vertexAttribPointer',([i,size,type,normal,stride,offset])=>Object.assign(at(i),{size,type,normal:+!!normal,whole:0,stride,offset}));
  before('vertexAttribIPointer',([i,size,type,stride,offset])=>Object.assign(at(i),{size,type,normal:0,whole:1,stride,offset}));
  before('vertexAttribDivisor',([i,n])=>{at(i).each=n});
  before('useProgram',([p])=>{program=p});
  before('enable',([c])=>{if(c===gl.BLEND)blend[0]=true;if(c===gl.SAMPLE_ALPHA_TO_COVERAGE)cover=true});before('disable',([c])=>{if(c===gl.BLEND)blend[0]=false;if(c===gl.SAMPLE_ALPHA_TO_COVERAGE)cover=false});
  before('blendEquation',([a])=>{blend[1]=[a,a].join()});before('blendEquationSeparate',a=>{blend[1]=a.join()});
  before('blendFunc',([a,b])=>{blend[2]=[a,b,a,b].join()});before('blendFuncSeparate',a=>{blend[2]=a.join()});
  before('colorMask',a=>{mask=a.map(v=>+!!v).join('')});
  // Textures and renderbuffers are known by what they were made with.
  const bound={};let unit=0;before('activeTexture',([u])=>{unit=u});before('bindTexture',([t,o])=>{bound[unit+' '+t]=o});before('bindRenderbuffer',([,o])=>{bound.r=o});
  const cube=t=>t>=34069&&t<=34074?gl.TEXTURE_CUBE_MAP:t,tex=(t,f)=>{const o=bound[unit+' '+cube(t)];if(o)formats.set(o,f)};
  before('texStorage2D',([t,,f])=>tex(t,[f,0]));before('texStorage3D',([t,,f])=>tex(t,[f,0]));before('texImage2D',([t,,f])=>tex(t,[f,0]));before('texImage3D',([t,,f])=>tex(t,[f,0]));
  before('renderbufferStorage',([,f])=>{formats.set(bound.r,[f,0])});before('renderbufferStorageMultisample',([,n,f])=>{formats.set(bound.r,[f,n])});
  before('bindFramebuffer',([t,o])=>{if(t!==gl.READ_FRAMEBUFFER)frame=o});
  const part=(t,a,o)=>{if(t===gl.READ_FRAMEBUFFER||!frame)return;let m=frames.get(frame);if(!m)frames.set(frame,m={});m[a]=o;m.n=(m.n??0)+1};
  before('framebufferTexture2D',([t,a,,o])=>part(t,a,o));before('framebufferTextureLayer',([t,a,o])=>part(t,a,o));before('framebufferRenderbuffer',([t,a,,o])=>part(t,a,o));
  before('drawBuffers',([b])=>{if(frame)buffers.set(frame,b)});
  const seen=mode=>{
    if(!program)return;
    const f=frame&&frames.get(frame),k=no(program)+' '+no(list)+' '+no(frame)+'.'+(f?.n??0)+' '+now().size+' '+blend+' '+cover+mask+mode;
    if(draws.has(k))return;
    const kind={};if(f)for(const [a,o] of Object.entries(f))if(a!=='n'&&o)kind[a]=formats.get(o)??null;
    const layout=[...now()].filter(([,e])=>e.on).sort((a,b)=>a[0]-b[0]).map(([i,e])=>[i,e.size,e.type,e.normal,e.whole,e.stride,e.stride&&e.offset<e.stride?e.offset:e.offset%4,e.each]);
    draws.set(k,[program,index(layouts,layout),index(targets,{kind:frame?kind:null,buffers:frame&&buffers.get(frame)||null}),[+blend[0],...(blend[0]?[blend[1],blend[2]]:['','']),mask,+cover].join('/'),mode]);
  };
  for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])before(n,([m])=>seen(m));
  return {
    /** Every combination once, in the order in which it first came. `row(program)` gives the place of its texts. */
    list(row){
      const all=new Map();for(const [p,l,t,s,m] of draws.values()){const r=row(p);if(r>=0){const d=[r,l,t,s,m];all.set(d.join('|'),d)}}
      return {layouts:layouts.map(s=>JSON.parse(s)),targets:targets.map(s=>JSON.parse(s)),draws:[...all.values()]};
    },
  };
}

/**
 * Draws each combination once, a triangle without area; made for a context that shows nothing. Those whose program is
 * linked first come first. Yields true after a drawing, and false when nothing is linked yet that is still to be drawn.
 */
export function*drawOnce(gl,programs,{layouts,targets,draws},linked=()=>true){
  const zeros=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,zeros);gl.bufferData(gl.ARRAY_BUFFER,65536,gl.STATIC_DRAW);
  const lists=new Map(),frames=new Map(),ready=new Set();
  const layout=i=>{
    let v=lists.get(i);if(v)return v;
    lists.set(i,v=gl.createVertexArray());gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,zeros);
    for(const [at,size,type,normal,whole,stride,offset,each] of layouts[i]){gl.enableVertexAttribArray(at);whole?gl.vertexAttribIPointer(at,size,type,stride,offset):gl.vertexAttribPointer(at,size,type,!!normal,stride,offset);gl.vertexAttribDivisor(at,each)}
    return v;
  };
  const target=i=>{
    if(frames.has(i))return frames.get(i);
    const {kind,buffers}=targets[i];let f=null;
    if(kind){
      if(Object.values(kind).some(k=>!k)){frames.set(i,undefined);return}
      f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
      for(const [a,[format,samples]] of Object.entries(kind)){
        const depth=+a===gl.DEPTH_ATTACHMENT||+a===gl.STENCIL_ATTACHMENT||+a===gl.DEPTH_STENCIL_ATTACHMENT;
        // A size-less format of texImage2D is the plain picture of eight bits.
        const sized=format===gl.RGBA?gl.RGBA8:format===gl.RGB?gl.RGB8:format===gl.DEPTH_COMPONENT?gl.DEPTH_COMPONENT24:format===gl.DEPTH_STENCIL?gl.DEPTH24_STENCIL8:format;
        if(samples||depth){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,sized,4,4);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,+a,gl.RENDERBUFFER,r)}
        else{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+15);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,sized,4,4);gl.framebufferTexture2D(gl.FRAMEBUFFER,+a,gl.TEXTURE_2D,t,0);gl.bindTexture(gl.TEXTURE_2D,null)}
      }
      if(buffers)gl.drawBuffers(buffers);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)f=undefined;
    }
    frames.set(i,f);return f;
  };
  // Two kinds of picture must not sit at one place.
  const places=p=>{
    if(ready.has(p))return;ready.add(p);const kinds=new Map();
    for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){
      const u=gl.getActiveUniform(p,i);if(!u||u.type<35678||u.type===35685||u.type===35686||(u.type>35682&&u.type<35866)||u.type>36311)continue;
      let k=kinds.get(u.type);if(k===undefined)kinds.set(u.type,k=kinds.size);
      gl.uniform1iv(gl.getUniformLocation(p,u.name),new Int32Array(u.size).fill(k));
    }
  };
  let done=0,failed=0;
  const left=[...draws];let idle=0;
  while(left.length){
    const next=left.shift(),[row,l,t,state,mode]=next,p=programs[row];
    if(p&&!linked(p)){left.push(next);if(++idle>=left.length){idle=0;yield false}continue}
    idle=0;if(!p||!gl.getProgramParameter(p,gl.LINK_STATUS)){failed++;continue}
    const f=target(t);if(f===undefined){failed++;continue}
    gl.useProgram(p);places(p);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindVertexArray(layout(l));
    const [on,eq,func,mask,cover]=state.split('/');
    if(+on){gl.enable(gl.BLEND);gl.blendEquationSeparate(...eq.split(',').map(Number));gl.blendFuncSeparate(...func.split(',').map(Number))}else gl.disable(gl.BLEND);
    gl.colorMask(...[...mask].map(c=>c==='1'));+cover?gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE):gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.drawArraysInstanced(mode,0,3,1);done++;
    yield true;
  }
  return {done,failed};
}
