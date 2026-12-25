// Small things made all round: terracottas, bronzes, herms, Hekataia, roof ornaments, ornaments of ships.
// All come in one pressed file from pipeline/reliefs/small.py, each at three grades. The little ones of a grade share
// ONE draw call, whatever they are: the corners lie in a texture and every piece reads its own. The large ones
// (herms and the like) are drawn kind by kind, so that they throw a shadow.
// Which type each follows, and how sure it is, stands in src/data/small-types.js. Nothing here is ever mirrored.
import {at as addressOf} from '../core/address.js';
import {BufferAttribute,BufferGeometry,DataTexture,DynamicDrawUsage,Group,InstancedBufferAttribute,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,NearestFilter,Quaternion,RGBAIntegerFormat,Sphere,UnsignedIntType,UnsignedShortType,Vector3} from 'three';
import {readWalk,readPlace,readChannel,unfold} from './mesh-code.js';
import {declareRole} from '../core/roles.js';

const base=new URL('../../assets/reliefs/',import.meta.url).href;
export const finishes=['clay','bronze','gold','stone','wood'];
export const reach=[11,52,200],most=[7,42,170];   // heights of the piece to the end of each grade, and never beyond so many metres
const LARGE=.55,WIDE=2048,GRADES=3,sites=[];let shop=null,count=0;
// name: see src/data/small-types.js. The place is the middle of its foot; ry turns its face from +z.
// tall: metres (else its usual height). lie: leans back about its foot (−π/2 lies on its back). finish: another stuff than usual.
// worn 0..1: how much paint or gilding is gone. size: metres that decide how far it shows, where its height does not fit.
// With a parent the place is inside that object: it goes when the parent goes, and hides when the parent hides.
export function placeSmall({name,x,y,z,ry=0,lie=0,tall=null,finish=null,worn=null,size=null,cast=true,parent=null}){
  const seed=(Math.sin(++count*12.9898)*43758.5453)%1;
  const s={name,x,y,z,ry,lie,tall,finish,worn:worn??.25+.35*Math.abs(seed),seed:Math.abs(seed),size,cast,parent,level:GRADES,at:null,away:1e9};
  if(tall!=null&&!(tall>0))throw Error('a small thing is never mirrored: '+name);
  sites.push(s);shop?.add();return s;
}
export const smallSites=()=>sites;
export function smallLevel(distance,size,now=GRADES){
  const end=reach.map((r,i)=>Math.min(r*size,most[i]));let n=end.findIndex(r=>distance<r);if(n<0)n=GRADES;
  if(n>now&&distance<end[now]*1.12)n=now;
  return n;
}
// The file: 'SMAL', length of the list, the list, then every thing deflated for itself; its grades are walks over their skin (mesh-code.js).
export async function readList(buffer){
  const head=new DataView(buffer),n=head.getUint32(4,true);if(head.getUint32(0,false)!==0x534d414c)throw Error('not the small things');
  return {list:JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n))),from:8+n};
}
export async function readSmall(buffer,from,entry){
  const raw=new Uint8Array(await new Response(new Blob([new Uint8Array(buffer,from+entry.at,entry.bytes)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());let at=0;
  return entry.levels.map(l=>{
    const n=l.verts,place=new Float32Array(n*3),slope=new Int8Array(n*4),paint=new Uint8Array(n*4),w=readWalk(raw,at,l);at=w.at;
    for(let k=0;k<3;k++){const v=readPlace(raw,at,l.points,w.lead);at+=2*l.points;for(let i=0;i<n;i++)place[i*3+k]=l.lo[k]+(l.hi[k]-l.lo[k])*v[w.home[i]]/l.steps}
    const a=['mean','mean','twin','twin','twin','twin','twin'].map(how=>{const v=readChannel(raw,at,n,w,how);at+=n;return v});
    for(let i=0;i<n;i++){unfold(a[0][i],a[1][i],slope,i*4);for(let k=0;k<3;k++)paint[i*4+k]=a[2+k][i];paint[i*4+3]=a[5][i]*255/127;slope[i*4+3]=a[6][i]*2-126}
    return {place,slope,paint,index:w.index};
  });
}
// One surface for every stuff: 0 clay with white slip and thin colours, 1 bronze, 2 gilding, 3 marble, 4 painted wood.
// Flaking, tarnish and grain are drawn here, finer than the corners stand, and melt away with distance.
const common=/* glsl */`varying vec4 vSmPaint;varying vec3 vSmAt;varying float vSmBend;flat varying vec4 vSmLook;`;
const vertex=/* glsl */`
#ifdef SM_MANY
uniform highp usampler2D smVerts,smIndex;attribute vec4 smFrom;
vec3 smPlace,smSlope;vec4 smColour,smBend;
void smRead(){
  int id=gl_VertexID;uvec4 v=uvec4(0u);
  if(float(id)<smFrom.z){int q=int(smFrom.x)+id;uvec4 e=texelFetch(smIndex,ivec2((q>>2)%${WIDE},(q>>2)/${WIDE}),0);int p=int(smFrom.y)+int(e[q&3]);v=texelFetch(smVerts,ivec2(p%${WIDE},p/${WIDE}),0);}
  smPlace=vec3(float(v.x&65535u)/65535.*4.-2.,float(v.x>>16)/65535.*1.25,float(v.y&65535u)/65535.*4.-2.);
  vec3 n=vec3(float((v.y>>16)&255u),float(v.y>>24),float(v.w&255u))/127.5-1.;smSlope=normalize(n+vec3(0.,0.,1e-5));
  smColour=vec4(float(v.z&255u),float((v.z>>8)&255u),float((v.z>>16)&255u),float(v.z>>24))/255.;smBend=vec4(0.,0.,0.,float((v.w>>8)&255u)/127.5-1.);
}
#else
attribute vec4 smColour,smBend;
#endif
attribute vec4 smLook;`+common;
const fragment=common+/* glsl */`
float smGloss,smMetal;
float smHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float smNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(smHash(i),smHash(i+vec3(1,0,0)),f.x),mix(smHash(i+vec3(0,1,0)),smHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(smHash(i+vec3(0,0,1)),smHash(i+vec3(1,0,1)),f.x),mix(smHash(i+vec3(0,1,1)),smHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void smSurface(inout vec3 c){
  float kind=vSmLook.x,worn=vSmLook.y,seed=vSmLook.z,tall=vSmLook.w,open=vSmPaint.a,big=max(1.,tall/.30);
  c=pow(vSmPaint.rgb,vec3(2.2));vec3 q=vSmAt+seed*vec3(7.3,3.1,5.7);float px=length(fwidth(vSmAt));
  float s1=.016*big,s2=.0045*big,f1=1.-smoothstep(.35,1.1,px/s1),f2=1.-smoothstep(.35,1.1,px/s2);
  float a=mix(.5,smNoise(q/s1),f1),b=mix(.5,smNoise(q/s2),f2),w=a*.62+b*.38;
  smMetal=0.;smGloss=.86;
  // Paint is rubbed from what stands out: edges, knees, noses, the rim of the plate. It goes in fine crumbs and stays in the
  // hollows. rub is high on the ridges; edge says how much of it this piece has seen.
  float bend=vSmBend,rub=.62*bend+.50*open-.42+.42*(a-.5)+.62*(b-.5);
  if(kind<.5||kind>3.5){
    vec3 under=kind<.5?mix(vec3(.42,.155,.066),vec3(.50,.235,.115),fract(seed*7.)):vec3(.27,.155,.075),slip=kind<.5?vec3(.74,.65,.49):vec3(.60,.50,.36);
    float edge=mix(1.05,.22,worn),thin=smoothstep(edge-.45,edge+.12,rub),lost=smoothstep(edge,edge+.30,rub);
    // Thin colour, streaked by the brush and a little deeper where it ran together.
    float brush=mix(.5,smNoise(vec3(q.x,q.y*.22,q.z)/(.0035*big)),f2);c*=(.90+.20*brush)*mix(.82,1.,smoothstep(.15,.75,open));
    c=mix(c,slip,.55*thin);c=mix(c,under*(.88+.24*b),lost);smGloss=mix(.80,.92,lost);
  }else if(kind<2.5){
    bool gold=kind>1.5;smMetal=gold?1.:.88;
    if(!gold){float green=(1.-smoothstep(.34,.66,open))*smoothstep(.35,.62,a);c*=.80+.40*smoothstep(.55,1.,open);c=mix(c,vec3(.115,.205,.150)*(.7+.6*b),green*(.35+.5*worn));smMetal=mix(.88,.15,green*(.35+.5*worn));smGloss=mix(.36,.62,1.-smoothstep(.45,.95,open)*.8)+.10*(b-.5);}
    else{float e=mix(1.15,.40,worn),bare=smoothstep(e,e+.22,rub);c=mix(c,vec3(.30,.10,.05),bare);smMetal=1.-bare;smGloss=mix(.30,.70,bare)+.08*(b-.5);}
  }else{
    // Marble: sun and rain take the colour from what stands out, and leave a warm skin in the hollows.
    float e=mix(.95,-.30,worn),lost=smoothstep(e-.28,e+.28,rub);c=mix(c,vec3(.775,.715,.605),lost);
    c*=.96+.08*b;c=mix(c,c*vec3(.82,.77,.66),.5*smoothstep(.50,.72,a)*(1.-open));smGloss=.68+.14*(b-.5);
  }
}`;
function surface(m,many){
  m.userData.keepShader=true;m.customProgramCacheKey=()=>'athens-small-2'+(many?'-many':'');if(many)m.defines={...m.defines,SM_MANY:1};
  m.onBeforeCompile=s=>{
    if(many)Object.assign(s.uniforms,m.userData.sm);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vertex)
      .replace('#include <beginnormal_vertex>',many?'smRead();vec3 objectNormal=smSlope;':'#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>',(many?'vec3 transformed=smPlace;':'#include <begin_vertex>')+'\nvSmPaint=smColour;vSmBend=smBend.w;vSmLook=smLook;vSmAt=transformed*smLook.w;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+fragment).replace('#include <map_fragment>','smSurface(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=smGloss;').replace('#include <metalnessmap_fragment>','float metalnessFactor=smMetal;')
      // The hollows get back what their own sides throw into them, warm (as in gallery.js); the finish pass adds no shade of its own.
      .replace('#include <aomap_fragment>',`float smOpen=mix(.22,1.,vSmPaint.a);{vec3 k=min(material.diffuseContribution,vec3(.9)),x=2.0404*k-.3324,y=-4.7951*k+.6417,z=2.7552*k+.6903;
      reflectedLight.indirectDiffuse*=max(vec3(smOpen),((smOpen*x+y)*smOpen+z)*smOpen);reflectedLight.indirectSpecular*=mix(.12,1.,smOpen*smOpen);}
      reflectedLight.directDiffuse*=mix(.60,1.,smoothstep(.10,.65,smOpen));reflectedLight.directSpecular*=smoothstep(.15,.7,smOpen);`)
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=.25;');
  };
  return m;
}
const spot=new Matrix4(),home=new Matrix4(),turn=new Quaternion(),tip=new Quaternion(),X=new Vector3(1,0,0),Y=new Vector3(0,1,0),where=new Vector3(),scale=new Vector3();
// Where it stands in the world. A parent that is gone takes it along; one that is out of sight hides it.
function settle(s,world){
  if(s.parent){
    let o=s.parent,seen=true;while(o&&o!==world){seen&&=o.visible;o=o.parent}
    if(!o)return s.at?'gone':'waits';
    s.gone=0;if(!seen)return 'hidden';
    if(s.at)return 'set';
    s.parent.updateWorldMatrix(true,false);home.copy(world.matrixWorld).invert().multiply(s.parent.matrixWorld);if(home.determinant()<0){console.error('a small thing stands on a mirrored object: '+s.name);s.gone=99;return 'gone'}
  }else if(s.at)return 'set';else home.identity();
  turn.setFromAxisAngle(Y,s.ry).multiply(tip.setFromAxisAngle(X,s.lie));spot.compose(where.set(s.x,s.y,s.z),turn,scale.setScalar(1));
  s.at=new Matrix4().multiplyMatrices(home,spot);return 'set';
}
export function mountSmall(engine){
  if(shop)return shop;
  const root=declareRole(new Group(),{front:'own'});root.name='small-things';const stats={near:0,middle:0,far:0,large:0,triangles:0,bytes:0};
  const eye=new Vector3(),M=new Matrix4(),kinds=new Map();let state='closed',dirty=true,tick=0,buffer,tables,crowd=null,todo=[];
  engine.addWorld(root);
  const look=(s,k)=>[finishes.indexOf(s.finish??k.kind),s.worn,s.seed,s.tall??k.tall];
  async function open(){
    state='opening';
    try{
      const r=await fetch(addressOf(base+'small.bin'));if(!r.ok)throw Error(r.status);buffer=await r.arrayBuffer();stats.bytes=buffer.byteLength;
      const {list,from}=await readList(buffer);let v=0,i=0;
      for(const e of list){const k={...e,large:e.tall>LARGE,ready:false,from:[]};kinds.set(e.name,k);if(!k.large)for(const l of e.levels){k.from.push([i,v,l.index]);v+=l.verts;i+=l.index+3&~3}}
      const verts=new Uint32Array(Math.ceil(v/WIDE)*WIDE*4),index=new Uint16Array(Math.ceil(i/4/WIDE)*WIDE*4);
      tables=[[verts,UnsignedIntType,'RGBA32UI'],[index,UnsignedShortType,'RGBA16UI']].map(([a,type,inner])=>{const t=new DataTexture(a,WIDE,a.length/4/WIDE,RGBAIntegerFormat,type);t.internalFormat=inner;t.minFilter=t.magFilter=NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t});
      todo=list.map(e=>async()=>{const k=kinds.get(e.name),levels=await readSmall(buffer,from,e);k.large?enlarge(k,levels):write(k,levels);k.ready=true});
      for(const s of sites)if(!kinds.has(s.name))console.warn('no such small thing',s.name);
      state='filling';for(const job of todo){await job();await new Promise(done=>setTimeout(done,8))}
      for(const t of tables){t.needsUpdate=true;engine.renderer.initTexture(t)}buffer=null;state='open';dirty=true;
    }catch(e){console.warn('small things',e.message);state='failed'}
  }
  function write(k,levels){
    const [verts,index]=tables.map(t=>t.image.data),u16=x=>Math.max(0,Math.min(65535,Math.round(x*65535)));
    levels.forEach(({place,slope,paint,index:ix},l)=>{
      const [i0,v0]=k.from[l];index.set(ix,i0);
      for(let i=0;i<place.length/3;i++){const o=(v0+i)*4,b=j=>Math.round((slope[i*4+j]/127+1)*127.5)&255;
        verts[o]=(u16((place[i*3]+2)/4)|u16(place[i*3+1]/1.25)<<16)>>>0;verts[o+1]=(u16((place[i*3+2]+2)/4)|b(0)<<16|b(1)<<24)>>>0;
        verts[o+2]=(paint[i*4]|paint[i*4+1]<<8|paint[i*4+2]<<16|paint[i*4+3]<<24)>>>0;verts[o+3]=b(2)|b(3)<<8}
    });
  }
  function enlarge(k,levels){
    k.meshes=[];k.levels=levels.map(({place,slope,paint,index})=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(place,3));g.setAttribute('normal',new BufferAttribute(slope,4,true));g.setAttribute('smColour',new BufferAttribute(paint,4,true));g.setAttribute('smBend',new BufferAttribute(slope,4,true));g.setIndex(new BufferAttribute(index,1));g.computeBoundingBox();g.computeBoundingSphere();return g});
  }
  const lone=surface(new MeshStandardMaterial({name:'Small things · large'}),false);
  // A first, empty drawing of both, so that their programs are made while the page loads.
  const point=new BufferGeometry();for(const [n,w] of [['position',3],['normal',3],['smColour',4],['smBend',4],['smLook',4]])point.setAttribute(n,new BufferAttribute(new Float32Array(3*w),w));
  const seed=new Mesh(point,lone);seed.name='small:seed';seed.frustumCulled=false;seed.userData.castShadow=false;root.add(seed);
  function pool(level,need){
    crowd??=[];let m=crowd[level];if(m&&m.instanceMatrix.count>=need||!need)return m;
    const most=Math.max(...[...kinds.values()].filter(k=>!k.large).map(k=>k.levels[level].index)),n=Math.max(12,Math.ceil(need*1.5)),g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Uint8Array(most*4),4));g.setAttribute('normal',new BufferAttribute(new Int8Array(most*4),4,true));g.boundingSphere=new Sphere(new Vector3(),1e6);
    for(const a of ['smFrom','smLook'])g.setAttribute(a,new InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(DynamicDrawUsage));
    const material=crowd.material??=(()=>{const q=new MeshStandardMaterial({name:'Small things'});q.userData.sm={smVerts:{value:tables[0]},smIndex:{value:tables[1]}};return surface(q,true)})();
    if(m){root.remove(m);m.geometry.dispose();m.dispose()}
    m=crowd[level]=new InstancedMesh(g,material,n);m.name='small:grade'+level;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.userData.castShadow=false;root.add(m);return m;
  }
  function herd(k,level,need){
    let m=k.meshes[level];if(m&&m.instanceMatrix.count>=need||!need)return m;
    const f=k.levels[level],n=Math.max(4,Math.ceil(need*1.5)),g=new BufferGeometry();for(const a in f.attributes)g.setAttribute(a,f.attributes[a]);g.setIndex(f.index);g.boundingBox=f.boundingBox;g.boundingSphere=f.boundingSphere;
    g.setAttribute('smLook',new InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(DynamicDrawUsage));
    if(m){root.remove(m);m.dispose()}m=k.meshes[level]=new InstancedMesh(g,lone,n);m.name='small:'+k.name+':'+level;m.receiveShadow=true;root.add(m);return m;
  }
  function refresh(){
    dirty=false;stats.near=stats.middle=stats.far=stats.large=stats.triangles=0;const rows=[[],[],[]],herds=new Map();
    for(const s of sites){
      if(s.level>=GRADES||!s.at||s.hidden)continue;const k=kinds.get(s.name);if(!k)continue;
      stats.triangles+=k.levels[s.level].index?.count/3||k.levels[s.level].index/3||0;
      if(k.large){const id=k.name+s.level;if(!herds.has(id))herds.set(id,[k,s.level,[]]);herds.get(id)[2].push(s)}else rows[s.level].push(s);
    }
    const put=(m,i,s,k)=>{const h=s.tall??k.tall;M.copy(s.at).scale(scale.setScalar(h));m.setMatrixAt(i,M);m.geometry.attributes.smLook.setXYZW(i,...look(s,k))};
    rows.forEach((list,level)=>{const m=pool(level,list.length);if(!m)return;list.forEach((s,i)=>{const k=kinds.get(s.name);put(m,i,s,k);const f=k.from[level];m.geometry.attributes.smFrom.setXYZW(i,f[0],f[1],f[2],0)});
      m.count=list.length;m.visible=list.length>0;m.instanceMatrix.needsUpdate=m.geometry.attributes.smLook.needsUpdate=m.geometry.attributes.smFrom.needsUpdate=true});
    [stats.near,stats.middle,stats.far]=rows.map(r=>r.length);
    for(const k of kinds.values())if(k.large&&k.ready)for(let level=0;level<GRADES;level++){
      const list=herds.get(k.name+level)?.[2]??[],m=herd(k,level,list.length);if(!m)continue;stats.large+=list.length;
      list.forEach((s,i)=>put(m,i,s,k));m.count=list.length;m.visible=list.length>0;m.castShadow=level<2&&list.some(s=>s.cast);m.boundingSphere=null;m.instanceMatrix.needsUpdate=m.geometry.attributes.smLook.needsUpdate=true;
    }
    if(stats.near+stats.middle+stats.far+stats.large)seed.visible=false;
  }
  engine.onUpdate(()=>{
    if(tick++%6!==3&&!dirty)return;
    eye.copy(engine.camera.position).sub(engine.worldRoot.position);const watch=tick%30<6;
    for(let i=sites.length-1;i>=0;i--){
      const s=sites[i];   // a room that was cleared away takes its things along
      if(!s.at||watch){const w=settle(s,engine.worldRoot);if(w==='waits')continue;const h=w!=='set';if(!!s.hidden!==h){s.hidden=h;dirty=true}if(w==='gone'&&(s.gone=(s.gone??0)+1)>40){sites.splice(i,1);continue}if(!s.at)continue}
      const tall=s.tall??kinds.get(s.name)?.tall??.2,e=s.at.elements;s.away=Math.hypot(eye.x-e[12],eye.y-e[13]-tall*.5,eye.z-e[14]);
      if(state==='closed'&&s.away<260)open();
      const n=smallLevel(s.away,s.size??tall,s.level);if(n!==s.level){s.level=n;dirty=true}
    }
    if(dirty&&state==='open')refresh();
  });
  shop={root,stats,kinds,add(){dirty=true},get state(){return state}};return engine.small=shop;
}
