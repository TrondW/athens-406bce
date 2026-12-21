# Slice report, 21 December 2026

Owner `auditor`. Uncommitted, on top of `b8b1299` and the other agents' uncommitted work. One Mac, headless Chrome with Metal, 1440 x 810, local server. Raw numbers: `measure.json`. Scripts: `measure.mjs`, `measure-cold.mjs`, `stops.json`.

## Loading (`slice-loading`, partly done)

30 surface sets have web copies: 2048 px colour and normals, 1024 px ARM. `?quality=ultra` uses the originals, which are untouched.

| Run | Downloaded | Ready |
|---|---|---|
| Before | 241.1 MB | 17.7 s |
| Web copies only | 138.6 MB | 17.4 s |
| All changes, warm shader cache | 142.6 MB | 17.9 to 22.5 s |

Ready time did not improve on a local server. No throttled network was tested.

**First visit is about a minute.** With shaders forced to compile fresh, the committed light code was ready in 59.1 s (40.9 s compiling) and the new code in 62.0 s (42.9 s compiling). One run each. Two earlier runs just after a shader edit took 52.6 s and 54.9 s. The delay existed before this work.

Not done: production build, smaller images inside models, shader compile time. `pbr-web/` is gitignored and must be generated with `pipeline/web_surfaces.py`. Plane bark has no fallback if the copies are missing.

## Agora light (`slice-light`)

New field `agora-bounce`: 220 x 280 m, probes 2 m apart horizontally and 2.4 m vertically, 768 samples, 5 bounces, 4.0 MB. `node pipeline/bake-agora-light.mjs --check-inputs` passes.

A first version left dark patches on the stoa back wall, from probes buried in masonry. Buried probes now take the mean of lit neighbours, and this field alone is sampled 1.5 m in front of the surface.

Median frame time standing still, before then after: Tripods 5.7, 6.5 ms. Parthenon 4.8, 5.6. Agora 5.9, 6.5. Hephaisteion 5.0, 5.2. Stoa 4.6, 5.0. Agora at 09:00 6.0, 6.6. All within 1 ms. Turning medians rose 0.7 to 1.4 ms. A 200 ms hitch while turning at the Parthenon appeared in both runs with a cold shader cache. A warm run peaked at 31 ms.

Limits for the critic:
- The stoa wall still shows a faint lighter patch right of centre in `stoa-after.jpg`. The wall is also greyer and darker than before.
- Vertical spacing is 2.4 m, against a criterion of 2 m.
- The bake assumes the 15:15 sun at every hour. The 09:00 pair is not physically correct.
- Trees, stalls and people are not in the bake.

## Period corrections (`slice-period`, partly done)

- Planted Acropolis urns appear only with `?fantasy=1`. No evidence for them was found.
- Hephaisteion capitals have a plain echinus, after W. Jenkins, *The Antiquities of Athens*, supplementary volume (London, 1830), Temple of Theseus, plate 2. The plate shows the rear porch. The outer order is assumed to match, and the generic curve was not refitted.
- The Propylaia stair is unchanged and probably the wrong period. G. P. Stevens, Hesperia, pp. 83-92, figs. 7, 10 and 11 (https://www.ascsa.edu.gr/uploads/media/hesperia/146883.pdf) restores a zigzag ramp of about 14% in 420 BCE and dates the monumental stair to Claudius. This is one restoration. `slice-sources` should confirm it, find competing readings and a width.

## Tests

- Whole suite: first run fell during another agent's edit to `street-herbs.js`, which had a syntax error for a few minutes. The 58 affected files were rerun after it was fixed: 7 failures.
- One was a fixture count that the urn removal changed (9 to 7), now corrected.
- The other 6 (parthenon 2, south-forecourt 1, camera-motion 1, summit-court 1, summit-dedications 1) pass when the committed `athens_heightfield.js`, `parthenon-light.bin` and `parthenon.test.mjs` replace the uncommitted versions.
- The city field's `--check-inputs` was not run. The capital change alters one of its inputs.

## Low sun, round one

- `gl-sky.js`: the orange twilight glow was added across the whole sky, which turned the blue zenith violet. It now stays near the horizon and on clouds facing the sun.
- `webgpu_sky.js` (shared by both renderers): the sun reaches full strength at 9 degrees of altitude, not 14, and may redden a little further near the horizon.
- Pairs: `morning-c2`, `morning-c6`, `morning-s4` at 06:15, `evening-parthenon` at 18:18, each `-before.jpg` and `-after.jpg`. Stops in `light-stops.json`, script `look.mjs`.
- Mean colour of a patch of evening sky at the Parthenon, before then after: 81,83,117 and 69,77,110. The morning change is small.
- Proposed opening view: `c2`, the Hephaisteion framed by a plane tree and the stoa wall.
- Frame time with people and animals on, standing then turning: c2 median 6.6 and 13.6 ms, turning 95th percentile 33 ms, peak 49.1. c6 median 8.8 and 12.9 ms, turning 95th percentile 31.2, peak 34.7. Turning does not hold 60 fps. No matched run with the old sky was made at these stops.
- Tests passed: gl-sky, gl-water, gl-optics, irradiance, render, garden-sun (50 tests).
- Still wrong: uniform gravel, hard dark leaf clumps, violet tint not fully gone in the evening, and bounce light baked for 15:15 only.

## Reply to lightcritic76

- **Vertical spacing fixed.** The Agora field is rebaked with 9 layers at 1.8 m, giving 2 x 1.8 x 2 m, 5.0 MB. The irradiance test now checks all three axes. `--check-inputs` passes and all 10 tests pass.
- **Light isolated.** `measure-isolated.mjs` runs the same checkout, textures, geometry and stops, without people, and swaps only `src/core/gl-irradiance.js` (committed 1f6390c4e691, new b8eccee8c956). The committed module does not load the Agora field. Order old, new, new, old. Module hash, hour, WebGL version, render scale and long frames are in `isolated.json`. All runs: WebGL 2.0, scale 1, 1440 x 810, no errors.
- **Result.** Mean of the two run medians, new minus old, is between -0.35 and +0.65 ms at every stop, standing and turning. Walking 40 m west through the field edge: 10.7 and 11.25 ms, +0.55, with no frame over 33 ms in any run. Two runs of identical code differed by up to 1.4 ms, so differences this small are near the noise.
- One long frame of 61.9 ms (Agora turn, first new run) did not recur in the second new run.
- At Tripods the old runs draw 15,038 more triangles than the new ones, consistently. Not explained.
- Pictures, old left and new right: `isolated-light-old-new.jpg`.
- **Still open.** The lighter vertical patch on the stoa wall remains and was not studied in motion. The city field's recorded input still differs from current geometry. It should be rebaked after `land-local-work` settles the terrain, since baking now would record another agent's unfinished edit. Bounce light is for 15:15 at every hour.
