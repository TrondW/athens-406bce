// Lykos himself: a sailor's son of about twenty-two in a short working chiton
// girt at the waist, sandals, a felt cap hung on his belt and a small leather
// bag. This file only puts him together: the parts, and what they agree on, are
// described in hero-parts.js; what he may wear in life/wear/catalogue.js. The short
// chiton and the pilos of working men are common on Attic vases of the time.
//
//   loadHeroBody({level, wear, …look}) → body
//   body.root, .pose, .clips, .height    for hero.js and hero-motion.js
//   body.parts.name                      meshes by name, always those that are drawn now
//   body.follow(dt, motion)              once a picture, after the pose, before pose.write()
//   body.see(distance, fov, dt)          how near the lens is: levels of detail
//   body.reset()                         he was set down elsewhere
//   body.keep.value                      1 whole, 0 gone (the lens goes into his eyes)
//   body.dress(outfit) → Promise         another garment, while he walks (hero-wear.js); body.wardrobe
//   body.wear(on)                        his bag and its strap, or neither
//   body.soak(wet)                       0 dry to 1 wet
//   body.face                            hero-head.js: set({name: 0..1}), gaze(side, down)
//   body.admit(part, slot) → Promise     a part that comes later, or takes the place of the one in that slot
//   body.link                            set by hero.js: async(meshes) → programs and pictures are on the card
import * as T from 'three';
import {LYKOS,wearing} from '../living/lykos.js';
import {declareRole} from '../core/roles.js';
import {Pose} from './hero-pose.js';
import {model,thin,soak,breather} from './hero-parts.js';
import {headFiles,graft,buildHead} from './hero-head.js';
import {hairFiles,buildHair} from './hero-hair.js';
import {skinFiles,buildSkin} from './hero-skin.js';
import {clothFiles,buildCloth} from './hero-cloth.js';
import {gearFiles,buildGear} from './hero-gear.js';
import {buildActing} from './hero-acting.js';
import {gird} from '../life/wear/girding.js';
import {HeroWear} from './hero-wear.js';
import {session} from '../core/session.js';

/** His head beside his body, measured on the picture of his whole figure; everything that hangs on the bone goes with it. */
export const SKULL=1.06;
export async function loadHeroBody({level='full',wear,...own}={}){
  const look={...LYKOS,...own},[headOf,hairOf,skinOf,clothOf,gearOf,walks,stands]=await Promise.all([headFiles(look,level),hairFiles(look,level),skinFiles(look,level),clothFiles(look,level),gearFiles(look,level),model('men-walk'),model('men-stand')]);
  const person=skinOf.file.scene,root=declareRole(new T.Group(),{round:true});root.name='hero';
  // Behind the title he is made in one go. Called into a running game he is made between its pictures, a few milliseconds in each.
  const whole=breather(session.playable?6:Infinity),{under}=graft(person,headOf,look);await whole();
  root.add(person);root.updateMatrixWorld(true);
  let body;person.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='body')body=m});
  const pose=new Pose(person),clips={};
  for(const c of [...walks.animations,...stands.animations]){c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion')||/Pelvis\.position$/.test(t.name));clips[c.name]=c}

  // What he measures at rest, kept for the garments that are made while he moves.
  const from=root.matrixWorld.clone().invert(),named=new Map(),still=new Map(),{bones,boneInverses}=body.skeleton;
  for(const b of bones){named.set(b.name,b);named.set(b.name.replace(/^Bip01_/,''),b);still.set(b,from.clone().multiply(b.matrixWorld).invert())}
  const ctx={root,pose,body,look,level,grain:{value:0},breath:whole,bind:from.clone().multiply(bones[0].matrixWorld).multiply(boneInverses[0]),
    bone(n){const b=named.get(n);if(!b)throw Error('No bone '+n);return b},inverse:b=>still.get(b).clone(),
    put(geometry,material,name,skeleton){const m=new T.SkinnedMesh(geometry,material);m.name=name;m.bind(skeleton,new T.Matrix4());root.add(m);return m}};

  // ---- the parts ----
  const keep={value:1,head:{value:1},dress:{value:1}},slots=new Map(),parts={};let live=[],drawn=[],damp=0,near=1,since=0;
  keep.setback={value:new T.Vector4(0,0,0,0)};ctx.eyeView={value:0};keep.view=ctx.eyeView;
  const first=HeroWear.start(wear);await whole();const skin=await buildSkin(ctx,skinOf);await whole();const face=await buildHead(ctx,headOf,{under});await whole();const hair=await buildHair(ctx,hairOf,{head:face.parts.head});await whole();
  const make={cloth:async(n,c=ctx)=>gird(await buildCloth(c,clothOf,{wear:n,figure:skin.figure}),n.belt),gear:(n,surface,c=ctx)=>buildGear(c,gearOf,{wear:n,surface})};
  const cloth=await make.cloth(HeroWear.numbers('cloth',first));await whole();const gear=await make.gear(HeroWear.numbers('gear',first),cloth.surface);
  skin.cover?.(cloth.covers);await whole();
  await skin.join?.(whole);await whole();
  // Who moves whom: the face first, the things hung on the cloth last.
  const order=['acting','head','hair','skin','cloth','gear'];
  for(const [slot,part] of Object.entries({acting:buildActing(ctx,{face:face.face}),head:face,hair,skin,cloth,gear}))finish(part,slot),slots.set(slot,part),await whole();
  // The head of the pictures is this much larger beside the body than the one that was built from the close pictures.
  ctx.bone('Head').scale.setScalar(SKULL);
  tell();root.scale.setScalar(look.height);

  /** The marks on a mesh become what the engine reads. */
  function finish(part,slot){
    const coverage=slot==='head'||slot==='hair'?keep.head:slot==='skin'?keep:keep.dress;
    for(const m of part.meshes){
      m.frustumCulled=false;m.receiveShadow=true;m.castShadow=m.userData.castShadow=!!m.userData.casts;
      if(!m.isSkinnedMesh&&!m.children.length)m.add(new T.Object3D());
      if(!/^(chiton|hero-)/.test(m.name))m.name='hero-'+(m.name||[m.material].flat()[0].name||'part');
      // The hand stays on the world side of the camera correction.
      // Moving the wood with the neckline would bend it out of the fist.
      const staff=m.name==='hero-staff';
      for(const q of [m.material].flat()){
        q.userData.keepShader=true;
        thin(q,keep,staff?{value:new T.Vector4(0,0,0,0)}:keep.setback,slot==='skin',staff?keep:coverage);
      }
    }
    part.detail?.(near);
  }
  function tell(){
    const n=k=>{const i=order.indexOf(k);return i<0?order.length:i};
    live=[...slots].sort((a,b)=>n(a[0])-n(b[0])).map(s=>s[1]);drawn=live.flatMap(p=>p.meshes);
    for(const k in parts)delete parts[k];for(const p of live)Object.assign(parts,p.parts);
    pose.wrapped=!!parts.mantle;
    // The townsman who stands in for him where he cannot play a scene himself wears his tunic (living/lykos.js).
    const {tunic}=slots.get('cloth')?.wear??{};if(tunic){wearing.cloth=tunic.colour;wearing.border=tunic.border?.colour??null}
  }
  function retire(part){
    for(const m of part.meshes){m.removeFromParent();m.geometry.dispose();for(const q of [m.material].flat())q.dispose()}
    part.dispose?.();
  }
  /** A linked program is not enough: at the first drawing with it the card makes its own of it, for a third of a second. So every
   *  new mesh is drawn once before it is put on, one a picture and only one triangle of it, while he stands and holds the thing. */
  const drawnOnce=new WeakSet();
  async function once(meshes){
    if(!api.link||typeof requestAnimationFrame!=='function'||globalThis.document?.hidden)return;
    for(const m of meshes)if(!drawnOnce.has(m)&&m.parent&&m.visible&&root.visible){
      drawnOnce.add(m);const g=m.geometry,{start,count}=g.drawRange,mask=m.layers.mask,after=m.onAfterRender;g.setDrawRange(start,3);m.layers.mask=1;
      // Whoever holds it back until its program is there (core/late-shaders.js) gives it free himself: afterwards it is hidden again.
      await new Promise(done=>{const end=()=>{clearTimeout(late);done()},late=setTimeout(end,1500);m.onAfterRender=()=>{m.onAfterRender=after;requestAnimationFrame(end)}});
      m.onAfterRender=after;m.layers.mask=mask;g.setDrawRange(start,count);
    }
  }
  /** [slot, part] of new parts, still unseen: linked first, then all of them in one go, between two pictures. */
  async function change(list){
    const start=performance.now(),seen=new Map();
    for(const [slot,p] of list){if(!p.finished)finish(p,slot);for(const m of p.meshes){seen.set(m,m.visible);m.visible=false}p.show?.()}
    const meshes=[...seen.keys()],laid=list.find(l=>l[0]==='cloth')&&!list.some(l=>l[0]==='gear')?await slots.get('gear').over?.(list.find(l=>l[0]==='cloth')[1].surface):null;
    if(meshes.length)await api.link?.(meshes);
    for(const [m,v] of seen)if(v&&!drawnOnce.has(m)){m.visible=true;await once([m]);m.visible=false}
    const now=performance.now();
    for(const [m,v] of seen)m.visible=v;
    const gone=[];for(const [slot,p] of list){const old=slots.get(slot);if(old){p.resume?.(old);gone.push(old)}slots.set(slot,p);p.detail?.(near)}
    laid?.();if(slots.get('cloth').covers)skin.cover?.(slots.get('cloth').covers);
    for(const p of gone)retire(p);
    limbs.look=(limbs.look??0)+1; // the smoothing takes nothing from the pictures in which he wore something else (gl-movers.js)
    tell();if(damp)soak(meshes,damp);
    return {link:now-start,swap:performance.now()-now};
  }
  // While a piece is being made he goes on being drawn. What is hung on him meanwhile is on no layer: seen half made it would
  // be a second tunic over the first, and its program would be made on the spot, which held a picture up for a quarter of a
  // second and more. Its materials are marked at once, too: the engine looks through the scene while it is made, and would
  // take an unmarked one for a wall and give it another (hide then became grey stone). change() shows it. If the maker fails, nothing of it stays on him.
  // What the story puts into his hands meanwhile (hero.js, hold; hero-lift.js) is no part of the garment.
  const CARRIED=new Set(['hero-held','hero-left']),making=new Set(),homes=[...new Set([root,body.parent])],every=()=>{const l=[];root.traverse(o=>{if(o.isMesh)l.push(o)});return l};
  const later=async f=>{
    const known=new Set(every()),added=[],unseen=new Set(),hide=()=>{for(const m of every())if(!known.has(m)&&!CARRIED.has(m.name)){m.layers.mask=0;unseen.add(m);for(const q of [m.material].flat())q.userData.keepShader=true}},hang=({child})=>{if(!CARRIED.has(child.name))added.push(child);hide()},show=()=>{for(const m of unseen)m.layers.mask=1};
    const c={...ctx,breath:breather()};for(const h of homes)h.addEventListener('childadded',hang);making.add(hide);
    try{const p=await f(c);await c.breath();hide();
      // Marked before anybody links it: the mark is part of the program (hero-parts.js, thin), and a program without it is never drawn.
      if(!p.finished){finish(p);p.finished=true}p.took=c.breath.longest;p.drop=()=>{show();retire(p)};p.show=show;return p}
    catch(e){for(const o of added)o.removeFromParent();show();throw e}
    finally{for(const h of homes)h.removeEventListener('childadded',hang);making.delete(hide)}
  };
  const wardrobe=new HeroWear(first,{change,link:async l=>{await api.link?.(l);await once(l)},make:{cloth:n=>later(c=>make.cloth(n,c)),gear:(n,s)=>later(c=>make.gear(n,s??slots.get('cloth').surface,c))},missing:()=>live.flatMap(p=>p.missing??[])});

  // His limbs for the smoothing of the picture (gl-movers.js): each with the joint it hangs on, where it ends and how thick it
  // is with what he wears over it. Upper leg and hip are wide for the skirt, which goes with whichever leg is nearer.
  // The trunk ends under the shoulders: any higher and it takes the hair of the nape, which turns with the head.
  // A place in a bone, given in metres: the skeleton itself may count in centimetres.
  const sized=new T.Vector3(),inBone=(n,to)=>{const o=ctx.bone(n);o.updateWorldMatrix(true,false);return to.applyQuaternion(pose.list[pose.at[n]].Q0.clone().invert()).divideScalar(sized.setFromMatrixScale(o.matrixWorld).x)};
  const TIPS={Spine1:[0,.22,0],Head:[0,.10,.01],L_Foot:[0,-.05,.09],R_Foot:[0,-.05,.09]},tip=n=>TIPS[n]?new T.Vector3(...TIPS[n]):pose.list[pose.at[n]].P0.clone().sub(pose.list[pose.at[n.replace('Hand','Forearm')]].P0).multiplyScalar(.35);
  const limbs=[['Pelvis','Spine',.19],['Spine1',null,.21],['Neck','Head',.11],['Head',null,.165],...['L_','R_'].flatMap(s=>[[s+'UpperArm',s+'Forearm',.085],[s+'Forearm',s+'Hand',.07],[s+'Hand',null,.12],[s+'Thigh',s+'Calf',.13],[s+'Calf',s+'Foot',.095],[s+'Foot',null,.13]])]
    .map(([n,to,r])=>({o:ctx.bone(n),end:to?ctx.bone(to):inBone(n,tip(n)),r})),many=limbs.length;
  // And his staff, if he has one: without it the wood went with the hand, and where it slid through his fist it took on the colour of the sky behind.
  const withStaff=()=>{const s=slots.get('gear')?.staff;limbs.length=many;if(s)limbs.push(s.limb??={o:s.mesh,end:new T.Vector3(0,s.HIGH,0),r:.027});return limbs};

  const api={root,pose,clips,limbs:()=>root.visible?withStaff():null,keep,parts,height:look.height,grain:ctx.grain,face:face.face,wardrobe,link:null,
    get skirt(){return slots.get('cloth').skirt},
    /** What is on him now at this place, 'cloth' or 'gear' (life/wear/: hands that go round the cloth, a belt that is looked at). */
    part:slot=>slots.get(slot)??null,
    /** His tunic still waits for its shader (core/late-shaders.js), on a slow driver for seconds: until then nobody sees him (hero.js, see). */
    get bare(){return !!slots.get('cloth')?.meshes.some(m=>m.visible&&!m.layers.mask)},
    // Whatever moves his bones belongs in a part's `before`: in `follow` the clothes are laid on him, and an arm bent after that comes out of its sleeve.
    follow(dt,motion){ctx.grain.value=(ctx.grain.value+1)%64;for(const p of live){if(p===slots.get('cloth'))for(const q of live)q.before?.(dt,motion);p.follow?.(dt,motion)}for(const hide of making)hide()},
    see(distance,fov=56,dt=0){
      const d=distance*Math.tan(fov*Math.PI/360)/.5317;since+=dt;
      const to=near===0?d>2.2?d>9?2:1:0:near===2?d<1.9?0:d<8.2?1:2:d<1.9?0:d>9?2:1;
      if(to===near||since<.34)return;near=to;since=0;for(const p of live)p.detail?.(near);
    },
    get detail(){return near},
    dress:(what,o)=>wardrobe.put(what,o),
    admit:(part,slot)=>change([[slot,part]]),
    wear(on){slots.get('gear').bag(on)},
    soak(wet){damp=wet;soak(drawn,wet)},
    reset(){for(const p of live)p.reset?.()}};
  return api;
}
