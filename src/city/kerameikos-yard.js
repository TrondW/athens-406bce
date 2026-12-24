// Interpretive updraft kilns and work yard. All dimensions are in metres.
// Keep a single layout for the grade, rendered fixtures and collision.
import {standable} from '../world/ground.js';
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';
import {insideWorkshop,kilnBase,kilnPlots,workshopObstacles} from './kiln-plots.js';
import {dryingYard,workBoards,wheelSite,seatSite} from './kerameikos-wares.js';
import {finishTurned} from './threshold-crafts.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {tread} from './trodden.js';
import {fires} from '../materials/fire-kit.js';

export const yard={x:-642,z:-823,rotY:.34};
const c=Math.cos(yard.rotY),s=Math.sin(yard.rotY);
export const yardPoint=(u,v)=>[yard.x+u*c+v*s,yard.z-u*s+v*c];
const walls=[
  [0,-8.2,30.6,.6],[0,8.2,30.6,.6],[15,0,.6,15.8],
  [-15,-5.35,.6,5.1],[-15,5.35,.6,5.1],
];
const rack=[0,-4.8,13.3,1.86],tank=[-10.5,-4.6,3.4,2.2];
export const kilns=[
  {u:-10.9,v:.2,angle:.86,scale:.43,uncovered:true},
  {u:.3,v:.95,angle:-1.12,scale:.73},
  {u:10.3,v:.1,angle:-.56,scale:.65},
];
const stokeAndFuel=[[0,2.65,1.39,1.61],[2.08,1.97,1.55,1.58]];
// Test the same three footprints as collision, including the projecting
// stoking arches. Leave the remainder of the yard and its verges alone.
export function insideKiln(x,z,pad=.38){
  if(insideWorkshop(x,z,pad))return true;
  if(Math.abs(x-yard.x)>16+pad||Math.abs(z-yard.z)>9+pad)return false;
  for(const {u,v,angle,scale:k} of kilns){
    const [cx,cz]=yardPoint(u,v),dx=x-cx,dz=z-cz;
    const sn=Math.sin(yard.rotY+angle),cs=Math.cos(yard.rotY+angle);
    if(dx*dx+dz*dz<(2.15*k+pad)**2)return true;
    const a=dx*cs-dz*sn,b=dx*sn+dz*cs;
    for(const [du,dv,w,d] of stokeAndFuel){
      if(Math.abs(a-k*du)<k*w*.5+pad&&Math.abs(b-k*dv)<k*d*.5+pad)return true;
    }
  }
  return false;
}
export function yardObstacles(world,heightAt){
  workshopObstacles(world,heightAt);
  for(const [x,z,w,d,angle,top] of workBoards){
    const [cx,cz]=yardPoint(x,z),h=heightAt(cx,cz);
    world.addOBB({cx,cz,rotY:yard.rotY+angle,halfW:w/2,halfD:d/2,
      minY:h-.12,maxY:h+.105+top,tag:'prop:potters-yard'});
  }
  for(const [x,z,radius,top] of [wheelSite,seatSite]){
    const [cx,cz]=yardPoint(x,z),h=heightAt(cx,cz);
    world.addCylinder({cx,cz,radius,minY:h-.12,maxY:h+.105+top,tag:'prop:potters-yard'});
  }
  for(const fixture of [...walls,rack,tank]){
    const [u,v,w,d]=fixture;
    const [cx,cz]=yardPoint(u,v),h=heightAt(cx,cz);
    world.addOBB({cx,cz,rotY:yard.rotY,halfW:w/2,halfD:d/2,
      minY:h-1.6,maxY:h+(fixture===rack?3:1.9),tag:'prop:potters-yard'});
  }
  for(const {u,v,angle,scale:k,uncovered} of kilns){
    const [cx,cz]=yardPoint(u,v),rotY=yard.rotY+angle,h=heightAt(cx,cz);
    world.addCylinder({cx,cz,radius:2.15*k,minY:h-.7,maxY:h+(uncovered ? .66 : 3.82*k),tag:'prop:kiln'});
    for(const [x,z,w,d] of stokeAndFuel){
      world.addOBB({cx:cx+k*(x*Math.cos(rotY)+z*Math.sin(rotY)),cz:cz+k*(z*Math.cos(rotY)-x*Math.sin(rotY)),
        rotY,halfW:k*w/2,halfD:k*d/2,minY:h-.6,maxY:h+1.4*k,tag:'prop:kiln'});
    }
  }
}

const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
const turn=(pts,n=40,start=0,span=2*Math.PI)=>
  new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n,start,span);
function batch(parent,name,parts,material,shadows=true){
  const g=parts.length===1?parts[0]:mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));
  const m=new T.Mesh(g,material);
  m.name='kerameikos-'+name;
  m.castShadow=m.userData.castShadow=shadows;
  m.receiveShadow=true;
  parent.add(m);
  return m;
}

function stain(g,shade){
  const p=g.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)c.set(shade(p.getX(i),p.getY(i),p.getZ(i)),3*i);
  g.setAttribute('color',new T.BufferAttribute(c,3));
}

// Carbon deposits around the outlet and inside the flue, not the regular
// tile grid used by roofs. Preserve the lip and the vault of the throat.
function smokeClay(g,seed){
  stain(g,(x,y,z)=>{
    const r=Math.hypot(x,z),a=Math.atan2(x,z);
    const skin=.83+.075*Math.sin(19*x+3*y)*Math.cos(7*z+y)+.06*Math.cos(27*a+8*y+seed);
    const soot=T.MathUtils.smoothstep(y+.057*Math.sin(6*a+seed),2.77,3.51);
    const throat=Math.hypot(x,Math.max(0,y-.63));
    const mouth=z>1.82 ? (1-T.MathUtils.smoothstep(throat,.39,.68)) : 0;
    const wall=1-T.MathUtils.smoothstep(r,1.56,1.85);
    const dark=Math.max(soot*.92,mouth*.85,wall*.76*(1-T.MathUtils.smoothstep(y,.96,1.19)));
    const k=skin*(1-dark);
    return [k,k*(.94+.29*dark),k*(.86+.72*dark)];
  });
}

// Broad smears of ash peter out in the direction the kiln is raked.
// The same local bearings also locate the timber stack and stoking arch.
function yardWear(g){
  const falloff=(distance,radius)=>1-T.MathUtils.smoothstep(distance,0,radius);
  const boxGap=(x,z,w,d)=>Math.hypot(Math.max(0,Math.abs(x)-w),Math.max(0,Math.abs(z)-d));
  stain(g,(u,_y,v)=>{
    const drift=.63+.24*Math.sin(5*u+2*v)*Math.cos(4*v)+.13*Math.sin(17*v-6*u);
    let soot=0,dust=0;
    // Diffuse contact darkening. Leave the direction and extent of
    // the moving afternoon shadows to the actual timber and masonry.
    let occlusion=0;
    for(const {u:x,v:z,angle,scale} of kilns){
      const a=((u-x)*Math.cos(angle)-(v-z)*Math.sin(angle))/scale;
      const b=((v-z)*Math.cos(angle)+(u-x)*Math.sin(angle))/scale;
      const along=b-3.42;
      const scatter=Math.hypot(a+.11*along,.51*along);
      soot=Math.max(soot,.88*(1-T.MathUtils.smoothstep(scatter,.26,1.05+.71*drift)),
        .74*(1-T.MathUtils.smoothstep(Math.hypot(a,b),2.1,2.26+.42*drift)),
        .55*(1-T.MathUtils.smoothstep(Math.hypot(a-2.08,b-1.97),.67,1.32)));
      dust=Math.max(dust,Math.max(0,1-Math.hypot(a+.4,.43*(b-4.33))*.64)*drift);
      occlusion=Math.max(occlusion,.66*falloff(Math.hypot(a,b)-2.16,.31),
        .65*falloff(boxGap(a,b-2.54,.65,.86),.25),
        .72*falloff(boxGap(a-2.195,b-2.04,.61,.47),.33));
    }
    for(const [x,z,w,d,angle] of workBoards){
      const a=(u-x)*Math.cos(angle)-(v-z)*Math.sin(angle);
      const b=(u-x)*Math.sin(angle)+(v-z)*Math.cos(angle);
      occlusion=Math.max(occlusion,.57*falloff(boxGap(a,b,w*.5-.025,d*.5-.034),.16),
        .8*falloff(boxGap(Math.abs(a)-w*.5+.18,b,.071,d*.5-.02),.14));
    }
    for(const [x,z,r] of [wheelSite,seatSite]){
      occlusion=Math.max(occlusion,.6*falloff(Math.hypot(u-x,v-z)-r*.41,r+.07));
    }
    for(const [x,z,w,d] of walls)
      occlusion=Math.max(occlusion,.54*falloff(boxGap(u-x,v-z,w*.5,d*.5),.41));
    const post=Math.min(Math.abs(Math.abs(u)-.17),Math.abs(Math.abs(u)-3.32),Math.abs(Math.abs(u)-6.47));
    occlusion=Math.max(occlusion,.76*falloff(Math.hypot(post,Math.abs(v+4.8)-.88)-.08,.23));
    // Water and clay darken the soil beneath the potter's wheel.
    const track=Math.hypot(u-wheelSite[0],v-wheelSite[1]);
    const wet=1-T.MathUtils.smoothstep(track,.25,.73+drift*.36);
    const k=(.96+.09*drift)*(1-soot*(.63+.34*drift))*(1-wet*(.31+.28*drift))*(1-occlusion);
    return [k,k+.20*dust,k+.45*dust];
  });
}

// A channel beneath the ware floor opens into the lower chamber. Leave a
// real void here. The upper chamber is closed except at the vent.
function kilnBody(seed,workshop=false){
  // Both inner faces of the first stone and the lining finish within
  // the 420–670 mm jamb. The throat reaches back behind the joint.
  const cut=.26,span=2*Math.PI-2*cut;
  const footing=[],brick=[],soot=[];
  for(let row=0;row<3;row++){
    const radius=2.16-row*.055,top=.31+.302*row,low=row?top-.299:workshop?-.84:-.44;
    const n=17-row;
    for(let j=0;j<n;j++){
      const a=span*j/n+cut,b=span/n-.002;
      const r=radius+.018*Math.cos(j*37.1+seed);
      if(!workshop){footing.push(turn([[1.68,low],[r,low],[r-.018,top-.028],[r-.046,top],[1.68,top],[1.68,low]],4,a,b));continue}
      // Field stones, no two alike: each bulges, dips and leans on its own.
      const w=k=>{const v=Math.sin(j*12.9898*k+row*78.233+seed*3.7)*43758.5453;return v-Math.floor(v)};
      const dip=.05*w(3),low2=low-(row?.03*w(5):.16),out2=r-.05+.11*w(2),h=top-dip-low2;
      footing.push(turn([[1.68,low2],[out2-.05,low2],[out2-.005,low2+h*.18],[out2+.02,low2+h*.5],[out2-.01,low2+h*.80],[out2-.07,top-dip],[1.68,top-dip+.01],[1.68,low2]],3,a+.001+.004*w(7),b-.004-.008*w(9)));
    }
  }
  // Behind the open joints lies packed clay, not daylight.
  if(workshop)soot.push(turn([[2.0,-.84],[1.985,.3],[1.93,.90]],30,cut,span));
  // Soot-stained lining and stubby central support under the ware floor.
  // Bed the blackened lining on the chamber side of the 1.68 m
  // inner radius. Otherwise pale footing faces show through the arch.
  soot.push(turn([[1.655,.93],[1.655,-.28]],32,cut,span),
    new T.CylinderGeometry(.35,.4,1.2,14).translate(0,.38,0),
    new T.CylinderGeometry(.43,.43,.14,24).translate(0,.936,0),
    workshop ? box(.91,.93,3.38,0,-.335,1.63) : box(.91,.22,2.68,0,.02,1.98));
  // Perforations through the eschara connect the two chambers. The smallest
  // kiln is between firings, with the temporary cover dismantled.
  if(workshop){
    // Covered kilns keep the daub and the grate enclosed. A blackened
    // underside suffices behind the arch in this city-wide batch.
    soot.push(new T.CylinderGeometry(1.72,1.72,.14,24).translate(0,.935,0));
  }else for(const [r,R,n] of [[.425,.84,10],[.84,1.26,15],[1.26,1.70,20]]){
    const step=2*Math.PI/n;
    for(let j=0;j<n;j++){
      const a=j*step;
      const pierced=new T.Shape();
      pierced.absarc(0,0,R,a,a+step,false);
      pierced.absarc(0,0,r,a+step,a,true);
      pierced.closePath();
      const hole=new T.Path(),mid=(r+R)/2;
      hole.absarc(mid*Math.cos(a+step/2),mid*Math.sin(a+step/2),.084,0,2*Math.PI,true);
      pierced.holes.push(hole);
      brick.push(new T.ExtrudeGeometry(pierced,{depth:.14,bevelEnabled:false,curveSegments:3})
        .rotateX(-Math.PI/2).translate(0,.865,0));
    }
  }
  // The light of the fires follows the true shape of a wall, so a dome of a few flat
  // faces shines in squares. Its bow is drawn through the measured points in short steps.
  const bow=new T.SplineCurve([[1.95,1.12],[1.91,1.46],[1.82,1.79],[1.66,2.12],
    [1.50,2.41],[1.27,2.68],[.98,2.91],[.65,3.06],[.41,3.13]].map(p=>new T.Vector2(...p))).getPoints(workshop?16:40).map(p=>p.toArray());
  const profile=[[1.66,.91],[1.93,.92],...bow,[.36,3.39],[.35,3.47],[.30,3.51],[.23,3.48],[.225,3.39]];
  const dome=turn(profile,workshop?40:120);
  const p=dome.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
    const radial=1+.009*Math.sin(5*a+y+seed)+.004*Math.sin(8*a-y*6);
    p.setXYZ(i,x*radial,y+.008*Math.cos(a*7+seed),z*radial);
  }
  if(workshop)finishTurned(dome,profile);
  if(!workshop&&kilns[seed].uncovered){
    brick.push(turn([[1.68,.91],[1.933,.91],[1.89,1.065],[1.69,1.065],[1.68,.91]]));
  }else{
    brick.push(dome);
    soot.push(turn([[.227,3.405],[.25,3.04],[.82,2.82],[1.31,2.36],[1.67,1.64],[1.67,.935]],workshop?20:40));
  }
  // Continue the daub over the springing line in a single strip. The
  // first and last sections drop straight down to form the two jambs.
  const segments=workshop?22:38,step=Math.PI/segments;
  // A 22 mm bevel softens the exposed lip in the potters' yard.
  const rim=workshop?[[.42,-.887],[.67,-.887],[.67,.927],[.42,.927],[.42,-.887]]:
    [[.42,.927],[.42,-.865],[.442,-.887],[.648,-.887],
      [.67,-.865],[.67,.927],[.42,.927]];
  const tunnel=turn(rim,segments+2,-Math.PI/2-step,Math.PI+2*step)
    .rotateX(-Math.PI/2).translate(0,.634,2.523);
  const q=tunnel.attributes.position;
  for(let j=0;j<rim.length;j++){
    const radius=rim[j][0],bottom=workshop?-.64:-.41;
    const k=q.count-rim.length+j;
    q.setXYZ(j,-radius,bottom,q.getZ(j));
    q.setXYZ(k,radius,bottom,q.getZ(k));
  }
  if(workshop)tunnel.computeVertexNormals();
  brick.push(tunnel);
  // A short infill of daub above the throat closes the junction at the dome.
  brick.push(box(1.14,.32,.44,0,.966,1.78));
  return {footing,brick,soot};
}

// Brushwood and split logs on one side of the stoke hole, broken and overfired
// pots thrown down on the other. Both start below the ground, which falls
// away unevenly from the kiln. They keep to the ground its plot reserves.
function firingGear(){
  const random=mulberry32(4062),out=[],tint=(g,c)=>{const v=.8+.4*random();stain(g,()=>c.map(k=>k*v));return g};
  const wood=[[.235,.150,.085],[.30,.205,.125],[.175,.125,.085]],ware=[[.50,.215,.105],[.055,.045,.04],[.58,.36,.20],[.36,.17,.10]];
  for(let row=0;row<9;row++)for(let j=0;j<5;j++){
    if(row===8&&j%2)continue;
    const r=.050+.022*random(),l=.95+.4*random();
    out.push(tint(new T.CylinderGeometry(r*.86,r,l,7).rotateX(Math.PI/2+.05*(random()-.5)).rotateY(.14*(random()-.5)).translate(1.22+.135*j+.03*random(),-.42+.128*row,2.62+.1*(random()-.5)),wood[Math.floor(random()*3)]));
  }
  for(let j=0;j<26;j++){
    const l=.7+.5*random();
    out.push(tint(new T.CylinderGeometry(.006,.013,l,4).rotateX(Math.PI/2+.35*(random()-.5)).rotateY(.8*(random()-.5)).translate(1.2+.62*random(),.74+.12*random(),2.62+.2*(random()-.5)),wood[1]));
  }
  for(let j=0;j<64;j++){
    const a=random()*2*Math.PI,d=.62*Math.sqrt(random()),r=.06+.07*random();
    const arc=.7+1.6*random(),g=new T.SphereGeometry(r*1.3,7,3,0,arc,.9,1.1);
    g.scale(1,1.15,1).rotateX(random()*3).rotateZ(random()*3).translate(-1.45+d*Math.sin(a),.34-.62*d+.05*random(),2.62+d*Math.cos(a));
    out.push(tint(g,ware[Math.floor(random()*4)]));
  }
  out.push(tint(new T.ConeGeometry(1.15,2.2,14,3).translate(-1.45,-.785,2.62),[.20,.13,.085]));
  return out;
}
// Clay daub with chopped straw, renewed after every few firings: it cracks in
// the heat, flakes at the edges and carries the smoke that leaks from it.
function daubMaterial(){
  const m=new T.MeshStandardMaterial({name:'Kerameikos:workshop-daub',vertexColors:true,roughness:.94,side:T.DoubleSide});
  m.userData.keepShader=true;m.customProgramCacheKey=()=>'kiln-daub-2';
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKp;varying float vKs;').replace('#include <begin_vertex>',`#include <begin_vertex>
      vKp=position;vKs=fract(dot(instanceMatrix[3].xyz,vec3(.317,.0,.713)))*20.;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vKp;varying float vKs;
      float kh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float kn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 kq=vKp+vKs;float kR=length(vKp.xz),kPx=length(fwidth(vKp)),kDome=smoothstep(.90,.96,vKp.y)*(1.-smoothstep(1.98,2.06,kR));
      kDome=max(kDome,step(1.86,vKp.z)*step(abs(vKp.x),.70)*step(-.7,vKp.y)*step(vKp.y,1.33));
      float kA=kn(kq*1.3),kB=kn(kq*4.1),kC=kn(kq*17.),kF=1.-smoothstep(.004,.016,kPx);
      // Patches of new daub, pale, over older burnt red and grey.
      vec3 kT=mix(vec3(1.02,.86,.74),vec3(1.16,1.22,1.16),smoothstep(.42,.60,kA*.65+kB*.35));
      kT=mix(kT,vec3(.70,.60,.56),.75*smoothstep(.58,.72,kn(kq*1.9+7.)*.7+kC*.3));
      diffuseColor.rgb*=mix(vec3(.82+.36*kB),kT*(.80+.40*kC),kDome);
      // Smoke leaks round the vent and runs down with the rain.
      float kAng=atan(vKp.x,vKp.z),kRun=kn(vec3(kAng*5.+vKs,vKp.y*.6,3.));
      float kSoot=kDome*max(smoothstep(2.0,3.1,vKp.y+1.1*(kRun-.5)),.8*smoothstep(1.55,1.9,vKp.z)*smoothstep(.45,.75,vKp.y)*(1.-smoothstep(1.5,2.6,vKp.y+.7*(kRun-.5)))*(1.-smoothstep(.5,1.0,abs(vKp.x))));
      diffuseColor.rgb*=1.-.74*kSoot*(.7+.5*kB);
      // Cracks from the heat, wide at the foot of the dome.
      float kc1=abs(kn(kq*1.7+vec3(0.,vKs,0.))-.5+.05*(kC-.5)),kc2=abs(kn(kq*2.9+31.)-.5+.06*(kC-.5));
      float kCr=max(1.-smoothstep(.0015,.006+kPx*1.2,kc1),(1.-smoothstep(.001,.005+kPx*1.2,kc2))*step(.5,kA))*kDome*(1.-smoothstep(.02,.05,kPx));
      diffuseColor.rgb*=1.-.46*kCr*(.4+.6*kC);
      // Sun and rain bleach the red out of the clay.
      diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.35,.5,.15))*vec3(1.16,1.,.80),.42*kDome);
      // Straw in the clay.
      float kSt=kF*kDome*smoothstep(.80,.86,kn(kq*vec3(150.,28.,60.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.34,.17),.6*kSt);
      float kH=.010*kB+(1.-kDome)*(.030*kB+.016*kC)+.0045*kC-.003*kCr+.0016*kF*kn(kq*70.);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 hx=dFdx(-vViewPosition),hy=dFdy(-vViewPosition),r1=cross(hy,normal),r2=cross(normal,hx);float hd=dot(hx,r1);
      normal=normalize(abs(hd)*normal-sign(hd)*(dFdx(kH)*r1+dFdy(kH)*r2)*(1.-smoothstep(12.,34.,length(vViewPosition))));}`);
  };
  return m;
}

// Reuse the yard's stacked stone, clay vault and arched throat across
// the district. All three surfaces share one filtered draw call.
export function buildArtisanKilns(soil){
  const group=new T.Group();
  group.name='athens-artisan-kilns';
  const {footing,brick,soot}=kilnBody(1,true);
  const combine=parts=>mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
  const firebox=combine(brick);
  smokeClay(firebox,1);
  const color=new T.Color(),clay=new T.Color(0xbc704b),rgb=firebox.attributes.color;
  for(let i=0;i<rgb.count;i++){
    rgb.setXYZ(i,rgb.getX(i)*clay.r,rgb.getY(i)*clay.g,rgb.getZ(i)*clay.b);
  }
  for(const [i,stone] of footing.entries()){
    color.setHex(0xc8ad89).multiplyScalar(.85+.12*Math.sin(1.93*i));
    stain(stone,(x,y,z)=>{
      const light=(.46+.54*T.MathUtils.smoothstep(y,-.3,.62))*(.82+.18*Math.cos(4*x+2*z));
      return [color.r*light,color.g*light,color.b*light];
    });
  }
  const ash=combine(soot);
  stain(ash,()=>[.034,.022,.017]);
  const coals=[],random=mulberry32(119);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const r=.081+.043*random();
    const coal=new T.IcosahedronGeometry(r).scale(1,.59,1.26)
      .rotateY(random()).translate(.247*(j-1)+.05*(random()-.5),.153,1.69+.268*i+.07*random());
    const tone=.015+.05*random();
    stain(coal,()=>[tone,tone*.83,tone*.68]);
    coals.push(coal);
  }
  const material=declareFinish(daubMaterial(),{kind:'earth'});
  const mesh=new T.InstancedMesh(combine([firebox,ash,...footing,...coals,...firingGear()]),material,kilnPlots.length);
  mesh.name='neighborhoods:artisan-kilns';
  mesh.receiveShadow=true;
  mesh.userData.castShadow=false;
  mesh.userData.streetDetailMaxDist=165;
  const dummy=new T.Object3D();
  for(const [i,plot] of kilnPlots.entries()){
    const {x,z,k,rotY,c,s}=plot,t=Math.sin(.97*x+1.74*z);
    // Potters, wood and ash keep the ground bare, farthest before the stoke hole.
    tread(x,z,5*k);tread(x+4*k*s,z+4*k*c,4.2*k);
    dummy.position.set(x,kilnBase(plot,soil),z);
    dummy.rotation.y=rotY;
    dummy.scale.setScalar(k);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,color.setRGB(.94+.15*t,.93+.09*t,.92+.02*t));
  }
  filterStaticInstances(mesh,.14,false,165);
  group.add(mesh);
  return group;
}

function kiln(group,materials,seed,ground){
  const {stone,clay,wood,ash,embers}=materials;
  const {footing,brick,soot}=kilnBody(seed),fuel=[],cuts=[],glow=[];
  // A bed of irregular charcoal with small pockets of visible heat. Keep
  // a clear sight line through the stoking passage above the coals.
  const random=mulberry32(seed+406);
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const x=(j-2)*.152+.038*(random()-.5),z=1.51+i*.209+.06*random();
    const hot=!kilns[seed].uncovered&&i<6&&random()<.38;
    const r=.068+.042*random();
    (hot?glow:soot).push(new T.DodecahedronGeometry(r,0)
      .scale(1.07,hot?.44:.71,1.41).rotateY(.73*random()).translate(x,.136,z));
  }
  // The foot of the outer channel meets the grade at the mouth.
  const rise=ground(0,3.4);
  for(const part of [...brick,...soot,...glow]){
    // The supports sit behind the graded passage. Keep the analytic
    // normals where the cylindrical sides wrap around.
    if(part.type==='CylinderGeometry')continue;
    const p=part.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=Math.max(0,Math.min(1,(p.getZ(i)-1.9)/1.5));
      if(p.getY(i)<1.55)p.setY(i,p.getY(i)+rise*t);
    }
    // Grading moves the front of the dome. Preserve the seam where the
    // complete revolution meets, leaving the open throat unconnected.
    if(part.type==='LatheGeometry'&&part.parameters.phiLength===2*Math.PI)
      finishTurned(part,part.parameters.points);
    else part.computeVertexNormals();
  }
  // Splinters and cold charcoal swept out onto the apron, conforming to
  // its local gradient. Concentrate loose pieces on the two sides.
  for(let j=0;j<73;j++){
    const t=random()**1.8;
    const x=(random()<.46?-1:1)*(.15+random()*(.32+t*.67));
    const z=3.46+2.13*t,r=(.014+.04*random())*(1-.56*t);
    soot.push(new T.IcosahedronGeometry(r,0).scale(.86,.55,1.56)
      .rotateY(random()*Math.PI).translate(x,ground(x,z)+.008,z));
  }
  batch(group,'kiln-footing',footing,stone);
  smokeClay(batch(group,'kiln-brick',brick,clay).geometry,seed);
  batch(group,'charcoal',soot,ash);
  if(glow.length)batch(group,'embers',glow,embers,false);
  // Two sleepers bear on the yard. Shorten the inner ends of the
  // billets to follow the outside of the round firing chamber.
  const sleepers=[1.69,2.44],left=1.55,right=2.839;
  const bed=sleepers.flatMap(z=>[left,right].flatMap(x=>[ground(x,z-.08),ground(x,z+.08)]));
  const top=Math.max(...bed)+.052,low=Math.min(...bed)-.06;
  for(const z of sleepers)fuel.push(box(right-left,top-low,.16,(right+left)/2,(top+low)/2,z));

  // Each successive piece rests in the hollow between two others.
  // Intersect their support circles with a small allowance for bark.
  function settle(a,b,r){
    const dx=b.x-a.x,dy=b.y-a.y,span=Math.hypot(dx,dy);
    const l=a.r+r-.0034,q=b.r+r-.0034;
    const run=(l*l-q*q+span*span)/(2*span);
    const rise=Math.sqrt(l*l-run*run);
    return {x:a.x+(dx*run-dy*rise)/span,y:a.y+(dy*run+dx*rise)/span,r};
  }
  let lower=[];
  for(let row=0;row<4;row++){
    const stack=[];
    for(let j=0;j<6-row;j++){
      const n=j*7+row*13+seed,r=.100+.004*Math.sin(n);
      const log=row?settle(lower[j],lower[j+1],r):{x:2.195+(j-2.5)*.212,y:top+r,r};
      const {x,y}=log;
      stack.push(log);
      const back=Math.max(1.276+.075*Math.cos(7*n),Math.sqrt(Math.max(0,2.205**2-(x-r)**2)));
      const front=2.67+.078*Math.sin(n*.61);
      fuel.push(new T.CylinderGeometry(r,r,front-back,18,1,true)
        .rotateX(Math.PI/2).translate(x,y,(back+front)*.5));
      // The first vertex of a rotated cylinder points down. Start
      // the cut on exactly the same line so no sky shows at the edge.
      for(const sign of [-1,1]){
        const split=(n+sign+18)%18;
        const end=new T.CircleGeometry(r*.82,18,-Math.PI/2);
        const bark=new T.RingGeometry(r*.82,r,18,1,-Math.PI/2);
        for(const face of [end,bark]){
          stain(face,(u,v)=>{
            const radial=Math.hypot(u,v)/r;
            const k=Math.round((Math.atan2(v,u)+Math.PI/2)*9/Math.PI+18)%18;
            const splitLine=k===split&&radial>.4;
            const f=splitLine ? .30 : radial>.90 ? .39+.08*Math.sin(k+n) : .92+.085*Math.cos(n*4+k);
            return [f,f*.96,f*.88];
          });
          cuts.push(face.rotateY(sign>0?0:Math.PI).translate(x,y,sign>0?front:back));
        }
      }
    }
    lower=stack;
  }
  batch(group,'fuel-timber',fuel,wood);
  const grain=materials.endgrain.clone();
  grain.vertexColors=true;
  batch(group,'fuel-ends',cuts,grain);
}

export function buildPottersYard(heightAt,materials){
  const group=new T.Group();
  group.name='kerameikos-firing-yard';
  const y0=heightAt(yard.x,yard.z);
  group.position.set(yard.x,y0,yard.z);
  group.rotation.y=yard.rotY;
  const floor=(x,z)=>heightAt(...yardPoint(x,z))-y0+.105;
  // Concentrate samples below the boards, stool and wheel. The pale
  // areas of open clay and distant corners need far fewer vertices.
  function divisions(bands){
    const points=[];
    let x=bands[0];
    for(const [end,count] of bands.slice(1)){
      for(let i=0;i<count;i++)points.push(x+(end-x)*i/count);
      x=end;
    }
    return [...points,x];
  }
  const us=divisions([-15,[-7,25],[-3.5,31],[3,33],[15,41]]);
  const vs=divisions([-8.2,[-2.5,19],[0,24],[3.5,22],[8.2,13]]);
  const apron=new T.PlaneGeometry(30,16.4,us.length-1,vs.length-1).rotateX(-Math.PI/2);
  const pos=apron.attributes.position;
  const uv=apron.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const u=us[i%us.length],v=vs[Math.floor(i/us.length)];
    pos.setXYZ(i,u,floor(u,v),v);
    uv.setXY(i,u/30+.5,.5-v/16.4);
  }
  apron.computeVertexNormals();
  yardWear(apron);
  const earth=materials.earth.clone();
  earth.vertexColors=true;
  standable(batch(group,'earth-apron',[apron],earth,false));
  const blocks=[];
  // Lay the coping along the actual fall instead of stepping it up
  // by a full slab at each joint. Both courses have a recessed core
  // behind the seams, so the gaps cannot open onto the sky.
  function laid(w,d,x,z,lo,hi){
    const slab=box(w,hi-lo,d,x,(lo+hi)/2,z);
    const p=slab.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+floor(p.getX(i),p.getZ(i)));
    slab.computeVertexNormals();
    blocks.push(slab);
  }
  for(const [x,z,w,d] of walls){
    const run=w>d?w:d,n=Math.ceil(run/1.4),step=run/n;
    for(let j=0;j<n;j++){
      const u=x+(w>d?(j+.5)*step-run/2:0),v=z+(w>d?0:(j+.5)*step-run/2);
      laid(w>d?step-.006:w,w>d?d:step-.006,u,v,-.35,1);
      laid(w>d?step-.007:w+.08,w>d?d+.08:step-.007,u,v,.999,1.104);
      if(j>0){
        const a=w>d?u-step/2:u,b=w>d?v:v-step/2;
        laid(w>d?.064:w-.035,w>d?d-.035:.064,a,b,-.18,1.091);
      }
    }
  }
  for(const x of [-15,15])for(const z of [-7.9,7.9])laid(.562,.119,x,z,-.18,1.091);
  const [tx,tz,tw,td]=tank,h=floor(tx,tz);
  for(const sign of [-1,1]){
    blocks.push(box(tw,1.08,.25,tx,h+.08,tz+sign*(td-.25)/2));
    blocks.push(box(.25,1.08,td-.5,tx+sign*(tw-.25)/2,h+.08,tz));
  }
  batch(group,'yard-wall',blocks,materials.stone);
  batch(group,'settling-water',[box(tw-.48,.05,td-.48,tx,h+.48,tz)],materials.water,false);
  const {timber,ware}=dryingYard(floor);
  batch(group,'rack-timber',[timber],materials.wood);
  const pieces=batch(group,'drying-ware',[mergeGeometries(ware)],new T.MeshStandardMaterial({
    name:'Kerameikos:thrown-clay',roughness:.84,vertexColors:true}));
  pieces.userData.streetDetailMaxDist=62;
  const clay=declareFinish(new T.MeshStandardMaterial({name:'Kerameikos:pottery-daub',
    color:0xb96943,vertexColors:true,roughness:.91}),{kind:'pottery'});
  const embers=materials.embers.clone();
  embers.color.setHex(0x511809);
  for(const [i,{u,v,angle,scale:k}] of kilns.entries()){
    const kg=new T.Group(),h=floor(u,v);
    kg.name='kerameikos-kiln-'+i;
    kg.position.set(u,h,v);kg.rotation.y=angle;kg.scale.setScalar(k);
    group.add(kg);
    const localGround=(x,z)=>(floor(u+k*(x*Math.cos(angle)+z*Math.sin(angle)),v+k*(z*Math.cos(angle)-x*Math.sin(angle)))-h)/k;
    kiln(kg,{clay,embers,stone:materials.stone,wood:materials.wood,
      endgrain:materials.endgrain,ash:materials.ash},i,localGround);
    // A covered kiln is being fired: flames in the stoking tunnel, smoke at the vent.
    if(!kilns[i].uncovered)kg.add(fires([['oven',{y:.14,z:2.45,bowl:.26,height:.42}],['flue',{y:3.75,bowl:.30}]],kg.name+':fire'));
  }
  return group;
}
