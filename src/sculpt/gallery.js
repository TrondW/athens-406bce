// The free-standing statues. Each comes from a museum cast scanned at 400,000
// triangles (pipeline/statues): full relief in a normal map close by, a small
// mesh with coloured corners far away. Files load as the walker comes near.
// Sites are asked for while the city is built; mountGallery draws them later.
import {at as addressOf} from '../core/address.js';
import {BufferAttribute,BufferGeometry,Color,DataTexture,Group,InstancedBufferAttribute,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,ObjectSpaceNormalMap,ShaderChunk,SRGBColorSpace,Vector3} from 'three';
import {createSunDepth,sunDepthGLSL,sunValues} from './sun-depth.js';

const base=new URL('../../assets/sculpture/',import.meta.url).href;
export const reach=[8.5,26,230];   // metres to the end of each level, for a figure two metres tall
const sites=[];
let gallery=null;
// Other modules may read a compressed picture from the same folder. It waits for the renderer.
let reader;const opened=new Promise(done=>{reader=done});
export const compressed=(file,srgb)=>opened.then(read=>read(base+file,srgb));
/** A sheet of the painted walls (assets/paintings). */
export const paintedSheet=(name,srgb)=>opened.then(read=>read(new URL('../../assets/paintings/'+name+'.ktx2',import.meta.url).href,srgb));

// figure: a name in pipeline/statues/figures.py. finish: one of its finishes.
// scale 1 is the cast as modelled (mostly two metres with its plinth); size is less for a
// small piece, which may change its mesh nearer. With a parent, the place is inside that object.
// wide stretches a slab to its place in a row.
// glow: two lamp flames beside an image indoors, in the same space; they light this statue only.
// always: a landmark that stays in sight from any distance.
export function placeStatue({figure,finish='bronze',x,y,z,ry=0,scale=1,mirror=false,tone=0xffffff,size=1,parent=null,glow=null,wide=1,always=false}){
  const site={figure,finish,x,y,z,ry,scale,mirror,tone,size:scale*size,parent,glow,wide,always,level:3,mesh:null};
  sites.push(site);gallery?.add(site);return site;
}
// The same, given in the space of a monument that stands in the world.
export function standOn(group,{x=0,y=0,z=0,ry=0,...what}){
  const c=Math.cos(group.rotation.y),k=Math.sin(group.rotation.y),p=group.position;
  return placeStatue({...what,x:p.x+x*c+z*k,y:p.y+y,z:p.z-x*k+z*c,ry:ry+group.rotation.y});
}
const spot=new Matrix4(),home=new Matrix4();
function settle(s,world){
  let o=s.parent;while(o&&o!==world)o=o.parent;if(!o)return false;
  s.parent.updateWorldMatrix(true,false);home.copy(world.matrixWorld).invert().multiply(s.parent.matrixWorld);
  const e=spot.makeRotationY(s.ry).setPosition(s.x,s.y,s.z).premultiply(home).elements;
  s.x=e[12];s.y=e[13];s.z=e[14];s.ry=Math.atan2(e[8],e[0]);s.parent=null;
  s.glow=s.glow?.map(p=>new Vector3(...p).applyMatrix4(home));return true;
}
export const statueSites=()=>sites;

export function level(distance,scale,now=3){
  const d=distance/scale;
  let n=reach.findIndex(r=>d<r);if(n<0)n=3;
  // Hold the present mesh for a step past its limit.
  if(n>now&&d<reach[now]*1.1)n=now;
  return n;
}

export function readCast(buffer){
  const head=new DataView(buffer),n=head.getUint32(4,true);
  if(head.getUint32(0,false)!==0x43415354)throw Error('not a cast');
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n)));
  let at=8+n;
  return info.levels.map(l=>{
    const g=new BufferGeometry();
    // Corners are stored as fractions of the box.
    const q=new Uint16Array(buffer,at,l.verts*4),p=new Float32Array(l.verts*3);at+=l.verts*8;
    for(let i=0;i<l.verts;i++)for(let k=0;k<3;k++)p[i*3+k]=l.lo[k]+(l.hi[k]-l.lo[k])*q[i*4+k]/65535;
    g.setAttribute('position',new BufferAttribute(p,3));
    g.setAttribute('normal',new BufferAttribute(new Int8Array(buffer,at,l.verts*4),4,true));at+=l.verts*4;
    if(!l.name){
      // Packed pictures begin with their top row, and the card does not turn them.
      const uv=new Uint16Array(buffer,at,l.verts*2);for(let i=1;i<uv.length;i+=2)uv[i]=65535-uv[i];
      g.setAttribute('uv',new BufferAttribute(uv,2,true));at+=l.verts*4;
    }
    const I=l.verts>65535?Uint32Array:Uint16Array;
    g.setIndex(new BufferAttribute(new I(buffer,at,l.index),1));at+=Math.ceil(l.index*I.BYTES_PER_ELEMENT/4)*4;
    if(l.name){g.setAttribute('color',new BufferAttribute(new Uint8Array(buffer,at,l.verts*4),4,true));at+=l.verts*4}
    g.computeBoundingBox();g.computeBoundingSphere();
    return {...l,geometry:g};
  });
}

// Grain too small for the maps, felt within a few metres.
const grain=/* glsl */`
varying vec3 vCast;
vec4 ctOrm;
float ctHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 ctHash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ctNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(ctHash(i),ctHash(i+vec3(1,0,0)),f.x),mix(ctHash(i+vec3(0,1,0)),ctHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(ctHash(i+vec3(0,0,1)),ctHash(i+vec3(1,0,1)),f.x),mix(ctHash(i+vec3(0,1,1)),ctHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// How marble takes the sun. Light enters the stone and comes out a few millimetres away, red
// further than blue. So small forms are lit by a softer slope than their polish shows (three
// slopes for three colours: W.-C. Ma and others, Rapid Acquisition of Specular and Diffuse Normal
// Maps, 2007), the edge of the shade is warm, thin stone glows, and a sunlit fold lights its own
// floor. The fourth channel of the maps says how much paint or metal lies on the stone: 1 stops all this.
const marbleLight=/* glsl */`
        {
          vec3 ctThrough;float ctFlat=dot(nonPerturbedNormal,directLight.direction),ctLit=ctOwnSun(ctThrough),ctBare=1.-ctOrm.a;
          vec3 ctCome=directLight.color;directLight.color*=ctLit;
          if(ctBare>.004){
            vec3 L=directLight.direction;
            float ns=dot(geometryNormal,L),ng=ctFlat;
            vec3 nl=mix(vec3(ns),vec3(ng),vec3(.42,.28,.15)*ctBare),w=vec3(.24,.16,.10)*ctBare;
            vec3 D=clamp((nl+w)/((1.+w)*(1.+w)),0.,1.),T=ctThrough*ctBare;
            vec3 sum=D*mix(vec3(ctLit),vec3(1.),T)+.42*T*(1.-smoothstep(vec3(-.25),vec3(.35),nl));
            // Light thrown from the lit sides of a hollow onto its floor.
            sum+=.20*(1.-ctOrm.r)*ctBare*material.diffuseContribution;
            reflectedLight.directDiffuse+=ctCome*BRDF_Lambert(material.diffuseContribution)*(sum-saturate(ns)*ctLit);
            // Broken faces of single crystals, half a millimetre wide.
            float ctGlint=(1.-smoothstep(.6,2.,length(vViewPosition)))*smoothstep(.75,1.,ctBare)*ctLit;
            if(ctGlint>.01){
              vec3 q=vCast*1700.,c=floor(q),r=ctHash3(c)-.5;float px=length(fwidth(q));
              vec3 h=normalize(L+geometryViewDir),k=normalize(geometryNormal+r*1.5);
              reflectedLight.directSpecular+=ctCome*pow(max(0.,dot(k,h)),260.)*step(.90,ctHash(c+3.))*ctGlint*.16*saturate(ns*3.)/(1.+px*px);
            }
          }
        }
        `;
export const sunLoop=(()=>{
  const chunk=ShaderChunk.lights_fragment_begin,a=chunk.indexOf('getDirectionalLightInfo('),bias='directionalLightShadow.shadowBias',c=chunk.indexOf(bias,a),b=chunk.indexOf('RE_Direct(',a);
  if(a<0||c<a||b<c)throw Error('Missing Three directional light hook');
  return chunk.slice(0,c)+bias+' - ctLeave() * vCityDeep'+chunk.slice(c+bias.length,b)+marbleLight.trimStart()+chunk.slice(b);
})();
// White stone throws light back and forth in its hollows: they lose less of the sky than a dark
// surface would, and turn warm rather than grey (J. Jimenez and others, Practical Real-Time
// Strategies for Accurate Indirect Occlusion, 2016).
export const skyInHollows=/* glsl */`
  float ambientOcclusion=(ctOrm.r-1.)*aoMapIntensity+1.;
  { vec3 q=min(material.diffuseContribution,vec3(.9)),a=2.0404*q-.3324,b=-4.7951*q+.6417,c=2.7552*q+.6903;
    reflectedLight.indirectDiffuse*=max(vec3(ambientOcclusion),((ambientOcclusion*a+b)*ambientOcclusion+c)*ambientOcclusion);
    reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometryNormal,geometryViewDir)),ambientOcclusion,material.roughness); }`;
// Two flames: a warm light that falls off with distance, softened round the form.
const lamplight=/* glsl */`
      for(int i=0;i<2;i++){
        vec3 d=(viewMatrix*vec4(ctLamps[i],1.)).xyz+vViewPosition;float q=dot(d,d),n=max(0.,(dot(normal,d)/sqrt(q)+.25)/1.25);
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.66,.36)*.42*n/(q+.25)*mix(.45,1.,ctOrm.r);
      }`;
function finishSurface(m,far,glow,sun=far?null:sunValues()){
  m.userData.keepShader=true;
  m.customProgramCacheKey=()=>'athens-cast-4-'+(far?'far':glow?'lamps':'near');
  m.onBeforeCompile=s=>{
    if(far){
      // Corner colours are stored as seen; alpha holds how open the place is.
      s.fragmentShader=s.fragmentShader
        .replace('#include <color_fragment>','float ctOpen=vColor.a;diffuseColor.rgb*=vColor.rgb*(vColor.rgb*(vColor.rgb*.305306011+.682171111)+.012522878);')
        .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=ctOpen;reflectedLight.indirectSpecular*=ctOpen;reflectedLight.directSpecular*=smoothstep(.0,.6,ctOpen);');
      return;
    }
    Object.assign(s.uniforms,sun);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCast;'+sunDepthGLSL.vertex)
      .replace('#include <shadowmap_vertex>','#include <shadowmap_vertex>\nvCast=mat3(modelMatrix)*position;'+sunDepthGLSL.place);
    if(glow)s.uniforms.ctLamps={value:glow};
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+(glow?'uniform vec3 ctLamps[2];\n':'')+grain+sunDepthGLSL.fragment)
      // One picture holds hollows, roughness, metal and paint: read it once.
      .replace('#include <roughnessmap_fragment>','ctOrm=texture2D(aoMap,vAoMapUv);float roughnessFactor=roughness*ctOrm.g;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*ctOrm.b;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float ctNear=1.-smoothstep(1.,5.,length(vViewPosition)),ctMetal=smoothstep(.4,.8,metalnessFactor);
      if(ctNear>.01){
        float a=ctNoise(vCast*620.),b=ctNoise(vCast*150.+7.),h=(a*.000045+b*.00009)*mix(1.,.6,ctMetal)*ctNear;
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*r1+dFdy(h)*r2));
        roughnessFactor=clamp(roughnessFactor+(b-.5)*.12*ctNear,.08,1.);
        diffuseColor.rgb*=1.+(a-.5)*.05*ctNear*(1.-ctMetal);
      }`)
      .replace('#include <lights_fragment_begin>',sunLoop)
      // The finish pass leaves its contact shade off where a statue shades itself (gl-optics-shaders.js).
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=mix(1.,.25,ctSunInfo.x);')
      .replace('#include <aomap_fragment>',skyInHollows)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directSpecular*=mix(.25,1.,smoothstep(.0,.55,ctOrm.r));
      reflectedLight.directDiffuse*=mix(1.,mix(.80,1.,smoothstep(.05,.6,ctOrm.r)),ctOrm.a);${glow?lamplight:''}`);
  };
  return m;
}
const flat=(r,g,b,srgb)=>{const t=new DataTexture(new Uint8Array([r,g,b,255]),1,1);if(srgb)t.colorSpace=SRGBColorSpace;t.needsUpdate=true;return t};
const nearMaterial=(name,colour,orm,normal)=>finishSurface(new MeshStandardMaterial({name:'Statues · '+name,map:colour,aoMap:orm,normalMap:normal,normalMapType:ObjectSpaceNormalMap,roughness:1,metalness:1,aoMapIntensity:.85}),false);

export function mountGallery(engine){
  if(gallery)return gallery;
  const root=new Group();root.name='statue-gallery';
  const stats={near:0,middle:0,far:0,files:0,bytes:0};
  const casts=new Map(),skins=new Map(),far=new Map(),queue=[],farMaterials=new Map();
  // One corner of nothing keeps the program linked before the first statue arrives.
  const point=new BufferGeometry();
  for(const [k,n] of [['position',3],['normal',3],['uv',2]])point.setAttribute(k,new BufferAttribute(new Float32Array(3*n),n));
  const seed=new Mesh(point,nearMaterial('seed',flat(200,180,160,true),flat(255,130,0),flat(128,128,255)));
  seed.name='statues:seed';seed.frustumCulled=false;seed.userData.castShadow=false;root.add(seed);
  engine.addWorld(root);
  const farMaterial=c=>{
    const metal=c.metal>.4;
    if(!farMaterials.has(metal))farMaterials.set(metal,finishSurface(new MeshStandardMaterial({name:'Statues · far '+(metal?'bronze':'marble'),vertexColors:true,roughness:metal?.42:.68,metalness:metal?.9:0}),true));
    return farMaterials.get(metal);
  };
  let loader,farCasts=null,dirty=true,tick=0;
  const texture=(file,srgb)=>picture(base+file,srgb);
  const picture=async(url,srgb)=>{
    loader??=import('three/addons/loaders/KTX2Loader.js').then(({KTX2Loader})=>new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').setWorkerLimit(2).detectSupport(engine.renderer));
    const t=await (await loader).loadAsync(addressOf(url));
    t.colorSpace=srgb?SRGBColorSpace:'';t.anisotropy=4;stats.files++;
    // Hand one picture a frame to the card.
    await new Promise(done=>queue.push(()=>{engine.renderer.initTexture(t);done()}));
    return t;
  };
  reader(picture);
  const bytes=async f=>{const r=await fetch(addressOf(base+f));if(!r.ok)throw Error(f+' '+r.status);const b=await r.arrayBuffer();stats.bytes+=b.byteLength;return b};
  const cast=f=>{if(!casts.has(f))casts.set(f,bytes(f+'.bin').then(readCast));return casts.get(f)};
  function skin(f,finish,n){
    const key=[f,finish,n].join();
    if(!skins.has(key)){
      const slot={material:null,near:!n,of:f+','+finish,idle:0},p=n?'middle':'near';skins.set(key,slot);
      Promise.all([texture(`${f}-${finish}-${p}-colour.ktx2`,true),texture(`${f}-${finish}-${p}-orm.ktx2`),texture(`${f}-${p}-normal.ktx2`),cast(f)])
        .then(([a,b,c,g])=>{slot.material=nearMaterial([f,finish,p].join(' '),a,b,c);slot.cast=g[n];dirty=true}).catch(e=>console.warn('statue',key,e.message));
    }
    return skins.get(key);
  }
  function drop(key,k){
    for(const s of sites){
      s.looks?.get(k)?.material.dispose();s.looks?.delete(k);
      if(s.shown===k){root.remove(s.mesh);s.mesh=s.shown=null;dirty=true}
    }
    for(const t of [k.material.map,k.material.aoMap,k.material.normalMap])t.dispose();
    for(const m of [k.material,k.lit,...(k.tones?.values()??[])])m?.dispose();
    skins.delete(key);
  }
  // Neighbours cast in one mould differ a little in the colour of their metal.
  const sunDepth=createSunDepth(engine);
  const toned=(k,tone,s)=>{if(s.glow){if(!k.lit)k.lit=finishSurface(k.material.clone(),false,s.lamps??=s.glow.map(p=>p.clone()));return k.lit}if(tone===0xffffff)return k.material;k.tones??=new Map();if(!k.tones.has(tone)){const m=finishSurface(k.material.clone(),false);m.color.setHex(tone);k.tones.set(tone,m)}return k.tones.get(tone)};
  // Within arm's reach a statue owns its material, for the sun draws a depth map for it alone.
  // Its program is asked for before it shows.
  function closeLook(s,k){
    let l=(s.looks??=new Map()).get(k);
    if(!l){
      const sun=sunValues(),material=finishSurface(k.material.clone(),false,s.glow&&(s.lamps??=s.glow.map(p=>p.clone())),sun);
      material.color.setHex(s.tone);s.looks.set(k,l={material,sun,ready:false});
      Promise.resolve(engine.linkMeshes?.([new Mesh(k.cast.geometry,material)])).catch(()=>{}).then(()=>{l.ready=true;dirty=true});
    }
    return l;
  }
  const pose=(s,m)=>{const c=Math.cos(s.ry)*s.scale,k=Math.sin(s.ry)*s.scale,h=s.mirror?-s.wide:s.wide;return m.set(c*h,0,k,s.x,0,s.scale,0,s.y,-k*h,0,c,s.z,0,0,0,1)};
  const flip=new Matrix4().makeScale(-1,1,1),M=new Matrix4(),tint=new Color(),eye=new Vector3();
  bytes('far.bin').then(b=>{farCasts=new Map(readCast(b).map(l=>[l.name,l]));dirty=true}).catch(e=>console.warn('statues',e.message));
  function batch(s){
    const key=s.figure+'-'+s.finish+(s.mirror?'/m':'');
    if(far.has(key))return far.get(key);
    const c=farCasts.get(s.figure+'-'+s.finish);if(!c)return null;
    const room=sites.filter(q=>q.figure===s.figure&&q.finish===s.finish&&q.mirror===s.mirror).length;
    const mesh=new InstancedMesh(c.geometry,farMaterial(c),room);
    mesh.name='statues:far:'+key;mesh.castShadow=mesh.receiveShadow=true;
    // A mirrored batch turns the whole mesh over, so its faces keep their outside.
    if(s.mirror){mesh.matrix.copy(flip);mesh.matrixAutoUpdate=false;mesh.matrixWorldNeedsUpdate=true}
    const b={mesh,list:[]};far.set(key,b);root.add(mesh);return b;
  }
  function refresh(){
    dirty=false;stats.near=stats.middle=stats.far=0;for(const b of far.values())b.list.length=0;
    // The nearest ask for their files first.
    for(const s of [...sites].sort((a,b)=>(a.away??1e9)-(b.away??1e9))){
      let shown=false;s.close=null;
      for(let n=s.level;n<2&&!shown;n++){
        const k=skin(s.figure,s.finish,n);if(!k.material)continue;
        const l=n?null:closeLook(s,k);if(l&&!l.ready)continue;
        if(!s.mesh){s.mesh=new Mesh(k.cast.geometry,k.material);s.mesh.name='statues:'+s.figure;s.mesh.matrixAutoUpdate=false;s.mesh.castShadow=s.mesh.receiveShadow=true}
        if(s.shown!==k){s.mesh.geometry=k.cast.geometry;s.mesh.material=l?l.material:toned(k,s.tone,s);s.shown=k}
        s.close=l;
        pose(s,s.mesh.matrix);s.mesh.matrixWorldNeedsUpdate=true;
        if(!s.mesh.parent)root.add(s.mesh);
        shown=true;stats[n?'middle':'near']++;
      }
      if(!shown&&s.mesh?.parent)root.remove(s.mesh);
      if(!shown&&s.level<3){batch(s)?.list.push(s);stats.far++}
    }
    for(const b of far.values()){
      const n=b.list.length;b.mesh.count=n;b.mesh.visible=n>0;if(!n)continue;
      if(n>b.mesh.instanceMatrix.count){b.mesh.instanceMatrix=new InstancedBufferAttribute(new Float32Array(n*16),16);b.mesh.instanceColor=null}
      b.list.forEach((s,i)=>{pose(s,M);if(s.mirror)M.premultiply(flip);b.mesh.setMatrixAt(i,M);b.mesh.setColorAt(i,tint.setHex(s.tone))});
      b.mesh.instanceMatrix.needsUpdate=b.mesh.instanceColor.needsUpdate=true;b.mesh.computeBoundingSphere();
    }
    if(stats.near+stats.middle)seed.visible=false;
    sunDepth.choose(sites.filter(s=>s.close&&!s.glow).map(s=>({statue:s,values:s.close.sun,away:s.away})));
  }
  engine.onUpdate(()=>{
    queue.shift()?.();sunDepth.update();
    // The city moves under the eye; the flames move with it.
    for(const s of sites)s.lamps?.forEach((p,i)=>p.copy(s.glow[i]).add(engine.worldRoot.position));
    if(tick++%5&&!dirty||!farCasts)return;
    eye.copy(engine.camera.position).sub(engine.worldRoot.position);
    for(const s of sites){
      if(s.parent&&!settle(s,engine.worldRoot))continue;
      s.away=Math.hypot(eye.x-s.x,eye.y-s.y-s.size,eye.z-s.z)/s.size;
      const n=Math.min(level(s.away,1,s.level),s.always?2:3);
      if(n!==s.level){s.level=n;dirty=true}
    }
    if(dirty)refresh();
    // Large pictures nobody has stood near for about a minute leave the card.
    if(tick%240===1)for(const [key,k] of skins)if(k.near&&k.material){
      k.idle=sites.some(s=>s.level===0&&s.figure+','+s.finish===k.of)?0:k.idle+1;
      if(k.idle>14)drop(key,k);
    }
  });
  gallery={root,stats,sun:sunDepth,add(){dirty=true}};     // sun: the reliefs draw from the same few maps
  return engine.statues=gallery;
}
