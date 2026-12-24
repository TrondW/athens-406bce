// Lykos himself: a sailor's son of about twenty-two in a short working chiton
// girt at the waist, sandals, a felt cap hung on his belt and a small leather
// bag. The body, cloth, sandals and hair are the people kit's (see
// docs/PEOPLE.md). This man and his things are conjectural. The short belted
// chiton and the pilos of working men are common on Attic vases of the time.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadDress,clothMaterial,swapHead,hairMaterial,strandPicture,paintHead} from '../living/greek-dress.js';
import {skinLight} from '../living/skin-light.js';
import {skinnedEyes,eyeDisc,crowdEyes} from '../living/eyes.js';
import {Pose} from './hero-pose.js';
import {Skirt} from './hero-skirt.js';

const base='/external_assets/people-web/',HEM=.62,WAIST=1.0,CALM={};

export async function loadHeroBody({head:face='man_c',beard=.55,hair=0x4a2f1c,wool=0xb9ab8b,border=null,skin=[.90,.81,.73],height=.955}={}){
  const loader=new GLTFLoader(),get=n=>loader.loadAsync(`${base}${n}.glb`),textures=new T.TextureLoader();
  const picture=async(n,flip)=>{const t=await textures.loadAsync(`${base}${n}.png`);t.flipY=flip;t.anisotropy=8;t.needsUpdate=true;return t};
  const locksOf=face==='man_c'?'man_c':'man_a';
  const [file,donor,walks,stands,tunic,sandals,locks,mask,own,strands,weave,report]=await Promise.all([get('man_a'),face==='man_a'?null:get(face),get('men-walk'),get('men-stand'),
    loadDress('tunic'),loadDress('sandals-man_a'),loadDress(`youth-hair-${locksOf}`),picture(face+'-hair',false),picture('man_a-hair',false),strandPicture(),textures.loadAsync(base+'linen-normal.jpg'),fetch(base+'people.json').then(r=>r.json())]);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,5);weave.anisotropy=8;
  const o=file.scene,root=new T.Group();root.name='hero';
  if(donor)swapHead(o,donor.scene,report[face].skin.map((v,k)=>v/report.man_a.skin[k]),face==='man_b');
  root.add(o);root.updateMatrixWorld(true);
  let body,head,chest;const spare=[];
  o.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    if(m.material.name==='body')body=m;else if(m.material.name==='head'){if(m.name==='chest')chest=m;else head=m}else spare.push(m);
  });
  const pose=new Pose(o),clips={};
  for(const c of [...walks.animations,...stands.animations]){c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion')||/Pelvis\.position$/.test(t.name));clips[c.name]=c}

  const burnt=new T.Color(...skin),grain={value:0},gaze={value:new T.Vector3()},look=new Float32Array(8);let clock=0;
  if(donor&&chest)joined(head,chest,pose.list[pose.at.Neck].P0,{mask,hair:new T.Color(hair),beard});
  paintHead(head,{mask,color:hair,beard});
  if(chest)paintHead(chest,{mask:own,color:hair,beard});
  // Sun and salt: nose, cheekbones, brow and the back of the neck are redder.
  for(const m of [head,chest])if(m){
    const painted=m.material.onBeforeCompile;m.material.color.multiply(burnt);
    m.material.onBeforeCompile=function(s,r){
      painted.call(this,s,r);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSun;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSun=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSun;')
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          {vec3 q=vec3(abs(vSun.x),vSun.yz);
          float burn=smoothstep(.055,.0,length((q-vec3(.0,1.655,.125))*vec3(1.4,1.,1.)))+.8*smoothstep(.05,.0,length(q-vec3(.052,1.655,.085)))+.45*smoothstep(.05,.0,length((q-vec3(.03,1.735,.10))*vec3(.6,1.3,1.)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,.80,.74),clamp(burn,0.,1.)*.42*(1.-hairCover));}`);
      skinnedEyes(s,{gaze});
      skinLight(s,'1.-hairCover','0.',{wet:eyeDisc,rep:'vec2(12.6)',limb:'0.',lines:'.00085*(1.-hairCover)'});
    };
    m.material.customProgramCacheKey=()=>'hero-head';
  }
  {
    const m=body.material=body.material.clone(),under={value:new T.Color(wool).multiplyScalar(.42)};
    m.color.multiply(burnt);m.roughness=.70;
    m.onBeforeCompile=s=>{
      s.uniforms.shift=under;
      // Under the cloth the skin draws in by a centimetre, so it never shows through.
      s.uniforms.palmSide={value:pose.Lhand.palm};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;varying float vPalm;uniform vec3 palmSide;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vPalm=dot(normalize(objectNormal),vec3(palmSide.x*sign(position.x),palmSide.yz));transformed-=normalize(objectNormal)*.013*smoothstep(.60,.70,position.y)*(1.-smoothstep(1.32,1.38,position.y))*(1.-smoothstep(.19,.23,abs(position.x)));');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest;varying float vPalm;uniform vec3 shift;float shifted;
float gh3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float gn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh3(i),gh3(i+vec3(1,0,0)),f.x),mix(gh3(i+vec3(0,1,0)),gh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh3(i+vec3(0,0,1)),gh3(i+vec3(1,0,1)),f.x),mix(gh3(i+vec3(0,1,1)),gh3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <map_fragment>',`#include <map_fragment>
          shifted=smoothstep(.715,.725,vRest.y)*(1.-smoothstep(1.245,1.265,vRest.y))*(1.-smoothstep(.195,.215,abs(vRest.x)));
          diffuseColor.rgb=mix(diffuseColor.rgb,shift*(.86+.14*sin(vRest.x*210.+sin(vRest.y*31.))),shifted);
          {
            // A month at the oar in the sun: shoulders and forearms are burnt.
            float side=abs(vRest.x),burn=smoothstep(1.34,1.43,vRest.y)*smoothstep(.10,.16,side)*(1.-smoothstep(.27,.36,side))+.85*smoothstep(.36,.46,side)*(1.-.5*smoothstep(.56,.64,side));
            float peel=smoothstep(.62,.74,gn3(vRest*58.))*smoothstep(1.38,1.43,vRest.y);
            diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.72,.62),clamp(burn,0.,1.)*.52);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.55,.44),peel*burn*.10);
            // Years of wet rope: thickened pale ridges across the palms.
            float hand=smoothstep(.590,.625,side)*smoothstep(.15,.6,vPalm),along=(side*.83-vRest.y*.55)*1.;
            float ridge=smoothstep(.55,.95,sin(along*390.+2.2*gn3(vRest*60.)))*smoothstep(.35,.6,gn3(vRest*vec3(40.,40.,90.)+7.));
            diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(1.,.80,.75),hand*.7),vec3(.80,.58,.48),hand*ridge*.62);
            // Dust on the feet and shins.
            float dust=(1.-smoothstep(.03,.30,vRest.y))*.42;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.31,.22),dust);
          }`)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,shifted);');
      skinLight(s,'1.-shifted');
    };
    m.customProgramCacheKey=()=>'hero-body';
  }

  // ---- cloth ----
  const cord=new T.MeshStandardMaterial({color:0x4a2a18,roughness:.8,side:T.DoubleSide}),cloth=clothMaterial({color:wool,border,weave});
  worn(cloth);
  const data=tunic.data.arrays,points=Float32Array.from(data.stand);
  for(let i=1;i<points.length;i+=3)if(points[i]<WAIST)points[i]=WAIST-(WAIST-points[i])*(WAIST-HEM)/(WAIST-.53);
  clear(points,body,pose);
  const skirt=new Skirt(pose,points,{hem:HEM});
  const rest=new Map(),bones=tunic.data.bones.map(n=>{const b=body.skeleton.bones.find(b=>b.name===n.replaceAll(' ','_'));if(!b)throw Error('No bone '+n);return b});
  for(const b of bones)rest.set(b,root.matrixWorld.clone().invert().multiply(b.matrixWorld).invert());
  const frames=skirt.bones(root),skeleton=new T.Skeleton([...bones,...frames.map(f=>f.bone)],[...bones.map(b=>rest.get(b)),...frames.map(f=>f.inverse)]);
  const {joints,weights}=skirt.weights(points,data.joints,data.weights,bones.length);
  const put=(geometry,material,name)=>{const m=new T.SkinnedMesh(geometry,material);m.name=name;m.bind(skeleton,new T.Matrix4());root.add(m);return m};
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(data.index,1));g.setAttribute('position',new T.BufferAttribute(points,3));
  g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(data.standNormal,x=>x/127),3));g.setAttribute('uv',new T.BufferAttribute(data.uv,2));
  g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
  tunic.data.groups.forEach(([a,n],i)=>n&&g.addGroup(a,n,i));
  const chiton=put(g,[cloth,cord],'chiton');

  const leather=[new T.MeshStandardMaterial({color:0x7a5230,roughness:.85}),new T.MeshStandardMaterial({color:0x4d2d18,roughness:.7,side:T.DoubleSide})];
  const shoes=sandals.skinned('stand',leather,body,root);
  const strand=hairMaterial({map:strands,color:hair});strand.alphaToCoverage=false;
  const styled=strand.onBeforeCompile;
  strand.onBeforeCompile=(s,r)=>{
    styled.call(strand,s,r);s.uniforms.heroGrain=grain;
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float heroGrain;')
      .replace('if (diffuseColor.a < alphaTest) discard;','if(diffuseColor.a<mix(.12,.88,fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*heroGrain,vec2(.06711056,.00583715))))))discard;');
  };
  strand.customProgramCacheKey=()=>'hero-hair';
  const curls=locks.skinned('stand',[strand,strand],body,root);

  // ---- bag, strap and cap ----
  const things=belongings(points,data,{put,root,weave});
  const gear=[things.bag,things.cap];

  root.scale.setScalar(height);
  root.traverse(m=>{
    if(!m.isMesh)return;
    m.frustumCulled=false;m.receiveShadow=true;m.castShadow=m.userData.castShadow=m===body||m===chiton||m===head||m===things.bag||m===things.cap;
    if(!m.isSkinnedMesh&&!m.children.length)m.add(new T.Object3D());
    if(!/^(chiton|hero-)/.test(m.name))m.name='hero-'+(m.name||m.material.name||'part');
    for(const q of [m.material].flat())q.userData.keepShader=true;
  });
  // The brow, eyes and lashes come with the head; nothing else is drawn.
  void curls;void shoes;
  const swings=gear.map(m=>({m,a:[0,0],s:[0,0],at:m.userData.at,p:new T.Vector3(),v:new T.Vector3(),old:null}));
  const v=new T.Vector3(),q=new T.Quaternion(),tilt=new T.Quaternion(),e=new T.Euler();
  return {root,pose,clips,skirt,grain,parts:{body,head,chest,chiton,shoes,curls,...things},height,
    /** Cloth and hanging things follow the pose. motion gives his place in the city. */
    follow(dt,motion){
      grain.value=(grain.value+1)%64;
      // His eyes rest on things and jump, as everyone's do.
      crowdEyes(CALM,.37,clock+=dt,0,look);gaze.value.set(0,look[6],look[7]);
      skirt.step(dt,motion);skirt.write(frames);
      const pel=pose.list[pose.at.Pelvis];q.copy(pel.Q).multiply(tilt.copy(pel.Q0).invert());
      for(const w of swings){
        v.copy(w.at).sub(pel.P0).applyQuaternion(q).add(pel.P);w.m.position.copy(v);
        // Hung from one point: it lags when that point speeds up.
        motion.toWorld(v.x,v.z,w.p);w.p.y=motion.y+v.y*height;
        if(w.old&&dt>0){
          const vx=(w.p.x-w.old.x)/dt,vy=(w.p.y-w.old.y)/dt,vz=(w.p.z-w.old.z)/dt,cl=x=>T.MathUtils.clamp(x,-45,45),ax=cl((vx-w.v.x)/dt),az=cl((vz-w.v.z)/dt),up=T.MathUtils.clamp((vy-w.v.y)/dt,-9,30);
          const s=Math.sin(motion.yaw),c=Math.cos(motion.yaw),side=ax*c-az*s,fore=ax*s+az*c,G=(9.8+up)/w.m.userData.length;
          for(let n=0;n<3;n++){
            const h=dt/3;
            w.s[0]+=(-G*w.a[0]+fore/w.m.userData.length*.6-9*w.s[0])*h;w.s[1]+=(-G*w.a[1]-side/w.m.userData.length*.6-9*w.s[1])*h;
            w.a[0]+=w.s[0]*h;w.a[1]+=w.s[1]*h;
            // The hip stops it on the inner side.
            const out=Math.sign(w.at.x),lift=out*w.a[1];if(lift<-.04){w.a[1]=-.04*out;w.s[1]*=-.2}
            for(const i of [0,1]){const m=i?.5:.7;if(Math.abs(w.a[i])>m){w.a[i]=Math.sign(w.a[i])*m;w.s[i]*=.3}}
          }
          w.v.set(vx,vy,vz);
        }
        (w.old??=new T.Vector3()).copy(w.p);
        w.m.quaternion.setFromEuler(e.set(w.a[0],0,w.a[1])).multiply(tilt.setFromAxisAngle(T.Object3D.DEFAULT_UP,yawOf(q)));
      }
    },
    reset(){skirt.reset();for(const w of swings){w.old=null;w.a=[0,0];w.s=[0,0];w.v.set(0,0,0)}},
  };
}
const _f=new T.Vector3(),yawOf=q=>{_f.set(0,0,1).applyQuaternion(q);return Math.atan2(_f.x,_f.z)};

// Sun-bleached at the shoulders, salt and dust at the hem.
function worn(m){
  const before=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{
    before.call(m,s,r);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWorn=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWorn;float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        {vec2 p=vUv;float slub=wn(vec2(p.x*36.,p.y*900.))*.6+wn(vec2(p.x*900.,p.y*36.))*.4,blot=wn(p*7.)*.6+wn(p*19.)*.4;
        diffuseColor.rgb*=.90+.17*slub;diffuseColor.rgb*=mix(vec3(1.),vec3(.93,.90,.84),smoothstep(.45,.75,blot));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.07,1.06,1.05),smoothstep(1.25,1.45,vWorn.y));
        // One repair: a patch of darker wool, sewn round with thick thread.
        vec2 at=(vec2(vWorn.x,vWorn.y)-vec2(.070,.775))*mat2(.985,-.17,.17,.985)/vec2(.036,.045);float back=step(vWorn.z,-.02),edge=max(abs(at.x),abs(at.y));
        float patchy=back*(1.-smoothstep(.95,1.0,edge));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.70,.63,.55),patchy);
        float run=abs(at.x)>abs(at.y)?at.y*.045:at.x*.036,stitch=back*smoothstep(.05,.02,abs(edge-.88))*step(.45,fract(run*140.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.07),stitch*.85);
        diffuseColor.rgb*=1.-.35*back*smoothstep(.10,.0,abs(edge-1.03));
        float dirt=(1.-smoothstep(.62,.80,vWorn.y+.05*blot))*.55;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.70,.56),dirt);}`);
  };
  m.customProgramCacheKey=()=>'hero-cloth';
}

function belongings(points,data,{put,root}){
  const n=points.length/3,at=i=>new T.Vector3(points[3*i],points[3*i+1],points[3*i+2]),torso=[];
  for(let i=0;i<n;i++)if(points[3*i+1]>.93&&points[3*i+1]<1.56&&Math.abs(points[3*i])<.235)torso.push(i);
  // The strap runs over the right shoulder and under the left arm to the hip.
  const top=new T.Vector3(-.115,1.50,-.01),low=new T.Vector3(.185,.985,-.03),mid=top.clone().lerp(low,.5),U=low.clone().sub(top).normalize(),V=new T.Vector3(0,0,1),N=new T.Vector3().crossVectors(U,V).normalize();
  const R=64,reach=new Float32Array(R),who=[];
  for(let k=0;k<R;k++){
    const a=k/R*Math.PI*2,d=U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a));let best=0;
    for(const i of torso){const p=at(i).sub(mid),off=Math.abs(p.dot(N));if(off>.022)continue;const s=p.dot(d),c=p.clone().addScaledVector(N,-p.dot(N)).addScaledVector(d,-s).length();if(s>best&&c<.014+.03*s){best=s}}
    reach[k]=best;
  }
  // Pulled tight it spans the hollows: the hull of what it lies on.
  const flat=reach.slice(),turn=Math.PI*2/R;
  for(let k=0;k<R;k++)for(let i=1;i<R/2-1;i++)for(let j=1;j<R/2-i;j++){
    const p=flat[(k-i+R)%R],q=flat[(k+j)%R],A=i*turn,B=j*turn,d=p*Math.sin(A)+q*Math.sin(B);if(d>1e-6)reach[k]=Math.max(reach[k],p*q*Math.sin(A+B)/d);
  }
  const pos=[],uv=[],idx=[],ji=[],we=[],W=.013,full=data.weights instanceof Uint16Array?65535:255;
  for(let k=0;k<=R;k++){
    const a=k/R*Math.PI*2,d=U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a)),p=mid.clone().addScaledVector(d,reach[k%R]+.004);
    let near=torso[0],best=9;for(const i of torso){const q=at(i).distanceToSquared(p);if(q<best){best=q;near=i}}
    // A flat strap with a little thickness: five points across.
    for(const [s,h] of [[-1,-.002],[-1,.002],[0,.0034],[1,.002],[1,-.002]]){pos.push(...p.clone().addScaledVector(N,s*W).addScaledVector(d,h).toArray());uv.push(k*.05,s);for(let c=0;c<4;c++){ji.push(data.joints[4*near+c]);we.push(data.weights[4*near+c]/full)}}
    if(k<R)for(let s=0;s<4;s++){const b=5*k+s;idx.push(b,b+5,b+1,b+1,b+5,b+6)}
  }
  void who;
  const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.BufferAttribute(Uint16Array.from(ji),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(we,4));g.computeVertexNormals();
  const hide=new T.MeshStandardMaterial({color:0x5f3a20,roughness:.72,side:T.DoubleSide});rubbed(hide);
  const strap=put(g,hide,'hero-strap');

  // A goatskin pouch: gathered mouth, soft bottom, a flap with a bone toggle.
  const rows=22,cols=36,P=[],I=[];
  for(let j=0;j<=rows;j++){
    const t=j/rows,y=-.012-.185*t,round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(t-.52)/.48),2.6))),neck=.62+.38*Math.min(1,t/.30)**.7;
    for(let i=0;i<cols;i++){
      const a=i/cols*Math.PI*2,pleat=1+.045*(1-Math.min(1,t/.45))*Math.sin(a*13),sag=1+.10*t,w=.084*neck*round*pleat*sag,d=.034*(.7+.6*t)*round*pleat;
      // What is in it shows: the foot of a cup, a scraper on edge, two small hard things.
      const X=Math.cos(a)*.079,lump=(x,h,r,k)=>k*Math.exp(-(((X-x)**2+(y-h)**2)/(r*r))),out=lump(.020,-.150,.034,.013)+lump(-.040,-.125,.013,.008)+lump(-.026,-.172,.012,.008);
      P.push(w*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.82,y,(d+(Math.sin(a)>0?out:out*.4)*round)*Math.sin(a));
      if(j<rows){const p=j*cols+i,q=j*cols+(i+1)%cols;I.push(p,q,p+cols,q,q+cols,p+cols)}
    }
  }
  const pouch=new T.BufferGeometry();pouch.setIndex(I);pouch.setAttribute('position',new T.Float32BufferAttribute(P,3));
  // The flap falls over the front third.
  const F=[],FI=[],fr=10,fc=16;
  for(let j=0;j<=fr;j++)for(let i=0;i<=fc;i++){
    const u=i/fc*2-1,t=j/fr,w=.074*(1-.42*t*t*Math.abs(u)),drop=t*.118*(1-.22*u*u);
    F.push(u*w,-.004-Math.max(0,drop-.018),-.022+Math.min(1,drop/.020)*(.052+.016*Math.sin(Math.min(1,drop/.11)*2.2))*(1-.30*u*u)+.004);
    if(j<fr&&i<fc){const p=j*(fc+1)+i;FI.push(p,p+fc+1,p+1,p+1,p+fc+1,p+fc+2)}
  }
  const flap=new T.BufferGeometry();flap.setIndex(FI);flap.setAttribute('position',new T.Float32BufferAttribute(F,3));
  const bagHide=new T.MeshStandardMaterial({color:0x8a5a34,roughness:.78,side:T.DoubleSide}),flapHide=new T.MeshStandardMaterial({color:0x6d4224,roughness:.70,side:T.DoubleSide});rubbed(bagHide);rubbed(flapHide);
  for(const q of [pouch,flap])q.computeVertexNormals();
  const bag=new T.Mesh(pouch,bagHide),lid=new T.Mesh(flap,flapHide);bag.add(lid);
  const toggle=new T.Mesh(new T.CapsuleGeometry(.0042,.022,4,10).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color:0xd8c7a0,roughness:.5}));toggle.position.set(0,-.098,.052);bag.add(toggle);
  // The strigil is too long for it: the bronze loop of the handle looks out.
  const bronze=new T.MeshStandardMaterial({color:0x8a6a35,roughness:.42,metalness:.75}),bend=new T.CatmullRomCurve3([[.050,-.07,.004],[.062,-.01,.004],[.070,.035,.004],[.078,.052,.004],[.087,.046,.004],[.086,.018,.004],[.080,-.03,.004]].map(p=>new T.Vector3(...p)));
  const strigil=new T.Mesh(new T.TubeGeometry(bend,28,.0036,7).scale(1,1,1.8),bronze);bag.add(strigil);
  // He wears it on the left hip, flat side in.
  const holder=new T.Group();void holder;
  const twist=new T.Matrix4().makeRotationY(Math.PI/2-.35);for(const q of [pouch,flap,strigil.geometry])q.applyMatrix4(twist);toggle.position.applyMatrix4(twist);toggle.rotation.y=Math.PI/2-.35;
  bag.name='hero-bag';bag.userData={at:new T.Vector3(.225,.985,-.045),length:.16};root.add(bag);

  // The felt cap hangs from the belt by its loop, half flattened.
  const pr=[[.004,0],[.018,-.006],[.040,-.040],[.062,-.090],[.079,-.140],[.090,-.180],[.096,-.200],[.099,-.206],[.095,-.208],[.088,-.196],[.074,-.140],[.050,-.075],[.02,-.03]].map(([r,y])=>new T.Vector2(r,y));
  const felt=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(40),44);
  {const p=felt.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),d=1+.05*Math.sin(3*a+y*24)+.03*Math.sin(7*a-y*40);p.setXYZ(i,x*1.10*d,y+.006*Math.sin(2*a+1),z*.46*d+.012*Math.sin(y*22))}felt.computeVertexNormals()}
  felt.applyMatrix4(new T.Matrix4().makeRotationY(-Math.PI*.30));
  const wool=new T.MeshStandardMaterial({color:0x9a6a45,roughness:1,side:T.DoubleSide});fuzz(wool);
  const cap=new T.Mesh(felt,wool);cap.name='hero-pilos';cap.userData={at:new T.Vector3(-.120,1.040,-.128),length:.17};
  const loop=new T.Mesh(new T.TorusGeometry(.013,.0022,6,18),hide);loop.position.y=.010;cap.add(loop);root.add(cap);
  return {strap,bag,cap};
}
const grainy=(m,code,key)=>{
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;float gh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+code)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float h=(gn(vAt*420.)*.6+gn(vAt*150.)*.8)*.0007*(1.-smoothstep(.0008,.0030,length(fwidth(vAt))));vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,normal),t=cross(normal,a);float d=dot(a,r);normal=normalize(normal-sign(d)*(dFdx(h)*r+dFdy(h)*t)/max(abs(d),1e-9));}`);
  };m.customProgramCacheKey=()=>key;
};
const rubbed=m=>grainy(m,'{float n=gn(vAt*46.)*.6+gn(vAt*130.)*.4;diffuseColor.rgb*=.70+.55*n;roughnessFactor*=.82+.3*n;}','hero-hide');
const fuzz=m=>grainy(m,'{float n=gn(vAt*70.)*.5+gn(vAt*330.)*.5;diffuseColor.rgb*=.78+.42*n;}','hero-felt');

/**
 * Head and breast come from two people. Under the jaw the breast takes on the neck above it, its girth,
 * the lie of its surface and its colour, and loses them again over a hand's breadth, so no ring shows there.
 */
function joined(head,chest,neck,{mask,hair,beard}){
  const S=48,v=new T.Vector3(),above=p=>p.y-neck.y-.061+.55*(p.z-neck.z),smooth=T.MathUtils.smoothstep;
  const read=image=>{if(typeof OffscreenCanvas==='undefined')return ()=>[160,120,100];const c=new OffscreenCanvas(image.width,image.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
    return (u,v)=>{const i=4*(Math.min(c.height-1,Math.max(0,Math.floor(v*c.height)))*c.width+Math.min(c.width-1,Math.max(0,Math.floor(u*c.width))));return [d[i],d[i+1],d[i+2]]}};
  const linear=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  const rim=m=>{const g=m.geometry,out=[];for(const i of new Set(g.index.array)){v.fromBufferAttribute(g.attributes.position,i);const h=above(v);if(Math.abs(h)<.014)out.push({i,h,p:v.clone()})}return out};
  const upper=rim(head),lower=rim(chest),cz=(Math.max(...upper.map(q=>q.p.z))+Math.min(...upper.map(q=>q.p.z)))/2;
  // What the edge is like in each direction round the neck.
  const round=(list,m,cover)=>{
    const {normal,uv}=m.geometry.attributes,look=read(m.material.map?.image),t=m.material.color;
    for(const q of list){q.a=Math.atan2(q.p.x,q.p.z-cz);q.r=Math.hypot(q.p.x,q.p.z-cz);q.n=new T.Vector3().fromBufferAttribute(normal,q.i);const c=look(uv.getX(q.i),uv.getY(q.i)).map(linear),k=cover?cover(uv.getX(q.i),uv.getY(q.i)):0;q.c=[t.r,t.g,t.b].map((v,j)=>v*c[j]*(1-k)+hair.toArray()[j]*.8*k)}
    return Array.from({length:S},(_,s)=>{
      const o={r:0,n:new T.Vector3(),c:[0,0,0]};let sum=0;
      for(const q of list){const d=Math.atan2(Math.sin(q.a-s/S*2*Math.PI),Math.cos(q.a-s/S*2*Math.PI)),w=Math.exp(-((d/.17)**2)-(q.h/.007)**2);sum+=w;o.r+=w*q.r;o.n.addScaledVector(q.n,w);for(let k=0;k<3;k++)o.c[k]+=w*q.c[k]}
      o.r/=sum;o.n.normalize();o.c=o.c.map(v=>v/sum);return o});
  };
  const stubble=read(mask?.image),up=round(upper,head,(u,v)=>Math.min(1,Math.max(stubble(u,v)[0]/255,.8*beard*stubble(u,v)[1]/255))),low=round(lower,chest);
  const g=chest.geometry,p=g.attributes.position,n=g.attributes.normal,tone=new Float32Array(3*p.count).fill(1),m=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);const h=above(v),w=1-smooth(-h,.002,.062);if(w<=0)continue;
    const a=((Math.atan2(v.x,v.z-cz)/(2*Math.PI)+1)%1)*S,s=Math.floor(a)%S,f=a-Math.floor(a),q=(s+1)%S,of=(t,k)=>t[s][k]*(1-f)+t[q][k]*f,r=Math.hypot(v.x,v.z-cz);
    const more=(of(up,'r')-of(low,'r'))*w-.0009*smooth(h,-.006,-.002);p.setXYZ(i,v.x*(1+more/r),v.y,cz+(v.z-cz)*(1+more/r));
    m.copy(up[s].n).lerp(up[q].n,f);v.fromBufferAttribute(n,i).lerp(m,w*w).normalize();n.setXYZ(i,v.x,v.y,v.z);
    for(let k=0;k<3;k++)tone[3*i+k]=1+w*(T.MathUtils.clamp((up[s].c[k]*(1-f)+up[q].c[k]*f)/(low[s].c[k]*(1-f)+low[q].c[k]*f),.5,1.6)-1);
  }
  g.setAttribute('color',new T.BufferAttribute(tone,3));chest.material=chest.material.clone();chest.material.vertexColors=true;p.needsUpdate=n.needsUpdate=true;
}

// Between belt and hem nothing of the thigh may come through the folds. The
// hidden part of the leg is made a little slimmer, and any fold that still
// cuts into it is moved out. Neither can be seen from outside.
function clear(cloth,body,pose){
  const g=body.geometry=body.geometry.clone(),p=g.attributes.position=g.attributes.position.clone(),legs=['L','R'].map(s=>[pose.list[pose.at[s+'_Thigh']].P0,pose.list[pose.at[s+'_Calf']].P0]);
  const a=new T.Vector3(),d=new T.Vector3(),o=new T.Vector3(),ramp=(x,a,b)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},A=24,Y=14,thick=[0,1].map(()=>new Float32Array(A*Y));
  g.userData.rest=p.array.slice();
  const at=(x,y,z,k)=>{const [h,q]=legs[k];d.copy(q).sub(h);const t=T.MathUtils.clamp((h.y-y)/(h.y-q.y),-.25,1);o.copy(h).addScaledVector(d,t);a.set(x-o.x,0,z-o.z);return a.length()};
  const cell=(y,k)=>{const j=Math.floor((y-.60)/.40*Y),i=Math.floor(((Math.atan2(a.x,a.z)/(2*Math.PI))%1+1)%1*A)%A;return j<0||j>=Y?null:j*A+i};
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<.60||y>1||Math.abs(x)>.26)continue;
    const k=x>0===legs[0][0].x>0?0:1,r=at(x,y,z,k),s=1-.20*ramp(y,.655,.74)*(1-ramp(y,.90,.99));
    p.setXYZ(i,o.x+a.x*s,y,o.z+a.z*s);const c=cell(y,k);if(c!==null)thick[k][c]=Math.max(thick[k][c],r*s);
  }
  for(let i=0;i<cloth.length;i+=3){
    const x=cloth[i],y=cloth[i+1],z=cloth[i+2];if(y<.60||y>.97||Math.abs(x)>.34)continue;
    for(const k of [0,1]){
      const r=at(x,y,z,k),c=cell(y,k);if(c===null||r<1e-4)continue;
      const j=Math.floor(c/A),n=c%A,need=Math.max(thick[k][c],thick[k][j*A+(n+1)%A],thick[k][j*A+(n+A-1)%A])+.012;
      // Only outward from the whole man: never into the other leg.
      if(r<need&&(a.x*Math.sign(legs[k][0].x)>-.03||Math.abs(a.z)>.05)){cloth[i]=o.x+a.x*need/r;cloth[i+2]=o.z+a.z*need/r}
    }
  }
}
