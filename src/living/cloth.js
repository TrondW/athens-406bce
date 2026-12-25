// Cloth for the living city: garments woven, pinned and hung by pipeline/cloth, how light falls on wool and
// linen, and the small swing that a hem keeps after its wearer has stopped.
//
// A garment file holds the cloth on the resting body at many moments: standing, sixteen of a walk, a few of
// sitting and crouching. The game's own joints carry it, so it goes wherever the body goes.
import {at as addressOf} from '../core/address.js';
import * as T from 'three';

const kinds={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,u4:Uint32Array};
const WIDTH=1024;

/** Read one garment. pause: waits for the next frame, so that a busy city never stops for it. */
export async function parseCloth(buffer,pause=async()=>{}){
  const n=new Uint32Array(buffer,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n)));
  const stream=new Blob([new Uint8Array(buffer,4+n)]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw=await new Response(stream).arrayBuffer(),a={};
  for(const [k,[at,length,kind]] of Object.entries(meta.arrays))a[k]=new kinds[kind](raw,at,length);
  const V=meta.vertices,M=meta.moments,size=3*V,at=new Int16Array(size),oct=new Int8Array(2*V),rows=Math.ceil(V/WIDTH);
  const position=new Float32Array(size),normal=new Float32Array(size),half=T.DataUtils.toHalfFloat;
  const p=new Uint16Array(WIDTH*rows*(M-1)*4),q=new Uint8Array(WIDTH*rows*(M-1)*4),lo=[9,9,9],hi=[-9,-9,-9];
  let since=performance.now();
  for(let m=0;m<M;m++){
    // Stored by axis: all x, all y, all z, each less the moment before.
    for(let c=0,i=m*size;c<3;c++)for(let v=0;v<V;v++,i++)at[3*v+c]+=a.low[i]|a.high[i]<<8;
    for(let c=0,i=m*2*V;c<2;c++)for(let v=0;v<V;v++,i++)oct[2*v+c]+=a.normal[i];
    const base=4*((meta.order?.[m]??m)-1)*rows*WIDTH;
    for(let v=0;v<V;v++){
      let x=oct[2*v]/127,y=oct[2*v+1]/127,z=1-Math.abs(x)-Math.abs(y);
      if(z<0){const t=x;x=(1-Math.abs(y))*(t>=0?1:-1);y=(1-Math.abs(t))*(y>=0?1:-1)}
      const l=1/Math.hypot(x,y,z);x*=l;y*=l;z*=l;
      if(!m){for(let c=0;c<3;c++){const w=position[3*v+c]=at[3*v+c]/meta.unit;if(w<lo[c])lo[c]=w;if(w>hi[c])hi[c]=w}normal[3*v]=x;normal[3*v+1]=y;normal[3*v+2]=z;continue}
      const o=base+4*v;
      for(let c=0;c<3;c++)p[o+c]=half(at[3*v+c]/meta.unit-position[3*v+c]);
      q[o]=128+127*x;q[o+1]=128+127*y;q[o+2]=128+127*z;
    }
    if(performance.now()-since>6){await pause();since=performance.now()}
  }
  const lists=[];for(let i=0;a['index'+i];i++)lists.push(a['index'+i]);
  return {...meta,position,normal,uv:Float32Array.from(a.uv,v=>v/meta.unit),joints:a.joints,weights:a.weights,trim:a.trim,still:a.still,going:a.going,lists,lo,hi,rows,moment:{position:p,normal:q}};
}
export const loadCloth=async(name,pause,base='/assets/dress/')=>{
  const r=await fetch(addressOf(`${base}${name}.cloth`));if(!r.ok)throw Error('No garment '+name);
  return parseCloth(await r.arrayBuffer(),pause);
};
/** The other moments as two textures. A row of points is WIDTH wide; one moment takes `rows` of them. */
export function clothUniforms(d){
  const make=(data,type)=>Object.assign(new T.DataTexture(data,WIDTH,d.rows*(d.moments-1),T.RGBAFormat,type),{needsUpdate:true});
  return {dressPosition:{value:make(d.moment.position,T.HalfFloatType)},dressNormal:{value:make(d.moment.normal,T.UnsignedByteType)},dressRows:{value:d.rows}};
}

// ---------------------------------------------------------------- which moment
// A load on the head: the sleeve of the raised arm hangs from it, standing or walking.
const RESTS=[[/^carry$|^balance/,'balance'],[/^sit|^wheel$|^lyre$|^(row|mend|helmSit)$/,'sit'],[/^squat/,'squat'],[/^ground/,'ground'],[/^ride/,'ride'],[/^turnOver/,'turnOver']];
// A sitter who speaks or claps keeps the legs of the seat he took.
const SEATED={groundTalk:'groundCross',groundTalkLeft:'groundCrossLeft',groundCheer:'groundKnees'};
/** Row of the moment a garment takes for a movement, 0 where it simply hangs. */
export function restOf(d,act){
  if(d.cycles[act])return 0; // simulated in that very movement
  const made=d.restRows??=new Map();
  if(!made.has(act)){const hit=RESTS.find(([k])=>k.test(act)),n=d.rests[act]??d.rests[SEATED[act]]??(hit&&(d.rests[hit[1]]??(hit[1]==='ride'?d.rests.sit:undefined)));made.set(act,n===undefined?0:n+1)}
  return made.get(act);
}
const WALKS=/walk|stroll|carry|shoulder/;
export const gaitOf=act=>/^run|^skip/.test(act)?'run':WALKS.test(act)?'walk':null;
/** The moments of a gait as one number under 4096: the first, and 64 times how many. A garment never simulated for a run takes its walk. */
export const turnOf=(d,gait,act)=>{const c=d.cycles[act]??d.cycles[gait]??d.cycles.walk;return c[0]+64*c[1]};

// ---------------------------------------------------------------- swing
// A hem is a pendulum hung from the belt. It lags when its wearer sets off or turns, runs on when he stops,
// and gives a little to the wind. Angles in radians, in the wearer's own directions.
const LONG={tunic:.55,exomis:.55,himation:.85,peplos:1,chiton:1};
export function swing(p,dt,wind,time){
  const h=p.hem??={x:0,z:0,a:0,vx:0,vz:0,va:0,px:p.x,pz:p.z,yaw:p.yaw,sx:0,sz:0,sa:0,seed:(p.id?.length?p.id.length*7.3:+p.id||0)*1.7+(p.look.row?.[15]??0)*40};
  if(!(dt>1e-4))return h;
  const gap=time-(h.at??time-dt);h.at=time;
  const long=LONG[p.look.garment]??.8,heavy=p.look.garment==='chiton'?.75:1;
  let vx=(p.x-h.px)/dt,vz=(p.z-h.pz)/dt,va=Math.atan2(Math.sin(p.yaw-h.yaw),Math.cos(p.yaw-h.yaw))/dt;
  h.px=p.x;h.pz=p.z;h.yaw=p.yaw;
  // Out of sight for a while, or carried somewhere else, is no jolt.
  if(gap>1.5*dt+1e-3){h.sx=vx=0;h.sz=vz=0;h.sa=va=0;h.fresh=.12}
  if(h.fresh>0){h.fresh-=dt;h.sx=vx;h.sz=vz;h.sa=va}
  if(Math.hypot(vx,vz)>9||Math.abs(va)>14){h.sx=h.sz=h.sa=0;return h}
  const s=1-Math.exp(-dt/.09),ox=h.sx,oz=h.sz,oa=h.sa;h.sx+=(vx-h.sx)*s;h.sz+=(vz-h.sz)*s;h.sa+=(va-h.sa)*s;
  // Nobody on foot gains more than a runner does at the start.
  const most=v=>Math.max(-6,Math.min(6,v)),still=h.fresh>0?0:1;
  const ax=still*most((h.sx-ox)/dt),az=still*most((h.sz-oz)/dt),aa=still*most((h.sa-oa)/dt),c=Math.cos(p.yaw),q=Math.sin(p.yaw);
  // Into the wearer's directions: x to the left, z ahead.
  const lx=c*ax-q*az,lz=q*ax+c*az,g=time*.9+h.seed,gust=.55+.45*Math.sin(g*.31+Math.sin(g*.17)*2.1)+.35*Math.sin(g*1.27),w=.0125*heavy**-1*Math.max(0,gust);
  const wx=(c*wind.x-q*wind.z)*w,wz=(q*wind.x+c*wind.z)*w,k=9.81/(.62*long),rub=.34*2*Math.sqrt(k);
  const steps=dt>.03?2:1,e=dt/steps;
  for(let i=0;i<steps;i++){
    h.vx+=(-k*(h.x-wx)-rub*h.vx-lx*1.05)*e;h.vz+=(-k*(h.z-wz)-rub*h.vz-lz*1.05)*e;h.va+=(-k*1.3*h.a-rub*1.15*h.va-aa*.85)*e;
    h.x+=h.vx*e;h.z+=h.vz*e;h.a+=h.va*e;
  }
  h.x=Math.max(-.22,Math.min(.22,h.x));h.z=Math.max(-.24,Math.min(.24,h.z));h.a=Math.max(-.55,Math.min(.55,h.a));
  return h;
}

// ---------------------------------------------------------------- shaders
export const clothPose=/* glsl */`
  attribute float vid;
  attribute vec4 still,going;
  uniform highp sampler2D dressPosition;
  uniform sampler2D dressNormal;
  uniform float dressRows;
  varying vec4 vSky;
  vec3 fb;float fopen;
  void dressAdd(float moment,float k,inout vec3 p,inout vec3 n){
    if(moment<.5||k<.002)return;
    int v=int(vid+.5);ivec2 at=ivec2(v%${WIDTH},v/${WIDTH}+int(moment-.5)*int(dressRows));
    p+=k*texelFetch(dressPosition,at,0).xyz;n+=k*(texelFetch(dressNormal,at,0).xyz*2.008-1.004-normal);
  }
  /** The cloth on the resting body at this moment of this person's life. */
  void dressNow(vec4 act,float phase,inout vec3 p,inout vec3 n){
    vec4 m=folk(17);
    float walk=act.w;
    // A load on the head while walking: the raised arm takes the sleeve and the cloth of that side with it,
    // and there the walk's own swing of a hanging arm falls away. All else is the walk.
    float up=smoothstep(.96,1.12,position.y)*smoothstep(-.02,.10,-position.x),
      a=m.x>.5?clamp(walk-act.z,0.,1.):0.,b=m.y>.5?clamp(walk-1.+act.z,0.,1.):0.;
    dressAdd(m.x,(1.-act.z)*mix(1.,up,a),p,n);dressAdd(m.y,act.z*mix(1.,up,b),p,n);
    walk*=1.-.85*up*max(a,b);
    if(walk>.002){
      // On the way from a walk to a run the cloth has a share of both; see turnOf().
      vec2 gait=vec2(mod(m.z,4096.),floor(m.z/4096.));float other=gait.y>.5?act.z:0.;
      // The knee of one who begins to skip is up at once; the hem of a walk would be folded over it.
      if(gait.x>=2048.){gait.x-=2048.;other=smoothstep(.9,1.,other);}
      for(int i=0;i<2;i++){
        float k=walk*(i==0?1.-other:other);if(k<.002)continue;
        float first=mod(gait[i],64.),count=floor(gait[i]/64.),t=fract(phase)*count,f=floor(t);t-=f;
        dressAdd(first+f+1.,k*(1.-t),p,n);dressAdd(first+mod(f+1.,count)+1.,k*t,p,n);
      }
    }
    vec4 sky=mix(still,going,walk);fb=sky.xyz*2.008-1.004;fopen=sky.w;n=normalize(n);
  }
  /** What the pendulum adds, before the wearer is turned to face his way. */
  void dressSwing(vec3 rest,vec2 hip,float seated,inout vec3 p){
    vec4 hem=folk(18);float L=max(0.,1.03-rest.y)*(1.-.85*seated);
    if(L<=0.)return;
    float give=L*smoothstep(0.,.22,L);
    vec2 out_=p.xz-hip,off=hem.xy*give;float r=max(length(out_),.02);
    // Cloth runs out freely but not into the leg beneath it.
    off*=mix(.06,1.,smoothstep(-.02,.05,dot(off,out_/r)));
    // The free edge ripples with the gusts, always away from the leg.
    off+=out_/r*hem.w*give*(1.1+.7*sin(rest.x*23.+rest.z*31.+hem.w*40.+folk(17).w)+.4*sin(rest.x*47.-rest.z*19.-1.7*folk(17).w));
    float a=hem.z*give,s=sin(a),c=cos(a);
    p.xz=hip+vec2(c*out_.x+s*out_.y,c*out_.y-s*out_.x)+off;
    p.y+=.45*dot(off,off)/max(L,.1);
  }
`;

const noise=/* glsl */`
  float clHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float clNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
    return mix(mix(clHash(i),clHash(i+vec2(1,0)),f.x),mix(clHash(i+vec2(0,1)),clHash(i+vec2(1,1)),f.x),f.y);}
`;
/** Fragment functions. LINEN: thin and crinkled; else wool, felted and dull. */
export const clothSkin=linen=>noise+/* glsl */`
  varying vec4 vSky;
  float clOpen,clRim,clFace,clLit,clOut;
  #define CL_THIN ${linen?'.44':'.10'}
  #define CL_FUZZ ${linen?'.10':'.42'}
  // Crinkles of a chiton twisted wet and dried; or the dents and felt of wool. Metres in, slope out.
  float clHeight(vec2 q){
    ${linen?`float strong=.30+.70*clNoise(vec2(q.x*7.,q.y*1.9+3.)),x=q.x*88.+2.2*clNoise(vec2(q.x*17.,q.y*3.1));
    return .0030*strong*(clNoise(vec2(x,q.y*3.7))+.45*clNoise(vec2(x*2.13+9.,q.y*6.9)));`
    :`return .00045*clNoise(q*vec2(150.,120.))+.0008*clNoise(q*vec2(36.,23.));`}
  }
  vec3 clBump(vec3 N,vec2 g,float face){
    vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 s=dFdx(vUv),t=dFdy(vUv);
    vec3 u=cross(b,N),v=cross(N,a),X=u*s.x+v*t.x,Y=u*s.y+v*t.y;float d=max(dot(X,X),dot(Y,Y));
    return d<=0.?N:normalize(N-face*inversesqrt(d)*(X*g.x+Y*g.y));
  }
  // The garment's own folds against the sun: how far the light stands inside the open part of the sky.
  float clSelf(vec3 L){
    float c=sqrt(max(0.,1.-clOpen)),d=dot(normalize(vSky.xyz),L);
    return mix(.75,smoothstep(c-.46,c+.22,d),clOut);
  }
`;
/** Bend the surface: threads, slubs, crinkles, felt and the creases of the chest it lay in. */
export const clothNormal=linen=>/* glsl */`
  {
    float px=max(length(dFdx(vUv)),length(dFdy(vUv)));clFace=faceDirection;
    // The sky was measured on the side that lies open; an overfold shows the reverse of the cloth (foldlight.py).
    clOut=smoothstep(-.20,.25,dot(normalize(vSky.xyz),normal));clOpen=clamp(mix(.35,vSky.w,clOut),.16,1.);
    if(vTrim<.5){
      vec2 g=vec2(0.);
      float mid=1.-smoothstep(${linen?'.0022,.0060':'.0030,.0100'},px);
      if(mid>0.){const float e=.0014;float h=clHeight(vUv);g+=mid*vec2(clHeight(vUv+vec2(e,0.))-h,clHeight(vUv+vec2(0.,e))-h)/e;}
      float fine=1.-smoothstep(.00035,.0011,px);
      if(fine>0.){vec2 a=vUv*(6.2831853/${linen?'.0011':'.0019'});g+=fine*${linen?'.10':'.20'}*vec2(cos(a.x)*(.6+.4*sin(a.y*.5)),cos(a.y)*(.6+.4*sin(a.x*.5)));}
      // Folded away in a chest until this morning.
      float kept=step(.62,fract(vAge.w*13.7));
      if(kept>0.&&px<.012){vec2 c=(fract(vUv/vec2(.37,.31)+vAge.w)-.5)*vec2(.37,.31);vec2 w=exp(-abs(c)/max(.0045,px));
        g+=(.20+.16*clNoise(vUv*9.))*vec2(sign(c.x)*w.x*step(.35,clNoise(vec2(floor(vUv.x/.37+vAge.w)*7.1,vUv.y*2.3))),sign(c.y)*w.y*step(.35,clNoise(vec2(vUv.x*2.3,floor(vUv.y/.31+vAge.w)*5.3))));}
      // Every edge is a rolled hem or a corded selvedge: a round lip and a stitched groove behind it.
      float lip=1.-smoothstep(.0008,.0040,px);
      if(lip>0.&&vUv.y<.022)g.y+=lip*(1.1*smoothstep(.0052,.0,vUv.y)-.75*exp(-pow((vUv.y-.0085)/.0016,2.)));
      normal=clBump(normal,g,faceDirection);
    }
    clRim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.2);
  }
`;
/** Colour of the yarn before any dye pattern: slub, uneven bath, sun and dust. */
export const clothYarn=/* glsl */`
  float clYarn(vec2 q,float seed,float px){
    float mid=1.-smoothstep(.0015,.0055,px),fine=1.-smoothstep(.00035,.0011,px),v=1.;
    if(mid>0.)v+=mid*.17*(clNoise(vec2(q.x*620.,q.y*24.+seed*90.))+clNoise(vec2(q.x*24.+seed*70.,q.y*620.))-1.);
    if(fine>0.){vec2 a=q*3307.;v+=fine*.16*(sin(a.x)*sin(a.y));}
    return v*(1.+.13*(clNoise(q*vec2(5.1,3.7)+seed*37.)-.5)+.06*(clNoise(q*vec2(21.,17.)+seed*11.)-.5));
  }
`;
/** Light on cloth: its own shade in the folds, a pale edge of fuzz against the light, linen lit from behind. */
export function clothLight(shader){
  const chunk=T.ShaderChunk.lights_physical_pars_fragment,hook='vec3 irradiance = dotNL * directLight.color;';
  if(!chunk.includes(hook))throw Error('Missing Three diffuse hook');
  const light=chunk.replace(hook,`float clOwn=mix(1.,clSelf(directLight.direction),clLit);
	vec3 irradiance=dotNL*directLight.color*clOwn;
	// The sunlit wall of a fold lights the shaded one: a crease in pale wool is never black.
	reflectedLight.directDiffuse+=clLit*.17*RECIPROCAL_PI*directLight.color*material.diffuseContribution*material.diffuseContribution*(1.-dotNL*clOwn)*(1.-.5*clOpen)*smoothstep(-.25,.45,dot(normalize(vSky.xyz),directLight.direction));
	{
	  float back=saturate(-dot(geometryNormal,directLight.direction)),behind=saturate(.5-.5*dot(geometryViewDir,directLight.direction));
	  reflectedLight.directDiffuse+=clLit*directLight.color*RECIPROCAL_PI*material.diffuseContribution*(CL_THIN*back*(.35+.65*material.diffuseContribution)+CL_FUZZ*clRim*(.25+1.5*behind*behind)*mix(.35,1.,clOwn));
	}`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',light)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      {
        // Light goes from wall to wall of a fold and takes the colour of the wool with it.
        vec3 kept=clOpen/(1.-.82*diffuseColor.rgb*(1.-clOpen));
        reflectedLight.indirectDiffuse*=mix(vec3(1.),kept*(1.+CL_FUZZ*.9*clRim)+CL_THIN*.12,clLit);reflectedLight.indirectSpecular*=mix(1.,clOpen,clLit);
      }`);
  // A street's sun map has texels of five centimetres. Close to a fold they show as steps, so the map only
  // speaks for things a hand's breadth away and the folds shade themselves.
  shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',T.ShaderChunk.shadowmap_vertex
    .replace('directionalLightShadows[ i ].shadowNormalBias, 0 );','(directionalLightShadows[ i ].shadowNormalBias+.030), 0 );')
    .replace('vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;',`vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
			vDirectionalShadowCoord[ i ].z-=.085*length(vec3(directionalShadowMatrix[ i ][0].z,directionalShadowMatrix[ i ][1].z,directionalShadowMatrix[ i ][2].z));`));
}
