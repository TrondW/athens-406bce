// The dressed, animated people from the people study, standing in for the
// nearest members of the crowd while a film is rendered (`?crowd=film`).
// Offline only: every person takes 12 to 16 draws at full detail.
import {at as addressOf} from '../core/address.js';
import {streetStep} from './crowds.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {skinLight} from './skin-light.js';
import {loadDress,clothMaterial,swapHead,hairMaterial,paintHead} from './greek-dress.js';
import {PersonLod,lodReady} from './people-lod.js';
import {load,head as headLoads,hand as handLoads,stick as sticks} from './film-loads.js';
import {goodsMaterial} from '../world/house-fronts.js';

const base='/external_assets/people-web/';
const women=new Set([3,4,8,9]);
// Cloth and border. Undyed wool, madder, weld, woad and murex shades.
const cloths=[[0xe2d8c0,0x5b2333],[0xb8a582,0x6d2a1c],[0x8c3b2a,0xd9c79c],[0xded3ba,0x33425c],[0xd0b77c,0x7a2a22],
  [0xb5562f,0x6d3a28],[0x4c6480,0xd9cfae],[0xe8e0cc,0x8a3a2a],[0x7d6a4c,0xc9b88e],[0xc48a3c,0x5b2333],[0x6f7a4c,0xe0d6b8],
  [0x7b3f52,0xd8c7a0],[0xeee7d6,0x3c5a52],[0x9c6b48,0xe0d2ae]];
const hairs=[0x5c3d22,0x4a3220,0x7a5433,0x8a5f38,0x3b2a1e];
const caps=[0xb5562f,0x4c6480,0xe8e0cc,0x7b3f52,0x8c3b2a,0xc48a3c];
const men=[['man_a',null],['man_a','man_b'],['man_a','man_c']];

// Steady numbers from 0 to 1 that belong to one person.
const noise=seed=>k=>{const v=Math.sin(seed*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const shape=(name,i)=>{let h=i*31;for(const c of name.replace(/_[LR](?=[A-Z])/,'_'))h=(h*33+c.charCodeAt(0))%9973;return noise(h)(1)*2-1};
/** The middle of a joint's movement in a clip. */
function middle(clip,name){
  const track=clip.tracks.find(t=>t.name===`${name}.quaternion`);
  if(!track)return null;
  const m=new T.Quaternion().fromArray(track.values),q=new T.Quaternion(),sum=[0,0,0,0];
  for(let i=0;i<track.values.length;i+=4){q.fromArray(track.values,i);const s=q.dot(m)<0?-1:1;[q.x,q.y,q.z,q.w].forEach((v,k)=>{sum[k]+=s*v})}
  return m.set(...sum).normalize();
}

export async function loadFilmPeople({walkingMen=62,walkingWomen=44,standingMen=66,standingWomen=48}={}){
  const loader=new GLTFLoader(),get=n=>loader.loadAsync(addressOf(`${base}${n}.glb`)),clips={};
  const report=await(await fetch(addressOf(base+'people.json'))).json();
  for(const sex of ['men','women'])for(const k of ['walk','stand'])for(const c of (await get(`${sex}-${k}`)).animations){
    c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion')||/Pelvis\.position$/.test(t.name));
    clips[`${sex}/${c.name}`]=c;
  }
  const textures=new T.TextureLoader(),weave=await textures.loadAsync(addressOf(base+'linen-normal.jpg'));
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,5);weave.anisotropy=8;
  const picture=async(n,flip)=>{const t=await textures.loadAsync(addressOf(`${base}${n}.png`));t.flipY=flip;t.anisotropy=8;t.needsUpdate=true;return t};
  const dress={},kit={},mask={},bodies={};
  const heads=['man_a','man_b','man_c'];
  const locksOf=['hair-woman_a',...['man_a','man_c'].flatMap(b=>['youth-hair','hair','elder-hair'].map(k=>`${k}-${b}`)),
    ...heads.flatMap(b=>['beard','elder-beard'].map(k=>`${k}-${b}`))];
  await Promise.all([lodReady,
    ...['tunic','himation','peplos'].map(async n=>{dress[n]=await loadDress(n)}),
    ...['sakkos-woman_a','sandals-woman_a','sandals-man_a',...locksOf.flatMap(n=>[n,n+'.1',n+'.2'])].map(async n=>{kit[n]=await loadDress(n)}),
    ...[...heads,'woman_a'].map(async n=>{mask[n]=await picture(n+'-hair',false);bodies[n]=await get(n)})]);
  const strands=await picture('locks',true);
  const cord=new T.MeshStandardMaterial({color:0x4a2a18,roughness:.8,side:T.DoubleSide});
  const leather=[new T.MeshStandardMaterial({color:0x7a5230,roughness:.85}),new T.MeshStandardMaterial({color:0x4d2d18,roughness:.7,side:T.DoubleSide})];
  const group=new T.Group(),people=[];group.name='film:dressed-people';

  function make(i,woman,walking){
    const [bodyName,donor]=woman?['woman_a',null]:men[i%3];
    const age=woman?'adult':['adult','elder','youth','adult','adult'][i%5],elder=age==='elder';
    const garment=woman?'peplos':elder||i%5===3?'himation':'tunic';
    const [color,border]=cloths[(i*5+(woman?3:0)+(walking?7:0))%cloths.length];
    const hair=elder?0x6f6962:hairs[(i*3+(woman?1:0))%hairs.length];
    const o=clone(bodies[bodyName].scene),root=new T.Group();
    if(donor)swapHead(o,clone(bodies[donor].scene),report[donor].skin.map((v,k)=>v/report[bodyName].skin[k]),donor==='man_b');
    root.add(o);
    let body,head,chest;
    o.traverse(m=>{
      if(!m.isSkinnedMesh)return;
      m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
      if(m.material.name==='body')body=m;
      if(m.material.name==='head'){if(m.name==='chest')chest=m;else head=m}
    });
    const who=donor??bodyName,cloth=(c,b)=>[clothMaterial({color:c,border:b,weave}),cord];
    const worn=walking?dress[garment].walking(cloth(color,border)):dress[garment].skinned('stand',cloth(color,border),body,root);
    const lod=new PersonLod(root),put=(n,m)=>kit[n].skinned('stand',m,body,root);
    const grow=(n,m)=>lod.swap([n,n+'.1',n+'.2'].map(q=>put(q,m)));
    paintHead(head,{mask:mask[who],color:hair,beard:woman||age==='youth'?0:1,elder,shave:age==='youth'?report[who].skin:null});
    if(chest)paintHead(chest,{mask:mask[bodyName],color:hair,elder,beard:age==='youth'?0:1});
    for(const m of [head,chest])if(m){
      const painted=m.material.onBeforeCompile;
      m.material.onBeforeCompile=function(shader,renderer){painted.call(this,shader,renderer);skinLight(shader,'1.-hairCover')};
      m.material.customProgramCacheKey=()=>'dress-head-skin';
    }
    // The recorded cloth opens at the side when an arm swings. A plain shift of
    // the same wool lies under it, painted on the trunk.
    if(body){
      const m=body.material=body.material.clone(),under={value:new T.Color(color).multiplyScalar(.62)};
      m.roughness=.74;
      m.onBeforeCompile=q=>{
        q.uniforms.shift=under;
        q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
        q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;uniform vec3 shift;float shifted;')
          .replace('#include <map_fragment>',`#include <map_fragment>
            shifted=smoothstep(.76,.79,vRest.y)*(1.-smoothstep(1.245,1.265,vRest.y))*(1.-smoothstep(.195,.215,abs(vRest.x)));
            diffuseColor.rgb=mix(diffuseColor.rgb,shift*(.86+.14*sin(vRest.x*210.+sin(vRest.y*31.))),shifted);`)
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,shifted);');
        skinLight(q,'1.-shifted');
      };
      m.customProgramCacheKey=()=>'film-body-shift-skin';
    }
    const locks=hairMaterial({map:strands,color:hair,grey:elder?.6:0,greyColor:0xa39c90});
    // The city is drawn without multisampling, so coverage becomes a
    // grain that the film's several exposures per frame average out.
    locks.alphaToCoverage=false;
    const styled=locks.onBeforeCompile;
    locks.onBeforeCompile=(shader,renderer)=>{
      styled.call(locks,shader,renderer);
      shader.uniforms.filmGrain=grain;
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float filmGrain;')
        .replace('if (diffuseColor.a < alphaTest) discard;',
          'if(diffuseColor.a<mix(.12,.88,fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*filmGrain,vec2(.06711056,.00583715))))))discard;');
    };
    locks.customProgramCacheKey=()=>'film-hair';
    if(woman){
      grow('hair-woman_a',[locks,locks]);
      if(i%3)lod.shrink(put('sakkos-woman_a',cloth(caps[i%caps.length],null).map((m,k)=>k?new T.MeshStandardMaterial({color:border,roughness:.9,side:T.DoubleSide}):m)),[.5,.2]);
    }else{
      grow(`${elder?'elder-':age==='youth'?'youth-':''}hair-${who==='man_b'?bodyName:who}`,[locks,locks]);
      if(age!=='youth')grow(`${elder?'elder-':''}beard-${who}`,[locks,locks]);
    }
    const shod=woman||i%4;
    if(shod)lod.shrink(put(`sandals-${bodyName}`,leather),[.5,.15]);
    lod.shrink(worn,[.5,.2],walking?dress[garment].data.arrays.stand:null);
    for(const m of [body,head,chest])if(m)lod.shrink(m,[.6,.25]);
    o.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='opacity')lod.shrink(m,[0,0])});
    // A shader places the walking cloth. The engine tests childless meshes
    // against their stored points for occlusion, and these are all zero.
    if(walking){worn.add(new T.Object3D());root.add(worn)}
    root.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.userData.castShadow=true;m.name=`film-person-${m.name}`
      // Cloth, painted heads and hair carry their own shaders.
      for(const q of [m.material].flat())q.userData.keepShader=true}});
    const sex=woman?'women':'men',mixer=new T.AnimationMixer(o);
    const clip=clips[`${sex}/${walking?'walk':'listen'}`],actions={};
    for(const k of walking?['walk']:['talk','listen','idle','hold']){actions[k]=mixer.clipAction(clips[`${sex}/${k}`]);actions[k].enabled=true}
    actions[walking?'walk':'listen'].play();
    // Faces differ: move the nose, jaw, brow and cheek joints a little.
    const own=noise(i*17+(woman?3:0)+(walking?7:0)),joints={};
    o.traverse(b=>{if(!b.isBone)return;joints[b.name]=b;
      if(/MNose|MJaw|Eyebrow|Cheek|Masseter|MouthCorner/.test(b.name))b.position.multiplyScalar(1+shape(b.name,i)*.035)});
    const bone=n=>joints[`Bip01_${n}`];
    root.visible=false;group.add(root);
    people.push({root,mixer,clip,worn,lod,woman,walking,lift:shod?.0095:0,
      pace:walking?report[`${sex}/walk`].speed*clip.duration:0,time:i*1.37%clip.duration,agent:null,seen:-1,actions,own,
      // Walking cloth is a recording and cannot follow a bent back.
      gaze:(walking?[['Neck',.38],['Head',.5]]:[['Spine2',.18],['Neck',.32],['Head',.5]]).map(([n,w])=>[bone(n),w]),
      arms:walking?['L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'].map(n=>[bone(n),middle(clip,`Bip01_${n}`)]):[],
      spine:bone('Spine1'),skull:bone('Head'),hands:[bone('L_Hand'),bone('R_Hand')],
      fingers:['L','R'].map(q=>[1,2,3,4].flatMap(n=>['','1','2'].map(e=>bone(`${q}_Finger${n}${e}`))).filter(Boolean)),look:[0,0],swing:.8+.25*own(1),lean:walking?0:.01+.03*own(2)});
  }
  const grain={value:0},goods=goodsMaterial();let clock=0;
  goods.name='film-load';
  for(const [n,woman,walking] of [[walkingMen,false,true],[walkingWomen,true,true],[standingMen,false,false],[standingWomen,true,false]])
    for(let i=0;i<n;i++)make(i,woman,walking);

  const up=new T.Vector3(0,1,0),side=new T.Vector3(),turn=new T.Quaternion(),frame=new T.Quaternion(),axis=new T.Vector3();
  // Turn a joint about an axis given in the city's space.
  function bend(bone,about,angle){
    if(!bone||Math.abs(angle)<1e-4)return;
    bone.parent.getWorldQuaternion(frame).invert();
    bone.quaternion.premultiply(turn.setFromAxisAngle(axis.copy(about).applyQuaternion(frame),angle));
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // Where a member of the crowd will be, s seconds from now.
  function ahead(a,s){
    if(a.kind!=='walker'||a._t===undefined)return [a._fx,a._fz];
    const q=streetStep(a,a._t+s),lane=q.lane??a.laneOffset*(1-(a.pre.road.id==='street_of_tripods'?.8*T.MathUtils.smoothstep(q.z,38,55):0));
    return [q.x-q.tz*lane,q.z+q.tx*lane];
  }
  const actors=new Map(),cut=new Set(),at=new T.Vector3();
  let step=0,dt=0;
  // The recordings are shared, so each person adds their own bearing: how far
  // the arms swing, how upright they are, and what they are looking at.
  const lens=new T.Vector3();
  function alive(p){
    const n=p.own,beat=clock*.31+n(3)*40,glance=Math.floor(beat);
    let yaw=(noise(glance*7+Math.floor(n(4)*999))(1)-.5)*1.1,pitch=(noise(glance*5+Math.floor(n(5)*999))(2)-.55)*.22;
    if(p.friends?.length&&noise(glance+Math.floor(n(6)*99))(3)<.8){
      const q=p.friends[glance%p.friends.length];
      yaw=wrap(Math.atan2(q.root.position.x-p.root.position.x,q.root.position.z-p.root.position.z)-p.root.rotation.y);
      pitch=0;
    }
    const seen=wrap(Math.atan2(lens.x-p.root.position.x,lens.z-p.root.position.z)-p.root.rotation.y),off=wrap(yaw-seen);
    if(Math.abs(off)<.5&&Math.hypot(lens.x-p.root.position.x,lens.z-p.root.position.z)<14)yaw=seen+(off<0?-.6:.6);
    if(p.load?.kind==='head'){yaw*=.45;pitch=0}
    const k=1-Math.exp(-dt*3.2);
    p.look[0]+=(T.MathUtils.clamp(yaw,-.95,.95)-p.look[0])*k;p.look[1]+=(pitch-p.look[1])*k;
    for(const [b,rest] of p.arms)if(b&&rest){turn.copy(b.quaternion);b.quaternion.copy(rest).slerp(turn,p.swing)}
    side.set(Math.cos(p.root.rotation.y),0,-Math.sin(p.root.rotation.y));
    bend(p.spine,side,p.lean);
    for(const [b,w] of p.gaze){bend(b,up,p.look[0]*w);if(w>.3)bend(b,side,p.look[1]*w)}
  }
  // Give someone something to carry, by their own steady numbers.
  function equip(p,act){
    if(p.load){group.remove(p.load.mesh);p.load=null}
    const n=p.own,q=n(11),pick=(t)=>{const k=Object.keys(t);return k[Math.floor(n(12)*k.length)]};
    let kind=null,name=null;
    if(p.walking){
      if(p.woman?q<.42:q<.13){kind='head';name=p.woman?pick(headLoads):['loaves','brushwood','figs'][p.worn.userData.long?2:Math.floor(n(12)*3)]}
      else if(q<(p.woman?.72:.55)){kind='hand';name=p.woman?['basket','olives','jug','leeks','bucket'][Math.floor(n(12)*5)]:pick(handLoads)}
    }else if(act==='hold'){kind='hand';name=p.woman?'basket':'jug'}
    else if(!p.woman&&act!=='talk'&&q<.42){kind='stick';name=pick(sticks)}
    else if(act==='listen'&&q>.62){kind='hand';name=p.woman?pick({basket:1,jug:1,olives:1}):pick({oilFlask:1,skin:1,fish:1})}
    if(!kind)return;
    const mesh=new T.Mesh(load(kind,name),goods);
    mesh.name='film-person-load';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.castShadow=true;
    p.load={kind,name,mesh,side:n(13)<.5?0:1,sway:0};group.add(mesh);
  }
  const palm=new T.Vector3(),tip=new T.Vector3();
  function bear(p){
    const l=p.load;if(!l)return;
    l.mesh.visible=p.root.visible;
    const s=p.root.scale.x,yaw=p.root.rotation.y,out=l.side?-1:1;
    if(l.kind==='head'){
      p.skull.updateWorldMatrix(true,false);p.skull.getWorldPosition(palm);group.worldToLocal(palm);
      // Up from the joint at the base of the skull, a little forward of it.
      l.mesh.position.set(palm.x+Math.sin(yaw)*.022*s,palm.y+(p.woman?.188:.192)*s,palm.z+Math.cos(yaw)*.022*s);
      l.mesh.rotation.set(0,yaw,0);l.mesh.scale.setScalar(s);return;
    }
    // Close the fingers round it.
    for(const b of p.fingers[l.side])b.rotateZ(-.62);
    const h=p.hands[l.side],f=p.fingers[l.side][3]??h;
    h.updateWorldMatrix(true,true);h.getWorldPosition(palm);f.getWorldPosition(tip);palm.lerp(tip,.92);group.worldToLocal(palm);
    const ox=Math.cos(yaw)*out,oz=-Math.sin(yaw)*out;
    if(l.kind==='stick'){
      const ground=p.root.position.y,fx=palm.x+ox*.05+Math.sin(yaw)*.05,fz=palm.z+oz*.05+Math.cos(yaw)*.05;
      l.mesh.position.set(fx,ground,fz);tip.set(palm.x-fx,palm.y-ground,palm.z-fz).normalize();
      l.mesh.quaternion.setFromUnitVectors(up,tip);l.mesh.scale.setScalar(s);return;
    }
    const wide=/basket|olives|bucket|skin/.test(l.name)?.055:.02;
    l.mesh.position.set(palm.x+ox*wide*.4,palm.y-.012,palm.z+oz*wide*.4);
    // A hanging load lags the arm a little and leans off the thigh.
    l.sway=.10*Math.sin(p.time/p.clip.duration*Math.PI*2)*(p.walking?1:0);
    l.mesh.rotation.set(l.sway,yaw,out*wide*3.2,'YXZ');l.mesh.scale.setScalar(s);
  }
  // An errand that would run through something solid is given up.
  function barred(a){
    if(a._barred!==undefined)return a._barred;
    const solid=globalThis.__COLLISIONS,[p,q]=a.pre.road.pts,n=Math.ceil(a.pre.total/.6);
    if(!solid||a._fy===undefined)return false;
    a._barred=false;
    for(let i=0;i<=n&&!a._barred;i++){
      const x=p[0]+(q[0]-p[0])*i/n,z=p[1]+(q[1]-p[1])*i/n,ground=globalThis.__heightAt?.(x,z)??a._fy;
      if(solid.resolveCapsule(x,z,ground+.05,.26,1.6).hitCount)a._barred=true;
    }
    return a._barred;
  }
  return {
    group,people,
    /** Give the parts to the members of the crowd nearest to the camera's path. */
    cast(agents,path){
      for(const p of people){p.agent=null;p.root.visible=false;if(p.load){group.remove(p.load.mesh);p.load=null}}
      actors.clear();cut.clear();
      const ranked=[];
      for(const a of agents){
        if(a.archIdx===5||a.fixedY!==undefined||a._fx===undefined)continue;
        let best=1e9;
        for(const [x,z,fx,fz,low,t=0] of path){
          // The scene runs on for 1.4 s before the first frame is taken.
          const [u,w]=ahead(a,t+1.4),dx=u-x,dz=w-z,d=Math.hypot(dx,dz);
          // Nobody stands where the camera is going to pass, or walks into the lens.
          if(low&&d<(a.kind==='walker'?2.9:1.25))cut.add(a);
          // Someone outside the view matters far less than someone in it.
          best=Math.min(best,(dx*fx+dz*fz)/Math.max(d,.1)>.55?d:18+3*d);
        }
        if(a.errand&&barred(a))cut.add(a);
        if(best<85&&!cut.has(a))ranked.push([best,a]);
      }
      ranked.sort((a,b)=>a[0]-b[0]);
      let given=0;
      for(const [,a] of ranked){
        const p=people.find(p=>!p.agent&&p.walking===(a.kind==='walker')&&p.woman===women.has(a.archIdx));
        if(!p)continue;
        p.agent=a;p.last=null;p.yaw=undefined;p.look=[0,0];actors.set(a,p);given++;if(p.walking)equip(p);
      }
      // Whoever stands in a group listens to it, and one of them talks.
      const here=[...actors.values()].filter(p=>!p.walking);
      for(const p of here){
        p.friends=here.filter(q=>q!==p&&Math.hypot(q.agent._fx-p.agent._fx,q.agent._fz-p.agent._fz)<2.3);
        const first=p.friends.every(q=>people.indexOf(q)>people.indexOf(p));
        const act=!p.friends.length?(p.own(9)<.5?'hold':'idle'):first?'talk':p.friends.length>2&&people.indexOf(p)%3===0?'talk':'listen';
        for(const [k,x] of Object.entries(p.actions))k===act?x.play():x.stop();
        p.clip=p.actions[act].getClip();equip(p,act);
      }
      return given;
    },
    /** The crowd's update asks this for each person. True takes over the drawing. */
    take(a,x,y,z,yaw){
      if(a._at!==step){
        a._fx=x;a._fz=z;a._fy=y;a._at=step;
      }
      if(cut.has(a))return true;
      const p=actors.get(a);
      if(!p)return false;
      if(!p.last||Math.hypot(x-p.last[0],z-p.last[1])>1.5){p.last=[x,z];p.yaw=yaw;p.heading=yaw}
      if(p.walking){
        // Neighbours push the crowd's points about. A body has weight: ease
        // towards the point, step by the ground covered and face that way.
        const k=1-Math.exp(-dt*5),mx=(x-p.last[0])*k,mz=(z-p.last[1])*k,d=Math.hypot(mx,mz);
        p.last[0]+=mx;p.last[1]+=mz;p.time+=d/(p.pace*a.scale*.975)*p.clip.duration;
        const drift=dt>0&&d/dt>.4?T.MathUtils.clamp(wrap(Math.atan2(mx,mz)-yaw),-.5,.5):0;
        const most=dt*1.9;
        p.yaw+=T.MathUtils.clamp(wrap(yaw+drift-p.yaw)*(1-Math.exp(-dt*4)),-most,most);
      }
      // Someone standing keeps their feet where they are; the head turns.
      p.heading=p.walking?p.yaw:p.heading;
      p.root.position.set(p.last[0],y+p.lift,p.last[1]);p.root.rotation.y=p.walking?p.yaw:p.heading;p.root.scale.setScalar(a.scale*.975);
      p.seen=step;
      return true;
    },
    update(passed,camera,height){
      dt=passed;clock+=dt;camera.getWorldPosition(lens);group.worldToLocal(lens);
      grain.value=(grain.value+1)%64;
      for(const p of people){
        p.root.visible=!!p.agent&&p.seen===step;
        if(!p.root.visible){if(p.load)p.load.mesh.visible=false;continue}
        if(!p.walking)p.time+=dt;
        const t=p.time%p.clip.duration;
        for(const x of Object.values(p.actions))x.time=0;
        p.mixer.setTime(t);
        alive(p);bear(p);
        if(p.worn.userData.phase)p.worn.userData.phase.value=t/p.clip.duration;
        p.root.getWorldPosition(at);p.lod.update(camera,height);
      }
      step++;
    },
  };
}
