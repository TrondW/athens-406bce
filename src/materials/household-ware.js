// One material for everything a household handles: clay, black glaze, stone,
// wood, bronze, basketry, cloth, crust, fruit, embers, iron, fibre, grain.
//
// Geometry (src/sculpt/household.js) says what a point is made of and what has
// happened to it; the drawing below supplies what is too fine for triangles.
//   own   metres in the piece's own frame, y along the grain or the wheel's axis
//         (basketry: metres round the coil, number of the coil)
//   tint  colour, stored as its square root
//   lot   x the substance, y soot, z flour or dust, w wetness
// Every pattern fades out before it gets finer than a pixel.
import {MeshStandardMaterial} from 'three';
import {declareFinish} from './finish.js';

export const STUFF=Object.freeze({clay:0,glaze:1,stone:2,wood:3,bronze:4,basket:5,cloth:6,crust:7,skin:8,ember:9,iron:10,fibre:11,grain:12,dough:13});
const HEAD=/* glsl */`
varying vec3 vOwn;varying vec3 vTint;varying vec4 vLot;
float hwH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float hwN(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(mix(hwH(i),hwH(i+vec3(1,0,0)),f.x),mix(hwH(i+vec3(0,1,0)),hwH(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hwH(i+vec3(0,0,1)),hwH(i+vec3(1,0,1)),f.x),mix(hwH(i+vec3(0,1,1)),hwH(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 hwV(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// Gradient noise about .5, without the square look of the cheaper one.
float hwD(vec3 i,vec3 f,vec3 c){return dot(hwV(i+c)*2.-1.,f-c);}
float hwP(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.92*mix(mix(mix(hwD(i,f,vec3(0)),hwD(i,f,vec3(1,0,0)),u.x),mix(hwD(i,f,vec3(0,1,0)),hwD(i,f,vec3(1,1,0)),u.x),u.y),
    mix(mix(hwD(i,f,vec3(0,0,1)),hwD(i,f,vec3(1,0,1)),u.x),mix(hwD(i,f,vec3(0,1,1)),hwD(i,f,vec3(1,1,1)),u.x),u.y),u.z);}
// A frame that no face of a piece is square to.
const mat3 hwTurn=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
// Round bubbles, one to a cell, some missing: 1 in the hollow.
float hwBubble(vec3 p){vec3 c=floor(p),h=hwV(c),d=fract(p)-(.32+.36*h);float r=.10+.20*h.y;return (1.-smoothstep(r*.55,r,length(d)))*step(.30,h.z);}
`;
const COLOUR=/* glsl */`#include <color_fragment>
  int hwK=int(vLot.x*255.+.5);vec3 q=vOwn,hwC=vTint*vTint;
  // Basketry counts its coils; a coil is 16.5 mm.
  vec3 hwQ=hwK==5?q*vec3(1.,.0165,1.):q;float hwPx=max(length(dFdx(hwQ)),length(dFdy(hwQ)));
  #define HW(s) (1.-smoothstep(.28,.80,hwPx/(s)))
  float hwRough=.85,hwMetal=0.,hwHigh=0.,hwGlow=0.;
  float hwBroad=hwN(q*7.3+3.),hwMid=hwN(q*31.),hwFine=hwN(q*170.);
  if(hwK==0){
    // Thrown clay: finger ridges round the wall, uneven firing, grit and mica.
    float turn=hwN(vec3(q.x*5.,q.y*260.,q.z*5.)),ridge=hwN(vec3(q.x*3.,q.y*95.,q.z*3.)+7.);
    float grit=hwN(q*760.);
    hwC*=.80+.30*hwBroad+.14*(hwMid-.5);
    hwC=mix(hwC,hwC*vec3(1.16,1.02,.86),smoothstep(.52,.80,hwN(q*4.1+19.)));
    hwC*=1.+HW(.004)*.16*(turn-.5)+.10*HW(.011)*(ridge-.5);
    hwC=mix(hwC,hwC*.52,HW(.0013)*smoothstep(.80,.90,grit)*.8);
    hwC=mix(hwC,vec3(.72,.60,.44),HW(.0013)*smoothstep(.17,.10,grit)*.55);
    hwHigh=HW(.004)*.00022*turn+HW(.011)*.0007*ridge+HW(.0013)*.00010*grit+HW(.006)*.00016*hwFine;
    hwRough=.80+.14*hwMid;
  }else if(hwK==1){
    // Attic black: a thin sintered skin, brushed on, thin at the edges.
    float brush=hwN(vec3(q.x*14.,q.y*210.,q.z*14.));
    hwC*=.85+.35*brush;
    hwC=mix(hwC,vec3(.105,.030,.012),smoothstep(.66,.90,hwBroad*.6+hwMid*.4)*.55);
    hwRough=.27+.16*hwMid+.10*brush*HW(.005);hwHigh=HW(.005)*.00009*brush;
  }else if(hwK==2){
    vec3 e=hwTurn*q;float lum=dot(hwC,vec3(.3,.6,.1)),peck=hwP(e*105.+5.),grit=hwP(e*430.),dark=1.-smoothstep(.10,.28,lum);
    e+=.0035*vec3(peck,grit,hwMid);
    hwC*=.74+.30*hwP(e*8.)+.34*(hwP(e*33.)-.5)+.26*(grit-.5)*HW(.003);
    hwC=mix(hwC,hwC*vec3(1.22,1.0,.76),smoothstep(.50,.74,hwP(e*13.+7.))*.55);
    // Lava is full of small bubbles; marble has grey veins and glittering grain.
    float hole=hwBubble(e*92.)*HW(.0085)*dark,small=hwBubble(e*230.+3.)*HW(.0035)*(.30+.70*dark);
    hwC*=1.-.58*hole-.46*small;
    float vein=abs(hwN(q*vec3(9.,17.,9.)+hwMid*.9)-.5);
    hwC=mix(hwC,hwC*vec3(.70,.74,.80),(1.-smoothstep(.0,.055,vein))*.5*(1.-dark));
    hwHigh=-.0019*hole-.0007*small+HW(.003)*.00022*grit+HW(.0095)*.0012*peck;
    hwRough=.90-.16*(1.-dark)*hwMid;
  }else if(hwK==3){
    // Growth rings cut lengthwise, long pores, handling that darkens and closes them.
    vec3 w=q+vec3(.012,0.,.012)*(hwN(vec3(q.x*9.,q.y*2.3,q.z*9.))-.5);
    float ring=hwN(vec3(w.x*92.,w.y*2.1,w.z*92.)),ring2=hwN(vec3(w.x*210.,w.y*4.6,w.z*210.)+9.);
    float pore=hwN(vec3(q.x*1150.,q.y*36.,q.z*1150.)),knot=hwN(vec3(q.x*16.,q.y*5.,q.z*16.)+31.);
    hwC*=.66+.42*ring+HW(.007)*.34*(ring2-.5)+.18*(hwBroad-.5);
    hwC*=1.-.36*smoothstep(.68,.86,pore)*HW(.0011)-.22*smoothstep(.78,.9,knot);
    hwC=mix(hwC,hwC*vec3(.60,.50,.42),.55*smoothstep(.55,.78,hwN(q*13.+41.)));
    hwHigh=HW(.007)*.00040*ring2-HW(.0011)*.00016*smoothstep(.66,.86,pore)+.0004*ring*HW(.014);
    hwRough=.74-.18*hwBroad;
  }else if(hwK==4){
    float beat=hwN(q*88.),dull=smoothstep(.42,.72,hwBroad*.5+hwMid*.5);
    hwMetal=.88-.45*dull;hwRough=.30+.30*dull+.10*hwFine;hwC*=mix(1.12,.50,dull);
    float green=smoothstep(.70,.86,hwN(q*24.+13.)*.6+hwFine*.4);
    hwC=mix(hwC,vec3(.085,.19,.135),green*.7);hwMetal*=1.-.9*green;hwRough=mix(hwRough,.9,green);
    hwHigh=HW(.012)*.0006*beat;
  }else if(hwK==5){
    // Coiled rush: a bundle of stalks sewn round and round with a split leaf.
    float row=floor(q.y),f=fract(q.y),s=q.x/.0088+f*.85+.5*row,st=floor(s),sf=fract(s)-.5;
    float near=HW(.0085),lay=hwH(vec3(st,row,3.)),stalk=hwN(vec3(q.x*42.,q.y*11.,row*3.7));
    float over=1.-smoothstep(.20,.36,abs(sf)),round=1.-pow(abs(f-.5)*2.,3.);
    hwC*=.62+.46*stalk+.30*(hwBroad-.5);
    vec3 leaf=mix(vec3(.50,.36,.155),vec3(.30,.235,.085),lay);
    hwC=mix(hwC,leaf*(.80+.32*hwN(vec3(s*9.,f*3.,row))),over*near*.88);
    hwC*=mix(1.,(.42+.62*round)*(1.-.40*smoothstep(.26,.40,abs(sf))*(1.-smoothstep(.40,.5,abs(sf)))),near);
    hwHigh=near*(.0011*over*sqrt(max(0.,1.-4.*sf*sf*2.2))+.0009*round+.0003*stalk);hwRough=.80;
  }else if(hwK==6){
    vec2 c=q.xy/vec2(.0011,.0010),d=fwidth(c);float near=1.-smoothstep(.2,.55,max(d.x,d.y));
    float slub=hwN(vec3(q.x*30.,floor(c.y)*.7,1.))*.5+hwN(vec3(floor(c.x)*.7,q.y*30.,5.))*.5;
    vec2 g=fract(c)-.5;float odd=mod(floor(c.x)+floor(c.y),2.),th=odd>.5?1.-2.6*g.x*g.x:1.-2.6*g.y*g.y;
    hwC*=(.82+.32*slub)*mix(1.,.58+.48*th,near);hwC*=.90+.2*hwBroad;
    hwHigh=near*.00022*th+HW(.006)*.0003*hwFine;hwRough=.95;
  }else if(hwK==7){
    // Crust: blistered and browned where it stood up into the heat, floury below.
    float bl=hwN(q*62.),br=smoothstep(.30,.78,bl*.55+hwBroad*.35+hwFine*.18);
    hwC*=mix(vec3(1.22,1.18,1.10),vec3(.60,.46,.34),br);
    float crumb=hwN(q*520.);hwC*=1.+HW(.002)*.30*(crumb-.5);
    hwC=mix(hwC,vec3(.62,.51,.35),smoothstep(.52,.86,hwP(q*88.+8.)*.6+hwP(q*21.+4.)*.4)*.55);
    hwHigh=HW(.016)*.0016*bl+HW(.006)*.0006*hwFine+HW(.002)*.00016*crumb;hwRough=.88;
  }else if(hwK==8){
    float spot=hwN(q*620.);
    hwC*=.78+.44*hwN(q*vec3(48.,12.,48.));hwC=mix(hwC,hwC*vec3(1.35,1.15,.8),smoothstep(.55,.8,hwMid)*.4);
    hwC=mix(hwC,hwC*1.7+.02,HW(.0016)*smoothstep(.80,.92,spot)*.5);
    // The bloom that a thumb rubs off.
    hwC=mix(hwC,vec3(.33,.34,.40)*(.4+dot(hwC,vec3(.7))),smoothstep(.45,.75,hwN(q*85.+2.)*.5+hwMid*.5)*.20);
    hwRough=.40+.22*hwMid;hwHigh=HW(.006)*.00016*hwFine;
  }else if(hwK==9){
    float heat=hwN(q*48.),crack=hwN(q*155.);
    float ash=smoothstep(.42,.70,hwN(q*66.+9.)*.6+crack*.4);
    hwC=mix(vec3(.018),vec3(.40,.375,.345),ash*.85);hwGlow=smoothstep(.55,.80,heat*.7+(1.-crack)*.3)*(1.-.55*ash)*vTint.r;
    hwHigh=HW(.006)*.0016*crack;hwRough=.97;
  }else if(hwK==10){
    float rust=smoothstep(.45,.75,hwMid*.5+hwBroad*.5);hwMetal=.72*(1.-rust);hwRough=.42+.42*rust;
    hwC=mix(hwC,vec3(.115,.048,.022),rust*.75)*(.8+.4*hwFine);hwHigh=HW(.006)*.0003*hwFine+HW(.012)*.0005*hwN(q*80.);
  }else if(hwK==11){
    float st=hwN(vec3(q.x*900.,q.y*70.,q.z*900.)),b=hwN(vec3(q.x*240.,q.y*18.,q.z*240.));
    hwC*=.62+.40*b+HW(.0016)*.5*(st-.5)+.22*hwBroad;hwHigh=HW(.0016)*.0002*st+HW(.005)*.0005*b;hwRough=.93;
  }else if(hwK==13){
    // Dough, fresh cheese, eggshell: close and smooth, a few pores.
    float pore=hwBubble(hwTurn*q*300.);hwC*=.90+.16*hwP(q*26.)+.05*(hwFine-.5);hwC*=1.-.16*pore*HW(.003);hwHigh=HW(.02)*.0009*hwP(q*52.)-HW(.003)*.0002*pore;hwRough=.68;
  }else{
    // Loose grain or meal: each kernel its own lie, colour and small shadow.
    vec3 g=hwTurn*q*215.+1.6*hwN(q*70.),i=floor(g);float best=9.,id=0.;
    for(int k=0;k<8;k++){vec3 c=i+vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 o=vec3(hwH(c),hwH(c+17.),hwH(c+31.));float r=length((g-c-o*.8)*vec3(1.,1.25,1.));if(r<best){best=r;id=o.x;}}
    float near=HW(.0055),k=1.-smoothstep(.18,.74,best);
    hwC*=mix(1.,(.38+.80*k)*(.74+.5*id),near);hwHigh=near*.0021*k;hwRough=.84;
  }
  // What use has left: soot, flour, water.
  // Smoke first browns the clay in one wide soft veil; only where the fire
  // itself stood does it close to a dull black. The fire draws the edge, not
  // the noise (Agora XXXIII on how cooking pots blacken).
  float hwSoot=0.;if(vLot.y>.004){
    float reach=vLot.y+.13*(hwP(q*13.+3.)-.5)+.05*(hwP(q*47.)-.5),veil=smoothstep(.02,.88,reach);
    hwSoot=smoothstep(.50,.90,reach);
    hwC=mix(hwC,mix(hwC*vec3(.50,.40,.34),vec3(.055,.042,.034),.45*veil),veil*.92);
    hwC=mix(hwC,vec3(.0135,.0115,.0105)*(.8+.4*hwMid),hwSoot*.94);
    hwRough=mix(hwRough,.93-.16*hwBroad*hwSoot,veil);hwMetal*=1.-veil;}
  // Meal lies on what looks up and in what is cut; little clings to a wall.
  float hwMeal=0.;
  if(vLot.z>.004){vec3 e=hwTurn*q;float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
    hwMeal=smoothstep(.26,.90,vLot.z*mix(.42,1.08,smoothstep(-.05,.60,up))+.30*(hwP(e*26.+21.)-.5)+.24*(hwP(e*95.)-.5)+.30*(hwP(e*420.)-.5)*HW(.0024));}
  hwC=mix(hwC,vec3(.66,.575,.43)*(.82+.24*hwFine),hwMeal*.90);hwRough=mix(hwRough,.98,hwMeal);hwMetal*=1.-hwMeal;hwHigh+=.0006*hwMeal*HW(.02);
  float hwWet=smoothstep(.25,.62,vLot.w+.42*(hwN(vec3(q.x*46.,q.y*9.,q.z*46.))-.5)*step(.004,vLot.w));
  hwC*=1.-.50*hwWet;hwRough=mix(hwRough,.17,hwWet*.9);hwHigh*=1.-.6*hwWet;
  diffuseColor.rgb=hwC;
`;
const BUMP=/* glsl */`#include <normal_fragment_maps>
  {vec3 wx=dFdx(-vViewPosition),wy=dFdy(-vViewPosition),r1=cross(wy,normal),r2=cross(normal,wx);float wd=dot(wx,r1);
  vec3 hwG=sign(wd)*(dFdx(hwHigh)*r1+dFdy(hwHigh)*r2);float hwL=length(hwG)/max(abs(wd),1e-12);
  // No facet steeper than about forty degrees, whatever the pixel grid does.
  normal=normalize(abs(wd)*normal-hwG/sqrt(1.+hwL*hwL*1.5));}`;
let made;
export function wareMaterial(){
  if(made)return made;
  const m=made=declareFinish(new MeshStandardMaterial({name:'household ware',roughness:.85,metalness:0}),{kind:'pottery'});
  m.userData.keepShader=true;m.customProgramCacheKey=()=>'household-ware-4';
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 own;attribute vec3 tint;attribute vec4 lot;varying vec3 vOwn;varying vec3 vTint;varying vec4 vLot;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvOwn=own;vTint=tint;vLot=lot;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+HEAD)
      .replace('#include <color_fragment>',COLOUR)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(hwRough,.08,1.);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(hwMetal,0.,1.);')
      .replace('#include <normal_fragment_maps>',BUMP)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      // Indoors there is no sky to mirror. Glaze, bronze and wet clay give back
      // the light of the room itself, more of it from above.
      {vec3 hwRoom=reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(.004)),hwV2=normalize(vViewPosition),hwRay=inverseTransformDirection(reflect(-hwV2,normal),viewMatrix);
       vec3 f0=mix(vec3(.045),hwC*1.5,hwMetal);float hwEdge=pow(1.-saturate(dot(normal,hwV2)),5.),hwSheen=1.-clamp(hwRough,0.,1.);
       float hwPane=smoothstep(.45,.95,hwRay.y+.25*hwRay.x);
       reflectedLight.indirectSpecular+=hwRoom*(f0+(1.-f0)*hwEdge*hwSheen)*mix(.55,1.35,smoothstep(-.5,.7,hwRay.y))*(1.+2.6*hwPane*hwSheen*hwSheen)*smoothstep(.12,.55,hwSheen);}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hwGlow*vec3(2.6,.52,.07);');
  };
  return m;
}
