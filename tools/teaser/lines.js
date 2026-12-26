// The excavated and surveyed outlines as light on the ground, and the mask by which the city rises out of them.
const A=window.__ATHENS,T=await import('three'),mon=(await import('/src/data/monuments_406bce.js')).MONUMENTS_406BCE,{THEMISTOCLEAN_WALL_RING:ring}=await import('/src/city/athens_master_plan.js');
const D=Math.PI/180,H=(x,z)=>window.__heightAt(x,z),paths=[],add=(pts,kind,w=1)=>paths.push({pts,kind,w});
let count={};
for(const f of ['agora','east','hills','roads']){const d=await(await fetch('/data/survey/'+f+'.json')).json();
  for(const x of d){if(!x.geometry)continue;const sure=x.precision==='fitted'?1:0;count[x.shape+sure]=(count[x.shape+sure]??0)+1;
    if(x.shape==='line')add(x.geometry,sure?1:0,f==='roads'?1:1.1);
    else if(x.shape==='polygon')add([...x.geometry,x.geometry[0]],1,1.3);
    else if(x.shape==='point'){const [a,b]=x.geometry.length===2&&typeof x.geometry[0]==='number'?x.geometry:x.geometry[0];const r=5;add(Array.from({length:17},(_,i)=>[a+r*Math.cos(i/8*Math.PI),b+r*Math.sin(i/8*Math.PI)]),0,1.1)}}}
const rot=b=>Math.atan2(Math.sin(b*D),-Math.cos(b*D));
for(const [id,m] of Object.entries(mon)){if(!m.enu)continue;const c=Math.cos(rot(m.bearingDeg??0)),s=Math.sin(rot(m.bearingDeg??0)),[x,z]=m.enu,at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  const rect=(w,l,u=0,v=0,k=1)=>add([[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>at(u+a*w/2,v+b*l/2)),1,k);
  const W=m.W??m.w??0,L=m.L??m.D??m.depth??0;if(!W||!L)continue;rect(W,L,0,0,1.6);
  const ringed={parthenon:[8,17,.95],hephaisteion:[6,13,.51]}[id];
  if(ringed){const [n,k,r]=ringed,iw=W-2*r-1.4,il=L-2*r-1.4;for(let i=0;i<n;i++)for(let j=0;j<k;j++)if(!i||!j||i===n-1||j===k-1){const u=-iw/2+iw*i/(n-1),v=-il/2+il*j/(k-1);add(Array.from({length:11},(_,q)=>at(u+r*Math.cos(q/5*Math.PI),v+r*Math.sin(q/5*Math.PI))),1,1)}
    rect(W*.62,L*.70,0,0,1.2);add([at(-W*.31,L*.10),at(W*.31,L*.10)],1,1);add([at(-W*.31,-L*.12),at(W*.31,-L*.12)],1,1)}
  else if(W>9&&L>9)rect(W-3,L-3,0,0,.8)}
add([...ring.map(p=>Array.isArray(p)?p:[p.x,p.z]),(p=>Array.isArray(p)?p:[p.x,p.z])(ring[0])],1,2);
// ribbons
const pos=[],oth=[],dat=[],idx=[],C=[-60,-40];
for(const p of paths){const q=[];for(let i=1;i<p.pts.length;i++){const [a,b]=p.pts[i-1],[c,d]=p.pts[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/7));for(let k=0;k<n;k++)q.push([a+(c-a)*k/n,b+(d-b)*k/n])}q.push(p.pts.at(-1));
  let far=0;const len=[0];for(let i=1;i<q.length;i++){far+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);len.push(far)}
  const mid=q[q.length>>1],near=Math.min(...q.map(v=>Math.hypot(v[0]-C[0],v[1]-C[1]))),start=near,Y=q.map(v=>H(v[0],v[1])+.7);
  for(let i=1;i<q.length;i++){const b=pos.length/3,a0=[q[i-1][0],Y[i-1],q[i-1][1]],a1=[q[i][0],Y[i],q[i][1]];
    for(const [e,s] of [[0,-1],[0,1],[1,-1],[1,1]]){pos.push(...(e?a1:a0));oth.push(...(e?a0:a1));dat.push(e?-s:s,len[i-1+e],start,p.kind*4+p.w)}
    idx.push(b,b+1,b+2,b+2,b+1,b+3)}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('oth',new T.Float32BufferAttribute(oth,3));g.setAttribute('dat',new T.Float32BufferAttribute(dat,4));g.setIndex(idx);
if(!window.__depthOf){const set=A.renderer.setRenderTarget.bind(A.renderer);window.__depthOf={now:null};A.renderer.setRenderTarget=(t,...a)=>{if(t?.texture?.name&&/radiance$/.test(t.texture.name)&&t.depthTexture)window.__depthOf.now=t.depthTexture;return set(t,...a)}}
const depthU={value:null},inv={value:new T.Matrix4()},size={value:new T.Vector2()},clock={value:0},shift={value:new T.Vector2()};
const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide,uniforms:{tDepth:depthU,size,clock,reach:{value:900},pen:{value:1}},
 vertexShader:`attribute vec3 oth;attribute vec4 dat;uniform vec2 size;uniform float pen;varying float vz,vs,vl,vn,vk;void main(){vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(oth,1.);vz=-a.z;if(a.z>-2.)a.z=-2.;if(b.z>-2.)b.z=-2.;vec4 p=projectionMatrix*a,q=projectionMatrix*b;vec2 d=(q.xy/q.w-p.xy/p.w)*size;d=length(d)>1e-4?normalize(d):vec2(1.,0.);vec2 n=vec2(-d.y,d.x);vk=step(3.5,dat.w);float w=dat.w-4.*vk;float px=w*pen*size.y/1080.*clamp(1300./vz,.9,2.6);vs=sign(dat.x)*1.;p.xy+=n*dat.x*(px+1.)/size*p.w;vl=dat.y;vn=dat.z;gl_Position=p;}`,
 fragmentShader:`uniform sampler2D tDepth;uniform vec2 size;uniform float clock,reach;uniform mat4 projectionMatrix;varying float vz,vs,vl,vn,vk;void main(){float d=texture2D(tDepth,gl_FragCoord.xy/size).r;float z=projectionMatrix[3][2]/(d*2.-1.+projectionMatrix[2][2]);if(vz>z*1.006+4.)discard;
 float run=clock*reach*.9-vn*1.;float grown=run*.62;if(vl>grown||run<=0.)discard;float head=exp(-(grown-vl)/38.)*step(vl,grown);float body=vk>.5?.86:.34*step(.42,fract(vl/9.));float edge=1.-smoothstep(.55,1.,abs(vs));gl_FragColor=vec4(mix(vec3(.80,.88,.74),vec3(1.,.93,.74),head)*(body+head*1.6)*mix(.75,1.,edge),1.);}`});
const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;const scene=new T.Scene();scene.add(mesh);
// ground heights for the mask
const N=1024,R=1700,cx=-120,cz=-150,hs=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)hs[j*N+i]=H(cx-R+2*R*(i+.5)/N,cz-R+2*R*(j+.5)/N);
const ground=new T.DataTexture(hs,N,N,T.RedFormat,T.FloatType);ground.minFilter=ground.magFilter=T.LinearFilter;ground.needsUpdate=true;
const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tDepth:depthU,ground:{value:ground},inv,shift,clock,box:{value:new T.Vector3(cx,cz,R)},speed:{value:260},from:{value:new T.Vector2(...C)}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D tDepth,ground;uniform mat4 inv;uniform vec2 shift,from;uniform vec3 box;uniform float clock,speed;varying vec2 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){float d=texture2D(tDepth,v).r;if(d>.9999999){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec4 p=inv*vec4(v*2.-1.,d*2.-1.,1.);p.xyz/=p.w;vec2 w=p.xz+shift;vec2 g=(w-box.xy)/(2.*box.z)+.5;float inside=step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.);
 float h=p.y-texture2D(ground,g).r;float far=length(w-from);
 // The wave slows a little for each block, so that no two houses are quite together.
 float late=hash(floor(w/14.))*.35;float t=clock-pow(far/1000.,.80)*1000./speed-late;float rise=t<=0.?-1.:46.*(1.-exp(-t*1.15))*smoothstep(0.,.5,t)-.2;
 if(inside<.5)rise=t>0.?99.:-1.;
 float a=smoothstep(-.35,.35,rise-max(h,0.));float edge=exp(-abs(rise-h)/1.1)*step(.6,h)*step(0.,t)*exp(-t*.9);float foot=exp(-pow((t-.12)*7.,2.))*.55*step(h,.8);
 gl_FragColor=vec4(a,clamp(edge+foot,0.,1.),0.,1.);}`}));quad.frustumCulled=false;const flat=new T.Scene();flat.add(quad);const eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
const put=()=>{depthU.value=window.__depthOf.now;const r=A.renderer;r.getDrawingBufferSize(size.value);const [x,z]=A.floatingOrigin.worldToLocalXZ(0,0);scene.position.set(x,0,z);scene.updateMatrixWorld(true);shift.value.set(-x,-z);A.camera.updateMatrixWorld();inv.value.copy(A.camera.projectionMatrix).invert().premultiply(A.camera.matrixWorld)};
const paint=(s,c)=>{const r=A.renderer,auto=r.autoClear,col=r.getClearColor(new T.Color()),al=r.getClearAlpha(),info=r.info.autoReset;r.setRenderTarget(null);r.setClearColor(0,1);r.autoClear=false;r.clear(true,true,false);const n=r.shadowMap.needsUpdate,u=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.render(s,c);r.shadowMap.autoUpdate=u;r.shadowMap.needsUpdate=n;r.autoClear=auto;r.setClearColor(col,al)};
window.__layer={lines:t=>{put();clock.value=t;paint(scene,A.camera)},mask:t=>{put();clock.value=t;paint(flat,eye)}};window.__lineU=mat.uniforms;window.__maskU=quad.material.uniforms;
// bare ground: only the land, and no shadows of what is gone
const keep=new Set(['attica-terrain-and-sea']),cs=A.cityShadow,upd=cs.update;
window.__bare=on=>{const W=A.worldRoot;if(on&&!window.__off){window.__off=W.children.filter(o=>!keep.has(o.name)&&!o.isLight);for(const o of window.__off)W.remove(o)}else if(!on&&window.__off){for(const o of window.__off)W.add(o);window.__off=null}cs.update=on?()=>{cs.uniforms.acEnabled.value=0}:upd;A.renderer.shadowMap.needsUpdate=true;return W.children.length};
return {paths:paths.length,count,tri:idx.length/3,origin:A.floatingOrigin.worldToLocalXZ(0,0),err:null};
