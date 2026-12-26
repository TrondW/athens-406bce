# Flora field preparation · 20 December 2026 Pacific

Flora continuation at 87fd175 with [working inputs](evidence/flora36.sha256). Preserve both botany returns. [Planting](GARDEN-MARGINS-REVIEW.md) needs visible water, care, late summer colour and contact evidence. [Olives](OLIVEFRESH19.md) needs the earlier finish compared against today’s shader on identical geometry. No Chrome observations, production change, scene approval or claim of historical water access here.

## Access and garden checks

The [current sweep](evidence/flora36-garden.mjs) reruns the root clipping and garden audit using the measured trunk and route hashes. All 15 tree checks passed. The 8,931 trunk cylinders still hash to 431d8d7f, with zero cylinder hits over 5,304 residential paths, 667,092 samples and the direct landings. The four clipped layers retained 196,827 centres on a clean wear mask. Route export 1dc42c9e replaced ee7d6d60. [Garden projection](evidence/flora36-garden.json) still hashes to e56168591f54b8a1. Twelve screened approaches remain.

| Plot | District | Live control |
|---|---|---|
| 10550 | Skambonidai | Approach the source from its landing, return and take the 14.6 m garden line. Check neighbouring platform clearance. |
| 653 | Kollytos | Compare the 20.7 m exposed line with nearby shade and bark at 4686. |
| 2708 | Melite and Koile | Inspect rising ground on the 5.9 m line, landings, roots and wind. |
| 9603 | Industrial district | Inspect the straw patch from the adjacent margin. A house excludes this carry route. |

A draw control stops 1.3 m from the source centre. Check the visible water point, hands, handles, foot support and obstruction on site. A 0.42 m walker cannot certify a 0.64 m jar envelope or a pickup animation. The [station setup](evidence/flora36-routes.mjs) uses short windows on the remapped traces. Earlier 5129, 4686, 2176, 667, 2513 and 4257 now map to 5141, 4695, 2180, 668, 2517 and 4264 by point projection. Southern 4245 now maps to 4252 by landing 8502. [Full-line probes](evidence/flora36-anchor.json) locate the house contacts around (224.21, 342.31) and (224.77, 342.05). The separate live caper control uses the nearest retained plant to the excluded root on 4257.

[32 directional controller checks](evidence/flora36-preflight.jsonl) on the current city with moving carts completed in 4,871 frames without airborne ticks. The 4252 window retained 10 outward and 3 return house-contact frames. Check the slide in motion. The controller checks omit residents, the timed camera controls and the court floor. Reproduce with [flora36-preflight.mjs](evidence/flora36-preflight.mjs).

## Olive replay

[Mapped returns](evidence/flora36-replay.mjs) reuse the private botany archive on the pinned current export. Run with no flag for [wood](evidence/flora36-wood.log) and with --leaf for [foliage](evidence/flora36-leaf.log). All twelve finished grounded with zero outstanding targets in 22,676 ticks at 60 Hz and 110 mm tolerance. The prior house brush on 1229 did not recur in this controller setup. Keep the earlier observation. The closest sampled wood measured 0.571 m from the axis on 3897. Leaves came within 0.343 m of nominal eye height and position on 4763. These are static vertex samples.

The [ordinary court turn](evidence/flora36-court.txt) and [tight turn](evidence/flora36-tight.txt) still brush masonry once each and finish 94 and 63 mm from start. Reproduce with node tools/olive-walk.mjs --probe and again with .07. The [olive evidence](../OLIVE_EVIDENCE.md) supports the sanctuary tradition. Form, bearing, exact location, age and cultivar are interpretations.

## Combined foreground sequence

Reserve the single foreground slot. Run the [instrument](evidence/flora36.mjs) from the repository root with local assets and the archived shader in the manifest.

```sh
node docs/coordination/evidence/flora36.mjs --serve --out=out/flora36-live
```

Open the first printed URL. The sequence advances through three loads. Mode 0 uses the exact 1f5805d7 archived shader via an import map with current dependencies. Mode 1 uses current 9325564a on the same geometry. Compare west, oblique side, gateway, Tripods, dry lane and vineyard at 15:00 in empty architecture. Mode 2 repeats at 09:00 with people and animals. Both current modes cover the plots, court, clipped verges, shaded and work surfaces, Lyceum field and Ilissos. Eight controls repeat at 19:00 for seasonal colour, shade and caper bloom. Check substitute plane and cypress forms, root contact, branches, bark, wind, sightlines, distance transitions and visible crossings at 1:1. Record exceptions by district. Timed movement can diverge with frame rate. Verify actual positions and travel before comparing images.

The estimated input time is 372 s plus loading, settling, capture and slow frames. Use --group=olive for the six controlled comparisons plus current court passes, --group=plant for both current modes, or --only=west,side,gateway,tripods for a focused rerun. --modes=2 selects inhabited only. Omit --serve for a plan. Use a new archive per retry. Ctrl-C closes the server and removes its temporary directory. Retain the evidence, close only the dedicated tab and clean failed test output.

Frame rows contain milliseconds, X, Z, foot Y, grounded, collision tag and count, render scale, page hidden and yaw. Check error and resource arrays, GPU status, actual hours, frame peaks, stops, population and tree hashes. A recorded leg only establishes that the runner attempted it. [Two instrument tests](evidence/flora36.test.mjs) verified equivalent controls, shader delivery and recovery from a simulated stop. The 94-test command in [OLIVEDELTA19](OLIVEDELTA19.md) extended with garden-season and ilissos-shore passed 106/106. The survey exclusions and visual questions still require independent review.
