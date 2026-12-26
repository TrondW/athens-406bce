# Fire and smoke on foot

19 December 2026 Pacific · WebGL 2 · work on fire-smoke by olea, olea-plume and olea-wick.

## First pass

At the upper Acropolis tripods six superimposed additive surfaces erased internal flame detail. Only the two theatre tripods and three smaller fires had shaped tongues. In camp a glowing flat disk and a one-metre flame reached into a pot whose bottom was 62 cm above the ring. The original oven and incense shared the same static WebGL opacity mask.

We ran the official OpenEmber v0.23.0 headless renderer, exported 90 temperature grids, packed 80 with a ten-frame overlap, and integrated the hot gas in WebGL. Each existing bowl or torch provides a position, scale and animation phase. The first diagnostic across 14 ground views gave 57.5 to 60.1 frames/s, a 33 ms peak and no logged GPU errors. Review of this iteration identified chalky hot cores, periodic ridges in the flame and excessive brightness across the camp ash. The initial numbers measure the diagnostic only.

## Reconstruction and scope

These are appearance changes at existing locations in the summer 406 BCE reconstruction. The [project principles](../../data/history/principles.json), [register](../RECONSTRUCTION.md) and [sanctuary evidence](../SANCTUARY_EVIDENCE.md) govern the historical claims. Exact fuels, brightness, heat patterns, the fired-clay appearance of a camp pot and simultaneous lighting are interpretations. The two existing distant smoke sources imply activity without identifying a specific kiln. There are no new historic locations, lamps, population changes or topographic edits.

The [field viewer](../visual-review/FireAndSmoke.html) contains seven silent, unretouched WebGL 2 walks. “Before & after” compares the corresponding settled cameras. Select “Walk here” to visit the site. A through C are the original builds, D the first integration, E the smoke and oil-lamp candidate and F the outdoor refinement. The viewer uses the E oil lamps, oven and incense and the L outdoor fires. L is the final outdoor sampling pass. The camera pairs are A/L blue, B/L shrine, B/L torch, B/L pot, B/E temple, C/E cense and A/E oven. PNGs were encoded at original size as 4:4:4 JPEG. The videos are 30 fps canvas recordings transcoded to H.264 at 1440 × 810. The camera returns to its start on replay. Do not mistake that restart for a fire animation cycle.

## How OpenEmber enters the game

The [0.23.0 release](https://github.com/opencodepers/openember/releases/tag/v0.23.0) provided the macOS arm64 CLI. Its ZIP matched the release digest `030511541dbdc17d45d2968d89851940e4b40cc69a35acee21fd22153a82e4fd`. Source tag `9a6ac70809dfe46fe53865516adc69953e0f5e16`. See [attribution](../../ATTRIBUTIONS.md) and [license](../../tools/openember/LICENSE).

From the repo root use `node tools/openember/bake.mjs /path/to/openember /path/to/openember-0.23.0-source`. This compiles a six-emitter source graph using the upstream emitter example and campfire preset. Frame rate 32, two substeps. We used the deterministic CPU solver at 32³ and exported VDB frames 54–143. The first run found no headless Metal adapter. Rebuilding with the CPU option forced produced identical bytes. The [reader](../../tools/openember/temperature.mjs) is specific to the uncompressed CPU layout. No executable, downloaded source tree or raw VDB sequence is required at runtime.

Each 20 × 28 × 20 crop retains its temperature, with the last ten frames blended to the preceding warm-up. Eighty samples fill a shared 80 × 140 × 80 single-channel 3D texture. The [896,000-byte field](../../data/openember-hearth.bin) has SHA-256 `32f635f1b91913a5c95c4c733630d01d5c1699a11d89fc9b2af121ba4be5ab27`. The second, seeded 32³ local vector texture costs 128 KiB. The temperature field is shared by every outdoor fire. A temporary analytic shape covers loading or a failed download.

The [WebGL adapter](../../src/materials/gl-brazier.js) derives a seat from the first vane in each group, including merged and instanced geometries. One proxy bounds a volume integral. The other vanes degenerate in the vertex stage. Each ray integrates 32 emission and absorption samples with trilinear spatial lookup, adjacent frames, rising folds and a stable source phase after origin shifts. Ember flecks cool and extinguish. No per-frame CPU solver, new light or extra draw per fire is needed. The [smoke](FIRE406-PLUME.md) and [wick](FIRE406-WICK.md) passes use adapted OpenEmber shader mathematics.

The bronze inner lip and nearby kettle and ring use an approximation to local light falloff. The camp bed stays cooler near the edge. The cooking tripod keeps its wood, and only its pot receives a darkened clay finish. At the Great Altar each existing flame now heats its own area of charcoal. Positions and dimensions are read from existing geometry. This is runtime response, with no new citywide light transport or new certification of the [offline bake](../../pipeline/radiance/README.md). No placement, collision, baked receiver coordinates, atlas, terrain, shadow pass, controller or WebGPU node graph was edited. Original shared finish-shader SHA prefix `8f1df7f06290` is unchanged.

## Field method

Open [the diagnostic](../../tools/fire406.html?round=fire-inspection&only=blue,pot,shrine,temple,cense,oven&warm) on the project server. Its [source](../../tools/fire406.js) lists every exact pose. It requests the same non-queuing Chrome lock as city review. First captures use an unpopulated city, real on-foot controller, HUD off, 1440 × 810 at pixel ratio 1. The separate living run uses citizens and animals. The camera moves right and left with Alt held. An initial 3.5 s leg includes a 420 ms sidestep and return. Warm runs add a 2.25 s standing observation and a 2.35 s second walk. Movie encoding happens after measurements. The elevated smoke diagnostic is separate from walking evidence. Archive under `out/chrome-review/fire406-<round>/athens-fire-<round>-*`.

A was a cold original survey. Its opening leg missed the project target at 22 fps. B and C are short scouting matches, D a diagnostic. These have no acceptance standing. E improved the washed-out core, periodic folds and overly luminous ash. F refined the narrow tips, included spill on the ring and pot, and recorded longer return walks. G added inhabitants. A 1.175 s right strafe at the Great Altar in F and then at the adjacent terrace mark in G carried the walker past the edge. The eye fell about 2.05 m and the return reported terrace-ledge. Those two traces remain in the archive and are excluded as grounded routes. The desk records the movement finding for fleet-summit. Use the shorter 420 ms stride at both marks. This work does not certify the terrace route. G also revealed the implausible glow spanning the whole rectangular grill. The next pass ties the heat to three flame positions and softens their contact.

## Measurements

H and I matched the grill and ground checks. J and K broke up the regular seam pattern but a dithered ray offset left stippling on bright tips. L and M use 32 fixed sample midpoints. The [run ledger](FIRE406-RUNS.json) has per-leg timings, airborne counts, console GPU/resource findings, original filenames and hashes. In H onward the trace also samples actual internal scale every frame. Earlier rounds recorded physical canvas dimensions only. These measurements describe this Chrome host, without a dedicated performance reservation.

| Run | Populated | Load (s) | Walk views | Timed legs | Lowest fps | Worst p95 (ms) | Peak (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E | No | 22.7 | 16 | 16 | 55.2 | 33.3 | 48.7 |
| F | No | 21.9 | 9 | 27 | 57.4 | 18.7 | 34.3 |
| G | Yes | 29.2 | 8 | 24 | 36.9 | 49.4 | 99.3 |
| H | No | 21.9 | 8 | 12 | 58.0 | 18.6 | 33.4 |
| I | Yes | 24.3 | 5 | 15 | 35.9 | 50.0 | 68.6 |
| J | No | 21.6 | 5 | 15 | 56.6 | 33.3 | 35.2 |
| K | Yes | 24.4 | 4 | 12 | 35.9 | 49.9 | 65.7 |
| L | No | 21.9 | 5 | 19 | 52.3 | 33.4 | 64.9 |
| M | Yes | 25.5 | 4 | 12 | 36.3 | 50.0 | 67.4 |

The leg counts include standing observations and controls. A long fall invalidates a route even if the renderer sustains its frame rate. Only F and G include those two failed ground legs. L and M use the short return at the altar. The other return walks use the 1.175 second stride.

### Flame-only control

L repeated the same 2.6 s ground path with the 42 outdoor volume batches masked, then restored. Smoke, spill, coals, crowds setting, camera, site and lighting stay the same. There was no movie encoder during the measurements. The frame limit means this comparison cannot resolve a cost smaller than the available frame headroom.

| Site | Volume | fps | p95 (ms) | Peak (ms) |
| --- | --- | ---: | ---: | ---: |
| blue | off | 60.0 | 18.5 | 18.6 |
| blue | on | 60.0 | 18.5 | 18.6 |
| pot | off | 60.0 | 17.1 | 18.5 |
| pot | on | 60.0 | 17.1 | 18.2 |

### Reproduction

Append each query to [the field harness](../../tools/fire406.html). Run one at a time in a visible Chrome tab. Save the individual image and walk links. The extra clips parameter is optional.

- `?round=fire-review&only=blue,terrace,torch,pot,shrine&warm&isolate=blue,pot&clips=blue,torch,pot,shrine`
- `?round=fire-inhabited&only=blue,terrace,pot,cense&living&warm`
- `?round=fire-interior&only=temple,lamp,stew,bronze,oven,cense,scent&sky`

## Verification and limits

In final L and M every timed leg was visible, at full internal scale, grounded and without GPU errors or failed resources. The populated city reported 2,493 citizens with animals enabled. On the Agora return the lowest populated frame rate was 36.3 fps. The worst populated frame took 67.4 ms. The eastern roof smoke is deliberately faint against light sky. The charcoal bed remains a shaded surface. The project does not solve fuel depletion or a live wind-coupled fluid simulation.

- `node --test --test-concurrency=2 test/gl-*.test.mjs test/camp-contacts.test.mjs test/hearth-masonry.test.mjs test/tripod-bronze.test.mjs test/long-wall-shelters.test.mjs` passed 235 of 235.
- `node tools/athens.mjs check` passed the shared register, journal and timeline. `node tools/reconstruct.mjs check` passed. `git diff --check` passed on the authored tracked files. Rebuilding the OpenEmber field reproduced its SHA-256. The field viewer played all seven 1440 × 810 clips in Chrome. Keyboard and pointer comparison controls expose the original and current images.
- `node tools/city-history.mjs` and `node tools/city-gate.mjs` still identify the separate Parthenon evidence and archived movement holds. No city, monument, route, HDR or WebGPU approval is requested. This submission concerns the scoped WebGL effects. The independent rendering critic makes the acceptance decision on the [shared board](Board.html#fire-smoke).
