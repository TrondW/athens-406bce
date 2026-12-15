import * as THREE from 'three';
import { getWaterOpticsTexture } from './webgpu_water.js';

// Only liquid surfaces. The same parent contains bridges, wet masonry,
// reeds, ceramics and banks. In particular, do not match "stream-*"
// generally or match an object's ancestors.
export function waterKind(mesh) {
  const name = mesh.name || '';
  const source = mesh.material?.name || '';
  if (name === 'Parthenon:still-water') return 'basin';
  if (name === 'saronic-gulf-sea' || source === 'athens-aegean-sea-optical-tsl') return 'sea';
  if (name === 'agora-great-drain' || /-river-water-drain-/.test(source)) return 'drain';
  if (/^stream-(eridanos(-east|-west)?|ilissos)$/.test(name) || source.startsWith('athens-river-water-')) return 'river';
  if (source === 'monument:stone-cistern-water' || source.startsWith('athens-basin-water-')) return 'pool';
  if (source.startsWith('athens-calm-trough-')) return source.includes('78634a_') ? 'clay' : 'trough';
  if (source.startsWith('athens-fountain-jet-')) return 'jet';
  if (source.startsWith('athens-fountain-splash-')) return 'splash';
  return null;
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
`;

const declarations = /* glsl */`
  varying vec3 vWater;
  varying vec2 vWaterUV;
  uniform float uWaterTime, uWaterDay, uWaterLevel, uWaterCoverage;
  uniform vec3 uWaterOrigin;
  uniform mat4 uWaterVP;
  uniform sampler2D uWaterMap, uWaterOptics;
  uniform sampler2D uWaterSky;
  uniform mat3 uWaterSkyRotation;
  uniform bool uHasWaterSky;
  uniform float uWaterSkyGain;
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
  #else
    #if defined(WATER_RIVER) || defined(WATER_DRAIN)
      vec2 wAdvection = vec2(-.26,.18);
      float wScale = .97;
    #else
      vec2 wAdvection = vec2(-.042,.019);
      float wScale = .40;
    #endif
    vec2 wP1 = wP - wAdvection * wT;
    vec2 wSlope = waveSlope(wP1 * .28 + vec2(.028,.02)*wT);
    wSlope += (waveSlope(wTurn * wP1 * .77 + vec2(.012,-.043)*wT) * wTurn)
      * (1. - smoothstep(8., 38., wRange));
    wSlope *= wScale * (1. - smoothstep(36., 120., wRange));
  #endif
  vec3 wN = normalize(vec3(-wSlope.x, 1., -wSlope.y));
  normal = normalize(mat3(viewMatrix) * wN);
  float wCos = clamp(dot(wN, wView), 0., 1.);
  float wFresnel = .0204 + .9796 * pow(1. - wCos, 5.);
  #ifdef WATER_BASIN
    // The transparent pass already composites over real marble. Apply
    // Fresnel once as alpha, with no river scattering or simulated waves.
    diffuseColor.a = wFresnel;
  #elif defined(WATER_SEA)
    vec2 wBathyUV = wP / 30000. + .5;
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
  #else
    vec4 wStone = texture2D(uWaterOptics, wP*.42 + wSlope*.19);
    float wFocus = texture2D(uWaterOptics, wP*.52 - vec2(.018,.026)*wT + wSlope*.22).r;
    #if defined(WATER_RIVER) || defined(WATER_DRAIN)
      float wChannel = smoothstep(0., .29, min(vWaterUV.x, 1.-vWaterUV.x));
      vec3 wBody = mix(vec3(.141,.114,.071), vec3(.025,.071,.061), wChannel);
      #ifdef WATER_DRAIN
        wBody *= vec3(1.05, .82, .65);
      #endif
      diffuseColor.a = mix(.42+.34*wChannel, .98, wFresnel);
    #else
      vec3 wBody = vec3(.036,.109,.112);
      diffuseColor.a = mix(.62, .97, wFresnel);
      #ifdef WATER_CLAY
        wBody = vec3(.18,.104,.061);
        diffuseColor.a = 1.;
        wFresnel *= .65;
      #endif
    #endif
    diffuseColor.rgb = wBody * (.61 + .73*wStone.a + .52*wFocus);
  #endif
`;

const radiance = /* glsl */`
  // Sky radiance fills the frame edges, distant water and reaches too
  // far above or below the plane of the active reflection camera.
  vec3 wRay = reflect(-wView, wN);
  vec3 wLight = mix(vec3(.43,.59,.72), vec3(.083,.218,.410),
                    smoothstep(-.05,.72,wRay.y)) * uWaterDay;
  if (uHasWaterSky) {
    wLight = texture2D(uWaterSky,equirectUv(uWaterSkyRotation * wRay)).rgb * uWaterSkyGain;
  }
  #ifdef WATER_BASIN
    // Fade to the dry slabs at the screen edge. A sky fallback would
    // paint a blue line across the floor of the enclosed room.
    float wBasinMask = 0.;
  #endif
  if (uWaterCoverage > .0) {
    vec4 wProject = uWaterVP * vec4(vWater, 1.);
    vec2 wUV = wProject.xy * (.5 / max(wProject.w, .001)) + .5;
    vec2 wOffset = (mat3(viewMatrix) * vec3(wSlope.x,0.,wSlope.y)).xy;
    wUV += vec2(wOffset.x, wOffset.y + wSlope.y*.38) * vec2(.082,.137);
    vec2 wEdge = min(wUV, 1. - wUV);
    float wMask = smoothstep(.0,.045,min(wEdge.x,wEdge.y)) * step(.0,wProject.w);
    wMask *= 1. - smoothstep(.15,.93,abs(vWater.y - uWaterLevel));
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

export function waterFinish(kind, shared) {
  const opaque = kind === 'sea' || kind === 'clay';
  const spray = kind === 'jet' || kind === 'splash';
  const material = new THREE.MeshStandardMaterial({
    name: 'gl-water-' + kind,
    side: kind === 'river' || kind === 'drain' || spray ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !opaque, depthWrite: opaque, roughness: .16, metalness: 0,
    polygonOffset: kind === 'splash', polygonOffsetFactor:-2,
    envMapIntensity: 0,
  });
  material.forceSinglePass = true;
  material.customProgramCacheKey = () => 'athens-water-' + kind;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, shared);
    shader.uniforms.uWaterOptics = { value: getWaterOpticsTexture() };
    shader.vertexShader = 'varying vec3 vWater; varying vec2 vWaterUV;\n' + shader.vertexShader
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + vertex);
    shader.fragmentShader = '#define WATER_' + kind.toUpperCase() + '\n' + declarations + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (spray ? aeration : surface))
      .replace('#include <opaque_fragment>', (spray ? '' : radiance) + '\n#include <opaque_fragment>');
  };
  return material;
}
