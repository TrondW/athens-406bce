import {inTurn} from './gl-laid.js';
import {at as addressOf} from './address.js';
import {loadCivicCharts} from '../world/civic-ground.js';
import {loadSolidGround,groundPlant,rooted} from '../world/solid-ground.js';
import {rememberUniforms} from './uniform-memory.js';
import {rememberLights} from './light-memory.js';
import {sortByProgram} from './by-program.js';
import {alike} from './alike.js';
import {shareShaders} from './shared-shaders.js';
import {keepPrograms,slowly} from './shader-store.js';
import {light} from '../ui/fit.js';
import {createPictureRest} from './rest-pictures.js';
import {logDraws} from './pipeline-log.js';
import {placeSteps} from './still-matrices.js';
import {plainFields,plainFunctions,plainUniforms} from '../world/plain-layout.js';
import {slimLater,slimSome} from './slim-nodes.js';
import {keepCold} from './cold-store.js';
import {session} from './session.js';
import {createLateShaders} from './late-shaders.js';
import {fieldAtlas,coverSpan} from '../world/field-cover.js';
import {land as landYear} from '../plants/year.js';
import {greenChart,greenFunctions,greenTurf,seasonUniform,yearSurface} from '../world/green-ground.js';
import {rootShade} from '../world/root-shade.js';
import {streetImpressions} from '../materials/street-impressions.js';
import {withMeadow,meadowSurface} from '../materials/meadow.js';
import {civicZones} from '../world/civic-ground.js';
import {riverMaskGLSL} from '../materials/river-mask.js';
import {groundArrays,groundLayers,groundLayerFunctions,summitRock} from '../materials/ground-layers.js';
import {streetMode,streetSurface} from '../materials/street-surface.js';
import {hillFunctions,hillSurface} from '../world/hill-relief.js';
import {cityShadow} from './gl-city-shadow.js';
import {livingShadows} from './live-shadow.js';
import {createFarForms} from './gl-far-forms.js';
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
import {createRoomReach} from './room-reach.js';
import {heightAt} from '../world/athens_heightfield.js';
import {createGLFinishes} from '../materials/gl-finish.js';
import {createFires} from '../materials/gl-fires.js';
import {wallLight} from '../materials/fire-kit.js';
import {loadIrradiance} from './gl-irradiance.js';
import {roomContactMaps} from './gl-room-contact.js';
import {createGLOptics} from './gl-optics.js';
import {createAtticSky,airTint} from './gl-sky.js';
import {createCloudDome} from './gl-clouds.js';
import {setLight} from './sun-and-shade.js';
import {createSkyLight} from './gl-skylight.js';
import {createMirror} from './gl-mirror.js';
import {createPuddles} from './gl-puddles.js';
import {attachOwnNormal} from './gl-own-normal.js';
import {createMovers} from './gl-movers.js';
import {alignShadow,createDaylight} from './gl-daylight.js';
import {terrainHorizon} from './gl-horizon.js';
import {partitionStreets} from './gl-sections.js';
import {roleOf,within} from './roles.js';
import {createSightTests} from './gl-hidden.js';
import {createBatchPass,lightenShadows,prepareGLBatch,registerDistantGeometry} from './gl-batches.js';
import {distantTalus} from './gl-talus.js';
import {roomVisibility} from './gl-rooms.js';
import {createGLWater} from './gl-water.js';
import {declareFinish} from '../materials/finish.js';

// The textures are there at once and `ready` says when their pictures have come.
function plates(){
  const loader=new T.TextureLoader();
  const {ready:layers,...ground}=groundArrays(),coming=[layers];
  const list=Object.fromEntries(['earth','marble','plaster','stone'].map(key=>{
    let texture;coming.push(new Promise((yes,no)=>{texture=loader.load(addressOf(new URL('../data/finishes/'+key+'.webp',import.meta.url).href),yes,undefined,no)}));
    texture.name='Athens · '+key;
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
    texture.anisotropy=4;
    return [key,texture];
  }));
  return {textures:Object.assign(list,ground),ready:Promise.all(coming)};
}

// The film page dries the plain to its late-summer colours.
const filmGround=new URLSearchParams(globalThis.location?.search??'').get('crowd')==='film';

export function landscape(textures,origin,cliff=getPbrSet('marble_cliff_01'),plan=approachTexture()) {
  const m=new T.MeshStandardMaterial({roughness:.91});
  m.userData.tideClock={value:0};
  // Terrain is loaded in parallel with the engine. Defer the plot bake
  // until the shared ground mesh and elevation sampler are available.
  const air=m.userData.air={airToward:{value:new T.Color()},airSide:{value:new T.Color()},airAway:{value:new T.Color()},sunBearing:{value:new T.Vector2(1,0)}};
  const roots=m.userData.grassContacts=rootShade();
  let crops,revision;
  m.addEventListener('dispose',()=>{crops?.dispose();crops=null;roots.map.dispose()});
  m.name='Attica · limestone, thyme and compacted earth';declareFinish(m,{kind:'earth'});
  m.onBeforeCompile=s=>{
    const camp=campTexture();
    if(!crops||revision!==camp.version){
      crops?.dispose();
      crops=fieldAtlas(camp);
      revision=camp.version;
    }
    Object.assign(s.uniforms,air,{arGravel:{value:textures.earth},arKarst:{value:textures.stone},arPlan:{value:plan},
      arCliff:{value:cliff.map},arCracks:{value:cliff.armMap},
      arGround:{value:textures.ground},arRelief:{value:textures.relief},
      arCampScale:{value:new T.Vector2(camp.image.width/crops.image.width,camp.image.height/crops.image.height)},
      arGrass:{value:roots.map},arGrassOrigin:{value:roots.origin},arCampBounds:{value:campBounds},arTide:m.userData.tideClock,
      arFields:{value:crops},arFootfall:{value:textures.footfall},arRoot:origin,...plainUniforms(),arSeason:seasonUniform,arYear:landYear,arWet:weather.wetness,arBounds:{value:new T.Vector3(originX,originZ,planSpan)}});
    // Cliffs know the ground they rise from: its normal and their height above it.
    // A mesh without the attribute reads (0,0,0,1).
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 footing;varying vec4 vFooting;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFooting=footing;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 vFooting;
      ${riverMaskGLSL}
      ${airTint}
      ${hillFunctions}
${greenFunctions}
      ${groundLayerFunctions}
      ${plainFunctions}
      uniform sampler2D arGravel,arKarst,arPlan,arCliff,arCracks;
      // The cracks in the photograph of the cliff are black as ink and a hand wide at our size.
      // They come up to rock in shade; their depth is the relief's business.
      vec3 arUnink(vec3 c,float mean){float l=dot(c,vec3(.30,.50,.20))/mean;return c+mean*vec3(1.,.93,.84)*max(0.,.74+.15*l-l)*smoothstep(.90,.62,l);}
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
      uniform float arWet,arTide,arSeason;
      float arTurfed=0.;
      // A map drawn long along the beds keeps only its broad tones. Its
      // finest grain would turn into brush strokes close by.
      vec4 arBroad(sampler2D map,vec2 at,float least){
        vec2 a=dFdx(at),b=dFdy(at);
        return textureLod(map,at,max(least,.5*log2(max(dot(a,a),dot(b,b)))+log2(float(textureSize(map,0).x))));
      }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 pos=cameraPosition-arRoot-vViewPosition*mat3(viewMatrix);
        vec3 n=normalize(normal*mat3(viewMatrix));
        vec2 p=pos.xz;
        // Where the rock comes out of the slope it is still that slope: same lie,
        // same soil. It frees itself over some decimetres, sooner here than there.
        // Without this the two meshes met along the edges of their triangles.
        if(dot(vFooting.xyz,vFooting.xyz)>.1){
          float free=clamp(.8*vFooting.w/(.22+1.5*smoothstep(.25,.80,ahNoise(p*.55+.4*pos.y)*.65+.35*ahNoise(p*2.7+3.)))/mix(.14,1.,smoothstep(.35,.80,n.y)),0.,1.); // no soil clings to an upright face
          free*=free*(3.-2.*free);
          // Broken limestone has planes. With smooth normals alone it hung like cloth.
          vec3 plane=normalize(cross(dFdx(pos),dFdy(pos)));plane*=sign(dot(plane,n)+1e-5);
          n=normalize(mix(normalize(vFooting.xyz),normalize(mix(n,plane,.30)),free));
          normal=normalize(mat3(viewMatrix)*n);
        }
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
        float groundContact=.34*chart.r+.24*smoothstep(.45,1.,chart.r);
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
        ${greenChart}
        // Blend both strikes on a bend. Each uses the same vertical datum
        // and bedding angle, so an oblique wall cannot acquire a UV seam.
        float face=smoothstep(.23,.77,abs(n.x)/(abs(n.x)+abs(n.z)+.0001));
        // Only the broad folds displace the beds. The fine soil grain
        // would shear the exposed faces by metres on a near-vertical cut.
        float fold=textureLod(arKarst,p*.053,5.).g;
        float bed=pos.y+.068*p.x-.029*p.y+1.27*(fold-.3);
        vec2 south=vec2(pos.x,bed)*vec2(.092,.114);
        vec2 east=vec2(-pos.z,bed)*vec2(.092,.114);
        float brightness=max(.07,textureLod(arCliff,vec2(.5),14.).g);
        vec3 scan=arUnink(mix(texture2D(arCliff,south).rgb,texture2D(arCliff,east).rgb,face),brightness);
        vec2 mineral=mix(texture2D(arCracks,south).rg,texture2D(arCracks,east).rg,face);
        float mass=texture2D(arKarst,vec2(pos.x+.51*pos.z,bed)*.022).g;
        float trace=arBroad(arKarst,vec2(pos.x-.63*pos.z,bed)*vec2(.114,.29),3.).g;
        // Stone grain at its own size, the same along the beds and across.
        float grain=mix(texture2D(arKarst,vec2(pos.x,bed)*.71),texture2D(arKarst,vec2(-pos.z,bed)*.71),face).g;
        float joint=clamp(1.-mineral.x,0.,1.);
        vec3 weathered=clamp(scan/brightness,vec3(.16),vec3(1.96));
        vec3 rock=mix(vec3(.227,.172,.124),vec3(.484,.433,.378),smoothstep(.11,.53,mass));
        rock*=mix(vec3(1.),weathered,.72)*(.79+.59*trace)*(1.-.49*joint);
        float walls=plTown(p),town=max(walls,1.-smoothstep(475.,990.,length(p-vec2(-100,-160))));
        float cliff=smoothstep(.20,.46,1.-n.y);
        // Grey weathered limestone in uneven beds, with dark water
        // stains running down the face and deep shadow in the open joints.
        float bedLine=arBroad(arKarst,vec2((pos.x+.7*pos.z)*.017,bed*.23),5.).g;
        float stain=arBroad(arKarst,vec2((pos.x+.7*pos.z)*.13,pos.y*.021),5.).g;
        float shelfRock=smoothstep(.40,.56,bedLine);
        rock=mix(rock,rock.ggg*vec3(1.12,1.02,.90),.55);
        rock*=(.68+.44*shelfRock)*(1.-.42*smoothstep(.46,.68,stain));
        rock*=1.-.45*smoothstep(.35,.8,joint);
        // Broken patches a metre or two wide hold the face together from afar.
        float crag=mix(texture2D(arKarst,vec2(pos.x+.21*bed,bed-.17*pos.x)*.121),texture2D(arKarst,vec2(-pos.z+.21*bed,bed+.17*pos.z)*.121),face).g;
        rock*=(.70+.63*grain)*(.50+.93*crag)*vec3(.90,.93,.97);
        // A second, oblique patch breaks up the mirrored metre-scale tile.
        // Broad pockets of ochre and stubble follow the hillside. Keep the
        // dry grass out of worn door paths and the packed civic ground.
        vec2 crossSlope=mat2(.177,.112,-.112,.177)*p;
        float patchTone=texture2D(arGravel,crossSlope).g-.307;
        float chips=texture2D(arKarst,crossSlope*3.71).g-.478;
        float cover=clamp(.72*town*(1.-.85*zone.r)+chart.g+.65*chart.r,0.,1.);
        float parched=smoothstep(.171,.51,.325+.65*(sunburn-.307)+.41*(tuft-.478)+.63*patchTone-.76*seam);
        ${filmGround?'parched=mix(parched,min(1.,.62+.5*parched),1.-town);':''}
        float scatter=smoothstep(.035,.240,chips+.43*patchTone-.095*cover+.48*drift);
        float loose=(1.-chart.g)*(.28+.72*bank);
        float chipsInSun=smoothstep(.42,.68,scree.g);
        // Feet press a shallow track between the landing and the road.
        // Drier limestone crumbs catch along its margins. Modulate the
        // worn edge with the existing grain so it does not read as paint.
        float walked=chart.g*clamp(.98+.42*patchTone+.30*chips,.71,1.20);
        float tread=smoothstep(.15,.79,walked);
        float fringe=smoothstep(.035,.26,walked)*(1.-smoothstep(.26,.57,walked));
        // Paths on bare earth remain visible even when no road ribbon
        // crosses a courtyard. Press and rim are paired heights. The
        // horizontal storm wash collects against the sheltered footing.
        vec2 approach=mat2(.8,.6,-.6,.8)*p+vec2(.53*drift,.77*seam);
        vec2 marks=texture2D(arFootfall,approach/vec2(12.8,25.6)).rg;
        float useLevel=clamp(.19*town+.93*walked+.42*chart.r,.0,1.);
        float toe=marks.r*useLevel,gritLip=marks.g*(.39+.61*useLevel);
        float apron=smoothstep(.03,.52,chart.r+.16*fringe);
        float runoff=smoothstep(-.08,.15,patchTone+.6*chips+.7*drift);
        float moist=apron*(.28+.72*runoff)*(1.-.54*tread);
        float sweep=fringe*(.4+.6*bank)*(.63+.4*runoff);
        // Wind scours the packed centre of a walk and drops little
        // windrows on the lee side. Keep the dark earth intermittent.
        // The plan is in metres and the streaks follow the actual door
        // paths, including the turn at the bottom of a flight.
        float worn=tread*(1.-.69*apron)*(.48+.52*runoff);
        float rill=fringe*smoothstep(-.08,.105,.57*chips-patchTone-.8*drift);
        float catchment=moist*(1.-.64*tread);
        float limeDust=(1.-runoff)*fringe*smoothstep(.31,.53,grit.g+.19*chips);
        // Break the broad, even tone between houses. Ochre clay shows
        // through the gravel in patches. The pale, crushed stone survives
        // on the shoulders of the same deposits, away from foot traffic.
        float clayLine=.76*seam+.51*patchTone-.67*drift+.16*(tuft-.478);
        float clay=smoothstep(.012,.117,clayLine)*(1.-.68*tread);
        float chalk=smoothstep(-.025,.021,clayLine)*(1.-smoothstep(.021,.064,clayLine));
        float gritBand=chalk*loose*smoothstep(-.048,.117,chips-.34*seam);
        vec3 land;vec2 slopeDetail=vec2(0.);
        float fine=(1.-smoothstep(11.,46.,length(vViewPosition)))*(1.-cliff);
        ${meadowSurface}
        ${groundLayers}
        ${greenTurf}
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
        if(walls<.99&&district>940.&&district<4100.&&pos.y>.4){
          vec2 field=textureGrad(arFields,fieldUV,fieldDx,fieldDy).rg;
          float weight=smoothstep(.4,2.6,pos.y)*(1.-.75*gtTurf)*(1.-tread)*(1.-smoothstep(3600.,4060.,district))*(1.-walls);
          float stubble=field.r*weight*clamp(.91+patchTone+.81*drift,.5,1.15);
          float ears=field.g*weight;
          float remote=smoothstep(69.,157.,length(vViewPosition));
          vec3 cutLand=mix(vec3(.088,.088,.037),vec3(.253,.157,.065),parched);
          land=mix(land,cutLand*(.72+1.34*soil.g+.63*drift),stubble*.48);
          land*=1.-(.32*ears+.086*stubble)*(1.-remote);
          land=mix(land,vec3(.436,.324,.147)*(.57+sunburn+.71*drift),ears*remote*.74);
        }
        #endif
        #ifndef ATTIC_TERRACE
        ${plainFields}
        #endif
        // Bare limestone on the summit, worn by feet and cut by masons.
        float outcrop=0.,ledge=0.;
        if(summit>0.){
          ${summitRock}
        }
        float riverBed=arRiverMask(p);
        land=mix(land,soil*vec3(.72,.69,.61),riverBed);
        matRelief*=1.-riverBed;
        land=mix(land,rock,cliff);
        // Beyond the cultivated plain, expose limestone ribs above the
        // scrub. The broad stone sample spans a whole spur and stays
        // legible after the metre-scale maps have reached their last mip.
        float basin=smoothstep(1200.,6400.,length(p));
        // Piraeus and the road to it are trodden, farmed lowland. Keep the
        // eye-level soil there, 8 km from the origin of this blend.
        vec2 toPort=vec2(-5700.,3180.),fromTown=p-vec2(-900.,420.);
        float along=clamp(dot(fromTown,toPort)/dot(toPort,toPort),0.,1.);
        basin*=smoothstep(mix(400.,1500.,along),mix(1100.,2700.,along),length(fromTown-along*toPort));
        #ifndef ATTIC_TERRACE
        basin*=1.-.82*plWorked;
        #endif
        if(basin>0.){
          vec2 stratum=vec2(p.x+.51*p.y,pos.y*2.6+.18*p.y-.07*p.x);
          float shelf=textureLod(arKarst,stratum*.00148,4.).g;
          float slope=1.-n.y;
          float bare=smoothstep(.035,.24,slope+.72*(shelf-.45)+.07*smoothstep(300.,900.,pos.y));
          vec3 scrub=vec3(.074,.091,.055)*(.48+1.73*sunburn);
          vec3 ridge=mix(scrub,vec3(.36,.31,.252)*(.45+1.25*shelf),bare);
          land=mix(land,ridge,basin);
        }
        ${hillSurface}
        ${yearSurface}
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
        arTurfed=gtTurf;
        diffuseColor.rgb=land*(1.-groundContact)*(1.-arWet*mix(.31,.12,gtTurf));
        roughnessFactor=mix(.92-.032*tread,mix(.90,.98,mineral.g),cliff)-.35*arWet*(1.-.85*gtTurf);
        float rockRelief=.024*weathered.g+.078*trace-.083*joint+.21*mass+.10*shelfRock+.04*stain+.05*grain;
        // Pixel differences of a fine map turn to stripes far away.
        rockRelief*=brSkin*.8/(1.+dot(vViewPosition,vViewPosition)/64.);
        float dirtRelief=gdRelief;
        dirtRelief+=beach*(.012*scatter+.019*wrack*runoff)+matRelief*(1.-beach);
        roughnessFactor-=.07*gdPrint+.051*tread+.035*moist+.046*worn;
        roughnessFactor=mix(roughnessFactor,${filmGround?'.95':'.74'},outcrop);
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
        // Screen differences alias far off; the sampled slopes carry the relief there.
        relief*=1.-smoothstep(9.,26.,length(vViewPosition));
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
        vec3 r=cross(b,normal),t=cross(normal,a);
        float det=dot(a,r);
        normal=normalize(normal-sign(det)*(dFdx(relief)*r+dFdy(relief)*t)/max(abs(det),1e-6));
        vec3 detail=mat3(viewMatrix)*vec3(slopeDetail.x,0.,slopeDetail.y);
        normal=normalize(normal+detail-normal*dot(normal,detail));
        normal=normalize(normal+mat3(viewMatrix)*brTilt);
      }`).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      // Dry stone and dust have no clear film: without this a low sun glints
      // on every slope. Wet ground keeps its shine.
      material.specularF90=mix(.78,.17,smoothstep(.42,.74,roughnessFactor));`).replace('#include <fog_fragment>',`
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
        // Air scatters blue light first. A far ridge loses its reds late
        // and gains sky blue early, so each range is paler than the last.
        vec3 through=exp(-airDepth*mix(vec3(1.),vec3(.80,.98,1.26),farWeight));
        // The haze takes the colour of the sky behind it, so a ridge turns
        // violet when the sun sets on the far side of the plain.
        vec3 veil=mix(fogColor,atticAir(-vViewPosition*mat3(viewMatrix))*vec3(.92,.98,1.06),.35+.65*farWeight);
        gl_FragColor.rgb=mix(veil,gl_FragColor.rgb,through);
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
  m.name='Pnyx · compacted hillside';declareFinish(m,{kind:'earth'});
  m.defines.ATTIC_TERRACE=1;
  m.onBeforeCompile=compile;
  return m;
}

// Sunlit marble near display white, deeper shade, fuller colour.
// The same look as the highlight film, slightly gentler for walking.
const grade={punch:.75,contrast:1.4,bloom:.082};

const shadowPlace=new T.Vector3();
/** The day goes on by a minute or so every few seconds. Only a leap to another hour is a new picture: to forget the last
 *  one each time would show a frame full of grain, over and over. */
export const isLeap=(was,hour)=>Math.abs((hour-was+36)%24-12)>.1;
export class AthensGLEngine {
  constructor({width,height,canvas,params=new URLSearchParams(location.search)}){
    this.params=params;this.width=width;this.height=height;
    this.dateSpec={...DEFAULT_DATE_406BCE};this.time=0;this.clock={value:0};this.updates=[];this._turns=[];
    this.backendName='WebGL 2';this.floatingOrigin=new FloatingOrigin(512);
    this.scene=new T.Scene();this.worldRoot=new T.Group();this.worldRoot.name='athens-world-root';
    this.origin={value:this.worldRoot.position};
    this.cityShadow=params.get('cascade')==='0'?null:cityShadow(params.get('quality')==='ultra'?3072:2048);
    this.daylight=createDaylight(this.origin,params.get('clouds')!=='0',this.cityShadow);
    this.camera=new T.PerspectiveCamera(44,width/height,.12,20000);
    this.camera.position.set(-218,128,38);
    this.scene.fog=new T.FogExp2(0x9ab3c6,.00027);
    this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false});
    if(params.get('uniforms')!=='all'){rememberUniforms(this.renderer.getContext());rememberLights(this.renderer)}
    this.inOrder=params.get('order')==='0'?null:sortByProgram(this.renderer);
    // One shader for single and grouped things. It draws no faster, but a first visit has fewer to translate.
    if(params.get('alike')!=='0')this.renderer.alike=alike;
    // The light version: no picture is wider than 1024 points on the card. three.js draws the larger ones smaller.
    this.light=light();if(this.light)this.renderer.capabilities.maxTextureSize=1024;
    shareShaders(this.renderer.getContext());
    this.programs=params.get('shaderstore')==='0'?null:keepPrograms(this.renderer.getContext());
    if(this.programs&&params.get('shaderlog')==='1')this.programs.log=logDraws(this.renderer.getContext());
    this.coldStore=params.get('cold')==='0'?null:keepCold(this.renderer.getContext(),params.get('cold')==='check');
    // Asking for each program's log stalls the page until it has linked.
    // linkPrograms checks them together once the driver is done.
    this.renderer.debug.checkShaderErrors=params.has('review')||params.get('shaders')==='1';
    this.renderer.toneMapping=T.NoToneMapping;this.renderer.outputColorSpace=T.SRGBColorSpace;
    if(!canvas)document.body.appendChild(this.renderer.domElement);
    this.ultra=params.get('quality')==='ultra';
    // Filming the old crowd has a look of its own; filming the town (`?film=1`)
    // keeps the game's look and only draws full detail farther out.
    this.film=params.get('crowd')==='film';this.farDetail=this.film||params.get('film')==='1';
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
    if(params.get('livingshadow')!=='0')this.livingShadows=livingShadows(this.renderer,this.camera,this.sunLight,this.worldRoot);
    if(params.get('farforms')!=='0'){this.batchPass.farForms=createFarForms({made:a=>this.coldStore?.lone(a)});this.coldStore?.settle((g,n)=>this.batchPass.farForms.settled(g,n));lightenShadows(this.renderer,this.batchPass,this.camera)}
    if(params.get('sight')!=='0'&&!this.film){this.batchPass.sight=createSightTests(this.camera,this.worldRoot);this.scene.add(this.batchPass.sight.hook)}
    this.scene.onBeforeRender=this.batchPass.beforeRender;this.scene.onBeforeRenderSteps=this.batchPass.beforeSteps;
    this.scene.onAfterRender=this.batchPass.restore;
    this._prepareVisible=o=>{
      if(!o.isMesh||o===this.atticSky?.mesh)return;
      // Fires are only noted here and drawn together (gl-fires.js).
      if(o.userData.fireField||this.fires?.is(o)){if(!o.userData.fireField)this.fires.see(o);else if(o.receiveShadow)this._convertMesh(o);return}
      this._prepareMesh(o);
      if(o.castShadow&&!this.livingShadows?.takes(o)){
        // The streamer can replace a distant batch without changing its
        // count. Include the geometry as well as the object in the key.
        this._casterKey=Math.imul(this._casterKey^o.id,16777619)^o.geometry.id;
        const movingCart=o.userData.role?.moves==='cart';
        if((!this._movingShadow||!this._liveShadow)&&(o.customDepthMaterial&&!o.customDepthMaterial.userData.still||o.isSkinnedMesh||o.morphTargetInfluences||movingCart)){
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
          o.userData.role?.occluder==='solid'||(o.geometry.index?.count??o.geometry.attributes.position?.count)>3000))
        this.batchPass.solids.push(o);
      else this.batchPass.others.push(o);
    };
    this.lateShaders=createLateShaders({all:()=>this.renderer.info.programs,asked:this._readPrograms=new WeakSet(),programOf:m=>this.renderer.properties.get(m).currentProgram,
      compile:list=>this.water?.warmShaders?.(list,{picture:false,look:false})});
    this.converted=new WeakMap();this.batched=new WeakSet();this.readyMaterials=new WeakSet();this.streetCells=new WeakSet();
    this.setViewMode('lookout');
  }
  /** With {ahead:true} the caller waits for `this.pictures` itself, before the first drawing. */
  async init({ahead=false}={}){
    const {renderer,scene,camera,sunLight:sun,worldRoot,params}=this;
    const {textures,ready}=plates(),gi=loadIrradiance(this.origin),roomContacts=params.get('gi')==='0'?null:roomContactMaps();
    this.pictures=Promise.all([ready,gi.ready,roomContacts?.ready]);
    this.pictures.catch(()=>{});
    const [sky]=await Promise.all([params.get('ibl')==='0'?loadPhotographicSkyAssets():{},loadCivicCharts(),loadSolidGround(),ahead?null:this.pictures]);
    this.textures=textures;this.gi=gi;
    textures.footfall=withMeadow(streetImpressions());
    this.atticSky=createAtticSky(createCloudDome(renderer),weather);
    scene.add(this.atticSky.mesh);
    this._hasPhotographicBg=!!sky.bgTexture;
    this.sky=sky;
    // ?ibl=0 keeps the fixed midday panorama for comparison.
    this.skyLight=params.get('ibl')==='0'?null:createSkyLight({renderer,sky:this.atticSky});
    scene.environment=sky.hdrTexture??null;
    this.mirror=params.get('ssr')==='0'?null:createMirror();
    this.movers=createMovers();
    this.terrain=landscape(textures,this.origin);
    this.terrain.userData.tideClock=this.clock;
    for(const k of ['airToward','airSide','airAway','sunBearing'])this.terrain.userData.air[k].value=this.atticSky.uniforms[k].value;
    this._landscapeShader=this.terrain.onBeforeCompile;
    this._overcast=new T.Color();
    this.puddles=createPuddles({level:weather.puddleLevel,rain:weather.rainIntensity,origin:this.origin,clock:this.clock});
    this._reaches=createRoomReach(heightAt,this.origin.value);
    this.finishes=createGLFinishes({textures,roomContacts,wetness:weather.wetness,origin:this.origin,clock:this.clock,
      night:weather.nightFactor,polychromy:POLYCHROMY_LEVEL,reaches:o=>this._reaches(o)});
    this.fires=createFires();this.worldRoot.add(this.fires.group);
    for(const o of this.fires.meshes){this.batched.add(o);if(o.material.isShaderMaterial)this.converted.set(o,o.material);else o.receiveShadow=true}
    this.water=createGLWater({renderer,scene,camera,sun,worldRoot,sky:this.atticSky});
    const options={enabled:params.get('post')!=='0',weather,dynamic:!this.ultra&&params.get('dynamic')!=='0',
      mirror:this.mirror?.uniforms,movers:this.movers.uniforms,...(this.film||params.get('grade')==='0'?{}:grade)};
    for(const k of ['ssao','contact','shafts','bloom','taa','adaptive','distortion','air','contrast','motionBlur'])if(params.get(k)==='0')options[k]=false;
    if(params.get('motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)options.distortion=options.motionBlur=0;
    // The offline film averages real sub-frames instead.
    if(this.film)options.motionBlur=0;
    this.post=createGLOptics({renderer,scene,camera,sun,options});
    this.setSolarHour(this.dateSpec.localSolarHour);
    this.stats={get bakes(){return gi.stats},water:this.water.stats,visibility:this.batchPass.stats};
    if(params.get('profile')==='1')this.stats.stages={};
    console.info('[Athens] Three r'+T.REVISION+' • WebGL 2, '+(this.post.hdr?'FP16':'RGBA8'));
  }
  /** Another day: {astronomicalYear,month,day,rise,set}. The hour stays. Null is the late summer of 406. */
  setDate(spec){
    const {localSolarHour}=this.dateSpec;
    Object.assign(this.dateSpec,DEFAULT_DATE_406BCE,{rise:null,set:null},spec,{localSolarHour});
    this.skyState=null;this.setSolarHour(localSolarHour); // the same hour of another day is a new picture
  }
  setSolarHour(hour){
    const leap=!this.skyState||isLeap(this.dateSpec.localSolarHour,hour);
    this.dateSpec.localSolarHour=hour;this.skyState=computeAthensSkyState(this.dateSpec);
    const {dir,altitudeDeg}=this.skyState.sun,cal=updateSkyFromSolarAltitude(dir,altitudeDeg);
    setLight(this,cal);
    this._shadowsDirty=true;if(leap){this.post?.reset();this.water?.reset()}
  }
  resize(w,h){
    this.between?.rest();
    this.width=w;this.height=h;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    const limit=this.ultra?8294400:this.light?1296000:2073600;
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
      if(groundPlant(o))rooted(o);
      const {ground,shadow}=roleOf(o),terrain=ground==='core'||ground==='macro';
      if(!this.batchPass.terrain&&ground==='core'&&this.params.get('horizon')!=='0'){
        this.batchPass.terrain=terrainHorizon(o.geometry.attributes.position,this.worldRoot);
      }
      // The roads builder disables shadows for flat strips. The dedications,
      // lamps and vessels standing above them still need contact shadows.
      if(shadow==='street')this.streetCells.add(o);
      o.castShadow=!terrain&&(!!shadow||(o.userData.castShadow??!o.material.transparent));
    });
    this.worldRoot.add(obj);return obj;
  }
  /** One whole picture in pieces, so that the title goes on answering. */
  async _oneFrame(){
    this.between?.rest();const {post}=this,hold=post.hold;post.hold=true;
    try{await slowly(this.frameSteps(0),20)}finally{post.hold=hold}
  }
  // Drivers link shader programs on several threads, but only while nobody asks
  // for a result. Hand over every program first, then wait without blocking.
  async linkPrograms({picture=true,after=null}={}){
    const root=this.worldRoot,seen=root.visible;
    if(!this.sunLight.shadow.map){
      // One empty frame allocates the shadow map and the sky light. The
      // program variants depend on both.
      root.visible=false;this._shadowsDirty=true;
      try{await this._oneFrame()}finally{root.visible=seen}
      this._shadowsDirty=true;
    }
    const turn=()=>new Promise(done=>setTimeout(done,0));
    const meshes=[];
    this.scene.traverse(o=>{
      if(!o.isMesh||o===this.atticSky?.mesh||!o.geometry||!o.material)return;
      if(o.material!==this.converted.get(o))this._convertMesh(o,true);
      if(!this.batched.has(o)&&roleOf(o).moves==='doves'){
        prepareGLBatch(o);
        this.batched.add(o);
      }
      if(this.converted.has(o))meshes.push(o);
    });
    await turn();
    this.water?.warmShaders?.(meshes,{picture});
    this.renderer.getContext().flush();
    await turn();
    // While the helper draws (shader-worker.js) a question to the card is answered only when it has done, and the page would stand still.
    await after;
    while(this.renderer.info.programs.some(p=>!p.program?.later&&!p.isReady()))await new Promise(done=>setTimeout(done,12));
    const gl=this.renderer.getContext();
    if(!this.renderer.debug.checkShaderErrors)for(const {program,name,vertexShader,fragmentShader} of this.renderer.info.programs){
      if(!program||program.later||gl.getProgramParameter(program,gl.LINK_STATUS))continue;
      const log=[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertexShader),gl.getShaderInfoLog(fragmentShader)].filter(Boolean).join('\n');
      console.error('WebGL program '+name+' failed to link. '+log.slice(0,1200));
    }
  }
  // Hand textures to the graphics card a few at a time, so that none has to be
  // read in on the frame that first shows it.
  async warmTextures(ms=3,least=0){
    const list=new Set(),next=()=>new Promise(done=>requestAnimationFrame(done));
    this.scene.traverse(o=>{for(const m of o.isMesh?[o.material].flat():[])if(m)for(const v of [...Object.values(m),...Object.values(this.renderer.properties.get(m).uniforms??{}).map(u=>u?.value)])
      // Computed textures as well, once they are as large as a picture, and those that only a shader knows (the skins of kin.js).
      if(v?.isTexture&&!v.isRenderTargetTexture&&!v.isExternalTexture&&!v.isDepthTexture&&(!v.isDataTexture||v.image?.width>=256)&&v.image?.width&&v.image.width*v.image.height*(v.image.depth||1)>=least)list.add(v)});
    await next();let start=performance.now();
    for(const t of list){
      this.renderer.initTexture(t);
      if(performance.now()-start>ms){await next();start=performance.now()}
    }
  }
  /** Lets go of the decoded pictures that the card has (rest-pictures.js). In steps. */
  *restPictures(){
    const r=this.renderer,known=r.properties,sent=t=>{const p=known.get(t);return p.__version===t.version?p.__webglTexture:null};
    this.pictureRest??=createPictureRest(r.getContext(),sent); // `pictures` is the promise of the first ones (init)
    const list=new Set(),most=r.capabilities.maxTextureSize;let n=0;
    this.scene.traverse(o=>{for(const m of o.isMesh?[o.material].flat():[])if(m)for(const v of [...Object.values(m),...Object.values(known.get(m).uniforms??{}).map(u=>u?.value)])if(v?.isTexture&&typeof ImageBitmap!=='undefined'&&v.source?.data instanceof ImageBitmap)list.add(v)});yield;
    // Several textures may show one picture. It rests when all of them have it.
    const all=new Map();for(const t of list){let a=all.get(t.source);if(!a)all.set(t.source,a=[]);a.push(t)}
    for(const [source,users] of all)if(users.every(sent)){
      const {width:w,height:h}=source.data,k=Math.min(1,most/Math.max(w,h));
      this.pictureRest.rest(users[0],[Math.floor(k*w),Math.floor(k*h)]);if(++n%6===0)yield;
    }
  }
  /** Link the programs of meshes that join a running city, before they show. */
  async linkMeshes(meshes){
    for(const o of meshes)if(o.material!==this.converted.get(o))this._convertMesh(o,true);
    this.water?.warmShaders?.(meshes.filter(o=>this.converted.has(o)),{picture:false});
    this.renderer.getContext().flush();
    while(this.renderer.info.programs.some(p=>!p.program?.later&&!p.isReady()))await new Promise(done=>setTimeout(done,12));
    for(const o of meshes){this.renderer.properties.get(o.material).currentProgram?.getUniforms();await new Promise(done=>setTimeout(done,0))}
    const pictures=new Set(meshes.flatMap(o=>[o.material].flat()).flatMap(m=>Object.values(m??{})).filter(v=>v?.isTexture&&!v.isRenderTargetTexture&&v.image?.width));
    for(const t of pictures){this.renderer.initTexture(t);await new Promise(done=>setTimeout(done,0))}
  }
  /** Whether this mesh was prepared and waits for no shader. Before play all of them are finished anyway. */
  drawable(o){return !session.playable||this.batched.has(o)&&o.layers.mask!==0}
  programReady(o){return !!this.renderer.properties.get(o.material).currentProgram?.isReady()}
  /** Whether every program is linked, those too that the first streets do not need. */
  get allLinked(){return this.renderer.info.programs.every(p=>p.isReady())}
  /** Wait, without blocking, until the graphics card has done all it was given. */
  async settled(longest=20000){
    const gl=this.renderer.getContext(),sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),end=performance.now()+longest;gl.flush();
    while(sync&&gl.getSyncParameter(sync,gl.SYNC_STATUS)!==gl.SIGNALED&&!gl.isContextLost()&&performance.now()<end)await new Promise(done=>setTimeout(done,16));
    if(sync)gl.deleteSync(sync);
  }
  /** Ask the driver for the inputs of each linked program, one at a time, before the first picture that needs it does. */
  *readPrograms(){
    const read=this._readPrograms;
    for(const p of [...this.renderer.info.programs])if(!read.has(p)&&p.isReady()){read.add(p);p.getUniforms();yield}
  }
  async precompileShaders(prepareView,{picture=true,title=null,after=null}={}){
    this.post?.warmMotionTargets?.();
    this.post?.warmPasses?.();
    this.water?.warmTarget?.();
    await this.linkPrograms({picture,after});
    // Compile the actual offscreen pipeline. WebGLRenderer.compile() alone
    // misses the depth materials and the formats used in the reflection pass.
    const {camera}=this, saved=camera.quaternion.clone(),stood=camera.position.clone(),angle=camera.fov;
    try{
      camera.fov=92;camera.updateProjectionMatrix();
      // Behind a title that does not turn, one look from its own place is enough.
      for(let i=0;i<(title?1:4);i++){
        camera.quaternion.copy(saved);
        if(title)title(camera);else camera.rotateOnWorldAxis(T.Object3D.DEFAULT_UP,i*Math.PI/2);
        camera.updateMatrixWorld();prepareView?.();
        await this._oneFrame();
        await new Promise(done=>requestAnimationFrame(done));
      }
    }finally{
      camera.fov=angle;camera.quaternion.copy(saved);camera.position.copy(stood);camera.updateProjectionMatrix();
      camera.updateMatrixWorld();prepareView?.();
      this._shadowsDirty=true;this.post.reset();this.water.reset();
      this.scene.updateMatrixWorld();
    }
  }
  _convertMesh(o,prewarm=false){
    if(!o.isMesh||!o.geometry||!o.material||o.material===this.converted.get(o)||this.fires?.is(o))return;
    let context='';
    for(let q=o.parent;q;q=q.parent)context=(q.name||'')+'/'+context;
    if(!this.water.register(o,context)){
      const {ground,shadow}=roleOf(o),terrain=ground==='core'||ground==='macro';
      const target=source=>{
        const terrace=ground==='terrace'&&source.aoMap&&o.geometry.attributes.uv1&&o.geometry.attributes.color;
        const street=streetMode(o,source);
        const m=ground&&ground!=='terrace'?this.terrain:
          street?(this._streets??={})[street]??=streetSurface(this.textures,this.origin,street,source):
          terrace?(this._terrace??=terraceSurface(this._landscapeShader,source.aoMap)):
          source.userData.keepShader?source:this.finishes.convert(source,o,context);
        if(m!==source)slimLater(source);
        // Only what stands in a closed room carries the light of closed rooms.
        if(ground||street||m.userData.outdoors)m.userData.litRoom=false;
        else if(m===source){
          const reaches=this._reaches(o);
          if(!this.readyMaterials.has(m))m.userData.litRoom=reaches;
          else if(reaches&&m.userData.litRoom===false){
            const lit=v=>{m.userData.litRoom=v;m.needsUpdate=true},of=this.renderer.properties;
            // In use elsewhere: those go on with the old program until the driver has linked the new one.
            if(session.playable)this.lateShaders.change(m,o,lit,{keep:m=>of.get(m).currentProgram,use:(m,p)=>{const has=of.get(m);has.currentProgram=p;has.uniformsList=null}});
            else lit(true);
          }
        }
        if(!this.readyMaterials.has(m)){
          if(this.params.get('gi')!=='0')this.gi.attach(m);
          this.daylight?.attach(m);
          this.mirror?.attach(m);
          this.puddles.attach(m,m===this.terrain);
          if(o.isSkinnedMesh||roleOf(o).feet||within(o,'round',true))attachOwnNormal(m);
          this.readyMaterials.add(m);
        }
        return m;
      };
      o.material=Array.isArray(o.material)?o.material.map(target):target(o.material);
      if(!prewarm){
        // GLB furniture can arrive after addWorld and streamer indexing.
        // Never override a streamer's distance decision for an indexed cell.
        o.castShadow=!terrain&&!o.material.transparent&&(o.castShadow||
          (shadow==='street'&&!this.streetCells.has(o)));
      }else if(terrain||o.material.transparent){
        o.castShadow=false;
      }
      o.receiveShadow=o.userData.receiveShadow??ground!=='macro';
    }
    inTurn(o);
    this.converted.set(o,o.material);
  }
  _prepareMesh(o){
    if(!o.isMesh)return;
    const needsConvert=o.material!==this.converted.get(o);
    if(needsConvert)this._convertMesh(o,false);
    // Seen for the first time in play: prepared while loading does not mean that the driver is through with it.
    if((needsConvert||!this.batched.has(o))&&session.playable)this.lateShaders.hold(o);
    if(this.batched.has(o)&&!needsConvert)return;
    if(!this.batched.has(o)){
      this.coldStore?.know(o);
      if(roleOf(o).distant==='talus'&&this.params.get('talus')!=='0'){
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
    const distance=p.distanceToSquared(this.lastAnchor),pass=this.batchPass,sun=this.sunLight;
    if(this._shadowsDirty&&pass?.aimed)pass.aim(null);
    // A few steps on, the batches gather the casters of the map's next place
    // over some frames (gl-batches.js). Only then the light goes there.
    if(street&&distance>16&&distance<400&&!this._shadowsDirty&&pass?.firm){
      if(!pass.aimed){
        alignShadow(p,this.worldRoot.position,this.sunDir,sun.shadow.camera.right*2/sun.shadow.mapSize.x);
        pass.aim(shadowPlace.copy(p).addScaledVector(this.sunDir,dist),p);
      }
      if(!pass.aimed?.ready)return;
      sun.position.copy(pass.aimed.position);sun.target.position.copy(pass.aimed.target);this.lastAnchor.copy(pass.aimed.target);
      this._shadowsDirty=true;
    }else if(distance>(street?16:512)||this._shadowsDirty){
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
    const cadence=live||swinging||this.livingShadows?.swift ? .08 : changed ? (street ? .25 : .75) : 1.5;
    if(this._shadowsDirty||this.time-this.lastShadow>cadence){
      this.renderer.shadowMap.needsUpdate=true;this.lastShadow=this.time;this._shadowsDirty=false;
      this._lastCasterKey=this._casterKey;
      if(doors)for(let i=0;i<doors.length;i++)this._shadowDoorAngles[i]=doors[i].doorOpenT??0;
    }
  }
  /** One whole picture, at once. */
  renderFrame(dt=0,controls=null){
    this.between?.rest();
    const hold=this.post?.hold;if(hold)this.post.hold=false;
    try{for(const _ of this.frameSteps(dt,controls));}finally{if(hold)this.post.hold=true}
  }
  /** The same in pieces (between.js). Each yield names the piece that comes next. */
  *frameSteps(dt=0,controls=null){
    const stages=this.stats?.stages;
    const start=stages?performance.now():0;
    this.time+=dt;this.clock.value=this.time;this.coldStore?.tend();if(session.playable)slimSome(session.leisure?6:.15);
    if(this.floatingOrigin.update(this.camera,this.worldRoot,controls)){
      this._shadowsDirty=true;this.post.reset();this.water.reset();
    }
    // Each by its own name, so that between.js learns what each takes.
    for(let i=0;i<this.updates.length;i++){this.updates[i](this.time,dt);yield this._turns[i]??='turn '+i}
    const falls=weather.rainIntensity.value,rain=Math.max(falls,weather.overcast.value); // grey without rain dims as much
    this.sunLight.intensity=this._baseDaySunIntensity*(1-.95*rain);
    this.daylight?.update(this.sunDir,rain,this.sunLight.intensity,this.time,this.atticSky.clouds.wind);
    this.cityShadow?.update(this.renderer,this.sunDir,this.sunLight.intensity);
    this.scene.backgroundIntensity=this._baseBgIntensity*(1-.48*rain);
    if(this.atticSky.update(dt))this.skyLight?.touch();
    if(this.skyLight?.update())this.scene.environment=this.skyLight.texture;
    this.scene.fog.density=.00027+weather.mistBoost.value*.0011+falls*.00038;
    this.gi.uniforms.agDay.value.copy(this._shade).lerp(this._overcast.setRGB(.98,1.08,1.20).multiplyScalar((this._shade.r+this._shade.g+this._shade.b)*.32),.9*rain);
    this.gi.porchLight?.update(this.camera,this.worldRoot.position,this.sunLight);
    yield 'place';
    const prepare=stages?performance.now():0;
    this.batchPass.batches.length=this.batchPass.solids.length=this.batchPass.others.length=0;
    this._movingShadow=false;
    this._liveShadow=false;
    this._casterKey=2166136261;this.livingShadows?.begin();
    yield* placeSteps(this.scene,this._prepareVisible);
    yield 'sun';
    if(this.lateShaders.update())this._shadowsDirty=true;
    // A mirror that made way for the shadow map goes first now.
    if(!this.water?.stats?.waiting||this._shadowsDirty)this._updateShadow();
    this.camera.updateMatrixWorld();
    this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
    this.nightLights?.update(this.camera,this.time,1-T.MathUtils.smoothstep(this.skyState.sun.altitudeDeg,-7,-.5),
      this.gi.uniforms.agDay.value,this.renderer.domElement.height,this.insideRoom);
    if(this.fires){
      // Smoke is lit by the sky and, by day, by the sun through it.
      this.fires.uniforms.shade.value.copy(this.gi.uniforms.agDay.value).multiplyScalar(.55).addScalar(this.sunLight.intensity*.11*T.MathUtils.smoothstep(this.sunDir.y,-.02,.25));
      // The eye opens in the dusk and indoors: the same flame is then drawn weaker and redder.
      const sky=this.gi.uniforms.agDay.value,dark=1-T.MathUtils.smoothstep(.3*sky.r+.6*sky.g+.1*sky.b,.22,.90);
      wallLight.value=.5*dark;
      this.fires.update(this.camera,this.time,this.insideRoom?Math.max(.7,dark):dark,this.renderer.domElement.height);
    }
    this.movers.update(this.camera,this.worldRoot.position,dt);
    this.batchPass.projection.copy(this.camera.projectionMatrix);
    // Everything is in its place, but for the sun, which has just been moved.
    this.sunLight.updateMatrixWorld();this.sunLight.target.updateMatrixWorld();
    this.scene.matrixWorldAutoUpdate=false;
    try{
      yield 'mirror';
      const reflect=stages?performance.now():0;
      const busy=dt>0&&this.renderer.shadowMap.needsUpdate;
      if(this.water.steps)yield* this.water.steps(dt,busy);else this.water.update(dt,busy);
      yield 'picture';
      const draw=stages?performance.now():0;
      yield* this.post.renderSteps(dt,stages);this.inOrder?.(this.scene);
      if(stages){
        stages.update=prepare-start;
        stages.prepare=reflect-prepare;
        stages.water=draw-reflect;
        stages.draw=performance.now()-draw;
        stages.shadow=this.lastShadow===this.time;
        stages.actorTrianglesSkipped=this.batchPass.stats.actorTrianglesSkipped;
      }
    }finally{
      this.scene.matrixWorldAutoUpdate=true;
      this.batchPass.restore();
    }
  }
  dispose(){
    this.post.dispose();this.water.dispose();this.gi.dispose();this.finishes.dispose();
    this.atticSky.dispose();this.skyLight?.dispose();
    for(const texture of Object.values(this.textures))texture.dispose();
    this.sky.bgTexture?.dispose();this.sky.hdrTexture?.dispose();this.terrain.dispose();
    this._terrace?.dispose();for(const m of Object.values(this._streets??{}))m.dispose();this.cityShadow?.dispose();
    this.livingShadows?.dispose();this.sunLight.shadow.dispose();this.renderer.dispose();
  }
}
