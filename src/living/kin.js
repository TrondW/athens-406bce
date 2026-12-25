// The faces of the crowd. Two dozen people, built from MakeHuman's shapes and
// skins (CC0) by pipeline/build_kin.py, share one net of points. A passer-by is
// a blend of two of them with the skin of the first, so a street holds hundreds
// of different faces and the graphics card draws them all as one mesh. Lids,
// jaw, lips and brows move by six shapes that everybody shares.
//
// What each of the two dozen looks like is our choice; which peoples lived in
// the city is attested. Sources stand in the pipeline file.
import {at as addressOf} from '../core/address.js';
import * as T from 'three';
import {loadHair} from './hair.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {skinLight} from './skin-light.js';
import {eyeLight,lashPaint} from './eyes.js';

const base='/generated/people/',kinds={i1:Int8Array,u1:Uint8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array,f4:Float32Array,f2:Uint16Array};
const smooth=T.MathUtils.smoothstep;
const SKIN=0,INNER=1,BALL=2,LASH=3,TOOTH=4;
export function readKin(b){
  const n=new Uint32Array(b,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),a={};
  for(const [k,[at,length,kind]] of Object.entries(meta.arrays))a[k]=new kinds[kind](b,4+n+at,length);
  return {...meta,a};
}
/** Every table of points on one sheet of whole numbers, four to a texel, since a program may only read so many pictures. */
function sheet(parts){
  const wide=1024,starts=[];let n=0;for(const p of parts){starts.push(n);n+=Math.ceil(p.length/4)}
  const all=new Int16Array(4*wide*Math.ceil(n/wide));parts.forEach((p,i)=>all.set(p,4*starts[i]));
  const t=new T.DataTexture(all,wide,all.length/4/wide,T.RGBAIntegerFormat,T.ShortType);t.internalFormat='RGBA16I';t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
  return {t,starts};
}
/** The skins, one layer for each person. Asks the card what it can unpack without needing the page's renderer. */
async function skins(url){
  const c=new OffscreenCanvas(1,1),gl=c.getContext('webgl2'),ask={extensions:{has:n=>!!gl.getExtension(n),get:n=>gl.getExtension(n)}};
  const loader=new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').setWorkerLimit(1).detectSupport(ask);
  try{const t=await loader.loadAsync(url);t.anisotropy=8;t.needsUpdate=true;return t}finally{gl.getExtension('WEBGL_lose_context')?.loseContext();loader.dispose()}
}
export async function loadKin(){
  const [r,skin,hair]=await Promise.all([fetch(addressOf(base+'kin.bin')),skins(addressOf(base+'kin-skin.ktx2')),loadHair()]);if(!r.ok)throw Error('kin.bin '+r.status);
  const K=readKin(await r.arrayBuffer()),{a,people,points}=K;K.skin=skin;K.index=Object.fromEntries(people.map((p,i)=>[p.id,i]));
  // Light eyes are grey first and blue second.
  const facts=new Float32Array(8*4*people.length),iris=hex=>{const c=new T.Color(hex).toArray(),g=(c[0]+c[1]+c[2])/3,pale=c[2]>c[0]?.45:0;return c.map(v=>.62*(v+(g-v)*pale))};
  people.forEach((p,i)=>facts.set([...p.eyes[0],...p.eyes[1],...p.top,p.shut,...p.low,p.dark,...iris(p.iris),p.age/100,...p.plain,0],32*i));
  const table=new T.DataTexture(facts,8,people.length,T.RGBAFormat,T.FloatType);table.needsUpdate=true;
  const [nx,ny,nz]=K.grid,field=new T.Data3DTexture(a.field,nx,ny,nz*people.length);field.format=T.RGBAFormat;field.type=T.HalfFloatType;field.minFilter=field.magFilter=T.LinearFilter;field.unpackAlignment=1;field.needsUpdate=true;
  K.hair=hair;const {cover,mop}=styles(K),all=sheet([a.place,a.normal,a.morph,cover]);
  K.uniforms={kinPoints:{value:all.t},kinFacts:{value:table},kinField:{value:field},kinMop:{value:mop},...K.hair.uniforms};
  const f=v=>Number(v).toFixed(6),[x,y,z,ball]=K.eyes[0];
  K.defines={KIN_POINTS:points,KIN_NORMAL:all.starts[1],KIN_MORPH:all.starts[2],KIN_COVER:all.starts[3],KIN_EYE:`vec4(${[x,y,z,ball].map(f)})`,KIN_SCALE:`float[6](${K.scale.map(f)})`,KIN_GRID:`vec3(${nx}.,${ny}.,${nz}.)`,KIN_PEOPLE:people.length+'.',
    KIN_LOW:`vec3(${K.low.map(f)})`,KIN_SPAN:`vec3(${K.high.map((v,i)=>f(v-K.low[i]))})`,...K.hair.defines};
  return K;
}

/** Where hair and beard stand on the skin: 64 styles, 0 to 31 for the head, from 32 for the beard; four to a texel. */
function styles(K){
  const {points:n,hair}=K,cover=new Int16Array(64*n);
  // The hair of people far off has one place in every style for each point of its shell.
  const wide=hair.shell.at.length/3/Object.values(hair.styles).filter(s=>s.number<32).length,mop=new Float32Array(4*wide*32);
  for(const s of Object.values(hair.styles)){
    for(let i=0;i<n;i++)cover[64*i+s.number]=hair.cover[s.order*n+i]*128;
    if(s.number<32)for(let i=0;i<wide;i++)for(let k=0;k<3;k++)mop[4*(wide*s.number+i)+k]=hair.shell.at[3*(wide*s.order+i)+k];
  }
  const t=new T.DataTexture(mop,wide,32,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return {cover,mop:t};
}

/** Vertex code for folkPose. FOLK_KIN: the head itself. FOLK_DRIFT: hair and cloth cut for the mean head, carried to this one. */
export const kinVertex=/* glsl */`
  #if defined(FOLK_KIN)||defined(FOLK_DRIFT)||defined(FOLK_MERGED)||defined(FOLK_HAIR)
    uniform highp sampler3D kinField;
    // From the middle of the eyes.
    vec3 kinDrift(vec3 q){
      vec4 w=folk(19);vec3 c=(clamp((q-KIN_LOW)/KIN_SPAN,0.,1.)*(KIN_GRID-1.)+.5)/KIN_GRID;
      return mix(textureLod(kinField,vec3(c.xy,(c.z+w.x)/KIN_PEOPLE),0.).xyz,textureLod(kinField,vec3(c.xy,(c.z+w.y)/KIN_PEOPLE),0.).xyz,w.z);
    }
  #endif
  #if defined(FOLK_KIN)||defined(FOLK_MERGED)
    uniform highp isampler2D kinPoints;
    ivec4 kinRow(int i){return texelFetch(kinPoints,ivec2(i&1023,i>>10),0);}
    /** How thick hair and beard of this person's style stand at a point of the skin. */
    vec2 kinGrown(int id){
      int s=int(folk(19).w+.5),h=s&63,b=32+(s>>6);
      return vec2(float(kinRow(KIN_COVER+16*id+(h>>2))[h&3]),float(kinRow(KIN_COVER+16*id+(b>>2))[b&3]))/32767.;
    }
  #endif
  #ifdef FOLK_MERGED
    uniform highp sampler2D kinMop;
    vec2 fh=vec2(0.);
    // The light head of the merged person: points of the skin, and one coarse shell for the hair (far_shape in pipeline/build_hair.py).
    void kinFar(inout vec3 p,inout vec3 n){
      vec3 o=vec3(0.,EYE_Y,EYE_Z);int w=int(folk(19).w+.5);
      if(vid>-19999.){
        fh.y=kinGrown(int(-vid-1.5)).y;
        // So few points cannot shade lids and sockets: the face takes the light as one round form.
        n=normalize(n+1.4*normalize(p-o-vec3(0.,-.020,-.085)));
        // A painted beard has body all the same, each style its own.
        int b=w>>6;float chin=b==7?0.:b==2?.005:b==3?.020:.012;
        p+=normal*(fh.y*chin)-vec3(0.,.7*fh.y*chin,0.);p+=kinDrift(p-o);
      }else if(vid>-39999.){
        vec3 a=texelFetch(kinMop,ivec2(int(-vid-19999.5),w&63),0).xyz;fh.x=1.;
        p=o+a+kinDrift(a)*(1.-smoothstep(-.050,-.135,a.y));
        bi=HAIR_JOINTS;bw=hairShares(a);turn=vec2(bw.x+.42*bw.y,1.);
      }else if(folk(8).w<.5)p=o-vec3(0.,0.,.08); // no headcloth
    }
  #endif
  #ifdef FOLK_KIN
    attribute vec4 kin,zone,under; // number, kind; lip, thin, spare; the body's colour below and how much of it
    uniform highp sampler2D kinFacts;
    varying vec4 vKin,vUnder,vZone;varying vec3 vBall;flat varying vec4 vWho;
    vec3 kinRest=vec3(0.,0.,1.);float kinOpen=1.;
    vec4 kinFact(vec4 w,int k){return mix(texelFetch(kinFacts,ivec2(k,int(w.x)),0),texelFetch(kinFacts,ivec2(k,int(w.y)),0),w.z);}
    void kinPose(inout vec3 p,inout vec3 n){
      const float SCALE[6]=KIN_SCALE;
      vec4 w=folk(19),fa=folk(12),fb=folk(13),one=kinFact(w,0),two=kinFact(w,1);vec3 o=vec3(0.,EYE_Y,EYE_Z);
      int id=int(kin.x+.5),kind=int(kin.y+.5);vWho=w;vKin=vec4(kin.y,1.,1.,1.);vBall=vec3(0.,0.,1.);vUnder=under;vZone=vec4(0.,0.,zone.xy);
      if(kind==${BALL}){
        vec4 at=position.x>0.?one:two;vec3 d=(position-o-vec3(sign(position.x)*KIN_EYE.x,KIN_EYE.yz))/KIN_EYE.w;
        d=about(d,fb.z,fb.w);n=normalize(d);vBall=d*at.w;p=o+at.xyz+vBall;
      }else{
        int a=int(w.x)*KIN_POINTS+id,b=int(w.y)*KIN_POINTS+id;
        vec4 at=mix(vec4(kinRow(a)),vec4(kinRow(b)),w.z)/32767.;
        vec3 move=at.xyz*.1;float f[6]=float[6](fa.x*kinFact(w,2).w,fa.y,fa.z,fa.w,fb.x,fb.y);
        for(int k=0;k<6;k++)if(f[k]!=0.)move+=vec3(kinRow(KIN_MORPH+k*KIN_POINTS+id).xyz)*(SCALE[k]*f[k]/32767.);
        p+=move;
        // Hair drawn over the ears presses their upper half to the head.
        int s=int(w.w+.5)&63;if(zone.y>0.&&(s==9||s>15&&s<24||s>25&&s<28)){vec3 q=p-o;float k=zone.y*(s==19?1.:smoothstep(-.034,-.012,q.y))*smoothstep(-.050,-.064,q.z),x=abs(q.x);p.x-=sign(q.x)*max(0.,x-.0745)*.75*k;}
        if(kind<=${INNER}){
          n=normalize(mix(vec3(kinRow(KIN_NORMAL+a).xyz),vec3(kinRow(KIN_NORMAL+b).xyz),w.z));kinOpen=at.w;
          vec3 q=p-o;vKin.y=min(length((q-one.xyz)*vec3(1.,1.12,1.))-one.w,length((q-two.xyz)*vec3(1.,1.12,1.))-two.w);
          const vec3 neck=NECK;vKin.z=p.y-neck.y-.061+.55*(p.z-neck.z);
          vZone.xy=kinGrown(id);
        }
      }
      kinRest=n;
    }
    // A head turns as one piece: from where its x axis and its normal went, any way follows.
    vec3 kinTurn(vec3 v){vec3 r=kinRest;float k=1./max(r.y*r.y+r.z*r.z,1e-3);vec3 z=normalize(k*(r.z*(fn-r.x*ft)+r.y*cross(ft,fn)));return ft*v.x+cross(z,ft)*v.y+z*v.z;}
  #endif
`;

const fragment=/* glsl */`
  uniform mediump sampler2DArray kinSkin;uniform highp sampler2D kinFacts;uniform vec3 kinOwn;uniform float folkGrain;
  varying vec4 vKin,vUnder,vZone;varying vec3 vBall;flat varying vec4 vWho;
  float kinEye,kinHair,kinBare,kinThin,kinWet,kinDeep,eyeSide;vec2 kinLids;vec3 kinIris;
  vec4 kinFact(int k){return mix(texelFetch(kinFacts,ivec2(k,int(vWho.x)),0),texelFetch(kinFacts,ivec2(k,int(vWho.y)),0),vWho.z);}
`;
/** The head's own material, before folk.js poses it. own: what the body's photograph gives back on average. */
export function kinMaterial(K,{woman,own,grain,swapUniforms}){
  const blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);blank.needsUpdate=true;
  const m=new T.MeshStandardMaterial({map:blank,roughness:.7}),[wide,high]=K.metres;
  m.onBeforeCompile=q=>{
    Object.assign(q.uniforms,{kinSkin:{value:K.skin},kinOwn:{value:new T.Vector3(...own)},folkGrain:grain});
    q.fragmentShader=swapUniforms(q.fragmentShader,[['#include <common>','#include <common>\n'+fragment],['#include <map_fragment>',`
      int kind=int(vKin.x+.5);kinEye=kind==${BALL}?1.:0.;kinHair=0.;kinBare=1.;kinThin=0.;kinWet=0.;kinDeep=0.;eyeSide=sign(vRestAt.x);kinLids=vec2(.2);kinIris=vec3(.05);
      vec3 e=vRestAt-vec3(0.,EYE_Y,EYE_Z),hue=vSkin*kinOwn;float ax=abs(e.x),front=smoothstep(-.03,-.005,e.z);
      vec4 photo=texture(kinSkin,vec3(clamp(vMapUv,0.,1.),vWho.x));
      if(kind==${SKIN}&&vKin.z<-.0080)discard;
      vec3 tone=vMapUv.x<-1.5?kinFact(5).rgb:photo.rgb*${(1/K.mid).toFixed(4)};float light=dot(tone,vec3(.3,.6,.1)),brow=0.;
      vec3 strand=mix(vHair,vec3(.30,.28,.25),vAge.z);
      if(kind==${SKIN}||kind==${INNER}&&vKin.y<.004){
        // Blood stands close under the skin of nose, ears, cheeks and lids.
        float nose=front*exp(-e.x*e.x/.00026-pow(e.y+.034,2.)/.00034),ear=vZone.w*(1.-front),cheek=front*exp(-pow(ax-.040,2.)/.00034-pow(e.y+.036,2.)/.00040),lip=vZone.z;
        kinThin=max(.62*ear,.10*(1.-smoothstep(.001,.006,vKin.y)));
        tone*=mix(vec3(1.),vec3(1.09,.90,.84),min(1.,.55*nose+.45*ear+.50*cheek));
        // Forehead, nose and cheekbones have seen more sun than the hollows.
        tone*=mix(vec3(1.),vec3(.93,.87,.82),.45*front*exp(-pow((e.y+.022)/.034,2.)));
        diffuseColor.rgb=tone*hue;
        diffuseColor.rgb=mix(diffuseColor.rgb,vUnder.rgb*vUnder.rgb*vSkin,vUnder.a);
        // A thin line of tears where lid meets ball.
        float rim=1.-smoothstep(.0004,.0017,vKin.y);kinWet=max(rim,.40*lip);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.03,.80,.76),rim*.6);
        if(kind==${INNER})diffuseColor.rgb=hue*vec3(.85,.52,.42);
        // Hair stands in the skin, darker towards its middle and thin at its edge.
        float speck=slNoise(vRestAt*vec3(1500.,700.,1100.)),fleck=slNoise(vRestAt*vec3(2600.));
        // On a woman's forehead the paint stays back under the locks: a tuft of it below them looks like a smudge.
        float back=smoothstep(-.060,-.020,e.z)*smoothstep(.030,.050,e.y);
        kinHair=max(${woman?'smoothstep(.01+.42*back,.19+.45*back,vZone.x*(.55+.9*speck))':'smoothstep(.16,.70,vZone.x+.42*(speck-.5))'},.93*smoothstep(.16,.76,vZone.y+.50*(fleck-.5)))*(1.-.96*lip);
        brow=photo.a*(1.-smoothstep(.030,.045,abs(e.y-.022)));brow=smoothstep(.05,.80,brow+.30*brow*(1.-brow)*(2.*fleck-1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,strand*(.52+.42*speck),kinHair);
        diffuseColor.rgb=mix(diffuseColor.rgb,strand*(.70+.75*speck)+.05*hue,mix(.90,.66,vAge.z)*brow);kinHair=max(kinHair,.75*brow);
        // Dust or clay from the day's work lies in patches, as wiped with a sleeve.
        float powder=(.45+.55*slNoise(vRestAt*1500.))*(.22+1.25*smoothstep(.42,.80,.6*slNoise(vRestAt*34.)+.4*slNoise(vRestAt*95.)))*(.35+.45*smoothstep(-.005,.045,e.y))*(1.-.8*kinHair);
        diffuseColor.rgb=mix(diffuseColor.rgb,vSoil.rgb,min(.6,fract(vSoil.a)*powder));
      }else if(kind==${INNER}){kinBare=0.;kinWet=.35;kinDeep=1.;diffuseColor.rgb=vec3(.20,.040,.030)*smoothstep(-.050,.008,e.z);}
      else if(kind==${TOOTH}){kinBare=0.;kinWet=.5;kinDeep=.8;diffuseColor.rgb=vec3(.52,.44,.31)*mix(1.,.72,vAge.x)*smoothstep(-.040,.004,e.z);}
      else if(kind==${BALL}){
        vec4 up=kinFact(2),low=kinFact(3);float az=atan(vBall.x*eyeSide,vBall.z),el=atan(vBall.y,vBall.z),hi=up.x+up.y*(az-up.z)*(az-up.z),lo=low.x+low.y*(az-low.z)*(az-low.z);
        kinLids=vec2(mix(hi,lo+.02,vGaze.x)-el,el-lo);kinIris=max(kinFact(4).rgb,vec3(.007));diffuseColor.rgb=vec3(.4);
      }
      float hairCover=kinHair;
      ${lashPaint(woman)}
      kinHair=hairCover;if(kind==${LASH})kinBare=0.;`]]);
    eyeLight(q,{on:'kinEye',ball:'vBall',side:'eyeSide',size:'.45',edge:'kinLids+vec2(.085,.045)',iris:'kinIris',seed:'vAge.w',rest:'kinRest'});
    // One picture of the relief covers 48 mm. Creases in the photograph catch the light as well.
    skinLight(q,'kinBare*(1.-kinHair)','kinThin',{sky:true,turn:'kinTurn(sky.xyz)',open:'kinOpen',rep:`vec2(${(wide/.048).toFixed(3)},${(high/.048).toFixed(3)})`,limb:'0.',wet:'kinEye',
      depth:'1.3',photo:'textureGrad(kinSkin,vec3(clamp(uv,0.,1.),vWho.x),slX*1.8,slY*1.8).rgb',lines:'.0018*(1.-kinHair)*(1.-vUnder.a)*step(-.5,vMapUv.x)',
      oil:'.22+.26*exp(-e.x*e.x/.00026-pow(e.y+.034,2.)/.0004)*front+.15*front*smoothstep(.022,.045,e.y)',
      freckle:'exp(-e.x*e.x/.0016-pow(e.y+.030,2.)/.0007)*front*step(.80,fract(vAge.w*13.7))*smoothstep(.025,.061,dot(vHair,vec3(.333)))'});
    q.fragmentShader=q.fragmentShader.replace('#include <lights_physical_fragment>',`roughnessFactor=mix(mix(roughnessFactor,1.,kinHair),.16,kinWet*(1.-kinEye));
      #include <lights_physical_fragment>
      material.specularColor*=1.-.9*kinHair;material.specularColorBlended*=1.-.9*kinHair;material.specularF90*=(1.-.95*kinHair)*(1.-.9*kinDeep);material.specularColor*=1.-.85*kinDeep;material.specularColorBlended*=1.-.85*kinDeep;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(vec3(1.8,1.45,1.05),vec3(1.2,1.14,1.06),smoothstep(.03,.16,diffuseColor.g)),kinHair)*mix(vec3(1.),vec3(.75,.45,.30),kinDeep);`);
  };
  return m;
}

/**
 * The head as a mesh in the body's own space. eye: the middle of the body's eyes at rest.
 * fine: with lashes and whole lids, for the nearest few. under: colours of the body at the collar.
 */
export function kinHead(K,{rig,woman,eye,fine,under}){
  const {a,points:n}=K,[ox,oy,oz]=eye,joint=rig.index,lash=a.lash.length/5,teeth=a.teeth.length/3;
  const rows=fine?11:7,cols=fine?22:14,balls=2*(rows+1)*(cols+1),N=n+teeth+lash+balls;
  const f=(k,c=Float32Array)=>new c(k*N),position=f(3),normal=f(3,Int8Array),uv=f(2),bi=f(4,Uint8Array),bw=f(4,Uint8Array),kin=f(4,Uint16Array),zone=f(4,Uint8Array),sky=f(4,Int8Array),bend=f(1,Uint8Array),below=f(4,Uint8Array),index=[];
  const J=woman?a.jointsW:a.jointsM,put=(i,x,y,z)=>{position[3*i]=x+ox;position[3*i+1]=y+oy;position[3*i+2]=z+oz};
  for(let i=0;i<n;i++){
    put(i,a.ref[3*i],a.ref[3*i+1],a.ref[3*i+2]);uv[2*i]=a.uv[2*i];uv[2*i+1]=a.uv[2*i+1];
    [joint.Neck,joint.Spine2,joint.Head].forEach((b,k)=>{bi[4*i+k]=b;bw[4*i+k]=J[3*i+k]});
    kin[4*i]=i;kin[4*i+1]=a.kind[i]===1?INNER:SKIN;zone[4*i]=a.lip[i];
    // Light comes through ears and the wings of the nose, not through a cheek.
    zone[4*i+1]=a.thin[i]*Math.max(smooth(Math.abs(a.ref[3*i]),.066,.074),.6*Math.exp(-((a.ref[3*i+1]+.040)**2)/.0002)*smooth(a.ref[3*i+2],.018,.03));
    for(let k=0;k<3;k++){normal[3*i+k]=a.refNormal[3*i+k]/258;sky[4*i+k]=a.bent[3*i+k]}sky[4*i+3]=127;bend[i]=a.bend[i];
  }
  below.set(under);
  const more=(i,at,kind)=>{bi[4*i]=joint.Head;bw[4*i]=255;kin[4*i]=at;kin[4*i+1]=kind;sky[4*i+2]=sky[4*i+3]=127;normal[3*i+2]=127};
  for(let i=0;i<teeth;i++){const j=n+i;put(j,a.teeth[3*i],a.teeth[3*i+1],a.teeth[3*i+2]);more(j,a.toothAt[i],TOOTH);uv[2*j]=uv[2*j+1]=-4}
  for(let i=0;i<lash;i++){const j=n+teeth+i;put(j,...a.lash.subarray(5*i,5*i+3));more(j,a.lashAt[i],LASH);uv[2*j]=a.lash[5*i+3];uv[2*j+1]=a.lash[5*i+4]}
  let at=n+teeth+lash;
  for(const [cx,cy,cz,r] of K.eyes){
    const first=at;
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++,at++){
      // Rings crowd towards the front; the cornea stands a little proud. The back is never seen.
      const u=2.05*(i/rows)**1.35,b=j/cols*Math.PI*2,k=r*(.985+.050*(1-smooth(u,.05,.56)));
      put(at,cx+Math.sin(u)*Math.cos(b)*k,cy+Math.sin(u)*Math.sin(b)*k,cz+Math.cos(u)*k);more(at,0,BALL);uv[2*at]=uv[2*at+1]=.5;
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const o=first+i*(cols+1)+j;index.push(o,o+cols+1,o+1,o+1,o+cols+1,o+cols+2)}
  }
  const list=[...(fine?a.near:a.mid),...a.mouth,...Array.from(a.teethIndex,i=>i+n),...(fine?Array.from(a.lashIndex,i=>i+n+teeth):[]),...index];
  const g=new T.BufferGeometry();g.setIndex(new T.BufferAttribute(new Uint16Array(list),1));
  for(const [k,d,w,q] of [['position',position,3],['normal',normal,3,true],['uv',uv,2],['bi',bi,4],['bw',bw,4,true],['kin',kin,4],['zone',zone,4,true],['sky',sky,4,true],['bend',bend,1,true],['under',below,4,true]])g.setAttribute(k,new T.BufferAttribute(d,w,!!q));
  // What throws the fine shadow: skin and the balls behind the lids.
  if(fine)g.userData.shade=[...a.near,...index];
  return g;
}

/** The same head from afar: a piece for folk.js to merge with body and clothes. */
export function kinFar(K,head){
  const {a}=K,g=new T.BufferGeometry(),tone=new Float32Array(3*K.points).fill(.8);
  for(const k of ['position','normal','uv','bi','bw','turn'])g.setAttribute(k,head.attributes[k]);
  a.farAt.forEach((v,i)=>{for(let k=0;k<3;k++)tone[3*v+k]=a.farTone[3*i+k]/127.5});
  g.setIndex(new T.BufferAttribute(Uint32Array.from(a.far),1));return {g,tone:i=>[1.2,1,.80].map((v,k)=>v*(.80+.32*(tone[3*i+k]-.80))), /* lids and lips are smaller than a pixel here; at full strength they made a dark mask. The colour is measured against the near face in the sun. */vid:i=>-2-i};
}

/** Hair seen from afar: a cap, and a lump behind for knot, plait or long hair. Its places come from the wearer's style; what a style lacks falls together in the skull. */
export function kinShell(K,eye){
  const {core,out,index}=K.hair.shell,g=new T.BufferGeometry(),at=[],way=[],n=out.length,side=[[-1,0],[0,-1],[1,0],[0,1]],all=Math.max(...index.flat())+1;
  for(const u of out){way.push(...u);at.push(...u.map((v,k)=>eye[k]+core[k]+.1*v))}
  for(let i=n;i<all;i++){const [x,z]=side[(i-n)%4],row=(i-n)>>2;at.push(eye[0]+.03*x,eye[1]-.012*row,eye[2]-.17+.02*z);way.push(x,row===0?.5:i>=all-4?-.5:0,z)}
  for(const [k,d,w] of [['position',at,3],['normal',way,3],...[['uv',2],['bi',4],['bw',4],['turn',2]].map(([k,w])=>[k,new Array(w*all).fill(0),w])])g.setAttribute(k,new T.BufferAttribute(new Float32Array(d),w));
  g.setIndex(index.flat());return {g,kind:0,tone:()=>[.8,.8,.8],vid:i=>-20000-i};
}

/**
 * The body's own colour round the collar, smooth, so that neither a ring nor the photograph's
 * shadow under the jaw shows there. below: {position, uv, skin(u,v) in linear light}.
 * Gives four bytes a point (roots of the colour, share) for the head and for the breast under it.
 */
export function collarTones(K,{woman,eye,neck,below}){
  const {a,points:n}=K,out=new Uint8Array(4*n),i0=K.people.findIndex(p=>p.sex===(woman?'female':'male')),above=(y,z)=>y-neck[1]-.061+.55*(z-neck[2]);
  let near=[];const q=below.position,breast=new Uint8Array(4*q.count);
  for(let i=0;i<q.count;i++){const h=above(q.getY(i),q.getZ(i));if(h<.075&&h>-.10)near.push([q.getX(i),q.getY(i),q.getZ(i),...below.skin(below.uv.getX(i),below.uv.getY(i))])}
  // Hair and beard painted at nape and throat are not skin.
  const bright=q=>.3*q[3]+.6*q[4]+.1*q[5],middle=near.map(bright).sort((x,y)=>x-y)[near.length*.7|0];near=near.filter(q=>bright(q)>.80*middle);
  const flat=Float64Array.from(near.flat());
  const tone=(to,i,x,y,z,share)=>{
    let sum=0,r=0,g=0,b=0;for(let j=0;j<flat.length;j+=6){const u=flat[j]-x,v=flat[j+1]-y,t=flat[j+2]-z,d=u*u+v*v+t*t+3e-4,w=1/(d*d);sum+=w;r+=w*flat[j+3];g+=w*flat[j+4];b+=w*flat[j+5]}
    const c=[r,g,b];
    for(let k=0;k<3;k++)to[4*i+k]=255*Math.sqrt(Math.min(1,c[k]/sum));to[4*i+3]=255*share;
  };
  for(let i=0;i<n;i++){
    if(a.kind[i]===1)continue;
    const p=[0,1,2].map(k=>a.ref[3*i+k]+a.place[4*(i0*n+i)+k]/32767*.1+eye[k]),h=above(p[1],p[2]);if(h<=.075)tone(out,i,...p,1-smooth(h,.004,.062));
  }
  for(let i=0;i<q.count;i++){
    const h=above(q.getY(i),q.getZ(i)),p=[q.getX(i),q.getY(i),q.getZ(i)];if(h<-.075)continue;
    tone(breast,i,...p,smooth(h,-.070,-.018));if(h<-.010)continue;
    // The old head's cropped nape stood off the neck: whatever is above the collar goes under the new head.
    let best=9,k=0;for(let j=0;j<n;j++){if(a.kind[j]===1)continue;const m=4*(i0*n+j),u=a.ref[3*j]+a.place[m]/327670+eye[0]-p[0],v=a.ref[3*j+1]+a.place[m+1]/327670+eye[1]-p[1],w=a.ref[3*j+2]+a.place[m+2]/327670+eye[2]-p[2],d=u*u+v*v+w*w;if(d<best){best=d;k=j}}
    let out=0;for(let c=0;c<3;c++)out+=(p[c]-(a.ref[3*k+c]+a.place[4*(i0*n+k)+c]/327670+eye[c]))*a.normal[4*(i0*n+k)+c]/127;
    if(out>-.0008)q.setXYZ(i,...p.map((v,c)=>v-(out+.0012)*a.normal[4*(i0*n+k)+c]/127));
  }
  return {head:out,breast};
}

const TAKES={
  men:{adult:['straight','square','eagle','round','broken','hooded','levantine','southern','thracian'],youth:['youth','lykos'],elder:['aged','aged','broken'],child:['boy'],dark:['aithiops'],north:['scythian','thracian'],known:['clerk','simias','kerdon','pamphilos']},
  women:{adult:['oval','soft','long','matron','thratta','syra','girl'],elder:['crone','crone','matron'],child:['maid'],dark:['aithiopis'],north:['thratta'],known:['zea-woman','myrto','philinna']},
};
/** Whom of the two dozen a passer-by takes after: first, second, share of the second. The skin is the first's. */
export function kinOf(K,{sex,age,dark=false,north=false},roll){
  const all=TAKES[sex],own=dark?all.dark:north?all.north:all[age]??all.adult,pick=(list,k)=>list[Math.floor(roll(k)*list.length)],a=pick(own,40);
  // An old face with a young one behind it, and the other way about, gives every age between them.
  // The known faces of the story have cousins in the crowd too, but nobody has more than two fifths of one of them.
  const others=[...all.adult,...all.known].filter(n=>n!==a),b=pick(age==='child'?[...all.child,...all.adult.slice(0,2)]:others,41),most=age==='child'?.22:dark||north||all.known.includes(b)?.42:age==='adult'?.5:.62;
  // Three in ten go the other way: what sets the first apart from the second is a little stronger in them.
  const way=roll(42);
  return [K.index[a]??0,K.index[b]??0,b===a?0:way<.3&&age!=='child'?-.10-.4*way:most*(.42+.58*(way-.3)/.7*(way<.3?0:1))];
}
