// How his cloth looks close by: the threads, their thick and thin places, wool that stands off the edge and catches the
// light, light that comes through thin cloth, hems, seams, mends, salt and dust. All in the metres of the loom, so a
// thread runs down a fold as it does in cloth. What a garment is made of are numbers (see look()).
//
//   look({colour, threads, …}) → numbers for both materials      weave(cloth, numbers) → material of the cloth
//   shadow(cloth) → customDepthMaterial                          yarn() → the one small picture that all share
import * as T from 'three';
import {NET} from './hero-loom.js';

// One tile, 256 threads each way. r: thick places of the warp, g: of the weft, b: fibres, a: blots and small creases.
let tile=null;
export function yarn(){
  if(tile)return tile;const n=256,a=new Uint8Array(4*n*n),rnd=seed(406),wrap=i=>(i+n)%n;
  const noise=(sx,sy)=>{ // smooth noise that closes on itself, one value every sx by sy threads
    const w=Math.round(n/sx),h=Math.round(n/sy),v=Float32Array.from({length:w*h},()=>rnd());
    return (x,y)=>{const u=x/sx,q=y/sy,i=Math.floor(u),j=Math.floor(q),f=u-i,g=q-j,s=f*f*(3-2*f),t=g*g*(3-2*g),at=(i,j)=>v[(j%h)*w+i%w];return (at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t};
  };
  const runs=[[1,16,.52],[1,32,.30],[2,32,.18]].map(([w,l,k])=>[noise(w,l),noise(l,w),k]),blot=[[64,.45],[32,.3],[16,.25]].map(([s,k])=>[noise(s,s),k]),fine=noise(2,2),even=v=>Math.max(0,Math.min(1,.5+(v-.5)*1.7));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const o=4*(y*n+x);let p=0,q=0,b=0;for(const [f,g,k] of runs){p+=k*f(x,y);q+=k*g(x,y)}for(const [f,k] of blot)b+=k*f(x,y);
    a[o]=255*even(p);a[o+1]=255*even(q);a[o+2]=255*(.55*rnd()+.45*fine(x,y));a[o+3]=255*even(b);
  }
  tile=new T.DataTexture(a,n,n,T.RGBAFormat);tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.anisotropy=8;tile.needsUpdate=true;void wrap;return tile;
}
function seed(s){return ()=>{s=Math.imul(s^s>>>15,1|s);s=s+Math.imul(s^s>>>7,61|s)^s;return ((s^s>>>14)>>>0)/4294967296}}

const colour=c=>new T.Color(c);
/** Everything about a cloth that is a number. Lengths in metres of the loom (his own space). */
export function look({colour:main,threads=[600,600],size=[1,1],belt=.5,slot=9,neck=[0,0],slub=.10,mottle=.08,fuzz=.5,through=.03,rough=.93,band=null,all=false,fade=.10,fadeTo=null,salt=0,dust=.0,dustTo=0xa79a80,fold=0,mends=[],stitch=null,relief=1,hem=.011,air=[1.03,1,.95]}){
  const m=k=>mends[k]??{},v4=(...a)=>new T.Vector4(...a);
  return {
    cColour:{value:colour(main)},cYarn:{value:yarn()},cThreads:{value:new T.Vector2(...threads)},cSize:{value:v4(...size,belt,slot)},cNeck:{value:new T.Vector2(...neck)},
    cGrain:{value:v4(slub,mottle,relief,hem)},cWool:{value:v4(fuzz,through,fade,fold)},cFade:{value:colour(fadeTo??main)},cSoil:{value:v4(salt,dust,0,0)},cDust:{value:colour(dustTo)},cWet:{value:0},cAir:{value:new T.Vector3(...air)},
    cBand:{value:v4(band?.from??0,band?.width??0,band?({plain:0,lozenge:1,lines:2}[band.pattern]??0):0,all?1:0)},cBandA:{value:colour(band?.colour??main)},cBandB:{value:colour(band?.second??main)},
    cStitch:{value:colour(stitch??colour(main).multiplyScalar(.55))},
    cMendAt:{value:[0,1,2].map(k=>v4(...m(k).at??[9,9],...m(k).half??[.01,.01]))},cMendHow:{value:[0,1,2].map(k=>v4(m(k).back?1:0,m(k).darn?1:0,m(k).turn??0,m(k).at?1:0))},cMendColour:{value:[0,1,2].map(k=>colour(m(k).colour??main))},
  };
}

const PARS=/* glsl */`
  varying vec2 vLoom;varying vec4 vLie;varying vec3 vWarp;varying float vHid;
  uniform sampler2D cYarn;uniform vec2 cThreads,cNeck;uniform vec4 cSize,cGrain,cWool,cSoil,cBand,cMendAt[3],cMendHow[3];uniform vec3 cColour,cBase,cFade,cDust,cBandA,cBandB,cStitch,cMendColour[3];uniform float cWet;uniform vec3 cAir;
  float ctOpen,ctNear,ctSeam,ctThick,ctRim;vec3 ctRaw;vec2 ctPx;
  float ctLine(float d,float half_,float px){return clamp((half_-abs(d))/px+.5,0.,1.);}
  // Stitches along x: length, gap, slant.
  float ctSew(vec2 p,float every,float long_,float wide,float slant,float px){p.x+=p.y*slant;float c=(fract(p.x/every)-.5)*every;return ctLine(c,long_*.5,px)*ctLine(p.y,wide*.5,px);}
  // Rough height of the cloth, metres: thick threads and small creases.
  float ctHigh(vec2 q){vec4 y=texture2D(cYarn,q*cThreads/256.);return (y.r+y.g)*.00016+texture2D(cYarn,q*vec2(2.6,1.9)+.31).a*.0016+texture2D(cYarn,q*vec2(6.3,4.1)).a*.0005;}
`;
const LIGHT=/* glsl */`
  void RE_Direct_Cloth(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
    RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    float nl=dot(geometryNormal,directLight.direction);vec3 c=material.diffuseContribution;
    // The nap: fibres that stand up shine at the edge of a fold, from the front a little, from behind like a seam of light.
    reflectedLight.directDiffuse+=RECIPROCAL_PI*c*cWool.x*ctRim*(directLight.color*saturate(nl+.25)*.9+ctRaw*saturate(.35-nl)*1.5*saturate(-dot(geometryViewDir,directLight.direction)+.35));
    // Through the cloth: every thread between the light and the eye takes its share, and colours it once more.
    // Where the sun only grazes thin wool, the round threads still have light on their sides: without it a grey line like dirt would
    // run between what the sun lights from before and what it shines through.
    if(nl<.35){float by=nl<-.35?-nl:(.35-nl)*(.35-nl)/1.4,side_=max(0.,1.-abs(nl)/.35);reflectedLight.directDiffuse+=RECIPROCAL_PI*ctRaw*c*cWool.y*(sqrt(c)*by*ctThick*3.2+.75*side_*side_);}
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Cloth
`;
const COLOUR=/* glsl */`
  vec2 q=vLoom;bool ctOut=gl_FrontFacing;ctPx=fwidth(q);float px=max(max(ctPx.x,ctPx.y),1e-5);vec2 thread=q*cThreads;
  // The page darkens hollows once more by itself (ssao), so here only the wide shade: what a fold sees less of the sky, the lit fold beside it gives back.
  ctOpen=ctOut?.40+.60*vLie.x:.36+.60*vLie.y;ctNear=1.-smoothstep(.22,.62,px*max(cThreads.x,cThreads.y));ctThick=1.;ctSeam=0.;ctRaw=vec3(0.);
  vec4 yarn=texture2D(cYarn,thread/256.);float blot=texture2D(cYarn,q*vec2(1.7,1.3)+.17*vLie.z).a,blot2=texture2D(cYarn,q*vec2(5.1,4.3)+.4).a;
  vec3 wool=cColour;float back=vLie.z,edgeL=q.x,edgeR=cSize.x-q.x,up=q.y,down=cSize.y-q.y;
  // Bleached where the sun and the rain fall on it.
  wool=mix(wool,cFade,cWool.z*smoothstep(.62,.98,q.y/cSize.y+.16*(blot-.5))*step(cBand.w,.5));
  // Bands woven in.
  vec2 e=vec2(q.x,up);if(cBand.w>.5){float side_=min(edgeL,edgeR),top_=min(up,down);e=side_<top_?vec2(q.y,side_):vec2(q.x,top_);}
  if(cBand.y>0.){
    float y=(e.y-cBand.x)/cBand.y,py=px/cBand.y,in_=clamp(y/py+.5,0.,1.)*clamp((1.-y)/py+.5,0.,1.);
    vec3 ink=cBandA;
    if(cBand.z>.5&&cBand.z<1.5){
      // A chain of lozenges, a cross in each, between two lines.
      float cell=cBand.y*.86,ex=abs(fract(e.x/cell)-.5)*2.,ey=abs(y-.5)*2./.62,d=ex+ey,pd=px*2.6/cell;
      float ring=clamp((.17-abs(d-.80))/pd+.5,0.,1.),dot_=clamp((.26-d)/pd+.5,0.,1.),lines=max(ctLine(y-.07,.055,py),ctLine(y-.93,.055,py)),far=smoothstep(.25,.7,pd);
      in_*=mix(max(max(ring,dot_),lines),.52,far);
    }else if(cBand.z>1.5){
      // Two red threads at each edge, between them twill that turns to and fro every finger's breadth: a woven braid, no painted line.
      float l=max(max(ctLine(y-.07,.030,py),ctLine(y-.93,.030,py)),max(ctLine(y-.17,.016,py),ctLine(y-.83,.016,py)));
      float cell=cBand.y*.30,pc=px/cell,ex=e.x/cell,ey=(y-.5)*cBand.y/cell,zig=abs(fract(ex*.5)-.5)*2.,d=abs(fract((ey+zig)*1.)-.5)*2.,twill=clamp((d-.42)/(pc*2.+.10)+.5,0.,1.)*step(.21,y)*step(y,.79);
      float gone=smoothstep(.22,.55,pc),mid=mix(twill,.52*step(.21,y)*step(y,.79),gone);ink=mix(cBandA,cBandA*vec3(.80,.72,.62),mid*.75);ink=mix(ink,cBandB,l*mix(1.,.8,gone));ink*=.90+.20*blot;
    }
    wool=mix(wool,ink,in_*(.93+.07*yarn.g));
  }
  // Mends.
  for(int k=0;k<3;k++){
    vec4 how=cMendHow[k];if(how.w<.5||abs(how.x-back)>.5)continue;vec4 at=cMendAt[k];float s=sin(how.z),c=cos(how.z);vec2 p=mat2(c,-s,s,c)*(q-at.xy),h=at.zw;
    p+=.0016*(vec2(texture2D(cYarn,q*3.).a,texture2D(cYarn,q.yx*3.).a)-.5);vec2 d=abs(p)-h;float out_=max(d.x,d.y);
    if(how.y>.5){
      // A darn: new yarn over and under, thinner towards the edge.
      float r=length(p/h),cover=1.-smoothstep(.72,1.02,r+.25*(yarn.b-.5));vec2 g=p/.0021;float over=mod(floor(g.x)+floor(g.y),2.),v=over>.5?abs(fract(g.x)-.5):abs(fract(g.y)-.5);
      wool=mix(wool,cMendColour[k]*(.80+.45*(1.-2.*v)*ctNear+.18*(1.-ctNear)),cover*.9);ctSeam+=cover*(1.-2.*v)*.4;
    }else{
      float cover=clamp(-out_/px+.5,0.,1.);wool=mix(wool,cMendColour[k]*(.9+.2*texture2D(cYarn,(p*cThreads+91.)/256.).a),cover);
      // Its edge is turned under and stands up; it is sewn on with a thick thread, not two stitches alike.
      vec2 side_=d.x>d.y?vec2(p.y,out_):vec2(p.x,out_);float jag=texture2D(cYarn,vec2(floor(side_.x/.0085)*.137,.3)).b;
      float sew=ctSew(side_+vec2(0.,.0002+.0022*(jag-.5)),.0085,.0021,.0062+.002*jag,.35,px);
      wool*=1.-.42*ctLine(out_-.0012,.0013,px);wool=mix(wool,cStitch,sew*.9);ctSeam+=cover*smoothstep(-.004,-.0005,out_)+sew;
    }
  }
  // Seams at the side and on the shoulder, and the hem turned over and caught down.
  float seam=1.;
  if(cBand.w<.5){
    float side_=min(edgeL,edgeR);if(up<cSize.w){wool*=1.-.34*ctLine(side_,.0014,px);float sew=ctSew(vec2(q.y,side_-.0035),.0115,.004,.0016,1.1,px);wool=mix(wool,cStitch,sew*.55);ctSeam+=smoothstep(.006,.001,side_)*.6;}
    if(q.x<cNeck.x||q.x>cNeck.y){wool*=1.-.30*ctLine(down,.0014,px);ctSeam+=smoothstep(.006,.001,down)*.6;}
    float hem_=min(up,(q.x>cNeck.x&&q.x<cNeck.y)?down:9.),sew=ctSew(vec2(q.x,hem_-cGrain.w),.0068,.0022,.0034,.7,px);
    wool=mix(wool,cStitch,sew*.62);wool*=1.-.14*ctLine(hem_-cGrain.w-.002,.0012,px);ctSeam+=smoothstep(cGrain.w+.0015,cGrain.w-.0005,hem_)*.7;ctThick*=mix(1.,.4,smoothstep(cGrain.w+.001,cGrain.w-.001,hem_));
  }
  if(cWool.w>0.){float l=abs(up-cWool.w-.0014*(blot2-.5));wool=mix(wool,cFade*1.06,.42*smoothstep(.0042,.0008,l)*(.5+.5*yarn.g));wool*=1.-.10*smoothstep(.012,.004,l)*smoothstep(.003,.006,l);}
  // Wool of several sheep: no two throws of the shuttle alike.
  wool*=1.+cGrain.x*((yarn.r-.5)+(yarn.g-.5))*1.6;wool*=1.+cGrain.y*(1.5*(blot-.5)+(blot2-.5));wool*=mix(vec3(1.),vec3(1.05,1.,.93),(blot-.5)*cGrain.y*5.);
  // The threads themselves, over and under.
  vec2 cell=floor(thread),f=fract(thread)-.5;float warp=mod(cell.x+cell.y,2.),across=warp>.5?f.x:f.y,along=warp>.5?f.y:f.x,round_=1.-4.*across*across;
  wool*=mix(1.,.62+.50*round_*(1.-1.1*along*along)+.16*(yarn.b-.5),ctNear);
  // Salt of dried sweat, dust from the road.
  if(cSoil.x>0.){float w=.075+.034*(blot-.5)+.012*(blot2-.5),l=up-w,w2=w-.021-.02*(blot2-.5),part_=smoothstep(.36,.66,texture2D(cYarn,vec2(q.x*2.3+.2+.3*back,.71)).a);wool=mix(wool,vec3(.52,.46,.38),cSoil.x*(.50*part_*smoothstep(.0055,.0004,abs(l))*(.4+.9*yarn.b)+.30*(1.-part_)*smoothstep(.005,.0006,abs(up-w2))+.10*smoothstep(-.045,-.004,l)*step(l,0.)*(.2+1.2*blot2)));}
  if(cSoil.y>0.){float d=cSoil.y*smoothstep(.26,-.05,up+.16*(blot2-.5))*(.35+.65*smoothstep(.35,.75,blot2+.2*(yarn.b-.5)));wool=mix(wool,cDust,d*step(cBand.w,.5));}
  if(vLie.w>.5)wool*=.94;
  diffuseColor.rgb*=wool/max(cBase,vec3(.002)); // what the water did to the colour stays
`;
const RELIEF=/* glsl */`
  {
    vec3 A=dFdx(-vViewPosition),B=dFdy(-vViewPosition);vec2 qx=dFdx(vLoom),qy=dFdy(vLoom);float w=length(A)+length(B);
    float k=cGrain.z*(1.-smoothstep(.004,.016,.5*w));
    if(k>0.&&length(qx)+length(qy)<.05){float h=ctHigh(vLoom),hx=ctHigh(vLoom+qx)-h,hy=ctHigh(vLoom+qy)-h;vec3 R=cross(B,normal),Q=cross(normal,A);float D=dot(A,R);normal=normalize(abs(D)*normal-sign(D)*k*(hx*R+hy*Q)*faceDirection);}
    if(ctNear>0.){
      vec3 t=normalize(vWarp-normal*dot(vWarp,normal)),b=cross(normal,t)*(1.-2.*vLie.z)*faceDirection;vec2 thread=vLoom*cThreads,cell=floor(thread),f=fract(thread)-.5;float warp=mod(cell.x+cell.y,2.);
      vec2 g=warp>.5?vec2(-2.2*f.x,-.9*f.y):vec2(-.9*f.x,-2.2*f.y);normal=normalize(normal-ctNear*.42*(g.x*t+g.y*b)*-1.);
    }
  }
  ctRim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);
`;
const VERTEX=s=>s.replace('#include <common>','#include <common>\nuniform vec4 uHands[2];uniform vec4 cBand;\n'+NET).replace('#include <beginnormal_vertex>','net();vec3 netSay=NET_NORMAL;vec3 objectNormal=normalize(netU*netSay.x+netB*netSay.y+netN*netSay.z);').replace('#include <begin_vertex>','vec3 transformed=netAt;vWarp=normalize(normalMatrix*netU);')
  // Under the mantle: drawn a little farther from the lens than it is, the mantle a little nearer, so that no fold of the one
  // comes through the other; and all cloth a little nearer than the skin under it.
  .replace('#include <project_vertex>','#include <project_vertex>\n// But where his hand is it lies as far off as it is, or it would be drawn over the fingers that lie on it.\n// The pouch over the belt lies double, and a hand can push the outer layer in past the inner one. Wool of a tunic that turns its inner\n// side to the eye gives way, and the layer behind it closes over it.\n{float inner_=cBand.w<.5?.06*smoothstep(.05,-.25,dot(normalize(transformedNormal),normalize(-mvPosition.xyz))):0.;float hand_=smoothstep(.07,.125,min(distance(netAt,uHands[0].xyz),distance(netAt,uHands[1].xyz)));vec4 deeper=projectionMatrix*(mvPosition-vec4(0.,0.,mix(.004,.010*netUnder-(.034+.055*smoothstep(.96,.82,netAt.y))*netOver-.008,hand_)+inner_,0.));gl_Position.z=deeper.z*gl_Position.w/deeper.w;}');

/** How much of the sun is left in his own shadow there. What stands farther off than he is long in the arm throws the whole of its shadow. */
const OWN='.36';
/** base: the colour that the wardrobe gives it, by which others know the garment. */
export function weave(cloth,numbers,{side=T.DoubleSide,base=numbers.cColour.value}={}){
  base=new T.Color(base);const m=new T.MeshStandardMaterial({color:base,roughness:.93,side});m.defines={...m.defines};const ways=!!cloth.ways;if(ways)m.defines.HERO_WAYS='';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,cloth.uniforms,numbers,{cBase:{value:base.clone()}});const begin=T.ShaderChunk.lights_fragment_begin,shade='#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )',at=begin.indexOf(shade),call=begin.indexOf('RE_Direct(',at);if(at<0||call<0)throw Error('Missing Three light hooks');
    // The sun behind the cloth, asked for a hand's breadth nearer to the sun, so that the cloth does not stand in its own light.
    const thru=`#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
      vec3 ctOwn=ctRaw;
      if(receiveShadow&&dot(geometryNormal,directLight.direction)<.35&&cWool.x+cWool.y>.02)ctRaw*=getShadow(directionalShadowMap[ i ],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[ i ]-vec4(0.,0.,.035*ctStep,0.));
      if(receiveShadow&&ctClear>.01&&dot(geometryNormal,directLight.direction)>0.)directLight.color=max(directLight.color,ctOwn*ctClear*${OWN}*getShadow(directionalShadowMap[ i ],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[ i ]-vec4(0.,0.,.75*ctStep,0.)));
      #endif\n`;
    s.vertexShader=VERTEX(s.vertexShader).replace('void main() {','flat varying float ctStep;varying float ctClear;\nvoid main() {').replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
      ctStep=ctClear=0.;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        ctStep=length(vec3(directionalShadowMatrix[0][0].z,directionalShadowMatrix[0][1].z,directionalShadowMatrix[0][2].z));
        // Over the belt the blouse has hollows that look up. In the shade of his own shoulder they have only the blue of the sky, and all round them
        // the wool has the warm light of the ground: one dark spot, like a stain. There his own shadow is a little lighter.
        ctClear=cBand.w<.5?smoothstep(1.02,1.07,netAt.y)*smoothstep(1.30,1.18,netAt.y):0.;
      #endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nflat varying float ctStep;varying float ctClear;\n'+PARS).replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LIGHT)
      .replace('#include <color_fragment>','#include <color_fragment>\n{'+COLOUR+'}').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+RELIEF)
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.45;material.specularColorBlended*=.45;material.specularF90*=.35;')
      .replace('#include <lights_fragment_begin>',begin.slice(0,at)+'ctRaw=directLight.color;\n\t\t'+begin.slice(at,call)+'\n'+thru+begin.slice(call))
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {vec3 c=clamp(material.diffuseContribution,0.,1.),o=vec3(ctOpen);vec3 deep=max(o,((o*(2.0404*c-.3324)-4.7951*c+.6417)*o+2.7552*c+.6903)*o);
        // Wool in the shade: the nap catches light from all round and gives it back a little paler than the thread is.
        float grey=dot(reflectedLight.indirectDiffuse,vec3(.3,.55,.15));reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,vec3(grey),.14*cWool.x)*cAir*deep*(1.12+cWool.x*(.48+.55*ctRim));reflectedLight.indirectSpecular*=ctOpen*.35;}`);
  };
  m.customProgramCacheKey=()=>'hero-weave-10'+(ways?'w':'');return m;
}
/** The shadow has to know where the shader puts the points. */
export function shadow(cloth){
  const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),ways=!!cloth.ways;if(ways)m.defines={...m.defines,HERO_WAYS:''};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,cloth.uniforms);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+NET).replace('#include <begin_vertex>','net();vec3 transformed=netAt;')};
  m.customProgramCacheKey=()=>'hero-weave-shadow-2'+(ways?'w':'');return m;
}
