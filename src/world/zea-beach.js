// The landing beach at Zea: shingle, storm ridge and weed, the edge of the
// sea running up it, a warship hauled half out, and her gear laid in rows.
// Where everything lies, and what is attested, is in geo/zea-beach.js.
import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,IcosahedronGeometry,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Quaternion,Vector3} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BEACH,BOAT,CABLE,CART,cableAt,FIRES,FLATSAIL,HULL,OARS,ROWS,SAIL,beachInside,beachTread,shingle} from '../geo/zea-beach.js';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {getTempleFlameMaterial,makeTempleFlameVanes} from '../arch/temple-fire.js';
import {tread} from '../city/trodden.js';
import {RNG} from '../core/rng.js';
import {at,scatter,ship,spread} from './port-kit.js';
import {coil,sack,stool,trays} from './port-cargo.js';
import {pigment,portMaterial} from './port-model.js';

const [ox,oz]=BEACH.centre;
const noise=/* glsl */`
  float zbHash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float zbNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zbHash(i),zbHash(i+vec2(1,0)),f.x),mix(zbHash(i+vec2(0,1)),zbHash(i+vec2(1,1)),f.x),f.y);}
  float zbReach(float z,float t){return .045+.060*(.5+.5*sin(t*.61+z*.19))*(.6+.4*sin(t*.23-z*.07))+.028*sin(t*.37-z*.43+2.*sin(z*.11))+.026*zbNoise(vec2(z*1.4,floor(t*.0)))+.012*zbNoise(vec2(z*5.,3.));}
`;
// One material for sand, stones, weed and wet. Stones are drawn as rounded
// cells of three sizes; each size leaves when its stones fall under a pixel.
function shoreMaterial(clock){
  const m=new MeshStandardMaterial({name:'Zea shingle',color:0xffffff,roughness:.93});
  declareFinish(m,{kind:'plain'});m.userData.keepShader=true;m.customProgramCacheKey=()=>'zea-shingle-1';
  m.onBeforeCompile=s=>{
    s.uniforms.zbTime=clock;
    s.vertexShader='attribute float inside;varying vec4 vBeach;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vBeach=vec4(position,inside);');
    s.fragmentShader='varying vec4 vBeach;uniform float zbTime;float zbWet,zbFoam,zbHigh;\n'+noise+/* glsl */`
      // height of the stone, its number, whether one lies here at all
      vec3 zbStones(vec2 p,float size,float share){
        vec2 q=p/size,i=floor(q),f=fract(q);float best=9.;vec2 who=vec2(0.);
        for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){
          vec2 o=vec2(a,b),k=i+o;float h=zbHash(k+7.1),g=zbHash(k*1.7+31.);
          vec2 d=o+vec2(.5+.36*(h*2.-1.),.5+.36*(g*2.-1.))-f;float t=h*6.28,c=cos(t),n=sin(t);
          d=vec2(d.x*c-d.y*n,d.x*n+d.y*c)*vec2(1.,1.25+.5*g);
          float l=length(d)/(.40+.22*zbHash(k+91.));if(l<best){best=l;who=k;}
        }
        float here=step(zbHash(who*.7+5.),share);
        return vec3(here*max(0.,1.-best*best),zbHash(who+17.),here*(1.-smoothstep(.86,1.02,best)));
      }
      vec3 zbTone(float n){return n<.34?vec3(.300,.285,.255):n<.58?vec3(.480,.420,.320):n<.74?vec3(.235,.165,.110):n<.90?vec3(.150,.148,.142):vec3(.640,.600,.520);}
    `+s.fragmentShader.replace('#include <color_fragment>',/* glsl */`#include <color_fragment>
      vec2 p=vBeach.xz;float y=vBeach.y,px=max(length(dFdx(p)),length(dFdy(p)));
      float broad=zbNoise(p*.55),mid=zbNoise(p*2.3),fine=zbNoise(p*19.),edge=vBeach.w+1.5*(broad-.5)+.8*(mid-.5);
      if(edge<.18)discard;
      // Up the beach: wet sand with a few stones, shingle to the storm ridge, trodden earth and chips behind it.
      float ridge=exp(-pow((y-1.22)/.34,2.)),lower=exp(-pow((y-.42-.10*broad)/.17,2.)),behind=smoothstep(1.35,2.1,y+.3*(broad-.5));
      float share=clamp(.10+.95*ridge+.72*lower+.35*smoothstep(.45,.75,mid)-.30*behind,.05,1.);
      vec3 sand=mix(vec3(.300,.240,.165),vec3(.235,.180,.115),behind)*(.74+.30*mid+.34*(fine-.5)*zbNoise(p*63.)+.10*zbNoise(p*63.));
      vec3 far=mix(sand,vec3(.285,.255,.205),share*.8);
      vec3 col=sand;float high=.004*fine;
      vec3 a=zbStones(p+3.7,.112,share*.30),b=zbStones(p,.055,share*.85),c=zbStones(p*mat2(.8,.6,-.6,.8),.024,min(1.,share*1.15));
      float ka=1.-smoothstep(.20,.55,px/.112),kb=1.-smoothstep(.20,.55,px/.055),kc=1.-smoothstep(.20,.55,px/.024);
      col=mix(col,zbTone(c.y)*(.62+.50*c.x),c.z*kc);high=max(high,c.x*.008*kc);
      col=mix(col,zbTone(b.y)*(.55+.55*b.x)*(.88+.24*zbNoise(p*90.)*kc),b.z*kb);high=max(high,b.x*.018*kb);
      col=mix(col,zbTone(a.y)*(.52+.58*a.x)*(.88+.24*zbNoise(p*70.)*kc),a.z*ka);high=max(high,a.x*.034*ka);
      col=mix(far*(.9+.2*fine),col,max(kb,.0));
      // Weed thrown up by the last swell, in broken swags.
      float swag=y-(.80+.10*sin(p.y*.83+.7*sin(p.y*.31))+.08*(mid-.5)),weed=(1.-smoothstep(.02,.085,abs(swag)))*smoothstep(.42,.62,zbNoise(vec2(p.x*3.1,p.y*1.1)))*smoothstep(.30,.55,zbNoise(vec2(p.x*24.,p.y*7.)));
      weed=max(weed,.7*(1.-smoothstep(.01,.05,abs(swag+.36)))*smoothstep(.55,.72,zbNoise(vec2(p.x*4.,p.y*1.6+9.))));
      col=mix(col,vec3(.050,.040,.018)*(.7+.9*fine),weed*.92);
      // The keel and the feet of two hundred men.
      float drag=exp(-pow((p.y+10.75)/.42,2.))*smoothstep(8.,2.,p.x)*step(p.x,14.);col*=1.-.30*drag*(1.-.5*mid);
      // The sea: the film that runs up and back, the lace at its edge, the dark it leaves.
      float top=zbReach(vBeach.z,zbTime),film=smoothstep(.004,-.006,y-top);
      zbWet=smoothstep(.27+.10*broad,.13,y);
      col*=mix(vec3(1.),vec3(.44,.42,.40),zbWet);
      float lace=smoothstep(.30,.66,zbNoise(p*7.+vec2(zbTime*.10,0.))+.35*fine);
      zbFoam=film*smoothstep(-.030,-.002,y-top)*(.35+.65*lace)+.45*film*smoothstep(.60,.80,zbNoise(p*vec2(3.,2.2)+vec2(zbTime*.22,zbTime*.03)))*lace;
      col=mix(col,vec3(.055,.085,.080),film*.42);col=mix(col,vec3(.70,.72,.70),min(.9,zbFoam));
      zbHigh=high*(1.-.85*film);diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  roughnessFactor=mix(mix(.95,.34,zbWet),.07,film*(1.-zbFoam));')
      .replace('#include <normal_fragment_maps>',/* glsl */`#include <normal_fragment_maps>
      {
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(zbHigh)*r1+dFdy(zbHigh)*r2);normal=normalize(max(abs(det),1e-9)*normal-1.0*g);
      }`);
  };
  return m;
}
// Low waves that stand up over the last ten metres, whiten and fall.
function surfMaterial(clock){
  const m=new MeshStandardMaterial({name:'Zea surf',color:0xffffff,roughness:.16,transparent:true,depthWrite:false});
  declareFinish(m,{kind:'plain'});m.userData.keepShader=true;m.customProgramCacheKey=()=>'zea-surf-1';
  m.onBeforeCompile=s=>{
    s.uniforms.zbTime=clock;
    const wave=/* glsl */`
      float zbCrest(float d,float z,float t){float p=d*.92+t*1.02+.55*sin(z*.17+1.)+.35*sin(z*.41+t*.13);float q=.5+.5*cos(p+.45*sin(p));return q*q*q;}
      float zbTall(float d,float z){return .115*smoothstep(-.4,2.6,d)*(1.-smoothstep(7.,15.,d))*(.65+.35*sin(z*.23+.8));}\n`;
    s.vertexShader='attribute float off;varying vec3 vSurf;uniform float zbTime;\n'+wave+s.vertexShader
      .replace('#include <beginnormal_vertex>',/* glsl */`
        float zbA=zbTall(off,position.z),zbS=(zbCrest(off+.2,position.z,zbTime)-zbCrest(off-.2,position.z,zbTime))*zbA/.4;
        vec3 objectNormal=normalize(vec3(zbS,1.,0.));`)
      .replace('#include <begin_vertex>','vec3 transformed=position+vec3(0.,zbA*zbCrest(off,position.z,zbTime),0.);vSurf=vec3(position.x,off,position.z);');
    s.fragmentShader='varying vec3 vSurf;uniform float zbTime;\n'+noise+wave+s.fragmentShader.replace('#include <color_fragment>',/* glsl */`#include <color_fragment>
      float crest=zbCrest(vSurf.y,vSurf.z,zbTime),near=smoothstep(-1.2,.4,vSurf.y)*(1.-smoothstep(4.5,8.5,vSurf.y));
      vec2 lap=vec2(vSurf.y+zbTime*.55,vSurf.z);
      float lace=smoothstep(.34,.70,.62*zbNoise(lap*2.6)+.38*zbNoise(lap*9.));
      float trail=smoothstep(.0,.5,zbCrest(vSurf.y-.9,vSurf.z,zbTime))*lace*.5;
      float white=near*max(smoothstep(.62,.95,crest)*(.45+.55*lace),trail)*smoothstep(.25,.55,zbNoise(vec2(vSurf.z*.33,floor((vSurf.y*.92+zbTime*1.02)/6.283)))+.15);
      diffuseColor=vec4(mix(vec3(.045,.085,.085),vec3(.74,.76,.74),min(1.,white*1.4)),clamp(white*.95+.42*crest*smoothstep(-.5,1.,vSurf.y)*(1.-smoothstep(8.,14.,vSurf.y)),0.,.95));`);
  };
  return m;
}
// Old linen with the sun behind it lets a third of the light through.
function sailMaterial(){
  const m=new MeshStandardMaterial({name:'Zea sailcloth',color:0xffffff,vertexColors:true,roughness:.94,side:DoubleSide});
  declareFinish(m,{kind:'plain'});m.userData.keepShader=true;m.customProgramCacheKey=()=>'zea-sail-1';
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vSail;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vSail=position;');
    s.fragmentShader='varying vec3 vSail;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',/* glsl */`#include <color_fragment>
      vec2 q=vec2(vSail.x+vSail.z,vSail.y+.6*(vSail.x-vSail.z));float px=length(fwidth(q));
      // Strips of loom width sewn together, salt and mildew, a patch.
      float seam=1.-smoothstep(.008,.02+px,abs(fract(q.x/.72)-.5)*.72);
      diffuseColor.rgb*=(1.-.22*seam)*(.80+.34*zbNoise(q*1.1))*(.93+.14*zbNoise(q*vec2(9.,31.)))*(1.-.24*smoothstep(.62,.80,zbNoise(q*.8+7.)));`)
      .replace('#include <lights_fragment_end>',/* glsl */`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.86,.66)*directionalLights[0].color*max(0.,dot(-normal,directionalLights[0].direction))*.34*RECIPROCAL_PI;
      #endif`);
  };
  return m;
}
const surface=(rows,columns,point,extra)=>{
  const pos=[],more=[],index=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){const q=point(i/columns,j/rows);pos.push(q[0],q[1],q[2]);more.push(q[3])}
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=j*(columns+1)+i,b=a+columns+1;index.push(a,b,b+1,a,b+1,a+1)}
  const g=new BufferGeometry().setIndex(index);g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute(extra,new Float32BufferAttribute(more,1));g.computeVertexNormals();return g;
};

export function* zeaBeach(close,ground,[fine,plain]){
  const clock={value:0},soil=(x,z)=>ground(x,z),top=(x,z)=>{const y=soil(x,z);return y+shingle(x,z,y)};
  const add=(o,shadow)=>{o.position.set(ox,0,oz);o.castShadow=o.userData.castShadow=!!shadow;o.receiveShadow=true;close.add(o);return o};
  beachTread(tread);
  // The floor. It dips under the soil at its rim, where the drawing frays out.
  const W=BEACH.x1-BEACH.x0,D=BEACH.z1-BEACH.z0;
  const floor=add(new Mesh(surface(Math.round(D/.7),Math.round(W/.7),(u,v)=>{const x=BEACH.x0+u*W,z=BEACH.z0+v*D,k=beachInside(x,z);return [x-ox,top(x,z)+(k>0?.012:-.05),z-oz,k]},'inside'),shoreMaterial(clock)));
  floor.name='port:beach-shingle';yield;
  const surf=add(new Mesh(surface(40,44,(u,v)=>{const x=-6694+u*32,z=3842+v*36,d=-12*soil(x,z);return [x-ox,.014,z-oz,d]},'off'),surfMaterial(clock)));
  surf.name='port:beach-surf';surf.renderOrder=3;yield;

  // Stones to stumble on, weed, and sticks.
  const rng=new RNG('zea shingle'),stones=[],tint=[],weeds=[],wtint=[],tones=[0x9a9284,0xbfae8c,0x6e5540,0x55534f,0xd8cfba].map(c=>new Color(c));
  for(let i=0;i<5200&&stones.length<1500;i++){
    const x=rng.range(BEACH.x0+4,BEACH.x1),z=rng.range(BEACH.z0,BEACH.z1),y=soil(x,z);if(beachInside(x,z)<.5||y<-.35)continue;
    const keep=.10+.9*Math.exp(-(((y-1.22)/.32)**2))+.6*Math.exp(-(((y-.42)/.16)**2));if(!rng.chance(keep))continue;
    const s=.020+.062*rng.range(0,1)**3;stones.push(at(x,top(x,z)+.2*s,z,rng.range(0,6.3),{sx:s*1.35,sy:s*.62,sz:s,roll:rng.range(-.2,.2)}));
    tint.push(rng.pick(tones).clone().multiplyScalar(rng.range(.75,1.1)*(y<.2?.5:1)));
  }
  const pebble=new IcosahedronGeometry(1,1).deleteAttribute('uv');
  close.add(scatter('port:beach-stones',pigment(pebble,0xffffff),portMaterial('fieldstone',.88),stones,{colors:tint,max:75}));yield;
  // A clump of sea grass and wrack: flat ribbons lying over one another.
  const ribs=[];
  for(let k=0;k<13;k++){
    const a=rng.range(0,6.3),long=rng.range(.18,.46),wide=rng.range(.003,.007),bend=rng.range(-1.4,1.4),bx=rng.range(-.16,.16),bz=rng.range(-.10,.10),lift=rng.range(.008,.05);
    ribs.push(surface(5,1,(u,v)=>{const t=a+bend*v,r=long*v;return [bx+r*Math.cos(t)-(u-.5)*wide*Math.sin(t)*2,.006+lift*Math.sin(v*3.1),bz+r*Math.sin(t)+(u-.5)*wide*Math.cos(t)*2,0]},'inside'));
  }
  const clump=mergeGeometries(ribs);clump.deleteAttribute('inside');
  for(let i=0;i<1400&&weeds.length<330;i++){
    const x=rng.range(BEACH.x0+8,BEACH.x1),z=rng.range(BEACH.z0,BEACH.z1),y=soil(x,z),line=.80+.10*Math.sin((z-oz)*.83+.7*Math.sin((z-oz)*.31));
    if(beachInside(x,z)<.4||!(Math.abs(y-line)<.055||Math.abs(y-line+.36)<.02&&rng.chance(.5)))continue;
    weeds.push(at(x,top(x,z)+.012,z,rng.range(0,6.3),{sx:rng.range(.7,1.5),sy:rng.range(.8,2),sz:rng.range(.7,1.4)}));wtint.push(new Color(rng.pick([0x5a4722,0x3b3018,0x6e5a34,0x43451f])).multiplyScalar(rng.range(.7,1.1)));
  }
  close.add(scatter('port:beach-weed',pigment(clump,0xffffff),portMaterial('burlap',.8),weeds,{colors:wtint,max:85}));yield;

  // Her keel lies in the shingle; forward she is still afloat.
  const keel=soil(HULL.x,HULL.z)+.10,placed=[at(HULL.x,keel,HULL.z,HULL.yaw,{pitch:HULL.pitch})];
  for(const m of spread('port:beach-trireme',fine,placed,{tier:'near',reach:62,cast:true}))close.add(m);
  for(const m of spread('port:beach-trireme-far',plain,placed,{tier:'far',reach:62,cast:true}))close.add(m);
  for(const m of spread('port:beach-boat',ship('boat',{seed:.55}),[at(BOAT.x,soil(BOAT.x,BOAT.z)+.36,BOAT.z,BOAT.yaw,{pitch:.083,roll:.09})],{max:300,cast:true}))close.add(m);
  yield;
  gear(add,top);yield;
  fires(add,top);
  return time=>{clock.value=time%4096};
}

function gear(add,top){
  const sails=[],k=trays('zea-beach'),at=(x,z,h=0)=>[x-ox,top(x,z)+h,z-oz],{rng}=k;
  // An oar four and a half metres long, with a leaf blade. `left` is the length that is left of it.
  const oar=(x,z,yaw,{h=.04,left=4.4,c='pine',tip=0}={})=>{
    const dx=Math.sin(yaw),dz=Math.cos(yaw),end=(t,up=0)=>at(x+dx*t,z+dz*t,h+up);
    k.rod('wood',end(-2.2),end(-2.2+Math.min(left,3.6),tip),.030,c,7,.038);
    if(left>3.6)k.rod('wood',end(1.35,tip),end(-2.2+left,tip),.085,rng.pick([c,'madder','blue']),6,.034);
    else for(const s of [-.4,.5])k.rod('wood',end(-2.2+left-.05),end(-2.2+left+.22,.03+.05*s),.004,'almond',4,.016);
  };
  // Two heaps of oars side by side; one can walk over them.
  for(const o of OARS)for(let i=0;i<17;i++){
    const row=i<8?0:i<14?1:2,n=[8,6,3][row],j=i-[0,8,14][row],u=(j-(n-1)/2)*.17,c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    oar(o.x+u*c+.06*s*(j%3),o.z-u*s,o.yaw+(rng.chance(.5)?0:Math.PI)+rng.range(-.025,.025),{h:.05+.075*row,c:rng.pick(['pine','almond','ochre'])});
  }
  // The clerk's rows. First the wooden gear: broken oars, short ones, two steering oars, ladders, poles.
  let x=ROWS.x0;
  for(let i=0;i<9;i++,x+=.62)oar(x,ROWS.z0+1.75,rng.range(-.05,.05),{left:rng.range(1.3,3.4),c:rng.pick(['pine','almond','oak'])});
  x+=.3;for(const s of [0,.7]){const z=ROWS.z0+1.6;k.rod('wood',at(x+s,z-1.7,.06),at(x+s,z+1.1,.07),.05,'oak',8);k.add('wood',bladeOf(.36,1.25),'madder',at(x+s,z+1.5,.07),[0,0,0]);k.rod('wood',at(x+s-.02,z-1.2,.06),at(x+s+.5,z-1.2,.09),.02,'oak')}
  x+=1.75;{const z=ROWS.z0+1.6;for(const s of [-.19,.19])k.rod('wood',at(x+s,z-1.7,.05),at(x+s,z+1.7,.05),.03,'pine');for(let i=0;i<9;i++)k.rod('wood',at(x-.19,z-1.5+.37*i,.055),at(x+.19,z-1.5+.37*i,.055),.018,'oak',6)}
  x+=.75;for(const s of [0,.16,.32])k.rod('wood',at(x+s,ROWS.z0-.2,.05),at(x+s,ROWS.z0+3.4,.05),.032,'almond',7);
  // Then what hangs: the girding cable, a sail in its roll, ropes, two anchors.
  x+=1.5;coilAt(k,x,ROWS.z0+1.0,.62,at,5,3,.034);coilAt(k,x+.15,ROWS.z0+2.6,.36,at,3,2,.022,'tar');
  x+=1.35;k.rod('cloth',at(x,ROWS.z0+.3,.17),at(x+.15,ROWS.z0+3.0,.17),.17,'flax',10,.15);for(const t of [.8,1.6,2.4])k.turn('rope',[[.168,-.02],[.185,0],[.168,.02]],'rope',at(x+.055*t,ROWS.z0+t,.17),[Math.PI/2,0,0],12);
  x+=1.2;for(const z of [ROWS.z0+.9,ROWS.z0+2.4]){k.box('stone',.92,.17,.20,'stone',at(x,z,.13),[0,1.2,.05]);k.rod('wood',at(x-.45,z-.16,.24),at(x+.65,z+.24,.10),.045,'oak');k.rod('wood',at(x+.62,z+.0,.05),at(x+.70,z+.55,.20),.035,'oak')}
  // The clerk's folding stool and his box.
  const s0=at(-6646.3,3848.0);k.move(new Matrix4().makeTranslation(...s0));stool(k,0,0,.42);k.box('wood',.44,.26,.30,'oak',[.62,.13,.1],[0,.3,0]);k.move(new Matrix4());

  // The hauling cable from the stern over the heads of whoever passes, and
  // the wet anchor cable laid out in bights to dry.
  const b=CABLE.to,foot=top(b[0],b[2]),mid=t=>{const [x,y,z]=cableAt(t,foot);return [x-ox,y,z-oz]},B=mid(1);
  k.cord([0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1].map(mid),.030,'rope',30,7);
  k.cord([B,at(b[0]+.9,b[2]+.2,.35),at(b[0]+1.5,b[2]+.5,.04),at(b[0]+2.4,b[2]-.2,.03),at(b[0]+1.8,b[2]-.9,.03),at(b[0]+3.1,b[2]-.7,.03)],.030,'rope',30,7);
  {const pts=[],z0=3858.7;for(let i=0;i<=9;i++){const t=i%2,z=z0+i*.36,off=.22*Math.sin(i*2.3),slack=.10*Math.sin(i*1.7);
    for(const f of t?[1,.66,.33,0]:[0,.33,.66,1])pts.push(at(-6656.4+off*(1-f)+(4.5+slack)*f,z+.05*Math.sin(f*5+i),.03))}k.cord(pts,.030,'rope',260,6)}
  // Mooring lines from the bow of the boat.
  k.cord([at(BOAT.x+3.1,BOAT.z+.7,.75),at(BOAT.x+4.6,BOAT.z+1.0,.10),at(BOAT.x+6,BOAT.z+1.4,.03),at(BOAT.x+6.8,BOAT.z+1.3,.05)],.014,'rope',18,5);k.rod('wood',at(BOAT.x+6.8,BOAT.z+1.3,-.1),at(BOAT.x+6.9,BOAT.z+1.35,.38),.035,'oak');

  // A sail hung from a spar between two shear-legs, another spread on the stones.
  const c=Math.cos(SAIL.yaw),n=Math.sin(SAIL.yaw),on=(u,h,v=0)=>[SAIL.x+u*c+v*n-ox,top(SAIL.x,SAIL.z)+h,SAIL.z-u*n+v*c-oz];
  for(const e of [-1,1]){const u=e*SAIL.wide/2;for(const v of [-.55,.55])k.rod('wood',on(u+e*.05,-.35,v),on(u,3.25,-v*.10),.05,'almond',8,.06)}
  k.rod('wood',on(-SAIL.wide/2-.4,3.12),on(SAIL.wide/2+.4,3.16),.055,'pine',8);
  const hung=surface(16,26,(u,v)=>{const e=(u-.5)*(SAIL.wide-.3)*(1-.05*v),sag=.10*Math.sin(u*Math.PI*6)**2*(1-v),belly=.24*Math.sin(v*2.6)*Math.sin(u*3.1)+.06*Math.sin(u*21+v*3)*(.25+v),p=on(e,3.06-sag-SAIL.high*v*(1-.05*Math.cos(u*9)),belly);return [...p,0]},'inside');
  hung.deleteAttribute('inside');sails.push(tinted(hung,0xd6c7a8));
  for(let i=0;i<=8;i++){const u=(i/8-.5)*(SAIL.wide-.3);k.turn('rope',[[.060,-.012],[.074,0],[.060,.012]],'rope',on(u,3.11+.004*i),[0,SAIL.yaw,Math.PI/2],8)}
  const C=Math.cos(FLATSAIL.yaw),S=Math.sin(FLATSAIL.yaw),[fu,fv]=FLATSAIL.half;
  const flat=surface(18,24,(u,v)=>{const a=(u*2-1)*fu*(1+.04*Math.sin(v*7)),b=(v*2-1)*fv*(1+.05*Math.sin(u*9)),X=FLATSAIL.x+a*C+b*S,Z=FLATSAIL.z-a*S+b*C,f=.5+.5*Math.sin(a*5.1+1.7*Math.sin(b*2.2));return [X-ox,top(X,Z)+.018+.045*f*f*(.4+.6*Math.sin(b*3+a)**2),Z-oz,0]},'inside');
  flat.deleteAttribute('inside');sails.push(tinted(flat,0xcbb994));
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,1]])k.ball('stone',.12,'stone',at(FLATSAIL.x+a*fu*.95*C+b*fv*.95*S,FLATSAIL.z-a*fu*.95*S+b*fv*.95*C,.09),[1.2,.7,1]);

  // A handcart with water jars, and the jars of a second seller on the ground.
  const jar=(p,r=[0,0,0],s=1,col='clay')=>{k.turn('clay',[[0,0],[.05,.0],[.07,.03],[.15,.16],[.175,.29],[.15,.40],[.07,.47],[.055,.53],[.078,.56],[.060,.555],[.04,.50],[0,.48]],col,p,r,14,s)};
  k.move(new Matrix4().makeRotationY(CART.yaw).setPosition(CART.x-ox,top(CART.x,CART.z),CART.z-oz));
  for(const e of [-1,1]){k.rod('wood',[e*.50,.40,0],[e*.555,.40,0],.40,'oak',20);k.rod('wood',[e*.44,.40,0],[e*.62,.40,0],.055,'dark',8);k.rod('wood',[e*.36,.56,-.8],[e*.30,.62,1.5],.032,'almond',7);k.box('wood',.04,.20,1.5,'pine',[e*.40,.70,-.12])}
  k.rod('wood',[-.5,.40,0],[.5,.40,0],.035,'oak');k.box('wood',.82,.045,1.5,'pine',[0,.585,-.12]);k.box('wood',.82,.2,.04,'pine',[0,.70,-.86]);k.rod('wood',[-.33,.62,1.42],[.33,.62,1.42],.022,'almond');k.rod('wood',[.2,.58,.62],[.22,-.02,.70],.028,'oak');
  for(const [u,v] of [[-.2,-.6],[.2,-.58],[-.19,-.16],[.21,-.13],[0,.28]])jar([u,.61,v],[0,u*9,0],.98,v>0?'buff':'clay');
  k.move(new Matrix4());
  for(const [x,z] of [[-6648.0,3860.1],[-6647.5,3859.8],[-6647.75,3860.5]])jar(at(x,z,-.02),[.04,x,-.03],1,'buff');

  // Along the hull: shields leaning, sacks, a basket, a bucket, a mallet's worth of chips.
  for(const [x,z,t] of [[-6655.6,3854.75,.32],[-6656.6,3854.7,.26],[-6657.55,3854.8,.36]])k.turn('metal',[[0,.10],[.20,.088],[.37,.045],[.40,.02],[.455,.012],[.455,0],[0,.02]].reverse(),'bronze',at(x,z,.42),[Math.PI/2-t,0,0],26),k.turn('clay',[[.20,.092],[.26,.080],[.26,.086],[.20,.098]],'black',at(x,z,.42),[Math.PI/2-t,0,0],26),k.turn('clay',[[.40,.030],[.45,.022],[.45,.030],[.40,.036]],'madder',at(x,z,.42),[Math.PI/2-t,0,0],26);
  for(const [x,z,y,h] of [[-6653.9,3854.9,.3,0],[-6653.2,3855.1,1.2,0],[-6653.6,3855.0,.8,.26]])sack(k,...at(x,z,h),y,rng.pick(['sack','barley']),.9);
  for(const [x,z] of [[-6644.9,3860.4],[-6649.9,3873.7],[-6639.5,3874.3]]){k.turn('wood',[[0,.01],[.17,.01],[.19,.07],[.20,.12],[.23,.20],[.22,.215],[.19,.10],[0,.05]],'willow',at(x,z,-.01),[0,0,0],16);k.ball('food',.12,'barley',at(x,z,.13),[1.3,.5,1.3])}
  for(const m of k.done()){const o=add(new Mesh(m.geometry,m.material),true);o.name='port:beach-'+m.key}
  add(new Mesh(mergeGeometries(sails),sailMaterial()),true).name='port:beach-sails';
}
const tinted=(g,c)=>pigment(g,c);
const bladeOf=(w,l)=>{const g=surface(6,2,(u,v)=>[(u-.5)*w*Math.sin(.35+v*2.3),.025*(1-Math.abs(u*2-1)),(v-.5)*l,0],'inside');g.deleteAttribute('inside');return g};
function coilAt(k,x,z,r,at,turns,layers,thick,c='rope'){k.move(new Matrix4().makeTranslation(...at(x,z,.0)));coil(k,0,0,r,turns,layers,thick,c);k.move(new Matrix4())}

// Breakfast. A ring of beach stones, split wood, a pot on three of the stones.
function fires(add,top){
  const k=trays('zea-fires');
  FIRES.forEach(([x,z],f)=>{
    const y=top(x,z);k.move(new Matrix4().makeRotationY(f*1.9).setPosition(x-ox,y,z-oz));
    for(let i=0;i<9;i++){const a=i/9*6.283,r=.36+.03*Math.sin(i*5);k.ball('stone',.10+.025*Math.sin(i*3+f),i%3?'stone':'dark',[r*Math.cos(a),.05,r*Math.sin(a)],[1.1,.85,1],[i,i*2,0])}
    for(let i=0;i<5;i++){const a=i*1.3;k.rod('wood',[.30*Math.cos(a),.04,.30*Math.sin(a)],[-.12*Math.cos(a),.11+.02*i,-.12*Math.sin(a)],.024,'tar',6)}
    if(f<2){for(const e of [0,2.1,4.2])k.rod('metal',[.42*Math.cos(e),0,.42*Math.sin(e)],[.12*Math.cos(e),.42,.12*Math.sin(e)],.012,0x35302b,6);k.turn('clay',[[0,.36],[.12,.37],[.185,.45],[.19,.54],[.13,.62],[.15,.66],[.135,.665],[.11,.62],[0,.60]],'black',[0,0,0],[0,0,0],18)}
  });
  for(const m of k.done()){const o=add(new Mesh(m.geometry,m.material),true);o.name='port:beach-fire-'+m.key}
  const flame=mergeGeometries(makeTempleFlameVanes(.44,.46,0,.06,0).map(g=>g.index?g.toNonIndexed():g)),o=new InstancedMesh(flame,getTempleFlameMaterial(),FIRES.length),q=new Quaternion(),one=new Vector3(1,1,1);
  FIRES.forEach(([x,z],i)=>o.setMatrixAt(i,new Matrix4().compose(new Vector3(x-ox,top(x,z),z-oz),q.setFromAxisAngle(new Vector3(0,1,0),i*2),one)));
  o.computeBoundingSphere();o.name='port:beach-flames';declareRole(o,{look:'fireBasket'});add(o);
}
