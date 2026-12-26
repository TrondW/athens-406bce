// Daylight behind columns, for every porch, colonnade and stoa whose plan we know. The baked field has a probe every
// 1.5 to 22 m and one hour of the sun; behind a row of columns it gives one even grey. Here each of these spaces is a
// box with an open front (Lambert's form factor of a rectangle, as in cella-light.js), and what a face receives is
//   the sky through the upper part of that front, cool,
//   the ground in front of it, seen below the horizon: sunlit from where the shadow of the building ends, warm,
//   the strip of sun on the floor between and behind the columns, which moves with the hour,
//   and what floor, wall and ceiling throw to and fro, weaker in depth and in the corners.
// The columns take their share of all that comes through the front. The brightest part of the sky lies around the sun,
// so behind each shaft the wall keeps a soft darker band; far from the columns it melts away.
// Out of doors a house front in the shade lives on the ground before it. Eight looks into the sun's map tell where
// that ground is sunlit; the nearer the sun comes to the foot of the wall, the brighter and warmer its lower part.
import {Matrix4,Vector2} from 'three';
import {quads} from './uniform-memory.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {parthenonBase,plan as parthenon} from '../arch/parthenon.js';
import {hephaisteionLevel,hephaisteionPlan} from '../arch/hephaisteion.js';
import {agoraStoa,northStoaBase} from '../arch/agora-stoa.js';
import {southStoaBase,southStoaPlan} from '../arch/south-stoa.js';
import {gatewayPlan} from '../arch/propylaea.js';
import {zeusSection} from '../arch/zeus-roof.js';

export const PORCHES=8;
const SUMMIT=1,AGORA=4;
// Heights of the ground round the visitor for the light it throws back, one every six metres.
const SIDE=13,STEP=6;

// One space. along: its ends; wall, axis of the columns and outer face of the beam: distances towards the open side.
// soffit, ceiling, eaves: heights over the floor. open: how far the two ends are open. pale: 1 for marble and bare rock.
const space=(site,y,turn,o)=>{
  const a=bearingToRotY(site.bearingDeg)+turn;
  return {x:site.enu[0],z:site.enu[1],c:Math.cos(a),s:Math.sin(a),y,open:[0,0],pale:0,phase:0,...o};
};

// The four sides of a temple with columns all round.
function colonnadeRound(site,y,p,{soffit,ceiling,eaves,half,grid,pale}){
  const {ax,az,cw,z0,z1,xs,zs,D}=p,across=xs[2]-xs[1],down=zs[3]-zs[2],shape={soffit,ceiling,eaves,grid,pale,r:D/2*.92};
  const flank={...shape,along:[-az-half,az+half],wall:cw/2,axis:ax,front:ax+half,pitch:down,phase:zs[2],open:[.55,.55]};
  const end={...shape,along:[-ax-half,ax+half],axis:az,front:az+half,pitch:across,phase:xs[2],open:[.55,.55]};
  return [space(site,y,Math.PI/2,flank),space(site,y,-Math.PI/2,flank),
    space(site,y,0,{...end,wall:z1}),space(site,y,Math.PI,{...end,wall:-z0})];
}

export function porches(ground){
  const M=MONUMENTS_406BCE,list=[];
  const p=parthenon;
  list.push(...colonnadeRound(M.parthenon,parthenonBase(ground),p,{soffit:p.colH,ceiling:13.9,eaves:p.colH+3.4,half:p.outer.fA-.02,grid:SUMMIT,pale:1}));
  const h=hephaisteionPlan('open');
  list.push(...colonnadeRound(M.hephaisteion,hephaisteionLevel(ground),h,{soffit:h.colH,ceiling:h.colH+1.75,eaves:h.colH+2,half:h.D*.42,grid:AGORA,pale:.35}));
  for(const id of ['royal_stoa','stoa_zeus','stoa_poikile']){
    const m=M[id],plan=agoraStoa(m),y=northStoaBase(m,ground)+.325,line=m.D/2-.72,r=plan.exterior.diameter*.45;
    const high=id==='stoa_zeus'?zeusSection(m).doric:id==='stoa_poikile'?6:5.4,n=plan.columns.length;
    const tall={soffit:high,ceiling:high+(plan.wing?1.9:.75),eaves:high+1.5,grid:AGORA,r};
    const xs=plan.columns.filter(([,z])=>z===line).map(q=>q[0]),k=xs.length>>1,half=m.W/2-.6;
    if(plan.wing){
      const side=(m.W-plan.wing.width)/2,arm=plan.wing.width/2-.4,tip=line+plan.wing.depth;
      // Hall and wings are one room. Their boxes overlap by the width of the soft change, so one hands over to the other.
      const lap=.65;
      list.push(space(m,y,0,{...tall,along:[-side+arm-lap,side-arm+lap],wall:-m.D/2+.68,axis:line,front:line+.5,pitch:xs[k]-xs[k-1],phase:xs[k],open:[.42,.42]}));
      for(const s of [-1,1])list.push(space(m,y,0,{...tall,along:[s*side-arm-(s>0?lap:0),s*side+arm+(s<0?lap:0)],wall:-m.D/2+.68,axis:tip,front:tip+.5,
        pitch:2.012,phase:s*side+1.006,open:s<0?[0,.42]:[.42,0]}));
    }else list.push(space(m,y,0,{...tall,along:[-half,half],wall:-m.D/2+.68,axis:line,front:line+.45,pitch:xs[k]-xs[k-1],phase:xs[k]}));
  }
  const m=M.south_stoa_i,q=southStoaPlan(m),wall=q.rooms[0].north+.41;
  list.push(space(m,southStoaBase(m,ground)+q.floor,0,{along:[-m.W/2+.5,m.W/2-.5],wall,axis:m.D/2-.72,front:m.D/2-.36,soffit:3.42,ceiling:4.6,eaves:7.6,
    pitch:1.745,phase:0,r:.24,grid:AGORA}));
  const g=gatewayPlan(),gate=M.propylaea;
  const tall={along:[-g.edge,g.edge],soffit:gate.colH,ceiling:gate.colH+2.9,eaves:gate.colH+3,pitch:3.1,phase:g.axis,r:.72,grid:SUMMIT,pale:.8};
  const level=gateFloor(gate,ground);
  list.push(space(gate,level,0,{...tall,wall:g.z+g.depth/2,axis:g.west,front:g.west+.8}),
    space(gate,level+g.rise,Math.PI,{...tall,wall:-g.z+g.depth/2,axis:-g.east,front:-g.east+.8}));
  return list;
}

// The floor of the Propylaea stands as makeSiteGroup in athens_monuments.js sets it.
function gateFloor({enu:[x,z],bearingDeg,W,L},ground){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  let top=ground(x,z)+.12;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const u=i*(W+1.3),v=j*(L+1.3);
    top=Math.max(top,ground(x+u*c+v*s,z-u*s+v*c));
  }
  return top+.38;
}

/** Keeps the nearest spaces in the uniforms. */
export function createPorchLight(ground){
  const four=()=>quads(PORCHES);
  const uniforms={plCount:{value:0},plPlace:four(),plPlan:four(),plTall:four(),plRow:four(),plMore:four(),plGrid:{value:new Float32Array(PORCHES)},
    plGround:quads(Math.ceil(SIDE*SIDE/4)),plCorner:{value:new Vector2(1e9,1e9)},
    plShadow:{value:new Matrix4()},plPhase:{value:0}};
  let list,turn=0;
  function lay(x,z){
    const at=uniforms.plCorner.value,u=(Math.round(x/STEP)-(SIDE-1)/2)*STEP,v=(Math.round(z/STEP)-(SIDE-1)/2)*STEP;
    if(at.x===u&&at.y===v)return;
    at.set(u,v);
    for(let j=0,i=0;j<SIDE;j++)for(let k=0;k<SIDE;k++,i++){
      const y=ground(u+k*STEP,v+j*STEP);
      uniforms.plGround.list[i>>2].setComponent(i&3,Number.isFinite(y)?y:0);
    }
  }
  return {uniforms,get list(){return list},
    update(camera,root,sun){
      if(sun)uniforms.plShadow.value=sun.shadow.matrix;
      turn=(turn+.61803398875)%1;uniforms.plPhase.value=turn;
      if(!list){
        list=porches(ground).filter(p=>Number.isFinite(p.y));
      }
      const x=camera.position.x-root.x,z=camera.position.z-root.z,near=[];
      lay(x,z);
      for(const p of list){
        const dx=x-p.x,dz=z-p.z,u=p.c*dx-p.s*dz,v=p.s*dx+p.c*dz;
        const d=Math.hypot(Math.max(p.along[0]-u,0,u-p.along[1]),Math.max(p.wall-v,0,v-p.front));
        if(d<190)near.push([d,p]);
      }
      near.sort((a,b)=>a[0]-b[0]);
      // The first one left out sets how early the last ones fade, so none switches off in view.
      const end=Math.min(190,near[PORCHES]?.[0]??190),n=Math.min(PORCHES,near.length);
      uniforms.plCount.value=n;
      for(let i=0;i<n;i++){
        const [d,p]=near[i],strength=1-Math.min(1,Math.max(0,(d-end*.75)/(end*.25)));
        uniforms.plPlace.list[i].set(p.x,p.z,p.c,p.s);
        uniforms.plPlan.list[i].set(p.along[0],p.along[1],p.wall,p.front);
        uniforms.plTall.list[i].set(p.y,p.soffit,p.ceiling,p.eaves);
        uniforms.plRow.list[i].set(p.pitch,p.phase,p.r,p.axis);
        uniforms.plMore.list[i].set(p.open[0],p.open[1],p.pale,strength);
        uniforms.plGrid.value[i]=p.grid;
      }
    }};
}

// Needs agAround of gl-irradiance.js and ecQuad, ecShare of cella-light.js.
export const porchFunctions=/* glsl */`
#define PL_MOST ${PORCHES}
uniform int plCount;
uniform vec4 plPlace[PL_MOST],plPlan[PL_MOST],plTall[PL_MOST],plRow[PL_MOST],plMore[PL_MOST];
uniform float plGrid[PL_MOST],plPhase;
uniform vec4 plGround[${Math.ceil(SIDE*SIDE/4)}];
uniform vec2 plCorner;
uniform mat4 plShadow;
float plNode(ivec2 i){int k=i.y*${SIDE}+i.x;return plGround[k>>2][k&3];}
// Height of the ground at p, its slope, and how sure we are of it (none at the rim of the known piece).
vec4 plLand(vec2 p){
  vec2 q=(p-plCorner)/${STEP}.,rim=min(q,${SIDE-1}.-q);
  float sure=clamp(min(rim.x,rim.y)*.7,0.,1.);
  if(sure<=0.)return vec4(0.);
  ivec2 i=ivec2(min(floor(q),vec2(${SIDE-2}.)));vec2 f=q-vec2(i);
  float a=plNode(i),b=plNode(i+ivec2(1,0)),c=plNode(i+ivec2(0,1)),d=plNode(i+1);
  return vec4(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(b-a,d-c,f.y)/${STEP}.,mix(c-a,d-b,f.x)/${STEP}.,sure);
}
// light: what falls on n at p, in units of the baked field. Returns the share of the mirrored ray r that still meets the sky.
float plLight(vec3 p,vec3 n,vec3 r,float rough,vec3 sun,vec3 sunColour,vec3 day,inout vec3 light,out float outside){
  float escape=1.,weight=0.;outside=1.;vec3 total=vec3(0.);
  for(int k=0;k<plCount;k++){
    vec4 at=plPlace[k],e=plPlan[k],h=plTall[k],row=plRow[k],more=plMore[k];
    mat2 turn=mat2(at.z,at.w,-at.w,at.z);
    vec3 q;q.xz=turn*(p.xz-at.xy);q.y=p.y-h.x;
    // Full weight up to the closed faces, gone half a wall further; along open sides a soft change.
    vec2 soft=mix(vec2(.20),vec2(1.3),step(.01,more.xy)),reach=mix(vec2(.25),vec2(0.),step(.01,more.xy));
    float w=min(min((q.x-e.x+reach.x)/soft.x,(e.y-q.x+reach.y)/soft.y),min((q.z-e.z+.25)*5.,(e.w-.02-q.z)/(e.w-row.w)));
    w=min(w,min((q.y+.30)*5.,(h.z+.3-q.y)*3.5));
    if(w<=0.)continue;
    w=clamp(w,0.,1.);w=w*w*(3.-2.*w)*more.w;
    vec3 m,s,d,gx,gy,gz;
    m.xz=turn*n.xz;m.y=n.y;s.xz=turn*sun.xz;s.y=sun.y;d.xz=turn*r.xz;d.y=r.y;
    // The light outside, four metres before the columns.
    vec3 o=vec3(clamp(q.x,e.x+1.,e.y-1.),clamp(q.y,2.,h.y*.7),e.w+4.);
    o=vec3(o.xz*turn+at.xy,o.y+h.x).xzy;
    vec3 c=agAround(agGrid[int(plGrid[k])],o,gx,gy,gz);
    vec3 across=gx*at.w+gz*at.z,albedo=mix(vec3(.38,.31,.225),vec3(.37,.325,.262),more.z);
    vec3 above=max(c+1.5*(.80*across+.60*gy),c*.35)*vec3(.80,.97,1.24);
    vec3 shade=albedo*max(c+gy,c*.4);
    vec3 sunlit=albedo*sunColour*smoothstep(.02,.12,s.y)*s.y*.31831/max(day,vec3(.02));
    // Where the sun on the floor begins: behind the edge of the beam, or before the shadow of the eaves.
    float lean=s.z/max(s.y,.06),edge=max(e.w-h.y*lean,e.w+.45-h.w*lean);
    // The columns. Behind each a darker band, moved aside as the brighter sky stands aside.
    float back=max(row.w-q.z,0.),cover=clamp(2.*row.z/row.x,0.,.7);
    float open=1.-cover*smoothstep(0.,row.x*.45,back);
    float slant=clamp(s.x/max(abs(s.z),.35),-1.2,1.2)*(s.z>0.?1.:.35);
    float band=cos(6.28318*(q.x+slant*back-row.y)/row.x)*exp(-.70*back/row.x)*smoothstep(0.,row.z*1.5,back);
    open*=1.-(s.z>0.?1.05:.70)*cover*band;
    float y=clamp(q.y,0.,h.y),depth=e.w-e.z;
    // High up under the ceiling the beam hides the far ground.
    float far=q.y>h.y+.02?min(e.w+20.,q.z+(e.w-q.z)*q.y/(q.y-h.y)):e.w+20.;
    vec2 wide=e.xy+vec2(-9.,9.);
    // A level face lying on the floor sees none of the floor.
    float above0=1.-smoothstep(.55,.9,m.y);
    vec3 side=.5*(above+shade+sunlit*.5),sum=vec3(0.);
    float field0=max(edge,e.w),strip0=clamp(edge,e.z,e.w);
    // Six bright pieces: the sky and the ground between the columns, the sun on the ground outside and on the floor
    // inside, and the ends where they are open. One loop, so that the program holds the sum over a quadrangle once.
    for(int i=0;i<6;i++){
      vec3 a=vec3(e.x,0.,e.w),b=vec3(e.y,0.,e.w),rise=vec3(0.),glow;
      if(i==0){a.y=b.y=y;rise.y=h.y-y;glow=open*above;}
      else if(i==1){if(y<=.01)continue;rise.y=y;glow=open*shade;}
      else if(i==2){if(far<=field0+.01)continue;a=vec3(wide.x,0.,field0);b=vec3(wide.y,0.,field0);rise.z=far-field0;glow=open*sunlit*above0;}
      else if(i==3){if(e.w<=strip0+.01)continue;a.z=b.z=strip0;rise.z=e.w-strip0;glow=sunlit*above0*(1.-cover);}
      else if(i==4){if(more.x<=.01)continue;a.z=e.z;b=vec3(e.x,0.,e.w);rise.y=h.y;glow=more.x*side;}
      else{if(more.y<=.01)continue;a=vec3(e.y,0.,e.z);rise.y=h.y;glow=more.y*side;}
      sum+=glow*ecShare(ecQuad(a-q,b-q,b+rise-q,a+rise-q),m);
    }
    // To and fro between floor, wall and ceiling: what comes in, over what the space swallows.
    float skin=2.*depth+h.z,lit=clamp((e.w-edge)/depth,0.,1.);
    vec3 enter=(1.-cover)*h.y*(.5*above+.5*(shade+sunlit*step(edge,e.w+12.)*.8))+(1.-cover)*sunlit*lit*depth*.8;
    vec3 walls=mix(vec3(.40,.35,.28),vec3(.50,.46,.39),more.z),room=walls*enter/((1.-walls)*skin+h.y);
    float deep=clamp((e.w-q.z)/depth,0.,1.);
    // Corners: distance to each neighbouring surface that the face itself does not lie on.
    vec3 near=.36+.64*(1.-exp(-vec3(max(h.z-q.y,0.),max(q.y,0.),max(q.z-e.z,0.))/vec3(max(1.3,.42*h.z),.40,1.)));
    vec3 own=m*m;
    float corner=mix(near.x*near.y,1.,own.y)*mix(near.z,1.,own.z);
    // What walls and floor return falls mostly inwards from the front, so a shaft keeps a dark side towards the room.
    float turned=mix(.45,1.,.5+.5*m.z)+.25*max(-m.y,0.);
    sum=sum*mix(1.,corner,.85)+room*mix(.95,.35,deep)*corner*turned;
    total+=w*sum;weight+=w;outside*=1.-w;
    // A mirrored ray leaves between the columns, or meets the walls.
    float run=(e.w-q.z)/max(d.z,1e-3),top=q.y+d.y*run,blur=.15+rough*run*.6;
    float out1=step(.001,d.z)*(1.-smoothstep(h.y-blur,h.y+blur,top))*(1.-cover);
    escape*=mix(1.,out1,w);
  }
  // Where boxes meet they share the place; nothing of the coarse field shows through the joint.
  light=mix(light,total/max(weight,1e-3),min(weight,1.));
  return escape;
}
`;

// Follows plLight in main, where the sun's map is known. enu: place, N: face, gi: light so far.
export const shadeFront=/* glsl */`
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 0
  outside*=(1.-smoothstep(.45,.85,abs(N.y)))*smoothstep(.03,.12,sunward.y);
  // Eight looks at the ground are too few: their pattern stood on every shaded wall like
  // woven cloth. So the four pixels that are worked out together take different parts of
  // each strip and share what they saw. The derivative of a known pattern tells which of
  // the four this one is. Some chips give one derivative for all four: there the last pixel
  // sees none of its neighbours, so it looks where the first one looks and three are shared.
  vec2 odd=mod(floor(gl_FragCoord.xy),2.),at4=vec2(dFdx(odd.x)>0.?odd.x:1.-odd.x,dFdy(odd.y)>0.?odd.y:1.-odd.y);
  bool fine=abs(dFdy(dFdx(at4.x*at4.y)))>.5;
  float turn4=fine?.5*at4.x+.25*at4.y:fract((at4.x+2.*at4.y)/3.),pair=fine?.375:.5;
  float seen=.17,high=1.;
  if(outside>.004){
    vec4 land=plLand(enu.xz);
    outside*=land.w;
    high=enu.y-land.x;
    // A place the field calls dim lies under a roof: rooms and house walks keep the baked light.
    float airy=dot(gi,vec3(.2126,.7152,.0722));
    outside*=(1.-smoothstep(9.,14.,high))*smoothstep(.10,.26,airy);
    if(outside>.004){
      high=max(high,.05);
      vec2 away=normalize(N.xz),along=vec2(-away.y,away.x);
      // Shares of the view that four strips of ground before a wall fill, from .1 m out to 11 m.
      vec4 far=vec4(.9,2.4,5.2,11.),less=high/sqrt(high*high+far*far);
      vec4 share=.5*(vec4(high/sqrt(high*high+.01),less.xyz)-less);
      vec2 four=floor(gl_FragCoord.xy*.5);
      float grain=fract(52.9829189*fract(dot(four,vec2(.06711056,.00583715)))+plPhase+turn4);
      seen=0.;
      for(int i=0;i<8;i++){
        int k=i>>1;
        float from=k==0?.1:far[k-1],to=far[k],u=mix(from,to,fract(grain+float(i)*pair+float(k)*.17));
        vec2 step2=away*u+along*((i&1)==0?1.:-1.)*u*(.18+.5*fract(grain*7.+float(i)*.618));
        vec3 spot=vec3(enu.x+step2.x,land.x+dot(land.yz,step2)+.22,enu.z+step2.y)+agRoot;
        vec3 sc=(plShadow*vec4(spot,1.)).xyz;
        vec2 rim=abs(sc.xy-.5);
        float lit=max(rim.x,rim.y)>.49?.5:texture(directionalShadowMap[0],sc);
        seen+=.5*share[k]*lit;
      }
    }
  }
  if(fine){
    seen+=(.5-at4.x)*dFdx(seen);
    seen+=(.5-at4.y)*dFdy(seen);
  }else{
    vec2 to=vec2(dFdx(seen),dFdy(seen));
    seen+=(to.x+to.y)/3.-(at4.x*at4.y>.5?0.:dot(at4,to));
  }
  if(outside>.004){
    vec3 thrown=vec3(.44,.375,.285)*sunlight*sunward.y*.31831/max(agDay,vec3(.02));
    // The baked field already holds the mean of this over a street. Keep that mean, give it its place.
    vec3 grown=gi*mix(.84,1.06,smoothstep(.2,5.,high))+thrown*(clamp(seen,0.,1.)-.17);
    gi=mix(gi,max(grown,gi*.55),outside);
  }
#endif
`;
