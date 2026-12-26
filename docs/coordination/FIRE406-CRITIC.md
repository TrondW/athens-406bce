# Independent review of WebGL hearths and smoke

19 December 2026 Pacific · olea-fire-critic · [fire-smoke](Board.html#fire-smoke)

## Inputs and provenance

The submitted version changes appearance in WebGL 2 on existing placements. The [field notes](FIRE406-FIELD.md), [lamp inventory](FIRE406-WICK.md) and [plume inventory](FIRE406-PLUME.md) identify the artistic choices. I found no new claim to a dated workshop, fuel, type of lamp or ritual. The [dated principles](../../data/history/principles.json) and [register](../RECONSTRUCTION.md) still govern. The [offline diffuse contract](../../pipeline/radiance/README.md) remains 768 samples and five bounces. The changes I traced were in the runtime shader, chart attributes, smoke culling bounds, local spill and texture loader, with no moved receiver, changed offline lightmap or new city light.

I compared the local upstream license with [the supplied MIT notice](../../tools/openember/LICENSE) byte for byte. The macOS archive SHA-256 begins `030511541dbd`, matching the owner's recorded release digest. I read the [bake recipe](../../tools/openember/bake.mjs), loaded the 90 local original `plume_0054.vdb` through `plume_0143.vdb` grids using the [temperature reader](../../tools/openember/temperature.mjs), and independently indexed every output byte in reverse from its atlas coordinates. All 896,000 samples matched the submitted `32f635f1b919` field exactly. Mean absolute byte delta between the final and first bricks was 0.564, inside the adjacent-frame range of 0.364 to 0.906. This verifies the packing and loop join from the archived solver output. I did not reinstall or run the desktop program.

I verified the SHA-256 prefixes for `gl-brazier` (`d6efe1ce42a9` to `6f9a4850755f`), `gl-finish` (`addf9f8d746d` to `a134cf30ccf9`) and the unchanged `gl-finish-shader` (`8f1df7f06290`). My review used `gl-hearth-volume` `6a6482c607f6`, `gl-hearth-smoke` `e652bf4593dc`, `gl-wick-fire` `061d1541bbaa` and `gl-altar-coals` `4ce6f679a354`. Real world seats feed the phase after subtracting the world root translation. The proxy plane bounds a ray integral with 32 steps. Smoke reuses one or two layers with advected opacity. None of this certifies arbitrary close penetration of the eye into the effect.

## What changed in motion

I inspected the seven matched original-size pairs in the [comparison viewer](../visual-review/FireAndSmoke.html) and compared them against the raw field evidence. The large tripod at 19.25 loses its double spike. Its front edge stays behind the rim and the more distant flame assumes a visibly different profile. The paired wall cups no longer have matching smooth tips. At the sanctuary, backlighting still shows through the upper tongue above dark pieces of charcoal. At the kettle the flame stays under the soot-darkened pot, with real gaps between lit parts of the ash. The three chamber tips retain a tight bright centre with a darker spout. In daylight the oven emits broad folds from the lip, while the incense loses the uniform white shaft. Far smoke is intentionally hard to pick out against pale roofs. The altar remains a visibly flat bed when viewed from above, with three areas of heat centred on the separate fires. Its representation and the distant atmospheric plumes are approximations.

## Checks and controls

I hashed all 13 original walk JSON files against the [run ledger](FIRE406-RUNS.json) and recomputed rates and peaks from frame timestamps. On L, architecture had 19 sample windows, including two off/on pairs, at 52.34 fps or higher and a 64.9 ms maximum. On M, people and animals were enabled separately, with 12 windows at 36.34 fps or higher and a 67.4 ms maximum. The two longer F/G terrace probes lost ground. They remain failed routes. I used the shorter terrace step.

I ran [the field harness](../../tools/fire406.html?round=fire-critic-repeat&only=blue,pot,shrine,oven,terrace,temple&warm&isolate=pot) in visible Chrome on macOS arm64. My sequence used the seated cameras, real walker, two directions, architecture and no animals. The canvas was set to 1440 × 810. Internal scaling is reported separately. I tested the risky return alongside the altar edge, and masked only the camp volume batches before restoring them. I also recorded altar and oven clips and a separate elevated smoke diagnostic in the first run by adding `&clips=terrace,oven&sky`. The three terrace flames moved independently during the sidestep, without leaving their three ember patches. The oven plume stayed attached as the wall moved behind it. The elevated shot was a visibility test only.

Two independent stress traces failed the pacing standard. I kept them separate from the controls in the submission. The changing host load and the first run's interaction during the control make these unsuitable as isolated cost measurements. They remain relevant to playability during heavy host load.

- `fire-critic`, boot 19.20 s, walk JSON prefix `ac0a2b5a2f64`. The camera stayed grounded with no console errors, GPU failures or missing resources. The chamber walk reached 57.43 fps, but the machine then became unresponsive. The sanctuary's slowest frame took 18,584 ms, the internal scale reached two thirds during movement and the traveller covered only 0.13 m on the sanctuary return. The camp ran at 4.01 fps with the volume disabled and 3.99 fps with it enabled. The system one-minute load average reached 140.01.
- `fire-critic-b`, boot 25.82 s, prefix `056479f89deb`. With no clip capture or attempt to download while walking, the camp reached 41.42 fps on the first walk and 32.29 on the return. Its control reached 27.90 disabled and 31.88 enabled. The tripod return still took up to 533.4 ms, and the shrine peaked at 517.2 ms. Internal scale again reached two thirds. Both runs rule out the volume draw as a sufficient explanation for the pressure. They do not establish its intrinsic cost.

The first run's ungraded replays are held in `out/fire406-critic/` as `athens-fire-critic-terrace-motion.webm` (`a60055382b24`) and `athens-fire-critic-oven-motion.webm` (`8d70d0885099`). Walk files follow the same pattern with the round name and suffix `-walk.json`. I also verified that all seven A/B/C to E/L comparison pairs have equal requested poses, actual eye points and read-back solar hours.

The rendering tests ran while the live city was paused. I ran the owner's affected command with one test worker. All 235 tests passed. Shared desk and reconstruction checks passed. The city history and gate still identify the separate Parthenon holds. The scoped tracked diff passed whitespace checking. I did not rerender the city's indirect light or assess WebGPU, HDR, gameplay, audio, citywide frame pacing or cinematic scene acceptance.

## Short paths and isolated draws

In `fire-critic-c` at 05:53:50 UTC, boot 23.87 s, trace prefix `07bc9cea3309`, I repeated all six paths after the shared hold on heavy work. All were visible and grounded with clean console, GPU and resource reports. Ten of 20 windows missed a timing limit. Internal scale dropped to two thirds. The camp pair had all 42 batches confirmed off and then restored. The final two figures for the camp are those controls. Other rates are first walk, standing and longer return in that order.

| Site | Actual hour | fps | Worst p95 ms | Peak ms | Walk / return metres |
| --- | ---: | --- | ---: | ---: | --- |
| blue | 19.25 | 49.71 / 51.56 / 23.25 | 66.6 | 83.3 | 1.03 / 2.93 |
| temple | 14.00 | 55.43 / 60.04 / 57.89 | 32.9 | 66.7 | 1.02 / 2.99 |
| terrace | 17.80 | 18.40 / 21.02 / 14.20 | 117.1 | 235.3 | 0.99 / 1.00 |
| pot | 18.90 | 40.11 / 59.95 / 29.36 / 33.85 / 35.77 | 50.4 | 83.3 | 1.02 / 2.97 |
| shrine | 18.30 | 25.07 / 32.44 / 20.56 | 83.3 | 101.7 | 0.99 / 2.95 |
| oven | 14.00 | 20.84 / 26.09 / 13.97 | 150.0 | 581.5 | 0.94 / 2.29 |

I then isolated all 42 volume batches at four other cameras with `?round=fire-critic-d&only=blue,terrace,shrine,oven&isolate=blue,terrace,shrine,oven`. This is an appearance control. It leaves the smoke, embers, material response and all other geometry active. At 05:56:00 UTC, the trace `a0987fb1fcab` confirmed all four masks, restored them intact and reported no console, GPU or resource failures. All legs stayed grounded. Each 2.6 s control reached a reduced two-thirds scale. In this run the unmasked control took at most 83.4 ms per frame, but all four controls missed 30 fps both ways.

| Site | fps off / on | p95 ms off / on | Peak ms off / on |
| --- | ---: | ---: | ---: |
| Tripod | 23.69 / 24.07 | 66.6 / 66.2 | 101.3 / 82.6 |
| Altar | 18.61 / 18.35 | 83.4 / 83.3 | 83.4 / 83.4 |
| Sanctuary | 17.58 / 23.31 | 83.3 / 66.7 | 100.3 / 83.4 |
| Oven | 24.84 / 24.08 | 66.7 / 66.6 | 66.8 / 66.8 |

## Matched original build

For a stronger control, I asked the owner to supply the original two adapters in a separate loopback fixture. I checked their pre-change hashes and used the current `tools/fire406.js` (`8635a5b86acd`) for both. I closed one Chrome tab before opening the next. The fixture used `?round=fire-critic-before&only=blue,terrace,pot,shrine,oven&warm` with the six-camera C run as a same-pose control.

The original version booted in 75.49 s at 05:58:45 UTC, trace prefix `a6d5a6e3eaef`. Its five camera poses, actual eye points and read-back hours matched C exactly. I verified the unchanged game server layout except for pre-change `gl-brazier.js` and `gl-finish.js` and the removal of the new runtime dependencies. The [original](visuals/olea-fire-critic-20261219-before-terrace.jpg) and [new](visuals/olea-fire-critic-20261219-c-terrace.jpg) settled terrace views show the brightest area shrinking from a glowing slab to a fire bed with three hot regions. Source PNG SHA-256 prefixes are `f963e7f85b34` and `f6a9d88d9b9a`. Both views were captured at 1440 × 810 in the architectural city at solar hour 17.80.

The old adapters still missed nine of fifteen windows and dropped to two-thirds resolution. At the original-build boot, one-minute host load climbed above 160. These baseline and repeat numbers describe the full frame, with a varying system load. They cannot measure a small change in draw cost. The five original returns in camera order measured 18.88, 14.04, 29.15, 19.72 and 21.67 fps. Most of the same slow paths were already present. C's oven return was worse and deserved its own retest.

## Independent paired repeat

The final build used `fire-critic-final` at 2026-12-20T06:01:54.653Z, boot 20.15 s, trace prefix `52743eacfc89`. All values below are shown with original and revised shaders in that order. Peak covers every timed leg at a site. The camera jump before settling is measured separately.

| Site | Outward fps | Standing fps | Return fps | Worst p95 ms | Peak ms | Cut ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| blue | 47.4 / 46.9 | 42.8 / 52.1 | 18.9 / 17.4 | 100.1 / 150.0 | 132.9 / 183.2 | 65.9 / 310.4 |
| terrace | 17.5 / 13.6 | 25.3 / 24.0 | 14.0 / 12.3 | 100.4 / 150.0 | 150.1 / 266.6 | 813.9 / 306.6 |
| pot | 39.1 / 41.2 | 58.2 / 60.0 | 29.2 / 32.5 | 50.0 / 50.1 | 67.7 / 50.1 | 169.7 / 212.2 |
| shrine | 26.3 / 25.0 | 33.9 / 35.0 | 19.7 / 23.1 | 66.7 / 83.3 | 84.2 / 100.2 | 114.9 / 104.5 |
| oven | 22.7 / 23.0 | 34.2 / 34.9 | 21.7 / 23.2 | 83.1 / 83.4 | 83.6 / 116.8 | 62.2 / 105.2 |

In this pair all five settled eye points, poses, population flags and solar hours matched. All cameras stayed visible and grounded. I found no console, GPU or resource errors. The [earlier cooking fire](visuals/olea-fire-critic-20261219-before-pot.jpg) and [current flame](visuals/olea-fire-critic-20261219-final-pot.jpg) at 18.9 show the recovered ash and pot clearance. Original PNG SHA-256 prefixes are `70de32065ab1` and `a088301accbe`. The revised campfire passed all three timed windows. The oven return recovered to 23.2 fps and its slow path was also present on the original. The other four sites missed one or more performance limits, with the worst revised peak at the altar. In total the original missed nine windows and the updated build missed ten out of fifteen. Both reached two-thirds resolution.

## Decision

**Pass the scoped WebGL 2 effects. Keep the independent field timing rounds failed and the [pacing task](Board.html#pacing) open.** The matched views and camera moves support visible attachment, motion, variation and dissipation at the tested scales. The 42-batch control and the original code comparison both show poor frame pacing even without the volume. The measured cost checks do not show a repeatable flame-specific cause. The owner's clean L and M runs demonstrate that full-scale motion is possible. My runs do not reproduce that performance across the five sites. No smooth-play or performance claim is warranted. The longer terrace ledge traversal, scene approval, historic reconstruction and baked receivers remain with their owners.

Next, retest both builds in an isolated performance slot with host load, cold cuts and intended internal scale recorded. Prioritise the terrace turn, tripod return and oven. Reopen this decision if a stable matched test identifies degradation caused by the new effects or exposes a clipping or phase defect.
