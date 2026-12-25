// Loose stones around the walker: pebbles on every path, field stones, broken
// limestone on the hills, and low outcrops along the ledges that the ground
// shader draws. The hill rock follows the same noise as the shader, so a stone
// stands where the painted ledge is. Placing is conjectural.
// Four draws, plus three in the shadow map. Each kind has a fixed pool, refilled as the walker moves.
import {lyceumBuilt} from '../city/lyceum-plan.js';
import {BufferAttribute,Color,Group,IcosahedronGeometry,InstancedMesh,Matrix4,MeshStandardMaterial,Object3D,Quaternion,StreamDrawUsage,Vector3} from 'three';
import {mulberry32} from '../core/rng.js';
import {isCivicOrWaterExcluded,queryNearestRoad} from '../city/athens_master_plan.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {streetSurface} from '../city/stone-streets.js';
import {underRoof} from '../city/roofed-rooms.js';
import {hillFunctions} from './hill-relief.js';
import {groundLayerFunctions,onCrown} from '../materials/ground-layers.js';
import {declareRole} from '../core/roles.js';
import {greenness} from './green-ground.js';
import {agoraCover,civicCharts} from './civic-ground.js';
import {layStone} from './solid-ground.js';

const fract=v=>v-Math.floor(v),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
function hash(x,y){
  let a=fract(x*.1031),b=fract(y*.11369);const d=a*(b+19.19)+b*(a+19.19);
  a+=d;b+=d;return fract((a+b)*a*31.7);
}
export function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
// The rock mask of ground-layers.js. steep is one minus the upward normal.
export function outcrop(x,y,z,steep){
  const mid=noise(x*.083+11,z*.083+11),near=noise(x*.41+23,z*.41+23),rough=noise(x*1.3+7,z*1.3+7),wide=noise(x*.0171+4,z*.0171+4);
  const bed=y+.1*x-.05*z+3.4*(mid-.5)+1.5*(near-.5)+.42*(rough-.5),step=bed/1.18+.8*(wide-.5),rung=Math.floor(step);
  const crag=noise(x*.061+1.7*rung,z*.061+.9*rung)*.62+.38*noise(x*.23+5*rung,z*.23+5*rung);
  // The edges are torn and lean on the contour, so that rock never lies in round spots.
  const contour=noise(x*.043+3,z*.043+.62*y+4*mid),torn=.46*(noise(x*.53+17,z*.53+17)-.5)+.34*(noise(x*1.31+7,z*1.31+7)-.5)+.22*(noise(x*3.3+29,z*3.3+29)-.5);
  const reach=1-smooth(980,1350,Math.hypot(x+100,z+160)),crown=onCrown(x,z);steep+=.10*crown*smooth(.004,.012,steep);
  return {rock:smooth(.03,.13,steep)*reach*smooth(.50,.76,mix(crag,contour,.38)+.42*smooth(.05,.3,steep)+.16*crown-.06+.75*torn),riser:step-rung};
}

// A split limestone block: flat faces, blunt arrises, wider than it is tall.
function block(seed,detail,flat,angular){
  const g=new IcosahedronGeometry(1,detail),p=g.attributes.position,r=mulberry32(seed),v=new Vector3(),cuts=[];
  for(let i=0;i<9;i++){const a=r()*6.283,h=r()*2-1,s=Math.sqrt(1-h*h);cuts.push([new Vector3(Math.cos(a)*s,h,Math.sin(a)*s),mix(.98,.60+.25*r(),angular)])}
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const n=noise(3*v.x+seed,3*v.y+2*v.z+9)-.5;v.multiplyScalar(1+.18*n);
    for(const [c,d] of cuts){const o=v.dot(c)-d;if(o>0)v.addScaledVector(c,-o)}
    p.setXYZ(i,v.x,v.y*flat,v.z*(.72+.2*fract(seed*.37)));
  }
  g.computeVertexNormals();g.deleteAttribute('uv');
  const shade=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)shade.fill(1.02+.10*smooth(-.4*flat,.6*flat,p.getY(i)),3*i,3*i+3);
  g.setAttribute('color',new BufferAttribute(shade,3));
  return g;
}
const kinds={ // pool, reach in metres, cell size, geometry
  pebble:[2600,11,3,()=>block(3,0,.62,.2)],
  cobble:[900,34,9,()=>block(11,1,.60,.5)],
  slab:[420,95,24,()=>block(23,2,.55,1)],
  crag:[300,95,24,()=>block(41,2,.78,1)],
};

function surface(textures,origin,bounce){
  const m=new MeshStandardMaterial({vertexColors:true,roughness:.92,name:'Attica · loose limestone'});
  m.userData.keepShader=true;m.userData.outdoors=true;
  m.customProgramCacheKey=()=>'athens-loose-stones';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{arGround:{value:textures.ground},arRelief:{value:textures.relief},arRoot:origin,directionalBounce:bounce});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vStone;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvStone=(instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${hillFunctions}
      ${groundLayerFunctions}
      varying vec3 vStone;uniform float directionalBounce;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.66)*directionalBounce*(1.-.5*clamp((normal*mat3(viewMatrix)).y,0.,1.));`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        // The scan is laid on from above and the two sides at the same scale.
        vec3 w=abs(normalize(cross(dFdx(vStone),dFdy(vStone))));
        vec2 q=w.y>max(w.x,w.z)?vStone.xz:w.x>w.z?vStone.zy:vStone.xy;
        vec2 none;vec3 lime=gdTake(2.,q,1.7,.4,3.*ahNoise(vStone.xz*.7),dFdx(q),dFdy(q),none).rgb;
        // Soil clings to the foot, and the sunlit ground throws light back up.
        diffuseColor.rgb*=mix(vec3(dot(lime,vec3(.33)))*vec3(1.22,1.06,.86),lime,.55)*1.12;
      }`);
  };
  return m;
}

export function createLooseStones({root,textures,origin,soil,heightAt,walkableHeightAt,collisionWorld}){
  const group=new Group(),pose=new Object3D(),tint=new Color(),up=new Vector3(0,1,0),normal=new Vector3(),lay=new Quaternion(),turn=new Quaternion();
  const bounce={value:0};
  group.name='loose-stones';root.add(group);
  const material=surface(textures,origin,bounce),meshes={},cells={};
  for(const [kind,[pool,,,shape]] of Object.entries(kinds)){
    const mesh=meshes[kind]=new InstancedMesh(shape(),material,pool);
    mesh.name='loose-stones:'+kind;declareRole(mesh,{front:'none'});mesh.frustumCulled=false;mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=kind!=='pebble';
    mesh.setMatrixAt(0,new Matrix4().makeScale(0,0,0));mesh.setColorAt(0,tint.setRGB(1,1,1));
    mesh.instanceMatrix.setUsage(StreamDrawUsage);mesh.instanceColor.setUsage(StreamDrawUsage);
    mesh.count=1;mesh.visible=false;group.add(mesh);cells[kind]=new Map();
  }
  const {data,width}=approachTexture().image,scale=width/planSpan;
  const chart=(x,z)=>{const i=Math.floor((x-originX)*scale),j=Math.floor((z-originZ)*scale),k=2*(i+j*width);return i<0||j<0||i>=width||j>=width?[0,0]:[data[k]/255,data[k+1]/255]};
  // Turf closes over the pebbles; feet turn them up again.
  const turfed=(x,z)=>{const c=civicCharts.agora;return smooth(.32,.55,greenness(x,z))*(x>c.x&&z>c.z&&x<c.x+c.w&&z<c.z+c.d?1-smooth(.45,.75,agoraCover(x,z)[1]):1)};
  // One cell of one kind. A generator, so that a dense cell can be cut short.
  function* plan(kind,i,j){
    const size=kinds[kind][2],r=mulberry32(Math.imul(i,374761393)^Math.imul(j,668265263)^kind.length*7919^kind.charCodeAt(0)),out=[];
    const n={pebble:90,cobble:54,slab:44,crag:64}[kind];
    for(let k=0;k<n;k++){
      if(k%12===11)yield;
      const x=(i+r())*size,z=(j+r())*size,a=r(),b=r(),c=r(),d=r(),e=r();
      const y=soil(x,z);if(!(y>.6))continue;
      const h=kind==='pebble'?.25:.7,gx=(soil(x+h,z)-soil(x-h,z))/(2*h),gz=(soil(x,z+h)-soil(x,z-h))/(2*h);
      if(!Number.isFinite(gx+gz))continue;
      const steep=1-1/Math.sqrt(1+gx*gx+gz*gz),[wall,trod]=chart(x,z);
      const drift=noise(x*.083+11,z*.083+11)*.6+noise(x*.41+23,z*.41+23)*.4;
      let s;
      if(kind==='pebble'){
        if(steep>.3||a>.20+1.0*smooth(.42,.66,drift)+.5*wall+.5*smooth(.03,.12,steep)-.25*trod||e<.85*(1-smooth(.1,.5,trod))*turfed(x,z))continue;
        s=.008+.026*b**2.4;
      }else if(trod>.05||wall>.55)continue;
      else if(kind==='cobble'){
        const o=outcrop(x,y,z,steep);
        if(steep>.34||a>.03+.4*smooth(.56,.72,drift)+.65*smooth(.03,.14,steep)*(.3+.7*o.rock))continue;
        s=.035+.10*b**2;
      }else{
        const {rock,riser}=outcrop(x,y,z,steep);
        // Blocks sit at the broken edge of a ledge, not in the middle of it.
        if(steep>.42||rock<.35||a>rock*(riser>.42&&riser<.98?.95:.12)*smooth(.38,.62,noise(x*.31+90,z*.31+90))*1.3)continue;
        s=kind==='slab'?.24+.62*b*b:.20+.52*b*b;
      }
      // Paving, floors, steps and roads are swept. Heroes need a clear path.
      if(streetSurface(x,z)!==undefined||underRoof(x,z)||(y>143&&Math.hypot((x+35)/150,(z+15)/75)<1))continue;
      const near=queryNearestRoad(x,z).clearance;
      if(near<(kind==='pebble'?-9:kind==='cobble'?.15:1.4+s))continue;
      if(kind!=='pebble'&&(isCivicOrWaterExcluded(x,z,s)||lyceumBuilt(x,z,.3)))continue;
      const floor=walkableHeightAt(x,z,'wheel');
      if(!(Math.abs(floor-y)<(near<.5?.12:.05+.5*Math.hypot(gx,gz)))||Math.abs(heightAt(x,z)-y)>.6)continue;
      const hit=collisionWorld?.resolveCapsule(x,z,y,s+.03,.4);
      if(hit?.hitCount&&!/^(traffic|resident):/.test(hit.hitTag??''))continue;
      const top=Math.max(y,near<0?floor:y),along=Math.atan2(gx,gz);
      out.push({x,y:top+s*(kind==='pebble'?.12:kind==='cobble'?-.05:-.24),z,gx,gz,s,yaw:kind==='slab'||kind==='crag'?along+.5*(c-.5):c*6.283,
        w:.85+.6*d,h:.75+.5*e,tone:.78+.40*b,warm:c,tip:kind==='pebble'||kind==='cobble'?.5*(d-.5):.10*(d-.5)});
    }
    return out;
  }
  let jobs=[],active=null,dirty=false,lx=Infinity,lz=Infinity;
  function update(camera,day=1,budget=1){
    bounce.value=.16*day;
    const x=camera.position.x-root.position.x,y=camera.position.y-root.position.y,z=camera.position.z-root.position.z;
    group.visible=y-heightAt(x,z)<40;
    if(!group.visible)return;
    if(Math.hypot(x-lx,z-lz)>1.5){
      lx=x;lz=z;jobs=[];dirty=true;
      for(const [kind,[,reach,size]] of Object.entries(kinds)){
        const n=Math.ceil(reach/size),ci=Math.floor(x/size),cj=Math.floor(z/size),map=cells[kind];
        for(const [key,c] of map)if(Math.hypot((c.i+.5)*size-x,(c.j+.5)*size-z)>reach+2.2*size)map.delete(key);
        for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
          const d=Math.hypot((i+.5)*size-x,(j+.5)*size-z);
          if(d<reach+size&&!map.has(i+','+j))jobs.push([d/reach,kind,i,j]);
        }
      }
      jobs.sort((a,b)=>b[0]-a[0]);
    }
    const t=performance.now();
    while((active||jobs.length)&&performance.now()-t<budget){
      if(!active){const [,kind,i,j]=jobs.pop();if(cells[kind].has(i+','+j))continue;active={kind,i,j,run:plan(kind,i,j)}}
      const step=active.run.next();
      if(step.done){cells[active.kind].set(active.i+','+active.j,{i:active.i,j:active.j,list:step.value});if(active.kind!=='pebble')for(const p of step.value)if(p.s>.07)layStone(p.x,p.z,.85*p.s*p.w,.68*p.s,p.yaw);dirty||=step.value.length>0;active=null}
    }
    // Wait for the last cell, but never longer than a third of a second.
    if(!dirty||jobs.length&&t-(update.drawn??0)<330)return;
    update.drawn=t;dirty=false;
    const used={};
    for(const [kind,[pool,reach,size]] of Object.entries(kinds)){
      const mesh=meshes[kind];let n=0;
      const order=[...cells[kind].values()].sort((a,b)=>Math.hypot((a.i+.5)*size-x,(a.j+.5)*size-z)-Math.hypot((b.i+.5)*size-x,(b.j+.5)*size-z));
      for(const c of order)for(const p of c.list){
        if(n>=pool)break;
        const d=Math.hypot(p.x-x,p.z-z);if(d>reach)continue;
        // Shrink into the soil over the last quarter, so none pops.
        const s=p.s*Math.min(1,.05+(reach-d)/(reach*.25));
        normal.set(-p.gx,1,-p.gz).normalize();
        lay.setFromUnitVectors(up,normal);turn.setFromAxisAngle(up,p.yaw);
        pose.position.set(p.x,p.y-(p.s-s)*.5,p.z);pose.quaternion.copy(lay).multiply(turn);pose.rotateZ(p.tip);
        pose.scale.set(s*p.w,s*p.h,s);pose.updateMatrix();
        mesh.setMatrixAt(n,pose.matrix);
        mesh.setColorAt(n++,tint.setRGB(p.tone*(1+.10*p.warm),p.tone,p.tone*(1-.14*p.warm)));
      }
      mesh.count=Math.max(1,n);mesh.visible=n>0;used[kind]=n;
      for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true}
    }
    group.userData.drawn=used;
  }
  return {group,update,dispose(){root.remove(group);for(const m of Object.values(meshes)){m.geometry.dispose();m.dispose()}material.dispose()}};
}
