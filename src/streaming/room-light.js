import {MathUtils,Int16BufferAttribute} from 'three';
import {isOpenCourt} from './workshop-layout.js';

// Match the inside edges of the tiled wings. Nikias has a low cap
// instead of a fourth wing, so the clear opening reaches the street.
export function courtOpening(spec){
  if(!isOpenCourt(spec.archetype))return null;
  const halfWidth=spec.w*.225,back=-spec.d*.21;
  const front=spec.id==='house-of-nikias'?spec.d*.5-.298:-back;
  return {halfWidth,back,front,y:spec.h+.144};
}

// Linear transform from room x,z to the opening. Retain both signs so
// that the whole rectangle survives interpolation across a single face.
// All points in a sealed room sample outside the open interval of ±.25.
export function rainFrame(spec){
  const opening=courtOpening(spec);
  if(!opening)return [0,0,0,1];
  const {halfWidth,back,front}=opening;
  const scale=.5/(front-back);
  return [.25/halfWidth,scale,0,-back*scale-.25];
}

// Only the shell floors lose their local frame when all eight houses
// are combined. Store their coordinates in two signed shorts per vertex.
export function rainExposure(geometry,spec){
  const p=geometry.attributes.position,uv=new Int16BufferAttribute(p.count*2,2,true);
  const [x,z,u,v]=rainFrame(spec);
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*x+u,p.getZ(i)*z+v);
  geometry.setAttribute('roomRain',uv);
}

// Only the sunlit patches, shafts and their bounce depend on the sky.
// The lamps, oven, scorch marks and contact shadows remain at night.
const sources=['windowFloorSunPatch','windowLightShaft',
  'courtyardSunPatch','courtyardSunShaft','courtyardWallBounce','andronSunSlash',
  'tavernFloorSunPool','tavernWindowShaft'];
const clearOpacity=new WeakMap();

export function daylightSurfaces(group,mats){
  const sun=new Set(sources.map(name=>mats[name]).filter(Boolean));
  const parts=[];
  group.traverse(mesh=>{
    const m=mesh.material;
    if(!mesh.isMesh||!sun.has(m))return;
    // A later room can be built after its shared material has already
    // faded. Preserve the value from the first clear-day construction.
    if(!clearOpacity.has(m))clearOpacity.set(m,m.opacity);
    parts.push({mesh,opacity:clearOpacity.get(m)});
  });
  return parts;
}

export function setDaylight(surfaces,factor){
  // The WebGL bridge replaces the material when it first sees the mesh.
  // Always follow the material currently attached in either renderer.
  for(const {mesh,opacity} of surfaces)mesh.material.opacity=opacity*factor;
}

export function windowDaylight(day,rain){
  return MathUtils.smoothstep(day,.035,.89)*(1-.9*rain);
}

// All four corners of the actual room receive the same light. The open
// doorway extends this range to include the full landing and first steps.
export function roomLightWeight(spec,x,z,dDoor,open){
  const outside=Math.max(Math.abs(x)-spec.w/2,Math.abs(z)-spec.d/2);
  const room=1-MathUtils.smoothstep(outside,0,.75);
  const approach=open*(1-MathUtils.smoothstep(dDoor,1.8,5.6));
  return Math.max(room,approach);
}
