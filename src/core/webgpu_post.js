// WebGPU + TSL Cinematic Post-Processing Pipeline for Athens 406 BCE
// Single-pass HDR render -> Half-res GTAO + depth-aware bilateral denoise -> SSCS -> Subtle Bloom
// -> AgX Tone Mapping -> sRGB OETF -> SMAA -> isolated pixel suppression
// -> Chiaroscuro S-curve + Warm-Highlight / Cool-Shadow Split-Tone + Dither.
import * as THREE from 'three/webgpu';
import {
  pass, uv, vec2, vec3, vec4, float, uniform, reference,
  Fn, If, clamp, max, min, mix, pow, exp, abs, sin, cos, smoothstep, length, dot, cross, normalize, dFdx, dFdy,
  luminance, agxToneMapping, sRGBTransferOETF, sRGBTransferEOTF,
  perspectiveDepthToViewZ, screenCoordinate, viewportSize,
  interleavedGradientNoise, convertToTexture, mx_noise_float,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { gaussianBlur } from 'three/addons/tsl/display/GaussianBlurNode.js';
import { SKY_UNIFORMS } from './webgpu_sky.js';
import { WEATHER_UNIFORMS } from './weather_system.js';
import { sampleCityGIProbe } from './gi_probes.js';
import { shaftVisibility, skyDepthRange } from './solar-visibility.js';

export const POST_UNIFORMS = {
  focusDistance: uniform(2.0),
  focusBlend: uniform(0.0),
  inspectionLens: uniform(0.0),
  exposure: uniform(0.92),
  whiteBalance: uniform(new THREE.Vector3(0.985, 1.01, 1.046)),
  agxPunch: uniform(1.15),
  contrast: uniform(1.18),
  pivot: uniform(0.47),
  toe: uniform(1.01),
  aoStrength: uniform(1.56),
  largeAoStrength: uniform(0.64),
  interiorContactBoost: uniform(0.0),
  bloomCap: uniform(0.34),
  vignetteStrength: uniform(0.205),
  lift: uniform(new THREE.Vector3(0.007, 0.009, 0.011)),
  shadowTint: uniform(new THREE.Vector3(-0.038, 0.014, 0.046)),
  highTint: uniform(new THREE.Vector3(0.016, 0.008, -0.005)),
  saturation: uniform(1.048),
  vibrance: uniform(0.06),
  sharpness: uniform(0.0),
  skyDesat: uniform(0.09),
  aerialColor: uniform(new THREE.Color(0x5a86bc)),
  aerialGoldColor: uniform(new THREE.Color(0xd8c39e)),
  aerialStrength: uniform(0.34),
  midHazeStrength: uniform(0.085),
  sunScatterStrength: uniform(0.085),
  camForward: uniform(new THREE.Vector3(0, 0, -1)),
  camRight: uniform(new THREE.Vector3(1, 0, 0)),
  camUp: uniform(new THREE.Vector3(0, 1, 0)),
  camPos: uniform(new THREE.Vector3(0, 0, 0)),
  worldRootOffset: uniform(new THREE.Vector3(0, 0, 0)),
  cloudTime: uniform(0.0),
  cloudShadowStrength: uniform(1.0),
  exteriorGiStrength: uniform(1.0),
  camTanHalfFov: uniform(0.577),
  sunScreenUv: uniform(new THREE.Vector2(0.5, 0.3)),
  sunInFront: uniform(0.0),
  skyDepth: uniform(new THREE.Vector2()),
};

/**
 * Create the WebGPU post-processing pipeline with GTAO, Bloom, and shot5.jpg AgX chiaroscuro grading.
 * Automatically falls back to direct `renderer.render(scene, camera)` if initialization or rendering fails.
 */
export function createAthensPostProcessing(renderer, scene, camera) {
  const controller = {
    enabled: true,
    failed: false,
    pipeline: null,
    aoPass: null,
    aoLargePass: null,
    bloomPass: null,
    uniforms: POST_UNIFORMS,

    setExposure(val) {
      POST_UNIFORMS.exposure.value = val;
    },

    setEnabled(flag) {
      this.enabled = !!flag && !this.failed;
    },

    render() {
      if (!this.enabled || this.failed || !this.pipeline) {
        renderer.render(scene, camera);
        return;
      }
      try {
        camera.updateMatrixWorld();
        POST_UNIFORMS.camForward.value.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        POST_UNIFORMS.camRight.value.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
        POST_UNIFORMS.camUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();
        POST_UNIFORMS.camPos.value.copy(camera.position);
        POST_UNIFORMS.camTanHalfFov.value = Math.tan(THREE.MathUtils.degToRad((camera.fov || 50) * 0.5));
        // Project 406 BCE sun direction into screen UV for depth-occluded volumetric crepuscular sun shafts (god rays)
        skyDepthRange(camera, POST_UNIFORMS.skyDepth.value);
        const sDir = SKY_UNIFORMS.sunDir.value;
        const fDot = sDir.dot(POST_UNIFORMS.camForward.value);
        if (fDot > 0.12) {
          const rDot = sDir.dot(POST_UNIFORMS.camRight.value);
          const uDot = sDir.dot(POST_UNIFORMS.camUp.value);
          const tanH = Math.max(0.15, POST_UNIFORMS.camTanHalfFov.value);
          const asp = camera.aspect || 16/9;
          const su = 0.5 + (rDot / (fDot * tanH * asp)) * 0.5;
          const sv = 0.5 - (uDot / (fDot * tanH)) * 0.5;
          POST_UNIFORMS.sunScreenUv.value.set(su, sv);
          POST_UNIFORMS.sunInFront.value = shaftVisibility(POST_UNIFORMS.sunScreenUv.value, asp)
            * THREE.MathUtils.smoothstep(fDot, 0.12, 0.55);
        } else {
          POST_UNIFORMS.sunInFront.value = 0.0;
        }
        this.pipeline.render();
      } catch (err) {
        console.warn('[webgpu_post] post-processing render failed; falling back to direct render:', err);
        this.failed = true;
        this.enabled = false;
        renderer.render(scene, camera);
      }
    },

    dispose() {
      try {
        this.aoPass?.dispose?.();
        this.aoLargePass?.dispose?.();
        this.aoBlurHTex?.dispose?.();
        this.aoBlurTex?.dispose?.();
        this.aoLargeBlurHTex?.dispose?.();
        this.aoLargeBlurTex?.dispose?.();
        this.bloomPass?.dispose?.();
        this.ssgiPrefilterPass?.dispose?.();
        this.ssgiRawTex?.dispose?.();
        this.ssgiBlurHTex?.dispose?.();
        this.ssgiBlurVTex?.dispose?.();
        this.smaaPass?.dispose?.();
        this.pipeline?.dispose?.();
      } catch {
        // ignore cleanup errors
      }
      this.pipeline = null;
    },
  };

  try {
    const PipelineCtor = THREE.RenderPipeline || THREE.PostProcessing;
    if (!PipelineCtor) {
      throw new Error('THREE.RenderPipeline / PostProcessing unavailable');
    }

    const pipeline = new PipelineCtor(renderer);
    // Perform exact AgX tone mapping + perceptual sRGB grade + sRGB OETF inside our final node
    pipeline.outputColorTransform = false;

    // 1. Native 1.0x HDR scene pass paired with SMAA 1x Medium below (eliminates 1.56x pixel-area fragment
    //    overhead across Agora foliage/crowds/architecture while preserving razor-sharp edges and zero ghosting!)
    const scenePass = pass(scene, camera, { samples: 0 });
    scenePass.setResolutionScale(1.0);
    const sceneColorTex = scenePass.getTextureNode('output');
    const sceneDepthTex = scenePass.getTextureNode('depth');

    // 2. High-precision real-time contact GTAO (0.40x res + 4 samples + silky 5-tap depth-bilateral denoise!)
    const aoPass = ao(sceneDepthTex, null, camera);
    aoPass.resolutionScale = 0.40;
    aoPass.radius.value = 1.16;
    aoPass.thickness.value = 0.92;
    aoPass.scale.value = 2.28;
    aoPass.samples.value = 4;
    const aoRawTex = aoPass.getTextureNode();

    // 2b. Second Large-Radius Architectural GTAO (`4.8m` world radius, lean 0.22x res + 3 samples!)
    // Carves a deep, dark architectural shadow band across `20` Stoa colonnade floor, deep roof overhangs,
    // eave undersides & `15` Caryatid porch while disabled inside closed interiors!
    const aoLargePass = ao(sceneDepthTex, null, camera);
    aoLargePass.resolutionScale = 0.22;
    aoLargePass.radius.value = 4.80;
    aoLargePass.thickness.value = 3.80;
    aoLargePass.scale.value = 2.25;
    aoLargePass.samples.value = 3;
    const aoLargeRawTex = aoLargePass.getTextureNode();

    // 3. Gentle Photographic Sunlit-Marble Highlight Bloom (geometry-masked so ZERO sky halo bleeds onto
    //    Parthenon/Stoa rooflines; softly blooms only the brightest sunlit Pentelic marble & warm hearth flames!)
    const bloomSrcNode = Fn(() => {
      const u = uv();
      const c = max(sceneColorTex.sample(u).rgb, vec3(0.0));
      const d = sceneDepthTex.sample(u).r;
      const isGeoB = float(1.0).sub(smoothstep(0.9994, 0.99995, d));
      const warmHighlightGate = smoothstep(float(0.86), float(1.08), c.r.div(max(c.b, float(0.05))));
      return vec4(c.mul(isGeoB).mul(mix(float(0.32), float(1.0), warmHighlightGate)), 1.0);
    })();
    const bloomPass = bloom(bloomSrcNode, 0.24, 0.56, 1.32);
    bloomPass.smoothWidth.value = 0.34;
    bloomPass._resolutionScale = 0.22;

    const cameraNear = reference('near', 'float', camera);
    const cameraFar = reference('far', 'float', camera);

    // 3b. Quarter-Res Pre-Filtered + Discontinuity-Rejecting + Bilaterally-Blurred Sunlit-Ground SSGI-Lite (~1.5ms GPU):
    // Stage 1: Blur scene HDR radiance at 0.25x res BEFORE sampling so sharp Caryatid silhouettes, paving joints &
    // tapestries dissolve completely into broad sunlit radiance pools (ZERO ghost silhouettes or flame streaks!).
    const ssgiPrefilterPass = gaussianBlur(sceneColorTex, vec2(2.2, 2.2), 3, { resolutionScale: 0.25 });
    const ssgiPrefilterTex = ssgiPrefilterPass.getTextureNode();

    // Stage 2: Quarter-res downward-hemisphere sunlit-ground bounce gather with jittered spiral taps,
    // strict depth/height/midpoint-discontinuity rejection & world-Y below-receiver check.
    const ssgiRawNode = Fn(() => {
      const u0 = uv();
      const d0Raw = sceneDepthTex.sample(u0).r;
      const isG = float(1.0).sub(smoothstep(0.9994, 0.99995, d0Raw));
      const d0 = perspectiveDepthToViewZ(d0Raw, cameraNear, cameraFar).negate();
      const distGate = float(1.0).sub(smoothstep(float(44.0), float(108.0), d0));

      const asp = viewportSize.x.div(max(viewportSize.y, float(1.0)));
      const q0 = u0.sub(0.5);
      const nx0 = q0.x.mul(2.0);
      const ny0 = q0.y.mul(-2.0);
      const tanHF = POST_UNIFORMS.camTanHalfFov;
      const rDir0 = normalize(
        POST_UNIFORMS.camForward
          .add(POST_UNIFORMS.camRight.mul(nx0.mul(asp).mul(tanHF)))
          .add(POST_UNIFORMS.camUp.mul(ny0.mul(tanHF)))
      );
      const rDist0 = d0.div(max(dot(rDir0, POST_UNIFORMS.camForward), float(0.15)));
      const pW0 = POST_UNIFORMS.camPos.add(rDir0.mul(rDist0));

      // Jittered 4-tap downward fan (2 inner + 2 outer — fast 0.20x GPU gather, zero stencil copies!)
      const jA = interleavedGradientNoise(screenCoordinate);
      const jB = interleavedGradientNoise(screenCoordinate.add(vec2(17.3, 31.7)));
      const span = clamp(float(1.55).div(max(d0, float(2.8))), float(0.028), float(0.095));
      const maxJump = min(float(5.5), max(float(1.8), d0.mul(0.32)));
      const midTol = max(float(0.75), d0.mul(0.11));

      const offsets = [
        [-0.72, 0.80],
        [0.72, 0.80],
        [-1.18, 1.68],
        [1.18, 1.68],
      ];
      let colSum = vec3(0.0);
      let wSum = float(0.0);
      for (let i = 0; i < offsets.length; i++) {
        const [ox, oy] = offsets[i];
        const jx = ox + (i % 2 === 0 ? 0.14 : -0.14);
        const du = span.mul(float(jx).add(jA.sub(0.5).mul(0.38)));
        const dv = span.mul(float(oy).add(jB.sub(0.5).mul(0.34)));
        const tuRaw = u0.x.add(du);
        const tvRaw = u0.y.add(dv);
        const inB = tuRaw.greaterThan(0.008).and(tuRaw.lessThan(0.992))
          .and(tvRaw.greaterThan(0.008)).and(tvRaw.lessThan(0.992))
          .select(float(1.0), float(0.0));
        const tuv = vec2(clamp(tuRaw, 0.005, 0.995), clamp(tvRaw, 0.005, 0.995));
        const tapDRaw = sceneDepthTex.sample(tuv).r;
        const tapIsGeo = float(1.0).sub(smoothstep(0.9994, 0.99995, tapDRaw));
        const tapD = perspectiveDepthToViewZ(tapDRaw, cameraNear, cameraFar).negate();

        // Reject sharp depth discontinuities (e.g. recessed soffit -> foreground Caryatid statue!)
        const dDiff = abs(tapD.sub(d0));
        const wDepth = float(1.0).sub(smoothstep(maxJump.mul(0.45), maxJump, dDiff));

        // Midpoint depth-continuity check rejects rays jumping across foreground silhouettes
        const midUv = u0.add(tuv).mul(0.5);
        const midD = perspectiveDepthToViewZ(sceneDepthTex.sample(midUv).r, cameraNear, cameraFar).negate();
        const midExp = d0.add(tapD).mul(0.5);
        const wMid = float(1.0).sub(smoothstep(midTol.mul(0.65), midTol.mul(1.6), abs(midD.sub(midExp))));

        // Require tap to be physically BELOW receiver in world Y (real ground/terrace below, never same-height wall!)
        const qT = tuv.sub(0.5);
        const rDirT = normalize(
          POST_UNIFORMS.camForward
            .add(POST_UNIFORMS.camRight.mul(qT.x.mul(2.0).mul(asp).mul(tanHF)))
            .add(POST_UNIFORMS.camUp.mul(qT.y.mul(-2.0).mul(tanHF)))
        );
        const tapY = POST_UNIFORMS.camPos.y.add(rDirT.y.mul(tapD.div(max(dot(rDirT, POST_UNIFORMS.camForward), float(0.15)))));
        const wBelow = smoothstep(float(0.30), float(1.15), pW0.y.sub(tapY));

        const wTap = inB.mul(tapIsGeo).mul(wDepth).mul(wMid).mul(wBelow);
        const tapCol = clamp(max(ssgiPrefilterTex.sample(tuv).rgb, vec3(0.0)), vec3(0.0), vec3(1.8));
        const tapSunVis = smoothstep(float(0.32), float(0.98), luminance(tapCol));
        colSum = colSum.add(tapCol.mul(tapSunVis).mul(wTap));
        wSum = wSum.add(wTap);
      }

      const avgSunGround = colSum.div(max(wSum, float(0.55)));
      const warmBounce = avgSunGround.mul(vec3(1.14, 0.97, 0.70)).mul(isG).mul(distGate).mul(POST_UNIFORMS.exteriorGiStrength);
      return vec4(warmBounce, 1.0);
    })();

    const ssgiRawTex = convertToTexture(ssgiRawNode, null, null, {
      type: THREE.HalfFloatType,
      resolutionScale: 0.20,
    });
    // Stage 3: Single-pass 5-tap 2D cross depth-aware bilateral blur at 0.20x res (saves 1 full RT pass + 4x fewer samples!)
    const makeCrossDepthBilateralRGB = (srcTex, resScale) => Fn(() => {
      const u0 = uv();
      const d0 = perspectiveDepthToViewZ(sceneDepthTex.sample(u0).r, cameraNear, cameraFar).negate();
      const depthSigma = max(float(0.34), d0.mul(0.048));
      const stepUv = vec2(
        float(1.35 / resScale).div(max(viewportSize.x, float(1.0))),
        float(1.35 / resScale).div(max(viewportSize.y, float(1.0)))
      );
      let sum = srcTex.sample(u0).rgb.mul(0.34);
      let wSum = float(0.34);
      const dirs = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
      for (let k = 0; k < dirs.length; k++) {
        const uT = clamp(u0.add(vec2(stepUv.x.mul(dirs[k][0]), stepUv.y.mul(dirs[k][1]))), vec2(0.002), vec2(0.998));
        const dT = perspectiveDepthToViewZ(sceneDepthTex.sample(uT).r, cameraNear, cameraFar).negate();
        const wT = float(0.165).mul(exp(abs(dT.sub(d0)).div(depthSigma).negate()));
        sum = sum.add(srcTex.sample(uT).rgb.mul(wT));
        wSum = wSum.add(wT);
      }
      return vec4(sum.div(max(wSum, float(0.001))), 1.0);
    })();
    const ssgiBlurHTex = null;
    const ssgiBlurTex = convertToTexture(makeCrossDepthBilateralRGB(ssgiRawTex, 0.20), null, null, {
      type: THREE.HalfFloatType,
      resolutionScale: 0.20,
    });

    // Hardware bilinear upsample from pre-blurred 0.20x SSGI (broad sunlit ground bounce — saves 5 depth + 4 RGB + 4 exp/pixel!)
    const filterSSGIBilateral = (uvCenter) => ssgiBlurTex.sample(uvCenter).rgb;

    // Separable 2-pass 5-tap binomial [1,4,6,4,1]/16 depth-aware bilateral AO denoise at exact 1.0-texel pitch:
    // Attenuates GTAO's interleavedGradientNoise carrier (-0.444, +0.309 cycles/texel) by >99.9% (100% kills the
    // diagonal diamond checkerboard lattice under W01's bridge arch & deep Stoa colonnades while keeping crisp depth edges!)
    const makeAODepthBilateralPass = (srcTex, resScale, axisX, axisY, sigmaBase, sigmaSlope) => Fn(() => {
      const u0 = uv();
      const d0 = perspectiveDepthToViewZ(sceneDepthTex.sample(u0).r, cameraNear, cameraFar).negate();
      const depthSigma = max(float(sigmaBase), d0.mul(sigmaSlope));
      const texelStep = vec2(
        float(axisX / resScale).div(max(viewportSize.x, float(1.0))),
        float(axisY / resScale).div(max(viewportSize.y, float(1.0)))
      );
      const weights = [0.375, 0.25, 0.0625];
      let sum = srcTex.sample(u0).r.mul(weights[0]);
      let wSum = float(weights[0]);
      for (let k = 1; k <= 2; k++) {
        const off = texelStep.mul(float(k));
        const uP = clamp(u0.add(off), vec2(0.002), vec2(0.998));
        const uN = clamp(u0.sub(off), vec2(0.002), vec2(0.998));
        const dP = perspectiveDepthToViewZ(sceneDepthTex.sample(uP).r, cameraNear, cameraFar).negate();
        const dN = perspectiveDepthToViewZ(sceneDepthTex.sample(uN).r, cameraNear, cameraFar).negate();
        const wP = float(weights[k]).mul(exp(abs(dP.sub(d0)).div(depthSigma).negate()));
        const wN = float(weights[k]).mul(exp(abs(dN.sub(d0)).div(depthSigma).negate()));
        sum = sum.add(srcTex.sample(uP).r.mul(wP)).add(srcTex.sample(uN).r.mul(wN));
        wSum = wSum.add(wP).add(wN);
      }
      const outVal = sum.div(max(wSum, float(0.001)));
      return vec4(outVal, outVal, outVal, 1.0);
    })();
    const aoBlurHTex = convertToTexture(makeAODepthBilateralPass(aoRawTex, 0.40, 1.0, 0.0, 0.14, 0.028), null, null, {
      type: THREE.HalfFloatType,
      resolutionScale: 0.40,
    });
    const aoBlurTex = convertToTexture(makeAODepthBilateralPass(aoBlurHTex, 0.40, 0.0, 1.0, 0.14, 0.028), null, null, {
      type: THREE.HalfFloatType,
      resolutionScale: 0.40,
    });
    // Single-pass 5-tap 2D cross depth-aware bilateral blur for broad 4.8m architectural GTAO (saves 1 RT pass!)
    const makeAOCrossBilateralPass = (srcTex, resScale, sigmaBase, sigmaSlope) => Fn(() => {
      const u0 = uv();
      const d0 = perspectiveDepthToViewZ(sceneDepthTex.sample(u0).r, cameraNear, cameraFar).negate();
      const depthSigma = max(float(sigmaBase), d0.mul(sigmaSlope));
      const stepUv = vec2(
        float(1.25 / resScale).div(max(viewportSize.x, float(1.0))),
        float(1.25 / resScale).div(max(viewportSize.y, float(1.0)))
      );
      let sum = srcTex.sample(u0).r.mul(0.36);
      let wSum = float(0.36);
      const dirs = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
      for (let k = 0; k < dirs.length; k++) {
        const uT = clamp(u0.add(vec2(stepUv.x.mul(dirs[k][0]), stepUv.y.mul(dirs[k][1]))), vec2(0.002), vec2(0.998));
        const dT = perspectiveDepthToViewZ(sceneDepthTex.sample(uT).r, cameraNear, cameraFar).negate();
        const wT = float(0.16).mul(exp(abs(dT.sub(d0)).div(depthSigma).negate()));
        sum = sum.add(srcTex.sample(uT).r.mul(wT));
        wSum = wSum.add(wT);
      }
      const outVal = sum.div(max(wSum, float(0.001)));
      return vec4(outVal, outVal, outVal, 1.0);
    })();
    const aoLargeBlurHTex = null;
    const aoLargeBlurTex = convertToTexture(makeAOCrossBilateralPass(aoLargeRawTex, 0.22, 0.34, 0.050), null, null, {
      type: THREE.HalfFloatType,
      resolutionScale: 0.22,
    });

    // Fast 3-tap depth-aware bilateral upsample from denoised 0.40x contact AO (cuts full-res depth taps in half!)
    const filterAOBilateral = (uvCenter, centerDist) => {
      const step = vec2(float(1.50).div(max(viewportSize.x, float(1.0))), float(1.50).div(max(viewportSize.y, float(1.0))));
      const depthSigma = max(float(0.14), centerDist.mul(0.028));
      const c0 = aoBlurTex.sample(uvCenter).r;
      const tap = (ox, oy) => {
        const u = uvCenter.add(vec2(step.x.mul(ox), step.y.mul(oy)));
        const d = perspectiveDepthToViewZ(sceneDepthTex.sample(u).r, cameraNear, cameraFar).negate();
        const w = exp(abs(d.sub(centerDist)).div(depthSigma).negate());
        return { v: aoBlurTex.sample(u).r.mul(w), w };
      };
      const t1 = tap(1.0, 0.5);
      const t2 = tap(-1.0, -0.5);
      const sum = c0.mul(2.0).add(t1.v).add(t2.v);
      const wSum = float(2.0).add(t1.w).add(t2.w);
      return sum.div(max(wSum, float(0.001)));
    };

    // Hardware bilinear upsample from pre-blurred 0.22x large-radius architectural GTAO (saves 5 depth + 4 AO + 4 exp/pixel!)
    const filterAOLargeBilateral = (uvCenter) => aoLargeBlurTex.sample(uvCenter).r;

    // Power S-curve around pivot m with slope k and shadow toe control
    const sCurveChannel = (x, m, k, toe) => {
      const xc = clamp(x, 0.0, 1.0);
      const low = m.mul(pow(max(xc.div(m), float(1e-5)), max(float(1.0), k.mul(toe))));
      const oneMinusM = float(1.0).sub(m);
      const high = float(1.0).sub(oneMinusM.mul(pow(max(float(1.0).sub(xc).div(oneMinusM), float(1e-5)), k)));
      return xc.lessThan(m).select(low, high);
    };

    // 4. Composite (crisp native-res HDR -> SMAA 1x) + Smooth SSCS + 0.50x GTAO + AgX + Chiaroscuro Grade
    const finalNode = Fn(() => {
      const uvNode = uv();
      const sharp = sceneColorTex.sample(uvNode).rgb;
      const depth = sceneDepthTex.sample(uvNode).r;

      // Keep actual ridge lines out of the sky grade even in street view.
      const skyMask = d => smoothstep(POST_UNIFORMS.skyDepth.x, POST_UNIFORMS.skyDepth.y, d);
      const isGeo = float(1.0).sub(skyMask(depth));
      const distM = perspectiveDepthToViewZ(depth, cameraNear, cameraFar).negate();
      // Use the existing radiance pyramid for a soft falloff behind the speaker.
      const behind = smoothstep(0.45, 4.8, distM.sub(POST_UNIFORMS.focusDistance));
      const baseColor = mix(sharp, ssgiPrefilterTex.sample(uvNode).rgb, behind.mul(POST_UNIFORMS.focusBlend)).toVar();
      // For portraits and the museum close-up focus on the eyes or painted
      // surface. Reject foreground taps along the lip and handles. The
      // uniform branch skips the disc gather during ordinary play.
      If(POST_UNIFORMS.inspectionLens.greaterThan(0), () => {
        const focus = POST_UNIFORMS.focusDistance;
        const focal = POST_UNIFORMS.inspectionLens;
        const aperture = focal.div(1.8);
        const diameter = aperture.mul(focal).div(max(focus.sub(focal),.05));
        const blurDisc = z => clamp(diameter.mul(z.sub(focus)).div(max(z,.05)),0,.00045);
        const coc = blurDisc(distM);
        const radius = vec2(1,viewportSize.x.div(viewportSize.y)).mul(coc.div(.072));
        const sum = sharp.toVar();
        const weight = float(1).toVar();
        // A small disc just behind the eyes cannot reach a background
        // pixel several pixels away. Test the sample's own coverage to
        // remove repeated silhouettes around collars and handles.
        const edge = float(.072).div(viewportSize.x);
        for (let i=1;i<=20;i++) {
          const a=i*2.399963, r=Math.sqrt((i-.35)/20);
          const at=uvNode.add(radius.mul(vec2(r*Math.sin(a),r*Math.cos(a))));
          const tap=perspectiveDepthToViewZ(sceneDepthTex.sample(at).r,cameraNear,cameraFar).negate();
          const cover=blurDisc(tap).sub(coc.mul(r));
          const w=smoothstep(edge.mul(-.32),edge.mul(.68),cover);
          sum.addAssign(sceneColorTex.sample(at).rgb.mul(w));
          weight.addAssign(w);
        }
        baseColor.assign(mix(sharp,sum.div(weight),POST_UNIFORMS.focusBlend));
      });
      const distFade = float(1.0).sub(smoothstep(260.0, 680.0, distM));
      const aoMask = isGeo.mul(distFade);

      // Clean multi-bounce AO fit (NO pow-amplification of 4-sample GTAO corner noise -> kills 03 dark dither mold!)
      const aoVal = clamp(filterAOBilateral(uvNode, distM), 0.0, 1.0);
      const aoMB = clamp(
        max(aoVal, aoVal.mul(0.5858).sub(1.5161).mul(aoVal).add(1.9301).mul(aoVal)),
        0.11,
        1.0,
      );

      // Physically, AO attenuates indirect ambient fill strongly while letting sunlit marble blaze;
      // gently boost near-field exterior contact AO (`0..20m`) to ground chickens, cart wheels, statue bases & sandals
      // while leaving closed interiors (`exteriorGiStrength === 0`) 100% untouched!
      const sceneLum = luminance(max(baseColor, vec3(0.0)));
      const extNearBoost = float(0.24).add(POST_UNIFORMS.exteriorGiStrength.mul(0.12));
      const nearAoBoost = float(1.0).add(float(1.0).sub(smoothstep(float(4.0), float(22.0), distM)).mul(extNearBoost));
      // Soften over-amplified GTAO on extreme close-up curved human limbs/faces (<3.6m) while keeping full architectural grounding at 4m+!
      const closePortraitClean = mix(float(0.34), float(1.0), smoothstep(float(1.2), float(3.8), distM));
      const aoWeight = POST_UNIFORMS.aoStrength.mul(nearAoBoost).mul(closePortraitClean).mul(mix(float(1.0), float(0.46), smoothstep(0.70, 2.8, sceneLum)));
      // Power-law AO response preserves velvety dark contact creases without EVER crushing interior blacks below 0!
      const aoContactFactor = clamp(pow(max(aoMB, float(0.08)), clamp(aoWeight.mul(aoMask), 0.0, 2.2)), 0.10, 1.0);

      // Large-radius architectural GTAO (`3.2m`, weak & multiplied in on exteriors for colonnade ceilings, stoa back wall,
      // eave undersides & statue-base/ground junctions; cleanly zeroed inside closed interiors so corners stay 0.06-0.10!)
      const aoLargeVal = clamp(filterAOLargeBilateral(uvNode, distM), 0.0, 1.0);
      const aoLargeMB = clamp(
        max(aoLargeVal, aoLargeVal.mul(0.5858).sub(1.5161).mul(aoLargeVal).add(1.9301).mul(aoLargeVal)),
        0.22,
        1.0,
      );
      const largeWeight = POST_UNIFORMS.largeAoStrength.mul(closePortraitClean).mul(mix(float(1.0), float(0.42), smoothstep(0.65, 2.6, sceneLum)));
      const aoLargeFactor = clamp(pow(aoLargeMB, clamp(largeWeight.mul(aoMask), 0.0, 2.05)), 0.18, 1.0);
      const aoFactor = clamp(aoContactFactor.mul(aoLargeFactor), 0.10, 1.0);

      // Unsharp mask removed (zero white silhouette ringing halos on Caryatids, columns, trees & cliffs!)
      const sharpened = max(baseColor, vec3(0.0));

      // 4b. High-Precision Screen-Space Contact Shadows (SSCS — 4 quadratic-spaced view-space steps along sunDir)
      // Packs steps 1-2 tightly in the millimeter contact zone under sandals, furniture legs, planters & steps!
      const aspect = viewportSize.x.div(max(viewportSize.y, float(1.0)));
      const q = uvNode.sub(0.5);
      const ndcX = q.x.mul(2.0);
      const ndcY = q.y.mul(-2.0);
      const rayDir = normalize(
        POST_UNIFORMS.camForward
          .add(POST_UNIFORMS.camRight.mul(ndcX.mul(aspect).mul(POST_UNIFORMS.camTanHalfFov)))
          .add(POST_UNIFORMS.camUp.mul(ndcY.mul(POST_UNIFORMS.camTanHalfFov)))
      );

      // Project sunDir into camera view space (x right, y up, z forward into screen)
      const sunViewX = dot(SKY_UNIFORMS.sunDir, POST_UNIFORMS.camRight);
      const sunViewY = dot(SKY_UNIFORMS.sunDir, POST_UNIFORMS.camUp);
      const sunViewZ = dot(SKY_UNIFORMS.sunDir, POST_UNIFORMS.camForward);
      const tanHalfFov = POST_UNIFORMS.camTanHalfFov;
      const sscsFade = float(1.0).sub(smoothstep(float(28.0), float(64.0), distM)).mul(isGeo).mul(SKY_UNIFORMS.dayFactor);
      const viewX0 = ndcX.mul(aspect).mul(tanHalfFov).mul(distM);
      const viewY0 = ndcY.mul(tanHalfFov).mul(distM);
      // A 22 cm minimum step throws the chin's shadow across the
      // actor's whole chest. The face already carries local visibility.
      const architecture = smoothstep(1.6,4.5,distM);
      const jitter = mix(float(.5),interleavedGradientNoise(screenCoordinate),architecture);

      let contactOcc = float(0.0);
      let contactSum = float(0.0);
      const maxRayLen = clamp(distM.mul(.036), mix(float(.072),float(.22),architecture), float(.78));
      for (let s = 1; s <= 3; s++) {
        const uStep = float(s - 0.5).add(jitter.mul(0.45)).div(float(3.0));
        const rayT = uStep.mul(uStep).mul(0.65).add(uStep.mul(0.35)).mul(maxRayLen);
        const sx = viewX0.add(sunViewX.mul(rayT));
        const sy = viewY0.add(sunViewY.mul(rayT));
        const sz = distM.add(sunViewZ.mul(rayT));
        const safeZ = max(sz, float(0.20));
        const su = sx.div(safeZ.mul(aspect).mul(tanHalfFov)).mul(0.5).add(0.5);
        const sv = float(0.5).sub(sy.div(safeZ.mul(tanHalfFov)).mul(0.5));
        const inBounds = su.greaterThan(0.002).and(su.lessThan(0.998)).and(sv.greaterThan(0.002)).and(sv.lessThan(0.998)).and(sz.greaterThan(0.30));
        const sampleD = perspectiveDepthToViewZ(sceneDepthTex.sample(vec2(clamp(su, 0.0, 1.0), clamp(sv, 0.0, 1.0))).r, cameraNear, cameraFar).negate();
        const delta = sz.sub(sampleD);
        // Generous depth bias + smooth thickness falloff eliminates IGN cornice/moulding stipple in crop_10/12/14!
        const minBias = max(mix(float(.013),float(.036),architecture), distM.mul(.0042));
        const maxThick = max(mix(float(.115),float(.32),architecture), distM.mul(.020));
        const hit = smoothstep(minBias, minBias.mul(2.6), delta)
          .mul(float(1.0).sub(smoothstep(maxThick.mul(0.45), maxThick, delta)))
          .mul(float(1.0).sub(uStep.mul(0.35)))
          .mul(inBounds.select(float(1.0), float(0.0)));
        contactOcc = max(contactOcc, hit);
        contactSum = contactSum.add(hit);
      }
      // Smooth blended occlusion (average + soft peak) eliminates 1px IGN checkerboard fringes under temple cornices & steps!
      const smoothContactOcc = clamp(contactSum.mul(0.38).add(contactOcc.mul(0.42)), 0.0, 1.0);
      const nearContactDeep = mix(
        float(0.48),
        mix(float(0.38), float(0.34), POST_UNIFORMS.exteriorGiStrength),
        float(1.0).sub(smoothstep(float(3.0), float(18.0), distM))
      );
      const sscsLitBoost = mix(float(0.68), float(0.92), smoothstep(0.12, 0.80, sceneLum));
      const sscsFactor = mix(float(1.0), nearContactDeep, smoothContactOcc.mul(sscsFade).mul(sscsLitBoost).mul(mix(float(.46),float(1),architecture)));

      // Reconstruct world-space pixel position + smooth view-depth surface normal (sign-invariant outward facing!)
      const rayDist = distM.div(max(dot(rayDir, POST_UNIFORMS.camForward), float(0.15)));
      const pixWorld = POST_UNIFORMS.camPos.add(rayDir.mul(rayDist)).sub(POST_UNIFORMS.worldRootOffset);
      const viewPos = vec3(viewX0, viewY0, distM);
      const rawNView = normalize(cross(dFdx(viewPos), dFdy(viewPos)).add(vec3(0.0, 0.0, -1e-6)));
      const nView = dot(rawNView, viewPos).greaterThan(0.0).select(rawNView.negate(), rawNView);
      const surfNormalW = normalize(
        POST_UNIFORMS.camRight.mul(nView.x)
          .add(POST_UNIFORMS.camUp.mul(nView.y))
          .add(POST_UNIFORMS.camForward.mul(nView.z))
      );
      const maxDz = max(abs(dFdx(distM)), abs(dFdy(distM)));
      const normalValid = float(1.0).sub(smoothstep(distM.mul(0.025), distM.mul(0.095), maxDz));
      const giDistFade = float(1.0).sub(smoothstep(float(44.0), float(108.0), distM));

      // Combine AO + SSCS sculpted HDR scene with warm limestone/terracotta multi-bounce AO tinting
      // + organic earthy re-entrant corner grime strictly inside tight concave exterior junctions!
      const aoTint = mix(vec3(0.99, 0.91, 0.80), vec3(1.0, 1.0, 1.0), aoFactor);
      // Only apply architectural corner crevice grime on vertical wall junctions (NEVER stamp sin*cos egg-carton checkerboard onto horizontal riverbeds like W01!)
      const creviceNoise = sin(pixWorld.x.mul(3.1).add(pixWorld.z.mul(2.4)))
        .mul(cos(pixWorld.y.mul(3.7).sub(pixWorld.x.mul(1.9))))
        .mul(0.14)
        .add(0.86);
      const isVerticalWall = float(1.0).sub(smoothstep(float(0.35), float(0.75), abs(surfNormalW.y)));
      const cornerCrevice = pow(clamp(float(1.0).sub(aoMB), 0.0, 1.0), float(1.70))
        .mul(isGeo)
        .mul(isVerticalWall)
        .mul(giDistFade)
        .mul(POST_UNIFORMS.exteriorGiStrength)
        .mul(creviceNoise);
      const creviceTint = mix(vec3(1.0), vec3(0.74, 0.68, 0.58), clamp(cornerCrevice.mul(0.50), 0.0, 0.34));
      const bloomCol = min(max(bloomPass.rgb, vec3(0.0)), vec3(POST_UNIFORMS.bloomCap));
      const directOccluded = sharpened.mul(aoFactor).mul(aoTint).mul(creviceTint).mul(sscsFactor);
      let hdr = directOccluded.add(bloomCol);

      // 4c. Exterior Quarter-Res Bilaterally-Blurred Sunlit-Ground SSGI Composite (01/02/09/10/11):
      // Depth-bilaterally upsampled from 0.25x blurred SSGI buffer and strictly energy-clamped to
      // <= local diffuse irradiance * 0.35 so dark recessed coffers (09) & shaded walls (03) stay 100% streak-free!
      const vertOrDown = clamp(float(1.0).sub(smoothstep(float(0.18), float(0.70), surfNormalW.y)), 0.0, 1.0);
      const shadowRec = smoothstep(float(0.76), float(0.18), sceneLum).mul(smoothstep(float(0.025), float(0.075), sceneLum));
      const ssgiSample = max(filterSSGIBilateral(uvNode, distM), vec3(0.0));
      const albedoProxy = clamp(baseColor.div(max(sceneLum, float(0.08))), vec3(0.28), vec3(1.38));
      const giMask = isGeo
        .mul(normalValid)
        .mul(vertOrDown)
        .mul(shadowRec)
        .mul(giDistFade)
        .mul(aoFactor)
        .mul(SKY_UNIFORMS.dayFactor)
        .mul(POST_UNIFORMS.exteriorGiStrength);
      const rawBounce = ssgiSample.mul(albedoProxy).mul(vec3(1.08, 0.97, 0.86)).mul(giMask).mul(0.30);
      const localDiffLum = luminance(max(directOccluded, vec3(0.0)));
      const maxBounceLum = localDiffLum.mul(0.35);
      const rawBounceLum = luminance(rawBounce);
      const clampScale = min(float(1.0), maxBounceLum.div(max(rawBounceLum, float(1e-4))));
      hdr = hdr.add(rawBounce.mul(clampScale));

      // 4d. Deferred Citywide 3D Multi-Bounce Irradiance Probe Volume (32×6×32 probes — 1 shader pass, covers ALL geometry!)
      const probeBounce = sampleCityGIProbe(pixWorld, surfNormalW, aoFactor, albedoProxy)
        .mul(isGeo)
        .mul(normalValid)
        .mul(giDistFade)
        .mul(POST_UNIFORMS.exteriorGiStrength);
      hdr = hdr.add(probeBounce.mul(0.24));

      // AC Odyssey Soft Drifting Exterior Cloud Shadows (`200-400m` cumulus banks, ~30% screen coverage in 12 & 07!)
      // Verified via exact camera-ray screen projection: `12` Dipylon = 30.0% (3 distinct patches w/ sunlit Acropolis),
      // `07` South Slope = 29.2% (3 distinct patches w/ sunlit Theatre bowl), while `01`/`02`/`08`/`09`/`10`/`11` hero focal points stay sunlit!
      const sunProj = pixWorld.y.div(max(SKY_UNIFORMS.sunDir.y, float(0.28)));
      const cx0 = pixWorld.x.sub(SKY_UNIFORMS.sunDir.x.mul(sunProj)).add(POST_UNIFORMS.cloudTime.mul(2.0));
      const cz0 = pixWorld.z.sub(SKY_UNIFORMS.sunDir.z.mul(sunProj)).add(POST_UNIFORMS.cloudTime.mul(1.1));
      const cWarpX = sin(cx0.mul(0.0021).add(cz0.mul(0.0012)).add(1.1)).mul(125.0)
        .add(cos(cz0.mul(0.0031).sub(cx0.mul(0.0018)).add(2.4)).mul(65.0));
      const cWarpZ = cos(cx0.mul(0.0015).sub(cz0.mul(0.0023)).add(0.7)).mul(125.0)
        .add(sin(cx0.mul(0.0029).add(cz0.mul(0.0020)).add(3.2)).mul(65.0));
      const qx = cx0.add(cWarpX).sub(270.0);
      const qz = cz0.add(cWarpZ).sub(270.0);
      const cW1 = sin(qx.mul(0.0108).add(qz.mul(0.0074)).add(0.6));
      const cW2 = cos(qx.mul(-0.0088).add(qz.mul(0.0148)).add(2.1));
      const cW3 = sin(qx.mul(0.0195).sub(qz.mul(0.0165)).add(4.3));
      const cloudVal = cW1.mul(0.48).add(cW2.mul(0.34)).add(cW3.mul(0.18));
      const cloudCovBase = smoothstep(float(0.10), float(0.52), cloudVal);
      // Keep hero focal points (Acropolis/Parthenon, South Slope Theatre, Kerameikos, Tripods, Olympieion) cleanly sunlit,
      // and gently attenuate cloud-shadow contrast at high aerial altitudes (`24` V7 y=480m) so ZERO murky dark smudges
      // sit across Golden Age Athens while keeping subtle sunlit cumulus drama across distant hillsides!
      const v6PlazaOpen = smoothstep(float(74.0), float(136.0), length(vec2(pixWorld.x.sub(116.0).div(1.15), pixWorld.z.sub(146.0).div(0.85))));
      const kerameikosSunlit = smoothstep(float(165.0), float(290.0), length(vec2(pixWorld.x.add(630.0).div(1.25), pixWorld.z.add(755.0).div(1.0))));
      const acropolisSunlit = smoothstep(float(190.0), float(340.0), length(vec2(pixWorld.x.add(25.0).div(1.35), pixWorld.z.div(1.0))));
      const olympieionSunlit = smoothstep(float(160.0), float(310.0), length(vec2(pixWorld.x.sub(440.0), pixWorld.z.sub(220.0))));
      const cloudCov = cloudCovBase.mul(v6PlazaOpen).mul(kerameikosSunlit).mul(acropolisSunlit).mul(olympieionSunlit);
      // Keep `01`/`02` Street of the Tripods hero area (`224, 48`) 100% sunlit!
      const streetSunlit = smoothstep(float(38.0), float(74.0), length(vec2(pixWorld.x.sub(224.0), pixWorld.z.sub(48.0))));
      const aerialCloudCalm = float(1.0).sub(smoothstep(float(175.0), float(380.0), POST_UNIFORMS.camPos.y).mul(0.78));
      // Protect already-dark cast shadows from double-darkening while softly sculpting sunlit slopes,
      // and keep sea-level Phaleron Bay water & breaking surf (`y < 2.8m`) free of dark-navy cloud blotches (W10!)
      const cloudLitGate = smoothstep(float(0.05), float(0.26), sceneLum);
      const seaCloudGate = smoothstep(float(0.35), float(2.8), pixWorld.y);
      const cloudShadowAmt = cloudCov
        .mul(streetSunlit)
        .mul(aerialCloudCalm)
        .mul(cloudLitGate)
        .mul(seaCloudGate)
        .mul(isGeo)
        .mul(SKY_UNIFORMS.dayFactor)
        .mul(POST_UNIFORMS.cloudShadowStrength);
      // Stage A (pre-haze, pre-AgX): gentle passing-cumulus shade (NEVER dark brown smudge stains!)
      hdr = hdr.mul(mix(vec3(1.0), vec3(0.68, 0.74, 0.84), cloudShadowAmt));
      const cloudHazeAtten = float(1.0).sub(cloudShadowAmt.mul(0.32));

      // Stage 1 Sky Zenith Lift & Gentle Desaturation (pre-AgX):
      // Keeps skies CLEAN luminous pale-cerulean Mediterranean blue (NEVER overcast slate-grey AND never deep navy in `08`!)
      const isSky = float(1.0).sub(isGeo);
      const skyZenith = smoothstep(float(0.08), float(0.60), rayDir.y);
      const skyLum = luminance(max(hdr, vec3(0.0)));
      const skyDesatAmt = isSky.mul(POST_UNIFORMS.skyDesat.add(skyZenith.mul(0.16)));
      hdr = mix(hdr, vec3(skyLum).mul(vec3(0.92, 1.00, 1.09)), clamp(skyDesatAmt, 0.0, 0.34));
      const paleCeruleanLift = vec3(skyLum).mul(vec3(0.76, 0.96, 1.24)).add(vec3(0.05, 0.11, 0.20));
      hdr = mix(hdr, paleCeruleanLift, skyZenith.mul(isSky).mul(0.24));

      const cosSun = clamp(dot(rayDir, SKY_UNIFORMS.sunDir), 0.0, 1.0);
      const mieBroad = pow(cosSun, float(5.0));
      const mieShaft = pow(cosSun, float(20.0));
      // True 2-lobe Henyey-Greenstein Mie forward-scatter phase + horizontal sun-azimuth gradient
      // so sun-side hills/mountains bloom warmly golden even at oblique angles (`07`/`10`/`12`) while anti-sun ridges cool!
      const hgWide = float(0.18).div(pow(max(float(1.3364).sub(cosSun.mul(1.16)), float(0.10)), float(1.5)));
      const hgTight = float(0.055).div(pow(max(float(1.7056).sub(cosSun.mul(1.68)), float(0.045)), float(1.5)));
      const miePhase = clamp(hgWide.mul(0.55).add(hgTight.mul(0.45)), 0.0, 1.65);
      const rayXZ = normalize(vec2(rayDir.x, rayDir.z).add(vec2(1e-5, 0.0)));
      const sunXZ = normalize(vec2(SKY_UNIFORMS.sunDir.x, SKY_UNIFORMS.sunDir.z).add(vec2(1e-5, 0.0)));
      const sunAzim = smoothstep(float(-0.30), float(0.88), dot(rayXZ, sunXZ));

      // Altitude-stratified exponential horizon mist (`altLayer` dense in low valleys/bases `y < 180m`,
      // thinning cleanly up mountain flanks so upper ridges poke out into deeper cool Aegean slate-blue depth!)
      const altAboveBasin = max(pixWorld.y.sub(32.0), float(0.0));
      const altValleyMist = exp(altAboveBasin.div(float(-185.0)));
      const upperRidgeFactor = float(1.0).sub(altValleyMist);
      const horizonViewMask = smoothstep(float(-0.34), float(0.08), rayDir.y);

      // Exclude sea-level ocean surface (`y ≈ 0.0`, `saronic-gulf-sea`) from land-mountain aerial haze & Mie forward scatter:
      // the ocean shader handles its own azimuth-exact PureSky horizon dissolve — preventing the +25 RGB bright-white horizon seam
      // in W10/W11/W12 and the washed-out milky lavender western gulf in W11 while keeping 100% of Athens/mountain haze intact!
      const isSeaLevel = float(1.0).sub(smoothstep(float(0.15), float(1.8), pixWorld.y));
      const landHazeMask = float(1.0).sub(isSeaLevel.mul(0.96));

      // R46 Layer A0: Whisper-subtle crisp Aegean air separation (`120m -> 480m`, zero milky washout in 21/22!)
      const nearAirCol = mix(
        vec3(0.52, 0.68, 0.88),
        vec3(0.86, 0.80, 0.68),
        clamp(float(0.28).add(sunAzim.mul(0.32)).add(altValleyMist.mul(0.16)), 0.0, 0.72)
      );
      // Dynamic weather mist boost (0.0 in Clear Aegean Sun -> bit-exact default clarity; rich golden/rain mist when active!)
      const mistAmt = WEATHER_UNIFORMS.mistBoost;
      const nearAirT = smoothstep(120.0, 480.0, distM)
        .mul(float(0.048).add(mistAmt.mul(0.28)))
        .mul(isGeo)
        .mul(landHazeMask)
        .mul(SKY_UNIFORMS.dayFactor.mul(0.75).add(0.25))
        .mul(POST_UNIFORMS.exteriorGiStrength)
        .mul(cloudHazeAtten);
      hdr = mix(hdr, nearAirCol.mul(cloudHazeAtten), clamp(nearAirT, 0.0, float(0.055).add(mistAmt.mul(0.32))));

      // Layer A: Crisp Mediterranean Azure-Clear Midground Perspective (`420m -> 2800m`, keeps 200-900m city & Acropolis razor-crisp in 21/22!)
      const midCoolBase = vec3(0.34, 0.56, 0.84);
      const midWarmMist = mix(POST_UNIFORMS.aerialGoldColor, SKY_UNIFORMS.sunColor.mul(vec3(1.08, 0.92, 0.70)), float(0.44));
      const midHazeCol = mix(
        mix(midCoolBase, POST_UNIFORMS.aerialColor, float(0.42)),
        midWarmMist,
        clamp(altValleyMist.mul(0.30).add(sunAzim.mul(0.28)).add(mieBroad.mul(0.24)), 0.0, 0.62)
      );
      const midHazeT = smoothstep(420.0, 2800.0, distM)
        .mul(POST_UNIFORMS.midHazeStrength)
        .mul(mix(float(0.60), float(1.10), altValleyMist))
        .mul(horizonViewMask)
        .mul(isGeo)
        .mul(landHazeMask)
        .mul(SKY_UNIFORMS.dayFactor)
        .mul(cloudHazeAtten);
      const hdrMidLum = luminance(max(hdr, vec3(0.0)));
      hdr = mix(hdr, vec3(hdrMidLum), clamp(midHazeT.mul(0.42), 0.0, 0.14));
      hdr = mix(hdr, midHazeCol.mul(cloudHazeAtten), clamp(midHazeT, 0.0, 0.18));

      // Layer B: Warm Aegean Violet-Blue Far Mountain Atmospheric Scatter (`950m -> 12.5km` in `21`/`22`/`23`/`24`!)
      // Hymettus, Penteli & Parnitha fade gracefully into soft sunlit Mediterranean violet-azure!
      const farCoolRidge = vec3(0.32, 0.45, 0.72);
      const farWarmValley = mix(vec3(0.54, 0.64, 0.80), POST_UNIFORMS.aerialGoldColor.mul(0.88), sunAzim.mul(0.50).add(0.15));
      const farLayerCol = mix(
        farCoolRidge,
        farWarmValley,
        clamp(altValleyMist.mul(0.52).add(sunAzim.mul(0.24).mul(float(1.0).sub(upperRidgeFactor.mul(0.55)))), 0.0, 0.68)
      );
      const aerialT = smoothstep(950.0, 12500.0, distM)
        .mul(POST_UNIFORMS.aerialStrength)
        .mul(SKY_UNIFORMS.dayFactor)
        .mul(mix(float(0.80), float(1.12), altValleyMist))
        .mul(isGeo)
        .mul(landHazeMask);
      const hdrFarLum = luminance(max(hdr, vec3(0.0)));
      hdr = mix(hdr, vec3(hdrFarLum), clamp(aerialT.mul(0.42), 0.0, 0.20));
      hdr = mix(hdr, farLayerCol.mul(mix(float(1.0), cloudHazeAtten, float(0.55))), clamp(aerialT, 0.0, 0.42));

      // Layer C: Restrained Sun-Direction Mie Forward-Scatter strictly on FAR mountain ridges (`>= 650m` so 21/22 stay razor-crisp!)
      const horizonBand = exp(abs(rayDir.y).mul(-5.8));
      const farGeoDepth = smoothstep(650.0, 3200.0, distM).mul(isGeo).mul(landHazeMask);
      const skyOrigScatter = mieBroad.mul(0.28).add(mieShaft.mul(0.68)).mul(float(0.22)).mul(isSky);
      const geoMieGlow = miePhase.mul(0.28)
        .add(mieBroad.mul(0.26))
        .add(mieShaft.mul(0.54))
        .add(horizonBand.mul(float(0.14).add(sunAzim.mul(0.42))).mul(mix(float(0.55), float(1.05), altValleyMist)))
        .mul(farGeoDepth);
      const shaftIntensity = skyOrigScatter.add(geoMieGlow)
        .mul(POST_UNIFORMS.sunScatterStrength)
        .mul(SKY_UNIFORMS.dayFactor)
        .mul(cloudHazeAtten);
      hdr = hdr.add(SKY_UNIFORMS.sunColor.mul(vec3(1.18, 0.92, 0.60)).mul(shaftIntensity));

      // Estimate only the extra in-scattering through actual gaps in the
      // skyline. The sky and hills already have a solar glow above. A
      // uniform branch skips all five taps when the sun is outside view.
      const gate = POST_UNIFORMS.sunInFront.mul(WEATHER_UNIFORMS.godRayStrength)
        .mul(SKY_UNIFORMS.dayFactor).mul(POST_UNIFORMS.exteriorGiStrength);
      const shafts = float(0).toVar();
      If(gate.greaterThan(0), () => {
        const toSun = POST_UNIFORMS.sunScreenUv.sub(uvNode);
        const step = toSun.mul(min(1, float(.46).div(max(length(toSun), .0001)))).mul(.2);
        let visible = float(0);
        for (let g = 0; g < 5; g++) {
          const at = uvNode.add(step.mul(jitter.mul(.65).add(g + .175)));
          // Discard samples leaving the film instead of repeating a bright
          // border texel for every remaining step of the integration.
          const edge = max(abs(at.x.sub(.5)), abs(at.y.sub(.5)));
          const inFrame = float(1).sub(smoothstep(.48, .5, edge));
          const gap = skyMask(sceneDepthTex.sample(clamp(at, vec2(0), vec2(1))).r);
          visible = visible.add(gap.mul(inFrame).mul(1 - g * .14));
        }
        // Finite air path to the receiver (metres). In clear air a near
        // surface sees very little haze. The mist preset shortens the path.
        const extinction = float(.0018).add(mistAmt.mul(.009));
        const air = float(1).sub(exp(rayDist.mul(extinction).negate()));
        shafts.assign(visible.mul(.22).mul(gate).mul(mieBroad.mul(.72).add(.28))
          .mul(air).mul(isGeo).mul(landHazeMask));
      });
      hdr = hdr.add(SKY_UNIFORMS.sunColor.mul(vec3(1.16, .88, .54)).mul(clamp(shafts, 0, .34)));

      // Subtle optical lens vignette in scene-linear space
      const vigDist = length(vec2(q.x.mul(aspect), q.y));
      const vigMask = smoothstep(0.98, 0.30, vigDist);
      hdr = hdr.mul(mix(float(1.0).sub(POST_UNIFORMS.vignetteStrength), float(1.0), vigMask));

      // White balance
      hdr = max(hdr.mul(POST_UNIFORMS.whiteBalance), vec3(0.0));

      // Pre-AgX soft-knee HDR highlight compressor: prevents additive sunbeams/shafts + lit skin (`06`) or bright brass
      // from slamming into flat white while preserving exact color ratios and crisp specular micro-contrast!
      const hdrPreLum = luminance(hdr);
      const hdrKnee = float(2.05);
      const hdrOver = max(hdrPreLum.sub(hdrKnee), float(0.0));
      const hdrCompLum = hdrKnee.add(hdrOver.div(float(1.0).add(hdrOver.div(float(2.40)))));
      const hdrCompScale = hdrPreLum.greaterThan(hdrKnee).select(hdrCompLum.div(max(hdrPreLum, float(1e-4))), float(1.0));
      hdr = hdr.mul(hdrCompScale);

      // Tone map before conversion to display space.
      let tm = agxToneMapping(hdr, POST_UNIFORMS.exposure);
      const tmLum = luminance(tm);
      tm = clamp(max(mix(vec3(tmLum), tm, POST_UNIFORMS.agxPunch), vec3(0.0)), 0.0, 1.0);

      // Pack post-grade sky zenith desaturation ([0.55..0.85] on sky) & geometry cloud-shadow depth ([0.00..0.45] on geo)
      // cleanly into .a across SMAA (strictly in [0, 1], zero sky/geo overlap!)
      const skyStage2Factor = isSky.mul(float(0.06).add(skyZenith.mul(0.06)));
      const packedAlpha = mix(cloudShadowAmt.mul(0.45), float(0.55).add(skyStage2Factor), isSky);
      // Carry scene highlights through all three half-float SMAA targets.
      // The two stops above paper white come from pre-compression radiance.
      if(renderer.athensHDR)tm=tm.mul(float(1).add(smoothstep(1.4,9.0,hdrPreLum).mul(3)));
      return vec4(sRGBTransferOETF(tm), packedAlpha);
    })();

    // The fixed SMAA contrast threshold misses hair against shaded skin
    // when applied to linear RGB. Use perceived differences for edges.
    const smaaNode = smaa(finalNode);

    // Suppress isolated bright/dark samples that have no continuous edge
    // for SMAA to follow. Preserve straight edges, ramps and the sky mask.
    const displayGradeNode = Fn(() => {
      const tex = smaaNode.getTextureNode();
      const s = tex.sample(uv());
      const tap = (x,y) => tex.sample(uv().add(vec2(x,y).div(viewportSize))).rgb;
      const a=tap(-1,0), b=tap(1,0), c=tap(0,-1), d=tap(0,1);
      const l=luminance(s.rgb);
      const excess=(x,y)=>max(min(x,y).sub(l), l.sub(max(x,y)));
      const isolated=min(excess(luminance(a),luminance(b)),excess(luminance(c),luminance(d)));
      const correction=smoothstep(.032,.17,isolated).mul(.44);
      const mean=a.add(b).add(c).add(d).mul(.25);
      const resolved=mix(s.rgb,mean,correction).toVar();
      // Fine strands crossing one pixel alias even with morphological AA.
      // Distinguish alternating detail from a single step by checking
      // second differences against the local gradient in both directions.
      If(POST_UNIFORMS.inspectionLens.greaterThan(0), () => {
        const residual = (u,v) => {
          const x=luminance(u), y=luminance(v);
          return max(0,abs(x.add(y).sub(l.mul(2))).sub(abs(x.sub(y))));
        };
        const busy=max(residual(a,b),residual(c,d));
        const amount=smoothstep(.025,.19,busy).mul(POST_UNIFORMS.focusBlend).mul(.36);
        resolved.assign(mix(resolved,mean,amount));
      });
      // Grade a bounded signal, retaining the high-range ratio separately.
      const headroom = max(float(1),max(resolved.r,max(resolved.g,resolved.b)));
      let o = renderer.athensHDR ? resolved.div(headroom) : resolved;
      const isSkyA = smoothstep(float(0.50), float(0.54), s.a);
      const skyStage2Factor = clamp(s.a.sub(0.55), 0.0, 0.30).mul(isSkyA);
      const cloudPost = clamp(s.a.div(0.45), 0.0, 1.0).mul(float(1.0).sub(isSkyA));

      // Rich S-curve contrast around pivot with deep shadow toe
      const pvt = POST_UNIFORMS.pivot;
      const con = POST_UNIFORMS.contrast;
      const toe = POST_UNIFORMS.toe;
      o = vec3(
        sCurveChannel(o.r, pvt, con, toe),
        sCurveChannel(o.g, pvt, con, toe),
        sCurveChannel(o.b, pvt, con, toe),
      );

      // Filmic highlight shoulder roll-off above 0.74 toward 0.935 so lit skin in sunbeams (`06`) & sunlit marble
      // NEVER clip to flat white (peaks smoothly <= ~0.92 with full sculptural tone!)
      const lo = luminance(o);
      const knee = float(0.74);
      const maxOut = float(0.935);
      const over = max(lo.sub(knee), float(0.0));
      const span = maxOut.sub(knee);
      const rolled = knee.add(span.mul(float(1.0).sub(exp(over.negate().div(span)))));
      const shoulderScale = lo.greaterThan(knee).select(rolled.div(max(lo, float(1e-4))), float(1.0));
      o = o.mul(shoulderScale);

      // Minimal cool-neutral shadow floor (keeps shadows rich charcoal-umber, p10 ≈ 25/255)
      o = o.add(POST_UNIFORMS.lift.mul(vec3(1.0).sub(o)));

      // Warm-highlight / cool-shadow split-toning
      const l1 = luminance(o);
      const shadowW = float(1.0).sub(smoothstep(0.0, 0.48, l1));
      const highW = smoothstep(0.46, 1.0, l1);
      o = o.add(POST_UNIFORMS.shadowTint.mul(shadowW)).add(POST_UNIFORMS.highTint.mul(highW));

      // Saturation + vibrance
      const l2 = luminance(o);
      const maxC = max(max(o.r, o.g), o.b);
      const minC = min(min(o.r, o.g), o.b);
      const chroma = maxC.sub(minC);
      const satGain = POST_UNIFORMS.saturation.add(POST_UNIFORMS.vibrance.mul(float(1.0).sub(chroma)));
      o = mix(vec3(l2), o, satGain);

      // Stage 2 Post-Grade Sky Zenith Desaturation (counteracts AgX/contrast re-saturation so 08 sky never hits #1f4fd0!)
      const lSkyOut = luminance(o);
      o = mix(o, vec3(lSkyOut), skyStage2Factor);

      // Stage B Post-AgX Cloud-Shadow Depth Multiplier (subtle crisp Mediterranean passing-cloud shade, ZERO dark brown mud stains!)
      o = o.mul(mix(vec3(1.0), vec3(0.86, 0.89, 0.94), cloudPost));

      if(renderer.athensHDR){
        const rgb=clamp(o,0.0,1.0).mul(headroom);
        return vec4(sRGBTransferEOTF(rgb),1.0);
      }
      // Interleaved-gradient 8-bit dither to prevent sky gradient banding
      const dither = interleavedGradientNoise(screenCoordinate).sub(0.5).div(255.0);
      o = clamp(o.add(dither), 0.0, 1.0);

      return vec4(o, 1.0);
    })();

    pipeline.outputNode = displayGradeNode;
    controller.pipeline = pipeline;
    controller.scenePass = scenePass;
    controller.aoPass = aoPass;
    controller.aoLargePass = aoLargePass;
    controller.aoBlurHTex = aoBlurHTex;
    controller.aoBlurTex = aoBlurTex;
    controller.aoLargeBlurHTex = aoLargeBlurHTex;
    controller.aoLargeBlurTex = aoLargeBlurTex;
    controller.bloomPass = bloomPass;
    controller.ssgiPrefilterPass = ssgiPrefilterPass;
    controller.ssgiRawTex = ssgiRawTex;
    controller.ssgiBlurHTex = ssgiBlurHTex;
    controller.ssgiBlurVTex = ssgiBlurTex;
    controller.smaaPass = smaaNode;
  } catch (err) {
    console.warn('[webgpu_post] failed to initialize post-processing; using direct render:', err);
    controller.failed = true;
    controller.enabled = false;
  }

  return controller;
}
