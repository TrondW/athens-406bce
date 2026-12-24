// Short hair for horses, mules, donkeys and oxen. It is drawn along the way it
// grows: back over the ribs, down the neck and the legs, forward on the face.
// The light runs along the hairs, not in round spots as on wet clay. Nothing is
// loaded for it; past about ten metres it fades and costs little.

/** Directions in the resting body, shares of them in a vec4: back, neck, down, face. */
const ways=`const vec3 HAIR_BACK=vec3(0.,-.31,-.951),HAIR_NECK=vec3(0.,-.80,-.60),HAIR_DOWN=vec3(0.,-.996,-.09),HAIR_FACE=vec3(0.,-.68,.733);`;
export const flowGL=/* glsl */`${ways}
  vec3 hairWay(vec4 w){return normalize(w.x*HAIR_BACK+w.y*HAIR_NECK+w.z*HAIR_DOWN+w.w*HAIR_FACE+vec3(0.,-.001,0.));}`;

export const hairGL=/* glsl */`${ways}
  varying vec3 vFlow;varying vec4 vLies;
  float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float hn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float hairAlong(vec3 p,vec3 d,float fine){
    vec3 q=vec3(p.x,dot(p,vec3(0.,-d.z,d.y)),dot(p,d));
    float tuft=hn(q*vec3(210.,210.,38.)+7.);
    return fine>.01?mix(tuft,.30*tuft+.70*hn(q*vec3(520.,520.,64.)),fine):tuft;
  }
  /** 0 between the hairs, 1 on top of them. */
  float hairAt(vec3 p,float fine){
    float h=0.;
    if(vLies.x>.03)h+=vLies.x*hairAlong(p,HAIR_BACK,fine);
    if(vLies.y>.03)h+=vLies.y*hairAlong(p,HAIR_NECK,fine);
    if(vLies.z>.03)h+=vLies.z*hairAlong(p,HAIR_DOWN,fine);
    if(vLies.w>.03)h+=vLies.w*hairAlong(p,HAIR_FACE,fine);
    return clamp(.5+(h-.5)*1.5,0.,1.);
  }
  float hairLift=0.,hairSheen=0.; // set with the colour, used by the light
  /** Tilt a normal by the slope of a height, given per step of the picture. */
  vec3 hairTilt(vec3 at,vec3 n,vec2 d,float face){
    vec3 X=dFdx(at),Y=dFdy(at),A=cross(Y,n),B=cross(n,X);float k=dot(X,A)*face;
    return normalize(abs(k)*n-sign(k)*(d.x*A+d.y*B));
  }`;

/** Light along the hair. material: after the lamps, before the shadows of corners. */
export const sheenGL=/* glsl */`
  #if NUM_DIR_LIGHTS>0
  if(hairSheen>.001){
    // How much sun arrives here, shadows and all, read back from the matt light.
    float lit=dot(reflectedLight.directDiffuse,vec3(.3,.59,.11))/max(dot(material.diffuseColor,vec3(.3,.59,.11))*.3183,1e-4);
    vec3 hairT=normalize(vFlow+normal*(hairLift-.5)*.30),L=directionalLights[0].direction,E=normalize(vViewPosition),H=normalize(L+E);
    float a=dot(hairT,H),b=dot(normalize(hairT+normal*.16),H);
    // Seen with the sun behind us hair is dark; it shines towards the light and at the turn of the body.
    float turn=.16+.84*pow(1.-clamp(dot(L,H),0.,1.),.75);
    float mane=step(1.1,hairSheen),thin=pow(max(0.,1.-a*a),mix(60.,26.,mane)),wide=pow(max(0.,1.-b*b),mix(13.,5.,mane));
    vec3 own=material.diffuseColor/max(max(material.diffuseColor.r,material.diffuseColor.g),max(material.diffuseColor.b,.004));
    reflectedLight.directSpecular*=.40;float strong=hairSheen*mix(.62,.17,mane);
    reflectedLight.directSpecular+=strong*turn*lit*(.70+.6*hairLift)*(vec3(.019,.018,.017)*thin+own*.016*wide);
    // The sky lies on it too, along the back and wherever hair turns away.
    reflectedLight.indirectSpecular+=strong*reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(.004))*.0030*(.5+hairLift)*(1.-abs(dot(hairT,E)));
  }
  #endif`;

/** A dark wet eye. uv: the scans' eyeballs have the pupil in the middle of their picture. */
export const eyeGL=(kind)=>{
  const [iris,wide,high]={goat:['.060,.031,.010','.150','.046'],sheep:['.036,.021,.009','.150','.050'],dog:['.022,.0100,.0045','.075','.075'],bird:['.30,.11,.02','.080','.080']}[kind]??['.020,.0095,.0050','.150','.082'];
  return /* glsl */`{
    vec2 e=EYE_UV-.5;float r=length(e)/.31,ray=.75+.5*fract(sin(floor(atan(e.y,e.x)*14.)*91.7)*437.5);
    vec3 iris=vec3(${iris})*ray*mix(1.,.35,smoothstep(.55,1.,r));
    // The pupil of grazing animals lies level.
    vec2 q=max(abs(e)-vec2(${wide},${high})+CORNER,0.);float pupil=1.-smoothstep(CORNER-.012,CORNER+.008,length(q));
    diffuseColor.rgb=mix(mix(iris,vec3(.0025),pupil),vec3(.016,.009,.006),smoothstep(.94,1.06,r));
  }`.replaceAll('CORNER',{goat:'.024',sheep:'.026'}[kind]??high);
};
/** Painted lids, for animals whose eyes are balls without any: an almond opening, a dark wet edge. */
export const lidGL=/* glsl */`{
    vec2 e=EYE_UV-.5;float w=e.x*e.x,up=e.y-(.205-1.25*w),low=(-.235+1.05*w)-e.y,d=max(up,low),soft=max(fwidth(d),.004);
    lidded=smoothstep(-soft,soft,d);
    vec3 skin=mix(vec3(.030,.020,.015),vCoat,.26)*(.75+.35*smoothstep(.02,.14,d))*(1.-.35*exp(-pow((up-.085)/.018,2.)));
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.6*smoothstep(-.09,0.,up)),mix(vec3(.010,.007,.006),skin,smoothstep(.012,.045,d)),lidded);
  }`;
/** The sky in a wet eye is a dim curve, the sun one small point. */
export const wetGL='#include <aomap_fragment>\nreflectedLight.indirectSpecular*=.10;reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.1));';

/** The same coat for one animal that is not of the herd: the ox before a cart. head: where the head begins (z), hoof: its height. */
export function shortCoat(m,{head=.47,neck=[.98,.30,.40],pivot=1,hoof=.06,sheen=.5}={}){
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vK,vFlow;varying vec4 vLies;${flowGL}`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vK=position;{float n=smoothstep(.05,.5,((position.z-(${neck[1].toFixed(3)}))*.8+(position.y-${neck[0].toFixed(3)})*.6)/${neck[2].toFixed(3)}),f=smoothstep(${(head-.05).toFixed(3)},${(head+.05).toFixed(3)},position.z)*step(.3,n);n*=1.-f;
        float d=(1.-f)*(1.-n)*smoothstep(.12,.45,(${pivot.toFixed(3)}-position.y)/${pivot.toFixed(3)})*(1.-smoothstep(.50,.62,position.y));vLies=vec4(max(0.,1.-f-n-d),n,d,f);vFlow=normalMatrix*hairWay(vLies);}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vK;${hairGL}`).replace('#include <map_fragment>',`#include <map_fragment>
      {float wide=fwidth(vK.x)+fwidth(vK.y)+fwidth(vK.z),coarse=1.-smoothstep(.008,.022,wide),horn=1.-smoothstep(${(hoof-.006).toFixed(3)},${(hoof+.004).toFixed(3)},vK.y),bare=smoothstep(1.17,1.22,vK.y)*step(${(head-.12).toFixed(3)},vK.z);
      hairLift=coarse>.01?mix(.5,hairAt(vK,1.-smoothstep(.0022,.0060,wide)),coarse*(1.-horn)*(1.-.85*bare)):.5;hairSheen=${sheen.toFixed(2)}*(1.-horn);
      diffuseColor.rgb*=.76+.48*hairLift;
      float dirt=.42*smoothstep(.40,.03,vK.y)*smoothstep(.16,.72,.62*hn(vK*vec3(26.,15.,26.))+.38*hn(vK*90.)+.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.225,.15),dirt);}`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=hairTilt(-vViewPosition,normal,.0011*vec2(dFdx(hairLift),dFdy(hairLift)),faceDirection);').replace('#include <aomap_fragment>',sheenGL+'\n#include <aomap_fragment>');
  };
  m.normalScale?.setScalar(.35);m.customProgramCacheKey=()=>'short-coat/'+head;m.userData.keepShader=true;return m;
}
/** Its eyes. level() in beasts.js must have laid their picture. lid: the colour of the skin about them. */
export function wetEye(m,kind,lid){
  m.roughness=.14;m.metalness=0;
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nfloat lidded=0.;const vec3 vCoat=vec3(${lid});`).replace('#include <map_fragment>',(eyeGL(kind)+lidGL).replaceAll('EYE_UV','vMapUv')).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,lidded);').replace('#include <aomap_fragment>',wetGL)};
  m.customProgramCacheKey=()=>'wet-eye/'+kind;m.userData.keepShader=true;return m;
}
