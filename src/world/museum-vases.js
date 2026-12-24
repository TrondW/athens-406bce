// Attic pots turned from outlines measured on museum photographs, with their
// own painted scenes. See pipeline/museum_vases.py for how they are cut, and
// data/manifests/artifacts_catalog.json for museum numbers, dates and rights.
// The pots are real. Where each one stands in the city is conjecture.
import {BufferAttribute,Color,LatheGeometry,MeshPhysicalNodeMaterial,MeshStandardMaterial,Vector2,Vector3} from 'three/webgpu';
import {float,luminance,mix,smoothstep,texture} from 'three/tsl';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bar as strap,coarse} from '../sculpt/wares.js';
import {compressed} from '../sculpt/gallery.js';
import {atlas,pots} from './museum-vases-data.js';
import {pictureCame} from '../materials/indoor-wares.js';

export const vase=id=>pots.find(p=>p.id===id);
export const ofShape=(...shapes)=>pots.filter(p=>shapes.includes(p.shape));
const cell=(i,u,v)=>[(i%atlas.columns+.5+(u-.5)*.985)/atlas.columns,(Math.floor(i/atlas.columns)+.5-(v-.5)*.985)/atlas.rows];
const made=new Map();
// One pot at the origin, `far` with fewer sides. The painted side faces +z.
export function vaseModel(id,far=false){
  const key=id+far;if(made.has(key))return made.get(key);
  const i=pots.findIndex(p=>p.id===id),p=pots[i],h=p.height,max=Math.max(...p.profile),sides=far?16:52,n=p.profile.length,skip=far?3:1,parts=[];
  const outline=[],rows=[],glaze=cell(0,.5,.12);
  for(let k=0;k<n;k+=skip){outline.push(new Vector2(Math.max(.003,p.profile[k]*h),h*k/(n-1)));rows.push(k/(n-1))}
  if(rows.at(-1)<1){outline.push(new Vector2(p.profile[n-1]*h,h));rows.push(1)}
  // Turn the lip over and go down inside, so the mouth is a real opening.
  const top=p.profile[n-1]*h,deep=['krater','kylix','mug'].includes(p.shape)?.42:.16;
  for(const [r,y] of [[.90,1],[.84,1-deep*.35],[.55,1-deep]]){outline.push(new Vector2(top*r,h*y));rows.push(2)}
  outline.push(new Vector2(.002,h*(1-deep)));rows.push(2);
  // Start behind the pot so the picture's middle lies in front.
  const g=new LatheGeometry(outline,sides,Math.PI,Math.PI*2),uv=g.attributes.uv;
  for(let a=0;a<=sides;a++)for(let k=0;k<rows.length;k++){
    // The inside and the handles take plain glaze from the foot of the first pot.
    // The front half shows the picture, the back half shows it reversed.
    const t=(a/sides*2+.5)%2,u=t>1?2-t:t;
    uv.setXY(a*rows.length+k,...rows[k]>1?glaze:cell(i,u,rows[k]));
  }
  parts.push(g.toNonIndexed());
  const at=y=>{const f=y*(n-1),k=Math.min(n-2,f|0);return (p.profile[k]+(p.profile[k+1]-p.profile[k])*(f-k))*h};
  // Level handles are round. Upright ones are straps, broad across and thin.
  const bar=(points,flat)=>{
    const r=Math.max(.004,h*(p.shape==='kylix'?.040:.020)),make=()=>strap(points.map(v=>v.toArray()),flat?r*1.45:r,{thick:flat?r*.55:r,n:20,sides:10,ends:.45,cap:false});
    const t=(far?coarse(make):make()).toNonIndexed(),b=new Float32Array(2*t.attributes.position.count);for(let q=0;q<b.length;q+=2)b.set(glaze,q);
    t.setAttribute('uv',new BufferAttribute(b,2));parts.push(t);
  };
  for(const [kind,lo,hi,reach] of p.handles){
    const R=max*h*reach,a=at(lo)*.96,b=at(hi)*.92,m=(lo+hi)/2*h;
    if(kind==='side'){ // two level loops, tilted up a little
      const w=max*h*.30;for(const s of [-1,1])bar([new Vector3(s*a,lo*h,-w),new Vector3(s*R,hi*h,-w*.75),new Vector3(s*R*1.03,hi*h*1.01,0),new Vector3(s*R,hi*h,w*.75),new Vector3(s*a,lo*h,w)]);
    }else for(const [c,s] of kind==='up'?[[1,0],[-1,0]]:[[0,-1]]){
      const q=(r,y)=>new Vector3(c*r,y,s*r);bar([q(a,lo*h),q(Math.max(R,a*1.02),m),q(Math.max(R*.92,b*1.25),hi*h*.985),q(b,hi*h)],true);
    }
  }
  const out=mergeGeometries(parts);made.set(key,out);
  return out;
}
let material,household,ready=false;
// Meshes wait for the picture, because the renderer reads a material once.
export const vasesReady=()=>{vaseMaterial();return ready};
export function vaseMaterial(){
  if(material)return material;
  material=new MeshPhysicalNodeMaterial({name:'museum:attic-glaze',roughness:.46,clearcoat:.30,clearcoatRoughness:.24,color:0x3a2a22});
  if(typeof document!=='undefined')compressed(atlas.file,true).then(t=>{
    material.map=t;material.color=new Color(0xffffff);
    // The black slip shines like a mirror gone dull; the bare clay does not.
    const clay=smoothstep(.02,.16,luminance(texture(t).rgb));
    material.roughnessNode=mix(float(.30),float(.66),clay);material.clearcoatNode=mix(float(.55),float(.04),clay);
    material.needsUpdate=true;ready=true;
    if(household){household.map=t;household.color.setHex(0xffffff);pictureCame(household)}
  }).catch(()=>{ready=true}); // without the pictures the pots stay plain black glaze
  else ready=true;
  return material;
}
// The same pots inside a house. These may be built before the picture is here.
export function householdVaseMaterial(){
  if(household)return household;
  const from=vaseMaterial();
  household=new MeshStandardMaterial({name:'museum:attic-glaze-indoors',roughness:.42,color:from.color,map:from.map});
  Object.assign(household.userData,{indoor:1,late:ready?null:[]});
  return household;
}
// Standing groups. Positions are metres from the group's origin.
const T=.80;
export const vaseSets={
  // A potter's booth: the big pieces on the ground in front, the rest on the counter.
  potter0:[['aic-84551',-.66,T,.50,.1,.8],['aic-65202',-.20,T,.52,-.1],['aic-191',.14,T,.62,.5],['aic-4182',.40,T,.50,.1,.86],['aic-111044',.68,T,.60],['cma-457392',.80,T,.46,.2],['met-250545',-1.28,0,.55,.2],['met-254896',-1.36,0,.10,-.1]],
  potter1:[['met-254896',-.68,T,.50],['aic-158',-.28,T,.54,.2],['cma-457392',.04,T,.44],['cma-457392',.17,T,.62,2],['aic-177',.52,T,.50,-.1,.9],['aic-191',.83,T,.64,-.6],['met-247961',1.32,0,.50,-.1],['cma-105540',1.34,0,.02,.1]],
  potter2:[['aic-87669',-.80,T,.46],['aic-111044',-.66,T,.62,.1],['cma-457392',-.52,T,.46,-.2],['aic-166',-.20,T,.52,.1],['aic-52198',.12,T,.56,-.1],['met-247961',.56,T,.50,.1,.84],['aic-65202',-1.30,0,.46,.1,1.2],['aic-166',-1.32,0,.06]],
  // Set out on the ground beside a table.
  row0:[['met-250545',-.62,0,0,.1],['aic-65202',-.20,0,.05,-.1],['aic-84551',.30,0,0,.1],['aic-166',.70,0,.06]],
  row1:[['met-254896',-.55,0,0],['aic-177',-.12,0,.04,.1],['cma-105540',.28,0,-.02],['aic-158',.62,0,.08,-.2]],
  // On the wine seller's counter: a mixing bowl, a jug of water and cups.
  wine:[['aic-84551',.98,.845,-.02,.1,.72],['aic-4182',1.36,.845,.12,.1,.66],['aic-4182',1.44,.845,-.10,-.5,.66],['aic-65202',1.02,0,.46,.1]],
  // Oil flasks left at a grave. White-ground flasks were made for the dead.
  grave0:[['cma-110237',-.20,0,0,.1],['aic-87669',.12,0,.07,-.2],['aic-111044',.25,0,-.02,.4]],
  grave1:[['aic-87669',-.10,0,.03,.2],['cma-457392',.10,0,0,-.3]],
  grave2:[['aic-111044',-.24,0,.02],['cma-110237',.18,0,0,-.2],['cma-457392',-.06,0,.10,.3]],
  // Gifts by a shrine or in a sanctuary.
  gift0:[['aic-65202',-.20,0,0,.1,.9],['aic-4182',.18,0,.06,0,.8]],
  gift1:[['met-254896',0,0,0,.1,.9],['aic-111044',.26,0,.08]],
};
// Several pots as one piece: [id,x,y,z,turn,scale].
export function vaseGroup(list,far=false){
  return mergeGeometries(list.map(([id,x,y,z,turn=0,scale=1])=>vaseModel(id,far).clone().scale(scale,scale,scale).rotateY(turn).translate(x,y,z)));
}
