// The red channel of a dark vein is not a height map. Use normalized
// luminance for fine grain only. Form large joints from the supplemental
// material's packed cavity map, and let geometry carry the major relief.
import {ShaderChunk,Vector3,Vector4} from 'three';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../geo/ephemeris.js';
import {SKY_UNIFORMS} from '../core/webgpu_sky.js';
import {gardenWeights} from '../living/garden-sun.js';
import {HALF_TRACK} from '../city/cart-routes.js';
import {courtBounds} from '../world/summit-contact.js';
import {summitPoint,westBay} from '../world/parthenon-axis.js';
import {chamberLamps,partitionZ} from '../arch/parthenon.js';
import {castPosition} from '../arch/parthenon-cast.js';

const varyings = /* glsl */ `
varying vec3 vAfWorld;
varying vec3 vAfLocal;
varying vec2 vAfUV;
varying vec4 vAfDetail;
uniform float afTime;
uniform int afStyle;
`;

// Surface gradient in view space. The denominator is the projected area
// of the pixel, so the same height in metres works at any camera distance.
const gradient = /* glsl */ `
vec3 afSlope(vec3 N, vec2 dh, float limit) {
  vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
  vec3 R=cross(dy,N), S=cross(N,dx);
  float area=dot(dx,R);
  vec3 g=(R*dh.x+S*dh.y)*sign(area)/max(abs(area),1.e-10);
  return normalize(N-g*inversesqrt(1.+dot(g,g)/(limit*limit)));
}
`;

const surfaceFunctions = /* glsl */ `
uniform sampler2D afPlate;
uniform vec4 afGrain;
uniform float afWet, afPaint;
#ifdef AF_COURT
  uniform vec4 afPath;
#endif
#if defined(AF_CHAMBER) || defined(AF_CAST)
  uniform float afNight;
  varying vec2 vAfAxis;
  // Both unmerged meshes have a vertical local Y. Express the reflected
  // eye ray in their own frame, even if the camera rebases or turns.
  vec3 afRoom(vec3 world){
    return vec3(dot(world.xz,vAfAxis),world.y,dot(world.xz,vec2(-vAfAxis.y,vAfAxis.x)));
  }
#endif
#ifdef AF_PROBE
  uniform sampler2D afSkyReturn;
  uniform vec3 afLow,afHigh;
  uniform vec4 afProbe;
  vec3 afReflection(vec3 ray){
    vec3 t=min((afHigh-vAfLocal)/max(ray,vec3(.00001)),
               (vAfLocal-afLow)/max(-ray,vec3(.00001)));
    vec3 dir=normalize(vAfLocal+ray*min(t.x,min(t.y,t.z))-afProbe.xyz);
    vec2 uv=vec2(.5-atan(dir.x,dir.z+.000001)*.159154943,
                 .5+asin(clamp(dir.y,-1.,1.))*.318309886);
    vec3 value=texture2D(afSkyReturn,uv).rgb;
    return value*value*afProbe.w*1.82;
  }
#endif
#ifdef AF_CHAMBER
  uniform vec3 afLamps[4];
  uniform float afWall, afDais;
  // A little roughness broadens the reflected flame. Paving behind the
  // partition never sees a lamp in the other chamber.
  float afLamp(vec3 centre,vec3 ray,float gloss){
    vec3 delta=centre-vAfLocal;
    float d2=max(.001,dot(delta,delta));
    float facing=max(0.,dot(ray,delta)*inversesqrt(d2));
    float lobe=pow(facing,88.+338.*gloss);
    float contact=smoothstep(.10,.65,dot(delta.xz,delta.xz));
    float pulse=1.+.06*sin(afTime*7.2+centre.x*2.36)+.035*sin(afTime*12.3-centre.z);
    return (lobe*gloss*7.+.37)*pulse*contact/(.25+d2);
  }
#endif
#ifdef AF_SECONDARY
  uniform sampler2D afDetailColor, afMask;
#endif
#ifdef AF_CHART
  uniform sampler2D afChart;
  varying vec2 vAfChart;
#endif
#ifdef AF_SLIP
  varying vec3 vAfClay, vAfSlip;
#endif

#ifdef AF_FORT
  varying vec4 vAfWall;
#endif
#if defined(AF_COURSES) || defined(AF_FORT)
// Integrate thin joints over a pixel footprint so a horizontal bed line
// doesn't shimmer on foreshortened marble when walking past a colonnade.
float afJoint(float p,float spacing,float width,float pixel) {
  float d=abs(fract(p/spacing+.5)-.5)*spacing;
  return (1.-smoothstep(max(0.,width-.5*pixel),width+.5*pixel,d))
    *min(1.,2.*width/pixel);
}
#endif

float afLuma(vec3 c){ return dot(c,vec3(.25,.65,.10)); }

// Mip selection is implicit in all 3 projections, even at a meeting of two
// planes. Avoid a dominant-axis jump on the rounded flutes and capitals.
vec3 afStone(vec3 p, vec3 weights) {
  return texture2D(afPlate,p.zy).rgb*weights.x+
         texture2D(afPlate,p.xz).rgb*weights.y+
         texture2D(afPlate,p.xy).rgb*weights.z;
}

${gradient}
vec3 afRelief(vec3 N, float height) {
  return afSlope(N,vec2(dFdx(height),dFdy(height)),.57735);
}
`;

const surface = /* glsl */ `
{
  vec3 N=normalize(nonPerturbedNormal*mat3(viewMatrix));
  float up=max(0.,N.y), side=1.-abs(N.y);
  vec3 weights=N*N;
  weights*=weights;
  weights/=max(.0001,dot(weights,vec3(1.0)));
  vec3 p=vAfWorld*afGrain.x;
  #ifdef AF_COURT
    // Change the cut of the grain across physical slab boundaries, while
    // retaining the world coordinates for continuous silt and footprints.
    vec3 broad=p;
    p.xz+=vAfLocal.xz*.17;
  #endif
  float detail=1.-smoothstep(20.,115.,length(vViewPosition));
  // Coarsest mip is a cheap neutral reference for a photographic plate.
  // These textures are uploaded as sRGB and sampled in scene-linear space.
  vec3 meanColor=max(textureLod(afPlate,vec2(.5),14.).rgb,vec3(.026));
  vec3 plate=afStone(p,weights)/meanColor;
  // Two oblique projections at unrelated frequencies break up repetition.
  vec2 oblique=vec2(p.x+.36*p.y-.67*p.z,p.z+.73*p.y+.41*p.x);
  #ifdef AF_COURT
    oblique=broad.xz;
  #endif
  float pores=afLuma(texture2D(afPlate,oblique*4.41).rgb/meanColor)-1.;
  float wash=afLuma(texture2D(afPlate,oblique*.186).rgb/meanColor)-1.;
  float tone=afLuma(plate)-1.;
  float grain=clamp(tone*.81+wash*.39+pores*.36,-.68,.59);
  vec3 tint=clamp(plate-vec3(tone+1.),vec3(-.26),vec3(.26));
  float wear=clamp(vAfDetail.y,0.,1.);
  float cavity=clamp(vAfDetail.x,0.,1.);
  float relief=(tone*.63+pores*.25)*afGrain.z;
  float gloss=wear*.075;
  float water=clamp(afWet*(.27+.76*up),0.,1.);
  float stain=smoothstep(.035,.43,-wash-.22*grain);
  vec3 colorScale=vec3(1.)+(vec3(grain)+tint*.48)*afGrain.y;
  colorScale*=mix(vec3(1.),vec3(.92,.865,.79),stain*afGrain.w);
  colorScale*=1.+.064*wear-.37*cavity;
  #ifdef AF_FORT
    // Surface coordinates survive batching. The horizontal tangent follows
    // each wall even at the diagonal faces on the approach to the gates.
    bool clay=afStyle==14;
    float rise=vAfWall.y, drop=vAfWall.z;
    float body=side*smoothstep(.54,1.63,rise+drop);
    float corner=smoothstep(.81,1.,abs(vAfWall.w))*body;
    float along=dot(vAfWorld.xz,vec2(N.z,-N.x))/max(.3,length(N.xz));
    float h=clay?.46:.68, w=clay?.92:afStyle==15?1.35:1.38;
    float y=vAfWorld.y+.005*grain;
    float row=floor(y/h);
    float run=along+w*(.5*row+.13*sin(row*3.7))+.006*pores;
    vec2 px=max(fwidth(vec2(along,vAfWorld.y)),vec2(.001));
    float bed=afJoint(y,h,clay?.009:.007,px.y);
    float head=afJoint(run,w,clay?.011:.008,px.x);
    float visible=clay?.07+.31*stain:1.;
    float seam=max(bed,head)*body*visible*detail;
    // Keep footprint filtering out of the differentiated height. A second
    // derivative of fwidth is undefined on the target WebGL drivers.
    vec2 gap=abs(fract(vec2(run/w,y/h)+.5)-.5)*vec2(w,h);
    float groove=1.-smoothstep(.002,.026,min(gap.x,gap.y));
    vec2 jointSlope=vec2(dFdx(groove),dFdy(groove))*.0028*body*visible*detail*
      (1.-smoothstep(.012,.047,length(px)));
    float face=fract(dot(floor(vec2(run/w,y/h)),vec2(.381966,.754878)))-.5;
    float streak=texture2D(afPlate,vec2(along*.58,vAfWorld.y*.061)).g/meanColor.g;
    float rain=smoothstep(.74,1.29,streak+.27*wash);
    float foot=(1.-smoothstep(.025,.38+.46*rain,vAfWall.x+.082*grain))*side;
    float hood=(1.-smoothstep(.02,.39,drop))*body;
    float drip=(1.-smoothstep(.12,2.6,drop))*rain*body;
    float splash=(1.-smoothstep(.01,.32+.23*rain,rise))*body;
    float dirt=.35*foot+.21*hood+.16*drip+.09*corner+(clay?.22:.09)*splash;
    colorScale*=vec3(1.)-vec3(.88,1.,1.14)*dirt;
    colorScale*=1.+face*body*visible*.19-.34*seam;
    roughnessFactor+=.065*seam+.051*drip;
    water=clamp(water+afWet*(.43*foot+.34*drip-.17*hood),0.,1.);
  #endif
  #ifdef AF_COURSES
    // The order generator encodes height above drum zero in aux.w.
    // Masonry keeps the local architectural axes through district merges.
    float code=vAfDetail.w;
    bool drum=code>=.8 && code<=2.2;
    bool wall=code>=2.8 && code<=4.2;
    vec2 run=(abs(N.x)>abs(N.z))?vAfLocal.zy:vAfLocal.xy;
    #ifdef AF_ASHLAR
      run=vAfLocal.xy;
    #endif
    float y=drum?(code-1.)*100.:run.y;
    vec2 pixel=max(fwidth(vec2(run.x,y)),vec2(.001));
    float h=drum?1.08:max(.24,(code-3.)*10.);
    float w=2.25*h;
    float x=run.x+fract(floor(y/h)*.5)*w;
    float bed=afJoint(y,h,drum?.0025:.007,pixel.y);
    float head=afJoint(x,w,.005,pixel.x);
    float seam=(drum?bed:wall?max(bed,head):0.)*side*detail;
    colorScale*=1.-seam*.34;
    relief-=seam*.0011;
    #ifdef AF_SHAFT
      // The small colour changes follow the existing drum cuts. Dust
      // collects at the bed and inside flutes, less on the rubbed arrises.
      float cut=drum?fract(vAfDetail.z+.618034*floor(y/h))-.5:0.;
      float foot=(1.-smoothstep(.006,.27,y+.07*wash))*(.56+cavity-.33*wear);
      float deposit=drum?clamp(foot+stain*cavity*1.6,0.,1.):0.;
      colorScale*=vec3(1.)+vec3(.073,.092,.138)*cut-vec3(.18,.24,.33)*deposit;
      roughnessFactor+=.13*deposit;
    #endif
  #endif
  #ifdef AF_SCULPTURE
    colorScale*=mix(.41,1.,smoothstep(.1,.98,vAfDetail.z));
    if(afStyle==12){
      float gilt=smoothstep(.3,.7,vAfDetail.w);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.46,.14),gilt);
      metalnessFactor=mix(metalnessFactor,.89,gilt);
      roughnessFactor=mix(roughnessFactor,.34,gilt);
    }
  #endif
  #ifdef AF_CHART
    float mask=texture2D(afChart,vAfChart).r;
    #ifdef AF_SLIP
      diffuseColor.rgb=mix(vAfClay,vAfSlip,mask);
      roughnessFactor=.72-.33*mask;
    #else
      if(afStyle==10)colorScale*=1.-.73*mask;
      else colorScale*=mix(vec3(.52,.47,.43),vec3(1.),mask);
    #endif
  #endif
  #ifdef AF_SECONDARY
    // Roof UVs are in metres and follow each slope. Road and retaining
    // wall meshes use ENU so a batch boundary cannot form a new joint.
    vec2 texCoord=abs(N.x)>abs(N.z)?vAfWorld.zy:vAfWorld.xy;
    if(abs(N.y)>.65) texCoord=vAfWorld.xz;
    texCoord*=.50;
    if((afStyle==7||afStyle==16) && length(fwidth(vAfUV))>1.e-7) texCoord=vAfUV*.72;
    if(afStyle==8) texCoord=mat2(.31,.15,-.15,.31)*vAfWorld.xz;
    if(afStyle==9) texCoord*=vec2(.88,1.48);
    vec3 rgb=texture2D(afDetailColor,texCoord).rgb;
    vec3 arm=texture2D(afMask,texCoord).rgb;
    float mean=max(.018,afLuma(textureLod(afDetailColor,vec2(.5),14.).rgb));
    float joint=1.-arm.r;
    float value=clamp(afLuma(rgb)/mean,.21,1.74);
    float depth=1.;
    if(afStyle==8){
      // Dust obscures the edges of the separately dressed precincts.
      float edge=abs(vAfUV.x-.5)*2.;
      depth=1.-.69*smoothstep(.56,.96,edge-wash*.35);
    }
    colorScale*=mix(1.,(.36+.64*value)*(1.-.46*joint),depth);
    relief+=(value*.49-joint)*afGrain.z*depth;
    roughnessFactor+=.32*(arm.g-.67)*depth;
  #endif

  if(afStyle==1){ // painted marble
    float loss=clamp(.08+.71*stain+.48*wear,.03,.78);
    diffuseColor.rgb=mix(vec3(.76,.681,.56),diffuseColor.rgb,afPaint*(1.-loss));
  }else if(afStyle==2){ // sheltered limewash
    float low=(1.-smoothstep(.04,.82,vAfLocal.y+.24*grain))*side;
    float streak=afLuma(texture2D(afPlate,vec2(p.x+p.z,p.y*.126)*2.9).rgb/meanColor);
    float runoff=side*smoothstep(.12,.55,1.-streak)*smoothstep(.1,.85,vAfUV.y);
    colorScale*=vec3(1.)-vec3(.18,.23,.32)*low-vec3(.12,.13,.14)*runoff;
    #ifdef AF_HOUSE_WASH
      // The stone plinth keeps most of the wall dry. Rain splash and
      // abrasion expose the buff undercoat in islands just above it.
      // Vary the patches in world metres even on repeated house meshes.
      vec2 faceUV=vec2(vAfWorld.x*.931+vAfWorld.z*.676,vAfLocal.y);
      vec2 patchUV=faceUV*vec2(.137,.245)+vec2(.37,-.22)*oblique.y;
      float patchTone=afLuma(texture2D(afPlate,patchUV).rgb/meanColor)-1.;
      float splash=1.-smoothstep(.55,1.68,vAfLocal.y+.36*patchTone+.24*grain);
      float scour=.48*patchTone+.48*grain+.22*pores+.20*wash;
      float exposed=side*smoothstep(.13,.26,.15*splash-scour)*(.11+.64*splash);
      float chalk=side*smoothstep(.06,.38,scour+.14*stain);
      colorScale*=1.+side*(.27*clamp(patchTone,-.45,.45)+.14*grain);
      colorScale*=vec3(1.)-vec3(.11,.15,.20)*splash*side;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.386,.261),exposed);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.71,.556),.13*chalk);
      relief+=detail*(.0011*patchTone-.0028*exposed);
      roughnessFactor+=.08*exposed+.04*chalk;
      water+=afWet*.22*splash*side;
    #endif
  }else if(afStyle==3||afStyle==12){ // rubbed edges, oxidised cast bronze
    float patina=clamp(.66*stain+.69*cavity-.52*wear,0.,.88);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.103,.081),patina);
    metalnessFactor*=1.-patina*.68;
    roughnessFactor+=.19*patina;
  }else if(afStyle==4){ // ivory/gilt mask and baked local occlusion
    float ivory=clamp(vAfDetail.z,0.,1.);
    diffuseColor.rgb=mix(vec3(.825,.44,.101),vec3(.81,.709,.535),ivory);
    if(vAfDetail.w<.001)diffuseColor.rgb=vec3(.43,.55,.53);
    colorScale*=.13+.87*vAfDetail.w;
    roughnessFactor=mix(.295,.49,ivory);
    metalnessFactor=mix(.86,.025,ivory);
  }else if(afStyle==5){ // margin of the weathered earth shoulder
    float u=vAfUV.x+.09*grain;
    diffuseColor.a*=smoothstep(.03,.18,u)*(1.-smoothstep(.36,.95,u))*.94;
  }else if(afStyle==6){ // damp bank, independent of weather
    float margin=min(vAfUV.x,1.-vAfUV.x);
    diffuseColor.a*=smoothstep(.01,.19,margin+grain*.14);
    water=max(water,smoothstep(.04,.22,margin)*.88);
  }else if(afStyle==11){ // feathered boundary of a field
    float border=min(min(vAfUV.x,1.-vAfUV.x),min(vAfUV.y,1.-vAfUV.y));
    diffuseColor.a*=smoothstep(.008,.18,border+grain*.06);
  }else if(afStyle==16){ // shelter under the eaves and pale exposed tile
    float chalk=up*smoothstep(-.27,.43,wash+.25*grain);
    colorScale*=vec3(.86,.88,.90)+vec3(.15,.25,.31)*chalk;
    colorScale*=1.-.27*max(0.,-N.y);
    roughnessFactor+=.06*chalk;
  }
  #ifdef AF_COURT
    vec2 corner=(vec2(.5)-abs(vAfLocal.xz))*vec2(2.4,1.8);
    float edge=min(corner.x,corner.y);
    float reach=.046+.11*stain+.065*(1.-smoothstep(.01,.22,length(corner)));
    float silt=1.-smoothstep(.002,reach,edge+.054*grain);
    float across=abs(dot(vAfWorld.xz-afPath.xy,afPath.zw));
    float passage=(1.-smoothstep(.67,3.14,across+wash))*(1.-silt);
    float polish=passage*smoothstep(-.25,.23,grain);
    colorScale*=vec3(1.)-vec3(.14,.24,.35)*silt-vec3(.05,.08,.13)*stain*(1.-passage);
    gloss+=.17*polish-.13*silt;
    relief*=1.-.41*polish;
  #endif
  #if defined(AF_CHAMBER) || defined(AF_CAST)
    // Sheltered from rain. Keep cast highlights and the interior reflections
    // independent of the outdoor wetness control.
    water=0.;
    vec3 ray=afRoom(reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix));
    float daylight=1.-afNight;
    #ifdef AF_CAST
      // A tall aperture and a softer return from the sunlit marble. The
      // engraved folds retain the local visibility baked with the cast.
      float ivory=clamp(vAfDetail.z,0.,1.);
      #ifdef AF_PROBE
        vec3 opening=afReflection(ray);
      #else
        float aperture=pow(max(0.,ray.z),12.)*(1.-smoothstep(.035,.24,abs(ray.x)));
        float bounce=pow(max(0.,dot(ray,vec3(-.745,.18,.642))),13.);
        vec3 opening=vec3(.84,.909,1.)*(1.18*aperture+.56*bounce);
      #endif
      opening*=mix(1.,.054,ivory);
      float fill=max(0.,dot(afRoom(N),vec3(-.61,.241,.755)))*mix(.09,.25,ivory);
      float visible=.13+.87*vAfDetail.w;
      totalEmissiveRadiance+=diffuseColor.rgb*visible*visible*daylight*
        (opening+vec3(.84,.909,1.)*fill+vec3(.075,.036,.012)*max(0.,-N.y));
    #else
      // Distinguish the bearing slabs from the aisle without adding a
      // moulding to the Doric shafts. Both fields follow the actual joints.
      float foot=vAfDetail.z;
      colorScale*=vec3(1.)+vec3(.82,1.,1.19)*vAfDetail.w-vec3(.36,.39,.44)*foot;
      roughnessFactor+=.15*foot;
      float polished=clamp(1.-roughnessFactor*1.5+.18*grain,0.,1.);
      float shine=polished*polished;
      float lamps;
      if(vAfLocal.z<afWall)lamps=afLamp(afLamps[0],ray,shine)+afLamp(afLamps[1],ray,shine);
      else lamps=afLamp(afLamps[2],ray,shine)+afLamp(afLamps[3],ray,shine);
      vec2 axis=vec2(0.,afDais)-vAfLocal.xz;
      float alignDais=max(0.,dot(ray.xz,axis)*inversesqrt(dot(axis,axis)+.005));
      float gilt=pow(alignDais,24.)*shine*smoothstep(2.45,4.5,vAfLocal.z);
      vec3 island=vec3(.875,.353,.11)*lamps+vec3(.143,.067,.013)*gilt*daylight;
      totalEmissiveRadiance+=island*up*(1.-cavity)*clamp(diffuseColor.g*1.91,0.,1.);
    #endif
  #endif

  // Water collects on broad upward-facing patches before the verticals.
  float film=clamp(water*(.93-.51*wash+.28*cavity),0.,1.);
  roughnessFactor=clamp(roughnessFactor-.15*grain-gloss,.12,.98);
  roughnessFactor=mix(roughnessFactor,.155+.091*afGrain.w,film);
  diffuseColor.rgb*=max(colorScale,vec3(.08))*(1.-film*.37*afGrain.w);
  #ifdef AF_FORT
    vec2 slope=vec2(dFdx(relief),dFdy(relief))-jointSlope;
    normal=afSlope(normal,slope*(1.-.55*film)*detail,.45);
  #else
    normal=afRelief(normal,relief*(1.-.55*film)*detail);
  #endif
}
`;

const foliage = /* glsl */ `
  // The tree builder supplies canopy depth and a per-card hue. Preserve
  // alpha-tested silhouettes from the photographic foliage atlas.
  vec3 afLeaf = vAfDetail.xyz;
  diffuseColor.rgb*=mix(vec3(.90,1.,.88),vec3(1.15,1.03,.91),afLeaf.z)
                   * (.36+.70*afLeaf.x)*afLeaf.y;
  diffuseColor.rgb*=gl_FrontFacing?vec3(1.):vec3(1.04,1.06,1.10);
  diffuseColor.rgb*=1.-afWet*.14;
  roughnessFactor=mix(.86,.48,afWet);
`;

const groundFlora = /* glsl */ `
  // The oat and spray normals describe a whole clump. Lighting the other
  // side of the ribbon must not flip those normals toward the soil.
  #ifdef DOUBLE_SIDED
    normal*=faceDirection;
  #endif
  diffuseColor.rgb*=vAfDetail.rgb*(1.-afWet*.14);
  roughnessFactor=mix(.93,.59,afWet);
`;

const transparent = /* glsl */ `
  vec2 q=vAfUV*2.-1.;
  float t=afTime*.9+dot(vAfWorld.xz,vec2(.31,.63));
  if(afStyle==1){
    float n=floor(vAfUV.x*.5);
    vec2 uvw=vec2(vAfUV.x-n*2.,vAfUV.y);
    float edge=min(min(uvw.x,uvw.y),min(1.-uvw.x,1.-uvw.y));
    float glow=afNight*smoothstep(.62,.68,fract(n*.618034));
    diffuseColor.rgb=mix(vec3(.039,.024,.013),vec3(.89,.336,.085)*(.95+.05*sin(6.*t)),glow)
        *(.24+.76*smoothstep(0.,.16,edge))*(1.-.43*smoothstep(.7,.99,uvw.y));
  }else if(afStyle==2){
    diffuseColor=vec4(vec3(.79,.84,.92),.21);
  }else if(afStyle==3){
    diffuseColor.rgb=vec3(6.2,2.41,.54)*(1.+.11*sin(t*9.));
  }else if(afStyle==4){
    float y=vAfUV.y;
    float width=abs(q.x+.19*y*sin(t*7.+y*4.));
    diffuseColor.rgb=mix(vec3(3.5,1.21,.27),vec3(1.88,.28,.019),y);
    diffuseColor.a*=(1.-smoothstep(.04,1.-.7*y,width))*smoothstep(0.,.19,y)*(1.-smoothstep(.53,1.,y));
  }else if(afStyle==5){
    diffuseColor=vec4(1.,.81,.5,.15*exp(-5.*dot(q,q)));
  }else if(afStyle==6){
    diffuseColor=vec4(.66,.625,.57,.096*(1.-smoothstep(.05,1.,dot(q,q))));
  }else{
    diffuseColor.a*=.52*pow(max(0.,1.-smoothstep(.02,.72,dot(q,q))),1.65);
  }
`;

// Band-limited texture for foliage, ceramics and compacted street surfaces.
const fineGrain = /* glsl */ `
${gradient}
vec2 afDelta(float h){return vec2(dFdx(h),dFdy(h));}
vec2 afOblique(vec3 p){return vec2(p.x+.61*p.y+.23*p.z,p.z-.47*p.y-.31*p.x);}
float afPores(vec2 q){
  vec2 i=floor(q),t=fract(q);
  t=t*t*(3.-2.*t);
  // Evaluate shared corners identically from both cells. Wrap integer
  // coordinates before hashing even on the garden's city-space vertices.
  vec4 x=mod(i.x+vec4(0.,1.,0.,1.),251.);
  vec4 y=mod(i.y+vec4(0.,0.,1.,1.),257.);
  vec4 a=fract(x*.1031+y*.11369);
  vec4 b=a*(a+33.33);
  vec4 r=fract((a+b)*b);
  return mix(mix(r.x,r.y,t.x),mix(r.z,r.w,t.x),t.y)-.5;
}
float afResolve(float phase){return 1.-smoothstep(.6,3.1,fwidth(phase));}
`;

// Compacted earth and mineral fines. The ENU projection continues over
// intersections. Only road ribbons with an actual cart route have ruts.
const street = /* glsl */ `
  vec2 p=vAfWorld.xz;
  float wash=afPores(p*.15);
  float drift=afPores(p*.62+vec2(7.,2.));
  float dust=afPores(p*2.5+vec2(17.,1.));
  vec2 gritUV=mat2(.321,.143,-.143,.321)*p+.047*vec2(drift,wash);
  vec3 fines=texture2D(afPlate,p*afGrain.x).rgb;
  float cavity=0., grit=0.;
  #ifdef AF_SECONDARY
    vec3 soil=texture2D(afDetailColor,gritUV).rgb;
    vec2 mask=texture2D(afMask,gritUV).rg;
    cavity=1.-mask.x;
    grit=mask.y-.68;
    float mean=max(.022,textureLod(afDetailColor,vec2(.5),14.).g);
  #else
    vec3 soil=texture2D(afPlate,gritUV).rgb;
    float mean=.30;
  #endif
  float chipped=clamp(soil.g/mean-1.,-.74,2.);
  float pebble=smoothstep(.36,1.44,chipped);
  float edge=abs((vAfUV.x-.5)*2.+drift*.27+dust*.061);
  float path=(1.-smoothstep(.14,.82,edge))*(.71+.32*wash+.18*dust);
  float margin=smoothstep(.48,.92,edge);
  #ifdef AF_GRAVEL
    // Plazas and terraces have no cart track attribute. Their y UV is
    // distance in tens of metres, so only x defines a ribbon boundary.
    float rut=0.,polish=0.;
    #ifdef AF_PROMENADE
      float rim=min(vAfUV.x,1.-vAfUV.x);
      diffuseColor.a*=smoothstep(.006,.126,rim+.051*drift+.022*dust);
    #endif
  #else
  float d=abs(abs(vAfDetail.x+.19*drift)-${HALF_TRACK});
  float rut=(1.-smoothstep(.046,.255,d))*(.72+.46*drift);
  float polish=1.-smoothstep(.018,.092,d);
  #endif
  float wear=clamp(.78*path+.58*rut+.33*polish,0.,1.);
  // Windrows gather at the margins and break around compacted hollows.
  // Use metre-space frequencies so the gravel carries over junctions.
  float stones=afPores(p*1.61+vec2(12.7,4.1));
  float fan=smoothstep(.11,.51,stones+.42*drift+.23*margin-.31*wear);
  float loose=clamp(.44+.31*margin+.42*dust-.32*wear+.36*fan,.12,.96);
  float sand=clamp(fines.g/.30-1.,-.68,1.15);
  vec3 clay=mix(vec3(.31,.204,.125),vec3(.462,.344,.235),.5+wash);
  clay*=1.+.15*drift+.067*dust+afGrain.y*sand*(1.-.52*wear);
  clay*=1.+(.48*chipped-.48*cavity)*loose-.115*path-.165*rut;
  clay*=1.+.093*stones-.087*fan;
  clay=mix(clay,vec3(.48,.409,.321),pebble*loose*.62);
  float wet=clamp(afWet*(.72+.25*path+.46*rut+.31*cavity-.42*dust),0.,1.);
  diffuseColor.rgb=clay*(1.-.39*wet);
  roughnessFactor=mix(.934+.10*grit-.112*wear-.059*polish,.51-.24*rut,wet);
  float height=afGrain.z*(.44*sand+loose*(.8*chipped-.91*cavity))
              +.0032*loose*(.46*pebble+.63*chipped-.84*cavity)
              +.004*dust-.0045*rut-.0017*polish;
  #ifdef AF_FESTIVAL_COURT
    // The sanctuary is assembled in absolute ENU. Two worn paths cross
    // at the offerings. Earth obscures the paving between the paths.
    vec2 q=p-vec2(99.,136.);
    float foot=min(abs(q.x+drift*1.7),abs(q.y-6.+wash*1.6));
    float traffic=1.-smoothstep(.7,4.2,foot);
    float exposure=smoothstep(-.18,.39,wash+.53*drift+.32*dust+.25*traffic);
    vec2 run=q+vec2(.016*dust,.009*stones);
    float row=floor(run.y/.54);
    vec2 cell=vec2(run.x/.88+.5*row,run.y/.54);
    vec2 seam=abs(fract(cell+.5)-.5)*vec2(.88,.54);
    float line=1.-smoothstep(.003,.014,min(seam.x,seam.y));
    float lip=1.-smoothstep(.007,.038,min(seam.x,seam.y));
    float cut=fract(dot(floor(cell),vec2(.381966,.754878)))-.5;
    vec3 slab=vec3(.373,.292,.202)*(1.+.17*cut+.12*sand+.12*dust-.24*line);
    diffuseColor.rgb=mix(diffuseColor.rgb,slab*(1.-.33*wet),exposure);
    roughnessFactor=mix(roughnessFactor,.86-.12*traffic-.32*wet,exposure);
    height=mix(height,.0011*sand-.0045*lip,exposure);
  #endif
  #ifdef AF_WORKSHOP
    float powder=vAfDetail.y;
    float repaired=smoothstep(.11,.73,powder+.23*drift+.22*dust)*smoothstep(.005,.18,powder);
    vec3 dusting=vec3(.56,.498,.403)*(1.+.18*sand+.11*dust+.29*pebble-.26*cavity-.18*rut);
    diffuseColor.rgb=mix(diffuseColor.rgb,dusting*(1.-.43*wet),repaired);
    roughnessFactor=mix(roughnessFactor,.88-.16*wear-.38*wet,repaired);
    height=height*(1.-.32*repaired*wear)+.0016*pebble*repaired;
  #endif
  #ifdef AF_BEDROCK
    float rock=smoothstep(.16,.81,vAfDetail.y+.18*drift);
    float groove=vAfDetail.z;
    vec3 tone=vec3(.389,.341,.273)*(1.+.24*wash+.091*dust+.17*sand-.32*groove);
    diffuseColor.rgb=mix(diffuseColor.rgb,tone*(1.-wet*(.32+.22*groove)),rock);
    roughnessFactor=mix(roughnessFactor,.84-.24*groove-.31*wet,rock);
    height*=1.-.61*rock;
  #endif
  normal=afSlope(normal,afDelta(height)*(1.-.4*wet),.33);
`;

const hydria = /* glsl */ `
  // r185 samples the sRGB image in map_fragment. Reuse that linear value
  // before tint and occlusion, preserving the borders of the reserved clay.
  float clay=smoothstep(.08,.58,sampledDiffuseColor.r);
  vec2 coord=afOblique(vAfLocal);
  float chip=afPores(coord*450.);
  float firing=afPores(coord*28.);
  float ring=vAfLocal.y*690.+afPores(coord*56.)*1.4;
  float thrown=sin(ring);
  float fine=1.-smoothstep(.19,.77,length(fwidth(coord))*450.);
  roughnessFactor=clamp(.402+.205*clay+.072*firing+.061*chip*fine,.32,.72);
  vec2 bump=afDelta(chip)*fine+afDelta(thrown)*.26*afResolve(ring);
  normal=afSlope(normal,bump*.000068,.115);
`;

const bouquet = /* glsl */ `
  // Fruit has negative phase and zero travel. The blade chart labels
  // leaves by shifting their lateral coordinate four units from petals.
  float rind=1.-smoothstep(-.96,-.03,vAfUV.x);
  float leaf=smoothstep(1.5,2.5,vAfBlade.x);
  float w=vAfBlade.x-leaf*4.,t=vAfBlade.y;
  float fan=w*18.+sin(t*5.+vAfUV.x+w*4.)*.9;
  float vein=t*33.-abs(w)*5.+vAfUV.x;
  float rib=1.-smoothstep(.026,.095,abs(w));
  vec4 marks=vec4(sin(fan),sin(fan*2.7),sin(vein),rib);
  // Filter each frequency separately, including its slope. Differentiating
  // the filtered result again would be undefined on the GPU.
  vec4 weights=vec4(.74*afResolve(fan),.26*afResolve(fan*2.7),
                    .52*afResolve(vein),1.-smoothstep(.04,.3,fwidth(w)));
  weights*=vec4(1.-leaf,1.-leaf,leaf,leaf)*smoothstep(.01,.09,vAfBlade.z);
  float pleat=dot(marks,weights);
  vec2 relief=vec2(dot(dFdx(marks),weights),dot(dFdy(marks),weights));
  vec2 coord=afOblique(vAfLocal);
  float pores=afPores(coord*510.);
  float pixel=length(fwidth(coord));
  float fine=1.-smoothstep(.19,.77,pixel*510.);
  float speckle=afPores(coord*139.)*(1.-smoothstep(.19,.77,pixel*139.));
  roughnessFactor=mix(.76,.385+.119*speckle,rind);
  diffuseColor.rgb*=1.-vec3(.32,.48,.53)*smoothstep(.33,.50,pores)*fine*rind;
  diffuseColor.rgb*=1.+vec3(.13,.104,.089)*pleat;
  normal=afSlope(normal,(afDelta(pores)*fine+1.35*relief)*.000091,.21);
`;

// Insert after the directional shadow query so awning shadows also affect
// the thin-petal transmission. Leave every other Three light untouched.
function gardenLightChunk(){
  const light=ShaderChunk.lights_fragment_begin;
  const start=light.indexOf('getDirectionalLightInfo(');
  const end=light.indexOf('RE_Direct(',start);
  if(start<0||end<0)throw Error('Missing Three directional light hook');
  return light.slice(0,end)+`
    directLight.color*=1.-.78*vAfBlade.w;
    reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*RECIPROCAL_PI*
      max(0.,-dot(geometryNormal,directLight.direction))*vAfBlade.z;
    directLight.color*=1.-vAfBlade.z;
    `+light.slice(end);
}

// Match the local sky, paving, plaster and timber fields used by StallLight.
// Run after city GI, before the table's separate contact map. Blocked
// directions should not reduce direct sunlight a second time.
const stallReturn = /* glsl */ `
{
  vec4 field=vAfDetail;
  #ifdef AF_REVERSE
    float back=vAfBlade.z<=0.?0.:(gl_FrontFacing?vAfBlade.z:1.-vAfBlade.z);
    field=mix(field,vAfBack,back);
  #endif
  float openSky=clamp(dot(field,vec4(1.)),0.,1.);
  float outside=clamp(field.x+field.y,0.,1.);
  float west=smoothstep(-.3,.75,-afSunDir.x);
  float day=smoothstep(-.04,.49,afSunDir.y)*afDay*(1.-.42*afWet);
  vec3 fill=vec3(.54,.66,.84)*field.x+afGround*4.1*field.y+
    vec3(.97,.86,.68)*(.34+west*1.16)*field.z+vec3(.47,.235,.105)*field.w;
  #ifdef AF_REVERSE
    fill+=vec3(.85,1.15,.64)*vAfBlade.z*(1.-openSky)*(1.-west)*3.2;
  #endif
  reflectedLight.indirectDiffuse*=.24+.76*outside;
  reflectedLight.indirectDiffuse+=material.diffuseColor*RECIPROCAL_PI*fill*day;
  #ifndef USE_AOMAP
    float contact=mix(afContactFloor,1.,openSky);
    reflectedLight.indirectDiffuse*=contact;
    reflectedLight.indirectSpecular*=contact;
  #endif
}
`;

// The same eight samples as pipeline/garden-sun.mjs. Reweight the baked
// contact only when the live solar direction changes, never per fragment.
function bindFlowerSun(material,uniforms){
  const dirs=[7,9,10.5,12,13.5,15.25,16.5,18].map(localSolarHour=>
    new Vector3(...computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour}).sun.dir));
  const weights=gardenWeights(dirs);
  const sun=SKY_UNIFORMS.sunDir.value,previous=sun.clone();
  const [early,late]=weights(sun);
  uniforms.afDawn={value:early};
  uniforms.afDusk={value:late};
  material.onBeforeRender=()=>{
    if(!previous.equals(sun)){
      weights(sun);
      previous.copy(sun);
    }
  };
}

const basicStyles={recess:1,rain:2,wick:3,flame:4,dust:5,smoke:6,shadow:7};
function styleFor(kind,name) {
  if(basicStyles[kind])return basicStyles[kind];
  if(name==='themistoclean-wall-socle-pbr')return 13;
  if(name==='themistoclean-wall-mudbrick-pbr')return 14;
  if(name==='themistoclean-gate-ashlar-pbr')return 15;
  if(name==='themistoclean-wall-terracotta-pbr')return 16;
  if(name.includes('verge-earth'))return 5;
  if(name.includes('wet-riverbank'))return 6;
  if(name.includes('worn court'))return 10;
  if(/vineyard-loam/.test(name))return 11;
  if(name==='athena-promachos-bronze-gilt')return 12;
  return ({pigment:1,plaster:2,bronze:3,ivory:4,roof:7,road:8,wood:9})[kind]??0;
}

const flowerMotion=`
  float breeze=sin(afTime*1.3+uv.x)*.42+sin(afTime*2.2)*.58;
  transformed+=vec3(.42,.12,1.)*(breeze*uv.y);`;
const movements={
  garden:flowerMotion,
  cuttings:flowerMotion,
  rain:`
    #ifdef USE_INSTANCING
      float drop=float(gl_InstanceID);
      vec3 seed=fract(sin(vec3(drop+.67,drop*7.,drop*13.3))*vec3(735.1,339.6,441.7));
      transformed+=vec3((seed.x-.5)*38.,14.-18.*fract(seed.y+afTime*(.73+.18*seed.z)),(seed.z-.5)*38.);
    #endif`,
  bird:`
    #ifdef USE_INSTANCING
      float phase=float(gl_InstanceID)*2.4;
      transformed.y+=sin(afTime*10.+phase)*abs(position.x)*.76;
      transformed+=vec3(cos(phase+afTime*.23)*9.,sin(phase+afTime*.28)*1.9,sin(phase+afTime*.23)*8.);
    #endif`,
  olive:`
    float phase=afTime*2.6+position.x*2.3+position.z;
    float gust=.037*sin(phase)+.013*sin(phase*2.3);
    transformed+=vec3(1.,.46,.35)*gust*max(0.,uv.y);`,
  leaf:`
    vec3 afAnchor=position;
    #ifdef USE_INSTANCING
      afAnchor+=instanceMatrix[3].xyz;
    #endif
    float sway=sin(afTime*1.27+dot(afAnchor,vec3(.61,.94,.81)));
    transformed.xz+=vec2(.013,.007)*sway*smoothstep(0.,1.4,position.y);`,
  dust:`
    #ifdef USE_INSTANCING
      float t=afTime*.66+float(gl_InstanceID)*2.4;
      transformed+=vec3(.29*sin(t),.17*sin(t*.89),.22*cos(t));
    #endif`,
};

const featureLayout={
  fort:['attribute vec4 wallProfile; varying vec4 vAfWall;', 'vec4(0.)',
    'vAfWall=vec4(wallProfile.xyz*24.-vec3(8.,0.,0.),wallProfile.w*2.-1.);'],
  track:['attribute float cartOffset;', 'vec4(cartOffset,0.,0.,0.)'],
  workshop:['attribute float cartOffset; attribute float marbleFines;', 'vec4(cartOffset,marbleFines,0.,0.)'],
  bedrock:['attribute float cartOffset; attribute vec2 bedrock;', 'vec4(cartOffset,bedrock,0.)'],
  aux:['attribute vec4 aux;', 'aux'],
  // Visibility filtering compacts the matrix buffer independently for the
  // eye and shadow views. The column's local placement survives that reorder.
  shaft:['attribute vec4 aux;', 'aux','vAfDetail.z=fract(dot(instanceMatrix[3].xz,vec2(.317,.173)));'],
  finish:['attribute vec2 finish; varying vec2 vAfAxis;', 'vec4(0.,0.,finish)',
    'vAfAxis=normalize(modelMatrix[0].xz);'],
  chamber:['attribute vec4 aux; varying vec2 vAfAxis;', 'aux',
    'vAfAxis=normalize(modelMatrix[0].xz);'],
  aCanopy:['attribute vec3 aCanopy;', 'vec4(aCanopy,0.)'],
  groundFlora:['', 'vec4(mix(vec3(.63,.58,.48),vec3(1.16,1.12,1.),smoothstep(-.01,.44,position.y)),0.)'],
  transfer:['attribute vec4 transfer;', 'transfer'],
  slip:['attribute vec3 earth, slip; varying vec3 vAfClay, vAfSlip;', 'vec4(0.)',
    'vAfClay=earth; vAfSlip=slip;'],
  sculpture:['attribute vec3 color;', 'vec4(color.g,0.,color.r,color.b)'],
  ashlar:['attribute vec4 archCoord;', 'vec4(0.,0.,0.,3.084)',
    'vAfLocal=vec3(mix(archCoord.x,archCoord.z,archCoord.w),archCoord.y,0.);'],
  course:['', 'vec4(0.,0.,0.,3.084)', 'vAfLocal=vAfWorld;'],
};

export function installFinish(material,{kind,data,profile,plate,base,atlas,shared,probe}) {
  const basic=!!basicStyles[kind], leaf=kind==='leaf', motion=movements[kind]||'';
  const blossoms=kind==='garden', reverse=data==='gardenBoth';
  const solar=reverse||data==='gardenSun', transfer=solar||data==='transfer';
  const family=basic?'sprite':leaf?'leaf':plate&&kind==='street'?'street':plate?'plate':kind==='decal'?'decal':
    blossoms||kind==='hydria'?kind:transfer?'stall':'ordinary';
  if(family==='ordinary'&&!motion)return;
  const [attributes,read,setup='']=featureLayout[solar?'transfer':data]||['',leaf?'vec4(1.,1.,.5,0.)':'vec4(0.)'];
  const uniforms={...shared,afStyle:{value:styleFor(kind,material.name)}};
  let flowerVaryings='',flowerAttributes='',flowerSetup='';
  if(blossoms){
    flowerVaryings='varying vec4 vAfBlade;';
    flowerAttributes='attribute vec2 blade; attribute float tissue;';
    flowerSetup='vAfBlade=vec4(blade,tissue,0.);';
    if(solar){
      flowerAttributes+='attribute vec4 dawnShade,duskShade; uniform vec4 afDawn,afDusk;';
      flowerSetup+='vAfBlade.w=dot(dawnShade,afDawn)+dot(duskShade,afDusk);';
      bindFlowerSun(material,uniforms);
    }
    if(reverse){
      flowerVaryings+='varying vec4 vAfBack;';
      flowerAttributes+='attribute vec4 reverseTransfer;';
      flowerSetup+='vAfBack=reverseTransfer;';
    }
  }
  if(transfer){
    uniforms.afSunDir={value:SKY_UNIFORMS.sunDir.value};
    uniforms.afGround={value:SKY_UNIFORMS.groundColor.value};
    uniforms.afDay=SKY_UNIFORMS.dayFactor;
    uniforms.afContactFloor={value:kind==='hydria'?.50:.28};
  }
  if(plate){
    uniforms.afPlate={value:plate};
    uniforms.afGrain={value:new Vector4(...profile.slice(1,5))};
  }
  if(base){
    uniforms.afDetailColor={value:base.map};
    uniforms.afMask={value:base.armMap};
  }
  let chart='',project='',flags='';
  if(data==='festivalCourt')flags+='#define AF_FESTIVAL_COURT\n';
  if(data==='festivalCourt'||data==='promenade'||data==='gravel')flags+='#define AF_GRAVEL\n';
  if(data==='promenade')flags+='#define AF_PROMENADE\n';
  if(data==='fort')flags+='#define AF_FORT\n';
  if(data==='workshop')flags+='#define AF_WORKSHOP\n';
  if(data==='bedrock')flags+='#define AF_BEDROCK\n';
  if(data==='aux'||data==='ashlar'||data==='course')flags+='#define AF_COURSES\n';
  if(data==='shaft')flags+='#define AF_COURSES\n#define AF_SHAFT\n';
  if(data==='court'){
    flags+='#define AF_COURT\n';
    const [x,z]=summitPoint(westBay,0),[u,v]=summitPoint(westBay+1,0);
    uniforms.afPath={value:new Vector4(x,z,u-x,v-z)};
  }
  if(data==='finish')flags+='#define AF_CAST\n';
  if(probe){
    const {lo,hi,centre,scale}=probe.userData.room;
    flags+='#define AF_PROBE\n';
    uniforms.afSkyReturn={value:probe};
    uniforms.afLow={value:new Vector3(...lo)};
    uniforms.afHigh={value:new Vector3(...hi)};
    uniforms.afProbe={value:new Vector4(...centre,scale)};
  }
  if(data==='chamber'){
    flags+='#define AF_CHAMBER\n';
    uniforms.afLamps={value:chamberLamps.map(p=>new Vector3(...p))};
    uniforms.afWall={value:partitionZ};
    uniforms.afDais={value:castPosition[2]};
  }
  if(data==='ashlar')flags+='#define AF_ASHLAR\n';
  if(data==='sculpture')flags+='#define AF_SCULPTURE\n';
  if(data==='slip')flags+='#define AF_SLIP\n';
  if(base)flags+='#define AF_SECONDARY\n';
  if(atlas){
    uniforms.afChart={value:atlas};
    flags+='#define AF_CHART\n';
    chart='varying vec2 vAfChart;\n';
    if(data==='slip'){
      project='vAfChart=uv;';
    }else if(uniforms.afStyle.value===10){
      const {x,z,width,depth}=courtBounds;
      uniforms.afCourt={value:new Vector4(x,z,width,depth)};
      chart+='uniform vec4 afCourt;';
      project='vAfChart=(vAfWorld.xz-afCourt.xy)/afCourt.zw;';
    }else{
      chart+='#ifndef USE_UV1\nattribute vec2 uv1;\n#endif';
      project='vAfChart=uv1;';
      if(kind==='plaster')flags+='#define AF_HOUSE_WASH\n';
    }
  }
  // Three keys WebGL programs on material capabilities. Include only
  // differences in injected code here. Hue and finish are uniforms.
  const signature=['athens-surface-v2',family,data,motion?kind:'',!!base,!!probe,project].join('/');
  material.customProgramCacheKey=()=>signature;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        ${varyings}
        uniform vec3 afOrigin;
        ${attributes}
        ${flowerVaryings}
        ${flowerAttributes}
        ${chart}`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+motion)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vAfWorld=mvPosition.xyz*mat3(viewMatrix)+cameraPosition-afOrigin;
        vAfLocal=position;
        vAfUV=uv;
        vAfDetail=${read};
        ${setup}
        ${flowerSetup}
        ${project}`);
    let functions='',apply='';
    if(family==='street'){
      functions=flags+fineGrain+`
        uniform sampler2D afPlate;
        uniform vec4 afGrain;
        uniform float afWet;
        #ifdef AF_SECONDARY
          uniform sampler2D afDetailColor,afMask;
        #endif`;
      apply=street;
    }else if(family==='plate'){
      functions=flags+surfaceFunctions;
      apply=surface;
    }else if(leaf){
      functions='uniform float afWet;';
      apply=data==='groundFlora'?groundFlora:foliage;
      if(data==='groundFlora'){
        // Bias scanned leaves toward the sky like the authored oat normals.
        shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+vec3(0.,.69,0.));');
        // The standard dielectric grazing term turns narrow leaf edges silver.
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.specularF90=mix(.17,.72,afWet);');
      }
    }else if(kind==='olive'&&base){
      // Bark and leaves share a draw. Only woody rings with a bark chart
      // use the photographic grain and normal. Preserve the painted crown.
      functions='uniform sampler2D afDetailColor; uniform float afWet;';
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        if(vAfUV.y<0.){
          #include <normal_fragment_maps>
          vec3 grain=texture2D(afDetailColor,vAfUV).rgb;
          diffuseColor.rgb*=clamp(vec3(.23)+grain*vec3(6.7,8.,10.),vec3(.32),vec3(2.15));
          diffuseColor.rgb*=1.-.26*afWet;
          roughnessFactor=mix(.91,.55,afWet);
        }else if(vAfUV.y>0. && vAfUV.x>.5 && !gl_FrontFacing){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.46,.35),.31);
        }`);
    }else if(basic){
      apply=transparent;
      functions='uniform float afNight;';
    }else if(family==='decal'){
      apply='diffuseColor.a*=.37*(1.-smoothstep(.04,.9,length(vAfUV-.5)*2.));';
    }else if(blossoms||kind==='hydria'){
      functions=flowerVaryings+fineGrain;
      apply=blossoms?bouquet:hydria;
      if(blossoms)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',gardenLightChunk());
    }
    if(transfer){
      functions+='\nuniform vec3 afSunDir,afGround; uniform float afDay,afWet,afContactFloor;\n';
      if(reverse)functions+='#define AF_REVERSE\n';
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',stallReturn+'\n#include <aomap_fragment>');
    }
    const hook=basic?'#include <color_fragment>':'#include <normal_fragment_maps>';
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+varyings+'\n'+functions)
      .replace(hook,hook+'\n{\n'+apply+'\n}');
  };
}
