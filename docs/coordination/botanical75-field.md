# Planting walks, 21 December 2026

Botanical75-field sampled nine locations in Chrome on Apple M4 Max. These are short first-person probes at separate stations, with a continuous walk out and back at Melite garden 2708. Quiet architecture ran at 15:00 and the populated scene at 09:00. Compare matching modes only. The clear-weather replay uses native 1024 × 640 canvas images and records render scale, movement, collisions and WebGL errors. Scene membership and proximity are separate from visible detail. In particular, the scanner reports a grape mesh count irrespective of distance.

The [runner](evidence/botanical75-field.mjs) uses the archived Flora36 walker. For four roadside cameras it turned toward a nearby live herb group or grass instance. The [paired replay](evidence/botanical75-field-pair.mjs) uses the observed direction from each baseline and the same starts, speeds, keys, clock and settings. Streaming and wind remain live. Compare entrance views at 1:1. Endpoints of timed key presses depend on frame scheduling. [Results collection](evidence/botanical75-field-results.mjs) retains hashes of local raw evidence under `out/botanical75-field-20261221/{before,after}`. The temporary frozen source copies index.html, src and data, with local media and dependencies linked. Only the four reviewed source files change in the replay.

The original quiet Melite clip includes a 79,005.6 ms interruption while the tab lost visibility. Exclude that leg from motion comparisons. All other conclusions use the recorded visibility, scale and frame data. The machine experienced substantial load, so these walks cannot certify performance.

## Source and evidence

| File | Frozen baseline SHA-256 | Revised replay SHA-256 |
| --- | --- | --- |
| street-herbs.js | `b189e370147f0674d4d1321c6e2d7a5b3c009e420e01319b1bc26166fe1e7c29` | `520c04e3f49c843d84bc46bc8af93176516d23e055d6a7bc87b74f74c6db2fd5` |
| ground-dressing-plan.js | `892958d109b36fc134cf7ce9f569b2640786b1ab770d934bafc7dd97cd851c7c` | `ff0ec6298a859dd606580a8a2b17f9f04b28322ea554ea5f7690edc6808d4ece` |
| gl-finish.js | `a134cf30ccf900e28b8f202be3f5f36ae640fd5e05c241e7e44492c7858945d3` | `4c144f7ac59a9d97b74f6766b0360317d670102a164d5e9be169a94b780e751e` |
| gl-finish-shader.js | `9325564a03a8cbf1fae1876726b6b5ff10a3917892b19c547455117b31db5505` | `c4ccf7d88ed0b2d59d4219807067e33462886b63dcc132dcffe95d5dfcc2c585` |

The [baseline inputs](evidence/botanical75-field-before-20261221.json) omit the finish shader. Its digest was measured separately at booking and verified in the [baseline results](evidence/botanical75-field-before-result-20261221.json) and again immediately before overlay. The [paired inputs](evidence/botanical75-field-after-20261221.json) include the shader directly.

## Findings

In the first revision, the illuminated Tripods grass beside the bronze ornament changes from spring green to straw. Green vegetation persists on the far side of the road. The 09:00 Melite entrance [before](visuals/botanical75-field-melite-before-20261221.jpg) and [after](visuals/botanical75-field-melite-after-20261221.jpg) shows the most obvious change. Purple flowers beside the road give way to spent stems. The broad blades look angular up close. At the Aiakeion, the central grapevine remains in place and reads lighter against plaster. The nearby ivy and grape curtain retain separate silhouettes. The fixed frames alone cannot resolve the magnitude of leaf motion.

The Agora market and Ilissos samples serve as setting controls. Neither baseline view detected an active street grass or wayside group within 24 m at its entrance. No claim of uniform street planting follows from either. Garden 2708 was walked both ways. A turn image can be skipped if the walker already falls within the 19 cm arrival tolerance. The start views are the matched comparison.

A [follow-up](evidence/botanical75-field-leaves.mjs) revisits only Tripods, Melite and the western roadside in each mode after a second street-herbs.js revision, SHA-256 `6c8105d5185214cb1a2f0951205b3fcab873757ffbdf06d8fef914294c7ecde1`. Other frozen sources and the paired yaw targets are unchanged.

At Melite, the nearest sampled herb vertex is about half a metre from the walker. In the [new quiet view](visuals/botanical75-field-curved-20261221.jpg) the narrower blades arch down to darker bases, replacing the conspicuous flat triangles in the [first revision](visuals/botanical75-field-flat-20261221.jpg). The crown meets the gravel without a visible gap, also on the step back. Tips remain angular at close range. This is a visual observation, not a measurement of root elevation.

## Motion checks

The [first revision](evidence/botanical75-field-after-result-20261221.json) and [leaf replay](evidence/botanical75-field-leaves-result-20261221.json) preserve the per-leg motion and image records. Frame samples include 12 stationary wind frames per fixed station. The table counts the interrupted baseline without trimming outliers. The distance sums successive sampled positions. Periods above the 100 ms limit keep performance open.

| Pass | Mode | Metres | Frames | p95 ms | Over 100 ms | Errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| before | Quiet | 42.6 | 432 | 83.4 | 11 | 0 |
| before | Inhabited | 43.0 | 342 | 133.3 | 31 | 0 |
| after | Quiet | 45.5 | 459 | 83.3 | 8 | 0 |
| after | Inhabited | 43.8 | 368 | 116.7 | 24 | 0 |
| leaves | Quiet | 12.1 | 116 | 83.2 | 2 | 0 |
| leaves | Inhabited | 10.8 | 111 | 83.4 | 3 | 0 |

The three-station replay includes a 600 ms western street frame with residents present. The different station sets and changing host load preclude attributing the timing change to the leaf geometry. The [independent field read](botanical75-reader-field.md) records remaining uncertainties. Review tabs and the frozen temporary copy were removed.
