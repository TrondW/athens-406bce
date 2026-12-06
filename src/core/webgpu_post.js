// WebGPU + TSL Cinematic Post-Processing Pipeline for Athens 406 BCE
// Single-pass HDR render -> Half-res GTAO + depth-aware bilateral denoise -> Subtle Bloom
// -> Punchy AgX Tone Mapping -> shot5.jpg Chiaroscuro S-curve + Warm-Highlight / Cool-Shadow Split-Tone
// -> Subtle Geometry Micro-Sharpen -> FXAA.
import * as THREE from 'three/webgpu';
import {
  pass, uv, vec2, vec3, vec4, float, uniform, reference,
  Fn, clamp, max, min, mix, pow, exp, abs, smoothstep, length,
  luminance, agxToneMapping, sRGBTransferOETF,
  perspectiveDepthToViewZ, screenCoordinate, viewportSize,
  interleavedGradientNoise, convertToTexture,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';

export const POST_UNIFORMS = {
  exposure: uniform(0.91),
  whiteBalance: uniform(new THREE.Vector3(1.028, 0.998, 0.962)),
  agxPunch: uniform(1.18),
  contrast: uniform(1.26),
  pivot: uniform(0.47),
  toe: uniform(1.08),
  aoStrength: uniform(0.96),
  bloomCap: uniform(1.20),
  vignetteStrength: uniform(0.14),
  lift: uniform(new THREE.Vector3(0.001, 0.002, 0.005)),
  shadowTint: uniform(new THREE.Vector3(-0.008, -0.003, 0.010)),
  highTint: uniform(new THREE.Vector3(0.018, 0.008, -0.013)),
  saturation: uniform(1.04),
  vibrance: uniform(0.10),
  sharpness: uniform(0.16),
  aerialColor: uniform(new THREE.Color(0x7aa2cc)),
  aerialStrength: uniform(0.56),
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

    // 2. Real-time contact GTAO (half-res for 60 FPS, calibrated for deep colonnade & wall-base contact)
    const aoPass = ao(sceneDepthTex, null, camera);
    aoPass.resolutionScale = 0.5;
    aoPass.radius.value = 2.4;
    aoPass.thickness.value = 1.4;
    aoPass.scale.value = 1.55;
    aoPass.samples.value = 6;
    const aoRawTex = aoPass.getTextureNode();

    // 3. Subtle physically-motivated HDR Bloom (gold acroteria, bronze glints, flaming braziers)
    const bloomPass = bloom(sceneColorTex, 0.12, 0.45, 1.25);
    bloomPass.smoothWidth.value = 0.28;
    bloomPass._resolutionScale = 0.25;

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

      // Multi-bounce AO fit with deeper crevice floor (0.11) so colonnades & wall bases drop into rich charcoal-umber
      const aoVal = clamp(filterAOBilateral(uvNode, distM), 0.0, 1.0);
      const aoMB = clamp(
        max(aoVal, aoVal.mul(0.5858).sub(1.5161).mul(aoVal).add(1.9301).mul(aoVal)),
        0.11,
        1.0,
      );

      // Physically, AO attenuates indirect ambient fill strongly while letting sunlit marble blaze
      const sceneLum = luminance(max(baseColor, vec3(0.0)));
      const aoWeight = POST_UNIFORMS.aoStrength.mul(mix(float(1.0), float(0.46), smoothstep(0.70, 2.8, sceneLum)));
      const aoFactor = mix(float(1.0), aoMB, aoWeight.mul(aoMask));

      // Subtle geometry-only HDR micro-sharpen (4-tap unsharp mask clamped to avoid halos)
      const px = vec2(float(1.0).div(max(viewportSize.x, float(1.0))), float(1.0).div(max(viewportSize.y, float(1.0))));
      const nAvg = sceneColorTex.sample(uvNode.add(vec2(px.x, 0.0))).rgb
        .add(sceneColorTex.sample(uvNode.add(vec2(px.x.negate(), 0.0))).rgb)
        .add(sceneColorTex.sample(uvNode.add(vec2(0.0, px.y))).rgb)
        .add(sceneColorTex.sample(uvNode.add(vec2(0.0, px.y.negate()))).rgb)
        .mul(0.25);
      const detailDelta = clamp(baseColor.sub(nAvg), vec3(-0.35), vec3(0.35));
      const sharpened = max(baseColor.add(detailDelta.mul(POST_UNIFORMS.sharpness).mul(isGeo)), vec3(0.0));

      // Combine AO-sculpted HDR scene + capped subtle bloom
      const bloomCol = min(max(bloomPass.rgb, vec3(0.0)), vec3(POST_UNIFORMS.bloomCap));
      let hdr = sharpened.mul(aoFactor).add(bloomCol);

      // Mediterranean coastal aerial perspective haze on distant Attica mountain ridges (>550 m)
      const aerialT = smoothstep(550.0, 4200.0, distM).mul(POST_UNIFORMS.aerialStrength).mul(isGeo);
      hdr = mix(hdr, POST_UNIFORMS.aerialColor, clamp(aerialT, 0.0, 0.62));

      // Subtle optical lens vignette in scene-linear space
      const aspect = viewportSize.x.div(max(viewportSize.y, float(1.0)));
      const q = uvNode.sub(0.5);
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
