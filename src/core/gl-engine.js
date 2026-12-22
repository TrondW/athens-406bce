import {fieldAtlas,coverSpan} from '../world/field-cover.js';
import {rootShade} from '../world/root-shade.js';
import {streetImpressions} from '../materials/street-impressions.js';
import {withMeadow,meadowSurface} from '../materials/meadow.js';
import {civicZones} from '../world/civic-ground.js';
import {riverMaskGLSL} from '../materials/river-mask.js';
import {cityShadow} from './gl-city-shadow.js';
import {campTexture,campBounds} from '../city/camp-contacts.js';
// The WebGL 2 walk uses the same city, world-space camera, streaming bounds,
// weather and collision graph as the node-material renderer.
import * as T from 'three';
import {FloatingOrigin} from '../geo/enu.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../geo/ephemeris.js';
import {loadPhotographicSkyAssets,updateSkyFromSolarAltitude} from './webgpu_sky.js';
import {WEATHER_UNIFORMS as weather} from './weather_system.js';
import {POLYCHROMY_LEVEL} from '../materials/marble.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {createGLFinishes} from '../materials/gl-finish.js';
import {loadIrradiance} from './gl-irradiance.js';
import {loadRoomContacts} from './gl-room-contact.js';
import {createGLOptics} from './gl-optics.js';
import {createAtticSky} from './gl-sky.js';
import {alignShadow,createDaylight} from './gl-daylight.js';
import {terrainHorizon} from './gl-horizon.js';
import {partitionStreets} from './gl-sections.js';
import {castsStreetShadow,createBatchPass,prepareGLBatch,registerDistantGeometry} from './gl-batches.js';
import {distantTalus} from './gl-talus.js';
import {roomVisibility} from './gl-rooms.js';
import {createGLWater} from './gl-water.js';

async function plates(){
  const loader=new T.TextureLoader();
  return Object.fromEntries(await Promise.all(['earth','marble','plaster','stone'].map(async key=>{
    const texture=await loader.loadAsync(new URL('../data/finishes/'+key+'.webp',import.meta.url).href);
    texture.name='Athens · '+key;
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
    texture.anisotropy=4;
    return [key,texture];
  })));
}

export function landscape(textures,origin,cliff=getPbrSet('marble_cliff_01'),plan=approachTexture(),
    soil=typeof Image==='undefined'?null:getPbrSet('stony_dirt_path')) {
  const m=new T.MeshStandardMaterial({roughness:.91});
  m.userData.tideClock={value:0};
  // Terrain is loaded in parallel with the engine. Defer the plot bake
  // until the shared ground mesh and elevation sampler are available.
  const roots=m.userData.grassContacts=rootShade();
  let crops,revision;
  m.addEventListener('dispose',()=>{crops?.dispose();crops=null;roots.map.dispose()});
  m.name='Attica · limestone, thyme and compacted earth';
  m.onBeforeCompile=s=>{
    const camp=campTexture();
    if(!crops||revision!==camp.version){
      crops?.dispose();
      crops=fieldAtlas(camp);
      revision=camp.version;
    }
    Object.assign(s.uniforms,{arGravel:{value:textures.earth},arKarst:{value:textures.stone},arPlan:{value:plan},
      arCliff:{value:cliff.map},arCracks:{value:cliff.armMap},
      arLoam:{value:soil?.map},arLoamNormal:{value:soil?.normalMap},
      arCampScale:{value:new T.Vector2(camp.image.width/crops.image.width,camp.image.height/crops.image.height)},
      arGrass:{value:roots.map},arGrassOrigin:{value:roots.origin},arCampBounds:{value:campBounds},arTide:m.userData.tideClock,
      arFields:{value:crops},arFootfall:{value:textures.footfall},arRoot:origin,arWet:weather.wetness,arBounds:{value:new T.Vector3(originX,originZ,planSpan)}});
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${riverMaskGLSL}
      uniform sampler2D arGravel,arKarst,arPlan,arCliff,arCracks,arLoam,arLoamNormal;
      uniform vec3 arRoot,arBounds;
      uniform sampler2D arFootfall;
      // The hill has its own AO map. With lighting, shadows and the
      // physical material, binding both distant maps as well would
      // exceed the WebGL 2 minimum of 16 fragment texture units.
      #ifndef ATTIC_TERRACE
        uniform sampler2D arGrass,arFields;
        uniform vec2 arCampScale,arGrassOrigin;
        uniform vec4 arCampBounds;
      #endif
      uniform float arWet,arTide;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 pos=cameraPosition-arRoot-vViewPosition*mat3(viewMatrix);
        vec3 n=normalize(normal*mat3(viewMatrix));
        vec2 p=pos.xz;
        // Larger deposits of ochre and chalk must survive the mip transition
        // where the individual stones merge into the middle distance. Drive
        // both cuts from the same strata, in fixed world metres.
        vec2 strike=mat2(.017,.011,-.011,.017)*p;
        float drift=textureLod(arGravel,strike,4.).g-.307;
        float seam=textureLod(arKarst,strike*2.73+vec2(.37,.17),4.).g-.478;
        vec2 deposit=vec2(drift,seam);
        float bank=smoothstep(-.055,.055,drift-.64*seam);
        vec3 grit=texture2D(arGravel,p*.58+.29*deposit).rgb;
        vec3 scree=texture2D(arGravel,mat2(.24,-.19,.19,.24)*p-.41*deposit).rgb;
        vec3 soil=mix(grit,scree,.15+.67*bank);
        // Rotate the broad moisture field off the survey axes. Break up
        // its edges at a finer scale before assigning the soil colour.
        float sunburn=texture2D(arGravel,mat2(.0023,-.0016,.0016,.0023)*p+.059*deposit).g;
        float tuft=texture2D(arKarst,p*.053-.24*deposit).g;
        vec2 chart=texture2D(arPlan,(p-arBounds.xy)/arBounds.z).rg;
        // Only the Long Walls need the outlying soil map. Compute
        // derivatives before the branch to preserve mip selection.
        float groundContact=.41*chart.r;
        #ifndef ATTIC_TERRACE
        vec2 camp=(p-arCampBounds.xy)*arCampBounds.zw;
        vec2 dxCamp=dFdx(camp),dyCamp=dFdy(camp);
        if(all(lessThan(abs(camp-.5),vec2(.5)))){
          vec2 fade=smoothstep(vec2(0.),vec2(.04),min(camp,1.-camp));
          vec2 shelter=textureGrad(arFields,camp*arCampScale,dxCamp*arCampScale,dyCamp*arCampScale).ba*fade.x*fade.y;
          // An overhang shades the grass under it. Only footsteps
          // expose the lighter soil on the floor and by the doorway.
          groundContact=max(groundContact,.70*shelter.r);
          chart.g=max(chart.g,shelter.g);
        }
        #endif
        ${civicZones}
        // Blend both strikes on a bend. Each uses the same vertical datum
        // and bedding angle, so an oblique wall cannot acquire a UV seam.
        float face=smoothstep(.23,.77,abs(n.x)/(abs(n.x)+abs(n.z)+.0001));
        // Only the broad folds displace the beds. The fine soil grain
        // would shear the exposed faces by metres on a near-vertical cut.
        float fold=textureLod(arKarst,p*.053,5.).g;
        float bed=pos.y+.068*p.x-.029*p.y+1.27*(fold-.3);
        vec2 south=vec2(pos.x,bed)*vec2(.092,.114);
        vec2 east=vec2(-pos.z,bed)*vec2(.092,.114);
        vec3 scan=mix(texture2D(arCliff,south).rgb,texture2D(arCliff,east).rgb,face);
        vec2 mineral=mix(texture2D(arCracks,south).rg,texture2D(arCracks,east).rg,face);
        float mass=texture2D(arKarst,vec2(pos.x+.51*pos.z,bed)*.022).g;
        float trace=texture2D(arKarst,vec2(pos.x-.63*pos.z,bed)*vec2(.114,.29)).g;
        float joint=clamp(1.-mineral.x,0.,1.);
        float brightness=max(.07,textureLod(arCliff,vec2(.5),14.).g);
        vec3 weathered=clamp(scan/brightness,vec3(.16),vec3(1.96));
        vec3 rock=mix(vec3(.227,.172,.124),vec3(.484,.433,.378),smoothstep(.11,.53,mass));
        rock*=mix(vec3(1.),weathered,.72)*(.79+.59*trace)*(1.-.49*joint);
        float town=1.-smoothstep(475.,990.,length(p-vec2(-100,-160)));
        float cliff=smoothstep(.08,.5,1.-n.y);
        // A second, oblique patch breaks up the mirrored metre-scale tile.
        // Broad pockets of ochre and stubble follow the hillside. Keep the
        // dry grass out of worn door paths and the packed civic ground.
        vec2 crossSlope=mat2(.177,.112,-.112,.177)*p;
        float patchTone=texture2D(arGravel,crossSlope).g-.307;
        float chips=texture2D(arKarst,crossSlope*3.71).g-.478;
        float cover=clamp(.72*town*(1.-.85*zone.r)+chart.g+.65*chart.r,0.,1.);
        float parched=smoothstep(.171,.51,.325+.65*(sunburn-.307)+.41*(tuft-.478)+.63*patchTone-.76*seam);
        vec3 grasses=mix(vec3(.083,.152,.047),vec3(.294,.234,.096),parched);
        float scatter=smoothstep(.035,.240,chips+.43*patchTone-.095*cover+.48*drift);
        vec3 land=mix(grasses*(.67+1.12*soil.g),soil,cover);
        land*=1.+.77*patchTone+.31*(tuft-.478)+1.32*drift;
        float loose=(1.-chart.g)*(.28+.72*bank);
        float chipsInSun=smoothstep(.42,.68,scree.g);
        land*=mix(vec3(1.04,.98,.90),vec3(.93,1.,1.07),bank);
        land=mix(land,vec3(.52,.436,.342),loose*(.41*scatter+.36*chipsInSun));
        // Feet press a shallow track between the landing and the road.
        // Drier limestone crumbs catch along its margins. Modulate the
        // worn edge with the existing grain so it does not read as paint.
        float walked=chart.g*clamp(.98+.42*patchTone+.30*chips,.71,1.20);
        float tread=smoothstep(.15,.79,walked);
        float fringe=smoothstep(.035,.26,walked)*(1.-smoothstep(.26,.57,walked));
        land*=1.+fringe*(.042+.057*chipsInSun)-tread*vec3(.126,.158,.184);
        // Use the same photographic soil as the road builder. Preserve
        // its cavities and tangent detail on a rotated 3.9 m footprint.
        // Fade the relief at grazing distances before it becomes grain.
        float fine=(1.-smoothstep(11.,46.,length(vViewPosition)))*(1.-cliff);
        mat2 grainAxes=mat2(.8,.6,-.6,.8);
        vec2 fineUV=grainAxes*p*.257+.093*deposit;
        vec2 du=dFdx(fineUV),dv=dFdy(fineUV),slopeDetail=vec2(0.);
        if(fine>0.){
          float pebble=textureGrad(arLoam,fineUV,du,dv).g;
          float grain=(pebble-.052)/(.085+pebble);
          // Feet grind the open market to fine, close earth.
          float exposed=fine*(.71+.41*bank-.25*tread)*(1.-.62*agora*zone.g);
          land*=1.+exposed*grain*.86;
          land=mix(land,vec3(.49,.423,.34),exposed*.63*smoothstep(.13,.36,pebble));
          slopeDetail=(textureGrad(arLoamNormal,fineUV,du,dv).xy*2.-1.)*grainAxes*exposed*.83;
        }
        // Paths on bare earth remain visible even when no road ribbon
        // crosses a courtyard. Press and rim are paired heights. The
        // horizontal storm wash collects against the sheltered footing.
        vec2 approach=grainAxes*p+vec2(.53*drift,.77*seam);
        vec2 marks=texture2D(arFootfall,approach/vec2(12.8,25.6)).rg;
        float useLevel=clamp(.19*town+.93*walked+.42*chart.r,.0,1.);
        float toe=marks.r*useLevel,gritLip=marks.g*(.39+.61*useLevel);
        float apron=smoothstep(.03,.52,chart.r+.16*fringe);
        float runoff=smoothstep(-.08,.15,patchTone+.6*chips+.7*drift);
        float moist=apron*(.28+.72*runoff)*(1.-.54*tread);
        float sweep=fringe*(.4+.6*bank)*(.63+.4*runoff);
        land=mix(land,vec3(.32,.213,.125)*(.95+.94*drift+.74*patchTone),.49*tread);
        land*=1.-.41*toe+.29*gritLip-.24*moist+.12*sweep;
        land=mix(land,vec3(.12,.127,.047),.56*moist*parched*(1.-tread));
        // Wind scours the packed centre of a walk and drops little
        // windrows on the lee side. Keep the dark earth intermittent.
        // The plan is in metres and the streaks follow the actual door
        // paths, including the turn at the bottom of a flight.
        float worn=tread*(1.-.69*apron)*(.48+.52*runoff);
        float rill=fringe*smoothstep(-.08,.105,.57*chips-patchTone-.8*drift);
        float catchment=moist*(1.-.64*tread);
        land*=vec3(1.)-worn*vec3(.19,.235,.27)-rill*vec3(.21,.245,.25)
                    -catchment*vec3(.13,.16,.18);
        float limeDust=(1.-runoff)*fringe*smoothstep(.31,.53,grit.g+.19*chips);
        land=mix(land,vec3(.51,.428,.32),.58*limeDust);
        // Break the broad, even tone between houses. Ochre clay shows
        // through the gravel in patches. The pale, crushed stone survives
        // on the shoulders of the same deposits, away from foot traffic.
        float clayLine=.76*seam+.51*patchTone-.67*drift+.16*(tuft-.478);
        float clay=smoothstep(.012,.117,clayLine)*(1.-.68*tread);
        float chalk=smoothstep(-.025,.021,clayLine)*(1.-smoothstep(.021,.064,clayLine));
        float gritBand=chalk*loose*smoothstep(-.048,.117,chips-.34*seam);
        land*=vec3(1.)-vec3(.17,.258,.314)*clay;
        land=mix(land,vec3(.48,.411,.319),.52*gritBand);
        ${meadowSurface}
        #ifndef ATTIC_TERRACE
        // The absolute chart follows the player in whole-metre steps.
        // Fade with the blades so an empty meadow has no dark dots.
        vec2 plot=p-arGrassOrigin;
        if(max(abs(plot.x),abs(plot.y))<23.){
          float shade=textureLod(arGrass,plot/48.+.5,0.).r*(1.-smoothstep(12.,20.,length(vViewPosition)));
          land*=1.-shade*vec3(.46,.30,.53);
          groundContact=max(groundContact,.38*shade);
        }
        #endif
        // At ground level the grain shades the earth. Beyond the streamed
        // stalks, the same plots catch the light above the harvested rows.
        #ifndef ATTIC_TERRACE
        float district=max(abs(p.x),abs(p.y));
        vec2 fieldUV=(p+deposit*6.)/${coverSpan.toFixed(1)}+.5;
        vec2 fieldDx=dFdx(p)/${coverSpan.toFixed(1)}, fieldDy=dFdy(p)/${coverSpan.toFixed(1)};
        if(district>940.&&district<4100.&&pos.y>.4){
          vec2 field=textureGrad(arFields,fieldUV,fieldDx,fieldDy).rg;
          float weight=smoothstep(.4,2.6,pos.y)*(1.-tread)*(1.-smoothstep(3600.,4060.,district));
          float stubble=field.r*weight*clamp(.91+patchTone+.81*drift,.5,1.15);
          float ears=field.g*weight;
          float remote=smoothstep(69.,157.,length(vViewPosition));
          vec3 cutLand=mix(vec3(.088,.088,.037),vec3(.253,.157,.065),parched);
          land=mix(land,cutLand*(.72+1.34*soil.g+.63*drift),stubble*.48);
          land*=1.-(.32*ears+.086*stubble)*(1.-remote);
          land=mix(land,vec3(.436,.324,.147)*(.57+sunburn+.71*drift),ears*remote*.74);
        }
        #endif
        // Bare limestone on the summit, with chips from two generations
        // of temple building trodden into the soil around it.
        float outcrop=0.,ledge=0.;
        if(summit>0.){
          vec2 top=mat2(.8,-.6,.6,.8)*p*.083+.11*deposit;
          vec2 topDx=dFdx(p)*.083,topDy=dFdy(p)*.083;
          topDx=mat2(.8,-.6,.6,.8)*topDx;topDy=mat2(.8,-.6,.6,.8)*topDy;
          vec3 bare=textureGrad(arCliff,top,topDx,topDy).rgb/brightness;
          float split=1.-textureGrad(arCracks,top,topDx,topDy).r;
          float shelf=texture2D(arKarst,p*.031).g;
          outcrop=summit*smoothstep(.38,.62,zone.g+.42*(shelf-.45)+.5*patchTone+.16*chips);
          // Hard Attic limestone: blue-grey, warm only where soil stains it.
          vec3 stone=mix(vec3(.172,.169,.163),vec3(.318,.309,.291),smoothstep(.2,.62,shelf+.3*chips));
          float broad=smoothstep(-.05,.09,patchTone+.6*seam);
          split*=.28+.72*broad;
          stone*=mix(1.,clamp(bare.g,.35,1.5),.62)*(1.-.5*split);
          stone=mix(stone,vec3(.30,.215,.135),.30*split+.16*(1.-broad));
          float chip=smoothstep(.29,.52,grit.g)*(.45+.55*bank)*(1.-.8*turf);
          land=mix(land,land.ggg*vec3(1.13,1.05,.93),.42*summit);
          land=mix(land,vec3(.47,.445,.40),.62*summit*chip);
          land=mix(land,stone,outcrop);
          ledge=.05*shelf+(.008*bare.g-.024*split)*(1.-smoothstep(9.,34.,length(vViewPosition)));
          slopeDetail*=1.-.8*outcrop;
          matRelief*=1.-outcrop;
        }
        float riverBed=arRiverMask(p);
        land=mix(land,soil*vec3(.72,.69,.61),riverBed);
        matRelief*=1.-riverBed;
        land=mix(land,rock,cliff);
        // Beyond the cultivated plain, expose limestone ribs above the
        // scrub. The broad stone sample spans a whole spur and stays
        // legible after the metre-scale maps have reached their last mip.
        float basin=smoothstep(1200.,6400.,length(p));
        if(basin>0.){
          vec2 stratum=vec2(p.x+.51*p.y,pos.y*2.6+.18*p.y-.07*p.x);
          float shelf=textureLod(arKarst,stratum*.00148,4.).g;
          float slope=1.-n.y;
          float bare=smoothstep(.035,.24,slope+.72*(shelf-.45)+.07*smoothstep(300.,900.,pos.y));
          vec3 scrub=vec3(.074,.091,.055)*(.48+1.73*sunburn);
          vec3 ridge=mix(scrub,vec3(.36,.31,.252)*(.45+1.25*shelf),bare);
          land=mix(land,ridge,basin);
        }
        // Damp gravel below the high-water mark. The strandline runs
        // across the rendered slope in world metres, independent of LOD.
        float highWater=pos.y-.18-.77*drift-.29*patchTone-.12*chips;
        float damp=1.-smoothstep(-.14,.46,highWater);
        float beach=1.-smoothstep(.2,2.15,highWater+.75*seam);
        float wrack=1.-smoothstep(.018,.14,abs(highWater));
        vec3 shingle=mix(soil*vec3(.83,.85,.79),vec3(.404,.352,.261),.24+.35*scatter);
        land=mix(land,shingle*(1.-.54*damp)*(1.-.43*wrack*runoff),beach);
        // A film of run-up on the sand obscures the coarse basin triangles
        // at sea level. Its windward edge curls around the larger pebbles.
        float swash=0.;
        if(pos.y<.24){
          float pulse=sin(arTide*1.21+dot(p,vec2(.23,.12))+2.8*drift);
          float reach=.024+.012*pulse+.051*drift+.032*patchTone+.011*chips;
          float front=pos.y-clamp(reach,.009,.052);
          swash=1.-smoothstep(-.008,.011,front);
          float froth=(1.-smoothstep(.001,.009,abs(front)))*(.16+.69*runoff);
          float edge=1.-smoothstep(.015,.135,pos.y-.32*drift);
          land*=1.-.33*edge;
          land=mix(land,vec3(.174,.27,.228)*(1.+.63*patchTone),swash);
          land=mix(land,vec3(.72,.78,.737),froth);
          slopeDetail*=1.-.9*swash;
        }
        #ifdef ATTIC_TERRACE
          // The Pnyx is raised fill over a rocky slope. Use the same
          // world-space grain and normal on both sides of its exposed
          // edge. Loose soil gives way to compacted, walked earth at
          // the dais. The contact chart covers the central 18 by 12 m.
          float approachWeight=smoothstep(.006,.342,vAoMapUv.y+.096*drift+.041*chips);
          float wingFade=1.-smoothstep(1.4,1.8,abs(vAoMapUv.x-.5));
          float compacted=approachWeight*wingFade;
          vec3 packedSoil=vec3(.32,.231,.157)*vColor.rgb*(1.+.40*patchTone+.28*drift);
          land=mix(land,packedSoil,.72*compacted);
          slopeDetail*=1.-.73*compacted;
        #endif
        diffuseColor.rgb=land*(1.-groundContact)*(1.-arWet*.31);
        roughnessFactor=mix(.92-.032*tread,mix(.70,.96,mineral.g),cliff)-.35*arWet;
        float rockRelief=.024*weathered.g+.078*trace-.083*joint+.21*mass;
        float dirtRelief=.008*dot(soil,vec3(.28,.62,.1))+.009*patchTone+
          (.0022+.0038*(1.-cover))*scatter+.004*loose*chipsInSun+.033*drift-.006*tread;
        dirtRelief+=.008*gritLip-.006*toe+.016*sweep+.021*moist;
        dirtRelief+=.017*limeDust-.009*rill-.006*worn+.012*gritBand-.009*clay;
        dirtRelief+=beach*(.012*scatter+.019*wrack*runoff)+matRelief*(1.-beach);
        roughnessFactor-=.07*toe+.051*tread+.035*moist+.046*worn;
        roughnessFactor=mix(roughnessFactor,.74,outcrop);
        roughnessFactor=clamp(roughnessFactor-.37*damp-.09*clay,.21,1.);
        roughnessFactor=mix(roughnessFactor,.165,swash);
        dirtRelief*=1.-.96*swash;
        #ifdef ATTIC_TERRACE
          // Red is sampled by the built-in ambient occlusion chunk.
          // Reuse the same sampler for the polished sandal impressions.
          float polish=1.-texture2D(aoMap,vAoMapUv).g;
          dirtRelief=dirtRelief*(1.-.41*compacted)-.009*polish;
          roughnessFactor-=.72*polish;
          diffuseColor.rgb*=1.-.31*polish;
        #endif
        float relief=mix(mix(dirtRelief,ledge,outcrop),rockRelief,cliff);
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
        vec3 r=cross(b,normal),t=cross(normal,a);
        float det=dot(a,r);
        normal=normalize(normal-sign(det)*(dFdx(relief)*r+dFdy(relief)*t)/max(abs(det),1e-6));
        vec3 detail=mat3(viewMatrix)*vec3(slopeDetail.x,0.,slopeDetail.y);
        normal=normalize(normal+detail-normal*dot(normal,detail));
      }`).replace('#include <fog_fragment>',`
      #if defined(USE_FOG) && defined(FOG_EXP2)
        // Keep the city fog at street distances. Thin the dusty boundary
        // layer up the slopes, integrating an exponential density between
        // the eye and the ridge. Preserve the denser rain and mist response.
        float rangeM=length(vViewPosition);
        float farWeight=smoothstep(700.,2400.,rangeM);
        float heightM=-(vViewPosition*mat3(viewMatrix)).y;
        float climb=max(0.,heightM)/850.;
        float column=climb>.001?(1.-exp(-climb))/climb:1.-.5*climb;
        float optical=fogDensity*mix(vFogDepth,rangeM*column,farWeight);
        float airDepth=optical*optical/(1.+farWeight*1.29*optical);
        gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,exp(-airDepth));
      #else
        #include <fog_fragment>
      #endif`);
  };
  return m;
}

export function terraceSurface(compile,contact){
  // The landscape's compile hook owns the shared texture bindings.
  // Copy the hook before any per-material sunlight or GI hooks.
  const m=new T.MeshStandardMaterial({vertexColors:true,aoMap:contact,roughness:.92});
  m.name='Pnyx · compacted hillside';
  m.defines.ATTIC_TERRACE=1;
  m.onBeforeCompile=compile;
  return m;
}

export class AthensGLEngine {
  constructor({width,height,canvas,params=new URLSearchParams(location.search)}){
    this.params=params;this.width=width;this.height=height;
    this.dateSpec={...DEFAULT_DATE_406BCE};this.time=0;this.clock={value:0};this.updates=[];
    this.backendName='WebGL 2';this.floatingOrigin=new FloatingOrigin(512);
    this.scene=new T.Scene();this.worldRoot=new T.Group();this.worldRoot.name='athens-world-root';
    this.origin={value:this.worldRoot.position};
    this.cityShadow=params.get('cascade')==='0'?null:cityShadow(params.get('quality')==='ultra'?3072:2048);
    this.daylight=createDaylight(this.origin,params.get('clouds')!=='0',this.cityShadow);
    this.camera=new T.PerspectiveCamera(44,width/height,.12,20000);
    this.camera.position.set(-218,128,38);
    this.scene.fog=new T.FogExp2(0x9ab3c6,.00035);
    this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false});
    this.renderer.toneMapping=T.NoToneMapping;this.renderer.outputColorSpace=T.SRGBColorSpace;
    if(!canvas)document.body.appendChild(this.renderer.domElement);
    this.ultra=params.get('quality')==='ultra';
    this.resize(width,height);
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate=false;
    this.sunLight=new T.DirectionalLight();this.sunLight.castShadow=true;
    const shadow=this.sunLight.shadow;
    shadow.mapSize.setScalar(this.ultra?4096:2048);
    shadow.bias=-.000054;shadow.normalBias=.021;shadow.radius=1.68;
    this.hemiLight=new T.HemisphereLight(0x9ec8ff,0xe8b47a,.45);
    this.scene.add(this.camera,this.worldRoot,this.sunLight,this.sunLight.target,this.hemiLight);
    this.lastAnchor=new T.Vector3(1e6,1e6,1e6);this.lastShadow=-1;
    this.cameraTarget=new T.Vector3();this.sunDir=new T.Vector3();
    this.batchPass=createBatchPass(this.sunLight,this.camera);
    this.scene.onBeforeRender=this.batchPass.beforeRender;
    this.scene.onAfterRender=this.batchPass.restore;
    this._prepareVisible=o=>{
      if(!o.isMesh||o===this.atticSky?.mesh)return;
      this._prepareMesh(o);
      if(o.castShadow){
        // The streamer can replace a distant batch without changing its
        // count. Include the geometry as well as the object in the key.
        this._casterKey=Math.imul(this._casterKey^o.id,16777619)^o.geometry.id;
        const movingCart=o.parent?.name?.startsWith('athens-traffic:ox-cart-');
        if((!this._movingShadow||!this._liveShadow)&&(o.customDepthMaterial||o.isSkinnedMesh||o.morphTargetInfluences||movingCart)){
          if(!o.isInstancedMesh||o.count>0||o.userData.hasShadowCaster){
            const liveCaster=o.isSkinnedMesh||o.morphTargetInfluences||movingCart||
              !!o.userData.hasShadowCaster||!!o.geometry.attributes.aCitMotion||!!o.material?.userData?.citizen;
            if(!this._movingShadow||liveCaster){
              // A first-frame object may not yet have a valid world matrix.
              // Treat it as moving until its first draw has supplied bounds.
              const bounds=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere;
              const frustum=shadow.getFrustum();
              if(!bounds||o.matrixWorldNeedsUpdate||
                (frustum.intersectsObject(o)&&(!o.userData.hasShadowCaster||o.userData.hasShadowCaster(frustum)))){
                this._movingShadow=true;
                if(liveCaster)this._liveShadow=true;
              }
            }
          }
        }
      }
      if(o.userData.filteredTrees)this.batchPass.batches.push(o);
      else if(!o.children.length && !o.isSkinnedMesh && !o.morphTargetInfluences &&
        (o.isInstancedMesh ? o.userData.occludePlacements||o.userData.actorEnvelope :
          o.name==='Parthenon:timber'||(o.geometry.index?.count??o.geometry.attributes.position?.count)>3000))
        this.batchPass.solids.push(o);
    };
    this.converted=new WeakMap();this.batched=new WeakSet();this.readyMaterials=new WeakSet();this.streetCells=new WeakSet();
    this.setViewMode('lookout');
  }
  async init(){
    const {renderer,scene,camera,sunLight:sun,worldRoot,params}=this;
    const [textures,sky,gi,roomContacts]=await Promise.all([
      plates(),loadPhotographicSkyAssets(),loadIrradiance(this.origin),
      params.get('gi')==='0'?null:loadRoomContacts(),
    ]);
    this.textures=textures;this.gi=gi;
    textures.footfall=withMeadow(streetImpressions());
    scene.userData.athensSky=sky.bgTexture;
    this.atticSky=createAtticSky(sky.bgTexture,weather);
    scene.add(this.atticSky.mesh);
    this._hasPhotographicBg=!!sky.bgTexture;
    scene.environment=sky.hdrTexture;this.sky=sky;
    this.terrain=landscape(textures,this.origin);
    this.terrain.userData.tideClock=this.clock;
    this._landscapeShader=this.terrain.onBeforeCompile;
    this.finishes=createGLFinishes({textures,roomContacts,wetness:weather.wetness,origin:this.origin,clock:this.clock,
      night:weather.nightFactor,polychromy:POLYCHROMY_LEVEL});
    this.water=createGLWater({renderer,scene,camera,sun,worldRoot,sky:this.atticSky});
    const options={enabled:params.get('post')!=='0',weather,dynamic:!this.ultra&&params.get('dynamic')!=='0'};
    for(const k of ['ssao','contact','shafts','bloom','taa','adaptive','distortion','air','contrast'])if(params.get(k)==='0')options[k]=false;
    if(params.get('motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)options.distortion=0;
    this.post=createGLOptics({renderer,scene,camera,sun,options});
    this.setSolarHour(this.dateSpec.localSolarHour);
    this.stats={bakes:gi.stats,water:this.water.stats,visibility:this.batchPass.stats};
    if(params.get('profile')==='1')this.stats.stages={};
    console.info('[Athens] Three r'+T.REVISION+' • WebGL 2, '+gi.stats.reduce((n,r)=>n+r.probes,0)+' directional probes, '+(this.post.hdr?'FP16':'RGBA8'));
  }
  setSolarHour(hour){
    this.dateSpec.localSolarHour=hour;this.skyState=computeAthensSkyState(this.dateSpec);
    const {dir,altitudeDeg}=this.skyState.sun,cal=updateSkyFromSolarAltitude(dir,altitudeDeg);
    const night=cal.nightT>.5;
    this.sunDir.fromArray(night?this.skyState.moon.dir:dir);
    this.sunDir.y=Math.max(this.sunDir.y,.06);this.sunDir.normalize();
    this.sunLight.color.copy(cal.sunColor);
    if(night)this.sunLight.color.setHex(0x8baff3);
    this._baseDaySunIntensity=night?.23:cal.sunIntensity*.84;
    this._baseBgIntensity=.045+1.37*cal.dayT;
    this._dayFactor=cal.dayT;this._nightFactor=cal.nightT;
    this.hemiLight.intensity=.15+cal.dayT*.35;
    this.scene.backgroundRotation.y=this.scene.environmentRotation.y=this.atticSky.setSun(this.skyState,cal);
    this.scene.environmentIntensity=.045+.19*cal.dayT;
    this.scene.fog.color.copy(cal.fogColor);
    this.sunLight.intensity=this._baseDaySunIntensity;
    this.scene.backgroundIntensity=this._baseBgIntensity;
    this._shadowsDirty=true;this.post?.reset();this.water?.reset();
  }
  resize(w,h){
    this.width=w;this.height=h;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    const limit=this.ultra?8294400:2073600;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,Math.sqrt(limit/(w*h))));
    this.renderer.setSize(w,h,false);this.post?.reset();
  }
  setViewMode(mode){
    // The controller reports its mode on every step. Only a transition
    // changes the projection and invalidates the temporal history.
    if(this.viewMode===mode)return;
    this.viewMode=mode;
    const street=mode==='street',r=street?51:285;
    Object.assign(this.sunLight.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:street?440:1400});
    this.sunLight.shadow.camera.updateProjectionMatrix();
    this.camera.near=street?.12:.45;this.camera.updateProjectionMatrix();
    this._shadowsDirty=true;this.post?.reset();
  }
  onUpdate(fn){this.updates.push(fn)}
  setRooms(entries){
    this._roomDoors=entries;
    this._shadowDoorAngles=new Float32Array(entries.length).fill(-1);
    if(this.params.get('horizon')!=='0'){
      const temple=this.worldRoot.getObjectByName('Parthenon');
      this.batchPass.terrain=roomVisibility(entries,this.worldRoot,this.batchPass.terrain,temple);
    }
  }
  addWorld(obj,{outsideTemple=false}={}){
    if(outsideTemple)this.batchPass.exterior.add(obj);
    partitionStreets(obj);
    // Set the defaults before the city streamer indexes its shadow casters.
    obj.traverse(o=>{
      this.cityShadow?.collect(o);
      if(!o.isMesh)return;
      const shell=/^neighborhoods:arch\d+-(roof|wall):/.test(o.name);
      const terrain=/^terrain-(core|macro)-/.test(o.name);
      if(!this.batchPass.terrain&&o.name.startsWith('terrain-core-')&&this.params.get('horizon')!=='0'){
        this.batchPass.terrain=terrainHorizon(o.geometry.attributes.position,this.worldRoot);
      }
      // The roads builder disables shadows for flat strips. The dedications,
      // lamps and vessels standing above them still need contact shadows.
      const prop=/^(?:tripods-(?:prize-|choregic-|bronze-brazier|marble-street-benches|overhead-)|athens-street-amphorae|r38:street-agora-amphorae|r46:district-(?:racked-)?amphora|athens-decree-stelai|acropolis:(?:votive-|honorific-|statue-)|acropolis-ded:(?:stepped-base-offerings|offering-table-vessels))/.test(o.name);
      const furniture=castsStreetShadow(o.name);
      if(furniture)this.streetCells.add(o);
      o.castShadow=!terrain&&(shell||prop||furniture||(o.userData.castShadow??!o.material.transparent));
    });
    this.worldRoot.add(obj);return obj;
  }
  async precompileShaders(prepareView){
    this.post?.warmMotionTargets?.();
    this.water?.warmTarget?.();
    // Compile the actual offscreen pipeline. WebGLRenderer.compile() alone
    // misses the depth materials and the formats used in the reflection pass.
    const {camera}=this, saved=camera.quaternion.clone(),angle=camera.fov;
    try{
      camera.fov=92;camera.updateProjectionMatrix();
      for(let i=0;i<4;i++){
        camera.quaternion.copy(saved);
        camera.rotateOnWorldAxis(T.Object3D.DEFAULT_UP,i*Math.PI/2);
        camera.updateMatrixWorld();prepareView?.();
        this.renderFrame(0);
        await new Promise(done=>requestAnimationFrame(done));
      }
      // After the cardinal passes have allocated sun.shadow.map and converted
      // visible scene meshes, convert any streamer-hidden or empty-pool meshes
      // without mutating visibility, then warm all waterFinish variants,
      // lit/reflection shaders, shadow depth shaders and one planar mirror capture.
      camera.quaternion.copy(saved);
      camera.updateMatrixWorld();prepareView?.();
      const extra=[];
      this.scene.traverse(o=>{
        if(!o.isMesh||o===this.atticSky?.mesh||!o.geometry||!o.material)return;
        if(o.material!==this.converted.get(o))this._convertMesh(o,true);
        if(!this.batched.has(o)&&o.name.startsWith('athens-fauna:reactive-pigeons-')){
          prepareGLBatch(o);
          this.batched.add(o);
        }
        if(this.converted.has(o))extra.push(o);
      });
      this.water?.warmShaders?.(extra);
    }finally{
      camera.fov=angle;camera.quaternion.copy(saved);camera.updateProjectionMatrix();
      camera.updateMatrixWorld();prepareView?.();
      this._shadowsDirty=true;this.post.reset();this.water.reset();
    }
  }
  _convertMesh(o,prewarm=false){
    if(!o.isMesh||!o.geometry||!o.material||o.material===this.converted.get(o))return;
    let context='';
    for(let q=o.parent;q;q=q.parent)context=(q.name||'')+'/'+context;
    if(!this.water.register(o,context)){
      const terrain=o.name.startsWith('terrain-core-')||o.name.startsWith('terrain-macro-');
      const outcrop=o.name==='acropolis-south-cliff-terraced-sculpt'||
        o.name.startsWith('acropolis-rim-cliff-');
      const target=source=>{
        const terrace=o.name==='pnyx:earth'&&source.aoMap&&o.geometry.attributes.uv1&&o.geometry.attributes.color;
        const m=terrain||outcrop?this.terrain:
          terrace?(this._terrace??=terraceSurface(this._landscapeShader,source.aoMap)):
          this.finishes.convert(source,o,context);
        if(!this.readyMaterials.has(m)){
          if(this.params.get('gi')!=='0')this.gi.attach(m);
          this.daylight?.attach(m);
          this.readyMaterials.add(m);
        }
        return m;
      };
      o.material=Array.isArray(o.material)?o.material.map(target):target(o.material);
      if(!prewarm){
        // GLB furniture can arrive after addWorld and streamer indexing.
        // Never override a streamer's distance decision for an indexed cell.
        o.castShadow=!terrain&&!o.material.transparent&&(o.castShadow||
          (castsStreetShadow(o.name)&&!this.streetCells.has(o)));
      }else if(terrain||o.material.transparent){
        o.castShadow=false;
      }
      o.receiveShadow=o.userData.receiveShadow??!o.name.startsWith('terrain-macro-');
    }
    this.converted.set(o,o.material);
  }
  _prepareMesh(o){
    if(!o.isMesh)return;
    const needsConvert=o.material!==this.converted.get(o);
    if(needsConvert)this._convertMesh(o,false);
    if(this.batched.has(o)&&!needsConvert)return;
    if(!this.batched.has(o)){
      if(o.name==='acropolis:photogrammetry-coast_land_rocks_02-talus'&&this.params.get('talus')!=='0'){
        distantTalus(o).then(tier=>{
          if(tier)registerDistantGeometry(o,tier.geometry,tier.settings);
        }).catch(error=>console.warn('Using full limestone scan',error));
      }
      prepareGLBatch(o);
      this.batched.add(o);
    }
  }
  _updateShadow(){
    const street=this.viewMode==='street',dist=street?202:680;
    const p=this.cameraTarget.copy(this.camera.position);
    // A snapped, camera-relative near map keeps filtered shadow edges still.
    const distance=p.distanceToSquared(this.lastAnchor);
    if(distance>(street?16:512)||this._shadowsDirty){
      const u=this.sunLight.shadow.camera.right*2/this.sunLight.shadow.mapSize.x;
      alignShadow(p,this.worldRoot.position,this.sunDir,u);
      this.lastAnchor.copy(p);
      this.sunLight.position.copy(p).addScaledVector(this.sunDir,dist);
      this.sunLight.target.position.copy(p);
      this._shadowsDirty=true;
    }
    // Static sunlight is cached in world space. Rebuild on projection and
    // solar changes, or when moving subjects need a new silhouette.
    // Keep the moving cadence when a silhouette can change. In an empty
    // stone interior, turning the eye leaves the light's image unchanged.
    // Refresh periodically for changes outside the streamer's ownership.
    const live=(this.cityStats?.people||this.cityStats?.animals)&&(this._liveShadow!==undefined?this._liveShadow:true);
    const changed=this._movingShadow||this._lastCasterKey!==this._casterKey;
    // Door leaves rotate on their parents. The caster IDs are constant,
    // so compare to the pose actually in the light map, even after a
    // reversal or stop and with the optional horizon culler disabled.
    const doors=this._roomDoors;
    let swinging=false;
    if(doors)for(let i=0;i<doors.length;i++){
      if(Math.abs((doors[i].doorOpenT??0)-this._shadowDoorAngles[i])>.0001){
        swinging=true;break;
      }
    }
    const cadence=live||swinging ? .08 : changed ? (street ? .25 : .75) : 1.5;
    if(this._shadowsDirty||this.time-this.lastShadow>cadence){
      this.renderer.shadowMap.needsUpdate=true;this.lastShadow=this.time;this._shadowsDirty=false;
      this._lastCasterKey=this._casterKey;
      if(doors)for(let i=0;i<doors.length;i++)this._shadowDoorAngles[i]=doors[i].doorOpenT??0;
    }
  }
  renderFrame(dt=0,controls=null){
    const stages=this.stats?.stages;
    const start=stages?performance.now():0;
    this.time+=dt;this.clock.value=this.time;
    if(this.floatingOrigin.update(this.camera,this.worldRoot,controls)){
      this._shadowsDirty=true;this.post.reset();this.water.reset();
    }
    for(const f of this.updates)f(this.time,dt);
    const rain=weather.rainIntensity.value;
    this.sunLight.intensity=this._baseDaySunIntensity*(1-.56*rain);
    this.daylight?.update(this.sunDir,rain,this.sunLight.intensity);
    this.cityShadow?.update(this.renderer,this.sunDir,this.sunLight.intensity);
    this.scene.backgroundIntensity=this._baseBgIntensity*(1-.48*rain);
    this.scene.fog.density=.00036+weather.mistBoost.value*.0011+rain*.00038;
    this.gi.uniforms.agDay.value=(.06+this._dayFactor*(.63+.14*rain))*(1-.42*rain);
    const prepare=stages?performance.now():0;
    this.batchPass.batches.length=this.batchPass.solids.length=0;
    this._movingShadow=false;
    this._liveShadow=false;
    this._casterKey=2166136261;
    this.scene.traverseVisible(this._prepareVisible);
    this._updateShadow();this.camera.updateMatrixWorld();
    this.batchPass.projection.copy(this.camera.projectionMatrix);
    try{
      const reflect=stages?performance.now():0;
      this.water.update(dt);
      const draw=stages?performance.now():0;
      this.post.render(dt,stages);
      if(stages){
        stages.update=prepare-start;
        stages.prepare=reflect-prepare;
        stages.water=draw-reflect;
        stages.draw=performance.now()-draw;
        stages.shadow=this.lastShadow===this.time;
        stages.actorTrianglesSkipped=this.batchPass.stats.actorTrianglesSkipped;
      }
    }finally{
      this.batchPass.restore();
    }
  }
  dispose(){
    this.post.dispose();this.water.dispose();this.gi.dispose();this.finishes.dispose();
    this.atticSky.dispose();
    for(const texture of Object.values(this.textures))texture.dispose();
    this.sky.bgTexture?.dispose();this.sky.hdrTexture?.dispose();this.terrain.dispose();
    this._terrace?.dispose();this.cityShadow?.dispose();
    this.sunLight.shadow.dispose();this.renderer.dispose();
  }
}
