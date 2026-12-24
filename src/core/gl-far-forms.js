// Lighter forms for things drawn smaller than their own detail. A distant
// column has more triangles than pixels. Each form knows how far it strays
// from the original, and is used only while that is under half a pixel, and
// under half a texel of the sun's map if it throws a shadow there.
import {BufferAttribute,BufferGeometry,Matrix4,Sphere,Vector3} from 'three/webgpu';
import {moduleWorker} from './module-worker.js';
import {roleOf} from './roles.js';
import {session} from './session.js';
import {finishOf} from '../materials/finish.js';

const PIXEL=.5,SHADOW=.028,SHADE=.02,SPECK=1.5,SMALLEST=60,WORTH=3500,LARGEST=300000,FLIGHT=3;
// The ground has its own way of growing simpler. Of the waters only the long
// ribbons of rivers and drains are heavy enough to be worth it.
const ribbon=new Set(['river','drain',undefined]);
const never=mesh=>{const r=roleOf(mesh);return r.whole||r.ground==='core'||r.ground==='macro'||!ribbon.has(r.water)||!ribbon.has(finishOf(mesh.material,mesh).water)};

export function suits(mesh){
  const g=mesh.geometry,m=mesh.material,p=g?.attributes.position;
  if(!p||(g.index?.count??p.count)>LARGEST*3||Array.isArray(m)||g.isInstancedBufferGeometry||g.drawRange.start||g.drawRange.count!==Infinity)return false;
  if(mesh.isSkinnedMesh||mesh.isBatchedMesh||mesh.morphTexture||mesh.morphTargetInfluences||m.alphaTest>0||m.displacementMap||never(mesh))return false;
  for(const name in g.attributes)if(g.attributes[name].isInstancedBufferAttribute||g.attributes[name].data?.isInstancedInterleavedBuffer)return false;
  return (g.index?.count??p.count)>=SMALLEST*3;
}

// Plain copies for the worker, made in steps: a large mesh takes many frames.
export function* packing(g){
  const STEP=2048;
  const p=g.attributes.position,index=g.index,total=p.count,parts=[];
  // Sections of a district share one large buffer. Take only what they use.
  const order=new Uint32Array(index?index.count:total-total%3);let back=null,n=total;
  if(!index)for(let i=0;i<order.length;i++)order[i]=i;
  else if(order.length>=total*3)order.set(index.array.subarray(0,order.length));
  else{
    const place=new Int32Array(total).fill(-1),from=index.array;back=new Uint32Array(Math.min(total,order.length));n=0;yield;
    for(let i=0;i<order.length;i++){if(i%8192===8191)yield;const v=from[i];if(place[v]<0){back[n]=v;place[v]=n++}order[i]=place[v]}
    back=back.slice(0,n);
  }
  yield;
  const read=function*(a,k){
    if(!back&&a.array instanceof Float32Array&&!a.isInterleavedBufferAttribute&&a.itemSize===k)return a.array.slice(0,k*n);
    const out=new Float32Array(k*n),from=a.array;
    if(!a.isInterleavedBufferAttribute&&!a.normalized&&!(from instanceof Uint16Array&&a.isFloat16BufferAttribute)){
      const w=a.itemSize;for(let i=0;i<n;i++){if(i%8192===8191)yield;const v=w*(back?back[i]:i);for(let j=0;j<k;j++)out[k*i+j]=from[v+j]}
      return out;
    }
    for(let i=0;i<n;i++){if(i%STEP===STEP-1)yield;const v=back?back[i]:i;for(let j=0;j<k;j++)out[k*i+j]=a.getComponent(v,j)}
    return out;
  };
  for(const name of ['normal','color','uv'])if(g.attributes[name]){const k=name==='uv'?2:3;parts.push([yield* read(g.attributes[name],k),k]);yield}
  const stride=parts.reduce((s,[,k])=>s+k,0)||1,extra=new Float32Array(stride*n);let at=0;
  for(const [a,k] of parts){for(let i=0;i<n;i++){if(i%STEP===STEP-1)yield;for(let j=0;j<k;j++)extra[stride*i+at+j]=a[k*i+j]}at+=k}
  yield;
  if(!g.boundingSphere)g.computeBoundingSphere();
  return {index:order,back,total,position:yield* read(p,3),extra,stride,weights:Array(stride).fill(.035),radius:g.boundingSphere.radius};
}

export function pack(g){const w=packing(g);for(;;){const s=w.next();if(s.done)return s.value}}

// Nearly every shape can go over as it is: lists are copied whole, in a blink,
// and the worker sorts them out. Null for the few that have to be read piece by
// piece here, and for those with more than `most` corners, which would hold up
// the walker. `lo` is the first vertex sent.
export function freight(g,most=Infinity){
  const p=g.attributes.position,index=g.index,total=p.count,names=['position','normal','color','uv'].filter(k=>g.attributes[k]);let lo=0,hi=total-1;
  for(const k of names){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute||a.isInstancedBufferAttribute||a.itemSize<(k==='uv'?2:3)||a.count<total)return null}
  if(index&&index.count<total*3){
    const from=index.array;lo=total;hi=0;for(let i=0,n=index.count;i<n;i++){const v=from[i];if(v<lo)lo=v;if(v>hi)hi=v}
    if(hi<lo||hi-lo>4*index.count)return null;
  }
  if(hi-lo>=most)return null;
  if(!g.boundingSphere)g.computeBoundingSphere();
  const lists={},buffers=[],copy=(a,from,to)=>{const l=a.slice(from,to);buffers.push(l.buffer);return l};
  for(const k of names){const a=g.attributes[k],w=a.itemSize;lists[k]={list:copy(a.array,w*lo,w*(hi+1)),w,normalized:a.normalized}}
  return {job:{raw:true,lists,index:index?copy(index.array,0,index.count):null,lo,total,radius:g.boundingSphere.radius},buffers};
}

export function createFarForms({start=()=>moduleWorker('./far-forms-worker.js',import.meta.url),made=null}={}){
  const known=new WeakMap(),specks=new WeakMap(),casters=[],NONE=[],SLICE=1.2,records=new WeakMap(),waiting=new Map(),fits=new WeakMap();
  const flying=new Map(),queued=g=>work?.g===g;
  const ball=new Sphere(),middle=new Vector3();
  const eye=new Vector3(),here=new Vector3(),lastEye=new Vector3(1e9,0,0),inverse=new Matrix4();
  const workers=[],HELP=Math.max(1,Math.min(3,((globalThis.navigator?.hardwareConcurrency??4)-4)>>1));
  let failed=false,started=false,work=null,frame=0,id=0;
  const stats={forms:0,used:0,saved:0,waiting:0};
  const fail=()=>{failed=true;for(const w of workers)w.terminate();workers.length=0;waiting.clear();flying.clear();work=null};
  // Several small meshes a frame or one large mesh over many. The worker always
  // has the next ones at hand, or a district would take minutes.
  function pump(){
    if(!workers.length)return;
    const until=performance.now()+(session.leisure?7:session.playable?SLICE/2:SLICE);
    do{
      if(!work){
        if(flying.size>=workers.length*(session.leisure?2*FLIGHT:FLIGHT)||!waiting.size)return;
        let best;for(const [g,want] of waiting)if(!best||want>best[1])best=[g,want];
        waiting.delete(best[0]);
        let whole=null;try{whole=freight(best[0],session.playable&&!session.leisure?30000:Infinity)}catch{known.set(best[0],[]);continue}
        if(whole){send(best[0],whole.job,whole.buffers);continue}
        work={g:best[0],steps:packing(best[0])};
      }
      let s;try{s=work.steps.next()}catch{known.set(work.g,[]);work=null;continue}
      if(!s.done)continue;
      const job=s.value,g=work.g;work=null;
      send(g,job,[job.index.buffer,job.position.buffer,job.extra.buffer,...job.back?[job.back.buffer]:[]]);
    }while(performance.now()<until);
  }
  function send(g,job,buffers){flying.set(job.id=++id,g);workers[id%workers.length].postMessage(job,buffers)}
  function begin(){
    started=true;
    for(let i=0;i<HELP;i++)Promise.resolve().then(start).then(w=>{
      if(failed)return w.terminate();
      w.onerror=e=>{e.preventDefault?.();fail()};
      w.onmessage=({data})=>{
        const g=flying.get(data.id);flying.delete(data.id);if(g)accept(g,data.forms);
      };
      workers.push(w);
    }).catch(fail);
  }
  function accept(g,forms){
    const levels=forms.map(({error,index})=>{
      const far=new BufferGeometry();
      for(const name in g.attributes)far.setAttribute(name,g.attributes[name]);
      far.setIndex(new BufferAttribute(index,1));made?.(far.index);
      far.boundingSphere=g.boundingSphere;far.boundingBox=g.boundingBox;far.userData=g.userData;
      return {error,geometry:far,count:index.length};
    });
    known.set(g,levels);stats.forms+=levels.length;
    if(levels.length)g.addEventListener('dispose',()=>{known.delete(g);for(const l of levels)l.geometry.dispose()});
  }
  // Too small for a pixel from here. Glowing and see-through things carry
  // further than their size, and an odd mesh may be larger than its sphere.
  const plain=m=>{
    const a=m.material;if(Array.isArray(a)||a.transparent||a.depthWrite===false||a.emissiveMap||!m.frustumCulled||m.children.length)return false;
    if(a.emissive&&a.emissiveIntensity*(a.emissive.r+a.emissive.g+a.emissive.b)>.02)return false;
    if(m.isSkinnedMesh||m.isBatchedMesh||m.morphTexture||m.morphTargetInfluences||a.displacementMap||m.geometry.isInstancedBufferGeometry)return false;
    for(const name in m.geometry.attributes)if(m.geometry.attributes[name].isInstancedBufferAttribute||m.geometry.attributes[name].data?.isInstancedInterleavedBuffer)return false;
    const r=roleOf(m);return !r.whole&&(!r.moves||r.moves==='door')&&!r.ground&&!r.water;
  };
  const largest=m=>{
    const s=m.matrixWorld.getMaxScaleOnAxis();if(!m.isInstancedMesh)return s;
    const a=m.instanceMatrix.array;let k=0;
    for(let i=0,o=0;i<m.count;i++,o+=16)k=Math.max(k,a[o]**2+a[o+1]**2+a[o+2]**2,a[o+4]**2+a[o+5]**2+a[o+6]**2,a[o+8]**2+a[o+9]**2+a[o+10]**2);
    return s*Math.sqrt(k);
  };
  // The error that nobody can see on the nearest copy, in the geometry's own units.
  function room(m,g,focal,sunny){
    const s=m.matrixWorld.getMaxScaleOnAxis(),{center:c,radius:r}=g.boundingSphere;
    const local=here.copy(eye).applyMatrix4(inverse.copy(m.matrixWorld).invert());
    const one=(x,y,z,k)=>{
      const d=Math.max(0,Math.sqrt((x-local.x)**2+(y-local.y)**2+(z-local.z)**2)-r*k)*s;let e=PIXEL*d/focal;
      // Only a copy that the sun's map reaches has to fit its texels too.
      if(sunny&&e>SHADOW){ball.center.copy(middle.set(x,y,z)).applyMatrix4(m.matrixWorld);ball.radius=r*k*s+3;if(sunny.intersectsSphere(ball))e=SHADOW}
      return e/(k*s);
    };
    if(!m.isInstancedMesh)return one(c.x,c.y,c.z,1);
    const a=m.instanceMatrix.array;let least=Infinity;
    for(let i=0,o=0;i<m.count;i++,o+=16){
      const k=Math.sqrt(Math.max(a[o]**2+a[o+1]**2+a[o+2]**2,a[o+4]**2+a[o+5]**2+a[o+6]**2,a[o+8]**2+a[o+9]**2+a[o+10]**2));
      if(!k)continue;
      const e=one(a[o]*c.x+a[o+4]*c.y+a[o+8]*c.z+a[o+12],a[o+1]*c.x+a[o+5]*c.y+a[o+9]*c.z+a[o+13],a[o+2]*c.x+a[o+6]*c.y+a[o+10]*c.z+a[o+14],k);
      if(e<least)least=e;if(!least)break;
    }
    return least;
  }
  return {stats,accept,get failed(){return failed},
    /** Its lists will not be read here again: its forms are made, or it is
        unfit, or too light in as many copies as there can be. */
    settled(g,copies=1){return failed||known.has(g)||fits.get(g)===false||
      fits.has(g)&&!queued(g)&&!waiting.has(g)&&(g.index?.count??g.attributes.position.count)*copies<WORTH*3},
    /** Called for each eye view, with the meshes that are about to be drawn. */
    choose(lists,camera,focal,sun,switched,hidden=null){
      frame++;stats.used=stats.saved=stats.specks=0;casters.length=0;
      eye.setFromMatrixPosition(camera.matrixWorld);
      const jumped=eye.distanceToSquared(lastEye)>1;lastEye.copy(eye);
      for(const list of lists)for(let i=0;i<list.length;i++){
        const m=list[i],g=m.geometry;
        if(!m.visible||m.isInstancedMesh&&!m.count)continue;
        let ok=fits.get(g);if(ok===undefined)fits.set(g,ok=suits(m));
        if(m.userData.actorEnvelope)continue;
        let speck=specks.get(m);if(speck===undefined)specks.set(m,speck=!!hidden&&plain(m));
        if(!ok&&!speck)continue;
        let q=records.get(m);
        if(!q){records.set(m,q={mesh:m,source:g,previous:g,geometry:g,room:0,level:-1,shade:-1,hide:false,turn:i%6});q.new=true}
        const full=g.index?.count??g.attributes.position.count,copies=m.isInstancedMesh?m.count:1;
        if(q.new||jumped||q.source!==g||(frame+q.turn)%6===0||q.hide&&(q.version!==m.instanceMatrix?.version||q.count!==m.count)){
          if(!g.boundingSphere)g.computeBoundingSphere();
          const lit=m.castShadow&&sun?.castShadow?sun.shadow.getFrustum():null,sunny=lit?.intersectsObject(m)?lit:null;
          if(q.source!==g)q.level=-1;
          q.source=q.previous=g;q.new=false;q.version=m.instanceMatrix?.version;q.count=m.count;q.room=room(m,g,focal,sunny);
          const size=2*g.boundingSphere.radius*PIXEL/q.room,within=roleOf(m).indoors;
          q.hide=speck&&size<SPECK*(q.hide?1.1:1)||
            !!hidden&&!sunny&&!!within&&middle.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld).distanceTo(eye)>within+g.boundingSphere.radius;
          const levels=ok?known.get(g):NONE;
          if(!levels){
            if(!failed&&(q.room>g.boundingSphere.radius*.004||sunny)&&full*copies>=WORTH*3){
              if(!started)begin();
              if(!queued(g))waiting.set(g,Math.max(waiting.get(g)??0,full*copies));
            }
            q.level=-1;
          }else{
            let level=-1;for(let k=0;k<levels.length;k++)if(q.room>levels[k].error*(k<=q.level?1:1.15))level=k;
            q.level=level;q.shade=-1;
            if(sunny&&levels.length){const most=SHADE/largest(m);for(let k=0;k<levels.length;k++)if(levels[k].error<most)q.shade=k}
          }
          q.sunny=!!sunny;
        }
        if(q.hide){hidden.push(m);m.visible=false;stats.specks++;continue}
        if(q.sunny&&q.shade>q.level)casters.push(q);
        if(q.level<0)continue;
        const far=known.get(g)?.[q.level];if(!far)continue;
        q.geometry=far.geometry;m.geometry=far.geometry;switched.push(q);
        stats.used++;stats.saved+=(full-far.count)/3*copies;
      }
      stats.waiting=waiting.size+flying.size+(work?1:0);
      pump();
    },
    /** For the sun's map alone: a texel is coarser than a near thing's detail. */
    shade(){
      const changed=[];
      for(const q of casters){
        const m=q.mesh,levels=known.get(q.source),far=levels?.[q.shade];
        if(!far||m.geometry!==q.source&&m.geometry!==levels[q.level]?.geometry)continue;
        changed.push([m,m.geometry]);m.geometry=far.geometry;
      }
      return ()=>{for(const [m,g] of changed)m.geometry=g};
    }};
}
