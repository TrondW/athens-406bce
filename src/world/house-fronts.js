// Dresses the walls near the camera: goods standing at the foot, gear hung on
// pegs, and the wear of a lime-washed mudbrick house. It reads the drawn walls
// themselves, so nothing covers a door or window and nothing floats.
// The kinds of object are listed in house-front-kit.js. Placement is invented.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {standing,hung,frontModel,kit,palette} from './house-front-kit.js';
import {streetRhythm} from './street-rhythm.js';
import {declareRole,roleOf} from '../core/roles.js';
import {finishOf} from '../materials/finish.js';

const CELL=1,soft=new Set(['leaf','bark','plume','smoke','flame','ember','bird','dust','rain','shadow']),
  dressed=new Set(['stone','marble','polished','paving']);
// Public porches are fitted with seats, and nothing else is put in them.
const porches=[[-405,-502,-384,-462]],inPorch=(x,z)=>porches.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]);
const trades=['any','farm','weaver','potter','leather','smith','wood','builder','baker','wine','fuller','fisher'];
const tall=new Set(['ladder','loom','potterRack','nets','tools','wheel','marbleWork','pithos']);

// Triangles a person could touch or lean on, in a grid that rays can walk.
// A yard reads some hundred thousand of them, so they lie in flat lists that
// grow, and that the next yard takes over when this one is laid out.
const spare=[];
const lists=()=>spare.pop()??{P:new Float64Array(9*4096),kind:new Uint8Array(4096),id:new Int32Array(16384),after:new Int32Array(16384),head:new Int32Array(8192),tail:new Int32Array(8192)};
const wider=a=>{const b=new a.constructor(2*a.length);b.set(a);return b};
function soup(lo,hi,near,heightAt){
  const W=Math.ceil((hi[0]-lo[0])/CELL)+1,H=Math.ceil((hi[1]-lo[1])/CELL)+1,cells=new Map(),kept=lists();
  let {P,kind,id:ids,after,head,tail}=kept,count=0,links=0;
  function add(g,m,k,civic=false,from=0,to=Infinity){
    const pos=g.attributes.position,ix=g.index?.array,n=Math.min(to,ix?ix.length:pos.count);
    const flat=pos.getX===T.BufferAttribute.prototype.getX&&!pos.normalized&&pos.itemSize===3?pos.array:null,e=m.elements;
    const e0=e[0],e1=e[1],e2=e[2],e3=e[3],e4=e[4],e5=e[5],e6=e[6],e7=e[7],e8=e[8],e9=e[9],e10=e[10],e11=e[11],e12=e[12],e13=e[13],e14=e[14],e15=e[15];
    for(let i=from;i<n;i+=3){
      if(9*(count+1)>P.length){P=wider(P);kind=wider(kind)}
      const o=9*count;
      for(let j=0;j<3;j++){
        const q=ix?ix[i+j]:i+j,x=flat?flat[3*q]:pos.getX(q),y=flat?flat[3*q+1]:pos.getY(q),z=flat?flat[3*q+2]:pos.getZ(q),w=1/(e3*x+e7*y+e11*z+e15);
        P[o+3*j]=(e0*x+e4*y+e8*z+e12)*w;P[o+3*j+1]=(e1*x+e5*y+e9*z+e13)*w;P[o+3*j+2]=(e2*x+e6*y+e10*z+e14)*w;
      }
      const ay=P[o+1],by=P[o+4],cy=P[o+7],x0=Math.min(P[o],P[o+3],P[o+6]),x1=Math.max(P[o],P[o+3],P[o+6]),z0=Math.min(P[o+2],P[o+5],P[o+8]),z1=Math.max(P[o+2],P[o+5],P[o+8]);
      if(x1<lo[0]||x0>hi[0]||z1<lo[1]||z0>hi[1])continue;
      const cx=(x0+x1)/2,cz=(z0+z1)/2;
      if(x1-x0<8&&z1-z0<8&&!near(cx,cz,1))continue;
      const y=heightAt(cx,cz);
      if(Math.max(ay,by,cy)<y+.12||Math.min(ay,by,cy)>y+14)continue;
      const id=count++;kind[id]=civic&&inPorch(cx,cz)?2:k;
      // Every ray is level, so the cells are also cut into half-metre layers.
      const l0=Math.floor(2*Math.max(y-1,Math.min(ay,by,cy))),l1=Math.floor(2*Math.min(y+15,Math.max(ay,by,cy)));
      for(let u=Math.max(0,Math.floor((x0-lo[0])/CELL));u<=Math.min(W-1,Math.floor((x1-lo[0])/CELL));u++)
        for(let w=Math.max(0,Math.floor((z0-lo[1])/CELL));w<=Math.min(H-1,Math.floor((z1-lo[1])/CELL));w++)for(let l=l0;l<=l1;l++){
          const key=u+w*W+l*W*H;let q=cells.get(key);
          if(links===ids.length){ids=wider(ids);after=wider(after)}
          ids[links]=id;after[links]=-1;
          if(q===undefined){
            cells.set(key,q=cells.size);if(q===head.length){head=wider(head);tail=wider(tail)}
            head[q]=links;
          }else after[tail[q]]=links;
          tail[q]=links++;
        }
    }
  }
  // Level ray through the grid. Returns the first hit and what it met.
  function ray(x,y,z,dx,dz,far){
    let best=far,met=-1,back=false,last=NaN;const layer=Math.floor(2*y)*W*H;
    for(let t=0;t<=best+CELL;t+=CELL*.45){
      const key=Math.floor((x+dx*Math.min(t,far)-lo[0])/CELL)+Math.floor((z+dz*Math.min(t,far)-lo[1])/CELL)*W+layer;
      if(key===last)continue;last=key;
      const cell=cells.get(key);if(cell===undefined)continue;
      for(let q=head[cell];q>=0;q=after[q]){
        const id=ids[q],i=id*9,ax=P[i],ay=P[i+1],az=P[i+2],e1x=P[i+3]-ax,e1y=P[i+4]-ay,e1z=P[i+5]-az,e2x=P[i+6]-ax,e2y=P[i+7]-ay,e2z=P[i+8]-az;
        const px=-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y,det=e1x*px+e1y*py+e1z*pz;
        if(Math.abs(det)<1e-9)continue;
        const tx=x-ax,ty=y-ay,tz=z-az,u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;
        const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,w=(dx*qx+dz*qz)/det;if(w<0||u+w>1)continue;
        const t2=(e2x*qx+e2y*qy+e2z*qz)/det;
        if(t2>.001&&(t2<best-1e-4||t2<best+1e-4&&back&&det>0)){best=t2;met=kind[id];back=det<0}
      }
    }
    return {t:best,kind:met,back};
  }
  return {get P(){return P},kind:{get length(){return count},at:i=>kind[i]},ray,add,
    /** Hands the lists to the next yard. Nothing of this one may be read after. */
    done(){spare.push({P,kind,id:ids,after,head,tail});P=kind=ids=after=head=tail=null;cells.clear()}};
}
// What a drawn mesh is to a person beside it, or null for what does not count.
// 1 plaster · 2 stone wall · 3 door, window or timber · 0 anything else.
function sort(o){
  const g=o.geometry;
  // The plain boxes that stand for far houses fill in their porches. Skip them.
  if(!o.isMesh||!g?.attributes.position||o.isSkinnedMesh||o.isBatchedMesh||o.userData.isNeighborhoodLod)return null;
  const m=Array.isArray(o.material)?o.material[0]:o.material,r=roleOf(o),f=finishOf(m,o);
  if(r.front==='none'||r.whole||r.moves||r.ground||r.water||r.cull==='counter'||r.cull==='stock'||f.water||soft.has(f.kind)||m.transparent&&m.opacity<.5)return null;
  let k=0;
  if(r.front==='opening')k=3;
  else if(r.front!=='solid'&&r.cull!=='furniture'&&r.cull!=='roadside'){
    if(f.kind==='plaster')k=f.variant==='fresco'?0:1;
    else if(f.kind==='rubble'||f.kind==='wallStone'||f.walling||f.variant==='ashlar')k=2;
    else if(f.kind==='wood'||f.kind==='recess')k=3;
  }
  if(!g.boundingSphere)g.computeBoundingSphere();
  return {k,civic:!k&&dressed.has(f.kind)};
}
function gather(root,path,reach,heightAt){
  const lo=[1e9,1e9],hi=[-1e9,-1e9];
  for(const [x,z] of path){lo[0]=Math.min(lo[0],x-reach);lo[1]=Math.min(lo[1],z-reach);hi[0]=Math.max(hi[0],x+reach);hi[1]=Math.max(hi[1],z+reach)}
  const near=(x,z,r)=>x+r>lo[0]&&x-r<hi[0]&&z+r>lo[1]&&z-r<hi[1]&&path.some(([a,b])=>Math.hypot(a-x,b-z)<reach+r);
  const all=soup(lo,hi,near,heightAt),M=new T.Matrix4(),s=new T.Sphere();
  // The engine moves its origin on long walks. Measure from the city's own.
  root.updateMatrixWorld(true);const home=root.matrixWorld.clone().invert(),R=new T.Matrix4();
  root.traverseVisible(o=>{
    const f=sort(o);if(!f)return;
    const g=o.geometry;R.multiplyMatrices(home,o.matrixWorld);
    if(o.isInstancedMesh){
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);M.premultiply(R);s.copy(g.boundingSphere).applyMatrix4(M);if(near(s.center.x,s.center.z,s.radius))all.add(g,M,f.k,f.civic)}
    }else{s.copy(g.boundingSphere).applyMatrix4(R);if(near(s.center.x,s.center.z,s.radius))all.add(g,R,f.k,f.civic)}
  });
  return all;
}

// Group the wall triangles by plane: outward normal, offset and extent.
function* planes({P,kind}){
  const found=new Map();
  for(let id=0;id<kind.length;id++){
    if((id&2047)===2047)yield;
    const sort=kind.at(id);if(sort!==1&&sort!==2)continue;
    const i=id*9,ux=P[i+3]-P[i],uy=P[i+4]-P[i+1],uz=P[i+5]-P[i+2],vx=P[i+6]-P[i],vy=P[i+7]-P[i+1],vz=P[i+8]-P[i+2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);
    if(l<.08||Math.abs(ny/l)>.14)continue;
    const h=Math.hypot(nx,nz);nx/=h;nz/=h;
    const a=Math.round(Math.atan2(nz,nx)*40),d=nx*P[i]+nz*P[i+2],cu=(-nz*(P[i]+P[i+3]+P[i+6])+nx*(P[i+2]+P[i+5]+P[i+8]))/3;
    const key=a+','+Math.round(d/.12)+','+Math.round(cu/24);
    let f=found.get(key);if(!f)found.set(key,f={nx:0,nz:0,d:0,area:0,u0:1e9,u1:-1e9,y1:-1e9,kind:sort});
    f.nx+=nx*l;f.nz+=nz*l;f.area+=l;f.d+=d*l;
    for(let j=0;j<3;j++){const u=-nz*P[i+j*3]+nx*P[i+j*3+2];f.u0=Math.min(f.u0,u);f.u1=Math.max(f.u1,u);f.y1=Math.max(f.y1,P[i+j*3+1])}
  }
  return [...found.values()].filter(f=>f.area>2.4&&f.u1-f.u0>.7).map(f=>{const h=Math.hypot(f.nx,f.nz);return {...f,nx:f.nx/h,nz:f.nz/h,d:f.d/f.area}}).sort((a,b)=>b.area-a.area);
}

const noise=/* glsl */`
  float hf1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float hfn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hf1(i),hf1(i+vec2(1,0)),f.x),mix(hf1(i+vec2(0,1)),hf1(i+vec2(1,1)),f.x),f.y);}
  float hff(vec2 p){return .5*hfn(p)+.27*hfn(2.1*p+7.3)+.15*hfn(4.3*p+1.7)+.08*hfn(9.1*p);}`;

// Painted goods. Grain, grime and a rubbed edge keep them from looking moulded.
export function goodsMaterial(fade=0){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});m.name='front-goods';m.userData.keepShader=true;
  m.customProgramCacheKey=()=>'front-goods-2/'+fade;
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHf,vHn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHf=position;vHn=normal;\n#if defined(USE_BATCHING)\nvHf+=fract(batchingMatrix[3].xyz*.37)*4.;\n#elif defined(USE_INSTANCING)\nvHf+=fract(instanceMatrix[3].xyz*.37)*4.;\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHf,vHn;'+noise)
      .replace('#include <color_fragment>',`#include <color_fragment>
${fade?`if(smoothstep(${(fade-8).toFixed(1)},${fade.toFixed(1)},length(vViewPosition))>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;`:''}
      vec3 hw=abs(normalize(vHn));vec2 hq=hw.y>.6?vHf.xz:hw.x>hw.z?vHf.zy:vHf.xy;
      float hb=hff(hq*7.),hg=hff(hq*vec2(38.,46.)),hs=hff(hq*vec2(9.,90.));
      float hfar=1.-smoothstep(5.,16.,length(vViewPosition));
      diffuseColor.rgb*=.74+.52*hb;diffuseColor.rgb*=1.+hfar*(.42*(hg-.5)+.24*(hs-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.155),.28*smoothstep(.50,.74,hb));`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.26*(hb-.5)+.2*(hg-.5),.42,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float hh=(.0016*hg+.0011*hs)*hfar;vec3 hx=dFdx(-vViewPosition),hy=dFdy(-vViewPosition),r1=cross(hy,normal),r2=cross(normal,hx);float hd=dot(hx,r1);
      normal=normalize(abs(hd)*normal-sign(hd)*(dFdx(hh)*r1+dFdy(hh)*r2));}`);
  };
  return m;
}

// Marks on the plaster, each a flat card a few millimetres off the wall.
// 0 plaster lost over mudbrick · 1 rain streak · 2 damp and splashed mud at
// the foot · 3 putlog hole · 4 hairline crack · 7 hands and
// shoulders beside a door. Houses were limed again every year or two: marks are few and faint.
export function wearMaterial(fade=0){
  const m=new T.MeshStandardMaterial({roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});m.name='front-wear';m.userData.keepShader=true;const night=m.userData.night={value:0};
  m.customProgramCacheKey=()=>'front-wear-8/'+fade;
  m.onBeforeCompile=s=>{
    s.uniforms.hNight=night;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float mark;varying vec2 vHm,vHs;varying float vHk,vHr;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvHs=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vHm=position.xy*vHs;vHk=mark;vHr=fract(dot(instanceMatrix[3].xyz,vec3(.731,.317,.539)))*37.;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vHm,vHs;varying float vHk,vHr;uniform float hNight;'+noise)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 hGlow=vec3(0.);vec2 e=vHm/(.5*vHs),q=vHm+vHr;float hh=0.,n=hff(q*3.1),fine=hff(q*24.);
      if(vHk<.5){
        // Broken outline. A shadow under the upper lip sets the bricks back.
        float d=1.-pow(dot(e*e,e*e),.25)+1.05*(n-.5)+.20*(hff(q*11.)-.5),a=smoothstep(.10,.125,d);
        float above=1.-pow(dot((e+vec2(-.018,.036)/vHs*2.)*(e+vec2(-.018,.036)/vHs*2.),(e+vec2(-.018,.036)/vHs*2.)*(e+vec2(-.018,.036)/vHs*2.)),.25)+1.05*(hff((q+vec2(-.018,.036))*3.1)-.5);
        vec2 wob=vec2(.018*(hff(q*5.)-.5),.020*(hff(q*vec2(2.3,3.1)+4.)-.5));vec2 b=(q+wob)/vec2(.46,.098);b.x+=.5*mod(floor(b.y),2.)+.06*sin(floor(b.y)*3.);vec2 id=floor(b),f=abs(fract(b)-.5)*vec2(.46,.098);
        float joint=smoothstep(.034,.047,f.y+.013*(fine-.5))+smoothstep(.208,.2255,f.x+.018*(fine-.5));joint=min(joint,1.);
        float tone=hf1(id+floor(vHr));
        vec3 c=mix(vec3(.300,.205,.120),vec3(.445,.330,.205),tone);c*=.76+.5*fine;
        c=mix(c,vec3(.53,.43,.28),.8*smoothstep(.62,.70,hff(q*vec2(70.,150.))));
        c=mix(c,vec3(.255,.186,.118),.55*joint);c=mix(c,vec3(.375,.272,.168),.45*smoothstep(.42,.66,hff(q*2.2+9.)));
        c*=mix(.40,1.,smoothstep(.07,.21,above));
        float rim=smoothstep(.02,.055,d)*(1.-smoothstep(.10,.125,d));
        diffuseColor=vec4(mix(vec3(.60,.52,.40),c,a),max(a,.62*rim));
        hh=-.007*joint*a+.004*fine*a+.006*(1.-a);
      }else if(vHk<1.5){
        // Dust that rain has washed from the edge: a wide, faint film under it, and in the film a few runs.
        // Each wanders a little, ends at its own height and thins out before it ends.
        float t=.5-.5*e.y,side=smoothstep(1.,.30,abs(e.x)+.30*(n-.5)),film=hff(vec2(q.x*2.3,q.y*.8))*(1.-smoothstep(.05,.62,t+.30*(n-.5)));
        float x=q.x+.075*(hff(vec2(q.y*1.3,q.x*1.1))-.5)+.018*(hff(vec2(q.y*7.,q.x*2.))-.5),runs=0.;
        for(int i=0;i<2;i++){float k=float(i),wide=mix(.23,.105,k),c=x/wide+.37*k,id=floor(c)+19.*k,own=hf1(vec2(id,3.+k)),ends=mix(.30,1.,hf1(vec2(id,8.)));
          float half_=mix(.30,.12,hf1(vec2(id,5.)))*mix(1.,.42,smoothstep(0.,ends,t)),off=abs(fract(c)-.5-.20*(hf1(vec2(id,9.))-.5));
          runs+=step(.42+.10*k,own)*(1.-smoothstep(half_*.25,half_*1.35,off))*(1.-smoothstep(.35*ends,ends,t))*mix(.75,.5,k);}
        float a=side*smoothstep(0.,.05,t)*(.30*film+.62*min(1.,runs)*(.72+.55*(fine-.5)));
        diffuseColor=vec4(vec3(.25,.205,.15),.27*a);
      }else if(vHk<2.5){
        // Rising damp keeps nearly one height along a wall; its salt is a faint, broken rim, no cloud on the paint.
        float t=.5+.5*e.y,edge=t+.17*(n-.5)+.10*(fine-.5),a=1.-smoothstep(.16,.78,edge);a*=smoothstep(1.,.55,abs(e.x));
        float tide=smoothstep(.44,.53,edge)*(1.-smoothstep(.55,.66,edge));
        float fleck=smoothstep(.70,.74,hff(q*17.))*(1.-smoothstep(.35,.95,t));
        diffuseColor=vec4(mix(vec3(.235,.170,.105),vec3(.63,.58,.48),.40*tide*fine),clamp(.30*a+.03*tide*fine+.16*fleck,0.,.42)*smoothstep(1.,.55,abs(e.x)));
      }else if(vHk<3.5){
        float d=max(abs(e.x),abs(e.y))+.16*(fine-.5);float a=1.-smoothstep(.74,.80,d);
        diffuseColor=vec4(mix(vec3(.030,.022,.016),vec3(.36,.28,.19),smoothstep(-.1,-.62,e.y)),max(a,.5*(1.-smoothstep(.80,.98,d))));
      }else if(vHk>6.5){
        // Rubbed and handled plaster beside a door, with the prints of a few palms.
        float soft=exp(-dot(e,e)*2.2)*smoothstep(1.,.62,max(abs(e.x),abs(e.y))),palm=0.;
        for(int i=0;i<3;i++){float k=float(i);vec2 c=(vec2(hf1(vec2(k+3.,floor(vHr*7.))),hf1(vec2(k+11.,floor(vHr*5.))))-.5)*vHs*vec2(.52,.58),l=vHm-c;
          float t=.9*(hf1(vec2(k+5.,floor(vHr*3.)))-.5);l=mat2(cos(t),sin(t),-sin(t),cos(t))*l;float g=clamp(floor(l.x/.021+2.),0.,3.)-1.5;
          palm=max(palm,max(1.-smoothstep(.55,1.,length(l/vec2(.040,.044))),1.-smoothstep(.45,1.,length((l-vec2(g*.021,.083-.006*g*g))/vec2(.0088,.036)))));}
        diffuseColor=vec4(vec3(.30,.225,.150),clamp(.24*soft*(.45+1.1*n)+.20*palm*(.4+.9*fine),0.,.36));
      }else if(vHk>5.5){
        // Lamplight lying on the ground, strongest at the foot of the wall. It brightens the paving that is
        // there: an opacity below nought multiplies the picture by more than one and adds a breath of the
        // flame. Light painted over the stones outshone them by night as a flat disc with an edge.
        vec2 l=e-vec2(0.,.55);float a=exp(-dot(l,l)*2.6)*pow(max(0.,1.-dot(e,e)),2.);
        diffuseColor=vec4(0.,0.,0.,-1.7*a*smoothstep(.35,.9,hNight));hGlow=-vec3(.0190,.0088,.0026);
      }else if(vHk>4.5){
        // A lit lamp by night: the wick, and its light on the plaster round it.
        vec2 l=vHm-vec2(0.,-.035);float d=length(l*vec2(1.,.86)),lit=smoothstep(.35,.9,hNight);
        float flame=1.-smoothstep(.55,1.,length((l-vec2(0.,.012))/vec2(.011,.030)));
        float pool=exp(-d*d*5.5)*smoothstep(1.,.35,length(e));
        diffuseColor=vec4(0.,0.,0.,lit*max(flame,.42*pool));
        hGlow=mix(vec3(.20,.082,.021)*(.35+.65*pool),vec3(1.5,.80,.27),flame);
      }else{
        // Settling opens a wall from the eaves or a corner downwards: a jagged
        // line that leans, forks once and closes to a hair.
        float lean=(fract(vHr*.731)-.5)*1.3,down=.5-.5*e.y,at=q.y,fork=.35+.4*fract(vHr*1.37);
        float walk=vHs.x*(lean*(down-.5)*.7+.55*(hff(vec2(at*1.7,vHr))-.5))+.16*(hff(vec2(at*6.3,vHr+3.))-.5)+.030*(hff(vec2(at*34.,vHr))-.5);
        float x=vHm.x-walk,thick=(.0012+.0042*hff(vec2(at*7.,vHr)))*(1.-.8*down),soft_=max(.0010,1.1*fwidth(vHm.x));
        float a=(1.-smoothstep(thick,thick+soft_,abs(x)))*(1.-smoothstep(.72,.98,down));
        float y2=max(0.,down-fork)*vHs.y,x2=x+sign(lean)*(.62*y2+.05*(hff(vec2(at*9.,vHr+7.))-.5)*step(.001,y2));
        a=max(a,step(fork,down)*(1.-smoothstep(thick*.7,thick*.7+soft_,abs(x2)))*(1.-smoothstep(fork+.12,fork+.34,down)));
        diffuseColor=vec4(vec3(.235,.185,.130),.62*a);
      }
      ${fade?`diffuseColor.a*=1.-smoothstep(${(fade-14).toFixed(1)},${fade.toFixed(1)},length(vViewPosition));`:''}
      if(abs(diffuseColor.a)<.004||vHk<5.5&&diffuseColor.a<.02)discard;`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hGlow;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 hx=dFdx(-vViewPosition),hy=dFdy(-vViewPosition),r1=cross(hy,normal),r2=cross(normal,hx);float hd=dot(hx,r1);
      normal=normalize(abs(hd)*normal-sign(hd)*(dFdx(hh)*r1+dFdy(hh)*r2)*(1.-smoothstep(6.,22.,length(vViewPosition))));}`);
  };
  return m;
}

// Fittings that belong to the building.
const fittings={
  // Terracotta downpipe, one socketed length per unit.
  pipe(k){k.turn([[.052,0],[.058,.02],[.052,.50],[.072,.52],[.074,.60],[.060,.60]],palette.clay,[0,0,.085],[],12);k.box(.17,.022,.02,palette.iron,[0,.46,.03])},
  joist(k){k.box(.115,.125,.34,palette.wood,[0,0,.13]);k.box(.122,.006,.35,palette.bark,[0,.066,.13]);k.rod([0,-.005,.29],[0,-.005,.312],.018,palette.pale,6)},
  // Stones, sherds and trodden plaster along the foot of a wall. One metre.
  footing(k){
    for(let i=0;i<64;i++){const z=.02+.62*k.rng.random()**2.0,s=k.rng.range(.006,.030)*(1-z),c=[palette.stone.map(v=>v*.62),palette.earth.map(v=>v*1.3),palette.stone.map(v=>v*.8),palette.clay.map(v=>v*.7),palette.earth][k.rng.int(0,4)];k.ball(s,c,[k.rng.range(-.52,.52),s*.25,z],[1.25,.62,.95],[0,i,k.rng.range(-.3,.3)],0)}
    for(let i=0;i<26;i++)k.box(k.rng.range(.03,.10),.0025,.005,palette.straw,[k.rng.range(-.5,.5),.006,k.rng.range(.03,.45)],[0,i*5,0]);
  },
  // The same in the live city, where there are many: a handful of pieces.
  litter(k){
    for(let i=0;i<13;i++){const s=k.rng.range(.010,.030),c=[palette.stone.map(v=>v*.62),palette.earth.map(v=>v*1.3),palette.clay.map(v=>v*.7)][i%3];k.add(new T.IcosahedronGeometry(s,0),c,[k.rng.range(-.5,.5),s*.25,.03+.42*k.rng.random()**2],[i,i*2,0],[1.25,.62,.95])}
    for(let i=0;i<9;i++)k.box(k.rng.range(.04,.12),.0025,.005,palette.straw,[k.rng.range(-.5,.5),.006,k.rng.range(.03,.45)],[0,i*5,0]);
  },
  // Flat stones let into the ground before a door or a bench.
  flags(k){for(let i=0;i<5;i++)k.add(new T.CylinderGeometry(.21,.225,.05,7),palette.stone,[-.44+.22*i,.0,.30+.12*(i%2)],[0,i*1.7,0],[1.05,1,k.rng.range(.72,1.0)],.1)},
};

// One of a few versions of a thing, shared between houses.
export function modelBook(){
  const models=new Map();
  return (name,seed)=>{const key=name+seed;if(!models.has(key)){
    if(fittings[name]){const k=kit('fitting/'+name+seed);fittings[name](k);models.set(key,k.done())}
    else models.set(key,frontModel(standing[name]?standing:hung,name,seed))}
    return models.get(key)};
}

// Lay out goods, hung things and wear on the clear walls of one soup.
// `inside` says which ground this call answers for. It yields between short
// pieces of work, so the walk can spread one yard over many frames.
export function* layout({P,kind,ray},{path=[],agents=[],inside,walkableHeightAt,earth=null,taken=[],used=[],live=false,put,marks,home,dug,open,doors=[]}){
    const faces=yield* planes({P,kind}),stats={faces:faces.length,free:0,goods:0,hung:0,marks:0,spots:[]};
    yield;
    const M=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(0,1,0),Z=new T.Vector3();
    const place=(name,seed,x,y,z,f,s=1)=>{const key=name+'|'+seed;let l=put.get(key);if(!l)put.set(key,l=[]);
      M.makeBasis(X.set(f.nz,0,-f.nx),Y,Z.set(f.nx,0,f.nz)).scale(new T.Vector3(s,s,s)).setPosition(x,y,z);l.push(M.clone())};
    const mark=(kind,x,y,z,f,w,h)=>{
      // Yard walls bow by a few centimetres. Lift the card clear of the bulge.
      if(live&&kind!==5){let out=0;for(const [i,j] of [[-.42,0],[0,0],[.42,0],[0,.35],[0,-.35]]){
        const px=x+f.nz*w*i,pz=z-f.nx*w*i,r=.9-ray(px+f.nx*.9,y+h*j,pz+f.nz*.9,-f.nx,-f.nz,1.3).t;if(r>out&&r<.045)out=r}
        x+=f.nx*out;z+=f.nz*out}
      M.makeBasis(X.set(f.nz,0,-f.nx),Y,Z.set(f.nx,0,f.nz)).scale(new T.Vector3(w,h,1)).setPosition(x+f.nx*.006,y,z+f.nz*.006);marks.push([kind,M.clone()]);
      // The same lamp on the ground before the wall, laid to its fall.
      if(live&&kind===5){
        const at=(u,v)=>{const px=x+f.nz*u+f.nx*v,pz=z-f.nx*u+f.nz*v;return [px,walkableHeightAt(px,pz),pz]},p=at(-1,1),q=at(1,1),n=at(0,.25),o=at(0,1.95);
        if([p,q,n,o].every(v=>Math.abs(v[1]-n[1])<.5&&y-v[1]<2.6)){
          X.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).multiplyScalar(2.4);Z.set(n[0]-o[0],n[1]-o[1],n[2]-o[2]).multiplyScalar(2.2);
          const W=new T.Vector3().crossVectors(X,Z).normalize();if(W.y<0)W.negate();
          M.makeBasis(X,Z,W).setPosition((p[0]+q[0]+n[0]+o[0])/4,(p[1]+q[1]+n[1]+o[1])/4+.03,(p[2]+q[2]+n[2]+o[2])/4);marks.push([6,M.clone()]);
        }
      }};
    for(const f of faces){
      const rng=new RNG(`front/${Math.round(f.d*4)}/${Math.round(f.u0*2)}/${Math.round(f.nx*9)}`),step=.2,cols=[];
      const at=u=>[f.nx*f.d-f.nz*u,f.nz*f.d+f.nx*u];
      const hit=(x,y,z)=>{const r=ray(x+f.nx*.9,y,z+f.nz*.9,-f.nx,-f.nz,1.3);
        // The far side of a wall is not drawn. Nothing can hang on it.
        return Math.abs(r.t-.9)<.045?r.back?-1:r.kind:r.t<.855||r.t>.945&&r.t<1.29?(r.kind===3?-3:-1):-2};
      for(let u=f.u0+.08;u<=f.u1-.08;u+=step){
        const [x,z]=at(u),c={u,x,z,ok:false};cols.push(c);
        if(cols.length%3===0)yield;
        if(!inside(x,z,f))continue;
        const y=c.y=walkableHeightAt(x+f.nx*.95,z+f.nz*.95);
        if(!(y>0)||f.y1<y+1.2)continue;
        // The top of a yard wall carries whoever climbs it, but no baskets (B135).
        if(earth&&y>earth(x+f.nx*.95,z+f.nz*.95)+1.3)continue;
        // Nor do the treads of a flight that runs along the wall: a landing is as high a pace to either side.
        if(earth&&y>earth(x+f.nx*.95,z+f.nz*.95)+.12&&[-1,1].some(q=>Math.abs(walkableHeightAt(x+f.nx*.6-f.nz*.34*q,z+f.nz*.6+f.nx*.34*q)-y)>.12))continue;
        // A stone footing may stand proud of the wall. Goods go in front of it,
        // and the plaster starts above it.
        c.low=hit(x,y+.36,z);c.mid=hit(x,y+1.0,z);c.out=0;
        const foot=ray(x+f.nx*.9,y+.12,z+f.nz*.9,-f.nx,-f.nz,1.3);
        if(foot.kind!==3&&foot.t>.30&&foot.t<.945){c.out=Math.max(0,.9-foot.t);if(c.low<0&&ray(x+f.nx*.9,y+.36,z+f.nz*.9,-f.nx,-f.nz,1.3).t>.30)c.low=2}
        c.sill=y+.05;while(c.sill<y+1.3&&hit(x,c.sill,z)!==1)c.sill+=.08;c.high=hit(x,y+1.65,z);c.top=hit(x,y+2.1,z);
        c.ok=c.low>0&&c.mid>0;
        if(c.ok){
          c.room=ray(x+f.nx*.12,y+.7,z+f.nz*.12,f.nx,f.nz,5).t;
          const near=walkableHeightAt(x+f.nx*(c.out+.18),z+f.nz*(c.out+.18));
          if(c.room<1.5||Math.abs(near-y)>.17)c.ok=false;else c.y=Math.min(y,near);
        }
      }
      const door=i=>{for(let j=Math.max(0,i-3);j<=Math.min(cols.length-1,i+3);j++)if(cols[j].low===-3||cols[j].low===-1&&cols[j].mid===-3)return true;return false};
      yield;
      if(!cols.length)continue;
      // The known doors with their landings and footways stay clear at any height of the ground before them.
      const before=c=>doors.some(d=>{const s=Math.sin(d.yaw),k=Math.cos(d.yaw),x=c.x-d.x,z=c.z-d.z;
        return Math.abs(x*k-z*s)<d.width/2+.45&&Math.abs(x*s+z*k)<1&&s*f.nx+k*f.nz>.7});
      cols.forEach((c,i)=>{c.use=c.ok&&!door(i)});
      if(live){
        // Beside a door: now and then a square herm, as at many private doors in
        // Athens (Thucydides 6.27), more often a lamp for the evening. Which
        // house has which is conjectural.
        for(let i=5;i<cols.length-5;i++){
          const c=cols[i];if(!c.use||!(door(i-1)||door(i+1)))continue;
          if(rng.chance(.20)&&cols[i].room>2&&!taken.some(t=>Math.hypot(t[0]-c.x,t[1]-c.z)<9&&t[4])&&!taken.some(t=>Math.hypot(t[0]-c.x,t[1]-c.z)<t[2]+.3)){
            place('herm',rng.int(0,1),c.x+f.nx*c.out,c.y-.01,c.z+f.nz*c.out,f);taken.push([c.x+f.nx*.24,c.z+f.nz*.24,.26,false,true]);c.use=false;
          }else if(c.high===1&&c.mid===1&&rng.chance(.62)&&!taken.some(t=>Math.hypot(t[0]-c.x,t[1]-c.z)<t[2]+.35)){
            place('lampNiche',rng.int(0,1),c.x+f.nx*.012,c.y+1.62,c.z+f.nz*.012,f);taken.push([c.x,c.z,.2,true]);used.push([c.x,c.z,'lampNiche']);
            mark(5,c.x+f.nx*.075,c.y+1.40,c.z+f.nz*.075,f,1.9,2.2);
          }
        }
      }
      if(doors.length)for(const c of cols)if(c.use&&before(c))c.use=false;
      if(live&&home&&f.kind===1)yield* streetRhythm({f,cols,step,rng:new RNG(`rhythm/${Math.round(f.d*4)}/${Math.round(f.u0*2)}/${Math.round(f.nx*9)}`),ray,hit,home,dug,floor:walkableHeightAt,taken,used,place,open,mark});
      yield;
      const trade=trades[new RNG(`trade/${Math.round(cols[0].x/11)}/${Math.round(cols[0].z/11)}`).int(0,trades.length-1)];
      const fits=table=>Object.entries(table).filter(([,q])=>q[2].split(' ').some(t=>t==='any'||t===trade));
      const pick=(list,want)=>{const w=list.map(([,q])=>q[2].split(' ').includes(trade)&&trade!=='any'?3.4:q[2].includes('any')?1:.2);let r=rng.range(0,w.reduce((a,b)=>a+b,0));for(let i=0;i<list.length;i++)if((r-=w[i])<0)return list[i];return list[0]};
      const span=(i,n,test,flush)=>{for(let j=i;j<i+n;j++)if(!cols[j]||!test(cols[j])||Math.abs(cols[j].y-cols[i].y)>.13||flush&&Math.abs(cols[j].out-cols[i].out)>.09)return false;return true};
      const free=(x,z,r)=>!taken.some(t=>Math.hypot(t[0]-x,t[1]-z)<t[2]+r)&&!path.some(([a,b])=>Math.hypot(a-x,b-z)<r+1.55)&&!agents.some(a=>Math.hypot(a.x-x,a.z-z)<r*.75+.38);
      // The same thing never turns up twice within a few paces.
      const fresh=(name,c)=>!used.some(q=>q[2]===name&&Math.hypot(q[0]-c.x,q[1]-c.z)<9);
      let last='';
      for(let i=0;i<cols.length;i++){
        if(!cols[i].use)continue;
        stats.free+=step;
        if(inPorch(cols[i].x+f.nx,cols[i].z+f.nz)?rng.chance(.72):rng.chance(live?.26:.10)){i+=inPorch(cols[i].x+f.nx,cols[i].z+f.nz)?14:live?rng.int(3,9):rng.int(1,4);continue}
        const porch=inPorch(cols[i].x+f.nx,cols[i].z+f.nz);
        const options=(porch?Object.entries(standing).filter(([n])=>/ench$/.test(n)):fits(standing)).filter(([name,q])=>(porch||name!==last&&fresh(name,cols[i]))&&span(i,Math.ceil(2*q[0]/step),c=>c.use&&c.room>q[1]+1.2+c.out,true)&&(name!=='ladder'||rng.chance(.14)));
        if(!options.length)continue;
        const [name,q]=pick(options),n=Math.ceil(2*q[0]/step),a=cols[i],b=cols[i+n-1],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
        if(!free(x+f.nx*q[1]*.5,z+f.nz*q[1]*.5,q[0]*.82))continue;
        const y=Math.min(a.y,b.y,cols[i+(n>>1)].y),out=Math.max(a.out,b.out)+.03;
        stats.spots.push([+x.toFixed(1),+z.toFixed(1),+f.nx.toFixed(2),+f.nz.toFixed(2),name]);
        place(name,rng.int(0,2),x+f.nx*out,y-.008,z+f.nz*out,f);taken.push([x+f.nx*(out+q[1]*.5),z+f.nz*(out+q[1]*.5),q[0]*.82]);used.push([x,z,name]);stats.goods++;last=name;
        for(let j=i;j<i+n;j++)cols[j].full=tall.has(name);
        i+=n-1+rng.int(0,2);
      }
      yield;
      const plaster=f.kind===1;last='';
      if(plaster)for(let i=0;i<cols.length;i++){
        if(!(cols[i].ok&&cols[i].high>0)||cols[i].full||rng.chance(live?.52:.42)){i+=live?4:2;continue}
        const options=fits(hung).filter(([name,q])=>name!==last&&fresh(name,cols[i])&&span(i,Math.ceil(2*q[0]/step),c=>c.ok&&c.high===1&&!c.full&&(q[3]<1.9||c.top===1)));
        if(!options.length)continue;
        const [name,q]=pick(options),n=Math.ceil(2*q[0]/step),a=cols[i],b=cols[i+n-1],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
        if(taken.some(t=>t[3]&&Math.hypot(t[0]-x,t[1]-z)<q[0]+t[2])||path.some(([p,r])=>Math.hypot(p-x,r-z)<1.7))continue;
        place(name,rng.int(0,2),x+f.nx*.012,a.y+q[3],z+f.nz*.012,f);if(live&&name==='lampNiche')mark(5,x+f.nx*.075,a.y+1.40,z+f.nz*.075,f,1.9,2.2);taken.push([x,z,q[0],true]);used.push([x,z,name]);stats.hung++;last=name;i+=n+rng.int(1,6);
      }
      yield;
      // The foot of the wall, then the wall itself up to the eaves.
      for(let i=2;i<cols.length-2;i+=5){const c=cols[i];if(c.ok&&(!live||i%3===0)&&span(i-2,5,q=>q.ok)){place(live?'litter':'footing',i%4,c.x+f.nx*(c.out+.02),c.y,c.z+f.nz*(c.out+.02),f)}
        if(plaster&&c.sill<c.y+1.2&&c.mid===1&&cols[i-2].mid===1&&cols[i+2].mid===1)mark(2,c.x,c.sill+.40,c.z,f,1.45,.98)}
      if(!plaster)continue;
      const base=cols.find(c=>c.y)?.y??0,H=Math.min(f.y1-base,13),L=f.u1-f.u0,solid=(u,y,w,h)=>inside(...at(u))&&[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]].every(([a,b])=>{const [x,z]=at(u+a*w*.36);return hit(x,y+b*h*.36,z)===1});
      const seen=live||cols.some(c=>c.y&&path.some(([a,b])=>(a-c.x)*f.nx+(b-c.z)*f.nz>.2));
      if(!seen||H<1.5)continue;
      const big=H>6.5?1.7:1;yield;
      // One front in five has waited too long for its lime. Only there the
      // plaster is off, low down, where wheels and damp reach it.
      const poor=big===1&&Math.abs(Math.sin(f.d*12.9898+f.nx*4.1+f.nz*7.7)*43758.5453)%1<.2;
      if(live)for(let i=3;i<cols.length-3;i++){const c=cols[i];if(!c.ok||c.high!==1||door(i)||!(door(i-1)||door(i+1)))continue;
        const s=door(i-1)?-1:1,q=at(c.u+.35*s);if(hit(q[0],c.y+1.2,q[1])===1&&hit(q[0],c.y+.8,q[1])===1)mark(7,q[0],c.y+1.18,q[1],f,.62,1.05)}
      yield;
      for(let n=0;n<L*H*(live?.05:.12)/big+(live?.4:1);n++){yield;const w=(.35+1.5*rng.random()**1.6)*big,h=w*rng.range(.45,.9),u=rng.range(f.u0+.1,f.u1-.1),y=base+(rng.chance(.55)?rng.range(.35,1.3):rng.range(.6,Math.max(.8,H-.5)));const lw=.52*w/big,lh=.46*h/big,low=base+lh*.5+.05+.16*(h*7.3%1);if(poor&&n<2&&solid(u,low,lw,lh)){const [x,z]=at(u);mark(0,x,low,z,f,lw,lh)}}
      for(let n=0;n<L*.8;n++){yield;const w=rng.range(.5,1.5),h=Math.min(H*.7,rng.range(1,2.4)*big),u=rng.range(f.u0+.2,f.u1-.2);let y=base+H-.12;for(let j=0;j<8;j++,y-=.2){const [x,z]=at(u);if(hit(x,y,z)===1)break}for(let j=0;j<3;j++){const [x,z]=at(u);if(hit(x,y+.05,z)!==1)break;y+=.05}if((!live||n%2===0)&&solid(u,y-h/2,w,h*.8)){const [x,z]=at(u);mark(1,x,y-h/2,z,f,w,h)}}
      // At most one crack to a front, and few fronts have one. It starts under
      // the eaves near a corner, where the foundation gives.
      if(rng.chance(.16)){yield;const w=.8,h=rng.range(1.1,Math.max(1.2,Math.min(2.6,H*.55))),u=(rng.chance(.5)?f.u0+rng.range(.5,1.3):f.u1-rng.range(.5,1.3));let y=base+H-.05;for(let j=0;j<8;j++,y-=.12){const [x,z]=at(u);if(hit(x,y,z)===1)break}
        if(L>2&&solid(u,y-h/2,w,h*.9)){const [x,z]=at(u);mark(4,x,y-h/2,z,f,w,h)}}
      if(H>4.3){
        // Putlog holes on a tall wall, and the joists of an upper floor.
        const row=[];for(let u=f.u0+.35;u<f.u1-.3;u+=.62){row.push(solid(u,base+2.75,.5,.3));if(row.length%4===0)yield}
        const joists=rng.chance(.7)&&H<8&&!cols.some(c=>c.part&&c.full)&&row.filter(Boolean).length>.62*row.length;
        for(let y=base+2.75;y<base+H-.6;y+=big>1?1.55:9)for(let u=f.u0+.35;u<f.u1-.3;u+=big>1?2.35:.62){yield;const [x,z]=at(u);if(!solid(u,y,.5,.3))continue;if(big>1){// Finished fronts were made good. A few holes were left for the next repair.
          if(rng.chance(.16))mark(3,x,y,z,f,.15,.15)}else if(joists)place('joist',0,x,y,z,f)}
      }
      if(H>2.4&&H<8&&L>3.4&&rng.chance(.38)){
        const u=rng.chance(.5)?f.u0+.32:f.u1-.32,[x,z]=at(u);let n=0;const top=cols.some(c=>c.part&&Math.abs(c.u-u)<.5)?0:Math.floor((H-.35)/.6);
        while(n<top&&hit(x,base+.3+.6*n,z)===1)n++;
        if(n===top&&top>3)for(let j=0;j<n;j++)place('pipe',0,x,base+.08+.6*j,z,f);
      }
    }
    return stats;
}


export function houseFronts({root,heightAt,walkableHeightAt=heightAt}){
  const group=new T.Group();group.name='front:houses';
  const goods=goodsMaterial(),wear=wearMaterial(),card=new T.PlaneGeometry(1,1);
  const model=modelBook();
  let meshes=[];
  function dress(path,id='',agents=[]){
    for(const m of meshes){group.remove(m);m.dispose();if(m.userData.own)m.geometry.dispose()}meshes=[];
    const started=performance.now(),scene=gather(root,path,34,heightAt);
    const put=new Map(),marks=[];
    const work=layout(scene,{path,agents,walkableHeightAt,earth:heightAt,put,marks,inside:(x,z)=>path.some(([a,b])=>Math.hypot(a-x,b-z)<33)});
    let step;do step=work.next();while(!step.done);
    const stats=step.value;
    for(const [key,list] of put){
      const [name,seed]=key.split('|'),mesh=new T.InstancedMesh(model(name,seed),goods,list.length);
      list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name='front:'+name;declareRole(mesh,{whole:true});mesh.frustumCulled=false;mesh.castShadow=name!=='footing';mesh.receiveShadow=true;group.add(mesh);meshes.push(mesh);
    }
    if(marks.length){
      const g=card.clone(),mesh=new T.InstancedMesh(g,wear,marks.length);marks.sort((a,b)=>(a[0]===0)-(b[0]===0));
      g.setAttribute('mark',new T.InstancedBufferAttribute(Float32Array.from(marks,m=>m[0]),1));marks.forEach(([,m],i)=>mesh.setMatrixAt(i,m));
      mesh.name='front:wear';declareRole(mesh,{whole:true});mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.userData.own=true;mesh.renderOrder=2;group.add(mesh);meshes.push(mesh);
    }
    stats.marks=marks.length;stats.ms=Math.round(performance.now()-started);group.userData.stats=stats;
    return stats;
  }
  group.userData.dress=dress;
  return group;
}
export {soup,sort};
