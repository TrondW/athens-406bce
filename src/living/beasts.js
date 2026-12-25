// Donkeys, mules, horses, oxen, goats, sheep, dogs and birds that move.
// The bodies are the city's scans. Every point knows which leg, neck, ear or
// tail it belongs to, worked out once from where it lies on the body. A planted
// hoof travels back exactly as fast as the animal goes forward, so it stays put.
//
// Donkeys and mules carried the city's goods and few people owned a horse
// (Aristophanes, Clouds 12-32). Sheep and goats were white, brown and black.
// How many stood where is conjecture.
import {createShyness} from './shy.js';
import {at as addressOf} from '../core/address.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {lighter as lod,lodReady} from './people-lod.js';
import {eyeGL,lidGL,flowGL,hairGL,sheenGL,wetGL} from './hair-coat.js';
import {soften,level} from './soften.js';
import {seedOf} from './folk-feet.js';

const base='/external_assets/pbr/models/animals/';
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const wrap=a=>a-Math.PI*2*Math.round(a/(Math.PI*2)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// hind, fore: where the feet stand (z). belly, pivot: heights at which a leg
// leaves the body and swings. neck: [y,z,length] hinge. swing: half a stride.
const four={duty:.64,birds:false};
export const kinds={
  horse_standing:{...four,size:1.20,hind:-.52,fore:.27,belly:.62,pivot:1.0,neck:[.98,.30,.42],swing:.34,lift:.10,tail:-.68,tailTop:.95,ears:1.49,wide:.24,back:1.10,half:.80,look:.55,mane:true},
  donkey_standing:{...four,lie:[.36,.425,.045,-1],fold:[.05,.14],size:1.22,hind:-.37,fore:.14,belly:.41,pivot:.74,neck:[.74,.16,.32],swing:.25,lift:.07,tail:-.475,tailTop:.72,ears:.985,wide:.19,half:.56,look:.6},
  donkey_laden:{...four,size:1.22,hind:-.38,fore:.14,belly:.41,pivot:.74,neck:[.76,.14,.34],swing:.25,lift:.07,tail:-.50,tailTop:.70,ears:1.06,wide:.19,half:.58,look:.6},
  ox_draft:{...four,size:.98,hind:-.62,fore:.22,belly:.47,pivot:1.0,neck:[.98,.30,.40],swing:.30,lift:.08,tail:-.76,tailTop:.95,ears:9,wide:.36,half:.82,look:.35},
  goat_standing:{...four,lie:[.24,.30,.030,-1],fold:[.035,.09],size:1,hind:-.31,fore:.09,belly:.30,pivot:.55,neck:[.55,.12,.24],swing:.17,lift:.06,tail:-.385,tailTop:.55,ears:9,wide:.14,half:.44,look:.8},
  goat_grazing:{...four,size:1.12,hind:-.25,fore:.09,belly:.27,pivot:.47,neck:[.46,.14,.24],swing:.15,lift:.05,tail:-.33,tailTop:.49,ears:9,wide:.12,half:.45,look:.35,graze:true},
  sheep_alert:{...four,lie:[.19,.215,.030,-1],fold:[.05,.07],size:.98,hind:-.30,fore:.13,belly:.21,pivot:.46,neck:[.50,.12,.20],swing:.15,lift:.045,tail:-9,tailTop:0,ears:9,wide:.18,half:.42,look:.6},
  sheep_grazing:{...four,size:.98,hind:-.30,fore:.13,belly:.21,pivot:.46,neck:[.47,.16,.24],swing:.15,lift:.045,tail:-9,tailTop:0,ears:9,wide:.18,half:.45,look:.3,graze:true},
  dog_standing:{...four,size:.94,hind:-.22,fore:.17,belly:.28,pivot:.42,neck:[.46,.18,.12],swing:.15,lift:.05,tail:-.265,tailTop:.36,ears:9,wide:.11,half:.36,look:.9,roams:true},
  chicken_stand:{...four,duty:.6,size:.86,hind:.07,fore:.07,belly:.125,pivot:.15,neck:[.15,.06,.02],swing:.05,lift:.03,tail:-9,tailTop:0,ears:9,wide:.07,half:.18,look:.5,birds:true},
  pigeon_perched:{...four,duty:.6,size:1.02,hind:.04,fore:.04,belly:.04,pivot:.055,neck:[.055,.03,.012],swing:.022,lift:.014,tail:-9,tailTop:0,ears:9,wide:.05,half:.13,look:.6,birds:true},
  dog_resting:{rest:true,size:.94,neck:[.24,.12,.16],look:.45,half:.3},cat_resting:{rest:true,size:1,neck:[9,9,1],look:0,half:.2},
};
// Coats: colour, how far it replaces the scan's own, darkness of legs and mane.
const coats={
  horse_standing:[[.115,.043,.020,.92,.85],[.17,.075,.034,.92,.35],[.045,.024,.015,.92,.8],[.36,.32,.27,.95,.25],[.21,.12,.06,.92,.7]],
  donkey_standing:[[.20,.165,.135,.96,.25],[.155,.112,.080,.96,.3],[.25,.205,.155,.96,.2],[.095,.070,.052,.96,.2]],
  donkey_laden:[[.17,.125,.092,.80,.2],[.21,.175,.142,.90,.2],[.12,.082,.056,.90,.2]],
  ox_draft:[[.31,.205,.120,.80,0],[.185,.085,.042,.90,0],[.42,.33,.23,.80,0]],
  goat_standing:[[.10,.055,.030,.80,0],[.036,.027,.022,.90,0],[.24,.155,.085,.85,0],[.40,.33,.24,.85,0]],
  goat_grazing:[[.21,.125,.065,.92,.2],[.062,.040,.028,.92,.1],[.47,.41,.32,.85,0],[.30,.205,.12,.92,.3]],
  sheep_alert:[[.50,.44,.34,.75,0],[.42,.34,.24,.80,0],[.47,.42,.33,.75,0],[.115,.075,.050,.92,.4]],
  sheep_grazing:[[.50,.44,.34,.75,0],[.42,.34,.24,.80,0],[.47,.42,.33,.75,0],[.115,.075,.050,.92,.4]],
  dog_standing:[[.24,.14,.07,.85,0],[.075,.047,.030,.92,0],[.33,.25,.165,.90,0],[.15,.10,.065,.92,0]],
  dog_resting:[[.24,.14,.07,.85,0],[.33,.25,.165,.90,0],[.075,.047,.030,.92,0]],
  cat_resting:[[.17,.135,.095,.90,0],[.20,.17,.13,.92,0]],
  hen:[[.22,.095,.040,.90,0],[.13,.060,.030,.92,0],[.42,.33,.22,.9,0],[.050,.040,.034,.9,0]],
  cock:[[1,1,1,0,0]],
  pigeon_perched:[[1,1,1,0,0],[.40,.40,.41,.55,0],[.17,.18,.20,.45,0],[.62,.60,.56,.85,0]],
};

const head=/* glsl */`
  attribute vec4 place,move,build,coat,feet;
  attribute vec4 rig; // leg 0-3, share of leg, share of neck, tail
  attribute vec2 mark; // ear, dark or bare
  uniform vec4 beastLeg; // swing, lift, duty, pivot
  uniform vec4 beastNeck; // y, z, tail top, hind z
  uniform vec4 beastLie; // joint that folds, how far the body sinks, thickness of the leg, which way the forefoot goes
  uniform vec4 beastFold; // fore z, sideways, forward, foot length
  uniform float beastTime;
  varying vec3 vBeast,vCoat;varying vec4 vMark;
  vec3 bp,bn;
  #ifdef SHORT_COAT
  uniform vec4 beastHair;varying vec3 vFlow;varying vec4 vLies;${flowGL}
  #endif
  void turnX(inout vec3 v,float a){float s=sin(a),c=cos(a);v=vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
  void turnY(inout vec3 v,float a){float s=sin(a),c=cos(a);v=vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);}
  void beastPose(){
    vec3 p=position,n=normal;
    #ifdef SHORT_COAT
    // The hair lies back over the ribs, down the neck and the legs, forward on the face.
    {float f=smoothstep(beastHair.x-.05,beastHair.x+.05,p.z)*step(.5,rig.z),k=(1.-f)*smoothstep(.05,.5,rig.z),d=(1.-f)*(1.-k)*smoothstep(.12,.45,rig.y);vLies=vec4(max(0.,1.-f-k-d),k,d,f);vFlow=hairWay(vLies);}
    #endif
    vBeast=position;vCoat=coat.rgb;vMark=vec4(mark.y,coat.a,build.y,feet.z);
    float seed=build.y*6.283,go=move.y;
    // Ears turn to a sound now and then, one at a time.
    float ear=pow(max(0.,sin(beastTime*(.7+.3*build.y)+seed+(p.x>0.?1.9:0.))),24.);
    p.z-=mark.x*ear*.045;p.x+=mark.x*ear*.03*sign(p.x);
    // A hen is the cock without his tail and most of his comb.
    if(feet.y>.5){
      float t=smoothstep(.0,-.05,p.z)*smoothstep(.17,.23,p.y);p.z=mix(p.z,-.02+(p.z+.02)*.42,t);p.y=mix(p.y,.22+(p.y-.22)*.42,t);
      p.y=min(p.y,.415+(p.y-.415)*.25);p.y=mix(p.y,.24+(p.y-.24)*.86,smoothstep(.24,.3,p.y));
    }
    // Tail.
    float flick=.35+.65*pow(max(0.,sin(beastTime*.55+seed*3.)),6.);
    p.x+=rig.w*rig.w*build.z*sin(beastTime*(2.1+build.z*4.)+seed-rig.w*1.4)*flick;
    // Neck and head bend from the withers. Breath moves the flanks.
    float bend=rig.z,nod=sin(6.2832*(2.*move.x+.1))*.05*go;
    vec3 hinge=vec3(0.,beastNeck.x,beastNeck.y);
    p-=hinge;turnX(p,(move.z+nod)*bend);turnY(p,move.w*bend);p+=hinge;
    turnX(n,(move.z+nod)*bend);turnY(n,move.w*bend);
    #ifdef SHORT_COAT
    turnX(vFlow,(move.z+nod)*bend);turnY(vFlow,move.w*bend);
    #endif
    // At rest the breath is slow and deep.
    p.x*=1.+(1.-rig.y)*(1.-bend)*mix(.012*sin(beastTime*1.7+seed),.022*sin(beastTime*1.15+seed),feet.x);
    // Lying down: the body sinks to the ground, the lower legs fold at knee and
    // hock. Sheep, goats and donkeys tuck the forefeet back under the chest.
    // The hind feet point forward. For the dog there is a scan of its own.
    if(feet.x>.5){
      float yk=beastLie.x,up=max(p.y-beastLie.y,.006);vec3 q=vec3(p.x,up,p.z),m=n;
      // Belly wool spreads on the ground; a tail lies behind.
      q.z-=rig.w*max(0.,beastLie.y+.012-p.y)*.8;q.y+=rig.w*.012;
      if(rig.x>-.5){
        float whole=clamp((beastLeg.w-position.y)/beastLeg.w,.0001,1.),part=clamp(rig.y/whole,0.,1.),front=step(.5,mod(rig.x,2.)),way=mix(1.,beastLie.w,front);
        float at=mix(beastNeck.w,beastFold.x,front),off=p.z-at,low=yk-p.y,high=clamp((beastLeg.w-p.y)/(beastLeg.w-yk),0.,1.);
        float zk=at+front*beastFold.z*high,out_=sign(p.x)*beastFold.y*high*mix(1.,.55,front);
        // Above the joint: straight down. Below: along the ground.
        vec3 above=vec3(p.x+out_,max(beastLie.z+(p.y-yk)*(beastLeg.w-beastLie.y-beastLie.z)/(beastLeg.w-yk),.004),zk+off),below=vec3(p.x+out_,max(beastLie.z+way*off,.003),zk+way*low);
        float bent=smoothstep(-.18*yk,.18*yk,low);
        q=mix(q,mix(above,below,bent),part);m=mix(n,mix(n,vec3(n.x,way*n.z,-way*n.y),bent),part);
      }
      p=q;n=normalize(m+vec3(0.,.0001,0.));
    }
    // Four beats: near hind, near fore, off hind, off fore.
    if(rig.x>-.5&&feet.x<.5){
      float order=rig.x<.5?0.:rig.x<1.5?.25:rig.x<2.5?.5:.75,t=fract(move.x+order),d=beastLeg.z,dz,up=0.;
      if(t<d)dz=1.-2.*t/d;else{float s=(t-d)/(1.-d);up=sin(3.14159*s)*go;dz=-1.+2.*s*s*(3.-2.*s);}
      float w=rig.y;
      p.z+=dz*beastLeg.x*w*go;
      // The knee leads, the hock trails.
      float knee=w*(1.-w)*4.,fore=mod(rig.x,2.);
      p.z+=up*beastLeg.y*knee*(fore>.5?.75:.35);p.y+=up*beastLeg.y*w*w*(fore>.5?1.:.8);
      p.z-=up*beastLeg.y*.55*smoothstep(.86,1.,w);
    }
    // Weight goes from side to side and rises over the planted legs.
    float loose=1.-smoothstep(0.,1.,rig.y);
    p.y+=loose*beastLeg.y*.13*sin(12.566*move.x)*go;
    p.x+=loose*(.02*sin(6.2832*move.x)*go+.007*(1.-go)*sin(beastTime*.45+seed))*beastLeg.w;
    p*=build.x;
    turnX(p,build.w);turnX(n,build.w);turnY(p,place.w);turnY(n,place.w);
    #ifdef SHORT_COAT
    turnX(vFlow,build.w);turnY(vFlow,place.w);vFlow=normalMatrix*vFlow;
    #endif
    bp=p+place.xyz;bn=n;
  }`;
const paint=/* glsl */`
  varying vec3 vBeast,vCoat;varying vec4 vMark;
  uniform vec3 beastFur; // mean brightness, wool, strands
  uniform vec4 beastEye[2]; // where the eyes are, and how large
  #ifdef SHORT_COAT
  uniform vec4 beastHair;uniform float beastTop;${hairGL}
  #endif
  float bh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float bn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const furry=/* glsl */`
  #include <map_fragment>
  {
    vec3 was=diffuseColor.rgb;float lum=dot(was,vec3(.3,.59,.11))/beastFur.x,close=1.-smoothstep(.004,.016,fwidth(vBeast.y)+fwidth(vBeast.z));
    vec3 q=vBeast+vMark.z*7.;
    float patchy=bn3(q*vec3(7.,6.,5.)),hair=bn3(vBeast*vec3(150.,70.,46.)+vMark.z)*.6+bn3(vBeast*vec3(320.,150.,90.))*.4;
    #ifdef SHORT_COAT
    // The scan's colour is blotched as if modelled by hand; half of it is enough.
    lum=mix(1.,lum,.75);
    float wide=fwidth(vBeast.x)+fwidth(vBeast.y)+fwidth(vBeast.z),coarse=1.-smoothstep(.008,.022,wide),fine=1.-smoothstep(.0022,.0060,wide),horn=1.-smoothstep(beastHair.y-.006,beastHair.y+.004,vBeast.y);
    // Ears and horns are bare or nearly so.
    float bare=smoothstep(beastTop,beastTop+.05,vBeast.y)*step(beastHair.x-.12,vBeast.z);
    hair=coarse>.01?mix(hairAt(vBeast,fine),.5,.85*bare):.5;hairLift=mix(.5,hair,coarse*(1.-horn));hairSheen=beastHair.z*(1.-horn);
    #endif
    vec3 dyed=vCoat*clamp(lum,.25,2.1);
    if(beastFur.y>.5){
      // Locks of wool, dark between.
      float lock=bn3(vBeast*46.+bn3(vBeast*21.)*2.5),fine=bn3(vBeast*150.);
      dyed=vCoat*mix(1.,clamp(lum,.4,1.6),.06); // the scan's own patches end at hard edges
      dyed*=(.60+.62*smoothstep(.18,.75,lock))*(.86+.28*fine*close)*(.86+.2*smoothstep(.2,.45,vBeast.y));
    }else dyed*=(.86+.28*patchy)*mix(1.,.76+.48*hair,close);
    diffuseColor.rgb=mix(was,dyed,vMark.y);
    // Dark points, or the bare skin of a sheep's face and legs.
    if(vMark.x>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.014,.011)*(.6+.8*hair),vMark.x*vMark.w);
    if(vMark.x<0.)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.27,.19,.125),vCoat*.5,step(vCoat.r,.2))*(.7+.6*hair)*clamp(.55+.45*lum,.5,1.3),-vMark.x);
    // Dark bare skin about the eyes, drawn out to the corners.
    if(beastEye[0].w>0.){
      vec3 e=(vBeast-(vBeast.x>(beastEye[0].x+beastEye[1].x)*.5?beastEye[0].xyz:beastEye[1].xyz))/beastEye[0].w;
      float along=dot(e.zy,vec2(.88,-.47)),over=dot(e.zy,vec2(.47,.88)),d=length(vec3(along*.66,over*(over>0.?.92:1.10),e.x*.5)),crease=exp(-pow((d-1.42)/.10,2.))*step(0.,over);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.30*crease),vec3(.018,.012,.010),.92*(1.-smoothstep(.98,1.30,d)));
    }
    diffuseColor.rgb*=mix(1.,.62,smoothstep(.09,.0,vBeast.y)*step(.5,beastFur.z));
    #ifdef SHORT_COAT
    // Hooves with a pale, worn rim; dust on the legs and under the belly.
    vec3 hoof=vec3(.055,.042,.032)*(.7+.4*bn3(vec3(vBeast.x*130.,vBeast.y*9.,vBeast.z*130.))+.2*fine*sin(vBeast.y*620.));
    hoof=mix(hoof,vec3(.17,.135,.095),.75*(1.-smoothstep(.006,.015,vBeast.y+.006*bn3(vBeast*vec3(150.,0.,150.)))));diffuseColor.rgb=mix(diffuseColor.rgb,hoof,horn);
    float dirt=beastHair.w*smoothstep(.40,.03,vBeast.y)*smoothstep(.16,.72,.62*bn3(q*vec3(26.,15.,26.))+.38*bn3(q*90.)+.12);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.225,.15),clamp(dirt*(1.15-.5*hairLift),0.,.8));hairSheen*=1.-min(1.,dirt*1.2);
    #else
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.16),.18*smoothstep(.26,.03,vBeast.y)*beastFur.z);
    #endif
  }`;

function posed(m,uniforms,key,coat,eye=null){
  const hairy=key==='short';if(hairy)m.defines={...m.defines,SHORT_COAT:''};
  const lit=!m.isMeshDepthMaterial;
  m.onBeforeCompile=q=>{
    Object.assign(q.uniforms,uniforms);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\n'+head);
    if(lit)q.vertexShader=q.vertexShader.replace('#include <beginnormal_vertex>','beastPose();vec3 objectNormal=bn;\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(1.,0.,0.);\n#endif');
    q.vertexShader=q.vertexShader.replace('#include <begin_vertex>',(lit?'':'beastPose();')+'vec3 transformed=bp;');
    if(coat)q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\n'+paint).replace('#include <map_fragment>',furry);
    if(hairy)q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(hairSheen>.001)normal=hairTilt(-vViewPosition,normal,.0011*vec2(dFdx(hairLift),dFdy(hairLift)),faceDirection);').replace('#include <aomap_fragment>',sheenGL+'\n#include <aomap_fragment>');
    // The scans' eyes had a white spot painted in: painted anew, dark and wet.
    if(eye)q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',eyeGL(eye).replace('EYE_UV','vMapUv')+lidGL.replace('EYE_UV','vMapUv')).replace('#include <common>','#include <common>\nvarying vec3 vCoat;float lidded=0.;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,lidded);').replace('#include <aomap_fragment>',wetGL);
  };
  m.customProgramCacheKey=()=>'beast/'+key;m.userData.keepShader=true;return m;
}

/** The mean brightness of a coat picture, in linear light. */
function brightness(map){
  try{
    const c=new OffscreenCanvas(32,32),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(map.image,0,0,32,32);
    const d=g.getImageData(0,0,32,32).data;let s=0,n=0;
    for(let i=0;i<d.length;i+=4){const v=[0,1,2].map(k=>(d[i+k]/255)**2.2),l=.3*v[0]+.59*v[1]+.11*v[2];if(l>.004){s+=l;n++}}
    return s/(n||1);
  }catch{return .2}
}
/** Corrections to the scans: ancient goats had no ibex horns, cattle no hump. */
function mend(id,g){
  const p=g.attributes.position;
  const each=f=>{for(let i=0;i<p.count;i++){const v=f(p.getX(i),p.getY(i),p.getZ(i));if(v)p.setXYZ(i,...v)}};
  if(/^sheep/.test(id))soften(g,([x,y,z])=>smooth(.12,.19,y)*(1-smooth(.30,.40,y))*.85,16);
  if(id==='ox_draft')each((x,y,z)=>{
    const line=1.10,hump=smooth(-.30,-.05,z)*(1-smooth(.36,.46,z));
    if(y>line&&hump>0)return [x,y-(y-line)*.55*hump,z];
    if(z>.44&&y>1.16&&Math.abs(x)>.09)return [Math.sign(x)*(.09+(Math.abs(x)-.09)*.74),1.16+(y-1.16)*.62,z];
  });
  // The scan's beard was as long as the neck: a tuft of a hand's length is enough.
  if(id==='goat_standing')each((x,y,z)=>{
    const w=(1-smooth(.54,.58,y))*smooth(.215,.245,z);if(!w)return;
    const low=.575-(.575-y)*.40;return [x*(1-.45*w*smooth(0,.12,.575-y)),y+(low-y)*w,z];
  });
  if(id==='goat_standing')each((x,y,z)=>{
    // Horns: everything behind the brow that lies outside the skull.
    const out=Math.max(y-.775,(Math.abs(x)-.085)*1.4,z<.235&&y>.70?.30-z-.06:0);
    if(y>.66&&z<.36&&out>0&&(y>.775||Math.abs(x)>.125||z<.20&&y>.69)){const s=Math.sign(x);return [s*.040+(x-s*.040)*.52,.765+(y-.765)*.62,.265+(z-.265)*.58]}
  });
}
/** The model's baskets lean out from the saddle, their feet 20 cm clear of the barrel. They hang upright against it, jars and all. */
export function hangPack(g){
  const p=g.attributes.position,n=g.attributes.normal,turn=.40,c=Math.cos(turn),s=Math.sin(turn);
  for(let i=0;i<p.count;i++){
    const side=Math.sign(p.getX(i))||1,x=Math.abs(p.getX(i))-.293,y=p.getY(i)-.895;p.setXY(i,side*(.318+x*c+y*s),.895-x*s+y*c);
    if(n){const u=n.getX(i)*side,v=n.getY(i);n.setXY(i,side*(u*c+v*s),-u*s+v*c)}
  }
}
function rigged(id,k,g,part){
  const p=g.attributes.position,n=p.count,rig=new Float32Array(4*n),mark=new Float32Array(2*n);
  for(let i=0;i<n;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),o=4*i;let leg=-1,w=0,neck=0,tail=0;
    const [ny,nz,nl]=k.neck;
    if(k.birds){
      neck=smooth(k.belly-.012,k.belly+.012,y);
      if(neck<1){leg=x>0?0:2;w=clamp((k.pivot-y)/k.pivot,0,1)*(1-neck)}
    }else{
      const along=(z-nz)*.80+(y-ny)*.60;
      if(z>nz-.08)neck=smooth(0,nl,along);
      if(part==='mane'&&z<nz)neck=0;
      if(!k.rest){
        if(z<k.tail&&y<k.tailTop+.04)tail=clamp((k.tailTop-y)/(k.tailTop-.1),0,1);
        else if(y<k.pivot&&neck<.4&&part!=='pack'){
          const mid=(k.hind+k.fore)/2,front=z>mid,f=front?k.fore:k.hind,span=(k.fore-k.hind);
          const reach=1-smooth(.20*span,.46*span,Math.abs(z-f)),side=smooth(.0,.42*k.wide,Math.abs(x)),low=1-smooth(k.belly*.86,k.belly*1.06,y);
          w=clamp((k.pivot-y)/k.pivot,0,1)*Math.max(low*(Math.abs(z-f)<.42*span?1:reach),reach*side)*(1-neck/.4);
          if(w>0)leg=(x>0?0:2)+(front?1:0);
        }
      }
    }
    rig.set([leg,w,neck,tail],o);
    if(y>k.ears&&!k.rest)mark[2*i]=smooth(k.ears,k.ears+.10,y);
    let dark=0;
    if(/^horse/.test(id))dark=part==='mane'?1:Math.max(1-smooth(.18,.46,y),z<k.tail?1:0,smooth(1.47,1.52,y)*.6);
    if(/^donkey/.test(id))dark=part==='mane'?1.6:tail>.55?1:0;
    if(/^goat/.test(id))dark=part==='mane'?0:.6*(1-smooth(.06,.2,y));
    if(/^sheep/.test(id)){const face=id==='sheep_alert'?smooth(.20,.30,z)*smooth(.605,.655,y+(z-.25)*.6):z>.33&&y<.50?smooth(.33,.38,z+(.46-y)*.35):0;dark=-Math.max(1-smooth(.155,.20,y),face)}
    mark[2*i+1]=dark;
  }
  g.setAttribute('rig',new T.BufferAttribute(rig,4));g.setAttribute('mark',new T.BufferAttribute(mark,2));
  g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
}
// Short coats, drawn hair by hair close by: where the head begins (z), how high
// the hoof is, how strong the sheen, how much dust.
const short={horse_standing:[.50,.055,1,.45],donkey_standing:[.45,.05,.35,.42],donkey_laden:[.42,.05,.35,.45],ox_draft:[.47,.06,.55,.40]};
const eyes=id=>/^goat/.test(id)?'goat':/^sheep/.test(id)?'sheep':/^(dog|cat)/.test(id)?'dog':/^(chicken|pigeon)/.test(id)?'bird':'horse';
const names=['place','move','build','coat','feet'];
function instanced(g,room){
  const out=new T.InstancedBufferGeometry();out.index=g.index;Object.assign(out.attributes,g.attributes);
  for(const n of names){const a=new T.InstancedBufferAttribute(new Float32Array(4*room),4);a.setUsage(T.DynamicDrawUsage);out.setAttribute(n,a)}
  out.instanceCount=0;out.boundingSphere=g.boundingSphere;return out;
}

/** Metres gone in one round of the four legs. */
export const stride=b=>2*b.k.swing*b.size/b.k.duty;
/** Where the shader has hoof n (near hind, near fore, off hind, off fore), before scaling. */
export function hoof(k,n,phase){
  const t=(phase+n*.25)%1,s=(t-k.duty)/(1-k.duty);
  return t<k.duty?{z:k.swing*(1-2*t/k.duty),lift:0}:{z:k.swing*(-1+2*s*s*(3-2*s)),lift:k.lift*Math.sin(Math.PI*s)};
}

export async function loadBeasts(){
  await lodReady;
  const group=new T.Group();group.name='beasts';const time={value:0},loader=new GLTFLoader(),species={};
  const nothing=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});nothing.userData.keepShader=true;
  await Promise.all(Object.entries(kinds).map(async([id,k])=>{
    const file=await loader.loadAsync(addressOf(base+id+'.glb')).catch(()=>null);if(!file)return;
    file.scene.updateMatrixWorld(true);
    const uniforms={beastTime:time,beastLeg:{value:new T.Vector4(k.swing??0,k.lift??0,k.duty??.6,k.pivot??0)},beastNeck:{value:new T.Vector4(k.neck[0],k.neck[1],k.tailTop??0,k.hind??0)},
      beastLie:{value:new T.Vector4(...(k.lie??[1,0,0,1]))},beastFold:{value:new T.Vector4(k.fore??0,...(k.fold??[0,0]),0)}};
    const list=[],seen=[new T.Vector4(),new T.Vector4()];let floor=0;
    file.scene.traverse(o=>{if(o.isMesh)list.push(o)});
    const s={id,k,near:[],levels:[],shade:null,n:[0,0,0],cast:0,room:96};
    for(const [i,o] of list.entries()){
      const g=o.geometry.clone().applyMatrix4(o.matrixWorld),name=(o.material.name??'').toLowerCase();
      if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);
      if(i===0){g.computeBoundingBox();floor=g.boundingBox.min.y}
      g.translate(0,-floor,0);g.deleteAttribute('tangent');
      if(/lid/.test(name))continue; // jagged caps: the lids are painted on the balls
      if(/eye/.test(name)){
        level(g,/^(dog|cat)/.test(id)?1.1:.35);
        if(!k.birds)level.last.forEach((f,j)=>seen[j].set(f.c.x,f.c.y,f.c.z,f.R));
      }
      if(/beard/.test(name))continue; // ragged cards; the scan has a beard of its own
      const part=/mane|beard/.test(name)?'mane':/eye/.test(name)?'eye':/attic/.test(name)?'pack':i===0?'body':'other';
      if(i===0)mend(id,g);if(id==='donkey_laden'&&/pannier|amphora/.test(name))hangPack(g);
      rigged(id,k,g,part);
      const from=o.material,coat=part==='body'||part==='mane';
      const m=new T.MeshStandardMaterial({map:from.map,normalMap:part==='body'&&!/^sheep/.test(id)?from.normalMap:null,color:from.map?0xffffff:from.color,
        roughness:part==='eye'?.14:/^sheep/.test(id)?.95:/^horse/.test(id)?.58:.84,metalness:0,side:part==='mane'?T.DoubleSide:T.FrontSide,alphaTest:part==='mane'?.4:0});
      if(m.map){m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=8}
      if(m.normalMap)m.normalScale.setScalar(short[id]?.35:.7);
      posed(m,{...uniforms,beastEye:{value:seen},beastFur:{value:new T.Vector3(part==='mane'?.05:brightness(from.map),+/^sheep/.test(id),k.birds||k.rest?0:1)},beastTop:{value:{horse_standing:1.52,donkey_standing:1.0,donkey_laden:1.09,ox_draft:1.17}[id]??9},beastHair:{value:new T.Vector4(...(short[id]??[0,0,0,0]))}},part==='eye'&&from.map?'eye-'+eyes(id):coat?short[id]&&part==='body'?'short':'coat':'plain',coat,part==='eye'&&from.map?eyes(id):null);
      const make=(g,level,name)=>{const mesh=new T.Mesh(instanced(g,s.room),m);mesh.name=`beast:${id}:${name}`;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.castShadow=false;mesh.userData.receiveShadow=true;mesh.visible=false;mesh.matrixAutoUpdate=false;group.add(mesh);(s.levels[level]??=[]).push(mesh);return mesh};
      make(g,0,part+i);
      if(part==='body'||part==='pack'||part==='mane'){
        if(part!=='mane')make(lod(g,part==='pack'?.5:.30),1,part+i+'-mid');
        if(part==='body'){
          const far=lod(g,.09);make(far,2,part+i+'-far');
          const mesh=new T.Mesh(instanced(lod(g,.16),s.room),nothing);mesh.name=`beast:${id}:shade`;mesh.frustumCulled=false;mesh.castShadow=mesh.userData.castShadow=true;mesh.receiveShadow=false;
          mesh.customDepthMaterial=posed(new T.MeshDepthMaterial({side:T.DoubleSide}),uniforms,'shade',false);
          mesh.userData.hasShadowCaster=()=>s.cast>0;mesh.onBeforeShadow=()=>{mesh.geometry.instanceCount=s.cast};mesh.onAfterShadow=()=>{mesh.geometry.instanceCount=0};
          group.add(mesh);s.shade=mesh;
        }
      }
    }
    // A hen is the cock without his tail, comb and colours.
    species[id]=s;
  }));
  return {group,species,time};
}

/** Where two oxen go before the ploughman, in metres of his own frame: x to his left, z ahead. */
export const TEAM={x:-.34,z:3.05,apart:.50};
/** What the animals do. placed: the city's list of {spec,instances}. */
export function createBeasts(kit,{placed=[],ground,hit,avoid=()=>false,roll=Math.random}){
  const {species,group,time}=kit,herd=[],led=[],solid=[];let serial=1e6;
  const pick=(id,seed)=>{const l=coats[id];return l[Math.floor(Math.abs(Math.sin(seed*91.7)*4e4)%1*l.length)]};
  function beast(id,x,z,yaw,seed,more={}){
    if(more.lies&&id==='dog_standing')id='dog_resting'; // there is a scan of a dog that lies
    const k=kinds[id],hen=id==='chicken_stand'&&more.hen;
    return {id,k,x,y:null,z,yaw,seed:Math.abs(Math.sin(seed*12.9898)*43758.5453)%1,size:k.size,coat:pick(hen?'hen':id==='chicken_stand'?'cock':id,seed),
      phase:Math.abs(Math.sin(seed*7.7))%1,go:0,speed:0,pitch:0,turn:0,wantPitch:0,wantTurn:0,rest:2*Math.abs(Math.sin(seed*3.1)),slope:0,wx:x,wz:z,home:[x,z],haste:0,fright:0,...more,hen};
  }
  const swap={chicken_peck:'chicken_stand',pigeon_pecking:'pigeon_perched'};
  for(const {id,instances} of placed)for(const [i,a] of instances.entries()){
    const to=swap[id]??id;if(!species[to])continue;
    const small=kinds[to].birds;
    herd.push({...beast(to,a.x,a.z,a.yaw??0,a.x*1.31+a.z*.77,{hen:id==='chicken_peck'||i%5>0,yoked:id==='ox_draft'&&i<2,yOff:small?0:Math.min(0,a.yOff??0)}),size:kinds[to].size*(a.sc??1)});
  }
  /** Place of an ox of a plough team; the ard of folk-props.js has the same measures. */
  function harness(b,p){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),h=p.look.tall,x=TEAM.x*h+b.team*TEAM.apart,z=TEAM.z*h;b.x=p.x+c*x+s*z;b.z=p.z-s*x+c*z;b.yaw=p.yaw}
  /** Animals that go with a walker: ridden, led or driven. */
  function join(p){
    const all=[];
    if(p.mount){const b=beast('horse_standing',p.x,p.z,p.yaw,seedOf(p)*3.3+1,{owner:p,ridden:true});b.speed=p.speed;b.go=1;all.push(b)}
    let last=null;
    for(const [i,kind] of (p.herd??[]).entries()){
      if(kind==='ox'){const b=beast('ox_draft',p.x,p.z,p.yaw,seedOf(p)*4.1+i*2.9,{owner:p,yoked:true,team:i?1:-1});harness(b,p);b.speed=p.speed;all.push(b);continue}
      const mule=kind==='mule',id=kind==='pack'||mule?(mule?'donkey_standing':'donkey_laden'):kind==='goat'?(i%2?'goat_standing':'goat_grazing'):i%2?'sheep_alert':'sheep_grazing';
      const small=/goat|sheep/.test(id),b=beast(id,p.x,p.z,p.yaw,seedOf(p)*5.7+i*2.9,{owner:p,led:!small,ahead:small?null:last,back:small?1.7+.75*Math.floor(i/2)+.4*(i%2):2.15+2.45*i,side:small?(i%2?.5:-.5)+.2*Math.sin(seedOf(p)+i):0});
      if(mule){b.size=kinds[id].size*1.18;b.coat=coats.donkey_standing[3]}
      b.x=p.x-Math.sin(p.yaw)*b.back;b.z=p.z-Math.cos(p.yaw)*b.back;b.speed=p.speed;b.go=1;all.push(b);if(!small)last=b;
    }
    p.trail=[[p.x,p.z]];for(let n=1;n<40;n++)p.trail.push([p.x-Math.sin(p.yaw)*.25*n,p.z-Math.cos(p.yaw)*.25*n]);
    led.push(...all);
  }
  function pace(b,want,dt){
    b.speed+=clamp(want-b.speed,-3*dt,(b.haste?7:1.6)*dt);if(want===0&&b.speed<.06)b.speed=0;
    b.phase=(b.phase+b.speed*dt/stride(b))%1;
    b.go+=clamp((b.speed>.05?1:0)-b.go,-dt/.45,dt/.3);
  }
  function lay(b,dt){
    // Feet follow the ground at both ends of the body.
    b.probe=(b.probe??0)-Math.max(b.speed*dt,b.y===null?1:0);
    if(b.probe<0){
      b.probe=.22;const s=Math.sin(b.yaw),c=Math.cos(b.yaw),r=(b.k.fore??0)*b.size,q=(b.k.hind??0)*b.size;
      if(b.k.rest||b.k.birds){b.floor=ground(b.x,b.z);b.tilt=0}
      else{const f=ground(b.x+s*r,b.z+c*r),h=ground(b.x+s*q,b.z+c*q);b.tilt=Math.abs(f-h)<.5?-Math.atan2(f-h,r-q):0;b.floor=(f*-q+h*r)/(r-q)}
    }
    const k=b.y===null?1:1-Math.exp(-8*dt);b.y=(b.y??b.floor)+(b.floor-(b.y??b.floor))*k;b.slope+=(b.tilt-b.slope)*k;
  }
  function idle(b,dt,eye,d){
    b.rest-=dt;
    if(b.rest<0){
      const u=roll();b.rest=1.6+4.5*roll();
      if(b.k.birds){
        b.rest=.35+1.7*roll()**2;b.peck=u<.62?.5:0;b.wantTurn=u>.7?(roll()-.5)*1.1:0;
        if(u>.80&&!b.goal)wander(b,.25+.9*roll(),b.id==='pigeon_perched'?1.6:2.2);
      }else if(b.lies){b.wantTurn=(roll()-.5)*1.4*b.k.look;b.wantPitch=(roll()-.4)*.12}
      else if(b.drinks){b.wantTurn=(roll()-.5)*.2;b.wantPitch=roll()<.75?.42+.1*roll():-.05}
      else if(b.yoked){b.wantTurn=(roll()-.5)*.10;b.wantPitch=roll()*.05}
      else{
        b.wantTurn=(roll()-.5)*2*b.k.look*(b.k.rest?.8:.7);b.wantPitch=b.k.graze?(roll()-.6)*.18:b.k.rest?(roll()-.4)*.12:(u<.4?.30+.35*roll():(roll()-.6)*.22);
        if(b.k.graze&&u>.55)wander(b,.35+.8*roll(),2.4);
        if(b.k.roams&&u>.60)wander(b,2+4*roll(),7);
        if(!b.k.graze&&d<5&&roll()<.5){const a=wrap(Math.atan2(eye.x-b.x,eye.z-b.z)-b.yaw);if(Math.abs(a)<1.7){b.wantTurn=clamp(a,-.8,.8)*b.k.look/.8;b.wantPitch=-.06}}
      }
    }
    if(b.peck>0){b.peck-=dt;b.pitchNow=b.id==='pigeon_perched'?.95:1.05;b.pitchNow*=.75+.25*Math.sin(b.peck*26)}else b.pitchNow=null;
    if(b.goal){
      const dx=b.goal[0]-b.x,dz=b.goal[1]-b.z,n=Math.hypot(dx,dz),a=wrap(Math.atan2(dx,dz)-b.yaw),most=b.haste?b.k.birds?11:3.4:b.k.birds?5:b.k.graze?.9:2.2;
      const v=b.haste||(b.k.birds?.28:b.k.graze?.30:.95);
      if(n<.12+.06*(b.haste??0)||(b.walked+=dt)>(b.haste?2.5:12)){b.goal=null;b.haste=0;return pace(b,0,dt)}
      b.yaw=wrap(b.yaw+clamp(a*3,-most,most)*dt);
      pace(b,Math.abs(a)>.9?(b.k.birds?0:v*.45):Math.min(v,.15+n*1.4),dt);
      b.x+=Math.sin(b.yaw)*b.speed*dt;b.z+=Math.cos(b.yaw)*b.speed*dt;
    }else pace(b,0,dt);
  }
  function wander(b,far,most){
    for(let n=0;n<3;n++){
      const a=b.yaw+(roll()-.5)*2.6,x=b.x+Math.sin(a)*far,z=b.z+Math.cos(a)*far;
      if(Math.hypot(x-b.home[0],z-b.home[1])>most||avoid(x,z))continue;
      const r=b.k.birds?.12:b.k.half*b.size*.8;let ok=true;
      for(let t=.3;ok&&t<far+r;t+=.3)if(hit(b.x+Math.sin(a)*t,b.z+Math.cos(a)*t,b.y??0,b.k.birds?.1:.28,.6).hitCount||Math.abs(ground(b.x+Math.sin(a)*t,b.z+Math.cos(a)*t)-(b.y??0))>.05+.22*t)ok=false;
      if(ok){b.goal=[x,z];b.walked=0;return}
    }
  }
  function follow(b,dt){
    const p=b.owner,t=p.trail,s=stride(b);
    if(b.ridden){
      b.x=p.x;b.z=p.z;b.yaw=p.yaw;b.speed=p.speed;b.phase=(b.phase+p.speed*dt/s)%1;b.go+=clamp((p.speed>.05?1:0)-b.go,-dt/.5,dt/.35);
      b.wantPitch=.08;b.wantTurn=clamp((p.spin??0)*.5,-.4,.4);lay(b,dt);
      p.rise=(b.y-p.y)+b.size*(b.k.back+.022*Math.sin(12.566*b.phase)*b.go*.6)-p.saddle;return;
    }
    if(b.team){
      // Before the plough: the beam holds both at one distance from the man at the stilt.
      const x=b.x,z=b.z;harness(b,p);b.speed+=(Math.min(1.2,Math.hypot(b.x-x,b.z-z)/Math.max(dt,1e-3))-b.speed)*Math.min(1,dt*6);
      b.phase=(b.phase+b.speed*dt/s)%1;b.go+=clamp((b.speed>.06?1:0)-b.go,-dt/.5,dt/.35);b.wantPitch=b.speed>.06?.22:.08;b.wantTurn=0;lay(b,dt);return;
    }
    // The place behind the leader that this one keeps to.
    const at=d=>{const i=Math.min(t.length-2,Math.max(0,d/.25)),n=Math.floor(i),f=i-n;return [t[n][0]+(t[n+1][0]-t[n][0])*f,t[n][1]+(t[n+1][1]-t[n][1])*f]};
    const [ax,az]=at(b.back-1.0),[bx,bz]=at(b.back),l=Math.hypot(ax-bx,az-bz)||1,nx=(az-bz)/l,nz=-(ax-bx)/l;
    const gx=ax+nx*b.side-b.x,gz=az+nz*b.side-b.z,turn=wrap(Math.atan2(gx,gz)-b.yaw),slack=Math.hypot(gx,gz)-1.0;
    pace(b,p.speed<.05&&slack<.35?0:clamp(p.speed+slack*.9,0,1.75)*(Math.abs(turn)>1.2?.4:1),dt);
    if(b.speed>0)b.yaw=wrap(b.yaw+clamp(turn*2.6,-1.5,1.5)*dt);
    b.x+=Math.sin(b.yaw)*b.speed*dt;b.z+=Math.cos(b.yaw)*b.speed*dt;
    b.wantPitch=b.speed>.05?(b.k.graze?-.35:.16):.05;b.rest-=dt;if(b.rest<0){b.rest=2+4*roll();b.wantTurn=(roll()-.5)*.5}
    lay(b,dt);
  }
  const rope=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0x6d5638,roughness:.95,side:T.DoubleSide})),ROPES=8,SEG=9;
  {const g=rope.geometry,x=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(ROPES*(SEG+1)*3*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(ROPES*(SEG+1)*3*3).fill(.577),3));
    for(let r=0;r<ROPES;r++)for(let i=0;i<SEG;i++)for(let k=0;k<3;k++){const a=(r*(SEG+1)+i)*3,b=a+3;x.push(a+k,b+k,a+(k+1)%3,a+(k+1)%3,b+k,b+(k+1)%3)}
    g.setIndex(x);g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);rope.name='beast:rope';rope.frustumCulled=false;rope.receiveShadow=true;rope.castShadow=false;group.add(rope)}
  function ropes(eye){
    let n=0;const a=rope.geometry.attributes.position;
    for(const b of led){
      if(!b.led||n>=ROPES||Math.hypot(b.x-eye.x,b.z-eye.z)>28)continue;
      const p=b.owner,s=Math.sin(p.yaw),c=Math.cos(p.yaw),h=p.look.tall;
      // The next in a train is tied to the saddle of the one before.
      const q=b.ahead,x0=q?q.x-Math.sin(q.yaw)*.42*q.size:p.x-c*.25*h-s*.02,z0=q?q.z-Math.cos(q.yaw)*.42*q.size:p.z+s*.25*h-c*.02,y0=q?q.y+.95*q.size:p.y+.84*h;
      const s1=Math.sin(b.yaw+b.turn*.8),c1=Math.cos(b.yaw+b.turn*.8),r=.56*b.size,x1=b.x+s1*r,z1=b.z+c1*r,y1=b.y+(.80-.30*b.pitch)*b.size;
      const d=Math.hypot(x1-x0,z1-z0),sag=Math.max(.04,.5-.28*d);
      for(let i=0;i<=SEG;i++){const t=i/SEG,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t-sag*4*t*(1-t);for(let k=0;k<3;k++){const w=2.0944*k;a.setXYZ((n*(SEG+1)+i)*3+k,x+.008*Math.cos(w),y+.008*Math.sin(w),z+.006*Math.cos(w))}}
      n++;
    }
    rope.visible=n>0;rope.geometry.setDrawRange(0,n*SEG*18);a.needsUpdate=n>0;
  }
  const near=[],shy=createShyness({ground,hit,avoid,roll}); // who comes at them: shy.js
  function update(dt,eye){
    time.value=(time.value+dt)%3600;dt=Math.min(dt,.1);near.length=0;solid.length=0;
    for(let i=led.length-1;i>=0;i--)if(led[i].owner.gone)led.splice(i,1);
    shy.move(eye,dt||1/60);
    for(const b of herd){const d=Math.hypot(b.x-eye.x,b.z-eye.z);b.d=d;if(d>170)continue;near.push(b);if(d<60){if(d<4)shy.mind(b,eye,d,dt);idle(b,dt,eye,d)}lay(b,dt)}
    const done=new Set();
    for(const b of led){
      const p=b.owner;
      if(!done.has(p)){done.add(p);const [x,z]=p.trail[0];if(Math.hypot(p.x-x,p.z-z)>.25){p.trail.unshift([p.x,p.z]);if(p.trail.length>42)p.trail.pop()}}
      follow(b,dt);b.d=Math.hypot(b.x-eye.x,b.z-eye.z);near.push(b);
    }
    for(const b of near){
      const k=1-Math.exp(-(b.k.birds?14:2.6)*dt);b.pitch+=((b.pitchNow??b.wantPitch)-b.pitch)*k;b.turn+=(b.wantTurn-b.turn)*k;
      if(b.d<70&&!b.ridden&&!b.k.birds){
        const s=Math.sin(b.yaw),c=Math.cos(b.yaw),h=b.k.half*b.size*.55,r=(b.k.wide??.2)*b.size+.06;
        for(const e of [-1,1])solid.push(solidity(b,e,b.x+s*h*e,b.z+c*h*e,r));
      }
    }
    ropes(eye);
  }
  function solidity(b,e,x,z,radius){
    const o=(b.body??={})[e]??={id:serial++,walker:true,look:{tall:.75},seat:false};o.x=x;o.y=b.y??0;o.z=z;o.radius=radius;o.owner=b.owner;return o;
  }
  const view=new T.Frustum(),clip=new T.Matrix4(),ball=new T.Sphere(),stats={drawn:0,draws:0,triangles:0};
  function write(mesh,i,b){
    const a=mesh.geometry.attributes,o=4*i;
    a.place.array.set([b.x,b.y+(b.yOff??0),b.z,b.yaw],o);
    a.move.array.set([b.phase,b.go,b.pitch,b.turn],o);
    a.build.array.set([b.size,b.seed,b.id.startsWith('dog')?.16:b.k.birds?0:.14,b.slope],o);
    a.coat.array.set(b.coat.slice(0,4),o);a.feet.array.set([b.lies&&b.k.lie?1:b.k.rest?.45:0,+!!b.hen,b.coat[4],0],o);
  }
  function draw(camera,height,eye){
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    const focal=height*camera.zoom/(2*Math.tan(T.MathUtils.degToRad(camera.fov)/2));
    for(const s of Object.values(species)){s.n.fill(0);s.cast=0}
    stats.drawn=0;
    for(const b of near){
      if(b.shown===false)continue;
      const s=species[b.id],d=Math.max(.4,Math.hypot(b.x-eye.x,b.y-eye.y,b.z-eye.z)),r=b.k.half*b.size*1.5;
      if(d<(b.k.birds?22:58)&&s.shade&&s.cast<s.room)write(s.shade,s.cast++,b);
      if(d>(b.k.birds?55:170))continue;
      ball.center.set(b.x,b.y+r*.6,b.z);ball.radius=r*1.5;if(!view.intersectsSphere(ball))continue;
      const px=focal/d*b.k.half*2*b.size;let l=px>210?0:px>70?1:2;
      if(s.n[l]>=s.room)continue;
      for(const m of s.levels[l]??[])write(m,s.n[l],b);
      s.n[l]++;stats.drawn++;
    }
    stats.draws=0;stats.triangles=0;
    const flush=(m,c)=>{m.visible=c>0;if(c)for(const n of names){const a=m.geometry.attributes[n];a.clearUpdateRanges();a.addUpdateRange(0,4*c);a.needsUpdate=true}};
    for(const s of Object.values(species)){
      s.levels.forEach((list,l)=>{for(const m of list){flush(m,s.n[l]);m.geometry.instanceCount=s.n[l];if(s.n[l]){stats.draws++;stats.triangles+=s.n[l]*m.geometry.index.count/3}}});
      if(s.shade)flush(s.shade,s.cast);
    }
  }
  return {group,herd,led,stats,join,update,draw,add:(id,x,z,yaw,seed=x+z,more)=>{const b=beast(id,x,z,yaw,seed,more);herd.push(b);return b},solid:()=>solid};
}
