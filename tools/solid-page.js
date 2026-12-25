// Runs in the city's page, for tools/bake-solids.mjs. Goes from square to
// square, looks at what is really drawn there, and says how much grass stands on
// stone. Counting, not planning: it reads the finished scene.
import * as T from 'three';
import {Scan} from './solid-scan.js';
import {tidy} from './solid-outline.js';
import {grassGround} from '../src/plants/grass-ground.js';
import {solidAt} from '../src/world/solid-ground.js';
import {roleOf} from '../src/core/roles.js';
const S=64,CELL=.125,n=S/CELL,M=S*2+2,DEAD=-1e5,painted=new Map();
let sample=null,target=null;
const text=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)};

// The ground shader paints bare rock on steep soil. Draw the square from above with that answer as its colour.
function rockPicture(s){
  const {renderer:R,worldRoot}=window.__ATHENS,scene=new T.Scene(),cam=new T.OrthographicCamera(-S/2,S/2,S/2,-S/2,1,900),o=worldRoot.position,high=window.__heightAt;
  const y=Math.max(...[[.5,.5],[.1,.1],[.9,.9],[.1,.9],[.9,.1]].map(([a,b])=>high(s.x0+a*S,s.z0+b*S)));
  cam.position.set(s.x0+S/2+o.x,y+400+o.y,s.z0+S/2+o.z);cam.up.set(0,0,-1);cam.lookAt(s.x0+S/2+o.x,y+o.y,s.z0+S/2+o.z);cam.updateMatrixWorld();
  for(const m of [...s.meshes.soil,...s.meshes.solid]){
    const r=roleOf(m);if(!r.ground||r.ground==='outcrop'&&!/meadow-patch/.test(m.name))continue;
    const old=m.material;
    if(!painted.has(old)){
      const c=old.clone();c.onBeforeCompile=(q,r)=>{
        old.onBeforeCompile(q,r);if(!q.fragmentShader.includes('float arTurfed=0.;'))console.error('no landscape shader in '+old.name);
        q.fragmentShader=q.fragmentShader.replace('float arTurfed=0.;','float arTurfed=0.;vec4 arClass=vec4(0.);').replace('arTurfed=gtTurf;','arTurfed=gtTurf;arClass=vec4(cliff,outcrop,gtTurf,1.);').replace(/}\s*$/,'gl_FragColor=arClass;}');
      };
      c.customProgramCacheKey=()=>'rock-audit/'+old.customProgramCacheKey();c.transparent=false;c.fog=false;painted.set(old,c);
    }
    const mat=painted.get(old),c=m.isInstancedMesh?new T.InstancedMesh(m.geometry,mat,m.count):new T.Mesh(m.geometry,mat);
    if(m.isInstancedMesh){c.instanceMatrix=m.instanceMatrix;c.instanceColor=m.instanceColor;c.count=m.count}
    c.matrixAutoUpdate=false;c.matrix.copy(m.matrixWorld);c.matrixWorld.copy(m.matrixWorld);c.frustumCulled=false;c.layers.mask=1;scene.add(c);
  }
  scene.add(new T.DirectionalLight(0xffffff,1));
  target??=new T.WebGLRenderTarget(n,n,{type:T.UnsignedByteType,colorSpace:T.NoColorSpace});
  const was=[R.getRenderTarget(),R.shadowMap.enabled,R.toneMapping,R.autoClear],px=new Uint8Array(4*n*n),out=new Uint8Array(n*n);
  R.shadowMap.enabled=false;R.toneMapping=T.NoToneMapping;R.autoClear=true;R.setRenderTarget(target);R.setClearColor(0,0);R.clear();R.render(scene,cam);
  R.readRenderTargetPixels(target,0,0,n,n,px);R.setRenderTarget(was[0]);[,R.shadowMap.enabled,R.toneMapping,R.autoClear]=was;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=4*((n-1-j)*n+i);out[j*n+i]=px[p]>128?1:px[p+1]>140?2:0}
  return out;
}

/** tiles: [[i,j,kind],…]. Each gives a line of the count, and a picture for those named in `picture`. */
export async function look({tiles,frames=6,picture=null}){
  const A=window.__ATHENS,high=window.__heightAt,out=[];sample??=grassGround(window.__SWARD.ground);
  for(const [ti,tj,kind] of tiles){
    const x0=ti*S,z0=tj*S,x=x0+S/2,z=z0+S/2,y=high(x,z),t0=performance.now();
    // Be there for a few frames, so that the near stones are drawn and not their stand-ins.
    for(let i=0;i<frames;i++){window.__filmStep(1/60,[x,y+1.7,z],[x+5,y+1.5,z],60,0);await new Promise(r=>setTimeout(r,i<1?20:4))}
    A.batchPass?.restore();
    const t1=performance.now(),s=new Scan(A.worldRoot,x0,z0,S,CELL).ground(),t2=performance.now(),rock=rockPicture(s),t3=performance.now();
    const closed=tidy(s.by.map((v,k)=>v||s.within[k]?1:0),n);
    // The chart of the moving grass, as grass-field.js reads it round the walker.
    const ch=new Float32Array(M*M*4),o=[0,0,0,0];
    for(let j=0;j<M;j++)for(let i=0;i<M;i++){o[0]=DEAD;o[1]=o[2]=o[3]=0;sample(x0+(i-.5)*.5,z0+(j-.5)*.5,o);ch.set(o,4*(j*M+i))}
    let grass=0,on=0,tufts=0,joints=0,rocky=0,solid=0;const cause={},bare={},mark=new Uint8Array(n*n),a=CELL*CELL;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=j*n+i,u=(i+.5)*CELL*2+.5,v=(j+.5)*CELL*2+.5,p=Math.floor(u),r=Math.floor(v),fu=u-p,fv=v-r;if(s.by[k])solid++;
      const q=[4*(r*M+p),4*(r*M+p+1),4*((r+1)*M+p),4*((r+1)*M+p+1)],w=[(1-fu)*(1-fv),fu*(1-fv),(1-fu)*fv,fu*fv];let c=0,h=0,Y=0,sum=0,all=true;
      for(let e=0;e<4;e++){if(ch[q[e]]<-5e4){all=false;continue}sum+=w[e];Y+=w[e]*ch[q[e]];c+=w[e]*ch[q[e]+1];h+=w[e]*ch[q[e]+3]}
      if(sum<=.3)continue;Y/=sum;if(!all)h=0;
      if(!(c>.05)||solidAt(x0+(i+.5)*CELL,z0+(j+.5)*CELL))continue;
      const stand=20*a*Math.sqrt(c),tall=all?Math.max(.05,.5*(.34+.66*h)*(h<.12?.5:1)):.05;
      if(s.by[k]){if(Y+tall*.9>s.top[k]&&Y<s.top[k]+.3){on+=a;tufts+=stand;mark[k]=1;const e=s.names[s.by[k]];cause[e]=(cause[e]??0)+a}continue}
      if(closed[k]){joints+=a;mark[k]=3;continue}
      if(rock[k]){rocky+=a;mark[k]=2;const e=(rock[k]>1?'summit rock':'steep rock')+' on '+s.names[s.earth[k]];bare[e]=(bare[e]??0)+a;continue}
      grass+=c*a;
    }
    const who={},P=s.plants();let planted=0;
    for(const [id,by,px,pz] of P){const e=s.names[id]+' ON '+s.names[by];(who[e]??=[0,[px,pz].map(v=>+v.toFixed(1))])[0]++;if(!/local-flower|wall-ivy|lush-|garden-crop|litter/.test(s.names[id]))planted++}
    // The worst square of four metres.
    let worst=[0,0,0];const W=4/CELL;for(let b=0;b<n;b+=W/2)for(let c=0;c<n;c+=W/2){let t=0;for(let j=b;j<Math.min(n,b+W);j++)for(let i=c;i<Math.min(n,c+W);i++)if(mark[j*n+i]&1)t++;if(t>worst[0])worst=[t,x0+(c+W/2)*CELL,z0+(b+W/2)*CELL]}
    const R=v=>+v.toFixed(2),list=o=>Object.fromEntries(Object.entries(o).filter(e=>e[1]>.04).sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>[k,R(v)]));
    const row={t:[ti,tj,kind],on:R(on),joints:R(joints),tufts:R(tufts),rock:R(rocky),planted,grass:R(grass),solid:R(solid*a),cause:list(cause),bare:list(bare),who:Object.fromEntries(Object.entries(who).sort((a,b)=>b[1][0]-a[1][0]).slice(0,40)),worst:[R(worst[0]*a),worst[1],worst[2]],ms:[t1-t0,t2-t1,t3-t2,performance.now()-t3].map(Math.round)};
    const res={row};
    if(picture?.includes(ti+','+tj)){
      const c=new OffscreenCanvas(n,n),q=c.getContext('2d'),im=q.createImageData(n,n);
      for(let k=0;k<n*n;k++)im.data.set(mark[k]===1?[255,0,0,255]:mark[k]===3?[255,140,0,255]:mark[k]===2?[255,0,255,255]:s.by[k]?[210,200,180,255]:s.soil[k]<-9e3?[0,0,0,255]:rock[k]?[120,120,140,255]:[60,110,60,255],4*k);
      for(const p of P){const k=s.at(p[2],p[3]);im.data.set([0,255,255,255],4*k)}
      q.putImageData(im,0,0);res.png=text(new Uint8Array(await(await c.convertToBlob({type:'image/png'})).arrayBuffer()));
    }
    out.push(res);
  }
  return out;
}
