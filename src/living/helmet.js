// The soldier's helmet: hammered bronze of the Attic type with a neck guard, hinged cheek pieces and an
// open face, a leather edge, and a crest of horsehair cut to an even brush on a painted holder, its long
// end falling behind the neck. Type: A. Snodgrass, Arms and Armour of the Greeks (1967), 69-70, 93-94;
// T. Everson, Warfare in Ancient Greece (2004). Painted holders, chequered or toothed, are usual on Attic
// red-figure vases. Hair crests and the moths that eat them: Aristophanes, Acharnians 1109-1111; a
// crest-maker who can no longer sell: Peace 1210-1220; a crest new-dyed with crimson: Iliad 15.538.
// The dyes worn here, and who wears which, are conjectural.
//
// Metres, in the helmet's own space: the head's centre near (0, .105, .006), +z ahead. No outside code.
import * as T from 'three';

const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const X=.112,Y=.128,Z=.134,CY=.105,CZ=.006;
// Below its widest line the bowl goes down almost straight.
const wide=q=>q<Math.PI/2?Math.sin(q):Math.max(Math.sin(q),Math.sqrt(1-.55*Math.cos(q)**2));
/** Height of the lower edge: over the brow, up around the ear, down to the nape. */
const rim=a=>{const c=Math.cos(a),e=(Math.abs(a)-1.72)/.22;return .078+.037*ss(.55,.92,c)-.058*ss(-.25,-.75,c)+.016*Math.exp(-e*e)-.005*Math.exp(-((a/.15)**2))};
const bowl=(a,t,out=0)=>{
  const end=Math.acos((rim(a)-CY)/Y),q=t*end,r=wide(q),y=CY+(Y+out)*Math.cos(q),flare=.020*ss(-.25,-.75,Math.cos(a))*ss(.078,.02,y);
  return [Math.sin(a)*(X+out)*r,y,CZ+Math.cos(a)*(Z+out)*r-flare];
};
// The crest runs over the middle line: a is zero on top, negative ahead.
const arc=(a,d)=>[CY+Math.cos(a)*(Y+d),CZ-Math.sign(a)*wide(Math.abs(a))*(Z+d)];
const FRONT=-1.02,BACK=1.95,ROUND=.145;

// What a point is made of; helmetMaterial() paints by it.
const BOWL=0,LEATHER=1,HOLDER=2,HAIR=3,CHEEK=4,CUT=5;

function sheets(){
  const pos=[],nor=[],ware=[],give=[],idx=[];
  return {
    /** at(u, v) gives {p, w: [what, three numbers], n: a normal of its own, k: how far it swings}. */
    grid(nu,nv,at,{flip=false,round=false}={}){
      const o=pos.length/3,W=nu+1,own=[];
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=at(i/nu,j/nv);pos.push(...q.p);ware.push(...q.w);give.push(q.k??0);nor.push(0,0,0);own.push(q.n)}
      const P=i=>new T.Vector3().fromArray(pos,3*i),first=idx.length;
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*W+i,b=a+1,c=a+W,d=c+1;idx.push(...(flip?[a,b,c,b,d,c]:[a,c,b,b,c,d]))}
      for(let i=first;i<idx.length;i+=3){
        const [a,b,c]=[idx[i],idx[i+1],idx[i+2]],n=P(b).sub(P(a)).cross(P(c).sub(P(a)));
        for(const v of [a,b,c]){nor[3*v]+=n.x;nor[3*v+1]+=n.y;nor[3*v+2]+=n.z}
      }
      if(round)for(let j=0;j<=nv;j++)for(let k=0;k<3;k++){const a=3*(o+j*W)+k,b=a+3*nu;nor[a]=nor[b]=nor[a]+nor[b]}
      own.forEach((n,i)=>{const v=n?new T.Vector3(...n):new T.Vector3().fromArray(nor,3*(o+i));v.normalize().toArray(nor,3*(o+i))});
    },
    done(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
      g.setAttribute('ware',new T.Float32BufferAttribute(ware,4));g.setAttribute('plume',new T.Float32BufferAttribute(give,1));
      g.setIndex(idx);return g;
    },
  };
}

/** far: the same helmet for eight metres and more, in fewer triangles than the old one had. */
export function helmet(far=false){
  const k=sheets(),n=(a,b)=>far?b:a;
  k.grid(n(56,22),n(20,8),(u,v)=>{const a=(u*2-1)*Math.PI,p=bowl(a,v);return {p,w:[BOWL,a,p[1],p[1]-rim(a)]}},{round:true});
  // Leather folded over the edge and stitched.
  if(!far)k.grid(84,3,(u,v)=>{
    const a=(u*2-1)*Math.PI,[x,y,z]=bowl(a,1),c=[Math.sin(a),Math.cos(a)],s=[.0024,.0026,-.0014,-.0022][Math.round(v*3)],up=[.0068,-.0016,-.0020,.0055][Math.round(v*3)];
    return {p:[x+c[0]*s,y+up,z+c[1]*s],w:[LEATHER,a*.12,v,0]};
  },{round:true});

  // Cheek pieces: straight at the back, cut away for the eye and the corner of the mouth.
  const ahead=s=>.094-.013*Math.exp(-(((s-.30)/.13)**2))+.006*Math.exp(-(((s-.56)/.12)**2))-.012*Math.exp(-(((s-.80)/.09)**2))-.016*ss(.90,1,s),
    behind=s=>.022-.004*Math.sin(s*Math.PI)+.044*ss(.45,1,s),top=.090,low=-.070;
  const skin=(s,z,side,out=0)=>[side*((.1145+out)*Math.sqrt(Math.max(.05,1-((z-CZ)/.139)**2))*(1-.27*s**1.15)),top+(low-top)*s-.004*Math.sin(Math.PI*(z-.02)/.08)*ss(.8,1,s),z];
  for(const side of [-1,1]){
    k.grid(n(8,2),n(14,4),(u,v)=>{const z=behind(v)+(ahead(v)-behind(v))*u,p=skin(v,z,side,.0012);return {p,w:[CHEEK,z,p[1],Math.min(u*(ahead(v)-behind(v)),(1-u)*(ahead(v)-behind(v)),(1-v)*.16)]}},{flip:side>0});
    if(far)continue;
    const edge=t=>t<.44?[t/.44,behind(t/.44)]:t<.52?[1,behind(1)+(ahead(1)-behind(1))*(t-.44)/.08]:[1-(t-.52)/.48,ahead(1-(t-.52)/.48)];
    k.grid(52,3,(u,v)=>{
      const [s,z]=edge(u),a=edge(Math.max(0,u-.004)),b=edge(Math.min(1,u+.004)),dy=(b[0]-a[0])*(low-top),dz=b[1]-a[1],l=Math.hypot(dy,dz)||1;
      const r=Math.round(v*3),off=[-.0055,.0014,.0018,-.0045][r],out=[.0034,.0034,-.0012,-.0016][r],p=skin(s,z,side,out);
      return {p:[p[0],p[1]+dz/l*off*-1,p[2]+dy/l*off],w:[LEATHER,u*.36,v,0]};
    },{flip:side<0});
    // The hinge that the cheek piece swings on.
    k.grid(6,1,(u,v)=>{const a=u*2*Math.PI,z=.030+.052*v,[x,y]=skin(0,z,side,.002);return {p:[x+Math.cos(a)*.0034,y+.001+Math.sin(a)*.0034,z],w:[CHEEK,z,1+a*.0034,.02]}},{round:true,flip:true});
  }

  // The holder: a painted strip of wood, hollow above for the hair.
  const nh=n(40,12),half=.0105,line=(u)=>FRONT+(BACK-FRONT)*u;
  const box=(x,d)=>(u,v)=>{const a=line(u),[y,z]=arc(a,d(v));return {p:[x(v),y,z],w:[HOLDER,a*ROUND,v,0]}};
  for(const side of [-1,1])k.grid(nh,1,box(v=>side*(half+.0014*v),v=>-.004+.021*v),{flip:side>0});
  k.grid(nh,1,box(v=>(v*2-1)*(half+.0014),()=>.0168));
  for(const u of [0,1])k.grid(1,1,(s,v)=>{const [y,z]=arc(line(u),-.004+.021*v);return {p:[(s*2-1)*(half+.0014*v),y,z],w:[HOLDER,s*.02,v,0]}},{flip:u>0});

  // Hair: strands painted on thin leaves, side by side along the crest and across it.
  const hair=(a,x,v)=>{
    const tall=.060+.024*ss(-1,.5,a),lean=a+.10+.24*ss(-.5,1.9,a),[y,z]=arc(a,.012),d=tall*v,open=.0080+.0085*Math.sin(v*1.45);
    return {p:[x*open,y+Math.cos(lean)*d,z-Math.sin(lean)*d],k:v*v*.020,lean};
  };
  const leaves=n([-1,-.72,-.4,0,.4,.72,1],[-1,0,1]),nc=n(44,16);
  for(const x of leaves)k.grid(nc,n(3,1),(u,v)=>{const a=line(u),h=hair(a,x,v);return {...h,w:[HAIR,a*ROUND+x*.37,v,Math.abs(x)],n:[x*1.1+.001,.6*Math.cos(h.lean),-.6*Math.sin(h.lean)]}});
  const across=n(24,8);
  for(let i=0;i<=across;i++){
    const a=line(i/across),end=i===0?1:i===across?-1:0;
    k.grid(2,1,(u,w)=>{const x=u*2-1,v=end?w:w*.94,h=hair(a,x*.97,v);return {...h,w:[HAIR,x*.0105+i*.113,v,.2],n:[x*.9,.6*Math.cos(h.lean),-.6*Math.sin(h.lean)+end*.8]}});
  }
  // Seen from above, the cut ends close the brush.
  k.grid(nc,2,(u,v)=>{const a=line(u),x=v*2-1,h=hair(a,x,.945);return {...h,w:[CUT,a*ROUND,x*.0165,0],n:[x*.5,Math.cos(h.lean),-Math.sin(h.lean)]}});

  // The long end behind the neck.
  const fall=new T.CatmullRomCurve3([[.066,-.136],[.040,-.170],[-.020,-.188],[-.110,-.194],[-.222,-.186]].map(([y,z])=>new T.Vector3(0,y,z)));
  for(const [thick,solid] of n([[1,1],[.86,.6],[.62,0]],[[.95,0]]))k.grid(n(12,6),n(12,4),(u,v)=>{
    const a=u*2*Math.PI,p=fall.getPoint(v),t=fall.getTangent(v),x=Math.cos(a),y=Math.sin(a),
      rx=thick*(.0095+.0150*ss(0,.35,v)-.0120*ss(.55,1,v)),rz=thick*(.0085+.0085*ss(0,.3,v)-.0085*ss(.55,1,v));
    return {p:[x*rx,p.y+y*rz*t.z*-1,p.z+y*rz*t.y],n:[x/rx,-y*t.z/rz,y*t.y/rz],k:v*v*.28,w:[HAIR,a*.018+thick*.7,v*1.0,solid+2]};
  },{round:true});
  return k.done();
}

const noise=/* glsl */`
  float hmHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float hmNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
    return mix(mix(hmHash(i),hmHash(i+vec2(1,0)),f.x),mix(hmHash(i+vec2(0,1)),hmHash(i+vec2(1,1)),f.x),f.y);}
  // Every blow of the hammer leaves one shallow hollow.
  float hmBlows(vec2 q){vec2 i=floor(q),f=q-i;float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+.5+.8*(vec2(hmHash(i+o),hmHash(i+o+57.))-.5)-f;d=min(d,dot(r,r));}return d;}
  float hmLine(float d,float w){d/=w;return exp(-d*d);}
`;
/** Bronze, leather, painted wood and hair in one surface. The wearer's own number picks dye and pattern. */
export function helmetMaterial(){
  const m=new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide});m.name='helmet';m.userData.keepShader=true;
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 ware;varying vec4 vWare;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWare=ware;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vWare;float hmHigh,hmRough,hmMetal;bool hmHair;'+noise)
      .replace('#include <color_fragment>',/* glsl */`#include <color_fragment>
      {
        int what=int(vWare.x+.5);float own=vAge.w,px=max(length(dFdx(vRestAt)),length(dFdy(vRestAt)));vec3 c;
        hmHigh=0.;hmRough=.8;hmMetal=0.;hmHair=what==3||what==5;
        if((what==0||what==4)&&!gl_FrontFacing)c=vec3(.13,.065,.03);          // the lining
        else if(what==0||what==4){
          vec2 q=what==0?vec2(vWare.y*.118,vWare.z):vWare.yz;float fine=1.-smoothstep(.0010,.0034,px),mid=1.-smoothstep(.0022,.0060,px);
          float cloud=hmNoise(q*23.+own*50.),stain=hmNoise(q*61.+own*90.);
          float blow=fine>0.?hmBlows(q*108.):.3;
          hmHigh=fine*(.00062*blow+.00005*hmNoise(q*700.));
          float line=0.;
          if(what==0){
            // A raised brow with a double outline, a scroll at the temple, a step around the back.
            float a=abs(vWare.y),brow=.160-.050*pow(min(a/1.0,1.),1.7),on=1.-smoothstep(.98,1.08,a);
            line=on*(hmLine(vWare.z-brow,.0016)+.6*hmLine(vWare.z-brow-.0052,.0010));
            hmHigh+=mid*on*.0009*smoothstep(brow+.001,brow-.001,vWare.z);
            vec2 e=vec2((a-1.27)*.118,vWare.z-.142);float r=length(e),turn=fract(r/.0062-atan(e.y,e.x)/6.2831853);
            line+=(1.-smoothstep(.0165,.0185,r))*hmLine(turn-.5,.17);
            hmHigh+=mid*.0011*smoothstep(.1235,.1215,vWare.z)*smoothstep(1.5,1.75,a);
          }
          line+=.8*hmLine(vWare.w-.0115,.0012);
          hmHigh+=mid*.0011*line;
          c=mix(vec3(.60,.335,.115),vec3(.78,.52,.215),.35+.65*cloud);
          // Rubbed bright on what stands out, brown in the hollows where the cloth does not reach.
          c*=mix(1.,mix(.72,1.12,min(1.,line+.55-.5*blow)),mid);
          float dull=smoothstep(.55,.85,stain)*.55+.35*smoothstep(.012,.0,vWare.w);
          c=mix(c,vec3(.20,.115,.05),dull*.6);
          hmMetal=.64-.35*dull;hmRough=.33+.22*dull+.10*cloud;
        }else if(what==1){
          float fine=1.-smoothstep(.0008,.0022,px);c=mix(vec3(.15,.066,.028),vec3(.095,.040,.018),hmNoise(vWare.yz*vec2(160.,3.)));
          float thread=fine*step(.42,fract(vWare.y/.0062))*hmLine(vWare.z-.13,.05);c=mix(c,vec3(.55,.45,.30),thread*.9);
          hmRough=.62;hmHigh=fine*(.0002*hmNoise(vWare.yz*vec2(900.,9.))+.0004*thread);
        }else if(what==2){
          // Chequers, teeth or lozenges.
          float kind=floor(fract(own*13.7)*3.),y=clamp((vWare.z-.14)/.72,0.,1.),u=vWare.y/.0062,ink;
          float w=max(fwidth(u),1e-3),blur=smoothstep(.35,1.4,w);
          if(kind<.5){float r=floor(y*2.999);ink=abs(mod(floor(u)+r,2.));}
          else if(kind<1.5)ink=step(abs(fract(u*.5)-.5)*2.,y);
          else ink=step(abs(fract(u*.4)-.5)+abs(y-.5),.42);
          ink=mix(ink,.5,blur);
          vec3 light=vec3(.74,.67,.50),dark=fract(own*29.3)<.4?vec3(.045,.045,.05):fract(own*29.3)<.75?vec3(.42,.055,.035):vec3(.055,.12,.26);
          c=mix(light,dark,ink);if(vWare.z<.12||vWare.z>.88)c=dark;
          c*=.86+.28*hmNoise(vec2(vWare.y*300.,vWare.z*5.));c=mix(c,vec3(.28,.17,.09),.7*step(.80,hmNoise(vec2(vWare.y*420.,vWare.z*9.))));
          hmRough=.58;
        }else{
          float dye=fract(own*7.31+.13);
          vec3 tint=dye<.42?vec3(.44,.030,.028):dye<.62?vec3(.70,.65,.54):dye<.80?vec3(.040,.034,.032):vec3(.23,.090,.034);
          if(what==5){float d=hmHash(floor(vWare.yz/max(.0013,px)));c=tint*(.62+.55*d);hmRough=.7;}
          else{
            bool tail=vWare.w>1.5;float layer=tail?vWare.w-2.:vWare.w,v=vWare.z,pu=fwidth(vWare.y);
            float bend=(hmNoise(vec2(vWare.y*140.,v*2.2))-.5)*(tail?.0060:.0030)*v,x=vWare.y+bend,cell=.00115,s=x/cell,f=fract(s)-.5,h=hmHash(vec2(floor(s),3.)),lock=hmHash(vec2(floor(x/.0062),9.)),fine=1.-smoothstep(.0006,.0019,pu);
            // Shears leave the brush even; the long end is as nature made it.
            float end=tail?1.-.13*lock-.10*h*fine:1.-.018*lock-(layer>.15&&layer<.25?.030:.055)*h*fine;
            if(v>end)discard;
            if(layer>.25&&fine>.01){float gap=tail?smoothstep(.35,1.,v):smoothstep(.20,1.,v);if(abs(f)>.5-fine*layer*(.10+.26*gap)||h<fine*layer*.42*gap)discard;}
            c=tint*mix(.95,.60+.75*h,fine*.8+.2)*(.80+.34*lock);
            c*=mix(.42,1.,smoothstep(0.,tail?.2:.55,v))*mix(1.,.62,(1.-min(layer,1.))*(tail?.6:.35));
                hmHigh=fine*.0006*sqrt(max(0.,.25-f*f));hmRough=.50+.14*h;
          }
        }
        diffuseColor.rgb=c;
      }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=hmRough;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=hmMetal;')
      .replace('#include <normal_fragment_maps>',/* glsl */`#include <normal_fragment_maps>
      if(hmHair)normal*=faceDirection;       // a brush is lit as one body, whichever leaf is seen
      {vec3 hx=dFdx(-vViewPosition),hy=dFdy(-vViewPosition),r1=cross(hy,normal),r2=cross(normal,hx);float hd=dot(hx,r1);
      normal=normalize(abs(hd)*normal-sign(hd)*(dFdx(hmHigh)*r1+dFdy(hmHigh)*r2));}`);
  };
  return m;
}

/** The shared pose adds this where a thing has hair: it swings with its wearer's cloak and stirs in the wind. */
export const plumePose=/* glsl */`
  if(plume>0.){
    vec4 hem=folk(18);float t=folk(17).w;
    vec2 to=hem.xy*1.5+hem.w*vec2(sin(t*.61+position.y*9.)+.5*sin(t*1.37+position.z*31.),sin(t*.47+2.+position.y*7.)+.5*sin(t*1.13+position.y*23.))*2.6;
    // Outward freely, but not into the neck.
    to.y=to.y>0.&&position.y<1.62?to.y*.25:to.y;
    p.xz+=plume*to;p.y+=.5*plume*dot(to,to);
  }
`;
