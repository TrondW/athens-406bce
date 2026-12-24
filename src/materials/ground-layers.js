// The ground underfoot. Six scanned surfaces share two texture arrays, so the
// terrain shader needs no more texture units than it did for one soil map.
// pipeline/ground_layers.py packs them. Which surface lies where follows
// slope, wear, shade and shelter. The pattern is conjectural: nobody recorded
// the open ground of 406 BCE. The rock is the hard grey Acropolis limestone
// (Higgins & Higgins, A Geological Companion to Greece and the Aegean, 1996).
import {DataArrayTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RGBAFormat,RGFormat,SRGBColorSpace} from 'three';

const size=1024,count=6;
async function pixels(name){
  const image=new Image();
  image.src=new URL('../data/finishes/'+name+'.webp',import.meta.url).href;
  await image.decode();
  const canvas=typeof OffscreenCanvas==='undefined'?Object.assign(document.createElement('canvas'),{width:size,height:size*count}):new OffscreenCanvas(size,size*count);
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);
  return c.getImageData(0,0,size,size*count).data;
}
function array(data,format,name){
  const t=new DataArrayTexture(data,size,size,count);
  Object.assign(t,{name,format,wrapS:RepeatWrapping,wrapT:RepeatWrapping,magFilter:LinearFilter,
    minFilter:LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:8,unpackAlignment:1,needsUpdate:true});
  return t;
}
export async function groundArrays(){
  const [rgb,relief]=await Promise.all([pixels('ground-colour'),pixels('ground-relief')]);
  const colour=new Uint8Array(rgb.buffer),slope=new Uint8Array(size*size*count*2);
  for(let i=0,j=0;i<colour.length;i+=4,j+=2){colour[i+3]=relief[i+2];slope[j]=relief[i];slope[j+1]=relief[i+1]}
  const ground=array(colour,RGBAFormat,'Attica · ground colour and height');
  ground.colorSpace=SRGBColorSpace;
  return {ground,relief:array(slope,RGFormat,'Attica · ground slopes')};
}

export const groundLayerFunctions=/* glsl */`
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
`;

// Needs p, n, pos, town, cliff, chart, zone, agora, civic, summit, tread, walked, fringe, moist,
// turf, newLeaf, parched, drift, seam, patchTone, marks and useLevel in scope.
export const groundLayers=/* glsl */`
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
  float gdScree=smoothstep(.045,.17,gdSteep)*smoothstep(.44,.62,ahNoise(p*.117+61.)+.35*(gdNear-.5))*(1.-.6*gdGrass);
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
  float gdRock=smoothstep(.030,.13,gdSteep)*gdHill*(1.-.9*tread)*(1.-summit)*(1.-cliff)*(1.-smoothstep(.02,.16,chart.r+chart.g));
  gdRock*=smoothstep(.56,.66,gdCrag+.42*smoothstep(.05,.30,gdSteep)-.06);
  vec2 gdRise=vec2(dFdx(pos.y),dFdy(pos.y));
  if(gdRock>.01){
    vec4 lime=gdTake(2.,p+vec2(.8*pos.y,1.7*pos.y),3.9,.7,gdPick+1.3,
      gdDx+vec2(.8,1.7)*gdRise.x,gdDy+vec2(.8,1.7)*gdRise.y,gdOther);
    float keep=1.-smoothstep(.12,.42,fwidth(gdBed)/1.18);
    float face=smoothstep(.50,.62,gdRiser)*(1.-smoothstep(.86,1.,gdRiser))*keep*smoothstep(.30,.62,ahNoise(p*.37+vec2(9.*gdRung,3.))+.35*(gdRough-.5));
    float crack=smoothstep(.40,.5,gdRiser)*(1.-smoothstep(.5,.60,gdRiser))*keep*smoothstep(.35,.6,gdRough);
    lime.rgb*=mix(vec3(.62,.60,.59),vec3(.90,.83,.74),gdMix)*(.72+.42*gdRough);
    lime.rgb*=1.-.16*face-.42*crack;
    // Weathered joints split the pavement into blocks, wider than deep.
    vec2 joints=mat2(.8,-.6,.6,.8)*p*.19+.5*vec2(gdMid,gdNear);
    vec2 jx=mat2(.8,-.6,.6,.8)*gdDx*.19,jy=mat2(.8,-.6,.6,.8)*gdDy*.19;
    float split=1.-textureGrad(arCracks,joints,jx,jy).r;
    float bare=clamp(textureGrad(arCliff,joints,jx,jy).g/brightness,.3,1.6);
    lime.rgb*=mix(1.,bare,.60)*(1.-.62*split);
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
  float srRise=ahNoise(p*vec2(.19,.27)+vec2(3.*gdMid,17.))+.38*ahNoise(p*.83+9.)+.14*ahNoise(p*2.9+3.);
  float srStep=srRise*4.2,srFace=smoothstep(.80,.97,fract(srStep))*(1.-.75*srBed)*(1.-smoothstep(.15,.5,fwidth(srStep)));
  // A few long joints, open and filled with earth, running with the hill.
  vec2 srJ=mat2(.92,-.39,.39,.92)*p+vec2(.9,.55)*(gdMid+.5*srWarp);
  float srJoint=abs(ahNoise(srJ*vec2(.11,.62)+40.)-.5),srWide=.003+.012*gdNear;
  srJoint=(1.-smoothstep(srWide,srWide+.014+2.*fwidth(srJ.y)*.3,srJoint))*smoothstep(.40,.62,gdMid+.3*srWarp)*srNearby*(1.-srBed);
  outcrop=summit*smoothstep(.36,.60,zone.g+.30*(gdNear-.5)+.22*(gdTop.a-.5)-.22*(gdMid-.5));
  vec2 srLean;
  vec4 srStone=gdTake(2.,p,3.3,.7,gdPick+1.3,gdDx,gdDy,srLean);
  float srGrey=dot(srStone.rgb,vec3(.3,.6,.1));
  vec3 srTone=mix(vec3(.93,.93,.97),vec3(1.16,1.03,.86),smoothstep(.34,.66,gdMix));
  srTone=mix(srTone,vec3(1.18,.94,.80),.6*smoothstep(.60,.78,ahNoise(p*.47+70.)));
  srStone.rgb=mix(srStone.rgb,vec3(srGrey),.45)*srTone*(.98+.36*gdRough);
  // Feet polish the crowns and rub earth into the rest.
  srStone.rgb=mix(srStone.rgb,srGrey*vec3(1.22,1.13,.98)+vec3(.018,.014,.008),.55*srFeet*smoothstep(.4,.7,srStone.a));
  srStone.rgb*=1.-.30*srFace-.42*srJoint;
  srStone.rgb=mix(srStone.rgb,gdTop.rgb,.5*srJoint);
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
  ledge=outcrop*srNearby*(-.05*srFace-.02*srJoint-.022*srBed);
  matRelief*=1.-outcrop;turf*=1.-outcrop;
`;
