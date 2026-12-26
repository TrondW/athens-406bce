// The ground underfoot. Six scanned surfaces share two texture arrays, so the
// terrain shader needs no more texture units than it did for one soil map.
// pipeline/ground_layers.py packs them. Which surface lies where follows
// slope, wear, shade and shelter. The pattern is conjectural: nobody recorded
// the open ground of 406 BCE. The rock is the hard grey Acropolis limestone
// (Higgins & Higgins, A Geological Companion to Greece and the Aegean, 1996).
import {at as addressOf} from '../core/address.js';
import {steadyImage} from '../core/steady-files.js';
import {DataArrayTexture,InstancedBufferAttribute,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RGBAFormat,RGFormat,SRGBColorSpace} from 'three';

const size=1024,count=6;
async function pixels(name){
  const image=new Image();image.crossOrigin='anonymous'; // as src/preload.js asks for it, or it comes twice
  await steadyImage(image,addressOf(new URL('../data/finishes/'+name+'.webp',import.meta.url).href));await image.decode();
  const canvas=typeof OffscreenCanvas==='undefined'?Object.assign(document.createElement('canvas'),{width:size,height:size*count}):new OffscreenCanvas(size,size*count);
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);
  return c.getImageData(0,0,size,size*count).data;
}
function array(data,format,name){
  const t=new DataArrayTexture(data,size,size,count);
  Object.assign(t,{name,format,wrapS:RepeatWrapping,wrapT:RepeatWrapping,magFilter:LinearFilter,
    minFilter:LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:8,unpackAlignment:1});
  return t;
}
/** Both arrays, still empty, and `ready` for when they are filled. */
export function groundArrays(){
  const ground=array(null,RGBAFormat,'Attica · ground colour and height'),relief=array(null,RGFormat,'Attica · ground slopes');
  ground.colorSpace=SRGBColorSpace;
  return {ground,relief,ready:layers().then(([colour,slope])=>{ground.image.data=colour;relief.image.data=slope;ground.needsUpdate=relief.needsUpdate=true})};
}
async function layers(){
  const [rgb,relief]=await Promise.all([pixels('ground-colour'),pixels('ground-relief')]);
  const colour=new Uint8Array(rgb.buffer),slope=new Uint8Array(size*size*count*2);
  for(let i=0,j=0;i<colour.length;i+=4,j+=2){colour[i+3]=relief[i+2];slope[j]=relief[i];slope[j+1]=relief[i+1]}
  return [colour,slope];
}

export const groundLayerFunctions=/* glsl */`
// Cubic between texels, so that the slope of what is read has no steps.
vec4 gdSmooth(sampler2D map,vec2 at,float lod){
  vec2 size=vec2(textureSize(map,int(lod))),q=at*size-.5,f=fract(q),f2=f*f,f3=f2*f;q-=f;
  vec2 a=(1.-3.*f+3.*f2-f3)/6.,b=(4.-6.*f2+3.*f3)/6.,d=f3/6.,c=1.-a-b-d,l=a+b,r=c+d;
  vec2 u=(q+b/l-.5)/size,v=(q+d/r+1.5)/size;
  return (textureLod(map,u,lod)*l.x+textureLod(map,vec2(v.x,u.y),lod)*r.x)*l.y+(textureLod(map,vec2(u.x,v.y),lod)*l.x+textureLod(map,v,lod)*r.x)*r.y;
}
uniform mediump sampler2DArray arGround,arRelief;
// One surface at a real size in metres. Two shifted copies trade places from
// patch to patch, so the photograph never repeats in a visible grid.
vec4 gdTake(float layer,vec2 p,float metres,float turn,float pick,vec2 dx,vec2 dy,out vec2 lean){
  float c=cos(turn),s=sin(turn);mat2 spin=mat2(c,-s,s,c);
  vec2 uv=spin*p/metres;dx=spin*dx/metres;dy=spin*dy/metres;
  float i=floor(pick),f=smoothstep(.38,.62,pick-i);
  // Slopes average to nothing once a pixel covers a hand's breadth.
  bool fine=max(dot(dx,dx),dot(dy,dy))<.0012;
  vec4 tone=vec4(0.);lean=vec2(0.);
  if(f<1.){vec3 q=vec3(uv+fract(sin(vec2(i,i+7.3)*12.9898)*4375.85),layer);
    tone=textureGrad(arGround,q,dx,dy);if(fine)lean=textureGrad(arRelief,q,dx,dy).rg*2.-1.;}
  if(f>0.){i+=1.;vec3 q=vec3(uv+fract(sin(vec2(i,i+7.3)*12.9898)*4375.85),layer);
    vec4 other=textureGrad(arGround,q,dx,dy);
    float g=f<1.?smoothstep(0.,1.,clamp(f+.9*(other.a-tone.a)*f*(1.-f)*4.,0.,1.)):1.;
    tone=mix(tone,other,g);if(fine)lean=mix(lean,textureGrad(arRelief,q,dx,dy).rg*2.-1.,g);}
  // The scans hold the way a face looks: red to the right, green up the picture,
  // while rows run down it. Turned the other way, stones are lit like pits.
  lean=vec2(lean.x,-lean.y)*spin;
  return tone;
}
// The taller grain wins along a border: pebbles stand out of dust, and dust
// fills the hollows of rock.
float gdOver(float amount,float over,float under){
  return smoothstep(.36,.64,amount+.62*(over-under)*smoothstep(0.,.25,amount)*smoothstep(1.,.75,amount));
}
// Broad, middle and near drifts of tone, and which copy of a scan to use.
vec4 gdPatches(vec2 p){
  vec3 k=vec3(ahNoise(p*.0171+4.),ahNoise(p*.083+11.),ahNoise(p*.41+23.));
  return vec4(k,.5*k.x+.32*k.y+.18*k.z);
}
float gdChoice(vec2 p,vec4 k){return 6.*ahNoise(p*.27+31.)+3.*k.y;}
// Attic red earth, ochre and pale marl, in beds some tens of metres wide.
// Loose earth and stones lie open. Where feet pass, the fines are packed.
vec4 gdSoil(vec2 p,vec4 k,float pick,float feet,vec2 dx,vec2 dy,out vec2 lean){
  vec2 other;
  vec4 top=gdTake(0.,p,2.9,.31,pick,dx,dy,lean);
  vec3 tint=mix(vec3(.58,.545,.55),vec3(.70,.72,.76),smoothstep(.36,.64,k.w));
  top.rgb*=mix(tint,vec3(.83,.82,.82),.55*smoothstep(.55,.75,ahNoise(p*.031+40.)+.25*(k.z-.5)));
  // Feet press the crumbs flat.
  lean*=1.-.5*feet;
  if(feet>.01){
    vec4 pack=gdTake(5.,p,2.3,1.17,pick+2.6,dx,dy,other);
    pack.rgb*=mix(vec3(.98,.90,.82),vec3(1.10,1.08,1.05),smoothstep(.3,.7,k.w));
    float g=gdOver(feet*.86,pack.a+.12,top.a);
    top=mix(top,pack,g);lean=mix(lean,other*1.25,g);
  }
  return top;
}
// Everything finer than a hand is gone by the middle distance. A broad scan
// keeps the ground broken up from there to the far side of a valley.
float gdBreak(vec2 p,vec4 k,float range,vec2 dx,vec2 dy){
  vec2 none;vec4 far=gdTake(4.,p,27.,.93,1.7*k.x,dx,dy,none);
  float tone=clamp(dot(far.rgb,vec3(.33,.5,.17))/.155,.45,1.7);
  return mix(1.,tone,.42+.28*smoothstep(12.,90.,range))*(.86+.42*(k.w-.28));
}
// --- Ground in use: streets, squares and the paths between them -------------
// Trodden earth is never flat: slow humps, foot-wide dips, hoof-sized dents.
vec3 gdWave(vec2 p){
  vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);
  float a=ahHash(i),b=ahHash(i+vec2(1.,0.)),c=ahHash(i+vec2(0.,1.)),e=ahHash(i+vec2(1.,1.));
  return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),d.x*mix(b-a,e-c,u.y),d.y*mix(c-a,e-b,u.x));
}
// The slope of those humps, as a tilt of the light.
vec2 gdHumps(vec2 p,float range){
  vec3 a=gdWave(p*.71+13.),b=gdWave(mat2(.8,.6,-.6,.8)*p*2.1+3.);
  vec2 s=a.yz*.030+(b.yz*mat2(.8,.6,-.6,.8))*.036;
  if(range<16.){vec3 c=gdWave(mat2(.6,-.8,.8,.6)*p*6.3+41.);s+=(c.yz*mat2(.6,-.8,.8,.6))*.034*(1.-smoothstep(9.,16.,range));}
  return -s;
}
// Loads of ochre gravel, grey marl and pinkish clay, metres wide, over a drift
// of the whole street. White for ground nobody uses.
vec3 gdLoads(vec2 p,vec4 k,float bend,float lay){
  vec3 tone=mix(vec3(1.07,.985,.86),vec3(.985,.975,.945),smoothstep(.26,.70,bend*.55+k.y*.30+k.z*.15));
  tone=mix(tone,vec3(1.11,.915,.79),.70*smoothstep(.46,.74,lay*.62+k.z*.38));
  return tone*(.88+.22*smoothstep(.25,.75,ahNoise(p*.047+9.)*.7+k.z*.3));
}
// Small things dropped or blown there, one to a cell: straw and chaff, fallen
// plane leaves, sherds, dung on the cart line. Colour and cover. The odds are
// running sums in that order. near_ darkens the soil at their foot.
vec4 gdLitter(vec2 p,float size,vec4 odds,float px,out float near_){
  vec2 g=p/size,i=floor(g);near_=0.;
  float r=ahHash(i+3.7);if(r>odds.w)return vec4(0.);
  float a=6.283*ahHash(i+11.3),t=ahHash(i+29.1),d;vec3 c;
  vec2 f=(g-i-.5-.5*(vec2(ahHash(i+5.1),ahHash(i+17.9))-.5))*size;
  f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;
  float keep=1.;
  if(r<odds.x){
    f.y+=(t-.5)*9.*f.x*f.x;d=length(vec2(max(abs(f.x)-(.035+.05*t),0.),f.y))-.0026;
    c=mix(vec3(.62,.47,.22),vec3(.47,.37,.21),t);keep=min(1.,.0062/(px+.001));
  }else if(r<odds.y){
    // Five pointed lobes, the foot short, one half curled into the shade.
    float R=.034+.030*t,q=atan(f.y,f.x),l=abs(fract(q*.7958+.5)-.5)*2.;f.y*=1.15;
    d=min(length(f)-R*(1.02-.60*l)*(.74+.26*cos(q)),length(vec2(max(abs(f.x+R*.8)-R*.55,0.),f.y))-.0016);
    c=mix(vec3(.30,.158,.060),vec3(.40,.262,.105),t)*(f.y>0.?1.14:.74)*(1.-.30*(1.-smoothstep(0.,.0022+.5*px,abs(f.y))));
  }else if(r<odds.z){
    vec2 s=abs(f+.2*f.yx);float R=.011+.019*t;
    d=max(s.x*.86+s.y*.5,s.y*1.15)-R;c=t<.24?vec3(.040,.036,.033):mix(vec3(.47,.205,.105),vec3(.52,.31,.18),t);
  }else{
    d=1.;for(int n=0;n<5;n++){float m=float(n);d=min(d,length(f-.034*vec2(cos(m*1.9+a),sin(m*2.4+a))*(.3+.7*fract(m*.37+t)))-.021);}
    c=vec3(.145,.105,.048)*(1.+14.*clamp(-d,0.,.03));
  }
  near_=(1.-smoothstep(0.,.012+px,d))*keep;
  return vec4(c,(1.-smoothstep(-.5*px,.6*px+.0006,d))*keep);
}
// A noise in space for rock that is seen from every side. A flat noise is drawn
// out to threads on the face that looks along it; two of them, aslant, are not.
float brVeil(vec3 q){return clamp(.5+.72*(ahNoise(q.xz+q.y*vec2(.61,.79))+ahNoise(vec2(q.x-.8*q.y,.7*q.z-.7*q.x-.6*q.y)+19.)-1.),0.,1.);}
// Hard limestone breaks along planes. Each cell of a loose lattice is one broken
// face: a lean of its own, a tone of its own, the distance to the next face and
// the way across to it.
vec4 gdFracture(vec3 q,out float tone,out vec3 across){
  vec3 base=floor(q-.5),lean=vec3(0.),first=vec3(0.),second=vec3(1.);float one=9.,two=9.;tone=0.;
  for(int i=0;i<8;i++){
    vec3 c=base+vec3(i&1,(i>>1)&1,(i>>2)&1);
    vec3 h=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453);
    vec3 to=q-c-.5-.62*(h-.5);float d=dot(to,to);
    if(d<one){two=one;second=first;one=d;first=to;lean=h.yzx-.5;tone=h.x-.5;}else if(d<two){two=d;second=to;}
  }
  across=first-second;
  return vec4(lean,sqrt(two)-sqrt(one));
}
`;

// Needs p, n, pos, town, cliff, chart, zone, agora, civic, summit, tread, walked, fringe, moist,
// turf, newLeaf, parched, drift, seam, patchTone, marks and useLevel in scope.
// Crowns of hills whose limestone lies bare though they are nearly level: middle
// and half axes. On the Areopagus the council sat on the naked rock, beside
// two unhewn stones for the accuser and the accused (Pausanias 1.28.5).
export const hillCrowns=[[-311,-102,66,54]];
export const onCrown=(x,z)=>Math.max(0,...hillCrowns.map(([u,v,a,b])=>{const t=Math.min(1,Math.max(0,(Math.hypot((x-u)/a,(z-v)/b)-.5)/.5));return 1-t*t*(3-2*t)}));
export const groundLayers=/* glsl */`
  // Loose boulders and crags share this material. They carry an instance colour,
  // the ground does not (bareRock below). No turf or soil lies on them, only
  // rock, and its fine grain is felt as a dull skin and not as beads.
  vec3 brTilt=vec3(0.);float brSkin=1.,brGrit=1.,brSide=cliff;
  #if defined(USE_COLOR)&&!defined(ATTIC_TERRACE)
    cliff=1.;summit=0.;clay=0.;moist*=.3;
  #endif
  #ifndef ATTIC_TERRACE
  // The plan of the summit reaches over its rim: a steep face there is cliff like any other.
  if(cliff>.02){
    float brTop=smoothstep(.45,.80,n.y);
    // The beds are seen from the side. A top or a slope drawn from them would be all streaks.
    // Two sizes of the same picture, the larger one 2.4 m wide: drawn eight metres wide its hairlines
    // became the veins of polished marble, its stains sheets of colour.
    vec2 brWide=p*.41+.06*pos.y,brFine2=mat2(.8,.6,-.6,.8)*p*1.17+.37;
    vec3 brScan=.55*arUnink(texture2D(arCliff,brWide).rgb,brightness)+.45*arUnink(texture2D(arCliff,brFine2).rgb,brightness);float brCrack=min(1.,.60*texture2D(arCracks,brWide).r+.40*texture2D(arCracks,brFine2).r);
    brScan=mix(vec3(dot(brScan,vec3(.30,.50,.20))),brScan,.35);
    // Rain has eaten pits the size of a thumb into it, and its skin is rough to the hand.
    // Seen square on from above and from either side: one slanting view drew them out to dashes.
    mat2 brTurn=mat2(.7,.7,-.7,.7);vec3 brLook=vec3((1.-brTop)*(1.-face),(1.-brTop)*face,brTop);
    vec2 brX=vec2(p.x,pos.y),brZ=vec2(p.y+7.,pos.y);
    float brPits=dot(brLook,vec3(texture2D(arKarst,brX*.77).g,texture2D(arKarst,brZ*.77).g,texture2D(arKarst,p*.77).g));
    float brRough=dot(brLook,vec3(texture2D(arKarst,brTurn*brX*2.3).g,texture2D(arKarst,brTurn*brZ*2.3).g,texture2D(arKarst,brTurn*p*2.3).g));
    brGrit=(.70+.62*brRough)*(1.-.42*smoothstep(.47,.30,brPits));
    // The photographed cracks are inked nearly black; let them down to a shade.
    vec3 brFlat=mix(vec3(.300,.262,.212),vec3(.455,.412,.350),ahNoise(p*1.7+pos.y))*mix(vec3(1.),max(clamp(brScan/brightness,vec3(.3),vec3(1.7)),mix(vec3(.84),brScan/brightness,.22)),.7)*(.86+.14*brCrack)*brGrit;
    rock=mix(rock,brFlat,brTop);
    joint=mix(joint,.07*(1.-brCrack),brTop);mass=mix(mass,.5,brTop);shelfRock*=1.-brTop;stain*=1.-brTop;
    #ifdef USE_COLOR
    weathered=vec3(mix(1.,weathered.g,.22*(1.-brTop)));grain=mix(.47,grain,.25*(1.-brTop));trace=mix(.5,trace,.45*(1.-brTop));
    // Lichen on what faces the sky.
    float brSpot=smoothstep(.50,.66,ahNoise(p*3.1)*.6+.4*ahNoise(p*9.7+3.));
    rock=mix(rock,vec3(.235,.235,.185),.40*brSpot*(.35+.65*brTop));
    #endif
    brSide*=1.-.45*brTop;
    #ifdef USE_COLOR
    brSide=1.-.45*brTop;
    #endif
  }
  #endif
  #ifndef ATTIC_TERRACE
    // Within some thirty paces: broad flat beds with steep joints, their edges
    // chipped, and hairlines that come and go. The faces hardly differ in tone:
    // with more of it, or a closed net of lines, the rock looks like a mosaic.
    // The steep ground has the same face, or it would show as another stone between the crags.
    float brNear=(1.-smoothstep(24.,48.,length(vViewPosition)))*smoothstep(.25,.75,cliff);
    if(brNear>.01){
      vec2 brAlong=vec2(p.x+.7*p.y,pos.y);
      vec3 brAt=vec3(pos.x*.46,bed*1.30,pos.z*.46)+.30*vec3(ahNoise(p*.9+.5*pos.y),.55*ahNoise(p*.9+7.),ahNoise(p*.9-.5*pos.y))
        +.055*vec3(brVeil(pos*7.),.55*brVeil(pos*7.+3.),brVeil(pos*7.+6.))+.022*vec3(brVeil(pos*23.),.55*brVeil(pos*23.+5.),brVeil(pos*23.+9.));
      float brT,brS,brPx=length(fwidth(brAt));
      vec3 brOver,brLess;vec4 brBig=gdFracture(brAt,brT,brOver),brSmall=gdFracture(brAt*2.9+11.,brS,brLess);
      // A joint that runs nearly level with the face would open into a black blot.
      brOver=normalize(brOver*vec3(.46,1.30,.46));float brCut=dot(brOver,n);brCut=smoothstep(.30,.70,sqrt(max(0.,1.-brCut*brCut)));
      float brFine=brNear*(1.-smoothstep(.08,.30,brPx)),brSome=smoothstep(.44,.72,ahNoise(p*.71+1.3*pos.y));
      // A joint opens, closes and is lost again. One width all along looks drawn with a pen.
      float brWander=brVeil(pos*1.9+3.)*.7+.3*brVeil(pos*6.7);
      float brGapWide=.017*smoothstep(.44,.80,brWander);
      float brGap=(1.-smoothstep(.2*brGapWide,brGapWide+1.5*brPx,brBig.w))*brSome*brCut*min(1.,brGapWide/(.5*brPx+.006));
      float brHair=(1.-smoothstep(.004,.030+3.*brPx,brSmall.w))*brFine*.45*brSome*smoothstep(.45,.60,brVeil(pos*1.7+5.));
      vec3 brStone=mix(vec3(.385,.345,.290),vec3(.500,.455,.390),mass)*(.86+.28*grain)*(.80+.40*ahNoise(p*5.3+4.1*pos.y))*brGrit;
      // Iron has warmed it in patches, rain washed it grey between them and left
      // dark runs down the face where the water comes over the edge.
      float brWarm=smoothstep(.40,.66,.7*brVeil(pos*.29+21.)+.3*brVeil(pos*1.3+4.));
      brStone*=mix(vec3(.90,.93,.97),vec3(1.14,.99,.80),brWarm);
      float brRun=smoothstep(.58,.80,.62*ahNoise(vec2(brAlong.x*1.15,pos.y*.11)+9.)+.38*ahNoise(vec2(brAlong.x*3.7,pos.y*.23)+2.))*smoothstep(.75,.35,n.y);
      brStone*=1.-.34*brRun;
      rock=mix(rock,brStone,brNear*min(1.,1.12*brSide));
      // The scan's own cracks are stretched eight metres wide on the faces: near by they
      // are pen strokes a hand across. The joints above take their place.
      joint*=1.-.88*brNear;
      rock*=1.+brNear*(.10*brT+.05*brS*brFine);
      rock*=1.-brNear*(.38*brGap+.24*brHair);
      // The beds end in ledges: a lip that takes the light, below it the shade of
      // the overhang. They break off and start again a hand higher.
      // Thick beds with a blunt shoulder: thin ones with a sharp edge looked like torn paper lying on the hill.
      float brRow=bed*.40+.42*brVeil(pos*.27+17.)+.07*brVeil(pos*1.9)+.10*brBig.x,brIn=fract(brRow),brBedPx=fwidth(brRow);
      float brLedge=smoothstep(.42,.74,ahNoise(vec2(brAlong.x*.23,5.3*floor(brRow))+31.))*(1.-smoothstep(.62,.86,n.y))*(1.-smoothstep(.10,.34,brBedPx));
      float brUnder=smoothstep(.58,.86,brIn)*(1.-smoothstep(.88-brBedPx,1.,brIn))*brLedge,brLip=(1.-smoothstep(.10,.32,brIn))*smoothstep(0.,.10+brBedPx,brIn)*brLedge;
      rock*=1.-brNear*(.30*brUnder-.08*brLip);
      brTilt=brNear*(vec3(0.,.40*brLip-.36*brUnder,0.)+.52*brBig.xyz+.22*brFine*brSmall.xyz);
      brSkin=1.-.86*brNear;
    }
  #endif
  // The colour of a crag is the light that finds its way there: white in the open.
  #if defined(USE_COLOR)&&!defined(ATTIC_TERRACE)
    rock*=vColor.rgb;
  #endif
  // From here on these only raise the relief. The grain of a rock face is a dull
  // skin: at full depth every pixel became a bead. The two coarse mips would
  // show their texels as flat squares.
  // The broad map swells a face by the metre, 9 cm to a texel: read straight,
  // each texel is a flat facet with an edge in the light.
  if(cliff>.02){
    mass=mix(mass,gdSmooth(arKarst,vec2(pos.x+.51*pos.z,bed)*.022,0.).g,cliff);
    shelfRock=mix(shelfRock,smoothstep(.40,.56,gdSmooth(arKarst,vec2((pos.x+.7*pos.z)*.017,bed*.23),5.).g),cliff);
  }
  weathered=mix(weathered,vec3(1.),.9*cliff);grain=mix(grain,.47,.92*cliff);trace=mix(trace,.5,cliff);stain=mix(stain,.5,cliff);
  vec2 gdDx=dFdx(p),gdDy=dFdy(p);
  float gdRange=length(vViewPosition),gdSteep=1.-n.y;
  vec4 gdPatch=gdPatches(p);
  float gdWide=gdPatch.x,gdMid=gdPatch.y,gdNear=gdPatch.z,gdMix=gdPatch.w,gdPick=gdChoice(p,gdPatch);
  vec2 gdLean,gdOther;
  float gdFeet=clamp(max(tread,.72*(1.-smoothstep(900.,1300.,length(p-vec2(-100.,-160.))))*(1.-smoothstep(.05,.13,gdSteep))*(.35+.9*smoothstep(.34,.62,gdMid*.6+gdNear*.4)))*(1.-.75*fringe),0.,1.);
  // Stones stand out of worn ground: shift the picture by their height.
  vec2 gdAt=p;
  if(gdFeet>.25&&gdRange<11.&&cliff<.5){
    vec3 eye=vViewPosition*mat3(viewMatrix);
    // A blurred height: with the sharp one neighbouring pixels jump apart.
    vec2 E=eye.xz/max(eye.y,.34*gdRange)*(1.-smoothstep(6.,10.,gdRange))*.018,no;
    gdAt=p+E*(gdTake(5.,p,2.3,1.17,gdPick+2.6,7.*gdDx,7.*gdDy,no).a-.39);
  }
  vec4 gdTop=gdSoil(gdAt,gdPatch,gdPick,gdFeet,gdDx,gdDy,gdLean);
  float gdWorn=gdFeet*smoothstep(.25,.6,max(tread,agora*zone.g))*(1.-cliff)*(1.-summit);
  float gdPath=agora*smoothstep(.58,.84,zone.g+.12*(gdNear-.5)),gdMargin=agora*gdWorn*(1.-gdPath);
  if(gdWorn>.02){
    float bend=ahNoise(p*.13+71.),lay=ahNoise(p*.21+vec2(3.,57.)),spot=ahNoise(p*.62+vec2(17.,5.));
    gdTop.rgb*=mix(vec3(1.),gdLoads(p,gdPatch,bend,lay),gdWorn);
    float dust=gdWorn*smoothstep(.34,.66,gdNear*.45+spot*.55);
    gdTop.rgb=mix(gdTop.rgb,vec3(.520,.435,.325)*(.86+.28*gdTop.a),dust*(.58-.40*smoothstep(.35,.75,gdTop.a)));
    float hollow=gdWorn*smoothstep(.64,.80,lay*.7+spot*.3);
    gdTop.rgb=mix(gdTop.rgb,vec3(.375,.295,.215)*(.8+.4*gdTop.a),.62*hollow);
    gdLean+=gdHumps(p,gdRange)*gdWorn;
    // The square shows where people go: pale and smooth along their lines,
    // darker beside them, where small stones and straw are kicked aside.
    gdTop.rgb=mix(gdTop.rgb,vec3(.585,.495,.378)*(.80+.40*gdTop.a),gdPath*gdWorn*(.10+.34*smoothstep(.40,.64,lay*.55+gdNear*.45)));
    gdLean*=1.-.35*gdPath;
    gdTop.rgb=mix(gdTop.rgb,vec3(dot(gdTop.rgb,vec3(.33)))*vec3(1.16,1.,.80),.40*gdMargin)*(1.-.16*gdMargin);
  }
  // Fine dust blows against a wall or a step and buries the smaller stones.
  float gdBlown=smoothstep(.40,.72,chart.r+.24*(gdNear-.5))*(1.-cliff)*(1.-summit)*(1.-.8*turf);
  gdTop.rgb=mix(gdTop.rgb,vec3(.485,.400,.292)*(.82+.36*gdTop.a),.62*gdBlown*(1.-smoothstep(.52,.82,gdTop.a)));
  gdLean*=1.-.4*gdBlown;
  // Summer grass with field stones in it, straw-coloured, greener where damp.
  float gdGrass=clamp(1.25*turf*(1.-.8*tread)+.55*smoothstep(.02,.09,gdSteep)*smoothstep(.40,.60,gdMix)*(1.-tread)*(1.-cliff)*(1.-.7*civic),0.,1.);
  if(gdGrass>.01){
    vec4 sod=gdTake(3.,p,3.7,-.52,gdPick+5.1,gdDx,gdDy,gdOther);
    float leafy=smoothstep(.0,.09,sod.g-.62*sod.r-.42*sod.b);
    vec3 cured=mix(vec3(1.62,1.32,1.30),vec3(1.36,1.20,1.12),gdNear);
    sod.rgb*=mix(vec3(1.35,1.3,1.28),mix(cured,vec3(.62,1.02,.62),clamp(1.15*newLeaf-.12+.35*moist,0.,.85)),leafy);
    float g=gdOver(gdGrass,sod.a+.05,gdTop.a);
    gdTop=mix(gdTop,sod,g);gdLean=mix(gdLean,gdOther*.9,g);
  }
  // Grit and fallen leaves gather in the shelter of walls and trees. On a
  // slope the same grit is pale broken limestone.
  float gdShelter=smoothstep(.05,.42,chart.r+.30*(gdNear-.5))*(1.-.82*tread)*(1.-.5*turf);
  // From across a valley a patch with one round, clean edge reads as camouflage. The
  // edge is torn by noise of three sizes, and stone and scrub follow the contour.
  float gdTorn=.46*(ahNoise(p*.53+17.)-.5)+.34*(ahNoise(p*1.31+7.)-.5)+.22*(ahNoise(p*3.3+29.)-.5);
  float gdContour=ahNoise(p*.043+vec2(3.,.62*pos.y+4.*gdMid));
  float gdScree=smoothstep(.045,.17,gdSteep)*smoothstep(.34,.80,.62*ahNoise(p*.117+61.)+.38*gdContour+.35*(gdNear-.5)+.9*gdTorn)*(1.-.6*gdGrass);
  float gdGrit=clamp(max(max(.80*gdShelter,gdScree),.34*smoothstep(.61,.72,gdMid)*(1.-tread)+.62*gdMargin*smoothstep(.38,.62,gdNear*.6+gdMid*.4)),0.,1.)*(1.-.62*lush.x);
  if(gdGrit>.01){
    vec4 grit=gdTake(1.,p,2.1,2.24,gdPick+3.7,gdDx,gdDy,gdOther);
    vec3 dusty=grit.rgb*vec3(2.35,2.3,2.2)+vec3(.045,.032,.019);
    vec3 pale=dot(grit.rgb,vec3(.3,.6,.1))*vec3(3.7,3.4,2.95)+vec3(.075,.062,.046);
    grit.rgb=mix(dusty,pale,smoothstep(.2,.7,gdScree));
    float g=gdOver(gdGrit,grit.a,gdTop.a);
    gdTop=mix(gdTop,grit,g);gdLean=mix(gdLean,gdOther*1.1,g);
  }
  if(gdWorn>.2&&gdRange<18.){
    float px=max(length(gdDx),length(gdDy))*.7,foot,fall=(1.-smoothstep(11.,18.,gdRange))*gdWorn,few=smoothstep(.42,.72,gdMid*.5+gdNear*.5+.22*gdMargin);
    fall*=1.-.75*gdPath;
    vec4 bit=gdLitter(p,.29,vec4(.10+.40*few,.14+.42*few,.19+.45*few,.19+.45*few),px,foot);
    gdTop.rgb=mix(gdTop.rgb*(1.-.30*foot*fall),bit.rgb,bit.a*fall);
    bit=gdLitter(p+7.,.71,vec4(.10,.10+.75*smoothstep(.30,.7,lush.x),.16+.75*smoothstep(.30,.7,lush.x),.17+.75*smoothstep(.30,.7,lush.x)),px,foot);
    gdTop.rgb=mix(gdTop.rgb*(1.-.35*foot*fall),bit.rgb,bit.a*fall);
  }
  // Seen from above, a steep cut has hardly any picture on it: a few texels are
  // drawn out into bristles. There the soil is taken from the side instead,
  // with stones and pale marl showing in the cut.
  // A bank one cell wide shares its corners with level ground, so the smooth
  // normal says little. Ask the drawn face itself.
  // On a real slope the smooth normal knows best: the face would change from triangle to triangle.
  vec3 gdFace=normalize(mix(normalize(cross(dFdx(pos),dFdy(pos))),n,smoothstep(.06,.16,gdSteep)));
  float gdCut=max(smoothstep(.13,.30,gdSteep+.06*(gdNear-.5)),smoothstep(.20,.36,1.-abs(gdFace.y)+.06*(gdNear-.5)))*(1.-cliff)*(1.-summit);
  if(gdCut>.01){
    bool gdEast=abs(gdFace.x)>abs(gdFace.z);vec2 q=gdEast?vec2(p.y,pos.y):vec2(p.x,pos.y),qx=dFdx(q),qy=dFdy(q),lie,none;
    vec4 bank=gdTake(0.,q,2.9,.31,gdPick,qx,qy,lie),stones=gdTake(1.,q,2.1,2.24,gdPick+3.7,qx,qy,none);
    bank.rgb*=mix(vec3(.74,.69,.66),vec3(.86,.84,.82),smoothstep(.36,.64,gdMix));
    // Dry marl is pale and even: the ochre of the level soil would stand out as grains of maize.
    bank.rgb=mix(bank.rgb,mix(vec3(dot(bank.rgb,vec3(.35,.5,.15))),vec3(.215,.178,.132),.45)*vec3(1.10,1.,.86),.62);
    float g=gdOver(.30+.25*(gdMid-.5),stones.a,bank.a);
    bank.rgb=mix(bank.rgb,stones.rgb*vec3(2.35,2.2,2.0)+vec3(.045,.032,.019),g);lie=mix(lie,none,g);
    gdTop=mix(gdTop,bank,gdCut);
    // A lean along the cut is a lean of the ground's own axis there.
    gdLean=mix(gdLean,gdEast?vec2(0.,lie.x):vec2(lie.x,0.),gdCut);
  }
  land=gdTop.rgb;
  land*=gdBreak(p,gdPatch,gdRange,gdDx,gdDy);
  // Bedrock. The beds dip a little and break off in steps, so rock shows as
  // ledges along the contour, with soil lying on the treads. Tilt the light
  // from the bed itself: a screen-space bump would stripe at a distance.
  float gdRough=ahNoise(p*1.3+7.);
  float gdBed=pos.y+.10*p.x-.05*p.y+3.4*(gdMid-.5)+1.5*(gdNear-.5)+.42*(gdRough-.5);
  float gdStep=gdBed/1.18+.8*(gdWide-.5),gdRiser=fract(gdStep),gdRung=floor(gdStep);
  float gdCrag=ahNoise(p*.061+vec2(1.7*gdRung,.9*gdRung))*.62+.38*ahNoise(p*.23+vec2(5.*gdRung));
  float gdHill=1.-smoothstep(980.,1350.,length(p-vec2(-100.,-160.)));
  float gdCrown=0.;${hillCrowns.map(([x,z,a,b])=>`gdCrown=max(gdCrown,1.-smoothstep(.50,1.,length((p-vec2(${x.toFixed(1)},${z.toFixed(1)}))/vec2(${a.toFixed(1)},${b.toFixed(1)}))));`).join('')}
  float gdBald=gdSteep+.10*gdCrown*smoothstep(.004,.012,gdSteep); // level ground holds its soil even up there
  float gdRock=smoothstep(.030,.13,gdBald)*gdHill*(1.-.9*tread)*(1.-summit)*(1.-cliff)*(1.-smoothstep(.02,.16,chart.r+chart.g));
  gdRock*=smoothstep(.50,.76,mix(gdCrag,gdContour,.38)+.42*smoothstep(.05,.30,gdBald)+.16*gdCrown-.06+.75*gdTorn);
  vec2 gdRise=vec2(dFdx(pos.y),dFdy(pos.y));
  if(gdRock>.01){
    // Lean the picture a little with the height. Leant by more than the slope itself
    // it stood still on the south side, and every grain ran out to a streak.
    vec4 lime=gdTake(2.,p+vec2(.25,.30)*pos.y,3.9,.7,gdPick+1.3,
      gdDx+vec2(.25,.30)*gdRise.x,gdDy+vec2(.25,.30)*gdRise.y,gdOther);
    float keep=1.-smoothstep(.12,.42,fwidth(gdBed)/1.18);
    float face=smoothstep(.50,.62,gdRiser)*(1.-smoothstep(.86,1.,gdRiser))*keep*smoothstep(.30,.62,ahNoise(p*.37+vec2(9.*gdRung,3.))+.35*(gdRough-.5));
    float crack=smoothstep(.40,.5,gdRiser)*(1.-smoothstep(.5,.60,gdRiser))*keep*smoothstep(.35,.6,gdRough);
    lime.rgb*=mix(vec3(.62,.60,.59),vec3(.90,.83,.74),gdMix)*(.72+.42*gdRough);
    lime.rgb*=1.-.16*face-.42*crack;
    // Weathered joints split the pavement into blocks, wider than deep.
    vec2 joints=mat2(.8,-.6,.6,.8)*p*.19+.5*vec2(gdMid,gdNear);
    vec2 jx=mat2(.8,-.6,.6,.8)*gdDx*.19,jy=mat2(.8,-.6,.6,.8)*gdDy*.19;
    // Drawn five metres wide its hairlines are a hand across. Keep the heart of
    // each, let it open and close, and fill it with earth rather than shade.
    float split=smoothstep(.50,.95,1.-textureGrad(arCracks,joints,jx,jy).r)*smoothstep(.42,.70,ahNoise(p*.83+vec2(.6*pos.y,5.)));
    float bare=clamp(arUnink(textureGrad(arCliff,joints,jx,jy).rgb,brightness).g/brightness,.3,1.6);
    lime.rgb*=mix(1.,bare,.60)*(1.-.26*split);
    lime.rgb=mix(lime.rgb,gdTop.rgb*.8,.55*smoothstep(.25,.7,split));
    lime.a=clamp(lime.a+.35*(bare-1.)-.8*split,0.,1.);
    float g=gdOver(gdRock*mix(.9,.60+.4*face,keep)*(.78+.5*gdRough),lime.a+.3*face,gdTop.a*.8);
    land=mix(land,lime.rgb,g);gdLean=mix(gdLean,gdOther*1.6,g);
    gdLean+=g*n.xz*(1.05*face-.5*keep);
    gdTop.a=mix(gdTop.a,lime.a,g);
    turf*=1.-g;
  }
  // Pressed prints, their raised rims, and damp at the foot of a wall.
  float gdPrint=marks.r*useLevel*(1.-gdRock),gdRim=marks.g*(.3+.5*useLevel)*(1.-gdRock);
  land*=1.-.30*gdPrint+.16*gdRim-.22*moist*(1.-tread);
  land*=.80+.40*gdTop.a;
  slopeDetail=gdLean*1.25*(1.-smoothstep(28.,75.,gdRange))*(1.-cliff);
  float gdRelief=.010*gdRim-.008*gdPrint+.02*drift+.012*gdMid;
`;

// The top of the Acropolis is hard limestone, grey with rusty and pinkish
// stains, polished along the routes. Masons levelled patches of it and cut
// beds for bases and stelai, most of them square to the temple (Stevens,
// Hesperia 5, 1936, figs. 25, 28 and 42). Which patch was cut is invented here:
// the cuttings under standing monuments are hidden by them. Red earth and
// marble chips lie in the hollows. Needs the scope of the layers above.
export const summitRock=/* glsl */`
  float srFeet=.6*(1.-smoothstep(.02,.30,zone.r)),srWarp=gdNear-.5;
  // A square plan of level cuttings, turned like the Parthenon.
  vec2 srQ=mat2(.9746,-.2239,.2239,.9746)*p,srCell=floor(srQ/3.7),srIn=srQ-srCell*3.7;
  vec3 srPick=fract(sin(vec3(dot(srCell,vec2(127.1,311.7)),dot(srCell,vec2(269.5,183.3)),dot(srCell,vec2(419.2,371.9))))*43758.5453);
  vec2 srHalf=mix(vec2(.45,.32),vec2(1.35,.95),srPick.yz),srOff=srIn-(srHalf+.25+(3.2-2.*srHalf)*srPick.zx);
  float srEdge=max(abs(srOff.x)-srHalf.x,abs(srOff.y)-srHalf.y)+.05*srWarp,srNearby=1.-smoothstep(16.,38.,gdRange);
  float srCut=step(srPick.x,.20)*smoothstep(.45,.62,zone.g)*srNearby,srSoft=.012+1.4*fwidth(srQ.x);
  float srBed=srCut*(1.-smoothstep(-srSoft,srSoft,srEdge)),srLip=srCut*(1.-smoothstep(.0,.05+srSoft,abs(srEdge+.02)));
  // Broken beds, a hand high, instead of an even net of cracks.
  float srRise=1.15*ahNoise(mat2(.92,-.39,.39,.92)*p*vec2(.07,.34)+vec2(.8*gdMid,17.))+.22*ahNoise(p*.83+9.)+.10*ahNoise(p*2.9+3.);
  float srStep=srRise*4.2,srFrac=fract(srStep),srSpan=fwidth(srStep);
  // The bed ends in a short slope, never in a jump: a jump falls between two
  // pixels and draws a dotted line. It breaks off here and there.
  float srFace=smoothstep(.74,.93,srFrac)*(1.-smoothstep(max(.94,1.-2.5*srSpan)-.04,1.,srFrac))*(1.-.75*srBed)*(1.-smoothstep(.06,.22,srSpan))*smoothstep(.38,.60,ahNoise(p*.9+vec2(7.*floor(srStep),51.)));
  // Long joints run in two directions through the bed. Each opens, narrows and
  // ends, the second set leaves the first aslant, and earth and dry grass fill them.
  // A line drawn along a value of a noise closes to rings, and looks like a worm.
  float srJoint=0.;
  for(int k=0;k<2;k++){
    float srK=float(k);vec2 srJ=(k==0?mat2(.92,-.39,.39,.92):mat2(.35,-.94,.94,.35))*p;
    float srGapWide=mix(2.9,4.7,srK),srRow=floor(srJ.y/srGapWide);vec2 srHash=fract(sin(vec2(srRow*12.99+srK*7.1,srRow*78.23+srK*3.7))*vec2(43758.5,24634.6));
    float srAway=srJ.y-(srRow+.28+.44*srHash.x)*srGapWide-.34*(ahNoise(vec2(srJ.x*.21,srRow*5.3+srK))-.5)-.11*(ahNoise(srJ*1.3+srRow)-.5)-.05*(ahNoise(p*4.7)-.5);
    float srOpen=smoothstep(.47,.74,ahNoise(vec2(srJ.x*.13+9.*srHash.y,srRow*3.1+srK*19.)));
    float srHalfOpen=srOpen*(.012+.058*ahNoise(vec2(srJ.x*.9,srRow+31.)))*(1.-.45*srK),srPx=fwidth(srJ.y);
    srJoint=max(srJoint,(1.-smoothstep(srHalfOpen*.45,srHalfOpen+srPx+.004,abs(srAway)))*smoothstep(0.,.16,srOpen)*min(1.,srHalfOpen/max(srPx*.5,1e-4)));
  }
  // They are laid out in plan. On the steep rim they would be drawn out to bands,
  // and there the cliff has joints of its own.
  float srFlat=smoothstep(.80,.94,n.y);
  srJoint*=srNearby*(1.-srBed)*srFlat;srFace*=srFlat;
  outcrop=summit*smoothstep(.36,.60,zone.g+.30*(gdNear-.5)+.22*(gdTop.a-.5)-.22*(gdMid-.5));
  vec2 srLean;
  vec4 srStone=gdTake(2.,p,3.3,.7,gdPick+1.3,gdDx,gdDy,srLean);
  float srGrey=dot(srStone.rgb,vec3(.3,.6,.1));
  vec3 srTone=mix(vec3(.93,.93,.97),vec3(1.16,1.03,.86),smoothstep(.34,.66,gdMix));
  srTone=mix(srTone,vec3(1.18,.94,.80),.6*smoothstep(.60,.78,ahNoise(p*.47+70.)));
  srStone.rgb=mix(srStone.rgb,vec3(srGrey),.45)*srTone*(.98+.36*gdRough);
  // Feet polish the crowns and rub earth into the rest.
  srStone.rgb=mix(srStone.rgb,srGrey*vec3(1.22,1.13,.98)+vec3(.018,.014,.008),.55*srFeet*smoothstep(.4,.7,srStone.a));
  srStone.rgb*=1.-.22*srFace;
  float srStraw=smoothstep(.45,.68,ahNoise(p*2.3+61.));
  srStone.rgb=mix(srStone.rgb,mix(gdTop.rgb*vec3(.80,.70,.56),vec3(.30,.245,.125)*(.6+.8*ahNoise(p*31.)),.6*srStraw),.80*srJoint);
  // Pick strokes run aslant over a dressed bed. Its lip holds the shade.
  float srTooth=sin((srOff.x+.55*srOff.y+.05*gdRough)*105.);
  float srFine=1.-smoothstep(.06,.45,fwidth(srOff.x)*16.);
  srStone.rgb=mix(srStone.rgb,vec3(srGrey)*vec3(1.17,1.10,.98)*(1.+.10*srTooth*srFine),.62*srBed);
  srStone.rgb*=1.-.42*srLip;
  // Earth on the plateau is trodden, pale with marble dust, with chips in it.
  vec4 srChip=gdTake(1.,p,1.7,2.24,gdPick+3.7,gdDx,gdDy,gdOther);
  float srWorks=max(1.-smoothstep(9.,30.,length(p-vec2(3.,-60.))),.45*smoothstep(.56,.70,gdMid));
  vec3 srEarth=mix(land,land.ggg*vec3(1.22,1.05,.84),.35)*.86;
  srEarth=mix(srEarth,dot(srChip.rgb,vec3(.3,.6,.1))*vec3(4.1,3.95,3.6)+.05,.72*srWorks*smoothstep(.46,.68,srChip.a));
  land=mix(land,srEarth,summit);
  srStone.rgb*=gdBreak(p,gdPatch,gdRange,gdDx,gdDy);
  srStone.rgb*=vec3(.73,.715,.69);
  land=mix(land,srStone.rgb,outcrop);
  slopeDetail=mix(slopeDetail,srLean*mix(1.5,.75,max(srBed,.6*srFeet))*(1.-smoothstep(28.,75.,gdRange)),outcrop);
  ledge=outcrop*srNearby*(-.022*srFace-.012*srJoint-.022*srBed);
  matRelief*=1.-outcrop;turf*=1.-outcrop;
`;

/** Marks the instances of a rock mesh for the landscape material: bare stone all round. */
export function bareRock(mesh){
  if(mesh.isInstancedMesh&&!mesh.instanceColor)mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3).fill(1),3);
  return mesh;
}
