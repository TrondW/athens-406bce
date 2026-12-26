import {finishOf} from './finish.js';
import {brickCourse,mudbrickWidth} from './attic-earth.js';
import {fieldstoneLayout,fieldstoneSurface} from './gl-fieldstone.js';
import {impressions} from './street-impressions.js';
// The red channel of a dark vein is not a height map. Use normalized
// luminance for fine grain only. Form large joints from the supplemental
// material's packed cavity map, and let geometry carry the major relief.
import {Color,ShaderChunk,Vector3,Vector4} from 'three';
import {roomFunctions,roomFinish} from './gl-room-finish.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../geo/ephemeris.js';
import {SKY_UNIFORMS} from '../core/webgpu_sky.js';
import {gardenWeights} from '../living/garden-sun.js';
import {offerings} from '../living/offerings.js';
import {HALF_TRACK} from '../city/cart-routes.js';
import {courtBounds} from '../world/summit-contact.js';
import {summitPoint,westBay} from '../world/parthenon-axis.js';
import {chamberLamps,partitionZ} from '../arch/parthenon.js';
import {castPosition} from '../arch/parthenon-cast.js';

const varyings = /* glsl */ `
varying vec3 vAfWorld;
#ifdef AF_EYE
  varying vec3 vAfEye; // from the eye, small numbers: its derivatives stay clean
  varying vec3 vAfBay; // the chart of one window and its number, parted for the same reason
#endif
varying vec3 vAfLocal;
varying vec2 vAfUV;
varying vec4 vAfDetail;
uniform float afTime;
uniform int afStyle;
`;

const scanFunctions = /* glsl */ `
  #define AF_SCAN
  uniform sampler2D afScanNormal;
  uniform float afScanSpan;
  // The scan is in OpenGL tangent space, while afSlope consumes metres
  // of rise across a screen pixel. Differentiate the same chart used by
  // the albedo, including turned boards and the changing street grain.
  // A constant chart contributes zero, even on a degenerate triangle.
  vec2 afScan(vec2 chart) {
    vec3 n=texture2D(afScanNormal,chart).rgb*2.-1.;
    vec2 grade=-afScanSpan*n.xy/max(.38,n.z);
    return vec2(dot(grade,dFdx(chart)),dot(grade,dFdy(chart)));
  }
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
uniform float afWet, afPaint, afCloud;
#ifdef AF_COURT
  varying vec2 vAfSpan;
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
#ifdef AF_HOUSE_WASH
  varying vec2 vAfLime;
  float afShelter;
  #ifdef AF_LIME_RETURN
    varying vec3 vAfArris;
  #endif
#endif

#ifdef AF_FORT
  varying vec4 vAfWall;
#endif
#ifdef AF_BOND
  varying vec4 vAfBond;
#endif
#ifdef AF_STONES
  varying vec4 vAfStone;
#endif
#if defined(AF_BOND) || defined(AF_COURSES) || defined(AF_RETAINING) || defined(AF_CHEEK) || defined(AF_FORT) || defined(AF_ROOM_WALL) || defined(AF_KERB) || defined(AF_HOUSE_WASH)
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

const surface = (roomLayer,masonryLayer) => /* glsl */ `
{
  vec3 N=normalize(nonPerturbedNormal*mat3(viewMatrix));
  float up=max(0.,N.y), side=1.-abs(N.y);
  vec3 weights=N*N;
  weights*=weights;
  weights/=max(.0001,dot(weights,vec3(1.0)));
  vec3 p=vAfWorld*afGrain.x;
  #ifdef AF_TREAD
    // Each course was cut separately. Change the section of marble at
    // each physical rise so a vein cannot climb the entire flight.
    p+=vec3(1.67,2.13,-2.91)*vAfLocal.z*step(.01,vAfDetail.z);
  #endif
  #ifdef AF_BOND
    // Every block came out of the quarry on its own. Move each one to
    // another part of the photograph, so no vein or pit crosses a joint.
    float laid=step(.05,vAfBond.z);
    vec2 blockSize=max(vAfBond.zw,vec2(.05));
    float course=floor(vAfBond.y/blockSize.x+.0001);
    float bondRun=vAfBond.x+.5*blockSize.y*mod(course,2.);
    vec2 blockId=vec2(floor(bondRun/blockSize.y+.0001),course);
    vec3 blockSeed=fract(sin(vec3(dot(blockId,vec2(12.99,78.23)),
      dot(blockId,vec2(39.35,11.14)),dot(blockId,vec2(73.16,52.24))))*437.585)-.5;
    p+=laid*blockSeed*vec3(3.1,1.7,3.1);
  #endif
  #ifdef AF_STONES
    // Walls from src/arch/ashlar.js. Two numbers of each stone's own pick
    // its piece of the photograph, so that no vein crosses a joint.
    vec2 stoneSize=abs(vAfStone.zw);
    float laid=step(.001,stoneSize.x);
    p+=laid*(vAfUV.xyx-vec3(.5,.5,.2))*vec3(5.3,3.9,4.7);
  #endif
  #ifdef AF_COURT
    // Change the cut of the grain across physical slab boundaries, while
    // retaining the world coordinates for continuous silt and footprints.
    vec3 broad=p;
    p.xz+=vAfLocal.xz*.17;
    // Each slab has its own centre. A stable offset detaches the fossils
    // in neighbouring blocks from the mirrored repeat of the photograph.
    p.xz+=vAfDetail.zw;
  #endif
  float detail=1.-smoothstep(20.,115.,length(vViewPosition));
  // Coarsest mip is a cheap neutral reference for a photographic plate.
  // These textures are uploaded as sRGB and sampled in scene-linear space.
  vec3 meanColor=max(textureLod(afPlate,vec2(.5),14.).rgb,vec3(.026));
  #ifdef AF_HOUSE_WASH
  // Planar elevations have a metric chart. Spend two samples on
  // differently cut plaster instead of three on triplanar mapping.
  // Vary their blend over metres, so neither mirrored edge repeats.
  vec2 patchUV=mat2(.128,-.049,.087,.229)*vAfLime+vAfDetail.zw;
  #ifdef AF_OIKIA
  // At the street, the full plate mostly reads as sand and straw. Use
  // its broadest trowel marks here, keeping their scale fixed in metres.
  // The ordinary plaster samples below still carry the fine aggregate.
  vec2 washUV=patchUV*vec2(.79,.73)+vAfDetail.xy;
  float undercoat=afLuma(textureLod(afPlate,washUV,6.18).rgb/meanColor)-1.;
  float patchTone=clamp(4.7*undercoat,-.38,.34);
  vec2 lime=vAfLime*afGrain.x+vAfDetail.zw+vAfDetail.yx+.04*patchTone;
  #else
  float patchTone=afLuma(texture2D(afPlate,patchUV).rgb/meanColor)-1.;
  vec2 lime=vAfLime*afGrain.x+vAfDetail.zw;
  #endif
  vec2 cut=mat2(.593,.527,-.527,.593)*lime+vAfDetail.wz;
  vec3 plate=mix(texture2D(afPlate,lime).rgb,texture2D(afPlate,cut).rgb,
    .21+.58*smoothstep(-.129,.119,patchTone))/meanColor;
  float facade=lime.x;
  p.y=lime.y;
  vec2 oblique=mat2(.839,.545,-.545,.839)*lime;
  float coverage=1.;
  #else
  vec3 plate=afStone(p,weights)/meanColor;
  #ifdef AF_BOND
    // The photographed bedding climbs at about 20 degrees. Turn it level.
    vec2 bedded=mat2(.94,.342,-.342,.94)*vAfBond.xy*afGrain.x+2.3*blockSeed.xy;
    plate=mix(plate,texture2D(afPlate,bedded).rgb/meanColor,laid);
  #endif
  // Two oblique projections at unrelated frequencies break up repetition.
  vec2 oblique=vec2(p.x+.36*p.y-.67*p.z,p.z+.73*p.y+.41*p.x);
  // A single city-wide projection collapses to a line on walls parallel
  // to its projection axis. Use the broader side of the facade, which
  // retains at least 70% of a horizontal metre on any vertical wall.
  float facade=abs(N.x)>abs(N.z)?p.z:p.x;
  // The area of the oblique projection on a face is the normal
  // dotted with the cross product of its two coordinate gradients.
  // On dressed or curved stone let the seamless triplanar sample take
  // over as that area vanishes. This avoids a seam along rounded arrises.
  float coverage=smoothstep(.13,.49,abs(dot(N,vec3(.8491,-1.2747,.5824))));
  if(side>.82 && (afStyle==2||afStyle==13||afStyle==14||afStyle==15||afStyle==16)){
    oblique=mat2(.839,.545,-.545,.839)*vec2(facade,p.y);
    #ifdef AF_BOND
      // Soft stone was set on its natural bed. Lay the grain level.
      oblique=mix(oblique,bedded+.37,laid);
    #endif
    coverage=1.;
  }
  #if defined(AF_RETAINING) || defined(AF_CHEEK)
    // On the battered returns the generic projection can see the stone
    // edge-on. Rotate in the wall's metric chart to keep the pores round.
    if(side>.82&&vAfDetail.y>-.5){
      oblique=mat2(.944,.33,-.33,.944)*vAfDetail.xy*afGrain.x;
      coverage=1.;
    }
  #endif
  #ifdef AF_COURT
    oblique=broad.xz;
    coverage=1.;
  #endif
  #endif
  float tone=afLuma(plate)-1.;
  #if defined(AF_SLIP) || defined(AF_STORAGE_JAR) || defined(AF_STREET_JAR)
  // An oblique projection can turn into long diagonal streaks across a
  // curved belly. Follow the surface on all three axes at kiln scale.
  // The existing close sample resolves the smaller clay inclusions.
  float pores=.56*tone;
  float wash=.62*(afLuma(afStone(p*.032+vec3(.41,.73,.17),weights)/meanColor)-1.);
  float grain=clamp(.47*tone+.32*wash,-.31,.28);
  #else
  float pores=afLuma(texture2D(afPlate,oblique*4.41).rgb/meanColor)-1.;
  // Metre-wide clouds. A coarser mip keeps the grain and the voids of a
  // dressed plate from coming back here as spots a hand wide.
  float wash=afLuma(texture2D(afPlate,oblique*.186,afCloud).rgb/meanColor)-1.;
  pores*=coverage;
  wash=mix(.31*tone,wash,coverage);
  float grain=clamp(tone*.81+wash*.39+pores*.36,-.68,.59);
  #endif
  vec3 tint=clamp(plate-vec3(tone+1.),vec3(-.26),vec3(.26));
  #if defined(AF_RETAINING) || defined(AF_CHEEK) || defined(AF_OIKIA) || defined(AF_FIELDSTONE)
    float wear=0., cavity=0.;
  #else
    float wear=clamp(vAfDetail.y,0.,1.);
    float cavity=clamp(vAfDetail.x,0.,1.);
  #endif
  float relief=(tone*.63+pores*.25)*afGrain.z;
  float gloss=wear*.075;
  float water=clamp(afWet*(.27+.76*up),0.,1.);
  float stain=smoothstep(.035,.43,-wash-.22*grain);
  vec3 colorScale=vec3(1.)+(vec3(grain)+tint*.48)*afGrain.y;
  colorScale*=mix(vec3(1.),vec3(.92,.865,.79),stain*afGrain.w);
  colorScale*=1.+.064*wear-.37*cavity;
  ${masonryLayer}
  #ifdef AF_PRIZE
    // Choral dedication. Follow the four square courses of prizeParts
    // around the return. Cuttings on the main tablet keep their own light.
    float radius=max(abs(vAfLocal.x),abs(vAfLocal.z));
    float h=vAfLocal.y;
    float cut=min(min(abs(h-.12)+abs(radius-1.15),abs(h-.27)+abs(radius-.97)),
                  min(abs(h-.45)+abs(radius-.85),abs(h-.56)+abs(radius-.78)));
    float edge=1.-smoothstep(.002,.019,cut);
    float ground=1.-smoothstep(.047,.64,h+.81*wash+.37*grain);
    float dirt=ground*clamp(.66-1.7*wash-1.38*tone+.33*side,0.,1.);
    float pit=edge*smoothstep(.041,.148,-tone-.68*pores);
    colorScale*=vec3(1.)-dirt*vec3(.23,.31,.39);
    colorScale*=1.+ground*(.75*grain+.58*wash)+.12*edge-.46*pit;
    relief+=.0024*grain*ground-.0047*edge-.0049*pit;
    gloss+=.12*edge-.16*dirt;
  #endif
  #ifdef AF_TREAD
    // The two offsets measure back from the lip and down from the top.
    // Copings and other stones may share the batch. Only courses with
    // nonzero depth carry a track or a dirt line under the next riser.
    float flight=step(.01,vAfDetail.z);
    float rear=vAfDetail.z-vAfLocal.x;
    float down=max(0.,vAfLocal.y);
    float drift=afPores(vAfWorld.xz*.69+vec2(.14,-.08)*vAfWorld.y);
    float offset=abs(vAfDetail.w+.38*drift+.54*wash);
    float traffic=1.-smoothstep(.25,1.02,min(abs(offset-.88),abs(offset-3.86)));
    float walked=flight*traffic*clamp(.82+.61*drift+.74*wash,.17,1.);
    float reach=max(0.,vAfLocal.x)+down;
    float bevel=1.-smoothstep(.003,.031+.015*traffic,reach);
    float crushed=smoothstep(.055,.155,-tone-.54*pores-.38*wash-.047*drift);
    float chip=crushed*(1.-smoothstep(.006,.048,reach+.056*grain));
    float rub=walked*(1.-smoothstep(.034,.33,reach+.13*wash));
    float bed=1.-smoothstep(-.009,.19,rear+.069*drift+.15*grain);
    float splash=smoothstep(.06,.19,down+.039*drift+.11*grain);
    float sand=flight*clamp(.19-.64*drift-.94*wash+.52*bed+.45*splash-.24*rub,0.,1.);
    #ifdef AF_GATE_TREAD
      // Soft poros beside the gates has a much stronger photographic
      // grain than the marble at the summit. Preserve a few broken lips
      // and wear at the two walking lines, leaving quieter stone between.
      float spall=smoothstep(-.078,.135,drift+.073*sin(5.78*vAfLocal.z));
      chip*=.21+.47*spall;
      sand*=.67;
      colorScale=mix(colorScale,vec3(1.),.23*flight);
      relief*=1.-.21*flight;
    #endif
    colorScale*=vec3(1.)-vec3(.29,.35,.43)*sand;
    colorScale*=1.+flight*(.146*bevel-.42*chip-.21*bed*up+.52*grain)+.094*rub;
    relief+=flight*(.0013*tone-.0074*bevel-.0049*chip)-.0031*rub;
    gloss+=.29*rub+.11*walked*up-.094*sand;
    water+=afWet*.24*flight*bed*up;
  #endif
  #ifdef AF_FORT
    // Surface coordinates survive batching. The horizontal tangent follows
    // each wall even at the diagonal faces on the approach to the gates.
    bool clay=afStyle==14;
    if(!clay){colorScale=mix(colorScale,vec3(1.),.42*side);relief*=1.-.35*side;}
    float rise=vAfWall.y, drop=vAfWall.z;
    float body=side*smoothstep(.54,1.63,rise+drop);
    float corner=smoothstep(.81,1.,abs(vAfWall.w))*body;
    float along=dot(vAfWorld.xz,vec2(N.z,-N.x))/max(.3,length(N.xz));
    float h=clay?.46:.68, w=clay?.92:afStyle==15?1.35:1.38;
    // Keep the 68 cm limestone beds level even where the ground rises.
    // Set the joints a little farther back on the rougher curtain base
    // than on the dressed tower blocks. Short quoins have no body mask.
    float y=vAfWorld.y+.018*grain+.022*wash;
    float row=floor(y/h);
    float run=along+w*(.5*row+.13*sin(row*3.7))+.024*pores+.036*wash;
    vec2 px=max(fwidth(vec2(along,vAfWorld.y)),vec2(.001));
    float bed=afJoint(y,h,clay?.009:.013,px.y);
    float head=afJoint(run,w,clay?.011:.012,px.x);
    // Water leaches a thin slurry of clay down from the tile coping.
    // A long face loses the coat first below a drip and just above the
    // stone foundation. Read metre-scale wear from two different parts
    // of the plate so the shorter grain never repeats as a large stamp.
    vec2 course=vec2(along,vAfWorld.y);
    float plasterLoss=0.,runoff=0.,lime=0.,bare=0.;
    if(clay){
      // Curtain U counts four metres between integral stations. Use its
      // local distance for rivulets and the world position for patches
      // of newer lime so the colour carries around turns in the circuit.
      float station=4.*vAfUV.x;
      float bay=afPores(vAfWorld.xz*.064+vec2(3.,9.));
      float coat=afPores(course*vec2(.196,.37)+vec2(.43*bay,.13*wash));
      vec2 stretch=vec2(station+.093*wash+.048*grain+.056*coat,drop);
      float trail=texture2D(afPlate,stretch*vec2(.24,.033)).g/meanColor.g;
      float rind=texture2D(afPlate,course*vec2(.082,.139)+vec2(.41,.73)).g/meanColor.g;
      float rivulet=afPores(stretch*vec2(3.17,.236)+vec2(9.,.4));
      // The city keeps its wall: the coat is made good and limed again
      // every year or two. The brush fills the pits of the plaster.
      colorScale=mix(colorScale,vec3(1.),.74*body);
      relief*=1.-.70*body;
      float spray=1.-smoothstep(.03,.86,rise+.30*coat+.12*wash);
      float damp=1.-smoothstep(.02,.46,rise+.30*coat+.05*grain);
      runoff=smoothstep(.10,.46,1.-trail+.66*rivulet)*
        (1.-smoothstep(.05,max(.45,2.7+3.2*rivulet-.8*coat),drop))*body;
      // Lime of different years, brushed on in broad bays.
      lime=body*smoothstep(-.10,.24,.70*coat+.34*(rind-1.));
      colorScale*=vec3(1.)+body*(vec3(.045,.060,.088)*bay+vec3(.030,.040,.058)*coat
        -vec3(.060,.085,.118)*spray-vec3(.15,.18,.21)*damp);
      // Long, slight waves of the float.
      relief+=body*(.0032*(rind-1.)+.0046*coat);
      // Lost plaster only in neglected bays: along the foot, where carts
      // rub, and in a narrow broken line under the coping.
      float neglect=smoothstep(.16,.34,afPores(vec2(station*.041+7.,1.7+.02*drop)));
      float reachIn=neglect*max(1.-smoothstep(.05,.62,rise+.30*coat),.8*(1.-smoothstep(.02,.16,drop+.10*coat)));
      float edge=1.-rind-.30*coat+.35*reachIn;
      bare=body*reachIn*smoothstep(.245,.268,edge);
      plasterLoss=body*reachIn*smoothstep(.15,.24,edge);
      // Higher up the coat has come away in single flakes a metre or two wide,
      // more of them where water runs. The courses of brick stand open there.
      float flake=afPores(course*vec2(.21,.27)+vec2(5.3,1.9))+.45*afPores(course*vec2(.83,.91)+vec2(1.1,6.2))
        +.16*coat+.22*runoff+.10*pores;
      float fallen=body*smoothstep(.395,.412,flake)*smoothstep(.10,.5,drop);
      bare=max(bare,fallen);plasterLoss=max(plasterLoss,body*smoothstep(.335,.40,flake)*smoothstep(.10,.5,drop));
      float lip=plasterLoss*(1.-bare);
      colorScale*=mix(vec3(1.),vec3(.66,.50,.36)*(1.+.35*grain),bare);
      colorScale*=1.+.05*lip;relief-=.012*bare;
      // The plasterers worked in lifts from a scaffold, a stretch a day. Each
      // stretch dried to a tone of its own, and some were mended with plain
      // clay in the last years of the war. Conjecture, after mud walls today.
      vec2 px2=max(fwidth(vec2(station,rise)),vec2(.001));
      float liftAt=rise+.62*coat+.30*bay+.06*wash+.03*pores,lift=floor(liftAt/1.55);
      float dayAt=station+3.1*fract(lift*.618)+1.5*coat+.9*bay+.12*wash+.05*pores,day=floor(dayAt/5.6);
      float stint=fract(sin(dot(vec2(day,lift),vec2(12.99,78.23)))*437.585);
      float mended=smoothstep(.80,.82,stint);
      colorScale*=vec3(1.)+body*((stint-.5)*vec3(.13,.155,.19)-mended*vec3(.10,.17,.26));
      float meet=max(afJoint(liftAt,1.55,.016,px2.y),.6*afJoint(dayAt,5.6,.016,px2.x));
      colorScale*=1.-.09*meet*body*smoothstep(-.30,.15,coat+.5*wash);
      // Holes of the scaffold poles over each lift: some open, most filled.
      vec2 hole=vec2((fract(station/2.6+.5*mod(lift,2.))-.5)*2.6,liftAt-1.55*lift-1.22);
      float cell=fract(sin(dot(vec2(floor(station/2.6+.5*mod(lift,2.)),lift),vec2(39.35,11.14)))*437.585);
      float poles=body*step(.5,lift)*step(.5,drop)*step(.22,cell);
      float square=max(abs(hole.x),abs(hole.y)),open=step(.70,cell);
      float inside=(1.-smoothstep(.050-px2.y,.056+px2.y,square+.012*wash))*min(1.,.05/px2.y);
      colorScale*=1.-poles*open*inside*(.62+.20*smoothstep(-.05,.05,hole.y));
      colorScale*=1.+poles*(1.-open)*(.07-.16*cell)*(1.-smoothstep(.08,.15,square+.05*wash+.05*pores));
      runoff=max(runoff,.8*poles*open*(1.-smoothstep(.02,.06,abs(hole.x+.02*wash)))*step(hole.y,-.05)*smoothstep(-.9,-.05,hole.y));
      // Where the coat has worn thin the courses of brick show through it.
      bare=max(bare,body*(.06+.42*smoothstep(-.02,.24,-coat)));
    }
    float visible=clay?.9*bare:1.;
    float seam=max(bed,head)*body*visible*detail;
    // Keep footprint filtering out of the differentiated height. A second
    // derivative of fwidth is undefined on the target WebGL drivers.
    vec2 gap=abs(fract(vec2(run/w,y/h)+.5)-.5)*vec2(w,h);
    float lip=clay?.028:afStyle==13?.059:.044;
    float groove=1.-smoothstep(.003,lip+.018*stain,min(gap.x,gap.y));
    vec2 jointSlope=vec2(dFdx(groove),dFdy(groove))*(clay?.004:.0087)*body*visible*detail*
      (1.-smoothstep(.021,.088,length(px)));
    // Independent quarry tones follow the actual bed and head cuts.
    // Hash small coordinates to avoid diagonal repeats across the tower.
    vec2 block=mod(floor(vec2(run/w,y/h)),vec2(251.,257.));
    float seed=fract(dot(block,vec2(.1031,.11369)));
    float face=fract(127.13*seed*(seed+1.))-.5;
    if(!clay){
      // The narrow opening is usually subpixel from the road. Carry a
      // broader rolled shoulder beside it with an independently filtered
      // lower arris catching light above each darker bedding joint.
      float bevel=afJoint(y,h,lip+.024*stain,px.y);
      float edge=afJoint(run,w,lip*.81+.017*stain,px.x);
      float rim=afJoint(y+.82*lip,h,.44*lip,px.y);
      float shade=.17*max(bevel,.84*edge)-.086*rim;
      vec3 quarry=vec3(.148,.189,.263)*face;
      colorScale*=vec3(1.)+body*detail*(quarry-vec3(.9,1.,1.09)*shade);
      roughnessFactor+=.094*bevel*body;
    }
    float streak=texture2D(afPlate,vec2(along*.58,vAfWorld.y*.061)).g/meanColor.g;
    float rain=smoothstep(.74,1.29,streak+.27*wash);
    float foot=(1.-smoothstep(.025,.38+.46*rain,vAfWall.x+.082*grain))*side;
    float hood=(1.-smoothstep(.02,.39,drop))*body;
    float drip=(1.-smoothstep(.12,2.6,drop))*rain*body;
    float splash=(1.-smoothstep(.01,.32+.23*rain,rise))*body;
    // Clean ashlar below, sound plaster above: only a breath of dust.
    float dirt=clay?.12*foot+.10*hood+.05*drip+.03*corner:.17*foot+.10*hood+.07*drip+.04*corner+.05*splash;
    colorScale*=vec3(1.)-vec3(.88,1.,1.14)*dirt;
    colorScale*=vec3(1.)+vec3(.050,.058,.070)*lime
      -vec3(.066,.084,.102)*(clay?3.6:1.)*runoff-vec3(.04,.055,.07)*plasterLoss*(1.-bare);
    colorScale*=1.+face*body*visible*.153-(clay?.34:.47)*seam;
    roughnessFactor+=.065*seam+.051*drip+.08*plasterLoss;
    water=clamp(water+afWet*(.43*foot+.34*drip+.31*runoff-.17*hood),0.,1.);
  #endif
  #ifdef AF_BOND
  {
    // Dressed smooth, with the remains of a thin coat of fine lime.
    colorScale=mix(colorScale,vec3(1.03),.42*laid*side);
    relief*=1.-.6*laid*side;
    vec2 px=max(fwidth(vAfBond.xy),vec2(.0008));
    float bed=afJoint(vAfBond.y,blockSize.x,.0035,px.y);
    float head=afJoint(bondRun,blockSize.y,.003,px.x);
    // The rubbed arris rolls a centimetre or two into each joint and
    // holds dust, which keeps the bond legible across the square.
    float ease=max(afJoint(vAfBond.y,blockSize.x,.017+.012*stain,px.y),
                   .8*afJoint(bondRun,blockSize.y,.013+.01*stain,px.x));
    float lit=afJoint(vAfBond.y-.02,blockSize.x,.007,px.y);
    float seam=max(bed,head)*laid*side*detail;
    colorScale*=vec3(1.)+laid*side*(vec3(.12,.14,.17)*blockSeed.x+vec3(.03,0.,-.035)*blockSeed.y
      -vec3(.13,.15,.18)*ease*detail+.05*lit*detail);
    colorScale*=1.-.42*seam;
    roughnessFactor+=.05*ease*laid;
    relief-=laid*side*detail*(.0016*ease+.0018*seam);
  }
  #endif
  #ifdef AF_STONES
  {
    // Fitted dry, face to face. What shows is the line between two eased
    // arrises, under two millimetres. Spread it over the pixel: it grows
    // fainter with distance and is gone when it is too fine to see.
    vec2 rim=min(vAfStone.xy,stoneSize-vAfStone.xy);
    vec2 px=max(fwidth(vAfStone.xy),vec2(.0002));
    vec2 line=(1.-smoothstep(max(vec2(0.),.0009-.5*px),.0009+.5*px,rim))*min(vec2(1.),.0018/px);
    float seam=laid*max(line.x,line.y);
    float edge=min(rim.x,rim.y);
    // The size of the pixel has no second derivative and must stay out of the
    // relief. Widen and flatten the eased arris with distance instead, and
    // let it go before it is narrower than the pixel.
    float reach=length(vViewPosition);
    float roll=max(.0032,.0017*reach);
    float ease=1.-smoothstep(0.,roll,edge);
    colorScale*=1.-.58*seam;
    roughnessFactor+=.05*seam;
    relief-=laid*.0007*(.0032/roll)*ease*ease*(1.-smoothstep(3.,7.,reach));
    if(vAfStone.z<0.){
      // Never finished: a smooth margin along the joints, and inside it the
      // skin of stone that was to be taken off last, rough from the point.
      // Its slope is never narrower than two pixels.
      float skin=smoothstep(.030,.030+max(.011,.0036*reach),edge)*laid;
      float field=1.-smoothstep(9.,26.,reach);
      relief+=skin*(.0042+.0016*tone+.0021*pores)*field;
      colorScale*=1.+skin*(.05*wash+.075*pores*field-.035);
      roughnessFactor+=.10*skin;
    }
  }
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
    #ifdef AF_MARBLE
      // Rubbed and fitted dry: a knife blade does not enter the joints.
      float bed=afJoint(y,h,drum?.0011:.0021,pixel.y);
      float head=afJoint(x,w,.0017,pixel.x);
    #else
    float bed=afJoint(y,h,drum?.0025:.007,pixel.y);
    float head=afJoint(x,w,.005,pixel.x);
    #endif
    float seam=(drum?bed:wall?max(bed,head):0.)*side*detail;
    colorScale*=1.-seam*.34;
    relief-=seam*.0011;
    #ifdef AF_LIMED
      // Soft limestone shafts carried fine lime stucco. Dust holds to the
      // flutes, and the coat has gone thin on the rubbed arrises.
      float coat=(drum?1.:0.)*side*(1.-.45*wear);
      colorScale=mix(colorScale,vec3(1.1,1.09,1.07)*(1.-.2*cavity),.6*coat);
      relief*=1.-.65*coat;
    #endif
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
      // The six bands in the potter's chart each run from foot to lip.
      // Height stays local even on the joined, tilted votive wares. Never
      // derive the relief from the painted contours or the UV meridian.
      float level=vAfDetail.z;
      float foot=1.-smoothstep(.018,.19,level+.024*grain);
      float seat=1.-smoothstep(.014,.064,level);
      float lip=smoothstep(.943,.989,level);
      float clayBody=1.-mask;
      float firing=smoothstep(-.134,.163,wash+.12*tone);
      float abrasion=smoothstep(.082,.285,-pores-.42*tone-.31*wash);
      float nick=abrasion*(.027+.38*lip+.19*foot);
      diffuseColor.rgb=mix(vAfClay,vAfSlip,mask);
      diffuseColor.rgb=mix(diffuseColor.rgb,vAfClay,nick*mask);
      colorScale*=mix(vec3(.91,.81,.75),vec3(1.05,1.06,1.10),firing);
      colorScale*=1.-.36*foot-.29*seat;
      roughnessFactor=.435+.26*clayBody+.16*nick+.069*foot+.088*(firing-.5);
      // Wheel pressure varies around the wall. Filter the colour and
      // the normal separately, fading the tool marks at grazing angles.
      float phase=level*382.+2.8*wash;
      float rib=sin(phase), resolveRib=1.-smoothstep(.54,2.74,fwidth(phase));
      colorScale*=1.+(.016+.039*clayBody)*rib*resolveRib;
      relief=relief*(.66+.41*clayBody)-.0002*nick;
    #elif defined(AF_HOUSE_WASH)
      // Reserve most of the blocked hemisphere for indirect lighting.
      // A sunlit reveal can still catch light below the eaves.
      afShelter=.31+.69*mask;
      colorScale*=mix(vec3(.77,.72,.65),vec3(1.),mask);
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
    #ifdef AF_CHEEK
      if(vAfDetail.y>-.5)texCoord=vec2(vAfDetail.x,-vAfDetail.y)*.64+vAfDetail.zw;
    #endif
    if((afStyle==7||afStyle==16) && length(fwidth(vAfUV))>1.e-7) texCoord=vAfUV*.72;
    if(afStyle==8) texCoord=mat2(.31,.15,-.15,.31)*vAfWorld.xz;
    if(afStyle==9){
      texCoord*=vec2(.88,1.48);
      #ifdef AF_CUT_BOARDS
        // Only cut boards have a local grain chart. Pegs and turned
        // legs retain the projection used by the rest of the city.
        if(vAfUV.x < -2.) texCoord=vAfUV;
      #endif
    }
    vec3 rgb=texture2D(afDetailColor,texCoord).rgb;
    vec3 arm=texture2D(afMask,texCoord).rgb;
    float mean=max(.018,afLuma(textureLod(afDetailColor,vec2(.5),14.).rgb));
    float joint=1.-arm.r;
    float value=clamp(afLuma(rgb)/mean,.21,1.74);
    float depth=1.;
    #ifdef AF_CHEEK
      // Keep the stone scan's tooth without printing a second set of
      // unrelated, broad beds over the smaller fitted masonry.
      if(vAfDetail.y>-.5)depth=.54;
    #endif
    #if defined(AF_FIELDSTONE) || defined(AF_RETAINING)
      // Do not print a second bond from the photographed wall across
      // a single lintel or across the dry joints of the local masonry.
      depth=.30;
    #endif
    if(afStyle==8){
      // Dust obscures the edges of the separately dressed precincts.
      float edge=abs(vAfUV.x-.5)*2.;
      depth=1.-.69*smoothstep(.56,.96,edge-wash*.35);
    }
    if(afStyle==7){
      // The plate is a photograph of a whole roof. What stands upright or looks down is the end or the underside of a tile:
      // plain fired clay, of which only the mottling stays.
      float end=max(1.-smoothstep(.20,.42,abs(N.y)),1.-smoothstep(-.40,-.15,N.y));
      depth*=mix(1.,.16,end);
      if(vAfUV.x>30.){
        // The edge of a coping (copingGeo): one tile beside the other, each from its own place in the kiln, a joint between
        // them, and a rounded lip below that casts its line.
        float at=(vAfUV.x-40.)/.46,wide=max(fwidth(at),.0005),tileId=floor(at),up=vAfUV.y-23.;
        float hue=fract(sin(tileId*12.99)*43758.55)-.5,clear=1.-smoothstep(.15,.7,wide);
        float gap=(1.-smoothstep(.010,.022+wide,abs(fract(at+.5)-.5)))*min(1.,.03/wide);
        float under=1.-smoothstep(.0,.045+fwidth(up),abs(up-.035));
        colorScale*=(vec3(1.)+clear*hue*vec3(.16,.22,.26))*(1.-.52*gap)*(1.-.20*under);
        relief-=.004*gap;roughnessFactor+=.06*hue*clear;
      }
    }
    #ifdef AF_CLAY_PANEL
      // Keep the mottling of the clay plate. Its photographed joints
      // have different dimensions from the individual pans below.
      if(vAfDetail.z>.5)depth*=.32;
    #endif
    colorScale*=mix(1.,(.36+.64*value)*(1.-.46*joint),depth);
    #ifdef AF_SCAN
      // The measured surface carries the sharp relief. Leave only a
      // little broader height around the deepest masonry joints.
      vec2 scan=afScan(texCoord)*depth;
      relief-=.41*joint*afGrain.z*depth;
    #else
      relief+=(value*.49-joint)*afGrain.z*depth;
    #endif
    roughnessFactor+=.32*(arm.g-.67)*depth;
  #endif

  #ifdef AF_CLAY_PANEL
    vec2 cell=vAfDetail.xy;
    vec2 sampleSpan=max(fwidth(cell),vec2(.0001));
    if(vAfDetail.z>.5){
      vec2 pan=floor(cell);
      float kiln=fract(52.982*fract(dot(pan,vec2(.06711056,.00583715))+vAfDetail.w+.173*vAfDetail.z))-.5;
      float hue=fract(19.131*fract(dot(pan,vec2(.17,.81))+.247*vAfDetail.z+vAfDetail.w))-.5;
      float clearTile=1.-smoothstep(.15,.74,max(sampleSpan.x,sampleSpan.y));
      vec2 edge=abs(fract(cell+.5)-.5);
      vec2 lap=1.-smoothstep(vec2(.018,.006),vec2(.156,.057)+sampleSpan*.5,edge);
      lap*=min(vec2(1.),vec2(.18,.07)/sampleSpan);
      float valley=1.-lap.x;
      float soot=smoothstep(.06,.47,-wash+.4*grain)*valley;
      colorScale*=vec3(1.)+clearTile*(kiln*.242+hue*vec3(.025,.127,.177));
      colorScale*=1.-.19*lap.x-.32*lap.y-.17*soot;
      relief+=.005*lap.x-.0035*lap.y;
      roughnessFactor+=.05*soot+.073*kiln*clearTile;
    }
  #endif
  if(afStyle==1){ // painted marble
    // Wax paint a few decades old. It goes first where rain and hands reach
    // it, and hardly at all under a cornice or a ceiling.
    float dry=smoothstep(.3,.9,-N.y);
    float loss=clamp(.06+(.42*stain+.48*wear)*(1.-.8*dry),.03,.7);
    diffuseColor.rgb=mix(vec3(.76,.681,.56),diffuseColor.rgb,afPaint*(1.-loss));
  }else if(afStyle==2){ // sheltered limewash
    float low=(1.-smoothstep(.04,.82,vAfLocal.y+.24*grain))*side;
    float streak=afLuma(texture2D(afPlate,vec2(facade,p.y*.126)*2.9).rgb/meanColor);
    float runoff=side*smoothstep(.12,.55,1.-streak)*smoothstep(.1,.85,vAfUV.y);
    colorScale*=vec3(1.)-vec3(.18,.23,.32)*low-vec3(.12,.13,.14)*runoff;
    #ifdef AF_HOUSE_WASH
      // The chart is local to this elevation. Age belongs to the house,
      // and must stay put when the renderer compacts its instance list.
      // Wind scours exposed returns while wash survives under a sill.
      #ifdef AF_OIKIA
      float age=.23+.56*vAfDetail.z+.21*vAfDetail.x;
      float tide=vAfLocal.y+.83*patchTone+.21*grain+.19*wash;
      float splash=1.-smoothstep(.73,1.97,tide);
      // Follow the same fault round the turn. Unlike the trowel strokes,
      // this projection is continuous between both sides of the house
      // and the facets of its worn corner. The photographed plaster
      // supplies irregular scars at a scale of a few centimetres.
      vec2 turn=vec2(vAfLocal.x+.91*vAfLocal.z,vAfLocal.y);
      vec2 faultUV=mat2(.196,.043,-.051,.162)*turn+vAfDetail.wz;
      float fault=clamp(6.8*(1.-afLuma(textureLod(afPlate,faultUV,4.07).rgb/meanColor)),-.46,.56);
      #ifdef AF_LIME_RETURN
        // On the narrow bevel the chart can run almost edge-on. Use
        // the original face width, and exclude triangular gable ends.
        // A shared wing end is behind the same continuous coat. Read
        // the two closure bits from its face chart, including on bevels.
        float joins=floor(vAfArris.z+.5);
        float sharedEnd=vAfUV.x<.5?mod(joins,2.):step(1.5,joins);
        float span=vAfArris.x*(1.-sharedEnd);
        float bevel=vAfArris.y;
      #else
        float span=clamp(fwidth(vAfLime.x)/max(.00001,fwidth(vAfUV.x)),.15,18.);
        float bevel=0.;
      #endif
      float arris=min(vAfUV.x,1.-vAfUV.x)*span-.17*fault+.042*grain;
      float corner=step(.01,span)*max(.76*bevel,1.-smoothstep(.013,.097+.134*age,arris));
      #else
      float age=.24+.76*vAfDetail.z;
      float tide=vAfLocal.y+.56*patchTone+.36*grain+.38*wash;
      float splash=1.-smoothstep(.68,1.81,tide);
      float corner=1.-smoothstep(.001,.021,min(vAfUV.x,1.-vAfUV.x)+.019*grain);
      #endif
      #ifdef AF_OIKIA
        // Rain and passing loads wear the turn low down. Higher up it is whole.
        corner*=.22+.78*splash;
      #endif
      // Houses were limed again every year or two. The brush fills the
      // voids of the plaster, so what remains of the plate is a slight
      // cloudiness; the light falls on the long waves of the float.
      colorScale=(vec3(1.)+.24*(vec3(grain)+tint*.48)*afGrain.y)*mix(vec3(.77,.72,.65),vec3(1.),mask);
      relief*=1.-.72*side;
      float scour=.56*patchTone+.29*grain+.12*pores+.34*wash;
      float poor=smoothstep(.70,.86,fract(5.31*vAfDetail.z+2.17*vAfDetail.w));
      float ground=vAfLocal.y+.20*patchTone+.05*grain;
      // Damp drawn up from the ground, rain thrown up from the lane, and
      // the line where the last brush stopped.
      float damp=side*(1.-smoothstep(.05,.40,ground));
      float dust=side*(1.-smoothstep(.20,1.15,ground));
      float last=1.9+.9*fract(3.9*vAfDetail.z+vAfDetail.w);
      float limed=side*smoothstep(.45,.55,fract(9.1*vAfDetail.w+2.3*vAfDetail.z))
        *(1.-smoothstep(-.10,.10,vAfLocal.y-last+.30*patchTone));
      colorScale*=vec3(1.)-vec3(.20,.225,.25)*damp-vec3(.055,.080,.115)*dust*(.6+.7*poor)
        -vec3(.075,.090,.105)*runoff*(1.-dust)+vec3(.030,.036,.044)*limed;
      // Coats of different years: warm white over cream, metres wide.
      colorScale*=mix(vec3(1.030,1.022,1.008),vec3(.968,.942,.888),side*smoothstep(-.30,.30,patchTone+.6*wash));
      float exposed=0.;
      float edge=side*corner*.5;
      float chalk=0.;
      // Traces of a second, earth-pigment wash on some lower walls.
      // Interrupt the line of paint with the same scuffs as the finish.
      float height=1.31+.56*vAfDetail.w+.037*wash+.016*grain;
      #ifdef AF_OIKIA
        // A hand-struck dado follows the same level around the house.
        // The irregular line of the later wash breaks at worn corners.
        height+=.11*patchTone;
      #endif
      float rise=vAfLocal.y-height;
      float pixel=max(.001,fwidth(rise));
      float painted=side*smoothstep(.51,.78,vAfDetail.w);
      #ifdef AF_OIKIA
        // The common domestic finish is a plain protective wash.
        painted=0.;
      #endif
      float band=painted*(1.-smoothstep(-.012-.5*pixel,.016+.5*pixel,rise));
      float fade=.30*age*side*smoothstep(-.17,.19,.76*patchTone+.64*wash+.25*grain);
      float recipe=fract(7.53*vAfDetail.w+vAfDetail.z);
      vec3 pigment=mix(vec3(.78,.39,.24),vec3(.54,.55,.48),smoothstep(.59,.86,recipe));
      float filet=afJoint(rise-.079,16.,.019,pixel)*painted*smoothstep(.25,.45,recipe);
      diffuseColor.rgb*=mix(vec3(1.),pigment,(band+.81*filet)*(.82-.48*fade));
      #if defined(AF_OIKIA) && defined(AF_LIME_RETURN)
      {
        // A painted lower register under the white: red, ochre, blue or soot
        // black, closed by a thin line. Painted dadoes are known from rooms at
        // Olynthus. Their use on street walls is conjectural, as is the share.
        float who=fract(5.17*vAfDetail.w+3.31*vAfDetail.z),pick=fract(who*13.7);
        // Every house buys its own lime: chalk white, cream, a little ochre
        // or rose stirred into the bucket.
        float bucket=fract(who*7.9+vAfDetail.z);
        vec3 brew=bucket<.36?vec3(.80,.765,.685):bucket<.64?vec3(.775,.690,.535):bucket<.84?vec3(.735,.585,.375):vec3(.725,.545,.435);
        diffuseColor.rgb=mix(diffuseColor.rgb,brew,.46*side*smoothstep(.22,.45,diffuseColor.b));
        float pale=smoothstep(.30,.48,diffuseColor.b)*step(.46,who)*side;
        float top=vAfLocal.y-1.62-.5*fract(who*29.3)-.012*grain-.02*patchTone;
        vec3 paint=pick<.38?vec3(.43,.115,.070):pick<.80?vec3(.62,.355,.115):pick<.92?vec3(.13,.225,.33):vec3(.085,.075,.068);
        vec3 line=pick<.38||pick>=.80?paint:vec3(.40,.105,.062);
        float px=max(.0015,fwidth(top)),under=1.-smoothstep(-px,px,top);
        float cord=afJoint(top-.075,16.,.021,px)*step(.35,fract(pick*7.));
        // Rubbed by shoulders and baskets at hip height, never in holes.
        float worn=.95-.30*fade-.10*smoothstep(.05,.40,scour)-.10*(1.-smoothstep(.0,.35,abs(vAfLocal.y-1.05)+.3*patchTone));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(line,paint,step(top,0.))*(1.+.16*wash+.10*grain+.10*patchTone),pale*max(under,cord)*worn);
      }
      #endif
      colorScale*=1.+side*(.07*clamp(patchTone,-.45,.45)-.06*edge);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.71,.556),.13*chalk+.17*fade);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.341,.214),exposed);
      relief+=detail*side*(.0034*patchTone+.0006*edge);
      roughnessFactor+=.08*exposed+.04*chalk;
      #ifdef AF_OIKIA
        // Wash flakes off first at the turn and above the stone bed.
        // A ragged lip of fresh lime lies between the painted skin
        // and the rough recessed coat. Retain paint beneath projections.
        float lowdown=1.-smoothstep(.10,.66,vAfLocal.y+.25*patchTone);
        float damage=fault-.30*scour+.10*splash+.08*corner-.13*(1.-mask);
        float stress=side*detail*min(1.,.55*corner*(1.-smoothstep(.35,1.5,vAfLocal.y))+poor*lowdown);
        float chip=stress*smoothstep(.255,.330,damage);
        float flake=stress*smoothstep(.170,.235,damage)*(1.-smoothstep(.235,.310,damage));
        // Fine cracks run from the openings and stop. Their course follows
        // the same uneven clay as the losses, never a drawn line.
        float hair=(1.-smoothstep(.35,1.25,abs(fault-.045)/max(.0006,fwidth(fault))))
          *smoothstep(.10,.24,wash+.5*patchTone)*(1.-smoothstep(4.,15.,length(vViewPosition)));
        colorScale*=1.-.24*hair*side*mask;
        float clay=clamp(.52+1.76*grain+.76*wash-.46*fault,.05,.96);
        vec3 aggregate=mix(vec3(.24,.151,.084),vec3(.54,.419,.277),clay);
        // Course lines are visible only through losses in both coats.
        // The unbaked material and its bedding are similar in colour.
        vec2 bedUV=vAfLime+vec2(.011*wash,.003*grain+.008*patchTone);
        vec2 brickSize=vec2(${mudbrickWidth},${brickCourse});
        float course=floor(bedUV.y/brickSize.y);
        bedUV.x+=brickSize.x*(.5*course+.09*cos(course*2.71+vAfDetail.w));
        vec2 earthPixel=max(vec2(.0005),fwidth(vAfLime));
        float earthJoint=max(afJoint(bedUV.x,brickSize.x,.005,earthPixel.x),
                             afJoint(bedUV.y,brickSize.y,.0045,earthPixel.y));
        float bare=smoothstep(.21,.61,damage)*chip*(1.-smoothstep(.01,.04,earthPixel.y));
        float brickHue=fract(.618*floor(bedUV.x/brickSize.x)+.397*course)-.5;
        aggregate*=1.+bare*(.22*brickHue-.18*earthJoint);
        // The normal perturbation differentiates relief later, so use
        // a geometric groove independent of screen derivatives.
        vec2 bedEdge=abs(fract(bedUV/brickSize+.5)-.5)*brickSize;
        float groove=1.-smoothstep(.002,.012,min(bedEdge.x,bedEdge.y));
        relief-=.0025*chip*groove;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.586,.446),.34*flake);
        diffuseColor.rgb=mix(diffuseColor.rgb,aggregate,.87*chip);
        colorScale*=1.-chip*(.11+.14*stain)+.055*flake;
        relief+=.0012*flake-chip*(.009-.005*clay);
        roughnessFactor+=.096*chip+.031*flake;
        // Skip distant and untouched faces before shaping the patch.
        // Feather fresh lime into the old finish, raising the lip where
        // the trowel stopped. Existing windows retain their dark reveal.
        if(detail>0. && vAfDetail.y>.47){
          // The same hand can patch either end of a wall. Keep the
          // location independent of the amount of new lime remaining.
          vec2 reach=fract(vAfDetail.xz*vec2(3.73,2.31)+vAfDetail.wx);
          // Joined wings (notably the bakery) reset box UVs mid-wall.
          // Use one continuous metre chart across the whole elevation.
          vec2 centre=vec2((reach.x-.5)*6.15,1.19+2.04*reach.y);
          vec2 spot=vec2(vAfLime.x,vAfLocal.y)-centre;
          spot.x+=spot.y*(vAfDetail.z-.5)*.63;
          spot/=vec2(.42+.89*vAfDetail.x,.31+.53*vAfDetail.w);
          // Overlapping passes of the float leave narrow tails and
          // skip islands of intact paint instead of stamping rectangles.
          vec2 tail=spot-1.31*(reach-.5);
          tail.x+=tail.y*(1.-2.*vAfDetail.w);
          float rim=min(dot(spot,spot),1.67*dot(tail,tail))+
            3.14*patchTone+.98*wash+.93*grain-1.26*fault;
          float field=side*detail*smoothstep(.47,.84,vAfDetail.y)*smoothstep(.36,.86,mask)*(1.-chip);
          float mend=field*(1.-smoothstep(.46,1.29,rim));
          float lip=field*(1.-smoothstep(.04,.29,abs(rim-.93)));
          vec3 limeTint=mix(diffuseColor.rgb,vec3(.72,.632,.478),.36+.42*vAfDetail.x);
          diffuseColor.rgb=mix(diffuseColor.rgb,limeTint,mend*(.05+.09*age));
          colorScale*=1.-.022*lip+.018*mend;
          relief+=.0016*mend+.0006*lip;
          roughnessFactor-=.05*mend;
        }
      #endif
      water+=afWet*.22*splash*side;
    #endif
  }else if(afStyle==3||afStyle==12){ // rubbed edges, oxidised cast bronze
    float patina=clamp(.66*stain+.69*cavity-.52*wear,0.,.88);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.103,.081),patina);
    metalnessFactor*=1.-patina*.68;
    roughnessFactor+=.19*patina;
  }else if(afStyle==17){ // forged iron: black scale, rust in the hollows, bright where it is rubbed
    float rust=clamp(.52*stain+.34*smoothstep(.02,.34,pores-.4*wash)+.8*cavity-.95*wear,0.,.84);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.052,.019,.009),vec3(.135,.047,.017),clamp(.45+1.3*pores,0.,1.)),rust);
    float rub=smoothstep(.34,.92,wear+.42*grain);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.315,.29),.82*rub);
    metalnessFactor*=1.-.84*rust;
    roughnessFactor+=.25*rust-.19*rub;
  }else if(afStyle==4){ // ivory/gilt mask and baked local occlusion
    float ivory=clamp(vAfDetail.z,0.,1.);
    // Smooth eye-inlay sentinel handling (vAfDetail.w < 0.05): prevents pitch-black
    // hollow sockets & jagged sawtooth edges, rendering gleaming ivory sclera,
    // glaukopis blue-grey stone irises (ivory ~ 0.45), and deep obsidian pupils (ivory ~ 0.1).
    float eyeMask=1.-smoothstep(0.,.055,vAfDetail.w);
    vec3 goldIvory=mix(vec3(.86,.47,.106),vec3(.755,.622,.440),ivory);
    vec3 eyeSclera=vec3(.98,.94,.86);
    vec3 eyeIris=vec3(.150,.235,.265);
    vec3 eyePupil=vec3(.018,.022,.028);
    // The inlay runs from the pupil (.1) over the rim of the iris (.3) and its heart (.5) to the white (.72, in shade, to 1).
    vec3 eyeCol=mix(eyePupil,mix(eyeIris*mix(.34,1.12,smoothstep(.30,.50,ivory)),eyeSclera*mix(.48,1.,smoothstep(.72,1.,ivory)),smoothstep(.55,.70,ivory)),smoothstep(.18,.32,ivory));
    // Above 1 the ivory carries colour: a breath of red on the lips of the goddess.
    float flush=clamp(vAfDetail.z-1.,0.,1.)*(1.-eyeMask);
    goldIvory=mix(goldIvory,vec3(.66,.275,.195),.72*flush);
    #ifdef AF_CAST
      // Plates of ivory: hair-fine joints before the ears, under the jaw and round the
      // neck, and the faint grain of the tusk. Metres of the cast; only the great head.
      if(ivory>.6&&eyeMask<.5&&vAfLocal.y>7.45&&vAfLocal.y<9.2&&vAfLocal.x>-1.){
        vec3 h=vAfLocal-vec3(.215,8.47,.79);h.xz=mat2(.995,.0998,-.0998,.995)*h.xz;
        float px=max(length(fwidth(h)),1e-5),fine=clamp(.0032/px,0.,1.);
        float neck=step(h.y,-.60),j=mix(abs(abs(h.x)-.385),abs(h.y+.655+.32*min(0.,h.z+.18)),neck);
        float joint=(1.-smoothstep(.0008,.0022+px*.8,j))*mix(.16,.52,fine);
        float tusk=sin(h.y*96.+3.*sin(h.x*7.+h.z*5.))*sin(h.y*37.+h.x*11.);
        // A trace of brown on the brows, as Greek painters laid it on marble and ivory.
        float bx=abs(h.x),bt=clamp((bx-.070)/.205,0.,1.),by=.058+.105*bt*(1.-bt)*1.35-.016*bt;
        float brow=step(h.z,.05)*step(-.32,h.z)*smoothstep(.066,.092,bx)*(1.-smoothstep(.225,.285,bx))*(1.-smoothstep(.25,1.,abs(h.y-by)/mix(.0125,.0065,bt)));
        goldIvory=mix(goldIvory,vec3(.235,.130,.066),.50*brow);
        goldIvory*=(1.-joint)*(1.+.022*tusk*clamp(.02/px,0.,1.));
      }
      // Cooler where it is thick, warm where the light goes through and in the hollows.
      goldIvory=mix(goldIvory,goldIvory*vec3(1.03,.86,.66),ivory*(1.-vAfDetail.w)*.85);
    #endif
    diffuseColor.rgb=mix(goldIvory,eyeCol,eyeMask);
    float aoEff=mix(vAfDetail.w,mix(.74,.95,smoothstep(.25,.70,ivory)),eyeMask);
    colorScale*=.13+.87*aoEff;
    roughnessFactor=mix(mix(.265,.33,ivory),mix(.10,.18,smoothstep(.25,.70,ivory)),eyeMask);
    metalnessFactor=mix(mix(.89,.03,ivory),.02,eyeMask);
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
    // Invert the two planting layouts in city/vineyard.js. Loosened
    // earth follows the meandering line of stakes. The central path,
    // farmyard and turning space at the ends stay hard-packed.
    vec2 plot=vAfWorld.xz;
    bool west=plot.x < -750.;
    float spacing=west?5.2:3.2;
    float offset=west?-826.-plot.y-(plot.x+798.)*.13:-840.-plot.y-(plot.x+670.)*.354;
    float row=clamp(floor(offset/spacing+.5),0.,west?3.:11.);
    // A second estimate avoids jumping across a bend near the midpoint.
    float bend=1.08*sin(.091*plot.x+.39*row);
    row=clamp(floor((offset+bend)/spacing+.5),0.,west?3.:11.);
    bend=1.08*sin(.091*plot.x+.39*row);
    float gap=abs(offset+bend-spacing*row);
    float extent=west?min(plot.x+808.,-781.-plot.x):min(plot.x+681.,-612.-plot.x);
    if(!west){
      extent=min(extent,min(length(plot+vec2(666.,848.))-8.4,length(plot+vec2(650.,842.))-11.8));
      extent=min(extent,abs(plot.x+638.+(plot.y+863.)*.31)-1.65);
    }
    float tilled=smoothstep(-.49,.88,extent+.4*wash);
    float bank=gap+.18*grain+.13*wash;
    float bed=tilled*(1.-smoothstep(.19,.96,bank));
    float lip=tilled*(1.-smoothstep(.025,.215,abs(bank-.53)));
    float clods=clamp(.54*pores+.7*tone+.28*wash,-.48,.70);
    colorScale*=mix(vec3(1.18,1.14,1.08),vec3(.59,.49,.38),bed);
    colorScale*=1.+.26*lip+(.21+.72*bed)*clods;
    relief+=bed*(.035+.013*clods)+.009*lip;
    gloss+=.052*(1.-bed)-.037*bed;
  #ifdef AF_PLANK
  }else if(afStyle==9){ // sawn and planed boards, bare or painted
    // Paint is known by its hue: no bare timber is that far from brown. It is
    // rubbed off the arrises first, then off the raised grain where the weather
    // gets at it. Bare wood darkens in the hollows and shines where it is handled.
    float halfW=mod(vAfPlank.z,20.),lot=floor(vAfPlank.z/20.)/9.-.5;
    vec2 rim=vec2(halfW,vAfPlank.w)-abs(vAfPlank.xy),px=max(fwidth(vAfPlank.xy),vec2(.0002));
    float board=step(.0005,halfW),edge=min(rim.x,rim.y),pixel=max(px.x,px.y);
    float hue=diffuseColor.g/max(.004,diffuseColor.r),blue=diffuseColor.b/max(.004,diffuseColor.r);
    // Weathered boards are grey: without some strength of colour nothing counts as paint.
    float low=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),high=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
    float paint=max(smoothstep(.10,.20,abs(hue-.52)),smoothstep(.55,.75,blue))*smoothstep(.28,.48,1.-low/max(.004,high));
    float ragged=.0015+.0025*smoothstep(-.12,.22,wash+.4*(value-1.));
    // A house in use keeps its paint: long stretches of each arris are whole.
    float along=dot(vAfPlank.xy,vec2(.37,1.))+7.3*lot+vAfPlank.z;
    float spent=smoothstep(.15,.95,.5+.32*sin(along*5.1)+.28*sin(along*12.7+2.*lot));
    float rub=board*(1.-smoothstep(ragged,ragged+.004+pixel,edge))*min(1.,.010/pixel);
    float grainUp=smoothstep(1.10,1.42,value)*(1.-smoothstep(.0015,.006,pixel));
    float bare=clamp(rub*spent*(.16+.19*smoothstep(-.15,.15,wash+.6*grain))+.10*grainUp*smoothstep(-.02,.16,wash),0.,.36)*paint;
    // Old paint keeps the figure of the wood beneath it.
    diffuseColor.rgb*=1.+board*(.17*lot+paint*.10*wash);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.108,.068)*(.75+.35*value),bare);
    diffuseColor.rgb*=1.+.22*rub*(1.-paint);
    float seam=board*(1.-smoothstep(.0008,.0030+pixel,rim.x))*min(1.,.003/pixel);
    colorScale*=1.-.30*seam;
    relief-=.0005*rub*paint;
    roughnessFactor+=.10*bare-.07*rub*(1.-paint)-.05*paint*(1.-bare);
  #endif
  }else if(afStyle==16){ // shelter under the eaves and pale exposed tile
    float chalk=up*smoothstep(-.27,.43,wash+.25*grain);
    colorScale*=vec3(.86,.88,.90)+vec3(.15,.25,.31)*chalk;
    colorScale*=1.-.27*max(0.,-N.y);
    roughnessFactor+=.06*chalk;
  }
  #ifdef AF_COURT
    #ifdef AF_COURT_CUT
    vec2 corner=vAfSpan;
    #else
    vec2 corner=(vec2(.5)-abs(vAfLocal.xz))*vAfSpan;
    #endif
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
  #ifdef AF_VENDOR_FRAME
    // Four turns of flax cord below the hem. Restrict the binding to
    // the heads of the posts, leaving the counter and stool rails bare.
    float down=mix(2.94,2.66,step(0.,vAfLocal.z))-vAfLocal.y;
    float turn=down+.067*(abs(vAfLocal.x)-1.65+abs(vAfLocal.z-.025)-1.075);
    float pixel=max(.001,fwidth(turn));
    float wrap=step(1.58,abs(vAfLocal.x))*step(.98,abs(vAfLocal.z))
      *(1.-smoothstep(.041,.047+pixel,abs(turn-.357)))*(1.-smoothstep(.044,.126,pixel));
    float cord=cos(285.6*(turn-.357))*(1.-smoothstep(.003,.017,pixel));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.34,.172)*(1.+.27*cord+.39*pores),wrap);
    roughnessFactor=mix(roughnessFactor,.91,wrap);
  #endif
  #ifdef AF_VENDOR_SHADE
    // Inset ochre borders on the hanging linen. The undyed stalls
    // use madder instead. Filter the narrow pick and its broader mate.
    float fall=vAfDetail.z;
    float pixel=max(.001,fwidth(fall));
    vec2 line=abs(vec2(fall)-vec2(.63,.86));
    vec2 width=vec2(.087,.037);
    vec2 picks=(1.-smoothstep(max(vec2(0.),width-.5*pixel),width+.5*pixel,line))
      *min(vec2(1.),2.*width/pixel);
    vec3 trim=mix(vec3(.58,.367,.141),vec3(.245,.048,.029),smoothstep(.28,.47,diffuseColor.g));
    float band=clamp(.62*picks.x+.8*picks.y,0.,.82);
    diffuseColor.rgb=mix(diffuseColor.rgb,trim,band*(.91+.22*grain));
    // Threads follow the cut, including the turned fabric under the
    // rails. Suppress the weave before it aliases on the next stall.
    vec2 twine=vAfUV*vec2(1720.,1140.);
    vec2 visible=1.-smoothstep(vec2(.68),vec2(2.88),fwidth(twine));
    float weave=dot(sin(twine),visible);
    colorScale*=1.+.083*weave+.25*pores+.19*wash;
    float crease=sin(51.*vAfDetail.w+1.9*fall+wash);
    colorScale*=1.+.091*crease*fall-.14*smoothstep(.91,1.,fall);
    relief+=.0029*crease*fall;
    roughnessFactor+=.036*weave;
  #endif
  #ifdef AF_STORAGE_JAR
    // Ground the ring foot and shift the firing on each load. The relief
    // map already follows the wheel around the vessel, including its bore.
    float h=vAfLocal.y, fire=vAfDetail.z;
    float seat=1.-smoothstep(.012,.078,h+.014*grain);
    float toe=1.-smoothstep(.03,.20,h+.041*wash);
    float ash=(1.-smoothstep(.083,.24,h+.16*wash+.048*tone))*(1.-toe);
    float kiln=smoothstep(-.18,.20,wash+.21*tone+.29*(fire-.5));
    colorScale*=mix(vec3(.75,.63,.57),vec3(1.12,1.09,1.04),kiln);
    colorScale+=vec3(.09,.21,.34)*ash;
    #ifdef USE_BUMPMAP
      float wheel=texture2D(bumpMap,vBumpMapUv).r-.51;
      colorScale*=1.+.69*wheel+.24*pores;
    #endif
    // A short rake drawn through the applied coil. Follow the actual
    // raised band on both jar proportions. Restrict it to the wide belly
    // so the shared amphorae, pot handles and inner walls stay plain.
    float radius=length(vAfLocal.xz);
    float coil=vAfUV.y*.89-.55+.003*wash;
    float pixel=max(.001,fwidth(coil));
    float cord=(1.-smoothstep(max(.0,.013-.5*pixel),.013+.5*pixel,abs(coil)))
      *min(1.,.026/pixel)*smoothstep(.319,.332,radius)*(1.-smoothstep(.569,.592,h));
    float rake=vAfUV.x*339.292+142.*coil+fire*17.+wash;
    float marks=.5+.5*cos(rake);
    float comb=cord*marks*marks*(1.-smoothstep(.71,3.13,fwidth(rake)));
    colorScale*=vec3(1.)-vec3(.24,.35,.38)*cord-vec3(.44,.41,.38)*comb;
    relief-=.00092*comb;
    float lip=smoothstep(.755,.85,h);
    float worn=lip*smoothstep(.02,.26,-.86*tone-.51*wash);
    colorScale+=vec3(.15,.32,.52)*worn;
    colorScale*=1.-.42*seat-.26*toe;
    gloss+=.17*lip-.24*worn+.09*cord-.15*comb-.12*toe;
  #endif
  #ifdef AF_STREET_JAR
    // The open street jars share a foot and neck height. A negative
    // radial normal identifies the bore, independent of tilt or scale.
    float h=vAfLocal.y, fire=vAfDetail.z;
    float bore=(1.-smoothstep(-.042,.001,vAfDetail.w))*(1.-smoothstep(.66,.95,h));
    // The small horizontal closure at the bottom has no radial normal.
    bore=max(bore,(1.-smoothstep(.087,.132,length(vAfLocal.xz)))*smoothstep(.08,.13,h)*(1.-smoothstep(.24,.32,h)));
    float toe=1.-smoothstep(.015,.185,h+.052*grain);
    float seat=1.-smoothstep(.006,.069,h+.015*pores);
    float scorch=smoothstep(.19,.87,sin(14.*vAfLocal.x+5.*h+fire*17.)*
      cos(9.*vAfLocal.z-8.*h+fire*23.)-.51*grain);
    float phase=520.*h+fire*47.+1.7*wash;
    float rib=sin(phase),resolveRib=1.-smoothstep(.51,2.7,fwidth(phase));
    // Keep a pair of iron-rich slip lines on a few shoulders. Integrate
    // both marks over the pixel rather than letting them flicker at range.
    float level=h-.48-.12*fire+.009*wash;
    float line=abs(abs(level)-.031);
    float pixel=max(.001,fwidth(level));
    float stroke=(1.-smoothstep(max(.0,.012-.5*pixel),.012+.5*pixel,line))
      *min(1.,.024/pixel)*smoothstep(.52,.73,fire);
    // A chalky bloom climbs the porous outside of the foot. The clay
    // exposed on a chipped rim stays rough beside the rubbed burnish.
    float bloom=toe*(1.-seat)*smoothstep(-.081,.184,grain+.62*wash);
    float lip=smoothstep(.868,.913,h);
    float nick=lip*smoothstep(.067,.27,-pores-.63*tone-.4*wash);
    float reduced=smoothstep(-.12,.15,.71*wash+.42*tone+.16*scorch+.29*fire-.15);
    colorScale*=mix(vec3(1.14,1.12,1.07),vec3(.79,.66,.61),reduced);
    colorScale*=vec3(1.)-scorch*vec3(.19,.30,.36)-stroke*vec3(.62,.72,.74);
    colorScale+=vec3(.15,.25,.39)*bloom+vec3(.18,.37,.51)*nick;
    colorScale*=(1.-.33*toe-.29*seat)*(1.-.89*bore)*(1.+.064*rib*resolveRib);
    gloss+=.23*stroke+.12*lip-.18*nick-.14*toe;
    relief-=.00039*nick;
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
      opening*=mix(1.,.085,ivory);
      float fill=max(0.,dot(afRoom(N),vec3(-.61,.241,.755)))*mix(.11,.18,ivory);
      float eyeM=1.-smoothstep(0.,.055,vAfDetail.w);
      float aoE=mix(vAfDetail.w,mix(.74,.95,smoothstep(.25,.70,ivory)),eyeM);
      float visible=.13+.87*aoE;
      vec3 fillTint=mix(vec3(.86,.91,.98),vec3(1.0,.88,.66),max(ivory,eyeM));
      vec3 floorTint=mix(vec3(.085,.040,.014),vec3(.16,.115,.065),max(ivory,eyeM));
      totalEmissiveRadiance+=diffuseColor.rgb*visible*visible*daylight*
        (opening+fillTint*fill+floorTint*max(0.,-N.y));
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

  #ifdef AF_KERB
    // v is half the distance along each run in metres. Keep the
    // incision in register as the gutter winds around the hill.
    float gutter=max(0.,vAfDetail.w);
    // A low kerb on a slope would cut the level courses into long bars.
    float low=clamp(-vAfDetail.w,0.,1.);
    float along=2.*vAfUV.y;
    // Blocks of uneven length, their joints cut straight across.
    float run=along+.056*sin(along*1.87)+.17*sin(along*.81)+.010*wash;
    float wallSide=smoothstep(.42,.80,1.-abs(N.y))*(1.-gutter)*(1.-low);
    // Stagger tall vertical retaining faces (e.g. Peripatos analemmata behind the
    // Theatre of Dionysus) into weathered Attic limestone ashlar courses matching
    // the warm ochre Acropolis cliff, leaving horizontal road curbs untouched.
    float rowY=vAfWorld.y+.032*sin(along*.93)+.020*sin(vAfWorld.x*.61+vAfWorld.z*.47);
    float rowIdx=floor(rowY/.54);
    float courseW=max(.001,fwidth(rowY));
    float courseLossy=1.-smoothstep(.025,.20,courseW);
    float courseJ=afJoint(rowY,.54,.014,courseW)*wallSide*courseLossy;
    float stagger=mod(rowIdx,2.)*.575;
    float runStag=mix(run,run+stagger,wallSide);
    float width=max(.001,fwidth(runStag));
    // Between the blocks of a road's edge runs a narrow line of shade, no broad dark band.
    float joint=afJoint(runStag,1.15,mix(.012,.006,low),width)*(1.-.35*low);
    float lossy=1.-smoothstep(.06,.59,width);
    float chisel=afJoint(runStag,1.15,.033+.027*stain,width)*lossy*(1.-.85*low);
    float blockHash=fract(23.71*fract(.371*floor(runStag/1.15)+.53+.19*rowIdx*wallSide))-.5;
    float wallDetail=courseLossy*(.40+.60*detail);
    float strata=(sin(rowY*3.2+wash*2.1)*.45+sin(rowY*6.8-pores*1.6)*.18)*wallDetail;
    float trough=gutter*(1.-smoothstep(.14,.46,abs(vAfUV.x-.5)));
    float silt=trough*clamp(.70+.84*wash+.43*pores,.14,1.);
    vec3 blockVar=mix(vec3(.32,.41,.53)*lossy,vec3(.08,.08,.07)*wallDetail,wallSide);
    colorScale*=vec3(1.)+blockHash*blockVar-vec3(.27,.33,.41)*silt;
    vec3 cliffTint=vec3(1.19,1.03,.82)*(1.+.045*strata+.065*(wash-.5)*wallDetail-.03*pores*wallDetail);
    colorScale=mix(colorScale,colorScale*cliffTint,wallSide*.84);
    colorScale*=1.-mix(.58,.36,wallSide)*joint-.30*courseJ-.18*chisel;
    relief-=.006*chisel+.004*joint+.005*courseJ+.0018*strata*wallSide;
    // A kerb of the road: blocks split at the quarry and roughly squared, set
    // singly, so each lies a little askew, with corners knocked off by wheels.
    {
      float kerb=(1.-wallSide)*(1.-gutter)*lossy;
      float blockId=floor(runStag/1.15),end=fract(runStag/1.15)-.5;
      vec3 own=fract(sin(blockId*vec3(12.99,39.35,73.16)+vec3(.3,1.7,2.9))*437.585)-.5;
      float corner=fract(sin(dot(vec3(blockId,step(0.,end),step(.5,vAfUV.x)),vec3(12.99,78.23,37.7)))*437.585);
      vec2 off=vec2((.5-abs(end))*1.15,max(0.,min(vAfUV.x,1.-vAfUV.x)-.28)*.52);
      float chip=kerb*(1.-smoothstep(.0,.035,length(off)-.17*corner*corner-.05*pores));
      colorScale*=1.+kerb*(vec3(.16,.17,.19)*own.x+.30*pores*detail);
      colorScale*=1.-kerb*mix(.26,.07,low)*(1.-smoothstep(.0,.055+.05*stain,off.x));
      // A little road dust has settled in each joint and in the chipped corners.
      colorScale=mix(colorScale,vec3(.92,.78,.60),.5*kerb*low*(1.-smoothstep(.004,.022+.02*stain,off.x)));
      colorScale*=mix(vec3(1.),vec3(.80,.72,.61),chip*(1.-.6*low));
      relief+=kerb*detail*.0042*pores-.007*chip*(1.-.7*low);
      normal=normalize(normal+mat3(viewMatrix)*vec3(own.y,0.,own.z)*.26*kerb);
    }
    // The curb's top bevel ends at u=.34 and .66. Channel returns
    // start at u=0 and 1. Let drifts soften the foot of each face and
    // climb the lip in patches, sharing their position with the road.
    float sunk=.075*fract(sin(floor(runStag/1.15)*12.99)*437.585)*(1.-gutter)*(1.-wallSide);
    float rim=min(vAfUV.x,1.-vAfUV.x)-mix(.265+sunk,.0,gutter);
    float spill=afSand(vAfWorld.xz).z;
    float bank=(1.-smoothstep(-.081,.024+.105*spill,rim+.09*pores))*(.19+.77*spill);
    // On the upright side of a low kerb the dust lies along the foot only. As
    // level ground it shone out of the shade in long bars (B186).
    float upright=low*smoothstep(.42,.80,1.-abs(N.y));
    bank=mix(bank,.72*(1.-smoothstep(-.010,.008,min(vAfUV.x,1.-vAfUV.x)-.209-.011*spill+.006*pores)),upright);
    colorScale=mix(colorScale,vec3(.96,.796,.615)*(1.+.87*grain),bank);
    normal=normalize(mix(normal,mat3(viewMatrix)[1],bank*.80*(1.-.8*upright)));
    gloss-=.16*bank+.09*wallSide;
    water=clamp(water+afWet*trough*.71,0.,1.);
  #endif
  #ifdef AF_MARBLE
  {
    // Pentelic marble, a generation or two old: near white with a breath of
    // honey, fine crystals that catch the sun, and warm light in the hollows
    // where it has travelled through the stone. Dark marbles keep their hue.
    float reach=length(vViewPosition);
    float bright=afLuma(diffuseColor.rgb);
    float pale=smoothstep(.30,.52,bright);
    diffuseColor.rgb=mix(diffuseColor.rgb,min(vec3(.90),bright*vec3(1.20,1.115,.945)),.80*pale);
    colorScale=mix(colorScale,vec3(1.+.8*(afLuma(colorScale)-1.))+.55*(colorScale-afLuma(colorScale)),pale);
    colorScale*=1.+pale*cavity*vec3(.17,.06,-.03);
    vec3 grit=vAfLocal*560.;
    float px=max(fwidth(grit.x),max(fwidth(grit.y),fwidth(grit.z)));
    float close=(1.-smoothstep(.45,1.5,px))*(1.-smoothstep(3.,7.,reach));
    #ifdef AF_COURSES
      if(wall){
        // Each block came from its own bed in the quarry.
        vec2 id=floor(vec2(x/w,y/h))+floor(vAfWorld.xz*.021);
        float lot=fract(sin(dot(id,vec2(12.99,78.23)))*437.585)-.5;
        colorScale*=1.+pale*vec3(.075,.085,.105)*lot;
        // The last pass of the flat chisel, short level strokes.
        float comb=run.x*3.1+run.y*1256.+3.*lot;
        float seen=(1.-smoothstep(.9,2.6,fwidth(comb)))*side*close;
        float stroke=sin(comb)*smoothstep(-.05,.12,wash+.5*lot);
        relief+=seen*.000055*stroke;
        colorScale*=1.+.012*seen*stroke;
      }
    #endif
    if(close>.01){
      vec3 cell=floor(grit),within=fract(grit)-.5;
      float h1=fract(sin(dot(cell,vec3(12.989,78.233,37.719)))*4375.85);
      // A crystal is a round speck, seen only from close by, and shines rather than pales.
      float speck=1.-smoothstep(.12,.46,length(within));
      float glint=smoothstep(.955,1.,h1)*close*speck*(1.-smoothstep(.6,1.3,reach));
      colorScale*=1.+close*.022*(h1-.5)*speck;
      gloss+=.12*glint;
    }
  }
  #endif
  ${roomLayer}
  #ifdef AF_ROOM_RAIN
    // The opening is measured from each house's own eaves, including
    // the extended three-sided courtyard of Nikias.
    float cover=max(abs(vAfDetail.z),abs(vAfDetail.w));
    water*=1.-smoothstep(.231,.263,cover);
  #endif
  // Water collects on broad upward-facing patches before the verticals.
  float film=clamp(water*(.93-.51*wash+.28*cavity),0.,1.);
  roughnessFactor=clamp(roughnessFactor-.15*grain-gloss,.12,.98);
  roughnessFactor=mix(roughnessFactor,.155+.091*afGrain.w,film);
  if(afStyle==9)roughnessFactor=max(roughnessFactor,mix(.78,.24,film)); // planed boards never glitter when dry
  diffuseColor.rgb*=max(colorScale,vec3(.08))*(1.-film*.37*afGrain.w);
  #ifdef AF_FORT
    vec2 slope=vec2(dFdx(relief),dFdy(relief))-jointSlope;
    normal=afSlope(normal,slope*(1.-.55*film)*detail,.45);
  #elif defined(AF_FIELDSTONE) || defined(AF_RETAINING) || defined(AF_CHEEK)
    vec2 slope=vec2(dFdx(relief),dFdy(relief))+masonrySlope;
    #ifdef AF_SCAN
      slope+=scan;
    #endif
    float facing=abs(dot(nonPerturbedNormal,normalize(vViewPosition)));
    #ifdef AF_CHEEK
      // In a grazing view of a return the opposing sides of a groove
      // occupy the same pixel. Resolve its colour but average its normals.
      float obliqueView=side*(1.-smoothstep(.24,.62,facing));
      slope*=1.-.96*obliqueView;
    #endif
    normal=afSlope(normal,slope*(1.-.55*film)*detail,.13+.22*smoothstep(.08,.44,facing));
  #elif defined(AF_SCAN)
    vec2 slope=vec2(dFdx(relief),dFdy(relief))+scan;
    // The grain of a board is a few tenths of a millimetre deep. Any steeper and a low
    // sun turns every fibre into a white fleck.
    if(afStyle==9){
      float graze=1.;
      // On a face the sun only just misses or strokes, the fibres shade one another: no grain stands out into its light.
      #if NUM_DIR_LIGHTS > 0
        graze=.12+.88*smoothstep(.06,.38,abs(dot(nonPerturbedNormal,directionalLights[0].direction)));
      #endif
      normal=afSlope(normal,slope*(.34-.17*film)*detail*graze,.17*graze);
    }
    else normal=afSlope(normal,slope*(1.-.55*film)*detail,.49);
  #elif defined(AF_STREET_JAR) || defined(AF_SLIP)
    vec2 slope=vec2(dFdx(relief),dFdy(relief))+.000084*resolveRib*vec2(dFdx(rib),dFdy(rib));
    normal=afSlope(normal,slope*(1.-.55*film)*detail,.19);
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
  #ifdef AF_SILVER
    // Olive leaves are downy white beneath, so the crown flashes in a breeze.
    diffuseColor.rgb=gl_FrontFacing?diffuseColor.rgb:mix(diffuseColor.rgb*1.3,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.42,1.48,1.38),.5);
  #else
    diffuseColor.rgb*=gl_FrontFacing?vec3(1.):vec3(1.04,1.06,1.10);
  #endif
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
    #ifdef AF_EYE
      float n=floor(vAfBay.z+.5);
      vec2 uvw=vAfBay.xy;
    #else
      float n=floor(vAfUV.x*.5);
      vec2 uvw=vec2(vAfUV.x-n*2.,vAfUV.y);
    #endif
    float edge=min(min(uvw.x,uvw.y),min(1.-uvw.x,1.-uvw.y));
    float phase=fract(n*.618034);
    float glow=afNight*smoothstep(.62,.68,phase);
    float trim=(.24+.76*smoothstep(0.,.16,edge))*(1.-.43*smoothstep(.7,.99,uvw.y));
    vec3 daylight=vec3(.039,.024,.013);
    // By day a room lit by one small window is the darkest thing in the front: it
    // falls off to warm shade within a stride, and the reveal keeps the light of the lane.
    vec3 dusk=vec3(.50,.47,.43);
    vec3 lamplight=vec3(.89,.336,.085)*(.95+.05*sin(6.*t+40.*phase));
    // Windows carry a phase in the high part of U. Leave the door
    // backing and distant silhouettes simple. Compute derivatives before
    // the size test so even a sub-pixel edge has a well-defined footprint.
    vec2 chartX=dFdx(uvw),chartY=dFdy(uvw);
    vec2 footprint=abs(chartX)+abs(chartY);
    float pixel=max(footprint.x,footprint.y);
    #ifdef AF_EYE
      vec3 eyeRay=vAfEye;
    #else
      vec3 eyeRay=vAfWorld+afOrigin-cameraPosition;
    #endif
    vec3 wallX=dFdx(eyeRay),wallY=dFdy(eyeRay);
    vec3 plane=cross(wallX,wallY);
    if(n>0. && pixel<.2){
      vec3 N=plane*inversesqrt(max(1.e-20,dot(plane,plane)));
      vec2 slope=vec2(dot(eyeRay.xz,vec2(N.z,-N.x)),eyeRay.y)
        /max(.001,max(.09*length(eyeRay),-dot(eyeRay,N)));
      // Recover metres per window from the two triangles. The same
      // physical reveal casts a narrower band in a wide serving hatch.
      float area=abs(chartX.x*chartY.y-chartX.y*chartY.x);
      vec2 span=vec2(length(wallX*chartY.y-wallY*chartX.y),
                     length(wallY*chartX.x-wallX*chartY.x));
      slope*=clamp(area/max(span,vec2(1.e-12)),vec2(.48),vec2(2.));
      // Intersect the viewing ray with the first side of the opening.
      // Plaster, the wooden seat and the inner edge recede independently.
      vec2 mouth=uvw-.5;
      // The mudbrick wall is a forearm thick and limed round the opening.
      vec2 side=(.5-sign(slope)*mouth)/max(abs(slope),vec2(.0001));
      float depth=clamp(min(side.x,side.y),0.,.26);
      vec2 reveal=mouth+slope*.26;
      vec2 hit=mouth+slope*depth;
      float extent=max(abs(reveal.x),abs(reveal.y));
      float aperture=1.-smoothstep(.485-pixel,.505+pixel,extent);
      float detail=1.-smoothstep(.05,.2,pixel);
      float nearDetail=1.-smoothstep(.014,.055,pixel);
      float lip=smoothstep(.215-pixel,.227+pixel,depth);
      vec3 jamb=mix(vec3(.205,.186,.156),vec3(.075,.043,.022),lip);
      jamb*=(1.-.62*smoothstep(.0,.26,depth))*(side.x<side.y?1.:hit.y<0.?1.25:.55)*(1.-.5*smoothstep(.1,.5,hit.y));
      // A plain room: limed walls over a painted dado, an earth floor, joists.
      vec2 wide=vec2(1.7+.9*fract(n*.713),slope.y<0.?2.15:1.02);
      vec2 reachTo=(wide-sign(slope)*mouth)/max(abs(slope),vec2(.0001));
      float back=2.7+1.6*fract(n*.2741),far=min(back,min(reachTo.x,reachTo.y));
      vec2 rear=mouth+slope*far;
      bool onBack=far>=back,onFloor=!onBack&&reachTo.y<reachTo.x&&slope.y<0.;
      float overhead=smoothstep(.28,.75,rear.y);
      float floorLight=1.-smoothstep(-.94,-.33,rear.y);
      float sideLight=1.-smoothstep(.62,1.15,abs(rear.x));
      float joists=smoothstep(.52,.95,sin(10.*rear.x+phase*6.28))*overhead;
      vec3 dado=fract(n*.419)<.5?vec3(.17,.045,.027):vec3(.20,.125,.045);
      float along=onBack?rear.x:far;
      vec3 surface=onFloor?vec3(.150,.105,.066):mix(dado,vec3(.235,.212,.172),smoothstep(-.52-2.*pixel,-.50+2.*pixel,rear.y));
      if(!onFloor){
        // Jars against the wall and a shelf with a few cups.
        float jar=0.;
        for(int i=0;i<3;i++){
          float at=(fract(n*(.17+.23*float(i)))-.5)*2.6+(onBack?0.:2.);
          vec2 q=vec2(along-at,(rear.y+1.42)*.78);
          float neck=1.-smoothstep(.075,.085+pixel,abs(q.x)+step(.62,q.y)*9.+step(q.y,0.)*9.);
          jar=max(jar,max(1.-smoothstep(.27,.29+pixel,length(q*vec2(1.,.72))),neck));
        }
        surface=mix(surface,vec3(.135,.062,.032),jar*step(rear.y,-.72));
        float shelf=(1.-smoothstep(.018,.026+pixel,abs(rear.y-.16)))*step(abs(along-.3),.85);
        float cup=(1.-smoothstep(.075,.09+pixel,length(vec2(fract(along*3.1)-.5,(rear.y-.265)*2.2)*vec2(.4,.45))))*step(abs(along-.3),.75)*step(.35,fract(n*.83+floor(along*3.1)*.37));
        surface=mix(surface,vec3(.052,.034,.022),max(shelf,cup));
      }
      vec3 room=surface*(.62+.5*fract(n*.307))*exp(-.17*far)
        *(.80+.20*sideLight+.30*floorLight-.46*overhead-.18*joists);
      float drape=0.;
      if(nearDetail>0.){
        float along=side.x<side.y?hit.y:hit.x;
        float fleck=afPores(vec2(depth,along)*43.+phase*12.);
        float seat=1.-smoothstep(.004,.009+pixel,abs(depth-.145));
        jamb*=1.+nearDetail*(.37*fleck+.34*seat);
        // Flax on a rod under the lintel, a hand inside the jamb: gathered tight at
        // the rings, opening into fewer and broader folds, with a turned hem.
        // Some panels are drawn to one side, some nearly close the opening.
        vec2 cloth=mouth+slope*(.27+.05*phase);
        cloth.x*=phase<.5?-1.:1.;
        float tie=fract(n*.79671),lengthBias=fract(n*.19382);
        float aa=max(.003,pixel*1.26);
        float fall=clamp((.43-cloth.y)/.8,0.,1.);
        float width=mix(-.40,.24,fract(n*.436));
        float drawn=width+.05*(1.-fall)*(1.-fall)+.012*sin(5.*fall+6.28*tie);
        float run=(cloth.x-drawn)*(1.+.13*fall);
        float uneven=run+.021*sin(run*13.+6.28*phase)+.009*sin(run*37.+9.*tie);
        float gathers=.5+.5*sin(uneven*132.);
        float broad=.5+.5*sin(uneven*41.+1.7*tie+.5*sin(fall*3.));
        broad=mix(broad,broad*broad*(3.-2.*broad),.6);
        float open=smoothstep(.02,.45,fall);
        float fold=mix(gathers,broad,open);
        fold=mix(fold,.5,smoothstep(.012,.045,pixel));
        float hem=cloth.y+.36+.09*lengthBias+.007*sin(uneven*41.+1.7*tie);
        float top=.43-.006*gathers;
        float linen=smoothstep(-aa,aa,run+.008*(fold-.5))*smoothstep(-aa,aa,hem)*smoothstep(-aa,aa,top-cloth.y);
        float seam=1.-smoothstep(.003,.004+aa,abs(hem-.040));
        vec3 flax=mix(vec3(.150,.124,.088),vec3(.082,.098,.098),step(.72,fract(n*.351)));
        // Daylight falls through the opening on the cloth, a little comes through from behind.
        flax*=(.50+.62*fold)*(1.-.22*seam)*mix(.62,1.,smoothstep(0.,.22,fall))*(1.-.16*smoothstep(.7,1.,fall));
        float rod=1.-smoothstep(.011,.012+aa,abs(cloth.y-.446));
        float ring=(1.-smoothstep(.007,.008+aa,abs(fract(run*9.)-.5)/9.))*(1.-smoothstep(.020,.021+aa,abs(cloth.y-.440)))*step(.02,run);
        room=mix(room,vec3(.066,.040,.022)*(1.15-28.*abs(cloth.y-.451)),rod*nearDetail);
        room=mix(room,flax,linen*nearDetail);
        drape=max(linen,rod)*nearDetail;
        room=mix(room,vec3(.110,.080,.046),ring*nearDetail);
        lamplight*=1.-.67*linen*nearDetail;
      }
      daylight=mix(daylight,mix(jamb,room,aperture),detail);
      vec3 deep=vec3(.40,.35,.29)*exp(-.40*far);
      deep=mix(deep,vec3(.36,.34,.31),drape);
      dusk=mix(dusk,mix(vec3(.40)*(1.-.62*smoothstep(.02,.22,depth)),deep,aperture),detail);
      trim=mix(trim,.72+.28*smoothstep(0.,.05,edge),detail);
      lamplight*=mix(1.,(.18+.82*aperture)*(1.-.57*overhead-.24*joists),detail);
    }
    diffuseColor.rgb=mix(daylight*dusk*(1.-.94*afNight),lamplight*(.25+4.6*dot(daylight,vec3(.3,.6,.1))),glow)*trim;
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

const pores = /* glsl */ `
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
`;
const sandBanks = /* glsl */ `
vec3 afSand(vec2 p){
  // Both the stone and earth draws must see exactly the same sand.
  // Ease out the small ripples before they shimmer along a distant kerb.
  float fine=1.-smoothstep(11.,39.,length(vViewPosition));
  float drift=afPores(p*.62+vec2(7.,2.));
  float dust=afPores(p*2.5+vec2(17.,1.))*(.3+.7*fine);
  float lip=afPores(mat2(5.2,-3.1,3.1,5.2)*p+vec2(dust,drift));
  return vec3(drift,dust,smoothstep(-.22,.22,.92*drift+.71*dust+.48*lip*fine));
}
`;

// Band-limited texture for foliage, ceramics and compacted street surfaces.
const fineGrain = /* glsl */ `
${gradient}
${pores}
vec2 afDelta(float h){return vec2(dFdx(h),dFdy(h));}
vec2 afOblique(vec3 p){return vec2(p.x+.61*p.y+.23*p.z,p.z-.47*p.y-.31*p.x);}
float afResolve(float phase){return 1.-smoothstep(.6,3.1,fwidth(phase));}
`;

// On the abandoned terrace the coarse gravel is already photographed.
// Drifts of lighter fines cross the two different mesh charts. Use the
// same world coordinates on the horizontal bed and on the sloping lips.
const precinctFill = /* glsl */ `
  vec2 p=vAfWorld.xz;
  float wash=afPores(p*.24+vec2(3.,19.));
  float flow=afPores(p*.83+vec2(wash,.38*wash));
  vec2 q=mat2(.88,.47,-.47,.88)*p;
  float drift=afPores(q*vec2(.91,3.8)+vec2(0.,1.7*flow));
  float coarse=afPores(p*5.7+vec2(.26*drift,.58*flow));
  float fleck=afPores(p*18.2);
  float resolve=1.-smoothstep(.014,.046,length(fwidth(p)));
  float bed=.56*wash+.47*flow+.28*drift+.14*coarse;
  float dust=smoothstep(.015,.36,bed+.16*fleck*resolve);
  float wet=clamp(afWet*(.88-.82*bed-.35*dust),0.,1.);
  vec3 soil=mix(vec3(.73,.63,.53),vec3(1.19,1.16,1.09),smoothstep(-.47,.19,bed));
  soil=mix(soil,vec3(1.34,1.33,1.26),dust);
  diffuseColor.rgb*=soil*(1.+.18*coarse+.19*fleck*resolve)*(1.-.43*wet);
  roughnessFactor=mix(clamp(roughnessFactor+.09*dust,.64,.99),.48,wet);
  // Keep the pixel footprint outside the derivative of the height field.
  float lift=.024*bed+.005*coarse;
  normal=afSlope(normal,afDelta(lift)+.0032*resolve*afDelta(fleck),.28);
`;

// Compacted earth and mineral fines. The ENU projection continues over
// intersections. Only road ribbons with an actual cart route have ruts.
const street = /* glsl */ `
  vec2 p=vAfWorld.xz;
  float wash=afPores(p*.15);
  vec3 bank=afSand(p);
  float drift=bank.x,dust=bank.y,spill=bank.z;
  float stones=afPores(p*1.61+vec2(12.7,4.1));
  // Bend the two cuts of gravel independently over broad pockets. Their
  // shared world coordinates keep the surface continuous over junctions.
  vec2 gritUV=mat2(.321,.143,-.143,.321)*p+vec2(.103*drift,.22*wash);
  vec3 fines=texture2D(afPlate,p*afGrain.x+vec2(.18*wash,-.16*drift)).rgb;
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
  #ifdef AF_ORCHESTRA
    // Foot traffic cuts an interrupted arc around the chorus and
    // funnels through the stage door. No painted circle or hard border.
    vec2 stagePoint=vAfLocal.xz;
    vec2 dance=stagePoint-vec2(-.25,3.67);
    float distanceFromCentre=length(dance*vec2(.93,1.05));
    float turn=distanceFromCentre-5.14+.37*drift+.69*wash+.107*dust;
    float door=abs(stagePoint.x-.47*drift-.69*wash);
    float crossing=1.-smoothstep(.65,2.44,door);
    float chorus=(1.-smoothstep(.18,1.44,abs(turn)))*clamp(.74+.52*drift-.46*wash,.25,1.);
    float gate=smoothstep(3.5,14.5,stagePoint.y)*crossing;
    path=max(chorus,gate);
    margin=smoothstep(7.,10.2,distanceFromCentre)*(1.-gate);
  #endif
  #ifdef AF_GRAVEL
    // Plazas and terraces have no cart track attribute. Their y UV is
    // distance in tens of metres, so only x defines a ribbon boundary.
    float rut=0.,polish=0.;
    #ifdef AF_PROMENADE
      float rim=min(vAfUV.x,1.-vAfUV.x);
      diffuseColor.a*=smoothstep(.006,.126,rim+.051*drift+.022*dust);
    #endif
  #else
  // Fresh sand fills old wheel tracks. Only the surviving segments
  // retain a rubbed core and the two dark lips of the impression.
  float d=abs(abs(vAfDetail.x+.19*drift+.041*dust)-${HALF_TRACK});
  float exposed=clamp(1.-.82*spill+.46*stones,.09,1.);
  float rut=(1.-smoothstep(.046,.223+.09*dust,d))*(.94+.32*drift)*exposed;
  float polish=(1.-smoothstep(.018,.078,d))*exposed;
  #endif
  float wear=clamp(.78*path+.58*rut+.33*polish,0.,1.);
  // Windrows gather at the margins and break around compacted hollows.
  // Use metre-space frequencies so the gravel carries over junctions.
  float fan=smoothstep(.03,.36,stones+.42*drift+.23*margin-.18*wear+.116*chipped);
  float loose=clamp(.50+.24*margin+.46*dust-.22*wear+.46*fan,.24,.96);
  // Pale compacted fines cross rust-coloured hollows. Connect the sandy
  // spill at a kerb to the underlying soil with broken, scalloped edges.
  float sand=clamp(fines.g/.30-1.,-.68,1.15);
  float hollow=smoothstep(.03,.4,.41*drift-.64*wash+.59*stones+.49*dust-.19*sand);
  float deposit=smoothstep(.14,.53,.33*wash+.57*spill-.49*stones+.19*margin+.14*sand);
  vec3 clay=mix(vec3(.294,.169,.079),vec3(.46,.311,.184),.5+wash);
  clay*=1.+.13*drift+.086*dust+afGrain.y*sand*(1.34-.33*wear);
  clay*=max(.18,1.+(.57*chipped-.51*cavity)*loose-.051*path-.228*rut);
  clay*=1.+.107*stones-.123*fan;
  clay*=vec3(1.)-vec3(.20,.29,.38)*hollow+vec3(.15,.22,.29)*deposit;
  clay*=1.-.11*margin*(.55+.45*fan)-.077*polish;
  clay=mix(clay,vec3(.48,.409,.321),pebble*loose*.62);
  float wet=clamp(afWet*(.72+.25*path+.46*rut+.31*cavity-.42*dust+.21*hollow),0.,1.);
  diffuseColor.rgb=clay*(1.-.39*wet);
  roughnessFactor=mix(.934+.10*grit-.112*wear-.059*polish,.51-.24*rut,wet);
  float height=afGrain.z*.62*sand+.008*dust-.0095*rut-.0036*polish
              +.004*spill-.016*hollow+.003*fan;
  #ifdef AF_SCAN
    vec2 scan=afScan(gritUV)*(.47+.62*loose)*(1.-.43*polish);
    height+=.0016*loose*(pebble-.94*cavity);
  #else
    vec2 scan=vec2(0.);
    height+=afGrain.z*loose*(.8*chipped-.91*cavity)
              +.0032*loose*(.46*pebble+.63*chipped-.84*cavity);
  #endif
  #ifndef AF_SHOULDER
  ${impressions}
  #endif
  #ifdef AF_ORCHESTRA
    float spoil=(1.-smoothstep(.07,.62,abs(turn-1.12+.12*stones)))
      *smoothstep(-.26,.19,.57*drift+.46*stones-.65*wash);
    diffuseColor.rgb*=vColor.rgb*(1.-.37*path+.26*spoil-.09*margin);
    height+=.012*spoil-.019*path;
    roughnessFactor=mix(roughnessFactor,.70-.23*wet,.45*path);
  #endif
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
    scan*=1.-exposure;
  #endif
  #ifdef AF_WORKSHOP
    float powder=vAfDetail.y;
    float repaired=smoothstep(.19,.84,powder+.35*drift+.29*dust+.20*sand-.36*fan)*smoothstep(.005,.18,powder);
    vec3 dusting=vec3(.55,.46,.332)*(1.+.37*sand+.13*dust+.41*pebble-.32*cavity-.24*rut);
    diffuseColor.rgb=mix(diffuseColor.rgb,dusting*(1.-.43*wet),repaired);
    roughnessFactor=mix(roughnessFactor,.88-.16*wear-.38*wet,repaired);
    height=height*(1.-.32*repaired*wear)+.0016*pebble*repaired;
    scan*=1.-.51*repaired;
  #endif
  #ifdef AF_BEDROCK
    // Koile. The mesh supplies both the cut and its shaded lip. Drifts
    // of grit interrupt the polished rock, settling in the deeper cuts.
    float bed=vAfDetail.y;
    float groove=vAfDetail.z;
    float rock=smoothstep(.33,.91,bed+.39*drift+.21*dust+.17*sand-.17*groove)
              *smoothstep(.015,.28,bed);
    vec3 tone=vec3(.423,.337,.246)*(1.+.26*wash+.16*dust+.28*sand+.08*chipped-.09*cavity);
    diffuseColor.rgb=mix(diffuseColor.rgb,tone*(1.-wet*(.32+.14*groove)),rock);
    roughnessFactor=mix(roughnessFactor,.84-.18*groove-.31*wet,rock);
    height*=1.-.38*rock;
    scan*=1.-.52*rock;
  #endif
  #if !defined(AF_GRAVEL) && !defined(AF_BEDROCK)
    // Windblown soil laps onto the ribbon past the last curb. Match
    // the hillside's rotated soil sample at the physical edge, even when
    // the underlying UV is for marble dust or a turning apron.
    float across=abs(vAfUV.x*2.-1.);
    float lipDistance=across+.14*stones+.22*dust+.072*drift;
    float lapping=smoothstep(.58,.88,lipDistance);
    lapping=max(lapping,smoothstep(.74,.92,across));
    vec3 bankSoil=texture2D(afPlate,mat2(.24,-.19,.19,.24)*p).rgb;
    float bankFine=clamp(bankSoil.g/.30-1.,-.69,1.);
    vec3 spread=mix(vec3(.337,.246,.155),vec3(.47,.354,.246),.48+.63*wash);
    spread*=1.+.68*bankFine+.105*dust+.16*stones-.26*wet;
    diffuseColor.rgb=mix(diffuseColor.rgb,spread,.84*lapping);
    height=mix(height,.0045*bankFine+.008*stones,.78*lapping);
    scan*=1.-.53*lapping;
    // The skirt at 6% lies outside the travel surface. Let individual
    // grains interrupt the outer few centimetres, never a walking line.
    float fringe=afPores(p*6.6);
    #ifdef AF_FIELD_TRACK
    // The two unkerbed approaches to Piraeus meet fields of different
    // colour, growth and moisture. Reveal the actual soil beneath the
    // loose gravel instead of approximating the ground with a fixed tint.
    // Keep a worn centre through both gates and all along the cart road.
    float field=smoothstep(952.,1190.,-p.x);
    float reach=1.-smoothstep(15.,49.,length(vViewPosition));
    float erosion=.21*wash+.19*drift+.132*stones+.064*dust+
      .048*fringe*reach-.052*bankFine-.078*pebble;
    float limit=clamp(across+erosion,.0,1.);
    float rolled=smoothstep(.47,.85,across);
    float cover=mix(smoothstep(.41,.91,limit),1.,smoothstep(.74,.88,across));
    cover*=field*rolled;
    float gravel=smoothstep(.39,.82,across)*field;
    vec3 exposedSoil=mix(vec3(.234,.173,.095),vec3(.143,.143,.071),
      smoothstep(-.21,.31,drift+.62*stones-.3*wash));
    exposedSoil*=max(.33,1.+.56*bankFine+.35*chipped-.24*cavity-.37*wet);
    diffuseColor.rgb=mix(diffuseColor.rgb,exposedSoil,gravel*(.76-.47*pebble));
    diffuseColor.a*=1.-cover;
    #endif
    if(across>.885&&across+.075*fringe+.036*stones+.021*bankFine>.94)discard;
  #endif
  #ifdef AF_SHOULDER
    // The UV across a shoulder runs from the road *out* on both banks.
    // The cover thins to nothing at both ends, even for the darkest
    // patches, so a translucent ribbon never cuts a line through the soil.
    float outward=clamp(vAfUV.x,0.,1.);
    float fray=outward*(1.-outward)*(.52*dust+.46*drift+.27*stones);
    float spread=outward+fray;
    float apron=smoothstep(.008,.235,spread)*(1.-smoothstep(.32,.99,spread));
    float scrub=smoothstep(.30,.83,outward)*smoothstep(.04,.38,stones+.46*wash);
    vec3 shoulder=mix(vec3(.257,.167,.094),vec3(.483,.389,.286),.5+wash);
    shoulder=mix(shoulder,vec3(.152,.147,.052),scrub*.73);
    shoulder*=1.+.52*sand+.39*chipped-.38*cavity+.24*dust;
    diffuseColor.rgb=max(vec3(.035),shoulder)*(1.-.43*wet);
    diffuseColor.a*=apron*clamp(.78+.29*stones+.17*chipped,.39,.96);
  #endif
  normal=afSlope(normal,afDelta(height)*(1.-.4*wet)+scan*(1.-.51*wet),.43);
  #ifdef AF_FIELD_TRACK
    if(diffuseColor.a<.005)discard;
  #endif
`;

const hydria = /* glsl */ `
  // r185 samples the sRGB image in map_fragment. Reuse that linear value
  // before tint and occlusion, preserving the borders of the reserved clay.
  float clay=smoothstep(.08,.58,sampledDiffuseColor.r);
  vec2 coord=afOblique(vAfLocal);
  float chip=afPores(coord*450.);
  float firing=afPores(coord*28.);
  float h=vAfLocal.y;
  float ring=h*690.+afPores(coord*56.)*1.4;
  float thrown=sin(ring);
  float fine=1.-smoothstep(.19,.77,length(fwidth(coord))*450.);
  // Keep the original painted grain. Light reaches the rounded toe
  // and outer lip, but falls away under the ring foot and in the throat.
  float seat=1.-smoothstep(.001,.016,h);
  float throat=(1.-smoothstep(.039,.052,length(vAfLocal.xz)))*
    (1.-smoothstep(.384,.425,h))*smoothstep(.23,.29,h);
  float rim=smoothstep(.404,.423,h);
  float scuff=(rim+.62*seat)*smoothstep(.21,.47,chip+.36*firing)*fine;
  // The museum photograph already contains studio light on the black
  // slip. Suppress the neutral reflection inside the painting, keeping
  // the burnished handles, throat and foot on the original response.
  float panel=smoothstep(.116,.155,h)*(1.-smoothstep(.313,.355,h))*smoothstep(.01,.092,vAfLocal.z);
  afPanelReflectance=mix(.04,.019,panel);
  float studio=smoothstep(.013,.078,min(sampledDiffuseColor.g,sampledDiffuseColor.b))*(1.-clay);
  diffuseColor.rgb*=1.-.56*studio*panel;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.92,.792,.70)-panel*vec3(.16,.186,.18),clay)*(1.+firing*.18);
  diffuseColor.rgb+=vec3(.061,.024,.01)*scuff*(1.-clay);
  diffuseColor.rgb*=(1.-.44*seat)*(1.-.78*throat);
  roughnessFactor=clamp(.456+.179*clay+.098*firing+.079*chip*fine+.136*scuff+.089*seat
    +panel*(.128-.046*clay),.39,.81);
  vec2 bump=afDelta(chip)*fine+afDelta(thrown)*.33*afResolve(ring);
  normal=afSlope(normal,bump*.000094,.128);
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

// Insert after the directional shadow query so trees, awnings and clouds
// all occlude the transmitted sunlight. Leave other Three lights untouched.
function directionalLightChunk(transmission){
  const light=ShaderChunk.lights_fragment_begin;
  const start=light.indexOf('getDirectionalLightInfo(');
  const end=light.indexOf('RE_Direct(',start);
  if(start<0||end<0)throw Error('Missing Three directional light hook');
  return light.slice(0,end)+transmission+light.slice(end);
}

// A leaf card is thin, has two faces and is seldom square to the sun. The
// usual offset along its normal can push the lookup behind the card, which
// then shades itself in stripes. Step toward the sun instead. The depth row
// of the shadow matrix points straight away from it.
export function cardShadows(){
  const chunk=ShaderChunk.shadowmap_vertex;
  const along='shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias';
  if(!chunk.includes(along))throw Error('Missing Three shadow offset');
  return chunk.replace(along,'-normalize( vec3( directionalShadowMatrix[ i ][ 0 ].z, directionalShadowMatrix[ i ][ 1 ].z, directionalShadowMatrix[ i ][ 2 ].z ) ) * .055');
}

const petalTransmission=/* glsl */`
    directLight.color*=1.-.78*vAfBlade.w;
    reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*RECIPROCAL_PI*
      max(0.,-dot(geometryNormal,directLight.direction))*vAfBlade.z;
    directLight.color*=1.-vAfBlade.z;
    `;

// A pitted surface can have sun-facing microfacets on an otherwise
// backlit wall. The body of the wall occludes those facets. Near grazing
// incidence limit the extra light to twice the projected face irradiance.
const fortHorizon=/* glsl */`
  {
    float afFaceSun=max(0.,dot(nonPerturbedNormal,directLight.direction));
    float afPitSun=max(.0001,dot(geometryNormal,directLight.direction));
    directLight.color*=min(1.,2.*afFaceSun/afPitSun);
  }
`;

// Only the outer, backlit parts of the crown light up when facing the
// sun. The per-vertex canopy exposure also attenuates the shaded interior.
const leafTransmission=/* glsl */`
  {
    float afToward=saturate(-dot(geometryViewDir,directLight.direction));
    afToward*=afToward;
    float afBack=saturate(.23-.95*dot(geometryNormal,directLight.direction));
    float afThin=saturate(vAfDetail.x)*(.09+.56*afToward*afToward)*afBack*(1.-.18*afWet);
    reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*RECIPROCAL_PI*
      vec3(1.08,1.,.64)*afThin;
    // Sun on the far side of the blade reaches the eye through it, without
    // gloss and yellower. The leathery olive lets little of it pass.
    vec3 afBlade=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
    if(dot(afBlade,geometryViewDir)<0.)afBlade=-afBlade;
    float afThrough=smoothstep(.10,-.24,dot(afBlade,directLight.direction));
    #ifdef AF_SILVER
      directLight.color*=mix(vec3(1.),vec3(.50,.53,.42),afThrough);
    #else
      directLight.color*=mix(vec3(1.),vec3(.86,1.,.34),afThrough);
    #endif
  }
`;

// Linen stretched against the sun glows on the side that faces away from it.
// The cloth itself is what shades that side, so read the sun before its shadow.
const linenTransmission=/* glsl */`
    reflectedLight.directDiffuse+=directionalLight.color*material.diffuseColor*RECIPROCAL_PI*
      vec3(.44,.39,.29)*max(0.,-dot(geometryNormal,directLight.direction));
`;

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
function styleFor(kind,wear) {
  if(basicStyles[kind])return basicStyles[kind];
  return ({socle:13,mudbrick:14,gate:15,terracotta:16,verge:5,riverbank:6,court:10,loam:11,gilt:12,iron:17})[wear]??({pigment:1,plaster:2,bronze:3,ivory:4,roof:7,road:8,wood:9})[kind]??0;
}

const flowerMotion=`
  float breeze=sin(afTime*1.3+uv.x)*.42+sin(afTime*2.2)*.58;
  transformed+=vec3(.42,.12,1.)*(breeze*uv.y);`;
const movements={
  plume:`
    float afBend=pow(clamp(color.r,0.,1.),1.35);
    transformed.xz+=afBend*vec2(1.25*sin(afTime*.48+3.6*color.r+6.28*color.g),
      .95*cos(afTime*.41+3.2*color.r-5.1*color.g));`,
  // vendorShade uses the linenRoof chart. Only the turned hems extend
  // beyond the four rail centres. The canopy itself stays on its pegs.
  vendorShade:`
    bool afSide=abs(position.x)>1.6501;
    bool afHem=afSide||abs(position.z-.025)>1.0751;
    float afT=afSide?uv.y:uv.x;
    float afFold=afSide?min(uv.x,1.-uv.x)/.11:min(uv.y,1.-uv.y)/.21;
    float afFall=afHem?clamp(afFold,0.,1.):0.;
    float afPhase=dot(instanceMatrix[3].xz,vec2(.27,.42));
    float afBreeze=sin(afTime*1.91+afPhase+position.x*1.6+position.z);
    float afDrape=sin(afT*(afSide?15.708:25.133));
    float afPull=afFall*afFall*sin(afT*3.14159);
    transformed.y-=afPull*(.079*afDrape*afDrape+.013*afBreeze);
    transformed.xz+=afPull*afBreeze*vec2(.018,.026);
    float afSpan=sin(uv.x*3.14159)*sin(uv.y*3.14159);
    if(!afHem)transformed.y+=.048*afBreeze*smoothstep(.12,1.,afSpan);`,
  // The pitched cloths of every size carry their own hem chart (selvage).
  // Rails and corners stay put; the belly lifts and the hem swings below the rail.
  // A single stall takes its phase from its bearing, which the moving
  // origin of the world leaves alone.
  potterShade:`
    #ifdef USE_INSTANCING
      float afPhase=dot(instanceMatrix[3].xz,vec2(.27,.42));
    #else
      float afPhase=dot(modelMatrix[0].xz,vec2(3.1,5.3));
    #endif
    float afBreeze=sin(afTime*1.91+afPhase+position.x*1.6+position.z);
    float afFree=max(0.,selvage.x-.3)*1.43;
    float afPull=afFree*afFree*sin(selvage.y*3.14159);
    transformed.y-=afPull*.014*(1.+afBreeze);
    // Out from the beam and back, never through it. The two end hems run
    // along uv.x, the two side hems along uv.y.
    transformed.xz+=afPull*.024*(1.+afBreeze)*(abs(uv.x-selvage.y)<.0001?vec2(0.,sign(uv.y-.5)):vec2(sign(uv.x-.5),0.));
    if(selvage.x<=0.)transformed.y+=.048*afBreeze*smoothstep(.16,1.,sin(uv.x*3.14159)*sin(uv.y*3.14159));`,
  // A gust runs across adjacent plots. Use the tile in absolute space,
  // and blend out the plants over the same interval as the cover map.
  barley:`
    vec3 afRoot=(modelMatrix*instanceMatrix[3]).xyz;
    vec2 afStem=afRoot.xz-afOrigin.xz;
    float afWave=sin(dot(afStem,vec2(.73,.32))-afTime*2.18);
    float afGust=.043+.067*afWave+.023*sin(dot(afStem,vec2(-.49,1.9))-afTime*3.4);
    vec2 afDir=vec2(dot(instanceMatrix[0].xz,vec2(.91,.41)),
                    dot(instanceMatrix[2].xz,vec2(.91,.41)));
    float afRise=max(0.,position.y);
    transformed.xz+=normalize(afDir)*afGust*afRise*afRise;
    transformed.y-=afRise*smoothstep(98.,161.,distance(afRoot,cameraPosition));`,
  // ENU phase survives both floating-origin shifts and a new tile load.
  // Project the prevailing breeze into the rotated tuft's local axes.
  // Stems recede together into their own root before the tile can unload.
  stubble:`
    vec3 afRoot=(modelMatrix*instanceMatrix[3]).xyz;
    vec2 afStem=afRoot.xz-afOrigin.xz;
    float afWave=sin(dot(afStem,vec2(.88,.43))-afTime*2.2);
    float afGust=.068+.087*afWave+.041*sin(dot(afStem,vec2(-.6,1.73))-afTime*3.61);
    vec2 afDirection=vec2(dot(instanceMatrix[0].xz,vec2(.91,.41)),
                          dot(instanceMatrix[2].xz,vec2(.91,.41)));
    float afRise=max(0.,position.y);
    transformed.xz+=normalize(afDirection)*afGust*afRise*afRise*3.4;
    transformed*=1.-smoothstep(12.,20.,distance(afRoot,cameraPosition));`,
  // Same bend field as the suspended ribbons, valances and sprays in
  // festival.js. Rings, boards, stems and fixed lashings have uv.y=0.
  festival:`
    float festivalPhase=afTime*2.65+position.x*1.6+position.y*5.2;
    float festivalGust=.09*sin(festivalPhase)+.18*sin(.57*festivalPhase);
    transformed+=vec3(.5,.15,1.)*(festivalGust*uv.y);`,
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
    // Branch and both sides of every joint sample one continuous field.
    // Only the blade adds faster flutter. Shared with the depth pass.
    float sway=.021*sin(afTime*1.31+position.x*.51+position.z*.38)*smoothstep(1.85,4.9,position.y);
    transformed+=vec3(1.,.46,.35)*(sway+gust*max(0.,uv.y));`,
  // Both ivy and grape curtains hang down from local y=.08. Their
  // atlas cells differ, so pin by height rather than texture coordinates.
  hangingLeaf:`
    vec3 afAnchor=position;
    #ifdef USE_INSTANCING
      afAnchor+=instanceMatrix[3].xyz;
    #endif
    float sway=sin(afTime*1.27+dot(afAnchor,vec3(.61,.94,.81)));
    transformed.xz+=vec2(.013,.007)*sway*smoothstep(0.,1.8,.08-position.y);`,
  leaf:`
    vec3 afAnchor=position;
    #ifdef USE_INSTANCING
      afAnchor+=instanceMatrix[3].xyz;
    #endif
    float sway=sin(afTime*1.27+dot(afAnchor,vec3(.61,.94,.81)));
    transformed.xz+=vec2(.013,.007)*sway*smoothstep(0.,1.4,position.y);`,
  // Crowns of cards: slow gusts lean the outer boughs, a quicker flutter turns
  // each spray. Neighbouring trees answer the same gust one after another.
  aCanopy:`
    vec3 afAnchor=vec3(0.);
    #ifdef USE_INSTANCING
      afAnchor=instanceMatrix[3].xyz;
    #endif
    float afGust=.55+.45*sin(afTime*.62-dot(afAnchor.xz+position.xz,vec2(.115,.078)));
    float afReach=smoothstep(.2,5.,position.y)*.6+.25;
    float afTurn=dot(position,vec3(1.9,1.3,2.3))+afAnchor.x;
    transformed.xz+=afReach*afGust*(vec2(.050,.034)*(.6+sin(afTime*1.15+afAnchor.z*.7+position.y*.22))
      +vec2(.030,-.026)*sin(afTime*2.9+afTurn));
    transformed.y+=.026*afReach*afGust*sin(afTime*3.7+afTurn*1.31);`,
  dust:`
    #ifdef USE_INSTANCING
      float t=afTime*.66+float(gl_InstanceID)*2.4;
      transformed+=vec3(.29*sin(t),.17*sin(t*.89),.22*cos(t));
    #endif`,
};

// The directional shadow pass uses a separate shader. Share the eye
// pass displacement verbatim, including its frame clock and local UVs.
export function installWindDepth(depth,kind,clock){
  depth.customProgramCacheKey=()=>'athens-wind-depth/'+kind;
  depth.onBeforeCompile=shader=>{
    shader.uniforms.afTime=clock;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float afTime;'+(kind==='potterShade'?'\nattribute vec2 selvage;':''))
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+movements[kind]);
  };
}

const trackLayout=['attribute float cartOffset; attribute vec2 roadStation;',
  'vec4(cartOffset,0.,0.,0.)','vAfLocal.xy=roadStation;'];
const featureLayout={
  plume:['attribute vec3 color;', 'vec4(color,0.)'],
  houseReturn:['attribute vec4 hew; varying vec3 vAfArris;', 'vec4(0.)',`
    vec2 metric=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
    float end=step(abs(normal.z),abs(normal.x));
    float width=hew.x*mix(metric.x,metric.y,end);
    // A chipped facet must catch its own light, without restarting the
    // whole wall's trowel pattern at every slight change of direction.
    vec2 afPlane=hew.w>.5?sign(normal.xz)*vec2(end,1.-end):normal.xz;
    vAfArris=hew.z>3.5?vec3(width,hew.w,hew.z-4.):vec3(0.);`],
  bond:['attribute vec4 bond; varying vec4 vAfBond;','vec4(0.)','vAfBond=bond;'],
  bondAux:['attribute vec4 aux; attribute vec4 bond; varying vec4 vAfBond;','aux','vAfBond=bond;'],
  fieldstone:fieldstoneLayout,
  cheek:['attribute vec3 cheekChart;','vec4(0.)',`
    vec3 metres=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vAfDetail=vec4(dot(cheekChart.xy,metres.xz),cheekChart.z>.5?(.16-position.y)*metres.y:-1.,
      fract(mat2(.317,.173,-.143,.467)*instanceMatrix[3].xz));
    vAfUV=vec2(abs(normal.z),abs(1.12-abs(position.x))*metres.x);
    vAfLocal.yz=vec2(metres.y,cheekChart.z);
    if(cheekChart.z<-.5){
      vAfUV=cheekChart.xy*metres.zy;
      vAfDetail.x=position.x*metres.x;
    }`],
  retaining:['','vec4(0.)',`
    vec3 metres=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vAfLocal.xz=position.xz*metres.xz;
    vAfUV=position.xz;
    vec2 runAxis=abs(normal.x)>abs(normal.z)?vec2(0.,1.):vec2(1.,0.);
    vAfDetail=vec4(dot(position.xz*metres.xz,runAxis),(-.24-position.y)*metres.y,
      fract(mat2(.317,.173,-.143,.467)*instanceMatrix[3].xz));`],
  vendorShade:['','vec4(0.,0.,afFall,afT)'],
  potterShade:['attribute vec2 selvage;', 'vec4(0.,0.,selvage)'],
  facade:['attribute vec2 frontLight;', 'vec4(0.,0.,frontLight)'],
  streetJar:['','vec4(0.,0.,fract(dot(instanceMatrix[3].xz,vec2(.317,.173))),dot(position.xz,normal.xz))'],
  storageJar:['','vec4(0.,0.,fract(dot(instanceMatrix[3].xz,vec2(.317,.173))),0.)'],
  tread:['attribute vec4 stepProfile;','vec4(0.,0.,stepProfile.zw)',
    'vAfLocal=vec3(stepProfile.xy,position.y+stepProfile.y);'],
  houseTimber:['attribute vec2 afBoard; attribute vec4 afPlank; varying vec4 vAfPlank;','vec4(0.)',
    'vAfUV=afBoard+fract(mat2(.317,.173,-.143,.467)*instanceMatrix[3].xz); vAfPlank=afPlank;'],
  joinery:['attribute vec2 afBoard; attribute vec4 afPlank; varying vec4 vAfPlank;','vec4(0.)','if(afBoard.x<-2.)vAfUV=afBoard; vAfPlank=afPlank;'],
  joineryAux:['attribute vec4 aux; attribute vec2 afBoard; attribute vec4 afPlank; varying vec4 vAfPlank;','aux','if(afBoard.x<-2.)vAfUV=afBoard; vAfPlank=afPlank;'],
  // Measure silt from the real edges of each stone. Whole slabs scale a
  // unit block, cut ones carry the distance to their nearest joint.
  courtCut:['attribute vec3 slab; varying vec2 vAfSpan;','vec4(0.,0.,slab.yz)',
    'vAfSpan=vec2(slab.x,.3);'],
  court:['varying vec2 vAfSpan;','vec4(0.)',`
    vAfSpan=vec2(2.4,1.8);
    #ifdef USE_INSTANCING
      vAfSpan=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
      vAfDetail.zw=2.*fract(mat2(.317,.173,-.143,.467)*instanceMatrix[3].xz);
    #endif`],
  clayPanel:['attribute vec3 clayPanel;', 'vec4(clayPanel,fract(dot(instanceMatrix[3].xz,vec2(.317,.173))))'],
  goat:['attribute float coatRoughness;', 'vec4(coatRoughness,0.,0.,0.)'],
  kerb:['attribute float channel;', 'vec4(0.,0.,0.,channel)'],
  roomWall:['','vec4(0.,0.,abs(normal.z),0.)'],
  roomRain:['attribute vec2 roomRain;', 'vec4(0.,0.,roomRain)'],
  roomFrame:['uniform vec4 afRainFrame;', 'vec4(0.,0.,position.xz*afRainFrame.xy+afRainFrame.zw)'],
  fort:['attribute vec4 wallProfile; varying vec4 vAfWall;', 'vec4(0.)',
    'vAfWall=vec4(wallProfile.xyz*24.-vec3(8.,0.,0.),wallProfile.w*2.-1.);'],
  track:trackLayout,
  fieldTrack:trackLayout,
  workshop:['attribute float cartOffset; attribute vec2 roadStation; attribute float marbleFines;', 'vec4(cartOffset,marbleFines,0.,0.)', 'vAfLocal.xy=roadStation;'],
  bedrock:['attribute float cartOffset; attribute vec2 roadStation; attribute vec2 bedrock;', 'vec4(cartOffset,bedrock,0.)', 'vAfLocal.xy=roadStation;'],
  aux:['attribute vec4 aux;', 'aux'],
  // Visibility filtering compacts the matrix buffer independently for the
  // eye and shadow views. The column's local placement survives that reorder.
  // Place on the stone and its size, in metres (src/arch/ashlar.js).
  stones:['attribute vec4 stones; varying vec4 vAfStone;','vec4(0.)','vAfStone=stones;'],
  shaft:['attribute vec4 aux; uniform float afViewportHeight;', 'aux','vAfDetail.z=fract(dot(instanceMatrix[3].xz,vec2(.317,.173)));'],
  finish:['attribute vec2 finish; varying vec2 vAfAxis;', 'vec4(0.,0.,finish)',
    'vAfAxis=normalize(modelMatrix[0].xz);'],
  chamber:['attribute vec4 aux; varying vec2 vAfAxis;', 'aux',
    'vAfAxis=normalize(modelMatrix[0].xz);'],
  aCanopy:['attribute vec3 aCanopy;', 'vec4(aCanopy,0.)'],
  groundFlora:['', 'vec4(mix(vec3(.63,.58,.48),vec3(1.16,1.12,1.),smoothstep(-.01,.44,position.y)),0.)'],
  barley:['','vec4(mix(vec3(.49,.51,.36),vec3(1.12,1.08,.96),smoothstep(.03,.67,position.y)),0.)'],
  stubble:['','vec4(1.)'],
  transfer:['attribute vec4 transfer;', 'transfer'],
  slip:['attribute vec3 earth, slip; varying vec3 vAfClay, vAfSlip;', 'vec4(0.)',
    'vAfClay=earth; vAfSlip=slip;'],
  sculpture:['attribute vec3 color;', 'vec4(color.g,0.,color.r,color.b)'],
  ashlar:['attribute vec4 archCoord;', 'vec4(0.,0.,0.,3.084)',
    'vAfLocal=vec3(mix(archCoord.x,archCoord.z,archCoord.w),archCoord.y,0.);'],
  course:['', 'vec4(0.,0.,0.,3.084)', 'vAfLocal=vAfWorld;'],
};

export function installFinish(material,{kind,data,finish=finishOf(material),profile,plate,base,atlas,shared,probe,room,cutBoards=false}) {
  const basic=!!basicStyles[kind], leaf=kind==='leaf', motion=movements[data==='hangingLeaf'||data==='barley'||data==='stubble'||data==='vendorShade'||data==='potterShade'||data==='aCanopy'?data:kind]||'';
  if(kind==='recess')material.defines={...material.defines,AF_EYE:''};
  if(leaf&&finish.silver)material.defines={...material.defines,AF_SILVER:''};
  const grass=data==='groundFlora'||data==='stubble'||data==='barley';
  const blossoms=kind==='garden', reverse=data==='gardenBoth';
  const solar=reverse||data==='gardenSun', transfer=solar||data==='transfer';
  const family=basic?'sprite':leaf?'leaf':plate&&kind==='street'?'street':plate?'plate':kind==='decal'?'decal':
    blossoms||kind==='hydria'||kind==='goat'?kind:transfer?'stall':'ordinary';
  const facade=data==='facade'||data==='prize';
  const vineLeaf=leaf&&!!material.map&&!!finish.vine;
  if(family==='ordinary'&&!motion&&data!=='precinctFill'&&!facade)return;
  const [attributes,read,setup='']=featureLayout[solar?'transfer':facade?'facade':data]||['',leaf?'vec4(1.,1.,.5,0.)':'vec4(0.)'];
  const uniforms={...shared,afStyle:{value:styleFor(kind,finish.wear)}};
  if(data==='shaft'){
    const viewport=new Vector4();
    uniforms.afViewportHeight={value:1};
    material.onBeforeRender=renderer=>{
      uniforms.afViewportHeight.value=renderer.getCurrentViewport(viewport).w;
    };
  }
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
    uniforms.afCloud={value:['poros','slab','lime'].includes(profile[0])?2.6:0};
  }
  if(base){
    uniforms.afDetailColor={value:base.map};
    uniforms.afMask={value:base.armMap};
  }
  let chart='',project='',flags='';
  if(data==='roomWall'||data==='roomMosaic'){
    uniforms.afRoomSize={value:new Vector4(...room)};
    if(data==='roomWall'){
      flags+='#define AF_ROOM_WALL\n';
      uniforms.afWallFinish={value:finish.variant==='fresco'?1:finish.variant==='rawBrick'?2:3};
      uniforms.afDado={value:new Color(finish.dado??0x823326)};
    }else flags+='#define AF_ROOM_MOSAIC\n';
  }
  if(data==='roomFrame')uniforms.afRainFrame={value:new Vector4(...room)};
  if(data==='roomRain'||data==='roomFrame')flags+='#define AF_ROOM_RAIN\n';
  if(cutBoards)flags+='#define AF_CUT_BOARDS\n';
  if(['houseTimber','joinery','joineryAux'].includes(data))flags+='#define AF_PLANK\nvarying vec4 vAfPlank;\n';
  if(data==='clayPanel')flags+='#define AF_CLAY_PANEL\n';
  if(data==='streetJar')flags+='#define AF_STREET_JAR\n';
  if(data==='storageJar')flags+='#define AF_STORAGE_JAR\n';
  if(data==='prize')flags+='#define AF_PRIZE\n';
  if(data==='tread')flags+='#define AF_TREAD\n'+(kind==='paving'?'#define AF_GATE_TREAD\n':'');
  if(data==='vendorShade'||data==='potterShade')flags+='#define AF_VENDOR_SHADE\n';
  if(data==='vendorFrame')flags+='#define AF_VENDOR_FRAME\n';
  if(data==='orchestra')flags+='#define AF_ORCHESTRA\n#define AF_GRAVEL\n';
  if(data==='festivalCourt')flags+='#define AF_FESTIVAL_COURT\n';
  if(data==='kerb')flags+='#define AF_KERB\n';
  if(data==='shoulder')flags+='#define AF_SHOULDER\n#define AF_GRAVEL\n';
  if(data==='festivalCourt'||data==='promenade'||data==='gravel')flags+='#define AF_GRAVEL\n';
  if(data==='promenade')flags+='#define AF_PROMENADE\n';
  if(data==='fort')flags+='#define AF_FORT\n';
  if(data==='workshop')flags+='#define AF_WORKSHOP\n';
  if(data==='fieldTrack')flags+='#define AF_FIELD_TRACK\n';
  if(data==='bedrock')flags+='#define AF_BEDROCK\n';
  if(data==='aux'||data==='ashlar'||data==='course')flags+='#define AF_COURSES\n';
  if(data==='bondAux')flags+='#define AF_COURSES\n';
  const limed=kind==='stone'&&(data==='aux'||data==='bondAux');
  if(limed)flags+='#define AF_LIMED\n';
  if(data==='bond'||data==='bondAux')flags+='#define AF_BOND\n';
  if(data==='stones')flags+='#define AF_STONES\n';
  if(data==='retaining')flags+='#define AF_RETAINING\n';
  if(data==='fieldstone')flags+='#define AF_FIELDSTONE\n';
  if(data==='cheek')flags+='#define AF_CHEEK\n';
  if(data==='shaft')flags+='#define AF_COURSES\n#define AF_SHAFT\n';
  if(data==='court'||data==='courtCut'){
    flags+='#define AF_COURT\n'+(data==='courtCut'?'#define AF_COURT_CUT\n':'');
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
  const marble=kind==='marble';
  if(marble)flags+='#define AF_MARBLE\n';
  if(data==='ashlar')flags+='#define AF_ASHLAR\n';
  if(data==='sculpture')flags+='#define AF_SCULPTURE\n';
  if(base)flags+='#define AF_SECONDARY\n';
  // In metres per scan repeat, with the strength of each material's
  // microrelief folded in. Check eligibility before touching a deferred
  // normal map. Fitted clay pans have their own joints, for example.
  const span=({street:2.27,rubble:1.38,wood:1.36})[kind];
  const scanNormal=span&&!material.normalMap&&base?.normalMap;
  if(scanNormal){
    flags+=scanFunctions;
    uniforms.afScanNormal={value:scanNormal};
    uniforms.afScanSpan={value:span};
  }
  if(atlas){
    uniforms.afChart={value:atlas};
    flags+='#define AF_CHART\n';
    chart='varying vec2 vAfChart;\n';
    if(data==='slip'){
      flags+='#define AF_SLIP\n';
      project='vAfChart=uv; vAfDetail.z=fract(uv.y*'+offerings.length+'.);';
    }else if(uniforms.afStyle.value===10){
      const {x,z,width,depth}=courtBounds;
      uniforms.afCourt={value:new Vector4(x,z,width,depth)};
      chart+='uniform vec4 afCourt;';
      project='vAfChart=(vAfWorld.xz-afCourt.xy)/afCourt.zw;';
    }else{
      chart+='#ifndef USE_UV1\nattribute vec2 uv1;\n#endif';
      project='vAfChart=uv1;';
      if(kind==='plaster'){
        flags+='#define AF_HOUSE_WASH\n';
        if(atlas.userData?.residential)flags+='#define AF_OIKIA\n';
        if(data==='houseReturn')flags+='#define AF_LIME_RETURN\n';
        chart+='\nvarying vec2 vAfLime;';
        const cutFace=data==='houseReturn';
        project+=`
          vec3 afFace=position;
          #ifdef USE_INSTANCING
            vAfDetail.zw=fract(mat2(.317,.173,-.143,.467)*instanceMatrix[3].xz);
            afFace*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          #endif
          // Keep the reveal and its wall continuous at steps and gables.
          // Leave the original baked light coordinates and local Y intact.
          vec2 afAlong=${cutFace?'vec2(afPlane.y,-afPlane.x)':'vec2(normal.z,-normal.x)'};
          vAfLime=abs(normal.y)>.7 ? afFace.xz :
            vec2(dot(afFace.xz,afAlong)/max(.01,length(afAlong)),afFace.y);`;
        // The other limewashed buildings use the same light chart
        // convention. Reserve the household repair pattern for houses.
        if(atlas.userData?.residential)project+=`
          vAfDetail.xy=fract(mat2(2.417,.831,-.723,3.171)*vAfDetail.zw+
            mat2(.471,.163,-.282,.357)*${cutFace?'afPlane':'normal.xz'});`;
      }
    }
  }
  // Three keys WebGL programs on material capabilities. Include only
  // differences in injected code here. Hue and finish are uniforms.
  const sheer=kind==='cloth'&&finish.variant==='awning';
  const signature=['athens-surface-v3',family,data,motion||data==='tread'?kind:'',!!base,!!scanNormal,!!probe,project,cutBoards,limed,vineLeaf,marble,sheer].join('/');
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
        #ifdef AF_EYE
          vAfEye=mvPosition.xyz*mat3(viewMatrix);
          vAfBay.z=floor(uv.x*.5+.001);vAfBay.xy=vec2(uv.x-2.*vAfBay.z,uv.y);
        #endif
        vAfLocal=position;
        vAfUV=uv;
        vAfDetail=${read};
        ${setup}
        ${flowerSetup}
        ${project}`);
    if(data==='shaft'){
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        // The four Doric annulets span .015 D apiece. Near their full
        // resolution the upper and lower lips catch light separately.
        // At less than a pixel, integrate them into the broader flare
        // below the echinus. Only this run carries the .3 streak code
        // and deep cut or rubbed edge. The smooth bell stays unchanged.
        if(aux.w==0. && abs(aux.z-.3)<.001 && objectNormal.y<.95 &&
           (aux.x>.3 || (aux.y>.19 && aux.x>.09))){
          vec4 afEye=modelViewMatrix*(instanceMatrix*vec4(position,1.));
          float afDepth=projectionMatrix[2][3]*afEye.z+projectionMatrix[3][3];
          float afRadius=length(position.xz);
          float afRing=.0185*afRadius*afViewportHeight*projectionMatrix[1][1]/max(.001,afDepth);
          if(afRing<1.7 && afRadius>.01){
            vec3 afFlare=normalize(vec3(position.x,-.67*afRadius,position.z));
            objectNormal=normalize(mix(objectNormal,afFlare,.96*(1.-smoothstep(.65,1.7,afRing))));
          }
        }
        // A Doric flute starts at a sharp arris. Its mathematical endpoint
        // has a near-tangent normal, much steeper than the first triangle.
        // Average over that first facet as its projected width shrinks.
        if(aux.y>.6 && aux.w>=1. && aux.w<1.2 && abs(objectNormal.y)<.19){
          vec4 afEye=modelViewMatrix*(instanceMatrix*vec4(position,1.));
          float afDepth=projectionMatrix[2][3]*afEye.z+projectionMatrix[3][3];
          float afRadius=length(position.xz);
          // Twenty flutes per ring. sin(pi/20) includes the half-viewport.
          float afPitch=.156434*afRadius*afViewportHeight*projectionMatrix[1][1]/max(.001,afDepth);
          if(afPitch<8./.75 && afRadius>.01){
            // Full-detail Pentelic shafts have six intervals per flute.
            // The first chord normal is .665 radial and .747 tangential in a
            // flute a quarter as deep as it is wide (arch/orders.js).
            vec2 afRadial=position.xz/afRadius;
            // One side of a flute can be nearly edge-on while the other
            // still fills a pixel. Limit the foreshortening correction so
            // the near stone keeps its sharp rim at every view angle.
            if(afPitch>3.){
              vec2 afChord=objectNormal.xz+.837*afRadial;
              vec3 afFace=mat3(modelViewMatrix)*(mat3(instanceMatrix)*vec3(afChord.x,0.,afChord.y));
              vec3 afLook=projectionMatrix[2][3]<0. ? normalize(-afEye.xyz) : vec3(0.,0.,1.);
              float afFacing=clamp(dot(normalize(afFace),afLook),0.,1.);
              afPitch*=mix(.75,1.,afFacing);
            }
            float afBlur=.837*(1.-smoothstep(3.,8.,afPitch));
            vec2 afRim=objectNormal.xz+afBlur*afRadial;
            objectNormal.xz=normalize(afRim)*length(objectNormal.xz);
          }
        }
      `);
    }
    let functions='',apply='';
    if(family==='street'){
      functions=flags+fineGrain+sandBanks+`
        uniform sampler2D afPlate,afFootfall;
        uniform vec4 afGrain;
        uniform float afWet;
        #ifdef AF_SECONDARY
          uniform sampler2D afDetailColor,afMask;
        #endif`;
      apply=street;
    }else if(family==='plate'){
      functions=flags+surfaceFunctions+(data==='kerb'?pores+sandBanks:data==='fort'||data==='tread'?pores:'')+(room?roomFunctions:'');
      const masonry=data==='fieldstone'||data==='cheek'||data==='retaining';
      apply=surface(room?roomFinish:'',masonry?fieldstoneSurface:'');
      if(data==='cheek')shader.fragmentShader=shader.fragmentShader.replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nmaterial.specularF90=mix(.17,.74,afWet);');
    }else if(leaf){
      functions='uniform float afWet;';
      apply=grass?groundFlora:foliage;
      shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',cardShadows());
      if(grass||data==='aCanopy'||vineLeaf)shader.fragmentShader=shader.fragmentShader.replace(
        '#include <lights_fragment_begin>',directionalLightChunk(leafTransmission));
      if(vineLeaf){
        // The blade puckers between its veins. Read the relief from the
        // printed veins, and fade it before it becomes glitter.
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          {
            vec2 afTexel=1./vec2(textureSize(map,0));
            float afNear=1.-smoothstep(.6,2.2,length(fwidth(vMapUv))/afTexel.x);
            if(afNear>0.){
              float afH=textureLod(map,vMapUv,.5).g;
              vec2 afSlope=vec2(textureLod(map,vMapUv+vec2(afTexel.x*1.5,0.),.5).g,textureLod(map,vMapUv+vec2(0.,afTexel.y*1.5),.5).g)-afH;
              vec3 afDx=dFdx(-vViewPosition),afDy=dFdy(-vViewPosition);
              vec2 afUx=dFdx(vMapUv),afUy=dFdy(vMapUv);
              vec3 afU=normalize(afDx*afUy.y-afDy*afUx.y),afV=normalize(afDy*afUx.x-afDx*afUy.x);
              normal=normalize(normal+faceDirection*3.4*afNear*(afU*afSlope.x+afV*afSlope.y));
            }
          }`);
      }
      if(data==='aCanopy'){
        // A painted spray seen from its edge is a streak. Let it thin away.
        if(!finish.dense)shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`{
            vec3 afFacet=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
            diffuseColor.a*=smoothstep(.05,.34,abs(dot(afFacet,normalize(vViewPosition))));
          }
          #include <alphatest_fragment>`);
        // The authored normal points out from the branch, independent of
        // which side of the atlas card we see. Undo the material flip once,
        // after the leaf's tangent-space veins have been applied.
        apply=`#if defined(DOUBLE_SIDED) && !defined(FLAT_SHADED)
          normal*=faceDirection;
          nonPerturbedNormal*=faceDirection;
        #endif
        `+foliage;
        // Dry hair and wax scatter the grazing reflection. Keep stronger
        // glints on rain-soaked sprays, especially at the crown tips.
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.specularF90=mix(.145,.65,afWet)*(.57+.43*vAfDetail.x);');
      }
      if(grass){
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
          // The hairs on the underside scatter the sky. Retain local
          // variation instead of flattening every lower face to silver.
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.43,.34),.30);
          roughnessFactor=mix(.87,.66,afWet);
        }else if(vAfUV.y>0.){
          // Only the sanctuary blades carry signed rib coordinates.
          // Filter the pale midrib out below pixel scale.
          float width=abs(vAfUV.x-1.)*25.;
          float footprint=fwidth(vAfUV.x)*25.;
          float rib=(1.-smoothstep(.03,.11+footprint,width))*smoothstep(.0001,.025,footprint)
                    *(1.-smoothstep(.16,.65,footprint));
          diffuseColor.rgb*=1.+rib*.17-.11*width*width;
          roughnessFactor=mix(.57,.34,afWet);
        }`);
    }else if(kind==='plume'){
      // The standard node material stores altitude and phase in RGB.
      // Keep scene lighting on the crossed planes but let the ash thin
      // out before every edge, at the chimney and high above the roofs.
      functions=pores;
      apply=`
        float height=vAfDetail.x;
        vec2 q=2.*vAfUV-1.;
        vec2 st=1.76*q+vec2(8.23*vAfDetail.y,17.7*height-.22*afTime);
        float eddy=afPores(st)+.52*afPores(mat2(1.78,.93,-.93,1.78)*st+.07*afTime)
          +.22*afPores(4.9*st);
        float plume=1.-smoothstep(.05,.97,length(q));
        float ash=smoothstep(.0,.12,height)*(1.-smoothstep(.46,.98,height));
        diffuseColor.a*=ash*plume*plume*(.045+.17*smoothstep(-.36,.43,eddy));
        diffuseColor.rgb=mix(vec3(.32,.26,.20),vec3(.72,.63,.50),
          clamp(.54*vAfUV.y+.29*height+.22*eddy,0.,1.));`;
    }else if(basic){
      apply=transparent;
      functions=pores+'uniform float afNight; uniform vec3 afOrigin;';
    }else if(family==='decal'){
      apply='diffuseColor.a*=.37*(1.-smoothstep(.04,.9,length(vAfUV-.5)*2.));';
    }else if(data==='precinctFill'){
      functions=fineGrain+'uniform float afWet;';
      apply=precinctFill;
    }else if(kind==='cuttings'){
      // Only the still water inside the two vessels has negative phase.
      apply='roughnessFactor=mix(.13,.76,smoothstep(-.96,-.03,vAfUV.x));';
    }else if(data==='garlandWood'&&base){
      functions=gradient+'uniform sampler2D afDetailColor;';
      apply=`
        // Stationary timbers share one draw with the wreaths and cloth.
        float axis=-vAfUV.x;
        vec3 p=vAfLocal;
        vec2 tc=axis<1.5?vec2(p.x-p.z,p.y):axis<2.5?vec2(p.z+p.y,p.x):vec2(p.x+p.y,p.z);
        vec3 grain=clamp(texture2D(afDetailColor,tc*.68).rgb*vec3(6.5,7.7,9.8),vec3(.16),vec3(1.86));
        float timber=step(.5,axis);
        diffuseColor.rgb*=mix(vec3(1.),grain,timber*.74);
        normal=afSlope(normal,vec2(dFdx(grain.g),dFdy(grain.g))*(.00108*timber),.23);`;
    }else if(kind==='goat'){
      functions=fineGrain;
      apply=`
        roughnessFactor=vAfDetail.x;
        vec2 q=afOblique(vAfLocal*vec3(148.,53.,184.));
        float nap=afPores(q);
        float fibre=smoothstep(.53,.80,roughnessFactor)*(1.-smoothstep(.24,1.13,length(fwidth(q))));
        diffuseColor.rgb*=1.+.32*nap*fibre;
        normal=afSlope(normal,afDelta(nap)*(.0016*fibre),.21);`;
    }else if(blossoms||kind==='hydria'){
      functions=flowerVaryings+fineGrain;
      apply=blossoms?bouquet:hydria;
      if(blossoms)shader.fragmentShader=shader.fragmentShader.replace(
        '#include <lights_fragment_begin>',directionalLightChunk(petalTransmission));
      else{
        // Reduce the normal-incidence return on the matte painting only.
        // Keep grazing reflections, the figures' diffuse colour and the
        // table's baked lighting independent of the specular response.
        functions+='\nfloat afPanelReflectance;\n';
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`
          #include <lights_physical_fragment>
          material.specularColor=vec3(afPanelReflectance);
          material.specularColorBlended=material.specularColor;`);
      }
    }
    if(sheer)shader.fragmentShader=shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',directionalLightChunk(linenTransmission));
    if(data==='fort')shader.fragmentShader=shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',directionalLightChunk(fortHorizon));
    if(facade){
      // The fine bake on the Choragos house and prize plinth separates
      // short contacts from wider sky occlusion. Match lightFacade's
      // warm return, then occlude the bounce once after city GI.
      apply+='\ndiffuseColor.rgb*=mix(vec3(.46,.415,.38),vec3(1.),vAfDetail.z);';
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
        reflectedLight.indirectDiffuse*=.21+.79*vAfDetail.w;
        reflectedLight.indirectSpecular*=.21+.79*vAfDetail.w;
        #include <aomap_fragment>`);
    }
    if(plate&&kind==='plaster'&&atlas){
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
        reflectedLight.indirectDiffuse*=afShelter;
        reflectedLight.indirectSpecular*=afShelter;
        #include <aomap_fragment>`);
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
