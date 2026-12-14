// Experimental pedestrians. Keep both the baseline crowd and protagonist
// independent. A path is sampled in metres, never in rendered frame counts.
import {DataTexture,DataUtils,HalfFloatType,RGBAFormat,LinearFilter,RepeatWrapping} from 'three/webgpu';
import {cos,float,floor,fract,mix,sin,smoothstep,step,texture,vec2} from 'three/tsl';

export const trialGait=new URLSearchParams(globalThis.location?.search).get('gait')==='1';
export const cycles=[1.08,1.16,1.24]; // distance between contacts of the SAME foot
export const planted=.56;
const frames=128;
const fraction=x=>x-Math.floor(x);

// Preserve the existing four-channel per-instance buffer through promotion.
// x<=1 stays reserved for speech, standing, seated, and player movement.
// The integer carries the cycle row and stop envelope. Fraction = path phase.
export function encodeStep(seed,metres,amount){
  const row=Math.min(cycles.length-1,Math.floor(fraction(seed*1.37)*cycles.length));
  const phase=fraction(seed/(2*Math.PI)+metres/cycles[row]);
  return 2+128*row+Math.round(127*Math.max(0,Math.min(1,amount)))+Math.min(phase,.99994);
}

// One loop from heel strike to the next strike of that foot. Preserve
// constant backward speed relative to the pelvis for the entire stance.
// Smooth forward recovery matches the derivative on both sides of the seam.
export function legPose(phase,distance){
  const f=fraction(phase);
  const s=Math.max(0,(f-planted)/(1-planted));
  const z=distance*(planted*.5-f+s*s*(3-2*s));
  const y=.098*16*s*s*(1-s)*(1-s);
  // Equal-length sagittal two-link solve relative to an ankle at 11 cm.
  // The pelvis descends between the two contact points and peaks above
  // the planted foot. Both legs share the same height at all times.
  const drop=-.027-.032*Math.cos(4*Math.PI*(f-.029));
  const h=.82+drop-y;
  const d=Math.hypot(h,z);
  const r=Math.sqrt(Math.max(0,.425**2-.25*d*d))/d;
  const kneeZ=.5*z+h*r-.081;
  const kneeY=.5*(y+drop)+z*r;
  return {z,y,kneeZ,kneeY,drop};
}

let poses;
export function gaitTexture(){
  if(poses)return poses;
  const data=new Uint16Array(frames*cycles.length*4);
  let i=0;
  for(const distance of cycles)for(let frame=0;frame<frames;frame++){
    const {z,y,kneeZ,kneeY}=legPose(frame/frames,distance);
    for(const n of [z,y,kneeZ,kneeY])data[i++]=DataUtils.toHalfFloat(n);
  }
  poses=new DataTexture(data,frames,cycles.length,RGBAFormat,HalfFloatType);
  poses.name='Street gait · sagittal ankle and knee';
  poses.wrapS=RepeatWrapping;
  poses.magFilter=poses.minFilter=LinearFilter;
  poses.needsUpdate=true;
  return poses;
}

// Some exported figures have one foot already half a metre ahead. Remove
// that stagger from the walking pose only. Measure both sandals including
// their soles to avoid letting the density of strap vertices bias the fit.
export function soleOffset(a){
  const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(let i=0;i<a.count;i++){
    const side=a.getX(i)>0?1:0;
    const z=a.getZ(i);
    lo[side]=Math.min(lo[side],z);
    hi[side]=Math.max(hi[side],z);
  }
  const dz=(lo[1]+hi[1]-lo[0]-hi[0])/4;
  return Number.isFinite(dz)?dz:0;
}

export function stridePose(motion,p,stagger,drape){
  const encoded=motion.x;
  const walking=step(2,encoded);
  const code=floor(encoded).sub(2).max(0);
  const row=floor(code.div(128));
  const f=fract(encoded);
  const amount=walking.mul(code.sub(row.mul(128)).div(127));
  const wave=f.sub(.029).mul(2*Math.PI);
  const swing=cos(wave).mul(amount);
  const transfer=sin(wave).mul(amount);
  const drop=cos(wave.mul(2)).mul(-.032).sub(.027).mul(amount);
  const side=smoothstep(-.043,.043,p.x);
  // Both sides sampled separately so a vertex on a tunic centreline never
  // jumps across the wrap seam. Footwear stays rigid through the ankle.
  const pose=offset=>texture(gaitTexture(),
    vec2(fract(f.add(offset)).add(.5/frames),row.add(.5).div(cycles.length))).level(0);
  const sample=mix(pose(.5),pose(0),side).mul(amount);
  const ankle=float(1).sub(smoothstep(.155,.52,p.y));
  const hip=smoothstep(.52,.925,p.y);
  const knee=hip.oneMinus().sub(ankle);
  const vertical=sample.y.mul(ankle).add(sample.w.mul(knee));
  const lr=side.mul(2).sub(1);
  const fore=sample.x.sub(lr.mul(amount).mul(stagger)).mul(ankle)
    .add(sample.z.sub(lr.mul(amount).mul(stagger*.45)).mul(knee));
  // Long garments bridge the two knees and have a shorter lateral reach.
  const dz=drape?fore.mul(.36):fore;
  const dy=vertical.mul(drape ? .31 : 1).add(drop.mul(hip));
  const dx=transfer.mul(.033).mul(smoothstep(.16,.95,p.y)).mul(float(1).sub(smoothstep(1,1.69,p.y).mul(.69)))
    .sub(lr.mul(amount).mul(ankle.add(knee.mul(.58))).mul(drape ? .011 : .043));
  return {walking,amount,swing,dx,dy,dz};
}
