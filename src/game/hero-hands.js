// Lykos's hands. The body he shares with everybody has block hands, made for a
// crowd; near the lens the people of the town wear finer ones with nails and
// knuckles (living/limbs.js), and he is always near the lens. His own feet stay:
// the sandals are laid on them. The skin of his forearms turns along its whole
// length with the hand, as theirs does.
import * as T from 'three';
import {alongForearm,limbs,limbFragment,limbNail,limbPlace,limbTone,limbVertex,stump} from '../living/limbs.js';
import {skinLight} from '../living/skin-light.js';

const n5=v=>v.toFixed(5),hand=p=>Math.abs(p[0])>.1;
/** Reads a picture as folk.js does; without one, as in the tests, plain skin. */
function reader(image){
  if(!image?.width||typeof OffscreenCanvas==='undefined')return ()=>[.70,.52,.42];
  const w=Math.min(512,image.width),h=Math.min(512,image.height),c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,w,h);const d=x.getImageData(0,0,w,h).data;
  return (u,v)=>{const i=4*(Math.min(w-1,Math.floor((u-Math.floor(u))*w))+w*Math.min(h-1,Math.floor((v-Math.floor(v))*h)));return [d[i]/255,d[i+1]/255,d[i+2]/255]};
}
const skinned=g=>{for(const [a,b] of [['bi','skinIndex'],['bw','skinWeight']]){g.setAttribute(b,g.attributes[a]);g.deleteAttribute(a)}return g};
/** Where the body gives up the shading painted into its normal picture: at the cut the new hands have none. */
export const wristKeep=planes=>{const [a,b,c,d]=planes.find(p=>p[0]<-.1);return `(abs(vRest.x)>.3?smoothstep(0.,.05,dot(vec3(${n5(a)},${n5(b)},${n5(c)}),vec3(abs(vRest.x),vRest.yz))-${n5(d)}):1.)`};

/** Cuts the block hands off body, a skinned mesh, and hangs the fine ones on. Gives the new mesh. */
export function fineHands({body,pose,kit,picture,color,sunburn}){
  const planes=kit.planes.filter(hand),old=body.skeleton,index={};old.bones.forEach((b,i)=>{index[b.name.replace(/^Bip01[_ ]?/,'').replaceAll(' ','_')]=i});
  const rig={index,columns:old.bones.length,rest:old.boneInverses.map(m=>m.clone().invert())},source=body.geometry,g=new T.BufferGeometry();
  // Two more joints in each forearm: half of the hand's turn, and all of it.
  const long=['L','R'].map(side=>{
    const fore=pose.at[side+'_Forearm'],at=pose.at[side+'_Hand'],o=pose.list[fore].o,bones=[0,1].map(k=>{const b=new T.Bone();b.name=`${side}_turn${k}`;o.add(b);return b});
    return {side,fore,hand:at,axis:pose.list[at].P0.clone().sub(pose.list[fore].P0).normalize(),bones};
  });
  const skeleton=new T.Skeleton([...old.bones,...long.flatMap(l=>l.bones)],[...old.boneInverses,...long.flatMap(l=>{const m=old.boneInverses[index[l.side+'_Forearm']];return [m.clone(),m.clone()]})]);
  g.setIndex(source.index);for(const [k,a] of Object.entries(source.attributes))g.setAttribute(k==='skinIndex'?'bi':k==='skinWeight'?'bw':k,a);
  body.geometry=skinned(alongForearm(stump(g,planes),rig));Object.assign(body.geometry.userData,source.userData); // the old points come first, in their old order
  body.bind(skeleton,body.bindMatrix);
  const all=limbs(kit,rig,reader(body.material.map?.image),reader(picture.image)),x=all.attributes.position,s=all.index.array,keep=[];
  for(let i=0;i<s.length;i+=3)if(Math.abs(x.getX(s[i]))>.3)keep.push(s[i],s[i+1],s[i+2]);
  all.setIndex(new T.BufferAttribute(Uint32Array.from(keep),1));skinned(alongForearm(all,rig));
  const m=new T.MeshStandardMaterial({color,map:picture,roughness:.70,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  m.onBeforeCompile=q=>{
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;\n'+limbVertex).replace('#include <begin_vertex>',limbPlace+'vRest=position;\n#include <begin_vertex>');
    q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;const vec3 vSkin=vec3(1.);\n'+limbFragment)
      // Skin first, the tint after it: the tone near the cut is the arm's own picture, and that has no tint yet.
      .replace('#include <map_fragment>',`diffuseColor.rgb=vec3(1.);\n#include <map_fragment>\n${limbTone(all.userData.tone)}\ndiffuseColor.rgb*=diffuse;\n${limbNail}\n${sunburn}`);
    skinLight(q,'1.','0.',{wide:'vec2(vRest.x+.7*vRest.z,vRest.y)/.048',rep:'vec2(15.8,8.3)*vDigit.w',depth:'.80',limb:'mix(1.,.30,vDigit.z)',oil:'mix(.10,.24,vDigit.z)',graze:'.34',wet:'nailOn',lines:'.0005*(1.-vSeam.a)'});
    q.fragmentShader=q.fragmentShader.replace('#include <lights_physical_fragment>','roughnessFactor=mix(roughnessFactor,.36,nailOn);\n#include <lights_physical_fragment>');
  };
  m.customProgramCacheKey=()=>'hero-hands';
  const mesh=new T.SkinnedMesh(all,m);mesh.name='hero-hands';mesh.bind(skeleton,body.bindMatrix);body.parent.add(mesh);mesh.matrix.copy(body.matrix);mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
  pose.long=long;return mesh;
}
