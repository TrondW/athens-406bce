// WebGPU + TSL Cinematic Post-Processing Pipeline for Athens 406 BCE
// Single-pass HDR render -> Half-res GTAO + separable depth-aware denoise -> Subtle Bloom
// -> Punchy AgX Tone Mapping -> Perceptual S-curve + Warm-Highlight / Cool-Shadow Split-Tone Grade.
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
  exposure: uniform(1.06),
  whiteBalance: uniform(new THREE.Vector3(1.018, 1.0, 0.978)),
  agxPunch: uniform(1.15),
  contrast: uniform(1.18),
  pivot: uniform(0.50),
  toe: uniform(0.88),
  aoStrength: uniform(0.82),
  bloomCap: uniform(1.4),
  vignetteStrength: uniform(0.16),
  lift: uniform(new THREE.Vector3(0.009, 0.012, 0.017)),
  shadowTint: uniform(new THREE.Vector3(-0.009, -0.002, 0.013)),
  highTint: uniform(new THREE.Vector3(0.014, 0.006, -0.011)),
  saturation: uniform(1.02),
  vibrance: uniform(0.10),
};

/**
 * Create the WebGPU post-processing pipeline with GTAO, Bloom, and cinematic AgX grading.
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
    // We perform exact AgX tone mapping + perceptual sRGB grade + sRGB OETF inside our final node
    pipeline.outputColorTransform = false;

    // 1. Primary HDR scene pass (non-multisampled depth required by WebGPU textureGather in GTAONode; FXAA handles AA after sRGB)
    const scenePass = pass(scene, camera, { samples: 0 });
    const sceneColorTex = scenePass.getTextureNode('output');
    const sceneDepthTex = scenePass.getTextureNode('depth');

    // 2. Real-time contact GTAO (half-res for 60 FPS, reconstructed view normals work cleanly on all materials)
    const aoPass = ao(sceneDepthTex, null, camera);
    aoPass.resolutionScale = 0.5;
    aoPass.radius.value = 1.85;
    aoPass.thickness.value = 1.15;
    aoPass.scale.value = 1.15;
    aoPass.samples.value = 8;
    const aoRawTex = aoPass.getTextureNode();

    // 3. Subtle physically-motivated HDR Bloom (glints on gold/bronze/water, braziers, solar corona)
    const bloomPass = bloom(sceneColorTex, 0.16, 0.48, 1.15);
    bloomPass.smoothWidth.value = 0.30;
    bloomPass._resolutionScale = 0.25;

    const cameraNear = reference('near', 'float', camera);
    const cameraFar = reference('far', 'float', camera);

    // Fast single-pass 5-tap depth-aware bilateral AO filter (zero extra RTT pass, silky noise-free edges!)
    const filterAOBilateral = (uvCenter, centerDist) => {
      const step = vec2(float(1.6).div(max(viewportSize.x, float(1.0))), float(1.6).div(max(viewportSize.y, float(1.0))));
      const c0 = aoRawTex.sample(uvCenter).r;
      const tap = (ox, oy) => {
        const u = uvCenter.add(vec2(step.x.mul(ox), step.y.mul(oy)));
        const d = perspectiveDepthToViewZ(sceneDepthTex.sample(u).r, cameraNear, cameraFar).negate();
        const w = exp(abs(d.sub(centerDist)).mul(-1.6));
        return { v: aoRawTex.sample(u).r.mul(w), w };
      };
      const t1 = tap(1.0, 1.0);
      const t2 = tap(-1.0, 1.0);
      const t3 = tap(1.0, -1.0);
      const t4 = tap(-1.0, -1.0);
      const sum = c0.mul(1.4).add(t1.v).add(t2.v).add(t3.v).add(t4.v);
      const wSum = float(1.4).add(t1.w).add(t2.w).add(t3.w).add(t4.w);
      return sum.div(max(wSum, float(0.001)));
    };

    // Power S-curve around pivot m with slope k (C1 continuous, endpoints 0 & 1 preserved)
    const sCurveChannel = (x, m, k, toe) => {
      const xc = clamp(x, 0.0, 1.0);
      const low = m.mul(pow(max(xc.div(m), float(1e-5)), max(float(1.0), k.mul(toe))));
      const oneMinusM = float(1.0).sub(m);
      const high = float(1.0).sub(oneMinusM.mul(pow(max(float(1.0).sub(xc).div(oneMinusM), float(1e-5)), k)));
      return xc.lessThan(m).select(low, high);
    };

    // 4. Composite + AgX Punchy Tone Map + Cinematic Mediterranean Grade
    const finalNode = Fn(() => {
      const uvNode = uv();
      const baseColor = sceneColorTex.sample(uvNode).rgb;
      const depth = sceneDepthTex.sample(uvNode).r;

      // Sky mask (sky dome has depthWrite: false -> depth == 1.0) & smooth distance fade so distant mountains stay pristine
      const isGeo = float(1.0).sub(smoothstep(0.9994, 0.99995, depth));
      const distM = perspectiveDepthToViewZ(depth, cameraNear, cameraFar).negate();
      const distFade = float(1.0).sub(smoothstep(240.0, 620.0, distM));
      const aoMask = isGeo.mul(distFade);

      // Multi-bounce AO fit (Jimenez 2016, stone/marble albedo ~0.45) prevents muddy black shadow boxes
      const aoVal = clamp(filterAOBilateral(uvNode, distM), 0.0, 1.0);
      const aoMB = clamp(
        max(aoVal, aoVal.mul(0.5858).sub(1.5161).mul(aoVal).add(1.9301).mul(aoVal)),
        0.24,
        1.0,
      );

      // Physically, AO attenuates indirect ambient fill more strongly than blazing direct sunlit marble
      const sceneLum = luminance(max(baseColor, vec3(0.0)));
      const aoWeight = POST_UNIFORMS.aoStrength.mul(mix(float(1.0), float(0.46), smoothstep(0.55, 2.4, sceneLum)));
      const aoFactor = mix(float(1.0), aoMB, aoWeight.mul(aoMask));

      // Combine AO-sculpted HDR scene + capped subtle bloom
      const bloomCol = min(max(bloomPass.rgb, vec3(0.0)), vec3(POST_UNIFORMS.bloomCap));
      let hdr = baseColor.mul(aoFactor).add(bloomCol);

      // Subtle optical lens vignette in scene-linear space
      const aspect = viewportSize.x.div(max(viewportSize.y, float(1.0)));
      const q = uvNode.sub(0.5);
      const vigDist = length(vec2(q.x.mul(aspect), q.y));
      const vigMask = smoothstep(0.96, 0.28, vigDist);
      hdr = hdr.mul(mix(float(1.0).sub(POST_UNIFORMS.vignetteStrength), float(1.0), vigMask));

      // White balance
      hdr = max(hdr.mul(POST_UNIFORMS.whiteBalance), vec3(0.0));

      // AgX Tone Mapping + Punchy look saturation lift
      let tm = agxToneMapping(hdr, POST_UNIFORMS.exposure);
      const tmLum = luminance(tm);
      tm = max(mix(vec3(tmLum), tm, POST_UNIFORMS.agxPunch), vec3(0.0));

      // Perceptual sRGB display space grading (matching media/shot5.jpg contrast & split-tone)
      let o = sRGBTransferOETF(clamp(tm, 0.0, 1.0));

      // S-curve contrast around pivot
      const pvt = POST_UNIFORMS.pivot;
      const con = POST_UNIFORMS.contrast;
      const toe = POST_UNIFORMS.toe;
      o = vec3(
        sCurveChannel(o.r, pvt, con, toe),
        sCurveChannel(o.g, pvt, con, toe),
        sCurveChannel(o.b, pvt, con, toe),
      );

      // Gentle highlight shoulder roll-off above 0.82 toward 0.985 so sunlit marble keeps fine relief
      const lo = luminance(o);
      const knee = float(0.82);
      const maxOut = float(0.985);
      const over = max(lo.sub(knee), float(0.0));
      const span = maxOut.sub(knee);
      const rolled = knee.add(span.mul(float(1.0).sub(exp(over.negate().div(span)))));
      const shoulderScale = lo.greaterThan(knee).select(rolled.div(max(lo, float(1e-4))), float(1.0));
      o = o.mul(shoulderScale);

      // Subtle cool-neutral shadow lift (open shadows, never crushed to pure black)
      o = o.add(POST_UNIFORMS.lift.mul(vec3(1.0).sub(o)));

      // Warm-highlight / cool-shadow split-toning
      const l1 = luminance(o);
      const shadowW = float(1.0).sub(smoothstep(0.0, 0.52, l1));
      const highW = smoothstep(0.46, 1.0, l1);
      o = o.add(POST_UNIFORMS.shadowTint.mul(shadowW)).add(POST_UNIFORMS.highTint.mul(highW));

      // Saturation + vibrance (lifts Aegean cobalt & pigments without over-saturating bright marble)
      const l2 = luminance(o);
      const maxC = max(max(o.r, o.g), o.b);
      const minC = min(min(o.r, o.g), o.b);
      const chroma = maxC.sub(minC);
      const satGain = POST_UNIFORMS.saturation.add(POST_UNIFORMS.vibrance.mul(float(1.0).sub(chroma)));
      o = mix(vec3(l2), o, satGain);

      // Interleaved-gradient 8-bit dither to prevent banding in deep Aegean sky gradients
      const dither = interleavedGradientNoise(screenCoordinate).sub(0.5).div(255.0);
      o = clamp(o.add(dither), 0.0, 1.0);

      return vec4(o, 1.0);
    })();

    // 5. Final FXAA pass in display sRGB space for crisp antialiasing on columns, flutes & distant roof ridges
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
