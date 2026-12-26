// His head: skin with ears, lips and lids, teeth and tongue, two eyes, neck and upper breast down to
// where the cloth lies. The shape and its 52 expressions come from hero-head-data.js (made by
// pipeline/build_hero_head.py after the owner's pictures of him), the colour of the skin from
// pipeline/bake_hero_face.py, its light from hero-face-skin.js. Hair stands on it in hero-hair.js.
//
//   headFiles(look, level) → files
//   graft(person, files, look) → {under}   before his pose is read: the head and the shoulders' top of the people kit's
//       man are cut away along the rim of the new head. under: what the old skin was like there
//   await buildHead(ctx, files, {under}) → part {meshes, parts:{head, eyes, hairs, chest}, face, follow, detail}
// face, for hero-acting.js, hero-talk.js and the studio:
//   face.names            what this head can do: all of FACE
//   face.set({name:0..1})  FACE are the 52 names of ARKit. Names left out keep their value. Shown with the next follow()
//   face.get(name)        what was set last
//   face.gaze(side, down) radians; side + to his left, down + to the ground. The lids go along by themselves
//   face.hold             null, or {name: 0..1} that wins over everything set: for the studio (--face) and for tests
//   face.rest             {name: 0..1}: his face when nothing happens; what is set comes on top of it
// head.userData.also([points]): points of the head that move with every version of it, drawn or not. Whoever hangs something on them says so.
// One mesh for skin, teeth and tongue, one for both eyes, one for lashes and brows (hero-eyes.js). The three meshes of the file are three stretches of one index:
// detail 0 near, 1 middle, 2 light. A weaker device (level 'light') has middle, light, light.
import * as T from 'three';
import {cut} from '../living/greek-dress.js';
import {skinLight} from '../living/skin-light.js';
import {faceSkin} from './hero-face-skin.js';
import {heroEyes} from './hero-eyes.js';
import {skinOf} from '../living/lykos.js';
import {at as addressOf} from '../core/address.js';
import {PEOPLE,picture} from './hero-parts.js';
import {loadHeroHead,headGeometry,heroFace,lidLines} from './hero-head-data.js';

const both=n=>[n+'Left',n+'Right'];
const OPEN=.34;
export const FACE=[...['eyeBlink','eyeLookDown','eyeLookIn','eyeLookOut','eyeLookUp','eyeSquint','eyeWide','browDown','browOuterUp','cheekSquint','noseSneer','mouthSmile','mouthFrown','mouthDimple','mouthStretch','mouthPress','mouthLowerDown','mouthUpperUp'].flatMap(both),
  'browInnerUp','cheekPuff','jawForward','jawLeft','jawRight','jawOpen','mouthClose','mouthFunnel','mouthPucker','mouthLeft','mouthRight','mouthRollLower','mouthRollUpper','mouthShrugLower','mouthShrugUpper','tongueOut'];
/** The picture of the skin measures this in the middle of the cheek, linear (bake_hero_face.py). */
const MID=.30;
/** Nothing happens in his face: as the head is modelled, its lids just over the top of the iris, as in the owner's pictures. */
const REST={eyeBlinkLeft:0,eyeBlinkRight:0};
const smooth=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp;

export async function headFiles(look,level){
  const [H,skin,relief,fields,report]=await Promise.all([loadHeroHead(),...['skin','relief','fields'].map(n=>picture(`/generated/people/hero-${n}.jpg`,true)),fetch(addressOf(PEOPLE+'people.json')).then(r=>r.json())]);
  skin.colorSpace=T.SRGBColorSpace;relief.format=T.RedFormat;return {H,skin,relief,fields,report,level};
}

/** How far a point lies outside the rim, along the skin: less than nothing where the new head covers the old skin. */
function beyond(H){
  const p=H.position,rim=H.loops.rim.map(i=>new T.Vector3().fromArray(p,3*i)),n=rim.length,a=new T.Vector3(),b=new T.Vector3(),best=new T.Vector3(),out=new T.Vector3();
  return v=>{
    let near=1e9;for(let i=0;i<n;i++){a.copy(rim[i]);b.copy(rim[(i+1)%n]).sub(a);const t=clamp(out.copy(v).sub(a).dot(b)/b.lengthSq(),0,1);a.addScaledVector(b,t);const d=a.distanceToSquared(v);if(d<near){near=d;best.copy(a)}}
    // Out and down from the neck: over the shoulders mostly out, at breast and back mostly down.
    const d=Math.sqrt(near),l=Math.hypot(best.x,best.z+.01)||1;out.copy(v).sub(best);
    const way=(out.x*best.x+out.z*(best.z+.01))/l*.75-out.y;return way>0?d:-d;
  };
}

export function graft(person,{H,report},look){
  person.updateMatrixWorld(true);
  const old=[];person.traverse(m=>{if(m.isSkinnedMesh)old.push(m)});
  const outside=beyond(H),tint=skinOf(report).map((v,k)=>v/look.skin[k]/report.man_a.skin[k]),under=[],v=new T.Vector3(),w=new T.Vector3();
  for(const m of old){
    const g=m.geometry,{position,normal,uv,skinIndex:I,skinWeight:W}=g.attributes,{bones,boneInverses}=m.skeleton;
    // In the pose it was bound in one matrix takes every point of the file into metres.
    const metres=m.matrixWorld.clone().multiply(m.bindMatrixInverse).multiply(bones[0].matrixWorld).multiply(boneInverses[0]).multiply(m.bindMatrix),turn=new T.Matrix3().getNormalMatrix(metres);
    // What the skin is like along the rim: place, slope, joints, colour.
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(metres);if(v.y<1.33||v.y>1.62||Math.abs(outside(v))>.14)continue;
      const joints=[];for(let k=0;k<4;k++)if(W.getComponent(i,k)>0)joints.push([m.skeleton.bones[I.getComponent(i,k)].name.replace(/^Bip01_/,''),W.getComponent(i,k)]);
      under.push({m,i,p:v.clone(),n:w.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize().clone(),u:uv.getX(i),v:uv.getY(i),joints});
    }
    // The old skin goes on for a centimetre under the new one, a hair deeper; on the shoulders for more, and there it
    // lies on top: arm and shoulder turn against each other, and the tunic hides the place.
    const c=cut(m,p=>outside(p)+.010+.015*smooth(Math.abs(p.x),.11,.145)),q=c.attributes.position,back=metres.clone().invert(),nn=c.attributes.normal;m.geometry=c;
    const used=new Set(c.index.array);for(const i of used){v.fromBufferAttribute(q,i).applyMatrix4(metres);const s=outside(v);if(s>=0||v.y<1.33||Math.abs(v.x)>.13)continue;w.fromBufferAttribute(nn,i).applyMatrix3(turn).normalize();v.addScaledVector(w,Math.max(-.0016,s*.2)).applyMatrix4(back);q.setXYZ(i,v.x,v.y,v.z)}
    m.material=m.material.clone();m.material.color.fromArray(tint);
    if(m.material.name==='head'){m.name='chest';if(!c.index.count)m.removeFromParent()}
  }
  return {under};
}

export async function buildHead(ctx,{H,skin,relief,fields,report,level},{under}){
  const {root,look,body,breath}=ctx,tan=new T.Color(...skinOf(report)).multiplyScalar(1/MID);
  let chest=null;body.parent.traverse(m=>{if(m.isSkinnedMesh&&m.name==='chest')chest=m});
  if(chest?.geometry.index.count){
    chest.material.color.multiply(new T.Color(...look.skin));chest.material.roughness=.70;chest.material.onBeforeCompile=s=>skinLight(s);chest.material.customProgramCacheKey=()=>'hero-chest';chest.userData.wet=[.90,-.12];
  }else chest=null;

  // ---- skin, teeth and tongue ----
  const joints=['Spine2','L_Clavicle','R_Clavicle','Neck','Head','L_UpperArm','R_UpperArm','Spine1'],bones=joints.map(n=>ctx.bone(n)),skeleton=new T.Skeleton(bones,bones.map(ctx.inverse));
  const g=headGeometry(H,'near',joints);g.clearGroups();g.setIndex(new T.BufferAttribute(H.a.index,1));
  // The list holds the triangles of all three versions one after the other. Whoever builds on this head (the shade of the hair, its hull) must find one of them, not all in one place.
  {const {start,count}=H.tier[level==='light'?'middle':'near'];g.setDrawRange(start,count)}
  await breath();await marked(g,H,tan,breath);await breath();await seated(g,H,under,joints,{tan,body,chest},breath);await breath();
  const material=new T.MeshStandardMaterial({name:'head',map:skin,color:tan,roughness:.62,vertexColors:true}),hair={value:new T.Color(look.hair)},fine={value:level==='light'?0:1},shut={value:new T.Vector3()},quick={value:0};
  material.onBeforeCompile=s=>faceSkin(s,{relief,fields,hair,near:fine,shut,quick});
  material.customProgramCacheKey=()=>'hero-face';
  const head=ctx.put(g,material,'hero-head',skeleton);head.userData.casts=true;head.userData.wet=[.92,-.14];

  const {eyes,hairs,gaze,moved,anchors,detail:eyeDetail}=await heroEyes(ctx,H,g,{hair,level,quick});await breath();

  // ---- what his face does ----
  const mover=heroFace(H,g),now={},shown={},tiers=level==='light'?['middle','light','light']:['near','middle','light'];let side=0,down=0,stale=true,tier=0,held=null,blink=0;mover.also(anchors);head.userData.also=mover.also; // the stubble (hero-hair.js) hangs on points of the head as well
  function show(calm=false){
    // The head is modelled with the lids of a man awake, as in the owner's pictures; hero-acting.js calls that lid .08 shut.
    stale=false;const rest=n=>n.startsWith('eyeBlink')?Math.max(0,(face.rest[n]??0)-.08)/.92:face.rest[n]??0,w=name=>calm?0:now[name]??0,v=name=>face.hold?.[name]??Math.min(1,w(name)+rest(name)*(1-w(name)));
    for(const n of FACE)shown[n]=v(n);
    // Awake his lids stand as far apart as in the owner's pictures, .37 of the width of the eye; the head was modelled with .34. A blink and a smile take it back.
    for(const s of ['Left','Right'])if(face.hold?.['eyeWide'+s]===undefined)shown['eyeWide'+s]+=OPEN*(1-shown['eyeWide'+s])*(1-shown['eyeBlink'+s])*(1-.7*shown['mouthSmile'+s]);
    // A brow that is lowered a little stays smooth and open: the muscle first takes up the slack of the skin. Only with strength does it go all the way.
    for(const n of ['browDownLeft','browDownRight'])shown[n]*=.42+.58*smooth(shown[n],.2,.85);
    // The lids follow the eye up and down, as far as they are not shut already.
    for(const [s,out] of [['Left',side],['Right',-side]]){
      const open=1-shown['eyeBlink'+s],add=(n,x)=>{shown[n+s]=Math.min(1,Math.max(shown[n+s],x*open))};
      add('eyeLookDown',clamp(down/.55,0,1));add('eyeLookUp',clamp(-down/.45,0,1));add('eyeLookOut',clamp(out/.6,0,1));add('eyeLookIn',clamp(-out/.6,0,1));
    }
    gaze.value.set((shown.eyeBlinkLeft+shown.eyeBlinkRight)/2,side,down);gaze.value.x=clamp(gaze.value.x,0,1);
    // A lid falls in four pictures. While it is on its way nothing of the pictures before is true where it was and is (FRESH in gl-own-normal.js).
    const now_=shown.eyeBlinkLeft+shown.eyeBlinkRight;quick.value=Math.abs(now_-blink)>.05?1:0;blink=now_;
    shut.value.set(...['Left','Right'].map(s=>smooth(shown['eyeBlink'+s],.2,.95)),smooth(shown.jawOpen,.05,.45));
    if(mover.set(shown))moved();
  }
  const face={names:mover.names,rest:{...REST},get hold(){return held},set hold(v){held=v;stale=true},
    set(values){for(const k in values)if(now[k]!==values[k]){now[k]=values[k];stale=true}},
    get:name=>now[name]??0,
    gaze(a,b){if(Math.abs(a-side)+Math.abs(b-down)<1e-4)return;side=a;down=b;stale=true}};
  await breath();show();await breath();moved();
  return {meshes:[head,eyes,hairs,chest].filter(Boolean),parts:{head,eyes,...(hairs&&{hairs}),...(chest&&{chest})},face,
    follow(){quick.value=0;if(stale&&tier<2)show()},
    detail(n){tier=n;fine.value=level!=='light'&&n<2?1:0;const t=H.tier[tiers[n]];g.setDrawRange(t.start,t.count);if(mover.tier(tiers[n]))moved();eyeDetail(n);if(n===2)show(true);stale=true}}; // far off his face stands still: at rest, not as it was when he left
}

/** What the shader wants to know at each point: hair, the socket of the eye, skin or mouth, lip; how open it lies; how round it is. */
async function marked(g,H,tan,breath){
  const n=H.points,{a,marks}=H,mark=new Uint8Array(4*n),sky=new Uint8Array(4*n),bend=new Float32Array(n),times=new Uint8Array(n),tone=new Float32Array(3*n).fill(1),part=H.tier.near.parts[0],p=H.position,q=H.normal;
  // H.a.mouth: how deep a point lies in the mouth, from 0 at the lips to 255 in the throat; of the teeth 255 are the crowns, 0 the gums.
  const skin=new Uint8Array(n),tongue=new Uint8Array(n),{mouth}=a;for(const [of,k] of [[tongue,2],[skin,0]]){const q=H.tier.near.parts[k];for(let i=q.start;i<q.start+q.count;i++)of[a.index[i]]=1}
  const at=k=>new T.Vector3().fromArray(p,3*marks[k]),v=new T.Vector3();
  const corners=[at('mouthCornerL'),at('mouthCornerR')];
  const near_=new T.Vector3(),folds=[H.loops.creaseL,H.loops.creaseR].flatMap(l=>l.slice(1).map((k,j)=>new T.Line3(new T.Vector3().fromArray(p,3*l[j]),new T.Vector3().fromArray(p,3*k))));
  for(let i=0;i<n;i++){
    if(i%1500===1499)await breath();
    const lipward=skin[i]?1-smooth(mouth[i],45,165):0,outer=skin[i]&&mouth[i]<45; // from the lip to the lining of the mouth the skin changes over four rings of the net, without a border
    v.fromArray(p,3*i);const ball=Math.min(...H.eyes.map(e=>Math.hypot(p[3*i]-e.centre[0],p[3*i+1]-e.centre[1],p[3*i+2]-e.centre[2])));
    mark[4*i]=outer?a.scalp[i]:0;mark[4*i+1]=outer?255*(1-smooth(ball,.016,.030)):tongue[i]*255;mark[4*i+2]=255*lipward;mark[4*i+3]=skin[i]?a.lip[i]*lipward:tongue[i]?0:mouth[i];
    // The lid that is folded away while the eye is open sees no sky then, but all of it when he blinks (x); the fold itself is a dark line that opens with it (y). The lips see it (x) where the jaw parts them.
    const lid=1-smooth(ball,.0148,.0166);sky[4*i+3]=a.open[i];sky[4*i]=a.lip[i]>76?Math.max(a.open[i],(40+130*smooth(v.z,.082,.104))*a.lip[i]/255):outer?Math.max(a.open[i],lid*165):a.open[i];
    // The edge of the lids and what lies behind it (z): shut, the two stand on one another there, and neither sun nor lamp gets in between.
    if(outer)sky[4*i+2]=a.rim[i];
    // The corners of the mouth lie in many small folds. Taken for deep, they would be a black cut beyond the end of the lips.
    if(outer)for(const c of corners){const d=v.distanceTo(c);if(d<.0045){sky[4*i+3]=Math.max(sky[4*i+3],135*(1-smooth(d,.0022,.0045)));sky[4*i]=Math.max(sky[4*i],sky[4*i+3])}}
    if(outer&&v.y>H.eyes[0].centre[1]&&v.y<H.eyes[0].centre[1]+.024&&v.z>.05){let d=1;for(const f of folds)d=Math.min(d,f.closestPointToPoint(v,true,near_).distanceTo(v));sky[4*i+1]=255*Math.exp(-((d/.0013)**2))}if(!skin[i]){for(let k=0;k<3;k++)tone[3*i+k]=1/[tan.r,tan.g,tan.b][k];if(!tongue[i])sky[4*i+2]=a.jaw[i]} // teeth have their own colour; z: the lower row, which stands in the shade of its lip
  }
  await breath();
  for(let i=part.start;i<part.start+part.count;i+=3)for(let k=0;k<3;k++){
    const s=a.index[i+k],e=a.index[i+(k+1)%3],l=Math.hypot(p[3*s]-p[3*e],p[3*s+1]-p[3*e+1],p[3*s+2]-p[3*e+2]);if(l<2e-4)continue;
    const c=Math.hypot(q[3*s]-q[3*e],q[3*s+1]-q[3*e+1],q[3*s+2]-q[3*e+2])/l;bend[s]+=c;bend[e]+=c;times[s]++;times[e]++;
  }
  for(let i=0;i<n;i++)bend[i]=clamp(Math.sqrt(.003*bend[i]/Math.max(1,times[i])),.12,.72);
  g.setAttribute('mark',new T.BufferAttribute(mark,4,true));g.setAttribute('sky',new T.BufferAttribute(sky,4,true));g.setAttribute('bend',new T.BufferAttribute(bend,1));g.setAttribute('lid',new T.BufferAttribute(lidLines(H,n),2));g.setAttribute('color',new T.BufferAttribute(tone,3));
}

/**
 * Along its rim the new skin becomes the old: it hangs on the same joints as the skin it lies on, turns the light
 * the same way and has the same colour, and loses all that over a hand's breadth towards the neck. On the shoulders it
 * stood higher than the skin the tunics are cut for and came through them: there it goes down to the old skin and a
 * little under it. A new trunk (hero-skin.js) or a tunic laid over this one no longer needs that.
 */
async function seated(g,H,under,joints,{tan,body,chest},breath){
  if(!under.length)return;
  const p=H.position,rim=H.loops.rim.map(i=>new T.Vector3().fromArray(p,3*i)),v=new T.Vector3(),c=new T.Vector3(),{skinIndex:I,skinWeight:W,normal:N,color:C}=g.attributes,part=H.tier.near.parts[0],WIDE=.07,DEEP=.125,moved=[],bends=[];
  const reads=new Map([body,chest].filter(Boolean).map(m=>[m,reader(m.material.map?.image)])),linear=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  for(const u of under){
    const read=reads.get(u.m);u.c=null;if(!read)continue;
    // As hero-skin.js burns shoulders and nape.
    const x=Math.abs(u.p.x),burn=u.m===body?smooth(u.p.y,1.34,1.43)*smooth(x,.10,.16)*(1-smooth(x,.27,.36))*.52:0,t=u.m.material.color.toArray();
    u.c=read(u.u,u.v).map((q,k)=>linear(q)*t[k]*(1+([1.02,.72,.62][k]-1)*burn)*(u.m===body?[.80,.74,.66][k]:1));
  }
  // The old breast shows in the neckline: its picture is redder than the new skin, so its colour is turned until the two agree along the rim.
  const mine=tan.toArray().map(q=>q*MID),old=under.filter(u=>u.m===chest&&u.c);
  if(old.length){const k=mine.map((q,j)=>clamp(q*old.length/old.reduce((a,u)=>a+u.c[j],0),.5,1.6));chest.material.color.multiply(new T.Color(...k));for(const u of old)u.c=u.c.map((q,j)=>q*k[j])}
  await breath();let turn=0;
  const share=new Float32Array(joints.length),sum=[0,0,0],seen=new Set(H.a.index.subarray(part.start,part.start+part.count));
  for(const i of seen){
    if(++turn%400===0)await breath();
    v.fromArray(p,3*i);if(v.y>1.60)continue;let d=1e9;for(const r of rim)d=Math.min(d,v.distanceToSquared(r));d=Math.sqrt(d);if(d>=DEEP)continue;
    const w=1-smooth(d,.004,WIDE);share.fill(0);c.set(0,0,0);sum.fill(0);let all=0,tones=0,high=0;
    for(const u of under){const e=v.distanceToSquared(u.p);if(e>.0025)continue;const k=1/(e+1e-5)**1.5;all+=k;c.addScaledVector(u.n,k);high+=k*((v.x-u.p.x)*u.n.x+(v.y-u.p.y)*u.n.y+(v.z-u.p.z)*u.n.z);for(const [n,s] of u.joints){const j=joints.indexOf(n);share[j<0?0:j]+=k*s}if(u.c){tones+=k;for(let q=0;q<3;q++)sum[q]+=k*u.c[q]}}
    if(!all)continue;
    c.normalize();
    // Only on the shoulders, beside the neck: throat and collarbones keep their own shape.
    const lower=Math.max(0,high/all+.0035*smooth(d,.004,.02)+.012*smooth(Math.abs(v.x),.11,.145))*(1-smooth(d,.075,DEEP))*smooth(Math.abs(v.x),.055,.095);
    if(lower>0){v.addScaledVector(c,-lower);for(let k=0;k<3;k++)p[3*i+k]=g.attributes.position.array[3*i+k]=v.getComponent(k);moved.push(i)}
    if(d>=WIDE)continue;
    const total=share.reduce((a,b)=>a+b,0);for(let j=0;j<share.length;j++)share[j]*=w/total;
    for(let k=0;k<4;k++)share[I.getComponent(i,k)]+=(1-w)*W.array[4*i+k]/255;
    const top=[...share.keys()].sort((a,b)=>share[b]-share[a]).slice(0,4),s=top.reduce((a,j)=>a+share[j],0);let left=255;
    top.forEach((j,k)=>{const b=k===3?left:Math.min(left,Math.round(share[j]/s*255));left-=b;I.array[4*i+k]=j;W.array[4*i+k]=b});if(left)W.array[4*i]+=left;
    if(d<.03)bends.push([i,1-smooth(d,0,.03),c.x,c.y,c.z]);
    // How light the old skin is counts in full, its tint for a third: under the cloth the rest of the way is not seen.
    if(tones){const q=sum.map((s,k)=>clamp(s/tones/mine[k],.5,1.7)),grey=.3*q[0]+.6*q[1]+.1*q[2];for(let k=0;k<3;k++)C.array[3*i+k]=1+w*(grey+(q[k]-grey)*.33-1)}
  }
  await breath();
  // The slope anew where points have moved; a point that the flat layout cuts in two has one slope all the same.
  const key=i=>Math.round(p[3*i]*2e5)+','+Math.round(p[3*i+1]*2e5)+','+Math.round(p[3*i+2]*2e5),slope=new Map(moved.map(i=>[key(i),new T.Vector3()])),ix=H.a.index,A=new T.Vector3(),B=new T.Vector3(),low=new Set(moved);
  if(moved.length)for(let i=part.start;i<part.start+part.count;i+=3){
    if(p[3*ix[i]+1]>1.62)continue;const f=[0,1,2].map(k=>slope.get(key(ix[i+k])));if(!f[0]&&!f[1]&&!f[2])continue;
    v.fromArray(p,3*ix[i]);A.fromArray(p,3*ix[i+1]).sub(v);B.fromArray(p,3*ix[i+2]).sub(v);A.cross(B);for(const q of f)q?.add(A);
  }
  const set=(i,q)=>{for(let k=0;k<3;k++)N.array[3*i+k]=H.normal[3*i+k]=q.getComponent(k)};
  for(const i of low)set(i,v.copy(slope.get(key(i))).normalize());
  for(const [i,near,x,y,z] of bends)set(i,v.fromArray(H.normal,3*i).lerp(c.set(x,y,z),near).normalize());
}
function reader(image){
  if(!image||typeof OffscreenCanvas==='undefined')return null;
  const s=256,c=new OffscreenCanvas(s,s),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,s,s);const d=x.getImageData(0,0,s,s).data;
  return (u,v)=>{const i=4*(clamp(Math.floor(v*s),0,s-1)*s+clamp(Math.floor(u*s),0,s-1));return [d[i],d[i+1],d[i+2]]};
}
