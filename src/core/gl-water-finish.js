import * as THREE from 'three';
import { getWaterOpticsTexture } from './webgpu_water.js';
import { skyRadiance } from './gl-sky.js';
import { roleOf } from './roles.js';
import { declareFinish, finishOf } from '../materials/finish.js';

// Only liquid surfaces. The same parent contains bridges, wet masonry,
// reeds, ceramics and banks. In particular, do not match "stream-*"
// generally or match an object's ancestors.
export function waterKind(mesh) {
  return roleOf(mesh).water ?? (mesh.material && finishOf(mesh.material, mesh).water) ?? null;
}

// Reuse the DEM-derived optical depth that the terrain builder already
// computed. Its node graph is a DAG, so visit each node at most once.
export function seaDepthTexture(material) {
  const pending = [material?.colorNode];
  const visited = new Set();
  while (pending.length) {
    const node = pending.pop();
    if (!node || visited.has(node)) continue;
    visited.add(node);
    if (node.isTextureNode && node.value?.isDataTexture &&
        node.value.wrapS === THREE.ClampToEdgeWrapping) return node.value;
    if (node.getChildren) for (const child of node.getChildren()) pending.push(child);
  }
  return null;
}

const vertex = /* glsl */`
  vec4 localWater = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    localWater = instanceMatrix * localWater;
  #endif
  vWater = (modelMatrix * localWater).xyz;
  vWaterUV = uv;
  #ifdef WATER_PROFILE
    vChannelDepth = channelDepth;
  #endif
`;

const varyings = /* glsl */`
  varying vec3 vWater;
  varying vec2 vWaterUV;
  #ifdef WATER_PROFILE
    varying vec3 vChannelDepth;
  #endif
`;

const declarations = /* glsl */`
  ${varyings}
  #ifdef WATER_SEA
    uniform float uSwimmer;
    uniform vec3 uWetArm[8];
    // Closest approach of the viewing ray to a moving limb, in metres.
    // Fade below the surface instead of cutting the elbow in half.
    float glimpse(vec3 ray,vec3 a,vec3 b,float r,bool shoulder){
      vec3 ab=b-a;
      vec3 d=ab-ray*dot(ab,ray);
      float along=clamp(-dot(a,d)/max(dot(d,d),.00001),0.,1.);
      vec3 nearPoint=a+ab*along;
      float depth=dot(ray,nearPoint);
      float offset=length(nearPoint-depth*ray);
      float taper=shoulder?smoothstep(.01,.55,along):1.;
      return taper*(1.-smoothstep(r*.36,r*1.04,offset))*(1.-smoothstep(.035,.26,depth))*smoothstep(-.13,-.015,depth);
    }
  #endif
  uniform float uWaterTime, uWaterDay, uWaterCoverage, uChannelWidth;
  uniform vec4 uWaterPlane;
  uniform sampler2D uMirrorDepth;
  uniform float uMirrorInvZ;
  uniform vec3 uWaterOrigin, uMirrorEye;
  uniform mat4 uWaterVP;
  uniform sampler2D uWaterMap, uWaterOptics;
  #ifndef WATER_ATTIC
    uniform sampler2D uWaterSky;
    uniform mat3 uWaterSkyRotation;
    uniform bool uHasWaterSky;
    uniform float uWaterSkyGain;
  #endif
  #ifdef WATER_SEA
    uniform sampler2D uWaterDepth;
    uniform bool uHasWaterDepth;
  #endif

  // The atlas's green channel is a sum of periodic directional waves.
  // Differentiate in texture space to avoid view-dependent screen ripples.
  vec2 waveSlope(vec2 p) {
    float h = texture2D(uWaterOptics, p).g;
    return vec2(texture2D(uWaterOptics, p + vec2(.008, 0.)).g - h,
                texture2D(uWaterOptics, p + vec2(0., .008)).g - h);
  }
`;

const surface = /* glsl */`
  vec3 wView = cameraPosition - vWater;
  float wRange = max(length(wView), .01);
  wView /= wRange;
  vec2 wP = vWater.xz - uWaterOrigin.xz;
  float wT = uWaterTime;
  // Counter-propagating trains. The shorter wavelengths fade before
  // reaching the sub-pixel range, leaving the slow coastal swell.
  mat2 wTurn = mat2(.8, .6, -.6, .8);
  #ifdef WATER_BASIN
    vec2 wSlope = vec2(0.);
  #elif defined(WATER_SEA)
    vec2 wSlope = waveSlope(wP * .024 + vec2(.011, -.007) * wT) * .98;
    wSlope += waveSlope(wP * .0046 - vec2(.007, .001) * wT) * .69;
    wSlope += (waveSlope(wTurn * wP * .37 - vec2(.031,.074)*wT) * wTurn)
      * (1. - smoothstep(28., 156., wRange));
    wSlope *= 1. - smoothstep(700., 4200., wRange);
  #elif defined(WATER_RIVER) || defined(WATER_DRAIN)
    // Both banks carry the same downstream station. Recover the channel
    // tangent at constant U and orient its gradient in world space,
    // including when viewed upstream or across a bend.
    vec2 wDx = dFdx(vWaterUV), wDy = dFdy(vWaterUV);
    float wSign = sign(wDx.x*wDy.y - wDx.y*wDy.x);
    vec2 wAlong = (dFdy(wP)*wDx.x - dFdx(wP)*wDy.x) * wSign;
    wAlong /= max(length(wAlong),1.e-12);
    mat2 wFrame = mat2(-wAlong.y, wAlong.x, wAlong.x, wAlong.y);
    vec2 wStream = vec2((vWaterUV.x-.5)*uChannelWidth, vWaterUV.y*10.);
    float wBank = max(0.,uChannelWidth*.5 - abs(wStream.x));
    float wChannel = smoothstep(.02,.32*uChannelWidth,wBank);
    #ifdef WATER_DRAIN
      float wSpeed = .18;
      float wScale = .55;
    #else
      float wSpeed = .34;
      float wScale = .95;
    #endif
    // A low frequency warp breaks up repeated wave trains. Its bounded
    // displacement avoids stretching the waves over a long play session.
    float wEddy = texture2D(uWaterOptics,wP*.073 - vec2(.012,.007)*wT).g - .5;
    vec2 wCurrent = wStream + vec2(.38,.23)*wEddy;
    vec2 wP1 = wCurrent - vec2(.012,wSpeed)*wT;
    vec2 wSlope = waveSlope(wP1*vec2(.24,.38)) * vec2(.71,1.);
    vec2 wP2 = wTurn * (wCurrent - vec2(-.063,1.32*wSpeed)*wT);
    wSlope += (waveSlope(wP2*.81)*wTurn) * (1.-smoothstep(7.,36.,wRange))*.72;
    #ifdef WATER_RIVER
      // Short capillary ripples break the reflected solar column into
      // glints. Remove the short wave where one pixel spans a wavelet.
      vec2 wCurl = wP2*vec2(2.63,1.72)+vec2(.18,-.22)*wEddy;
      wSlope += waveSlope(wCurl)*wTurn*.52*(1.-smoothstep(.036,.16,length(fwidth(wCurl))));
    #endif
    wSlope = wFrame * wSlope * wScale * mix(.46,1.,wChannel) * (1.-smoothstep(36., 120., wRange));
    // Unresolved ripples broaden the highlight instead of blinking.
    roughnessFactor = .132 + .104*smoothstep(.025,.19,length(fwidth(wP)));
  #else
    vec2 wAdvection = vec2(-.042,.019);
    vec2 wP1 = wP - wAdvection * wT;
    vec2 wSlope = waveSlope(wP1 * .28 + vec2(.028,.02)*wT);
    wSlope += (waveSlope(wTurn * wP1 * .77 + vec2(.012,-.043)*wT) * wTurn)
      * (1. - smoothstep(8., 38., wRange));
    wSlope *= .40 * (1. - smoothstep(36., 120., wRange));
    #ifdef WATER_STILL
      wSlope *= .42; // a hand's breadth of water in stone hardly moves
    #endif
  #endif
  #if defined(WATER_DRAIN) || defined(WATER_RIVER)
    // A reach upstream may stand above the eye. Its local slope still
    // faces us, even when a horizontal plane would reflect only sky.
    vec3 wBed = transformNormalByInverseViewMatrix(normal, viewMatrix);
    if (wBed.y < 0.) wBed = -wBed;
    vec3 wN = normalize(wBed - wBed.y * vec3(wSlope.x, 0., wSlope.y));
  #else
    vec3 wN = normalize(vec3(-wSlope.x, 1., -wSlope.y));
  #endif
  normal = normalize(mat3(viewMatrix) * wN);
  float wCos = clamp(dot(wN, wView), 0., 1.);
  float wFresnel = .0204 + .9796 * pow(1. - wCos, 5.);
  #ifdef WATER_BASIN
    // The transparent pass already composites over real marble. Apply
    // Fresnel once as alpha, with no river scattering or simulated waves.
    diffuseColor.a = wFresnel;
  #elif defined(WATER_SEA)
    float wSize = max(1., float(textureSize(uWaterDepth, 0).x));
    vec2 wBathyUV = wP * ((wSize - 1.) / (30000. * wSize)) + .5;
    float wOffshore = max(abs(wP.x), abs(wP.y));
    float wDepth = uHasWaterDepth ? texture2D(uWaterDepth, wBathyUV).g : 1.;
    wDepth = mix(wDepth, 1., smoothstep(14200., 15000., wOffshore));
    float wSand = exp(-wDepth * 9.);
    vec3 wBody = mix(vec3(.009,.046,.088), vec3(.032,.213,.196), exp(-wDepth*3.1));
    wBody = mix(wBody, vec3(.216,.286,.201), wSand);
    float wLace = texture2D(uWaterOptics, wP*.068 + wSlope*.30 - vec2(.010,.023)*wT).b;
    float wBreak = .5+.5*sin(120.*wDepth - wT*1.75 + dot(wP,vec2(.19,.11)) + wLace);
    float wFoam = smoothstep(.48,.90,wLace) * wSand * wBreak;
    diffuseColor.rgb = mix(wBody, vec3(.79,.84,.80), wFoam);
    wFresnel *= 1. - wFoam;
    roughnessFactor = mix(.165, .33, smoothstep(110., 3500., wRange));
  #elif defined(WATER_RIVER) || defined(WATER_DRAIN)
    // Approximate the refracted bed footprint, keeping stones fixed in
    // place while the caustics above them move with the current.
    #ifdef WATER_PROFILE
      // A quadratic through the two banks and the channel centre.
      float wU = vWaterUV.x;
      float wBow = vChannelDepth.y - .5*(vChannelDepth.x+vChannelDepth.z);
      float wDepth = clamp(mix(vChannelDepth.x,vChannelDepth.z,wU) + 4.*wU*(1.-wU)*wBow,.01,1.5);
    #else
      float wDepth = .045 + wChannel * .14;
    #endif
    vec3 wThrough = refract(-wView, wN, .7502);
    vec2 wBedAt = wP + wThrough.xz * (wDepth / max(-wThrough.y,.4));
    float wStone = texture2D(uWaterOptics, wBedAt*.48).a;
    float wFine = texture2D(uWaterOptics, wTurn*wBedAt*1.12).a;
    float wFocus = texture2D(uWaterOptics, wP1*.53 + .39*wSlope).r;
    // Silt lies between the stones and buries most of them. Only their crowns look
    // out, alone or in drifts, never edge to edge like a paved or a cracked floor.
    float wDrift = texture2D(uWaterOptics, wTurn*wBedAt*.043+.31).a*.6+texture2D(uWaterOptics, wBedAt*.11+.17).b*.4;
    float wBury = mix(1.02,.52,smoothstep(.22,.78,wDrift))+.16*(wFine-.5);
    float wGravel = smoothstep(wBury,wBury+.22,wStone);
    vec3 wBody = mix(vec3(.098,.077,.043)*(.80+.42*wDrift), vec3(.205,.158,.096)*(.72+.5*wFine), wGravel);
    float wSilt = 1.-exp(-3.1*wDepth);
    // Late summer: a thin, clear, brown-green stream over silt and pebbles.
    wBody = mix(wBody,vec3(.044,.043,.018),wSilt*(.80+.11*wEddy));
    #ifdef WATER_RIVER
      // Water weed trails down the current from the foot of either bank.
      float wTrail = texture2D(uWaterOptics,vec2(wBedAt.x,wBedAt.y)*.21+.02*wSlope).a;
      float wWeed = (1.-smoothstep(.12,.95,wBank+.55*(wTrail-.5)))*smoothstep(.36,.66,.55*wTrail+.45*wStone);
      wBody = mix(wBody,mix(vec3(.022,.036,.010),vec3(.085,.098,.026),wFine),.82*wWeed);
    #endif
    #ifdef WATER_DRAIN
      wBody *= vec3(1.05,.82,.65);
    #endif
    diffuseColor.rgb = wBody * (.89+.32*(wFine-.5));
    // Transmission through the water column along the refracted ray.
    // The unconverted fraction comes from the actual bed in the buffer.
    float wScatter = 1.-exp(-2.7*wDepth/max(-wThrough.y,.4));
    diffuseColor.a = mix(wScatter,1.,wFresnel);
  #else
    vec4 wStone = texture2D(uWaterOptics, wP*.42 + wSlope*.19);
    float wFocus = texture2D(uWaterOptics, wP*.52 - vec2(.018,.026)*wT + wSlope*.22).r;
    #ifdef WATER_CLAY
      vec3 wBody;
    #else
      // Spring water a hand's breadth deep over stone. The stone itself lies
      // under it and shows through; the water adds a trace of green and dims
      // the bed a little more where the ray runs longer below the surface.
      vec3 wBody = vec3(.052,.066,.047);
      float wHaze = 1.-exp(-.17/max(sqrt(1.-(1.-wCos*wCos)/1.777),.4));
      diffuseColor.a = 1.-(1.-wHaze)*(1.-wFresnel);
    #endif
    #ifdef WATER_CLAY
      wBody = vec3(.18,.104,.061);
      diffuseColor.a = 1.;
      wFresnel *= .65;
    #endif
    diffuseColor.rgb = wBody * (.61 + .73*wStone.a + .52*wFocus);
  #endif
`;

const radiance = /* glsl */`
  // Sky radiance fills the frame edges, distant water and reaches too
  // far above or below the plane of the active reflection camera.
  vec3 wRay = reflect(-wView, wN);
  #ifdef WATER_ATTIC
    #ifdef WATER_SEA
      // Above 4.2 km the waves have vanished into haze. Rotate toward
      // the exact background ray for the far-plane fade, sharing one
      // panorama lookup and keeping derivatives outside the distance test.
      vec3 wSky = atticRadiance(normalize(mix(wRay,-wView,smoothstep(4200., 6400., wRange))));
      vec3 wLight = wSky;
    #else
      vec3 wLight = atticRadiance(wRay);
    #endif
  #else
    vec3 wLight = mix(vec3(.43,.59,.72), vec3(.083,.218,.410),
                      smoothstep(-.05,.72,wRay.y)) * uWaterDay;
    if (uHasWaterSky) {
      wLight = texture2D(uWaterSky,equirectUv(uWaterSkyRotation * wRay)).rgb * uWaterSkyGain;
    }
  #endif
  #if defined(WATER_RIVER) || defined(WATER_DRAIN)
    // A planar capture cannot follow the river round a bend or down a
    // grade. Low reflected rays there see the banks and the valley, not
    // the unobstructed horizon. Estimate the aperture from the distance
    // to the bank in the reflected direction. Leave the actual planar
    // samples, direct sun and high sky rays alone.
    float wAcross = dot(wRay.xz, wFrame[0]);
    float wShore = max(.12, .5*uChannelWidth - sign(wAcross)*wStream.x);
    float wBankAngle = clamp(.58*abs(wAcross)/wShore,.0,.54);
    float wRidge = .067+.10*wEddy+.037*(wStone-.5)+wBankAngle;
    float wOpening = smoothstep(wRidge-.05,wRidge+.118,wRay.y);
    vec3 wValley = mix(vec3(.095,.105,.081),vec3(.31,.247,.179),.28+.42*wGravel+.21*wChannel);
    wLight *= mix(wValley,vec3(1.),wOpening);
  #endif
  #ifdef WATER_BASIN
    // Fade to the dry slabs at the screen edge. A sky fallback would
    // paint a blue line across the floor of the enclosed room.
    float wBasinMask = 0.;
  #endif
  if (uWaterCoverage > .0) {
    vec4 wProject = uWaterVP * vec4(vWater, 1.);
    vec2 wUV = wProject.xy * (.5 / max(wProject.w, .001)) + .5;
    // The reflected depth belongs to an oblique frustum. At fixed
    // screen UV, inverse clip W changes linearly with NDC depth.
    // 1 - Wsurface / Whit vanishes where a rock meets the water.
    float wHit = 2.*texture2D(uMirrorDepth,clamp(wUV,.001,.999)).r - 1.;
    float wLever = clamp((wProject.z - wHit*wProject.w)*uMirrorInvZ,0.,1.);
    // The mirror is cached between captures. Correct parallax from the
    // player's intervening steps, including across a still marble pool.
    float wHeight = dot(uWaterPlane,vec4(cameraPosition,1.));
    vec3 wEye = cameraPosition - 2.*wHeight*uWaterPlane.xyz;
    vec3 wShift = uMirrorEye - wEye;
    #ifndef WATER_BASIN
      // Project the perturbed ray in the mirror's own frame. This keeps
      // both axes of the distortion correct when the player turns.
      vec3 wDelta = wRay - reflect(-wView,uWaterPlane.xyz);
      wShift += wDelta*(wRange*.36);
    #endif
    wProject += uWaterVP * vec4(wShift*wLever,0.);
    wUV = wProject.xy * (.5 / max(wProject.w,.001)) + .5;
    vec2 wEdge = min(wUV, 1. - wUV);
    float wMask = smoothstep(.0,.045,min(wEdge.x,wEdge.y)) * step(.0,wProject.w);
    wMask *= 1. - smoothstep(.15,.93,abs(dot(uWaterPlane,vec4(vWater,1.))));
    #ifndef WATER_SEA
      wMask *= 1. - smoothstep(55., 115., wRange);
    #endif
    vec3 wReflected = texture2D(uWaterMap,clamp(wUV,.001,.999)).rgb;
    #ifdef WATER_BASIN
      wBasinMask = wMask*uWaterCoverage;
      wLight = wReflected;
    #else
      wLight = mix(wLight,wReflected,wMask*uWaterCoverage);
    #endif
  }
  // The stock GGX direct term uses the F0 of glass. Water's reflectance
  // is half that at normal incidence and approaches unity at grazing.
  #ifdef WATER_BASIN
    diffuseColor.a *= wBasinMask;
    outgoingLight = wLight;
  #elif defined(WATER_RIVER) || defined(WATER_DRAIN)
    // Concentrate direct sunlight only. A shaded arch should never
    // acquire a moving caustic pattern from ambient sky illumination.
    vec3 wLitBed = totalDiffuse + reflectedLight.directDiffuse * (.91*wFocus-.13);
    vec3 wGlint = reflectedLight.directSpecular * mix(.51,1.,wFresnel);
    #ifdef WATER_RIVER
      // The analytical sun and the disc in the planar capture overlap
      // at low incidence. Roll off just the high-energy specular lobe
      // before bloom. Preserve hue, diffuse light and sky reflections.
      float wHot = max(wGlint.r,max(wGlint.g,wGlint.b));
      wGlint /= 1.+.34*max(wHot-.78,0.);
    #endif
    // Three.js applies straight alpha later. Avoid attenuating the
    // reflected radiance a second time as the water gets shallow.
    outgoingLight = (mix(wLitBed*wScatter,wLight,wFresnel)+wGlint)/diffuseColor.a;
    #ifdef WATER_RIVER
      // Only the broad Ilissos runs over gravel. The Eridanos and
      // drains have vertical retaining walls that meet open water.
      // Project back to the same bank line used by ilissosMargins.
      // Reproduce its broad lobes but break up the wet edge at the
      // scale of the gravel. Keep the bed and stones fixed in place.
      if(uChannelWidth>7. && wBank<3.25){
        float wSide=step(.5,vWaterUV.x);
        vec2 wToe=wP+wFrame[0]*mix(-wBank,wBank,wSide);
        float wSpread=.5+.27*sin(dot(wToe,vec2(.19,.27))+wSide*5.)
                          +.23*sin(dot(wToe,vec2(.13,.68))+wSide);
        float wSpit=max(0.,sin(dot(wToe,vec2(.63,.43))+wSide*3.5));
        float wLip=.79*(.42+.97*wSpread*wSpread+1.07*wSpit*wSpit*wSpit);
        float wLine=wBank-wLip+.34*(wStone-.5)+.17*(wFine-.5)+.096*wEddy;
        // Three uses straight alpha. Attenuate both the reflection and
        // the scattering after recovering the unpremultiplied radiance.
        diffuseColor.a*=smoothstep(-.16,.41,wLine);
      }
    #endif
  #elif defined(WATER_STILL)
    // Straight alpha again: divide by the cover, or the thin veil and the weak
    // sky of a steep view are dimmed twice.
    outgoingLight = (mix(totalDiffuse*wHaze,wLight,wFresnel)
      + reflectedLight.directSpecular * mix(.51,1.,wFresnel))/max(diffuseColor.a,.02);
  #else
    outgoingLight = mix(totalDiffuse, wLight, wFresnel)
      + reflectedLight.directSpecular * mix(.51, 1., wFresnel);
  #endif
`;

// Jets carry distance along the stream in U and angle around each
// filament in V. Keep their curved surface normals and break the water
// into lower-opacity rivulets, followed by a small aerated impact patch.
const aeration = /* glsl */`
  vec2 wP = vWater.xz - uWaterOrigin.xz;
  #ifdef WATER_JET
    float wPhase = vWaterUV.x - uWaterTime*1.42;
    float wEdge = abs(dot(normalize(vViewPosition),normal));
    float wFoam = texture2D(uWaterOptics, vec2(wPhase*2.1,vWaterUV.y*.65)).b;
    float wBreak = smoothstep(.49,.99,vWaterUV.x);
    diffuseColor.a = wEdge * (.12 + .54*wFoam) * mix(1.,smoothstep(.08,.51,wFoam),wBreak);
  #else
    vec4 wBubbles = texture2D(uWaterOptics, wP*3.6 + vec2(-.15,.22)*uWaterTime);
    float wRadius = length(vWaterUV-.5)*2. + (wBubbles.g-.5)*.42;
    float wFoam = wBubbles.b;
    diffuseColor.a = (1.-smoothstep(.04,.82,wRadius)) * (.21+.78*wFoam);
  #endif
  diffuseColor.rgb = mix(vec3(.43,.59,.64), vec3(.92,.96,.92), wFoam);
  roughnessFactor = .18 + .21*wFoam;
`;

export function waterFinish(kind, shared, sky) {
  const opaque = kind === 'sea' || kind === 'clay';
  const spray = kind === 'jet' || kind === 'splash';
  const useAtticSky = sky && !spray && kind !== 'basin';
  const material = new THREE.MeshStandardMaterial({
    name: 'gl-water-' + kind,
    side: kind === 'river' || kind === 'drain' || spray ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !opaque, depthWrite: opaque, roughness: .16, metalness: 0,
    polygonOffset: kind === 'splash', polygonOffsetFactor:-2,
    envMapIntensity: 0,
  });
  declareFinish(material, { kind: 'plain', water: kind === 'basin' ? 'pool' : kind });
  material.forceSinglePass = true;
  material.customProgramCacheKey = () => 'athens-water-' + kind + (useAtticSky ? '-attic' : '');
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, shared);
    if (useAtticSky) Object.assign(shader.uniforms,sky.uniforms);
    shader.uniforms.uWaterOptics = { value: getWaterOpticsTexture() };
    shader.vertexShader = varyings + `
      #ifdef WATER_PROFILE
        attribute vec3 channelDepth;
      #endif
    ` + shader.vertexShader
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + vertex);
    const skyShader = useAtticSky ? '#define WATER_ATTIC\n' + skyRadiance : '';
    shader.fragmentShader = '#define WATER_' + kind.toUpperCase() + '\n' + (kind === 'pool' || kind === 'trough' ? '#define WATER_STILL\n' : '') + skyShader + declarations + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (spray ? aeration : surface))
      .replace('#include <opaque_fragment>', (spray ? '' : radiance) + '\n#include <opaque_fragment>');
    // At the camera's far plane the sea has already lost all surface
    // detail to fog. Finish the haze against the same sky ray and gain
    // used by the backdrop to avoid a straight blue edge at the cutoff.
    if(kind==='sea')shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #include <fog_fragment>
      if(uSwimmer>.5 && wRange<1.48){
        vec3 point=vWater-uWaterOrigin;
        float through=0.;
        for(int i=0;i<8;i+=4){
          vec3 a=uWetArm[i]-point,b=uWetArm[i+1]-point,c=uWetArm[i+2]-point,d=uWetArm[i+3]-point;
          through=max(through,glimpse(-wView,a,b,.038,true));
          through=max(through,glimpse(-wView,b,c,.035,false));
          through=max(through,glimpse(-wView,c,d,.033,false));
        }
        gl_FragColor.a=1.-.71*through*(1.-wFresnel)*(1.-smoothstep(1.1,1.48,wRange));
      }
      if(${useAtticSky ? '' : 'uHasWaterSky && '}wRange>6400.){
        #ifdef WATER_ATTIC
          vec3 wHorizon=wSky;
        #else
          vec2 wHorizonUV=equirectUv(uWaterSkyRotation * -wView);
          vec3 wHorizon=textureLod(uWaterSky,wHorizonUV,0.).rgb*uWaterSkyGain;
        #endif
        gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(wHorizon,1.)).rgb,
          smoothstep(6400.,17600.,wRange));
      }`);
  };
  return material;
}
