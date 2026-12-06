// WebGPU + TSL Cinematic Post-Processing Pipeline for Athens 406 BCE
// Single-pass HDR render -> Half-res GTAO + depth-aware bilateral denoise -> Subtle Bloom
// -> Punchy AgX Tone Mapping -> shot5.jpg Chiaroscuro S-curve + Warm-Highlight / Cool-Shadow Split-Tone
// -> Subtle Geometry Micro-Sharpen -> FXAA.
import * as THREE from 'three/webgpu';
import {
  pass, uv, vec2, vec3, vec4, float, uniform, reference,
  Fn, clamp, max, min, mix, pow, exp, abs, smoothstep, length, dot, normalize,
  luminance, agxToneMapping, sRGBTransferOETF,
  perspectiveDepthToViewZ, screenCoordinate, viewportSize,
  interleavedGradientNoise, convertToTexture,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { SKY_UNIFORMS } from './webgpu_sky.js';

export const POST_UNIFORMS = {
  exposure: uniform(0.94),
  whiteBalance: uniform(new THREE.Vector3(1.036, 1.003, 0.955)),
  agxPunch: uniform(1.24),
  contrast: uniform(1.30),
  pivot: uniform(0.48),
  toe: uniform(1.07),
  aoStrength: uniform(1.32),
  bloomCap: uniform(1.40),
  vignetteStrength: uniform(0.13),
  lift: uniform(new THREE.Vector3(0.002, 0.003, 0.006)),
  shadowTint: uniform(new THREE.Vector3(-0.014, -0.004, 0.032)),
  highTint: uniform(new THREE.Vector3(0.040, 0.020, -0.018)),
  saturation: uniform(1.07),
  vibrance: uniform(0.11),
  sharpness: uniform(0.16),
  aerialColor: uniform(new THREE.Color(0x7fb4e6)),
  aerialGoldColor: uniform(new THREE.Color(0xf0d8b2)),
  aerialStrength: uniform(0.24),
  midHazeStrength: uniform(0.14),
  sunScatterStrength: uniform(0.34),
  camForward: uniform(new THREE.Vector3(0, 0, -1)),
  camRight: uniform(new THREE.Vector3(1, 0, 0)),
  camUp: uniform(new THREE.Vector3(0, 1, 0)),
  camTanHalfFov: uniform(0.577),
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
        POST_UNIFORMS.camTanHalfFov.value = Math.tan(THREE.MathUtils.degToRad((camera.fov || 50) * 0.5));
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
        this.bloomPass?.dispose?.();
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

    // 1. Primary HDR scene pass (non-multisampled depth required by WebGPU textureGather in GTAONode)
    const scenePass = pass(scene, camera, { samples: 0 });
    const sceneColorTex = scenePass.getTextureNode('output');
    const sceneDepthTex = scenePass.getTextureNode('depth');

    // 2. Real-time contact GTAO (0.36x res + 3 samples + 5-tap depth-aware bilateral denoise for crisp sculptural contact shadows + +5 FPS headroom)
    const aoPass = ao(sceneDepthTex, null, camera);
    aoPass.resolutionScale = 0.36;
    aoPass.radius.value = 1.85;
    aoPass.thickness.value = 1.35;
    aoPass.scale.value = 2.10;
    aoPass.samples.value = 3;
    const aoRawTex = aoPass.getTextureNode();

    // 3. Warm golden-hour HDR Bloom (sunlit marble rims, gold acroteria, bronze glints, sun-facing veil)
    const bloomPass = bloom(sceneColorTex, 0.18, 0.50, 1.08);
    bloomPass.smoothWidth.value = 0.32;
    bloomPass._resolutionScale = 0.20;

    const cameraNear = reference('near', 'float', camera);
    const cameraFar = reference('far', 'float', camera);

    // Fast single-pass 5-tap depth-aware bilateral AO filter
    const filterAOBilateral = (uvCenter, centerDist) => {
      const step = vec2(float(1.5).div(max(viewportSize.x, float(1.0))), float(1.5).div(max(viewportSize.y, float(1.0))));
      const c0 = aoRawTex.sample(uvCenter).r;
      const tap = (ox, oy) => {
        const u = uvCenter.add(vec2(step.x.mul(ox), step.y.mul(oy)));
        const d = perspectiveDepthToViewZ(sceneDepthTex.sample(u).r, cameraNear, cameraFar).negate();
        const w = exp(abs(d.sub(centerDist)).mul(-1.8));
        return { v: aoRawTex.sample(u).r.mul(w), w };
      };
      const t1 = tap(1.0, 1.0);
      const t2 = tap(-1.0, 1.0);
      const t3 = tap(1.0, -1.0);
      const t4 = tap(-1.0, -1.0);
      const sum = c0.mul(1.5).add(t1.v).add(t2.v).add(t3.v).add(t4.v);
      const wSum = float(1.5).add(t1.w).add(t2.w).add(t3.w).add(t4.w);
      return sum.div(max(wSum, float(0.001)));
    };

    // Power S-curve around pivot m with slope k and shadow toe control
    const sCurveChannel = (x, m, k, toe) => {
      const xc = clamp(x, 0.0, 1.0);
      const low = m.mul(pow(max(xc.div(m), float(1e-5)), max(float(1.0), k.mul(toe))));
      const oneMinusM = float(1.0).sub(m);
      const high = float(1.0).sub(oneMinusM.mul(pow(max(float(1.0).sub(xc).div(oneMinusM), float(1e-5)), k)));
      return xc.lessThan(m).select(low, high);
    };

    // 4. Composite + Subtle Micro-Sharpen + AgX Punchy Tone Map + shot5.jpg Chiaroscuro Grade
    const finalNode = Fn(() => {
      const uvNode = uv();
      const baseColor = sceneColorTex.sample(uvNode).rgb;
      const depth = sceneDepthTex.sample(uvNode).r;

      // Sky mask (sky / background leaves depth == 1.0) & smooth distance fade so distant mountains stay pristine
      const isGeo = float(1.0).sub(smoothstep(0.9994, 0.99995, depth));
      const distM = perspectiveDepthToViewZ(depth, cameraNear, cameraFar).negate();
      const distFade = float(1.0).sub(smoothstep(260.0, 680.0, distM));
      const aoMask = isGeo.mul(distFade);

      // Multi-bounce AO fit with rich sculptural crevice floor (0.07) so colonnades, steps & stalls ground with AC Odyssey depth
      const aoVal = clamp(filterAOBilateral(uvNode, distM), 0.0, 1.0);
      const aoMB = clamp(
        max(aoVal, aoVal.mul(0.5858).sub(1.5161).mul(aoVal).add(1.9301).mul(aoVal)),
        0.07,
        1.0,
      );

      // Physically, AO attenuates indirect ambient fill strongly while letting sunlit marble blaze
      const sceneLum = luminance(max(baseColor, vec3(0.0)));
      const aoWeight = POST_UNIFORMS.aoStrength.mul(mix(float(1.0), float(0.46), smoothstep(0.70, 2.8, sceneLum)));
      const aoFactor = mix(float(1.0), aoMB, aoWeight.mul(aoMask));

      // Subtle geometry-only HDR micro-sharpen (4-tap unsharp mask clamped cleanly to prevent ringing)
      const px = vec2(float(1.0).div(max(viewportSize.x, float(1.0))), float(1.0).div(max(viewportSize.y, float(1.0))));
      const nAvg = sceneColorTex.sample(uvNode.add(vec2(px.x, 0.0))).rgb
        .add(sceneColorTex.sample(uvNode.add(vec2(px.x.negate(), 0.0))).rgb)
        .add(sceneColorTex.sample(uvNode.add(vec2(0.0, px.y))).rgb)
        .add(sceneColorTex.sample(uvNode.add(vec2(0.0, px.y.negate()))).rgb)
        .mul(0.25);
      const detailDelta = clamp(baseColor.sub(nAvg), vec3(-0.28), vec3(0.28));
      const sharpened = max(baseColor.add(detailDelta.mul(POST_UNIFORMS.sharpness).mul(isGeo)), vec3(0.0));

      // Combine AO-sculpted HDR scene + capped subtle bloom
      const bloomCol = min(max(bloomPass.rgb, vec3(0.0)), vec3(POST_UNIFORMS.bloomCap));
      let hdr = sharpened.mul(aoFactor).add(bloomCol);

      // Reconstruct world-space view ray for directional 406 BCE golden-hour sun-shaft / Mie aerial scatter glow
      const aspect = viewportSize.x.div(max(viewportSize.y, float(1.0)));
      const q = uvNode.sub(0.5);
      const ndcX = q.x.mul(2.0);
      const ndcY = q.y.mul(-2.0);
      const rayDir = normalize(
        POST_UNIFORMS.camForward
          .add(POST_UNIFORMS.camRight.mul(ndcX.mul(aspect).mul(POST_UNIFORMS.camTanHalfFov)))
          .add(POST_UNIFORMS.camUp.mul(ndcY.mul(POST_UNIFORMS.camTanHalfFov)))
      );
      const cosSun = clamp(dot(rayDir, SKY_UNIFORMS.sunDir), 0.0, 1.0);
      const mieBroad = pow(cosSun, float(6.0));
      const mieShaft = pow(cosSun, float(22.0));

      // Two-layer AC Odyssey aerial perspective:
      // Layer A: Soft golden-ivory hillside depth haze starting gently at 140m -> 2200m (ac_rebuilt_02.jpg & shot1.jpg),
      // gated by view elevation (smoothstep(-0.30, 0.05, rayDir.y)) so foreground streets & V7 Saronic Gulf sea stay crystal-clear!
      const horizonViewMask = smoothstep(float(-0.28), float(0.06), rayDir.y);
      const midHazeCol = mix(
        POST_UNIFORMS.aerialGoldColor,
        SKY_UNIFORMS.sunColor.mul(vec3(1.10, 0.95, 0.74)),
        clamp(pow(cosSun, float(3.5)).mul(0.62), 0.0, 0.62)
      );
      const midHazeT = smoothstep(165.0, 2200.0, distM)
        .mul(POST_UNIFORMS.midHazeStrength)
        .mul(horizonViewMask)
        .mul(isGeo)
        .mul(SKY_UNIFORMS.dayFactor);
      hdr = mix(hdr, midHazeCol, clamp(midHazeT, 0.0, 0.24));

      // Layer B: Far Aegean coastal azure-ivory aerial depth (>1100 m -> 16 km) for distant Attica mountains
      const sunWarmHaze = mix(
        POST_UNIFORMS.aerialColor,
        SKY_UNIFORMS.sunColor.mul(vec3(1.06, 0.95, 0.78)),
        clamp(pow(cosSun, float(8.0)).mul(0.38), 0.0, 0.36)
      );
      const aerialT = smoothstep(1100.0, 16000.0, distM).mul(POST_UNIFORMS.aerialStrength).mul(isGeo);
      hdr = mix(hdr, sunWarmHaze, clamp(aerialT, 0.0, 0.36));

      // Warm golden-hour atmospheric scatter veil & sun-shaft glow (ac_landmarks_04.jpg & media/shot1.jpg)
      const horizonBand = exp(abs(rayDir.y).mul(-5.0));
      const depthScatter = mix(float(0.34), smoothstep(22.0, 280.0, distM), isGeo);
      const ridgeWarmth = horizonBand.mul(float(0.32).add(mieBroad.mul(0.68))).mul(smoothstep(100.0, 850.0, distM)).mul(isGeo);
      const shaftIntensity = mieBroad.mul(0.34).add(mieShaft.mul(0.76)).mul(depthScatter).add(ridgeWarmth.mul(0.48))
        .mul(POST_UNIFORMS.sunScatterStrength)
        .mul(SKY_UNIFORMS.dayFactor);
      hdr = hdr.add(SKY_UNIFORMS.sunColor.mul(vec3(1.18, 0.94, 0.58)).mul(shaftIntensity));

      // Subtle optical lens vignette in scene-linear space
      const vigDist = length(vec2(q.x.mul(aspect), q.y));
      const vigMask = smoothstep(0.98, 0.30, vigDist);
      hdr = hdr.mul(mix(float(1.0).sub(POST_UNIFORMS.vignetteStrength), float(1.0), vigMask));

      // White balance
      hdr = max(hdr.mul(POST_UNIFORMS.whiteBalance), vec3(0.0));

      // AgX Tone Mapping + Punchy look saturation lift
      let tm = agxToneMapping(hdr, POST_UNIFORMS.exposure);
      const tmLum = luminance(tm);
      tm = max(mix(vec3(tmLum), tm, POST_UNIFORMS.agxPunch), vec3(0.0));

      // Perceptual sRGB display space grading (matching media/shot5.jpg chiaroscuro)
      let o = sRGBTransferOETF(clamp(tm, 0.0, 1.0));

      // Rich S-curve contrast around pivot with deep shadow toe
      const pvt = POST_UNIFORMS.pivot;
      const con = POST_UNIFORMS.contrast;
      const toe = POST_UNIFORMS.toe;
      o = vec3(
        sCurveChannel(o.r, pvt, con, toe),
        sCurveChannel(o.g, pvt, con, toe),
        sCurveChannel(o.b, pvt, con, toe),
      );

      // Gentle highlight shoulder roll-off above 0.84 toward 0.99 so sunlit marble keeps fine relief
      const lo = luminance(o);
      const knee = float(0.84);
      const maxOut = float(0.99);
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

      // Interleaved-gradient 8-bit dither to prevent sky gradient banding
      const dither = interleavedGradientNoise(screenCoordinate).sub(0.5).div(255.0);
      o = clamp(o.add(dither), 0.0, 1.0);

      return vec4(o, 1.0);
    })();

    // 5. Final FXAA pass in display sRGB space for crisp antialiasing on columns, flutes & roof ridges
    pipeline.outputNode = fxaa(convertToTexture(finalNode));
    controller.pipeline = pipeline;
    controller.aoPass = aoPass;
    controller.bloomPass = bloomPass;
  } catch (err) {
    console.warn('[webgpu_post] failed to initialize post-processing; using direct render:', err);
    controller.failed = true;
    controller.enabled = false;
  }

  return controller;
}
