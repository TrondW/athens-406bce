// What the parts of Lykos have in common, and the agreement between them.
//
// hero-body.js puts him together from parts that know nothing of each other:
//   hero-head.js  head, teeth, eyes, brows, lashes, the seam at the neck; offers `face`
//   hero-hair.js  hair and beard on the scalp of that head
//   hero-skin.js  trunk, arms, legs, hands, feet; offers `figure`, his measure for the cloth
//   hero-cloth.js tunic, belt, mantle; offers `surface`, what lies outermost on the trunk
//   hero-gear.js  bag, strap, cap, footwear, staff
//   hero-acting.js gaze, blink, feelings, speech: no mesh, it drives `face`
// hero-wear.js changes cloth and gear while he walks. The movement (hero-motion.js,
// hero-gait.js, hero-pose.js) knows none of them.
//
// ---- a part ----
// A module exports two functions.
//   xFiles(look, level) → Promise   everything it reads, all asked for at once
//   buildX(ctx, files, extra) → part, or a promise of one
// ctx, what every part receives:
//   root      Group, his own space: metres, feet at 0, facing +z, his left is +x. Its scale is look.height once he is
//             whole; while the parts of the start are made it is 1, stands at 0 and the skeleton is at rest
//   pose      hero-pose.js. pose.P('Head'), pose.Q('Head') now; pose.list[pose.at.Head].P0/.Q0 at rest.
//             Names without Bip01_: Pelvis Spine Spine1 Spine2 Neck Head L_Clavicle L_UpperArm L_Forearm
//             L_Hand L_Thigh L_Calf L_Foot L_Toe0 … All in the space of root
//   body      the SkinnedMesh of the people kit that carries the skeleton (80 joints, names and places fixed)
//   bone(n)   the Bone 'Head' …; its matrixWorld is written once a picture by pose.write()
//   look      {head,beard,hair,wool,border,skin,height}: colours as hex, skin as a tint, see living/lykos.js
//   level     'full', or 'light' on a weaker device
//   grain     {value}: 0..63, another number in every picture, for sieves that TAA smooths out
//   put(geometry, material, name, skeleton) → SkinnedMesh bound in the space of root and hung on it
//             What is hung on root while a piece is made at run time is drawn only when the whole piece is ready: the
//             composer keeps it on no layer (layers.mask=0) until then. So leave layers alone
//   inverse(b) → Matrix4, from the space of root to the bone b at rest, for a Skeleton of your own
//   bind      Matrix4, the fifth argument of Dress.skinned (living/greek-dress.js)
//   breath()  await it between heavy steps (over 3 ms). At the start it costs nothing; while he walks it waits for
//             the next picture when this one has had its share
// part, what it gives back; everything but `meshes` may be missing:
//   meshes    [Mesh…], all hung under root already
//   parts     {name: mesh} for tests and tools: body.parts.name
//   follow(dt, motion)  once a picture, after his pose is worked out and before it goes to the bones.
//             motion: {x,y,z,yaw,scale,phase, toWorld(x,z,out), toLocal(v,out)} his place in the city's metres;
//             motion.wind {x,z} the air there in metres a second, gusts in it, nothing indoors (hero.js; may be missing)
//             dt may be 0 (a still) and up to .1. Nothing is allocated here
//   reset()   he has been set down somewhere else: forget all speed
//   detail(n) 0 a face fills the picture (lens under 1.9 m), 1 the walk, 2 farther than 9 m, all through a lens of 56 degrees.
//             Called on a change only, never twice in a third of a second, and once when the part is taken in. Change what
//             is drawn (visible, drawRange, geometry, a uniform); do not build and do not change shader text
//   resume(old) cloth and gear: the part it takes over from, still as it was, for swing and speed
//   dispose() what is not a mesh, geometry or material of `meshes` (a skeleton of its own, bones hung on root); those are
//             let go by hero-body.js. Never let go of what came from xFiles: the next garment uses it again
// Marks on a mesh, read by hero-body.js when it takes the part in (`admit`):
//   mesh.userData.casts=true      it throws a shadow. Each such mesh is drawn a second time in every picture
//                                 (core/live-shadow.js), so give small things none
//   mesh.userData.wet=[c,r]       in the water its colour goes towards c times itself, its roughness by r
//   mesh.customDepthMaterial      needed if the shader moves its points, or the shadow stays behind
//   mesh.userData.points=()=>Float32Array   the same case: where the points are now, in the space of root, for tests and the studio
// Materials:
//   - set onBeforeCompile and customProgramCacheKey BEFORE the part is given back. Each kind of shader has one key of
//     its own ('hero-…'), and a key never names two different texts.
//   - admit() wraps them once more: thinning (heroKeep) when the lens goes into his eyes. For that the text
//     'void main() {' must still be in the fragment shader.
//   - The engine adds its own light, sun, puddles and mirror after that (core/gl-engine.js, _convertMesh). It leaves the
//     material itself alone because admit() sets userData.keepShader. At most 16 pictures in one shader, and the engine
//     needs up to 7 of them: use 8 at the most.
//   - A shader that fails makes the part vanish without a word. The studio prints such errors: look at them.
// Loading:
//   - All that is in the first build is linked behind the title and packed by tools/bake-shaders.mjs. Whoever changes
//     shader text does not bake; the lead does it once at the end (preload.mjs, then bake-shaders.mjs).
//   - Static imports are found by tools/preload.mjs by themselves. A module behind import() has to be named there in
//     `asked`, and a file of the first picture in src/data/early-files.json.
//   - Fine parts that come later go through `body.admit(part, slot)`: it links their programs and sends their pictures
//     to the card first and shows them afterwards, so that no picture stands still.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {at as addressOf} from '../core/address.js';

export const PEOPLE='/external_assets/people-web/';
export const model=name=>new GLTFLoader().loadAsync(addressOf(`${PEOPLE}${name}.glb`));
/** A picture for him, unpacked beside the page: an <img> is unpacked only when the card asks for it, and one of 2048 points a side
 *  then held the game up for 0.3 s. flip: its first row is the lowest (such a picture is turned here already, so flipY stays off). */
export const picture=async(path,flip=false)=>{
  let t=null;
  if(typeof createImageBitmap==='function'&&typeof document!=='undefined')try{
    const r=await fetch(addressOf(path));if(!r.ok)throw Error(path+' '+r.status);
    t=new T.Texture(await createImageBitmap(await r.blob(),{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.flipY=false;
  }catch{t=null} // a browser that cannot turn it: the old way
  if(!t){t=await new T.TextureLoader().loadAsync(addressOf(path));t.flipY=flip}
  t.anisotropy=8;t.needsUpdate=true;return t;
};

/** 1 whole, 0 gone, between them a sieve of points: so he goes when the view goes into his eyes. His shadow stays whole. */
const thinned=new WeakSet();
export function thin(m,keep,setback,skin=false,coverage=keep){
  if(thinned.has(m))return;thinned.add(m);
  const before=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=function(s,r){
    before.call(this,s,r);s.uniforms.heroKeep=keep;s.uniforms.heroCoverage=coverage;
    if(setback){
      s.uniforms.heroSetback=setback;
      s.vertexShader='uniform vec4 heroSetback;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        if(dot(heroSetback,heroSetback)>0.){
          float high=smoothstep(-.84,-.36,(modelMatrix*vec4(transformed,1.)).y-cameraPosition.y+heroSetback.w);
          ${skin?'high*=1.-smoothstep(.27,.51,abs(position.x));':''}
          mvPosition.xyz+=mat3(viewMatrix)*heroSetback.xyz*high;
          gl_Position=projectionMatrix*mvPosition;
        }`);
    }
    s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float heroKeep,heroCoverage;\nvoid main() {\nif(heroCoverage<=.001)discard;\nif(heroKeep<.999&&heroKeep<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;');
  };
  m.customProgramCacheKey=()=>key+'|keep';
}

/**
 * The air round him at a time in seconds, by the strength of the weather (1 a normal day, 1.85 a storm): metres a second in
 * the city's axes, the way the grass bends (plants/grass-field.js). Gusts of three lengths, so that nothing repeats soon.
 */
export function windAt(out,t,strength=1){
  const gust=1+.42*Math.sin(t*.53)+.28*Math.sin(t*1.37+1.3)+.16*Math.sin(t*3.9+.4),turn=.30*Math.sin(t*.31+.7)+.12*Math.sin(t*1.9),v=2.1*strength*Math.max(.12,gust);
  out.x=v*Math.sin(BLOWS+turn);out.z=v*Math.cos(BLOWS+turn);return out;
}
const BLOWS=Math.atan2(.83,.56);

/** How far each mesh takes on water, and its dry colours, by material. */
const dry=new WeakMap(),clamp=(x,a,b)=>x<a?a:x>b?b:x;
/** wet 0 to 1: cloth, hair and skin get darker and shine. Only colours and roughness change, no shader. */
export function soak(meshes,wet){
  for(const mesh of meshes){
    const w=mesh.userData.wet;if(!w)continue;
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      let d=dry.get(m);if(!d)dry.set(m,d={color:m.color.clone(),rough:m.roughness});
      m.color.copy(d.color).multiplyScalar(1+(w[0]-1)*wet);if(d.rough!==undefined)m.roughness=clamp(d.rough+w[1]*wet,.25,1);
    }
  }
}

/**
 * Work in small pieces while he walks: `await breath()` goes on at once until this picture has had `most`
 * milliseconds of it, then in the next. most=Infinity, behind the title: it never stops. breath.longest: the longest piece.
 * `node tools/hero-stage.mjs birth` lists the longest pieces with their places (__breaths).
 */
export function breather(most=3){
  let since=performance.now();const next=()=>new Promise(done=>typeof requestAnimationFrame==='function'&&!globalThis.document?.hidden?requestAnimationFrame(()=>done()):setTimeout(done,0));
  const breath=async()=>{const t=performance.now()-since;breath.longest=Math.max(breath.longest,t);globalThis.__breaths?.push([t,(Error().stack??'').split('\n')[2]?.trim().replace(/https?:\/\/[^/]*\/src\/game\//,'')]);if(t<most)return;await next();since=performance.now()};
  breath.longest=0;return breath;
}
