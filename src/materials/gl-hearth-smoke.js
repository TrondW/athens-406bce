import {Box3,Float32BufferAttribute,Vector3} from 'three';
import {finishOf} from './finish.js';
import {roleOf} from '../core/roles.js';

// The same incense node is used for everything from a small charcoal pan
// to the Tripods oven. Dimensions below are in metres, in the source frame.
// Half-span at the mouth, spread, downwind reach, ascent in columns/s,
// optical depth per layer and fraction of dark wood ash. The visible gas
// occupies only part of the span, leaving room for a turbulent boundary.
const vents={
  hearthSmokeOven:    [.18, .75,.69,.176,.284,.57],
  hearthSmokeIncense: [.059,.40,.35,.137,.113,.05],
  hearthSmokeAltar:   [.135,.55,.47,.152,.131,.34],
  hearthSmokeBrazier: [.18, .59,.57,.21, .103,.67],
  hearthSmokeCoal:    [.12, .39,.26,.146,.105,.37],
  hearthSmokeGreat:   [.43,1.35,.93,.106,.211,.51],
  hearthSmokePlume:   [1.1, 8.6, 0, .058,.209,.93],
};

// Each existing pair of crossed vanes becomes two depth samples in one
// continuous column. The last component packs a signed layer and height.
// Keep the builder's UVs, index, instancing, material sharing and draw count.
function makeChart(mesh,kind){
  const g=mesh.geometry;
  if(g.attributes.smokeFlow)return true;
  const {position,uv,color}=g.attributes;
  if(!position||uv?.itemSize!==2||position.count!==uv.count)return false;
  const n=position.count,chart=new Float32Array(n*4);
  if(kind==='hearthSmokePlume'){
    // buildHearthAndKilnSmokeWisps uses two unindexed quads per station.
    // Refit their authored rise and drift, averaging out the independently
    // jittered puff centres. Adjacent bands must share identical endpoints.
    if(g.index||n<24||n%12||color?.itemSize!==3)return false;
    const rise=new Vector3(),centre=new Vector3(),corner=new Vector3();
    let weight=0;
    for(let i=0;i<n;i+=12){
      const h=color.getX(i);
      if(!(h>0&&h<=1)||h!==color.getX(i+6))return false;
      centre.set(0,0,0);
      // Triangle centroids counted together give the exact rectangle centre.
      for(let j=i;j<i+12;j++)centre.add(corner.fromBufferAttribute(position,j));
      const t=h**1.24;
      rise.x+=centre.x*t/12;
      rise.y+=centre.y/h/n;
      rise.z+=centre.z*t/12;
      weight+=t*t;
    }
    for(let i=0;i<n;i++){
      const h=(Math.floor(i/12)+uv.getY(i))*12/n,t=h**1.24/weight;
      chart.set([rise.x*t,rise.y*h,rise.z*t,(i%12<6?-1:1)*(1+h)],4*i);
    }
  }else if(kind==='hearthSmokeGreat'){
    // The Great Altar has three flames. Its three crossed quads can each
    // carry one wisp. Read the seats from the adjacent flame clusters, in
    // their shared local frame, so the smoke survives rotations of the site.
    const fire=mesh.parent?.getObjectByName('GreatAltar:flames')?.geometry?.attributes.position;
    if(!fire||n!==18||fire.count%3)return false;
    const bounds=new Box3(),p=new Vector3(),stride=fire.count/3;
    for(let i=0;i<3;i++){
      bounds.makeEmpty();
      for(let j=0;j<stride;j++)bounds.expandByPoint(p.fromBufferAttribute(fire,i*stride+j));
      const {x,z}=bounds.getCenter(p);
      for(let j=6*i;j<6*i+6;j++)chart.set([x,position.getY(j),z,1+uv.getY(j)],4*j);
    }
  }else{
    if(!g.boundingBox)g.computeBoundingBox();
    const {x,z}=g.boundingBox.getCenter(new Vector3());
    // Fire tops out above the charcoal. Begin in its upper third. The
    // Peripatos ribbon starts 5 cm above the tray. Ovens already begin
    // just inside the flue, 8 cm behind the centre of the baking chamber.
    const lower=kind==='hearthSmokeBrazier'?.24:kind==='hearthSmokeAltar'?.052:0;
    for(let i=0;i<n;i++){
      const h=uv.getY(i);
      chart.set([x,position.getY(i)-lower*(1-h),z,(i<n/2?-1:1)*(1+h)],4*i);
    }
  }
  const flow=new Float32BufferAttribute(chart,4);
  g.setAttribute('smokeFlow',flow);
  // Include the swept width when the engine culls the source at screen edges.
  if(!g.boundingSphere)g.computeBoundingSphere();
  const sphere=g.boundingSphere,p=new Vector3(),[foot,spread,reach]=vents[kind];
  for(let i=0;i<n;i++){
    p.fromBufferAttribute(flow,i);
    const h=Math.abs(flow.getW(i))-1;
    sphere.radius=Math.max(sphere.radius,p.distanceTo(sphere.center)+1.33*(foot+spread*h)+reach*h);
  }
  return true;
}

export function hearthSmokeFinish(source,mesh,variant=finishOf(source,mesh).variant,look=roleOf(mesh).look){
  const g=mesh.geometry;
  let kind;
  if(variant==='chimneySmoke')kind='hearthSmokePlume';
  else if(look==='greatSmoke')kind='hearthSmokeGreat';
  else if(variant==='incense'){
    if(look==='ovenSmoke')kind='hearthSmokeOven';
    else if(look==='altarSmoke')kind='hearthSmokeAltar';
    else if(!mesh.isInstancedMesh)kind='hearthSmokeBrazier';
    else{
      // The unnamed bronze pans and thymiateria share their material name.
      if(!g.boundingBox)g.computeBoundingBox();
      kind=g.boundingBox.max.y>3.5?'hearthSmokeIncense':'hearthSmokeCoal';
    }
  }
  return kind&&makeChart(mesh,kind)?kind:'';
}

const shared=/* glsl */ `
  uniform float afTime;
  uniform vec4 ashVent;
  varying vec4 vAsh;
  varying vec2 vAshRight;
`;

const rise=/* glsl */ `
  mat4 frame=modelMatrix;
  #ifdef USE_INSTANCING
    frame*=instanceMatrix;
  #endif
  vec3 axis=(frame*vec4(smokeFlow.xyz,1.)).xyz;
  // Seed on the permanent seat, never on a moving puff or a culled slot.
  vec2 seat=(ashVent.z>0.?axis.xz:frame[3].xz)-afOrigin.xz;
  float seed=6.2831853*fract(dot(seat,vec2(.21789,.34922)));
  float h=abs(smokeFlow.w)-1.,layer=sign(smokeFlow.w),u=2.*uv.x-1.;
  float age=h-afTime*ashVent.w;
  float radius=ashVent.x+ashVent.y*h;
  // Start vertically. Above the mouth entrainment and wind take over.
  vec2 curl=vec2(sin(9.*age+seed),cos(7.7*age-seed));
  axis.xz+=ashVent.z*vec2(.99,-.11)*h*h+.21*radius*h*curl;
  // Resolve the column along the line from the eye to the actual source.
  // Looking around while standing still must not turn it with the lens.
  vec2 eye=cameraPosition.xz-afOrigin.xz-seat;
  vec2 right=dot(eye,eye)>.0001?normalize(vec2(eye.y,-eye.x)):vec2(viewMatrix[0][0],viewMatrix[2][0]);
  vec2 front=vec2(-right.y,right.x);
  axis.xz+=radius*(right*u+front*layer*(.08+.128*h));
  // All smoke builders use rigid poses. Re-enter the local frame so the
  // standard world, view, fog, clipping and lighting chunks stay in sync.
  transformed=(axis-frame[3].xyz)*mat3(frame);
  vAsh=vec4(u,h,layer,seed);
  vAshRight=right;
`;

// Two-dimensional specialization of OpenEmber's solver/noise.wgsl value
// noise (MIT, see ATTRIBUTIONS.md). Evaluate four shared corners in parallel.
const noise=/* glsl */ `
  vec4 ashCorners(ivec2 cell){
    uvec4 x=uvec4(uint(cell.x))+uvec4(0u,1u,0u,1u);
    uvec4 y=uvec4(uint(cell.y))+uvec4(0u,0u,1u,1u);
    uvec4 bits=x*374761393u+y*668265263u+97463448u;
    bits=(bits^(bits>>13u))*1274126177u;
    bits=bits^(bits>>16u);
    return vec4(bits&0xffffffu)*(2./16777215.)-1.;
  }
  float ashNoise(vec2 p){
    vec4 corner=ashCorners(ivec2(floor(p)));
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 row=mix(corner.xz,corner.yw,f.x);
    return mix(row.x,row.y,f.y);
  }
`;

const scatter=/* glsl */ `
  float u=vAsh.x,h=vAsh.y,layer=vAsh.z,seed=vAsh.w;
  float soot=ashOptics.y;
  float lift=afTime*ashVent.w;
  float depth=layer*(.06+.17*h);
  float age=h-lift;
  vec2 radial=vAshRight*u+vec2(-vAshRight.y,vAshRight.x)*depth;
  vec2 gas=vec2(dot(radial,vec2(1.7,-1.21))+seed,8.4*age+seed*.86);
  float fine=1.-smoothstep(.12,.48,max(fwidth(gas.x),fwidth(gas.y)));
  // Carry a broad roll upward. A slower second field shears its two
  // sides, folding dilute threads back into the edge of the column.
  vec2 roll=vec2(ashNoise(gas+vec2(.65*lift,0.)),
                 ashNoise(vec2(2.1*radial.y+19.83+seed,gas.y*1.29-3.7-.53*lift)));
  float mixAir=smoothstep(.0,.41,h);
  vec2 folds=gas+vec2(roll.y,-roll.x)*(.18+.52*mixAir);
  float billow=ashNoise(folds*1.54+8.13);
  float fray=ashNoise(mat2(2.96,2.37,-2.37,2.96)*folds+lift*.75);
  float detail=billow+.48*fine*fray;
  vec2 bend=vec2(sin(13.*age+seed+roll.y),cos(11.*age-seed+roll.x));
  bend+=.47*vec2(sin(23.*age+depth-1.72*seed),sin(18.4*age+seed));
  float offset=(dot(vAshRight,.20*bend+.27*roll)+.106*detail)*smoothstep(0.,.205,h);
  float x=u-offset;
  float width=.38+.10*soot+.19*mixAir+.12*billow;
  float body=exp(-2.5*x*x/(width*width));
  float edge=(1.-smoothstep(.61,.99,abs(u)));
  float wisps=smoothstep(-.59,.6,detail+.53*roll.y);
  float fade=smoothstep(.0,.021,h)*(1.-smoothstep(.44,1.,h));
  float density=body*edge*fade*mix(.78+.17*billow,.09+1.48*wisps,mixAir);
  // OpenEmber raymarch.wgsl integrates optical depth with exponential
  // transmittance. Source-over blending combines the two depth samples.
  float extinction=1.-exp(-density*ashOptics.x);
  float skin=1.-.72*smoothstep(.20,.95,density);
  float warm=soot*(1.-smoothstep(.04,.65,h));
  vec3 ash=mix(vec3(.63,.61,.56),vec3(.24,.186,.138),warm);
  ash*=.76+.19*skin+.11*billow;
  ash+=skin*vec3(.066,.076,.097);
  #ifndef STANDARD
    ash*=mix(vec3(1.),vec3(.102,.117,.16),afNight);
    ash+=vec3(.45,.137,.032)*(1.-smoothstep(.0,.25,h))*afNight;
  #endif
  diffuseColor=vec4(ash,diffuseColor.a*extinction);
`;

export function installHearthSmoke(target,kind,{afTime,afOrigin,afNight}){
  const profile=vents[kind];
  target.forceSinglePass=true;
  target.transparent=true;
  target.depthWrite=false;
  target.vertexColors=false;
  target.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{afTime,afOrigin,afNight,
      ashVent:{value:profile.slice(0,4)},ashOptics:{value:profile.slice(4)}});
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        ${shared}
        uniform vec3 afOrigin;
        attribute vec4 smokeFlow;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+rise);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        ${shared}
        uniform vec2 ashOptics;
        uniform float afNight;
        ${noise}`)
      .replace('#include <color_fragment>',scatter)
      // Give the high plumes a diffuse sky lobe. Original puff normals
      // would cause a lighting discontinuity between every pair of bands.
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        normal=normalize(mat3(viewMatrix)*vec3(.27*x,1.,.28*billow));`);
  };
  target.customProgramCacheKey=()=>'athens-gl-hearth-smoke-v1';
}
