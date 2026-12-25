// Carved reliefs of many hands: votive slabs, headings of decrees, grave stones, altars.
// Each comes from pipeline/reliefs (posed bodies, cloth that hung on them, heads of museum casts,
// carved into a slab with undercut edges) as a mesh, its paint and its fine slope.
// Files load as the walker comes near; far ones share one small picture and one draw call.
// Which types they follow, and how sure each is, stands in src/data/relief-types.js.
// Nothing here can be turned round like a mirror image: cloaks, shields, pouring hands and words have a side.
import {at as addressOf} from '../core/address.js';
import {BoxGeometry,BufferAttribute,BufferGeometry,Color,DataTexture,DynamicDrawUsage,Group,InstancedBufferAttribute,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace,Vector3,Vector4} from 'three';
import {skyInHollows,sunLoop} from './gallery.js';
import {sunDepthGLSL,sunValues} from './sun-depth.js';
import {inscription} from './relief-letters.js';
import {readChannel,readPlace,readWalk,unfold} from './mesh-code.js';
import {declareRole} from '../core/roles.js';
import {isCut} from '../data/relief-cut.js';

const base=new URL('../../assets/reliefs/',import.meta.url).href;
// Each list is NAME.json with its own small common picture, far-NAME-colour and far-NAME-normal: one draw call each far away.
export const lists=['reliefs','friezes'];
export const reach=[4.2,14,130],most=[6,24,420];   // metres to the end of each level, for a slab one metre high; and never beyond
const aloft=3;   // but a maker who gives this size or more has hung his slabs where nobody comes near (the frieze of the Parthenon, 10 m up): his word counts
const own=6;   // so many slabs, the nearest, are drawn each by itself with the fine mesh; the rest of a kind in one draw
const sites=[],trial=typeof location!=='undefined'&&/[?&]names=/.test(location.search);let library=null;   // trial: the studio looks at any slab
// name: a slab in reliefs.json. The place is the middle of its foot, on its back plane's side: +z comes to the eye.
// scale 1 is the size it was carved at. dye: colours for the ground, first and second garment (null keeps the paint).
// worn 0..1 bares more of the stone where rain and hands reach. text: words for its frame (old: Attic letters, for the state).
// size: metres that decide how far each level reaches, where the height of the slab does not fit. cast false: no shadow in the city's map.
// With a parent, the place is inside that object. `stays:false`: the slab goes when that object is cleared away, and hides with it.
// worn: 0 fresh paint, 1 bare stone. Below 0 it lifts the paint instead (-.5: half as light again), for slabs under a roof
// whose light comes up from a sunlit pavement, which the light probes do not hold.
export function placeRelief({name,x,y,z,ry=0,scale=1,wide=1,dye=null,worn=.15,tone=0xffffff,text=null,old=false,size=null,cast=true,parent=null,stays=true}){
  if(!(scale>0&&wide>0))throw Error('a relief is never mirrored: '+name);
  if(!isCut(name)&&!trial)return null;   // an older slab, still with a sheer edge on a flat ground, is not shown
  const s={name,x,y,z,ry,scale,wide,dye:[0,1,2].map(i=>dye?.[i]==null?null:new Color(dye[i])),worn,tone:new Color(tone),text,old,size,cast,parent,home:stays?null:parent,level:3,mesh:null};
  sites.push(s);library?.add(s);return s;
}
export const reliefSites=()=>sites;
export function reliefLevel(distance,size,now=3){
  const end=reach.map((r,i)=>size<aloft?Math.min(r*size,most[i]):r*size);let n=end.findIndex(r=>distance<r);if(n<0)n=3;
  if(n>now&&distance<end[now]*1.12)n=now;   // hold the present one for a step past its limit
  return n;
}
// The mesh comes pressed: steps from point to point, like bytes together (pipeline/reliefs/pack.py), then deflate.
export async function readRelief(buffer){
  const head=new DataView(buffer),n=head.getUint32(4,true);if(head.getUint32(0,false)!==0x52454c47)throw Error('not a relief');
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n)));
  const body=new Uint8Array(await new Response(new Blob([new Uint8Array(buffer,8+n)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());let at=0;
  const wide=(count,k)=>{const a=new Int32Array(count*k);for(let c=0;c<k;c++)for(let i=0,v=0;i<count;i++){const z=body[at+c*count+i]|body[at+(k+c)*count+i]<<8;v=v+((z>>1)^-(z&1))&65535;a[i*k+c]=v}at+=2*k*count;return a};
  info.levels=info.levels.map(l=>{
    const steps=l.steps??65535,part=l.steps?8192:16384,g=new BufferGeometry(),c=l.verts,p=new Float32Array(c*3),uv=new Uint16Array(c*2),m=new Int8Array(c*4),own=new Uint8Array(c*2);let ix;
    const lie=(i,k,q)=>p[i*3+k]=l.lo[k]+(l.hi[k]-l.lo[k])*q/steps,part01=(x,flip)=>{const q=Math.min(1,Math.max(0,x));return Math.round(65535*(flip?1-q:q))};
    const paper=(i,du,dv)=>{uv[i*2]=part01(p[i*3]/info.w+.5+du/part);uv[i*2+1]=part01(p[i*3+1]/info.h+dv/part,true)};
    if(l.points){   // the newer code: a walk over the skin
      const w=readWalk(body,at,l);at=w.at;ix=w.index;for(let k=0;k<3;k++){const v=readPlace(body,at,l.points,w.lead);at+=2*l.points;for(let i=0;i<c;i++)lie(i,k,v[w.home[i]])}
      const a=[];for(const [how,wide] of [['twin',true],['twin',true],['mean'],['mean'],['like'],['twin']]){a.push(readChannel(body,at,c,w,how,wide));at+=wide?2*c:c}
      for(let i=0;i<c;i++){paper(i,a[0][i],a[1][i]);unfold(a[2][i],a[3][i],m,i*4);own[i*2]=a[4][i]*255/127;own[i*2+1]=a[5][i]*255/127}
    }else{
      const q=wide(c,3),d=wide(c,2);for(let i=0;i<c;i++){for(let k=0;k<3;k++)lie(i,k,q[i*3+k]);paper(i,d[i*2]<<16>>16,d[i*2+1]<<16>>16)}
      for(let k=0;k<5;k++)for(let i=0,v=0;i<c;i++){v=v+body[at++]<<24>>24;if(k<3)m[i*4+k]=v;else own[i*2+k-3]=v*255/127}
      ix=new (c>65535?Uint32Array:Uint16Array)(l.index);for(let i=0,top=0;i<l.index;i++){const v=top-(body[at+i]|body[at+l.index+i]<<8);ix[i]=v;if(v===top)top++}at+=2*l.index;
    }
    if(info.bend)for(let i=0;i<c;i++){const a=p[i*3]/info.bend,r=info.bend+p[i*3+2],C=Math.cos(a),S=Math.sin(a),x=m[i*4],z=m[i*4+2];p[i*3]=r*S;p[i*3+2]=r*C-info.bend;m[i*4]=Math.round(x*C+z*S);m[i*4+2]=Math.round(z*C-x*S)}
    g.setAttribute('position',new BufferAttribute(p,3));g.setAttribute('normal',new BufferAttribute(m,4,true));g.setAttribute('uv',new BufferAttribute(uv,2,true));g.setAttribute('rlOwn',new BufferAttribute(own,2,true));
    g.setIndex(new BufferAttribute(ix,1));g.computeBoundingBox();g.computeBoundingSphere();return g;
  });
  return info;
}
// Near: how much paint lies on a spot is read from where its colour stands between the stone and the ink.
// Another dye takes the place of the ink to the same degree, so wear, runs of rain and shade stay where they were carved.
// Points hidden from the front borrow the colour of a spot of the picture; it is read there, so that a wall runs softly from cloak to ground.
const paintIn=/* glsl */`uniform vec3 rlInk[3];
#ifdef RL_MANY
vec4 rlDye[3],rlTone;vec4 rlOpen(float v){return vec4(pow(floor(mod(vec3(v/65536.,v/256.,v),256.))/255.,vec3(2.2)),step(0.,v));}
void rlLoad(vec3 d,vec2 t){rlDye[0]=rlOpen(d.x);rlDye[1]=rlOpen(d.y);rlDye[2]=rlOpen(d.z);rlTone=vec4(rlOpen(t.x).rgb,t.y);}
#else
uniform vec4 rlDye[3],rlTone;
#endif
const vec3 rlStone=vec3(.8148,.7454,.6239);
vec4 rlPaint(vec4 t){vec3 c=t.rgb;const vec3 Y=vec3(.2126,.7152,.0722);float cover=clamp(1.15-dot(c,Y)/.7538,.12,.85);int k=int(t.a*3.+.5)-1;
  if(k>=0){vec3 ink=rlInk[k],way=ink-rlStone;float d=clamp(dot(c-rlStone,way)/max(dot(way,way),.02),0.,1.);
    if(rlDye[k].a>.5){float shade=clamp(dot(c,Y)/dot(mix(rlStone,ink,d),Y),.45,1.3);c=mix(rlStone,rlDye[k].rgb,d)*shade;}cover=d;}
  return vec4(c,cover);}
`;
const nearVertex=/* glsl */`
#ifdef RL_MANY
attribute vec3 rlDyes;attribute vec2 rlSkin;flat varying vec3 vRlDyes;flat varying vec2 vRlSkin;
#endif
attribute vec2 rlOwn;varying vec3 vRx,vRy,vRz;varying vec2 vRlOwn;varying vec4 vRlLent;varying vec3 vCast;uniform sampler2D map;`+paintIn+sunDepthGLSL.vertex;
const nearHead=/* glsl */`
#ifdef RL_MANY
flat varying vec3 vRlDyes;flat varying vec2 vRlSkin;
#endif
varying vec2 vRlOwn;varying vec4 vRlLent;varying vec3 vCast,vRx,vRy,vRz;uniform sampler2D rlNormal;
const float aoMapIntensity=.92;vec4 ctOrm;vec2 rlQ;
float ctHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 ctHash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ctNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(ctHash(i),ctHash(i+vec3(1,0,0)),f.x),mix(ctHash(i+vec3(0,1,0)),ctHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(ctHash(i+vec3(0,0,1)),ctHash(i+vec3(1,0,1)),f.x),mix(ctHash(i+vec3(0,1,1)),ctHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+paintIn+sunDepthGLSL.fragment;
const nearPaint=/* glsl */`
#ifdef RL_MANY
      rlLoad(vRlDyes,vRlSkin);
#endif
      rlQ=texture2D(rlNormal,vMapUv).ra*2.-1.;vec4 rlC=vRlOwn.x>.5?vRlLent:rlPaint(texture2D(map,vMapUv));
      float rlBare=max(0.,rlTone.a)*smoothstep(.20,.85,vRlOwn.y)*mix(.25,1.,smoothstep(-.15,.75,rlQ.y));
      rlC=vec4(mix(rlC.rgb,rlStone*.97,rlBare),rlC.a*(1.-rlBare));
#ifdef RL_THICK
      {float open=smoothstep(.25,.95,vRlOwn.y),a=ctNoise(vCast*13.+3.),b=ctNoise(vCast*47.),c=ctNoise(vCast*vec3(520.,520.,520.));
      float thin=clamp(mix(.80,.52,open)+(a-.5)*.42+(b-.5)*.26+(c-.5)*.22,.14,.96);if(vRlOwn.x<.5)thin=mix(thin,1.,.5*step(texture2D(map,vMapUv).a,.1));
      rlC=vec4(mix(rlStone*(.96+.07*b),rlC.rgb,thin),rlC.a*thin);rlC.rgb*=mix(vec3(.80,.77,.74),vec3(1.),smoothstep(.08,.45,vRlOwn.y));}
#endif
      diffuseColor.rgb*=rlC.rgb*rlTone.rgb*(1.+max(0.,-rlTone.a));ctOrm=vec4(.20+.80*vRlOwn.y,1.,0.,rlC.a);`;   // pale stone throws light back into its own hollows
// A piece carved all round has its picture wrapped about its axis; there the slope is told by the ray from the axis.
const nearSlope=/* glsl */`
      {vec3 l=vec3(rlQ,sqrt(max(.01,1.-dot(rlQ,rlQ))));
#ifdef RL_ROUND
      float rlT=6.2831853*(vMapUv.x-.5),rlA=rlT-RL_WARP*sin(rlT),rlE=1.5707963*clamp((1.-vMapUv.y-RL_TOP)/(1.-RL_TOP),0.,1.),cA=cos(rlA),sA=sin(rlA),cE=cos(rlE),sE=sin(rlE);
      l=vec3(cA,0.,-sA)*l.x+vec3(-sA*sE,cE,-cA*sE)*l.y+vec3(sA*cE,sE,cA*cE)*l.z;
#endif
#ifdef RL_BEND
      float rlB=(vMapUv.x-.5)*RL_BEND,cB=cos(rlB),sB=sin(rlB);l=vec3(cB*l.x+sB*l.z,l.y,cB*l.z-sB*l.x);
#endif
      vec3 o=normalize(vRx*l.x+vRy*l.y+vRz*l.z);normal=normalize(mix(o,normal,vRlOwn.x));
      float n=1.-smoothstep(.8,4.,length(vViewPosition));
      if(n>.01){float a=ctNoise(vCast*620.),b=ctNoise(vCast*150.+7.),h=(a*.00005+b*.00011)*n;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float d=dot(px,r1);
        normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));roughnessFactor=clamp(roughnessFactor+(b-.5)*.12*n,.3,1.);diffuseColor.rgb*=1.+(a-.5)*.06*n;}}`;
function nearSurface(m,many=false,{round,bend,w,one}={},sun=sunValues()){
  m.userData.keepShader=true;m.userData.sun=sun;m.customProgramCacheKey=()=>'athens-relief-near-7'+(many?'-many':'')+(round?'-round'+round:'')+(bend?'-bend'+w/bend:'')+(one||round?'':'-thick');if(many)m.defines={...m.defines,RL_MANY:1};
  if(round)m.defines={...m.defines,RL_ROUND:1,RL_TOP:round[0].toFixed(4),RL_WARP:round[1].toFixed(4)};
  if(bend)m.defines={...m.defines,RL_BEND:(w/bend).toFixed(5)};if(!one&&!round)m.defines={...m.defines,RL_THICK:1};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,m.userData.rl,sun);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+nearVertex).replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
mat3 rlM=mat3(instanceMatrix);rlM[0]/=dot(rlM[0],rlM[0]);rlM[1]/=dot(rlM[1],rlM[1]);rlM[2]/=dot(rlM[2],rlM[2]);rlM*=length(instanceMatrix[1].xyz);
#else
mat3 rlM=mat3(1.);
#endif
rlM=normalMatrix*rlM;vRx=rlM[0];vRy=rlM[1];vRz=rlM[2];
#ifdef RL_MANY
vRlDyes=rlDyes;vRlSkin=rlSkin;rlLoad(rlDyes,rlSkin);
#endif
vRlOwn=rlOwn;vRlLent=rlOwn.x>.5?rlPaint(textureLod(map,uv,1.5)):vec4(0.);`).replace('#include <shadowmap_vertex>','#include <shadowmap_vertex>\nvCast=mat3(modelMatrix)*position;'+sunDepthGLSL.place);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+nearHead).replace('#include <map_fragment>',nearPaint).replace('#include <normal_fragment_maps>',nearSlope)
      .replace('#include <lights_fragment_begin>',sunLoop).replace('#include <aomap_fragment>',skyInHollows)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directSpecular*=mix(.25,1.,smoothstep(.0,.55,ctOrm.r));reflectedLight.directDiffuse*=mix(1.,mix(.80,1.,smoothstep(.05,.6,ctOrm.r)),ctOrm.a);`)
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=mix(1.,.25,ctSunInfo.x);');
  };
  return m;
}
// Far: one box for each slab, its front from the common picture. Colours come packed, three bytes to a number.
function farSurface(m){
  m.userData.keepShader=true;m.customProgramCacheKey=()=>'athens-relief-far-3';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,m.userData.rl);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 rlAt;attribute vec3 rlDye,rlLight;attribute vec2 rlSkin;flat varying vec4 vA,vB,vC,vSkin;flat varying vec3 vLum;varying vec3 vFlat,vRx,vRy;varying vec2 vTile;
vec4 rlOpen(float v){return vec4(pow(floor(mod(vec3(v/65536.,v/256.,v),256.))/255.,vec3(2.2)),step(0.,v));}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
vA=rlOpen(rlDye.x);vB=rlOpen(rlDye.y);vC=rlOpen(rlDye.z);vSkin=vec4(rlOpen(rlSkin.x).rgb,rlSkin.y);vLum=rlLight;vFlat=normal;vTile=rlAt.xy+uv*rlAt.zw;
#ifdef USE_INSTANCING
vRx=normalize(normalMatrix*mat3(instanceMatrix)*vec3(1.,0.,0.));vRy=normalize(normalMatrix*mat3(instanceMatrix)*vec3(0.,1.,0.));
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D rlNormal;flat varying vec4 vA,vB,vC,vSkin;flat varying vec3 vLum;varying vec3 vFlat,vRx,vRy;varying vec2 vTile;`)
      .replace('#include <map_fragment>',`vec2 rlQ=texture2D(rlNormal,vTile).ra*2.-1.;
      if(vFlat.z>.5){if(dot(rlQ,rlQ)>1.35)discard;
        vec4 rlT=texture2D(map,vTile);vec3 rlC=rlT.rgb;float rlS=rlT.a*3.,rlL=dot(rlC,vec3(.2126,.7152,.0722));vec3 rlW=max(vec3(0.),1.-4.*abs(vec3(rlS)-vec3(1.,2.,3.)));
        rlC=mix(rlC,vA.rgb*min(1.5,rlL/vLum.x),rlW.x*vA.a);rlC=mix(rlC,vB.rgb*min(1.5,rlL/vLum.y),rlW.y*vB.a);rlC=mix(rlC,vC.rgb*min(1.5,rlL/vLum.z),rlW.z*vC.a);
        diffuseColor.rgb*=mix(rlC,vec3(.79,.72,.605)*min(1.,rlL*1.6+.35),max(0.,vSkin.a)*.6)*vSkin.rgb*(1.+max(0.,-vSkin.a));
      }else diffuseColor.rgb*=vec3(.760,.700,.590)*vSkin.rgb;`)
      .replace('#include <normal_fragment_maps>','if(vFlat.z>.5)normal=normalize(vRx*rlQ.x+vRy*rlQ.y+normal*sqrt(max(.04,1.-dot(rlQ,rlQ))));');
  };
  return m;
}
const flat=(r,g,b,a,srgb)=>{const t=new DataTexture(new Uint8Array([r,g,b,a]),1,1);if(srgb)t.colorSpace=SRGBColorSpace;t.needsUpdate=true;return t};
const packed=c=>c?c.getHex():-1;
function nearMaterial(name,colour,normal,made,s,many=false){
  const {ink}=made;
  const m=new MeshStandardMaterial({name:'Reliefs · '+name,map:colour,roughness:.78,metalness:0});
  m.userData.rl={rlNormal:{value:normal},rlInk:{value:ink.map(c=>new Vector3(...c))},rlDye:{value:[0,1,2].map(i=>{const c=s?.dye[i];return c?new Vector4(c.r,c.g,c.b,1):new Vector4(0,0,0,0)})},rlTone:{value:s?new Vector4(s.tone.r,s.tone.g,s.tone.b,s.worn):new Vector4(1,1,1,0)}};
  if(many){delete m.userData.rl.rlDye;delete m.userData.rl.rlTone}
  return nearSurface(m,many,made);
}
const spot=new Matrix4(),home=new Matrix4();
function settle(s,world){
  let o=s.parent;while(o&&o!==world)o=o.parent;if(!o)return false;
  s.parent.updateWorldMatrix(true,false);home.copy(world.matrixWorld).invert().multiply(s.parent.matrixWorld);
  if(home.determinant()<0)throw Error('a relief hangs on a mirrored object: '+s.name);
  const k=Math.cbrt(home.determinant()),e=spot.makeRotationY(s.ry).setPosition(s.x,s.y,s.z).premultiply(home).elements;s.x=e[12];s.y=e[13];s.z=e[14];s.ry=Math.atan2(e[8],e[0]);s.scale*=k;s.parent=null;return true;
}
export function mountReliefs(engine){
  if(library)return library;
  const root=declareRole(new Group(),{front:'own'});root.name='relief-library';const stats={near:0,middle:0,far:0,files:0,bytes:0};
  const point=new BufferGeometry();for(const [k,n] of [['position',3],['normal',3],['uv',2],['rlOwn',2]])point.setAttribute(k,new BufferAttribute(new Float32Array(3*n),n));
  const red=new MeshStandardMaterial({name:'Reliefs · letters',color:0x9c3d2b,roughness:.86,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});red.userData.keepShader=true;
  const seeds=[nearMaterial('seed',flat(200,190,170,0,true),flat(128,128,128,128),{ink:[[1,1,1],[1,1,1],[1,1,1]]}),red].map(m=>{const q=new Mesh(point,m);q.name='reliefs:seed';q.frustumCulled=false;q.userData.castShadow=false;root.add(q);return q});engine.addWorld(root);
  const slabs=new Map(),queue=[],info={},far=[];let loader,open=false,dirty=true,tick=0,asked=false;const eye=new Vector3(),M=new Matrix4();
  const texture=async(file,srgb)=>{
    loader??=import('three/addons/loaders/KTX2Loader.js').then(({KTX2Loader})=>new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').setWorkerLimit(2).detectSupport(engine.renderer));
    const t=await (await loader).loadAsync(addressOf(base+file));t.colorSpace=srgb?SRGBColorSpace:'';t.anisotropy=4;stats.files++;
    await new Promise(done=>queue.push(()=>{engine.renderer.initTexture(t);done()}));return t;
  };
  const bytes=async f=>{const r=await fetch(addressOf(base+f));if(!r.ok)throw Error(f+' '+r.status);const b=await r.arrayBuffer();stats.bytes+=b.byteLength;return b};
  function slab(name){
    if(!slabs.has(name)){
      const k={idle:0,ready:null};slabs.set(name,k);
      Promise.all([bytes(name+'.bin').then(readRelief),texture(name+'-colour.ktx2',true),texture(name+'-normal.ktx2')]).then(([a,b,c])=>{if(a.round){b.wrapS=c.wrapS=RepeatWrapping;b.repeat.x=1.2;b.offset.x=-.1;b.updateMatrix()}Object.assign(k,{ready:a,colour:b,normal:c});dirty=true}).catch(e=>console.warn('relief',name,e.message));
    }
    return slabs.get(name);
  }
  const drop=(name,k)=>{if(k.many){root.remove(k.many);k.many.geometry.dispose();k.many.material.dispose();k.many.dispose()}k.colour.dispose();k.normal.dispose();for(const g of k.ready.levels)g.dispose();slabs.delete(name)};
  const gone=[],solid=n=>info[n]?.round||info[n]?.bend;   // carved all round, or curved: never a flat card
  const forget=s=>{if(!s.mesh)return;s.mesh.parent?.remove(s.mesh);s.mesh.material.dispose();for(const w of s.mesh.children)w.geometry.dispose();s.mesh=null;s.of=null};
  Promise.all(lists.map((list,i)=>Promise.all([bytes(list+'.json').then(b=>JSON.parse(new TextDecoder().decode(b))),texture(`far-${list}-colour.ktx2`,true),texture(`far-${list}-normal.ktx2`)]).then(([a,b,c])=>{
    for(const n in a)info[n]=Object.assign(a[n],{sheet:i});
    const geometry=new BoxGeometry(1,1,1);geometry.translate(0,.5,.5);const material=new MeshStandardMaterial({name:'Reliefs · far '+list,map:b,roughness:.82});material.userData.rl={rlNormal:{value:c}};farSurface(material);far[i]={geometry,material,mesh:null};open=dirty=true;   // one list that is missing does not hold back the other
  }).catch(e=>console.warn(list,e.message)))).then(()=>{open=dirty=true;for(const s of sites)if(!info[s.name])console.warn('no such relief',s.name)});
  const pose=(s,m,w=1,h=1,d=1,z=0)=>{const c=Math.cos(s.ry)*s.scale,k=Math.sin(s.ry)*s.scale,u=w*s.wide;return m.set(c*u,0,k*d,s.x+k*z,0,s.scale*h,0,s.y,-k*u,0,c*d,s.z+c*z,0,0,0,1)};
  function crowd(far,list){
    if(!far.mesh||far.mesh.instanceMatrix.count<list.length){
      if(!list.length)return;
      const n=Math.max(64,Math.ceil(list.length*1.4)),old=far.mesh;far.mesh=new InstancedMesh(far.geometry.clone(),far.material,n);far.mesh.name='reliefs:far';far.mesh.receiveShadow=true;
      for(const [k,w] of [['rlAt',4],['rlDye',3],['rlLight',3],['rlSkin',2]])far.mesh.geometry.setAttribute(k,new InstancedBufferAttribute(new Float32Array(n*w),w).setUsage(DynamicDrawUsage));
      if(old){root.remove(old);old.geometry.dispose();old.dispose()}root.add(far.mesh);
    }
    const a=far.mesh.geometry.attributes;
    list.forEach((s,i)=>{const k=info[s.name],[w,h,b,f]=k.size;pose(s,M,w,h,b+f,-b);far.mesh.setMatrixAt(i,M);const [x,y,u,v]=k.at;a.rlAt.setXYZW(i,x,1-y,u,-v);
      packedPaint(a.rlDye,a.rlSkin,i,s,k.one?0:.45);a.rlLight.setXYZ(i,...k.lum)});
    far.mesh.castShadow=list.some(s=>s.cast);far.mesh.count=list.length;far.mesh.visible=list.length>0;far.mesh.boundingSphere=null;far.mesh.instanceMatrix.needsUpdate=true;for(const k of ['rlAt','rlDye','rlSkin','rlLight'])a[k].needsUpdate=true;
  }
  const packedPaint=(a,b,i,s,more=0)=>{a.setXYZ(i,...s.dye.map(packed));b.setXY(i,packed(s.tone),s.worn+more)};
  function kind(k,name,list){
    let m=k.many;if(!list.length&&!m?.count)return;
    if(!m||m.instanceMatrix.count<list.length){
      if(!list.length)return;
      const g=new BufferGeometry(),f=k.ready.levels[1],n=Math.max(4,Math.ceil(list.length*1.5));for(const a in f.attributes)g.setAttribute(a,f.attributes[a]);g.setIndex(f.index);g.boundingBox=f.boundingBox;g.boundingSphere=f.boundingSphere;
      g.setAttribute('rlDyes',new InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(DynamicDrawUsage));g.setAttribute('rlSkin',new InstancedBufferAttribute(new Float32Array(n*2),2).setUsage(DynamicDrawUsage));
      const material=m?.material??nearMaterial(name,k.colour,k.normal,k.ready,null,true);if(m){root.remove(m);m.dispose()}
      m=k.many=new InstancedMesh(g,material,n);m.name='reliefs:many:'+name;m.receiveShadow=true;root.add(m);
    }
    list.forEach((s,i)=>{m.setMatrixAt(i,pose(s,M));packedPaint(m.geometry.attributes.rlDyes,m.geometry.attributes.rlSkin,i,s)});
    m.castShadow=list.some(s=>s.cast);m.count=list.length;m.visible=list.length>0;m.boundingSphere=null;m.instanceMatrix.needsUpdate=m.geometry.attributes.rlDyes.needsUpdate=m.geometry.attributes.rlSkin.needsUpdate=true;
  }
  function refresh(){
    dirty=false;stats.near=stats.middle=stats.far=0;const crowds=far.map(()=>[]),kinds=new Map();
    for(const k of slabs.values())k.used=false;
    for(const s of [...sites].sort((a,b)=>(a.away??1e9)-(b.away??1e9))){
      let alone=false,shown=false;
      if(s.level<2&&info[s.name]){
        const k=slab(s.name);k.used=true;
        if(k.ready){
          shown=true;alone=s.level===0&&stats.near<own;
          if(alone){
            stats.near++;
            if(s.of!==k){
              forget(s);s.mesh=new Mesh(k.ready.levels[0],nearMaterial(s.name,k.colour,k.normal,k.ready,s));s.mesh.name='reliefs:'+s.name;s.mesh.matrixAutoUpdate=false;s.mesh.castShadow=s.cast;s.mesh.receiveShadow=true;s.of=k;
              const band=info[s.name].band;if(s.text&&band?.[3]){const w=new Mesh(inscription(s.text,[band[0],band[1],band[2]+.0006,band[3],band[4]],{attic:s.old}),red);w.name='reliefs:words';w.matrixAutoUpdate=false;w.receiveShadow=true;w.userData.castShadow=false;s.mesh.add(w)}
            }
            pose(s,s.mesh.matrix);s.mesh.matrixWorldNeedsUpdate=true;if(!s.mesh.parent)root.add(s.mesh);
          }else{stats.middle++;if(!kinds.has(s.name))kinds.set(s.name,[]);kinds.get(s.name).push(s)}
        }
      }
      if(!alone&&s.mesh?.parent)root.remove(s.mesh);
      if(!shown&&s.level<3&&!solid(s.name))crowds[info[s.name]?.sheet]?.push(s);
    }
    for(const [name,k] of slabs)if(k.ready)kind(k,name,kinds.get(name)??[]);
    crowds.forEach((list,i)=>{if(far[i])crowd(far[i],list);stats.far+=list.length});for(const q of seeds)if(stats.near+stats.middle)q.visible=false;
  }
  // The two slabs in front of the eye may ask for a shadow map of their own; statues and reliefs share six.
  function light(){
    const mine=sites.filter(s=>s.mesh?.parent&&s.away<3).sort((a,b)=>a.away-b.away).slice(0,2);if(!mine.length&&!asked)return;asked=mine.length>0;
    engine.statues?.sun.choose(mine.map(s=>({statue:s,values:s.mesh.material.userData.sun,away:s.away/Math.max(.5,info[s.name].size[1]*s.scale)})),'reliefs');
  }
  engine.onUpdate(()=>{
    queue.shift()?.();if(tick++%6&&!dirty||!open)return;
    eye.copy(engine.camera.position).sub(engine.worldRoot.position);
    for(const s of sites){
      if(s.parent&&!settle(s,engine.worldRoot))continue;
      if(s.home&&!s.parent){
        let o=s.home,seen=true;while(o&&o!==engine.worldRoot){seen&&=o.visible;o=o.parent}
        if(!o||!seen){if(s.level!==3){s.level=3;dirty=true}if(!o&&(s.lost=(s.lost??0)+1)>200)gone.push(s);continue}s.lost=0;
      }
      const h=info[s.name]?.size[1]??1;s.away=Math.hypot(eye.x-s.x,eye.y-s.y-h*s.scale*.5,eye.z-s.z);let n=reliefLevel(s.away,s.size??Math.max(.5,h*s.scale),s.level);if(n===2&&solid(s.name))n=1;if(n!==s.level){s.level=n;dirty=true}
    }
    for(const s of gone.splice(0)){forget(s);sites.splice(sites.indexOf(s),1);dirty=true}
    if(dirty)refresh();light();
    // Pictures nobody has stood near for a while leave the card.
    if(tick%240<6)for(const [n,k] of slabs)if(k.ready){k.idle=k.used?0:k.idle+1;if(k.idle>4){for(const s of sites)if(s.of===k)forget(s);drop(n,k)}}
  });
  library={root,stats,add(){dirty=true}};return engine.reliefs=library;
}
