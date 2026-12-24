// The interior has no sky view. Approximate the two great openings and
// clustered oil lamps locally so no city-wide point lights are needed.
import {declareFinish} from './finish.js';
import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import {atan,asin,attribute,cameraPosition,clamp,float,mix,modelWorldMatrixInverse,
  normalLocal,positionLocal,pow,reflect,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { getNodePbrSet } from './pbr_textures.js';
import { sanctuary } from '../arch/naos.js';
import {castPosition} from '../arch/parthenon-cast.js';
import { chamberLamps } from '../arch/parthenon.js';

function reflectedRay(n=normalLocal.normalize()){
  const localEye=modelWorldMatrixInverse.mul(vec4(cameraPosition,1)).xyz;
  return reflect(positionLocal.sub(localEye).normalize(),n);
}

// Intersect the eye ray with the walls before sampling the sky return.
// This keeps the doorway fixed in place from the pedestal to the crest.
// The raw equirectangular image has +X to the left, +Y at its upper pole.
function roomReflection(map,ray,point=positionLocal){
  const {lo,hi,centre,scale}=map.userData.room;
  const far=vec3(...hi).sub(point).div(ray.max(.00001));
  const near=point.sub(vec3(...lo)).div(ray.negate().max(.00001));
  const t=far.min(near);
  const dir=point.add(ray.mul(t.x.min(t.y).min(t.z))).sub(vec3(...centre)).normalize();
  const uv=vec2(float(.5).sub(atan(dir.x,dir.z.add(.000001)).div(2*Math.PI)),
                asin(dir.y.clamp(-1,1)).div(Math.PI).add(.5));
  const value=texture(map,uv).rgb;
  return value.mul(value).mul(scale*1.82);
}

// WebGPU samples the chamber probe in its cast-local volume. WebGL
// replaces this material with a view of the moving reflection camera.
export function stillWater(probe){
  const mat=new MeshBasicNodeMaterial({transparent:true,depthWrite:false});
  mat.name='Sanctuary · shallow water';
  const ray=reflectedRay();
  const point=positionLocal.sub(vec3(...castPosition));
  mat.colorNode=probe?roomReflection(probe,ray,point):vec3(.07,.05,.035);
  mat.opacityNode=pow(float(1).sub(clamp(ray.y,0,1)),5).mul(.9796).add(.0204);
  return mat;
}

export function castMaterial(probe=null){
  const mat=new MeshStandardNodeMaterial();
  mat.name='Pallas · gold and ivory';declareFinish(mat,{kind:'ivory'});
  const mask=attribute('finish','vec2');
  const ivory=mask.x;
  const eyeMask=float(1).sub(smoothstep(0,.055,mask.y));
  const aoEff=mix(mask.y,mix(.74,.95,smoothstep(.25,.70,ivory)),eyeMask);
  const ao=aoEff.mul(.93).add(.07);
  // Warm antique 22k hammered gold, luminous creamy elephant ivory & glaukopis inlaid eyes
  const gold=vec3(.88,.48,.108);
  const creamIvory=vec3(.95,.86,.69);
  const sheet=mix(gold,creamIvory,ivory);
  const eyeCol=mix(vec3(.07,.10,.13),mix(vec3(.36,.52,.56),vec3(.98,.94,.86),smoothstep(.55,.72,ivory)),smoothstep(.18,.32,ivory));
  const albedo=mix(sheet,eyeCol,eyeMask);
  mat.colorNode=albedo.mul(ao);
  mat.roughnessNode=mix(mix(.255,.33,ivory),mix(.10,.18,smoothstep(.25,.70,ivory)),eyeMask);
  mat.metalnessNode=mix(mix(.90,.03,ivory),.02,eyeMask);
  mat.aoNode=ao;
  const n=normalLocal.normalize(),r=reflectedRay();
  // The rectangular doorway is reflected as a tall, narrow highlight.
  const opening=pow(clamp(r.z,0,1),12).mul(float(1).sub(smoothstep(.035,.24,r.x.abs())));
  const marble=pow(clamp(r.dot(vec3(-.745,.18,.642)),0,1),13);
  const lit=clamp(n.dot(vec3(-.61,.241,.755)),0,1);
  const cool=vec3(.92,.94,.97);
  const warmIvory=vec3(1.0,.87,.64);
  const windowLight=probe?roomReflection(probe,r):cool.mul(opening.mul(1.52).add(marble.mul(.80)));
  const glints=windowLight.mul(mix(1,.095,ivory));
  const bounce=mix(cool,warmIvory,ivory.mul(.68)).mul(lit.mul(mix(.17,.35,ivory)).add(.056));
  const floor=clamp(n.y.negate(),0,1).mul(mix(vec3(.125,.058,.018),vec3(.16,.11,.062),ivory));
  const window=glints.add(bounce).mul(SKY_UNIFORMS.dayFactor);
  mat.emissiveNode=albedo.mul(window.add(floor)).mul(ao.mul(ao));
  return mat;
}

export function chestMaterial(){
  const mat=new MeshStandardNodeMaterial();
  mat.name='Coffers · timber';
  declareFinish(mat,{kind:'wood'});
  const p=positionLocal;
  const grain=texture(getNodePbrSet('rough_wood').map,vec2(p.x.add(p.z),p.y.mul(1.65).add(p.z.mul(.13)))).rgb;
  mat.colorNode=grain.mul(vec3(1.08,.59,.315));
  mat.roughness=.53;
  return mat;
}

export function floorLight(mesh,flicker){
  // Restrict the extra reflections to the inner paving. The baked RGB
  // contains distance-weighted occlusion, including the chests and lamp feet.
  const mat=mesh.material=new MeshStandardNodeMaterial();
  mat.name='Chambers · rubbed stone';
  declareFinish(mat,{kind:'polished',variant:'chamber'});
  const p=positionLocal;
  const contact=mesh.geometry.hasAttribute('color')?attribute('color','vec3'):vec3(1);
  const slab=getNodePbrSet('marble_01'),uv=p.xz.mul(.31);
  const grain=texture(slab.map,uv).rgb;
  const rough=texture(slab.armMap,uv).g;
  const ripple=texture(slab.normalMap,uv).xy.sub(.5).mul(.108);
  const r=reflectedRay(normalLocal.add(vec3(ripple.x,0,ripple.y)).normalize());
  const edge=clamp(normalLocal.xz.length().mul(2.23),0,1);
  const bed=mesh.geometry.hasAttribute('aux')?attribute('aux','vec4'):vec4(0);
  const surface=vec3(1).add(vec3(.82,1,1.19).mul(bed.w)).sub(vec3(.36,.39,.44).mul(bed.z));
  const dry=clamp(rough.mul(.47).add(edge).add(bed.z.mul(.34)),0,1);
  const stone=grain.mul(.54).add(.067).mul(vec3(.82,.76,.707));
  mat.roughnessNode=dry.mul(.44).add(.162);
  mat.colorNode=stone.mul(contact).mul(surface).mul(float(1).sub(edge.mul(.58)));
  mat.aoNode=contact.g;
  // The reflected radiance of a flame depends on its *angular* size.
  // Broaden and dim the lobe on the rougher parts of the same stone.
  const gloss=pow(float(1).sub(dry),2);
  let warmth=vec3(0);
  for(const centre of chamberLamps){
    const d=vec3(...centre).sub(p);
    const len=d.xz.length();
    const ambient=smoothstep(.38,.82,len).div(d.dot(d).add(.25));
    const angle=clamp(r.dot(d.normalize()),0,1);
    const glint=pow(angle,gloss.mul(338).add(88)).mul(gloss).mul(8);
    warmth=warmth.add(vec3(.875,.353,.11).mul(ambient).mul(glint.add(.64)));
  }
  // Convolve the tall gilt form as a broad vertical source. The angular
  // estimate is local to the east aisle and fades out behind the dais.
  const axis=vec2(0,sanctuary.centre).sub(p.xz);
  const along=clamp(r.xz.dot(axis).div(axis.dot(axis).add(.005).sqrt()),0,1);
  const breadth=pow(along,24);
  const shine=breadth.mul(gloss).mul(smoothstep(2.45,4.5,p.z));
  const aperture=p.z.abs().sub(24.6).abs().mul(.42).add(1).reciprocal();
  const light=vec3(.094,.097,.105).mul(aperture).add(vec3(.143,.067,.013).mul(shine));
  const seams=float(1).sub(edge.mul(.69));
  mat.emissiveNode=light.mul(SKY_UNIFORMS.dayFactor).add(warmth.mul(flicker))
    .mul(contact.mul(contact)).mul(seams);
}
