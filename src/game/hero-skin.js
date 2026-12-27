// His skin below the neck: trunk, arms, hands, legs and feet, one mesh of his own (pipeline/build_hero_body.py) on the
// joints of the people kit and some more between them (hero-hands.js). It meets his head point for point.
//
//   skinFiles() → files     buildSkin(ctx, files) → part {meshes, parts:{body,hands}, figure, cover(covers), follow, detail}
// parts.hands is parts.body: they are one. The people kit's man (ctx.body) stays as a carrier of the skeleton and is not drawn.
// figure, his measure for whoever dresses him:
//   figure.thigh(point, side) → {r, need, ox, oz, ax, az} | null   point {x,y,z} at rest, side 0 left, 1 right: how far it lies
//       from the bone, how far it must lie to be outside the leg, the point on the bone and the way out from it
//   figure.legs  [[hip, knee] left, [hip, knee] right] at rest
// The trunk and the insteps have the outline of the kit's man, for which tunics and sandals are cut.
// cover({shade, bare}): the cloth says what it hides. shade is the colour of the shift that shows where one sees in under
//   the cloth. bare: 0, or 1 where his right shoulder and breast are free (an exomis), -1 the left ones: there the skin
//   does not draw in under the cloth and shows no shift.
import * as T from 'three';
import {at as addressOf} from '../core/address.js';
import {skinLight} from '../living/skin-light.js';
import {skinOf} from '../living/lykos.js';
import {flesh,helpers,muscles} from './hero-hands.js';
import {grips} from './hero-grips.js';
import {relax} from './hero-relax.js';
import {model,picture,PEOPLE} from './hero-parts.js';
import {paleGround,HOLLOW,BELOW,lampEase} from './hero-face-skin.js';

export const HERO_BODY='/generated/people/hero-body.bin';
const kinds={i1:Int8Array,u1:Uint8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array,f4:Float32Array},MID=.30,clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/** Metres at rest, feet at 0. The three meshes share one list of points: a lighter one uses the first of them. */
export function readHeroBody(buffer){
  const n=new Uint32Array(buffer,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),a={};
  for(const [k,[at,length,kind]] of Object.entries(meta.arrays))a[k]=new kinds[kind](buffer,4+n+at,length);
  const position=Float32Array.from(a.position,v=>v/32767*meta.scale.position),normal=Float32Array.from(a.normal,v=>v/32767);
  return {...meta,a,position,normal,tier:Object.fromEntries(meta.tiers.map(t=>[t.name,t]))};
}
export async function skinFiles(){
  const drawn=typeof document!=='undefined',[file,data,colour,form,report]=await Promise.all([model('man_a'),fetch(addressOf(HERO_BODY)).then(r=>{if(!r.ok)throw Error('hero-body.bin '+r.status);return r.arrayBuffer()}).then(readHeroBody),
    ...['hero-body.jpg','hero-body-form.jpg'].map(n=>drawn?picture('/generated/people/'+n,true):new T.Texture()),
    fetch(addressOf(PEOPLE+'people.json')).then(r=>r.json())]);
  colour.colorSpace=T.SRGBColorSpace;return {file,data,colour,form,report};
}

export function buildSkin(ctx,{data:H,colour,form,report}){
  const {body,pose,level}=ctx,between=helpers(ctx,H.helpers),names=H.joints,bones=names.map(n=>between.bones.get(n)??ctx.bone(n));
  // The kit's man goes on carrying the joints; what was left of his breast is not needed any more.
  body.geometry=new T.BufferGeometry();for(const [k,s] of [['position',3],['normal',3],['uv',2],['skinIndex',4],['skinWeight',4]])body.geometry.setAttribute(k,new T.BufferAttribute(k==='skinIndex'?new Uint16Array(s):new Float32Array(s),s));
  body.geometry.setIndex([]);body.visible=false;body.material=new T.MeshBasicMaterial({name:'body'});
  const rest=[];body.parent.traverse(m=>{if(m.isSkinnedMesh&&m.name==='chest')rest.push(m)});for(const m of rest)m.removeFromParent();

  const g=new T.BufferGeometry(),n=H.points,{look}=H.a,sky=new Uint8Array(4*n),bend=new Uint8Array(n);
  for(let i=0;i<n;i++){sky[4*i]=look[4*i+2];sky[4*i+1]=look[4*i+3];sky[4*i+3]=look[4*i];bend[i]=look[4*i+1]}
  g.setAttribute('position',new T.BufferAttribute(H.position.slice(),3));g.setAttribute('normal',new T.BufferAttribute(H.normal.slice(),3));g.setAttribute('uv',new T.BufferAttribute(H.a.uv,2,true));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(H.a.skinIndex),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(H.a.skinWeight),4,true));g.setAttribute('sky',new T.BufferAttribute(sky,4,true));g.setAttribute('bend',new T.BufferAttribute(bend,1,true));
  g.setAttribute('rim',new T.BufferAttribute(new Uint8Array(4*n).map((_,i)=>i%4===3?0:128),4,true));g.setAttribute('pullA',new T.BufferAttribute(H.a.pullA,4,true));g.setAttribute('pullB',new T.BufferAttribute(H.a.pullB,4,true));g.setAttribute('pullId',new T.BufferAttribute(H.a.pullId,2));
  g.setIndex(new T.BufferAttribute(H.a.index,1));g.userData.rest=H.position;g.userData.map=colour;
  const figure=slimmed(g,pose),under={value:new T.Color()},bare={value:0},tan=new T.Color(...skinOf(report)).multiplyScalar(1/MID);
  // How he is just now: wet from the water, wet from running, and 0 when he is so far off that dust and veins are not seen.
  const now={value:new T.Vector4(0,0,1,0)},pulls={value:new Float32Array(H.muscles.length+1)},arms={value:new T.Vector2()},work=muscles(pose,H.muscles,pulls.value,arms.value);
  const material=new T.MeshStandardMaterial({name:'skin',map:colour,normalMap:form,color:tan,roughness:.62});
  material.onBeforeCompile=s=>{
    s.uniforms.eyeView=ctx.eyeView??{value:0};
    Object.assign(s.uniforms,{shift:under,skinBare:bare,pulls,arms,skinNow:now,lampEase});
    // Under the cloth the skin draws in by a centimetre, so it never shows through.
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float eyeView;varying vec3 vRest;varying vec2 vLook;varying vec4 vRim;uniform float skinBare;attribute vec4 rim,pullA,pullB;attribute vec2 pullId;uniform float pulls['+pulls.value.length+'];')
      // Muscles: how the skin rises over each, and how that turns its slope.
      .replace('#include <beginnormal_vertex>','float pa=pulls[int(pullId.x+.5)],pb=pulls[int(pullId.y+.5)];\n#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+pullA.xyz*pa+pullB.xyz*pb);')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vRest=position;vLook=sky.xy;vRim=rim;transformed+=normal*(pullA.w*pa+pullB.w*pb)*${H.pull.toFixed(4)};
        transformed-=normalize(objectNormal)*.013*smoothstep(.60,.70,position.y)*(1.-smoothstep(1.32,1.38,position.y))*(1.-smoothstep(.19,.23,abs(position.x)))*(1.-abs(skinBare)*smoothstep(1.02,1.08,position.y)*smoothstep(-.02,.06,-position.x*skinBare));`);
    // In the optional arms view the shoulder must leave through the frame.
    // The elbow, wrist, all contact points and world shadows remain in place.
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      if(eyeView>1.5 && abs(position.x)<.43){
        float shoulder=1.-smoothstep(.245,.43,abs(position.x));
        // Keep adjacent shoulder vertices together when the upper arm
        // passes behind the near plane. Projecting only y stretched
        // triangles across the floor as w changed sign during a vault.
        mvPosition.y-=shoulder*.43;
        mvPosition.z=min(mvPosition.z,-.085*shoulder);
        gl_Position=projectionMatrix*mvPosition;
      }`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        uniform float eyeView;varying vec3 vRest;varying vec2 vLook;varying vec4 vRim;uniform vec3 shift;uniform float skinBare,lampEase;uniform vec2 arms;uniform vec4 skinNow;float shifted,nailOn,dusty,film,drop;
        ${paleGround}
        // Water on skin stands in drops and runs down in threads. xy: which way a drop leans here, z: how much drop there is.
        vec3 dropAt(vec3 p,float many){
          vec3 i=floor(p),f=fract(p)-.5,c=vec3(slHash(i),slHash(i+17.3),slHash(i+41.7));float r=.13+.24*c.x*c.x;
          vec3 d=f-(c.yzx-.5)*.42;float l=length(d);return step(1.-many,c.z)*(1.-smoothstep(r*.55,r,l))*vec3(d.xy/r,1.);
        }`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        // In bind space the arms extend sideways. Leave the depth pass whole for shadows.
        // The free upper arm swings behind the lens in a running
        // vault. Clip its near side without moving the city's near plane.
        if(eyeView>2.5 && vViewPosition.z<.12)discard;
        if(eyeView>.5 && abs(vRest.x)<.235 && (vRest.y>1.49 || eyeView>1.5))discard;
        shifted=smoothstep(.715,.725,vRest.y)*(1.-smoothstep(1.245-.06*smoothstep(.02,.06,vRest.z),1.265-.06*smoothstep(.02,.06,vRest.z),vRest.y))*(1.-smoothstep(.195,.215,abs(vRest.x)))*(1.-abs(skinBare)*smoothstep(1.04,1.06,vRest.y)*smoothstep(.0,.04,-vRest.x*skinBare));
        nailOn=smoothstep(.50,.56,vLook.x);
        diffuseColor.rgb*=vRim.rgb*(255./128.); // towards the neck his colour becomes that of the head (meet)
        diffuseColor.rgb=mix(diffuseColor.rgb,shift*(.86+.14*sin(vRest.x*210.+sin(vRest.y*31.))),shifted);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,shifted);');
    skinLight(s,'1.-shifted','.10*smoothstep(.62,.66,abs(vRest.x))',{sky:true,turn:'objectNormal',open:'sky.w',rep:'vec2(abs(vRest.x)>.58?14.:vRest.y<.12?19.:vRest.y<.74?25.:22.)',limb:'mix(mix(1.,.35,smoothstep(.58,.62,abs(vRest.x))),.12,max(vRim.a,(1.-smoothstep(.20,.25,abs(vRest.x)))*smoothstep(1.05,1.25,vRest.y)))',oil:'mix(mix(.16,.24,vLook.y),.155,vRim.a)',graze:'mix(.42,.55,vRim.a)',wet:'nailOn',lines:'.0004*(1.-nailOn)'});
    // The skin of the head has no broad patches of blood and a fifth more shine (hero-face-skin.js): so has this where the two meet.
    const patches='slGrain=slBlot.g-.6;';if(!s.fragmentShader.includes(patches))throw Error('Missing skin patches');s.fragmentShader=s.fragmentShader.replace(patches,patches+'slWarm*=1.-vRim.a;slGrain*=1.-vRim.a;');
    // The light from round about falls on him as on his head.
    const round='vec3 slKeepLight=reflectedLight.indirectDiffuse;',hollow='vec3(1.08,1.09,.97)',below='vec3(.52,.42,.28)';for(const k of [round,hollow,below])if(!s.fragmentShader.includes(k))throw Error('Missing light from round about: '+k);
    s.fragmentShader=s.fragmentShader.replace(hollow,HOLLOW).replace(below,BELOW).replace(round,'{vec3 own=max(material.diffuseContribution,vec3(.004));reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,paleGround(reflectedLight.indirectDiffuse/own)*own,1.-shifted);}'+round);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
        // Slopes of veins, sinews and folds: pipeline/bake_hero_body.py.
        vec3 formed=texture2D(normalMap,vNormalMapUv).xyz;vec2 slope=(formed.xy*2.-1.)*(1.-shifted)*(1.+.55*smoothstep(.36,.46,abs(vRest.x))*(vRest.x>0.?arms.x:arms.y));if(skinNow.z<.5)slope=vec2(0.);
        vec3 formNormal=normalize(tbn*vec3(slope,1.));normal=formNormal;
        if(film>.02&&skinNow.z>.5){
          vec3 a=dropAt(vRest*vec3(165.,120.,165.),.16+.42*skinNow.x),b=dropAt(vRest*vec3(330.,250.,330.)+7.,.10+.30*skinNow.x);vec3 d=a.z>b.z?a:b;drop=d.z*smoothstep(.1,.5,film);
          normal=normalize(normal+tbn[0]*d.x*.9*drop+tbn[1]*d.y*.9*drop);
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        {
          // Dust of the road on feet and shins: most on the edges of the sole, least where the skin moves. It lies as a film, thinner here and thicker there, not in spots.
          float grain=.5;if(skinNow.z>.5&&vRest.y<.36)grain=slNoise(vRest*vec3(95.,70.,95.))*.6+slNoise(vRest*340.)*.4;
          dusty=((1.-smoothstep(.004,.022,vRest.y))*.52+(1.-smoothstep(.03,.30,vRest.y))*.11)*smoothstep(.10,.95,grain+.25*(1.-smoothstep(.0,.03,vRest.y)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.205,.128),clamp(dusty,0.,.62)*(1.-.5*nailOn)*(1.-.8*skinNow.x));
          dusty*=1.-skinNow.x;
          // Wet: darker and fuller in colour, the hair of arm and shin in strands. Sweat: a film where he runs hot, in patches.
          film=0.;drop=0.;float wet=max(skinNow.x,skinNow.w*smoothstep(.585,.706,abs(vRest.x)))*(1.-shifted),sweat=skinNow.y*smoothstep(.95,1.15,vRest.y)*(1.-shifted);
          if(skinNow.z>.5&&wet+sweat>.01){
            float run=slNoise(vRest*vec3(150.,14.,150.)),patch_=slNoise(vRest*vec3(38.,26.,38.));
            film=clamp(wet*(.62+.55*run)+sweat*smoothstep(.12,.60,patch_)*.95,0.,1.);
            float hairy=(smoothstep(.10,.16,vRest.y)*(1.-smoothstep(.40,.48,vRest.y))+smoothstep(.36,.42,abs(vRest.x))*(1.-smoothstep(.60,.64,abs(vRest.x))))*smoothstep(.90,.62,dot(texture2D(map,vMapUv).rgb,vec3(1.1)));
            diffuseColor.rgb=pow(max(diffuseColor.rgb,1e-4),vec3(1.+.13*wet,1.+.14*wet,1.+.14*wet))*(1.-.22*wet);
            diffuseColor.rgb*=1.-wet*.45*hairy*smoothstep(.42,.62,slNoise(vRest*vec3(420.,36.,420.)));
          }else film=.7*wet;
        }`)
      .replace('#include <lights_physical_fragment>','roughnessFactor=mix(mix(roughnessFactor,.38,nailOn),.95,clamp(dusty,0.,.8));\n#include <lights_physical_fragment>\nmaterial.roughness=mix(material.roughness,mix(.23,.09,drop),clamp(film*.92+drop,0.,1.));material.specularColor*=1.+.8*film+1.6*drop+.22*vRim.a;material.specularColorBlended*=1.+.8*film+1.6*drop;')
      .replace('#include <opaque_fragment>','outgoingLight*=lampEase;\n#include <opaque_fragment>'); // beside a flame as on his face
  };
  material.customProgramCacheKey=()=>'hero-body';
  const mesh=ctx.put(g,material,'hero-body',new T.Skeleton(bones,names.map(n=>between.bones.has(n)?between.inverse(n):ctx.inverse(ctx.bone(n)))));
  mesh.userData.casts=true;mesh.userData.wet=[.90,-.30];
  // soak() (hero-parts.js) says how wet he is in the colour of the material.
  mesh.onBeforeRender=()=>{now.value.x=clamp((1-material.color.r/tan.r)/(1-mesh.userData.wet[0]),0,1)};mesh.userData.wetHands=v=>{now.value.w=v};mesh.userData.sweat=v=>{now.value.y=v};mesh.userData.pulls=()=>Object.fromEntries(H.muscles.map((n,i)=>[n,+pulls.value[i+1].toFixed(2)]));
  const tiers=level==='light'?['walk','walk','far']:['near','walk','far'];let met=false,free=null,again=false,keepNape=()=>{},calm=null;
  /** Whatever he has on his feet now; the newest, for a change of shoes hangs both on him for a moment. */
  const shod=()=>{again=false;let on=null;ctx.root.traverse(m=>{if(!m.isSkinnedMesh||m===mesh||m===body)return;m.geometry.computeBoundingBox();const {min,max}=m.geometry.boundingBox;if(min.y<.03&&max.y<.46)on=m});g.attributes.position.array.set(free);g.attributes.position.needsUpdate=true;if(on)press(g,on.geometry.attributes.position);else stand(g);still.p.set(g.attributes.position.array);anew=2};
  // The skin at rest, and over it what the flesh does at each joint. All of it goes with the pose to the bones.
  const still={p:g.attributes.position.array.slice(),n:g.attributes.normal.array.slice()},moved=flesh(pose,H,g,between.hinges,()=>still),write=pose.write,hold=grips(pose,ctx.root);let anew=true,drawn=H.points;
  mesh.userData.flesh=moved.parts;
  const laid=()=>{calm?.before(anew,drawn);const changed=moved.move(drawn,!!anew);calm?.after(changed);anew=false};
  pose.write=function(){hold.hang();write.call(pose);between.follow();laid()};
  return {meshes:[mesh,body],parts:{body:mesh,hands:mesh},figure,
    cover(c){under.value.copy(c.shade);bare.value=c.bare??0;again=true},
    follow(dt,motion){
      // He sweats after half a minute of running, and dries in two.
      const hot=smooth(motion?.speed??0,2.6,4.6);now.value.y=clamp(now.value.y+dt*(hot>.02?hot/26:-1/110),0,1);
      keepNape();if(again&&free)shod();hold.settle();work(dt,motion?.speed)},
    detail(k){
      now.value.z=k===2?0:1;
      keepNape(); // the face has just written its points anew for this distance
      if(!met)throw Error('The skin has not been joined to his head: await join() first');
      const t=H.tier[tiers[k]];g.setDrawRange(t.start,t.count);if(t.points>drawn)anew=true;drawn=t.points;if(calm||anew)laid()
    },
    /** Once, when head and hair are there: the slope of the neck, the line where head and body meet, the shoes, the net of the shoulders. */
    async join(breath=async()=>{}){
      if(met)return;met=true;
      // What the flesh has done so far is taken back first: this is the skin at rest.
      g.attributes.position.array.set(still.p);g.attributes.normal.array.set(still.n);let head=null;ctx.root.traverse(m=>{if(m.isSkinnedMesh&&m.name==='hero-head')head=m});
      if(head){own(head);await breath();keepNape=nape(head,ctx.root);await breath();await meet(H,g,head,names,breath);await breath()}
      free=g.attributes.position.array.slice();still.n.set(g.attributes.normal.array);shod();await breath();
      g.userData.even=calm=relax(pose,{body:mesh,head,base:()=>still,lip:H.lip,rim:H.rim,helpers:between,fixed:keepNape.points});
    },
    dispose(){pose.write=write;for(const b of between.bones.values())b.removeFromParent()}};
}

// His neck from behind, as the turnaround has it: at each height (metres at rest) half its breadth and where its back is.
// From the front the owner's neck runs straight down below the jaw, 6 % narrower than ours was: slimNeck in hero-head-data.js does it for throat and sides, this table for the back.
const NAPE=[[1.50,.1260,-.0885],[1.51,.1095,-.0866],[1.52,.0955,-.0838],[1.53,.0835,-.0795],[1.54,.0743,-.0742],[1.55,.0681,-.0692],[1.56,.0645,-.0650],[1.57,.0627,-.0618],[1.58,.0619,-.0594],[1.59,.0614,-.0573],[1.60,.0611,-.0553],[1.62,.0616,-.0545]];
// His neck in the owner's picture of the head stands upright and the shoulder leaves it in a hollow curve: so much is added at each of
// these heights to half the breadth, and behind. Filled at the foot of the neck it became a cone. It ends where the cloth begins
// (1.505 m, .115 from the middle), or the garments, which are draped on this body, would lie in the skin.
const SLOPE=[[0,0],[.0004,.0006],[.0056,.0006],[.0076,-.0015],[.0068,-.0046],[.0040,-.0062],[.0008,-.0064],[-.0014,-.0056],[-.0020,-.0040],[-.0016,-.0022],[-.0009,-.0010],[0,0]];
/**
 * The skin of the neck belongs to the mesh of the head. Behind and at the sides it is brought here to one even slope from
 * the ear to the end of the collarbone, with the bone that stands out at its foot and the two cords under the hair. What
 * lies there already stays where it is, so it fits any head.
 */
export function nape(head,root){
  const g=head.geometry,p=g.attributes.position,q=g.attributes.normal,I=g.index,n=p.count,moved=new Uint8Array(n),was=p.array,p0=was.slice(),q0=q.array.slice();let any=false;
  for(let i=0;i<n;i++){
    const x=was[3*i],y=was[3*i+1],z=was[3*i+2];if(y<1.497||y>1.612||z>.06)continue;
    let k=1;while(k<NAPE.length-1&&y>NAPE[k][0])k++;const [a,b]=[NAPE[k-1],NAPE[k]],[u,v]=[SLOPE[k-1],SLOPE[k]],f=clamp((y-a[0])/(b[0]-a[0]),0,1);
    // Throat, collarbones and the hollow before the slope stay, and the skin in which stubble is rooted (above 1.576 m).
    const lay=1-smooth(y,1.560,1.588)*smooth(z,-.030,0),out=u[0]+(v[0]-u[0])*f,w=a[1]+(b[1]-a[1])*f+out*lay*(out>0?smooth(-z,-.012,.012):1-smooth(z,.012,.028));
    // The middle of the neck leans forward as it goes up.
    const c=-.008+.022*smooth(y,1.51,1.60),d=c-a[2]-(b[2]-a[2])*f-lay*(1-smooth(z,.004,.022))*(u[1]+(v[1]-u[1])*f),back=(c-z)/d,side=Math.abs(x)/w,r=(Math.abs(back)**2.25+side**2.25)**(1/2.25);if(r<.62||r>1.7)continue;
    const on=smooth(y,1.497,1.525)*(1-smooth(y,1.568,1.612))*smooth(c-z,-.045,-.002)*smooth(r,.62,.76)*(1-smooth(r,1.35,1.7));if(on<=0)continue;
    // The seventh vertebra, and the cords beside the furrow of the nape.
    const behind=smooth(back,.5,.9),bump=.0026*Math.exp(-(((y-1.520)/.012)**2)-(x/.012)**2)+behind*smooth(y,1.530,1.560)*(1-smooth(y,1.568,1.600))*(.0016*Math.exp(-(((Math.abs(x)-.0145)/.0065)**2))-.0012*Math.exp(-((x/.006)**2))),s=1/r+bump/Math.hypot(x,z-c);
    was[3*i]=x+x*(s-1)*on;was[3*i+2]=z+(z-c)*(s-1)*on;moved[i]=1;any=true;
  }
  if(!any)return Object.assign(()=>{},{points:new Set()});
  // Sun and wind have been at it for years: deeper than the forehead, and hardly redder (reports/hero10/face-r5.md).
  const C=g.attributes.color;if(C&&!C.weathered){C.weathered=true;for(let i=0;i<n;i++){const x=p0[3*i],y=p0[3*i+1],z=p0[3*i+2],k=smooth(y,1.455,1.520)*(1-smooth(y,1.600,1.640))*smooth(-z,-.030,.030);if(k>0)C.setXYZ(i,C.getX(i)*(1-.095*k),C.getY(i)*(1-.125*k),C.getZ(i)*(1-.120*k))}C.needsUpdate=true}
  // Their slopes, from the faces round each place (points that lie in one place are one here).
  const place=new Map(),of=new Int32Array(n).fill(-1),sum=[];
  for(let i=0;i<n;i++){const y=was[3*i+1];if(y<1.48||y>1.63||was[3*i+2]>.08)continue;const k=Math.round(was[3*i]*2e4)+','+Math.round(y*2e4)+','+Math.round(was[3*i+2]*2e4);let j=place.get(k);if(j===undefined){j=sum.length/3;place.set(k,j);sum.push(0,0,0)}of[i]=j}
  // Where the new slope meets the old back there would be a step over the shoulder blades: the skin there is drawn even.
  const m=sum.length/3,at=new Float32Array(3*m),free=new Float32Array(m),next=Array.from({length:m},()=>new Set());
  for(let i=0;i<n;i++)if(of[i]>=0){const j=of[i];at.set(was.subarray(3*i,3*i+3),3*j);const x=Math.abs(at[3*j]),y=at[3*j+1];free[j]=smooth(y,1.485,1.498)*(1-smooth(y,1.535,1.560))*smooth(-at[3*j+2],-.01,.03)*(1-.55*Math.exp(-((x/.016)**2)))}
  for(let t=0;t<I.count;t+=3){const u=of[I.getX(t)],v=of[I.getX(t+1)],w=of[I.getX(t+2)];if(u<0||v<0||w<0)continue;next[u].add(v).add(w);next[v].add(u).add(w);next[w].add(u).add(v)}
  for(let k=0;k<24;k++)for(let j=0;j<m;j++)if(free[j]>0&&next[j].size){let x=0,y=0,z=0;for(const o of next[j]){const f=1/Math.max(1e-6,(at[3*o]-at[3*j])**2+(at[3*o+1]-at[3*j+1])**2+(at[3*o+2]-at[3*j+2])**2);x+=(at[3*o]-at[3*j])*f;z+=(at[3*o+2]-at[3*j+2])*f;y+=f}
    // Only out or in, away from the middle of the neck: no point passes its neighbour.
    const X=at[3*j],Z=at[3*j+2],l=Math.hypot(X,Z)||1,go=.5*free[j]*(x*X+z*Z)/(y*l);at[3*j]+=X/l*go;at[3*j+2]+=Z/l*go}
  for(let i=0;i<n;i++)if(of[i]>=0&&free[of[i]]>0){was.set(at.subarray(3*of[i],3*of[i]+3),3*i);moved[i]=1}
  // All meshes of the head, the light ones too: a small face says more than a large one.
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let t=0;t<I.count;t+=3){
    const u=[I.getX(t),I.getX(t+1),I.getX(t+2)];if(of[u[0]]<0||of[u[1]]<0||of[u[2]]<0)continue;
    a.fromBufferAttribute(p,u[0]);b.fromBufferAttribute(p,u[1]).sub(a);c.fromBufferAttribute(p,u[2]).sub(a);b.cross(c);b.multiplyScalar(1/Math.max(b.lengthSq()**1.25,1e-20));for(const i of u){const j=3*of[i];sum[j]+=b.x;sum[j+1]+=b.y;sum[j+2]+=b.z}
  }
  for(let i=0;i<n;i++)if(moved[i]){const j=3*of[i];a.set(sum[j],sum[j+1],sum[j+2]);if(a.lengthSq()<1e-16)continue;a.normalize();const y=was[3*i+1],e=smooth(y,1.487,1.500)*(1-smooth(y,1.600,1.612))*smooth(-was[3*i+2],-.045,-.02);b.fromBufferAttribute(q,i).lerp(a,e).normalize();q.setXYZ(i,b.x,b.y,b.z)}
  p.needsUpdate=q.needsUpdate=true;
  // hero-head.js writes the points of an expression from the head as it was built, or adds to what it finds there. So it keeps
  // its own arrays, which know nothing of this neck, and what is drawn is a second pair: his face, and this neck over it.
  const list=[],over=[p,q].map((from,k)=>{
    const to=new T.BufferAttribute(from.array.slice(),3),raw=k?q0:p0,add=new Float32Array(3*n);for(let i=0;i<3*n;i++)add[i]=from.array[i]-raw[i];
    from.array.set(raw);return {from,to,add,last:raw.slice(),seen:from.version,name:k?'normal':'position'}});
  for(let i=0;i<n;i++)if(moved[i])list.push(i);
  // The shade under the hair is drawn on the same points.
  (root??head).traverse(m=>{for(const o of over)if(m.geometry?.attributes[o.name]===o.from)m.geometry.setAttribute(o.name,o.to)});
  return Object.assign(()=>{
    for(const o of over){
      if(o.from.version===o.seen)continue;const a=o.from.array,to=o.to.array,{last,add}=o,{wrote,version}=o.from,only=wrote?.version===version&&o.seen===version-1;o.seen=version;
      // His face says which points it wrote; all of them are looked through only when it has written more than once since.
      if(only){for(let j=0;j<wrote.count;j++)for(let i=3*wrote.list[j],e=i+3;i<e;i++)if(a[i]!==last[i])to[i]=(last[i]=a[i])+add[i]}
      else for(let i=0;i<a.length;i++)if(a[i]!==last[i])to[i]=(last[i]=a[i])+add[i];
      o.to.clearUpdateRanges();for(const r of o.from.updateRanges)o.to.addUpdateRange(r.start,r.count);o.from.clearUpdateRanges();o.to.needsUpdate=true;
    }
  },{points:new Set(list)});
}

/**
 * hero-head.js draws the colour of the head towards that of the people kit's man along its rim, for a trunk that is not there
 * any more: a grey band over the collarbones. The head keeps its own colour here, and the body takes it over (meet).
 */
function own(head){
  const {position:p,color:C,mark}=head.geometry.attributes;if(!C||!mark)return;
  for(let i=0;i<p.count;i++)if(p.getY(i)<1.60&&mark.getZ(i)>.5)C.setXYZ(i,1,1,1);
  C.needsUpdate=true;
}
/** The broad colour of a picture at a place of it, linear; null where there are no pictures (tests). */
function colourOf(map){
  const image=map?.image;if(!image||typeof OffscreenCanvas==='undefined')return null;
  const s=512,x=new OffscreenCanvas(s,s).getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,s,s);const d=x.getImageData(0,0,s,s).data,l=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4,up=map.flipY;
  return (u,v)=>{const o=[0,0,0],a=Math.floor(u*s),b=Math.floor((up?1-v:v)*s);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const k=4*(clamp(b+j,0,s-1)*s+clamp(a+i,0,s-1));for(let c=0;c<3;c++)o[c]+=l(d[k+c])/9}return o};
}

/**
 * At the neck two meshes end in one line. The head is shaped once more when it is put on (hero-head.js, seated), so the
 * line is taken from it as it is now: place, slope, joints, colour, how round it is and how much sky it sees; and what lies
 * beside it goes along, less and less.
 */
async function meet(H,g,head,names,breath){
  const p=g.attributes.position,q=g.attributes.normal,{skinIndex:I,skinWeight:W}=g.attributes,h=head.geometry.attributes,a=new T.Vector3(),b=new T.Vector3(),list=head.skeleton.bones.map(o=>names.indexOf(o.name.replace(/^Bip01_/,''))),near=[],at=[],by=[],nor=[],m=H.rim.length;
  for(let i=0;i<h.position.count;i++){a.fromBufferAttribute(h.position,i);if(a.y<1.60&&a.y>1.30)near.push(i)}
  for(const i of H.rim){
    a.fromBufferAttribute(p,i);let best=-1,d=.02**2;for(const j of near){const e=b.fromBufferAttribute(h.position,j).distanceToSquared(a);if(e<d){d=e;best=j}}
    at.push(a.clone());by.push(best<0?new T.Vector3():b.fromBufferAttribute(h.position,best).clone().sub(a));nor.push(best<0?b.fromBufferAttribute(q,i).clone():b.fromBufferAttribute(h.normal,best).clone());near.to??=[];near.to.push(best);
  }
  // How much lighter or redder the head is at each point of the line than the skin that goes on there.
  const mine=colourOf(g.userData.map),his=colourOf(head.material.map),R=g.attributes.rim,S=g.attributes.sky,B=g.attributes.bend,t=g.attributes.uv,tone=H.rim.map((i,k)=>{
    const j=near.to[k];if(!mine||!his||j<0)return [1,1,1];const a=mine(t.getX(i),t.getY(i)),b=his(h.uv.getX(j),h.uv.getY(j)),c=h.color;return a.map((v,q)=>clamp(b[q]*(c?c.getComponent(j,q):1)/Math.max(v,.01),.5,1.9))});
  const share=new Float32Array(names.length),step=new T.Vector3(),slope=new T.Vector3(),lip=new Map(H.lip.map((v,k)=>[v,k]));let turn=0;
  await breath();
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i);if(a.y<1.28||a.y>1.60||Math.abs(a.x)>.30)continue;if(++turn%250===0)await breath();
    let d=1e9,k=-1,sum=0,light=0,red=0,green=0,blue=0,open=0,round=0;step.set(0,0,0);slope.set(0,0,0);share.fill(0);
    if(lip.has(i)){k=lip.get(i);d=0;step.copy(by[k]);slope.copy(nor[k]);sum=1}
    else{
      for(let j=0;j<m;j++){const e=at[j].distanceTo(a);if(e<d){d=e;k=j}}
      if(d>.07)continue;
      for(let j=0;j<m;j++){const e=at[j].distanceTo(a);if(e>d+.03)continue;const w=1/(e+3e-4)**2;sum+=w;step.addScaledVector(by[j],w);slope.addScaledVector(nor[j],w)}
    }
    const w=1-smooth(d,0,.07),j=near.to[k];a.addScaledVector(step,w/sum);p.setXYZ(i,a.x,a.y,a.z);
    b.fromBufferAttribute(q,i).lerp(slope.multiplyScalar(1/sum),1-smooth(d,0,.025)).normalize();q.setXYZ(i,b.x,b.y,b.z);
    // Broader than place and slope, so that no spot of the line is seen further down.
    for(let c=0;c<m;c++){const e=at[c].distanceTo(a),o=near.to[c];if(e>d+.035||o<0)continue;const f=1/(e+.002)**2;light+=f;red+=f*tone[c][0];green+=f*tone[c][1];blue+=f*tone[c][2];open+=f*(h.sky?h.sky.getW(o):1);round+=f*(h.bend?h.bend.getX(o):.3)}
    if(light>0){const f=1-smooth(d,.004,.068),f2=1-smooth(d,.002,.045);R.setXYZW(i,...[red,green,blue].map(v=>(1+f*(v/light-1))*128/255),f);if(h.sky)S.setW(i,S.getW(i)+f2*(open/light-S.getW(i)));if(h.bend)B.setX(i,B.getX(i)+f2*(round/light-B.getX(i)))}
    if(j<0)continue;
    const hang=1-smooth(d,.0005,.05);for(let c=0;c<4;c++){share[I.getComponent(i,c)]+=(1-hang)*W.getComponent(i,c);const o=list[h.skinIndex.getComponent(j,c)];if(o>=0)share[o]+=hang*h.skinWeight.getComponent(j,c)}
    const top=[...share.keys()].sort((x,y)=>share[y]-share[x]).slice(0,4),all=top.reduce((s,x)=>s+share[x],0);let left=255;
    top.forEach((x,c)=>{const v=c===3?left:Math.min(left,Math.round(share[x]/all*255));left-=v;I.array[4*i+c]=x;W.array[4*i+c]=v});if(left)W.array[4*i]+=left;
  }
  // The strip that runs on beneath his neck lies deep enough not to come through where the skin over it is pressed.
  for(const i of H.lip){a.fromBufferAttribute(p,i).addScaledVector(b.fromBufferAttribute(q,i),-.0045);p.setXYZ(i,a.x,a.y,a.z)}
  for(const k of [p,q,I,W,R,S,B])k.needsUpdate=true;
}

/**
 * Barefoot he stands on his heels, on the balls of his feet and on each toe; in the file the foot has the shape it has in a
 * shoe, with the toes off the ground. What bears him comes down to the ground here and lies flat on it; the arch stays.
 * hero.js sets him as high as the sole of his sandals is thick (SOLE), whatever he wears; so far the foot reaches down.
 */
const SOLE=.0095;
export function stand(g){
  const p=g.attributes.position,cell=.004,low=new Map(),key=(x,z)=>Math.round(x/cell)*4096+Math.round(z/cell),R=2;
  for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.04)continue;const x=p.getX(i),z=p.getZ(i);for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(a*a+b*b>R*R+1)continue;const k=key(x+a*cell,z+b*cell);if(!(low.get(k)<=y))low.set(k,y)}}
  const under=(x,z)=>{let s=0,n=0;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const y=low.get(key(x+a*cell,z+b*cell));if(y===undefined)continue;const w=1/(1+a*a+b*b);s+=y*w;n+=w}return n?s/n:0};
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y>.17)continue;const b=clamp(under(x,z),-.004,.016),bears=Math.max(1-smooth(z,-.030,-.004),smooth(z,.052,.074)),inner=1-smooth(Math.abs(x),.125,.150),
      down=b*Math.max(bears,.75*(1-inner)),v=y-down*(1-smooth(y-b,.004,.055));
    p.setY(i,(v>.010?v:v*(.16+.84*smooth(v,.0015,.010))-.0004*(1-smooth(v,0,.004)))-SOLE*(1-smooth(v,.015,.17)));
  }
}

/** Skin gives way under a strap: what would come through it lies a millimetre under it, and beside it the skin rises again. */
function press(g,strap){
  const p=g.attributes.position,q=g.attributes.normal,cell=.012,grid=new Map(),key=(x,y,z)=>x*73856093^y*19349663^z*83492791,at=v=>Math.floor(v/cell);
  for(let i=0;i<strap.count;i++){const y=strap.getY(i);if(y<.014||y>.45)continue;const k=key(at(strap.getX(i)),at(y),at(strap.getZ(i)));if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i)}
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y>.46)continue;const a=q.getX(i),b=q.getY(i),c=q.getZ(i);let in_=0;
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)for(const j of grid.get(key(at(x)+u,at(y)+v,at(z)+w))??[]){
      const dx=x-strap.getX(j),dy=y-strap.getY(j),dz=z-strap.getZ(j),deep=dx*a+dy*b+dz*c;if(deep<-.001||deep>.009)continue;
      const t=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-deep*deep));in_=Math.max(in_,(deep+.001)*(1-smooth(t,.004,.010)));
    }
    if(in_>0)p.setXYZ(i,x-a*in_,y-b*in_,z-c*in_);
  }
  p.needsUpdate=true;
}

// Between belt and hem nothing of the thigh may come through the folds. The hidden
// part of the leg is made a little slimmer, which nobody can see from outside. The
// cloth moves its folds out over what is left (hero-cloth.js, clear).
function slimmed(g,pose){
  const p=g.attributes.position,legs=['L','R'].map(s=>[pose.list[pose.at[s+'_Thigh']].P0,pose.list[pose.at[s+'_Calf']].P0]);
  const a=new T.Vector3(),d=new T.Vector3(),o=new T.Vector3(),A=24,Y=14,thick=[0,1].map(()=>new Float32Array(A*Y));
  const at=(x,y,z,k)=>{const [h,q]=legs[k];d.copy(q).sub(h);const t=clamp((h.y-y)/(h.y-q.y),-.25,1);o.copy(h).addScaledVector(d,t);a.set(x-o.x,0,z-o.z);return a.length()};
  const cell=(y,k)=>{const j=Math.floor((y-.60)/.40*Y),i=Math.floor(((Math.atan2(a.x,a.z)/(2*Math.PI))%1+1)%1*A)%A;return j<0||j>=Y?null:j*A+i};
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<.60||y>1||Math.abs(x)>.26)continue;
    const k=x>0===legs[0][0].x>0?0:1,r=at(x,y,z,k),s=1-.31*smooth(y,.64,.73)*(1-smooth(y,.90,.99));
    p.setXYZ(i,o.x+a.x*s,y,o.z+a.z*s);const c=cell(y,k);if(c!==null)thick[k][c]=Math.max(thick[k][c],r*s);
  }
  const out={r:0,need:0,ox:0,oz:0,ax:0,az:0};
  return {legs,thigh({x,y,z},k){
    const r=at(x,y,z,k),c=cell(y,k);if(c===null||r<1e-4)return null;
    const j=Math.floor(c/A),n=c%A;out.need=Math.max(thick[k][c],thick[k][j*A+(n+1)%A],thick[k][j*A+(n+A-1)%A]);
    out.r=r;out.ox=o.x;out.oz=o.z;out.ax=a.x;out.az=a.z;return out;
  }};
}
