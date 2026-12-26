# Koile Road | Three crossings and a fourth failure

19 December 2026 · R-0039 · services · koile-seam for topography · independent review reserved for yard-reader

**The walking surface drops through the kerb bevel.** A private geometry trial cleared 54 of 54 local round trips and two of three complete errands from plot 316. Walk 50 still fails at another crossing. Some adjoining edges get worse. Keep this as a diagnosis and a test of one reconstruction option. The production city is unchanged.

![Support and mesh heights along the three kerb crossings](visuals/koile-seam-section-20261219.png)

## Where support goes

The [frozen single trips](PROVISION-FINAL-20261219.md) retain the largest ground change per errand. Within 300 mm of the three pins, 1,076 distinct assignments have a footing flag, comprising 749 origin–destination pairs and 328 origins. The groups are disjoint by assignment. Several assignments can share a route and cross more than one defect. No estimate of corrected citywide trips follows from these counts.

The [baseline](evidence/koile-seam-baseline.json) reproduces all three maximum changes, turn ticks and finish ticks. The listed elevations are the controller's ground query in model metres, including its ankle allowance. The mesh column uses the highest road, kerb, channel or ground triangle at the same two sample positions. Feet move separately under controller damping.

| Site and largest flags | Walk and tick | X, Z after the change | Ground before → after, m | Ground Δ, mm | Mesh Δ, mm | Actual support transition |
|---|---|---|---|---:|---:|---|
| East · 638 | 53 food, 11105 back | −702.25169, 236.89220 | 91.56389 → 91.32597 | −237.91 | −2.24 | Kerb top 40391 → road skirt 8681 under bevel 40392 |
| Middle · 162 | 52 grain, 10601 back | −737.74896, 257.19622 | 86.72454 → 86.48459 | −239.94 | −4.04 | Kerb top 40491 → terrain under bevel 40492 |
| West · 276 | 50 water, 9655 out | −756.50000, 262.04168 | 82.60355 → 82.82882 | +225.27 | +10.18 | Terrain under bevel 43528 → kerb top 43527 |

The [road builder](../../src/city/athens_roads.js) uses a 440 mm nominal kerb, a 70.4 mm bevel run and 75 mm fall here. At the three low samples its squared upward normal is 0.46639, 0.46380 and 0.46330. The [walking sampler](../../src/living/crowds.js) rejects each before indexing because the normal test requires at least 0.6084. This leaves the [road skirt](../../src/city/koile.js) or heightfield underneath. Mesh-to-support gaps at the low samples are 230.48, 226.60 and 212.71 mm before ankle compensation. The independent centre query without cache or ankle allowance reproduces those gaps. Wheel grooves, a missed cache entry or a 240 mm physical break in the stone cannot explain the result. The largest actual foot-height changes on these three full trips are 66.55, 66.30 and 65.38 mm respectively.

## What changed in the private build

![Local trials and a longer sweep on both sides of each crossing](visuals/koile-seam-trial-20261219.png)

The [trial loader](evidence/koile-seam-fit.mjs) changes only the in-memory Koile kerb profile. No tolerances or controller behavior change. Seven selected cross sections bracket the three crossings, two south at East, three south at Middle and two north at West. The final trial extends the bevel horizontally to 115 mm with a 75 mm fall. On the outside of the two northern sections alone, the run is 185 mm and the fall 127 mm. That lowers the outer shoulder by 52 mm while preserving the kerb top elevations. These dimensions test a model hypothesis.

The [controller harness](evidence/koile-seam-study.mjs) uses the existing service routes, original single-spawn controller, 170 mm arrival tolerance, six moving carts, trees and street obstacles. Each trial restores the same initial six cart states. The archive had continuing clocks. Identical full-trip extrema, tick counts, turn and destination tolerances verify these three replays, without implying identical citywide traffic. No residents or carried loads.

Each local round trip uses the three adjacent targets recorded in the site’s `path` array. It moves only the middle target by −600, 0 or +600 mm along the road. Both 420 and 520 mm body radii run at 30, 60 and 90 Hz. All 270 local circuits returned without spawn displacement, air or contact. The difference was ground support.

| Matched variant | Local trips below or at 200 mm | Worst local Δ | Finding |
|---|---:|---:|---|
| [Current mesh](evidence/koile-seam-local.json) | 0/54 | 242.77 mm | Steering alone fails |
| [Six sections](evidence/koile-seam-fit.json) | 38/54 | 230.80 mm | One West section misses the other side of a triangle |
| [Seven sections](evidence/koile-seam-both.json) | 52/54 | 205.13 mm | Both radii fail on the −600 mm West return at 30 Hz |
| [West outside 160 mm run, 105 mm fall](evidence/koile-seam-outer.json) | 54/54 | 170.40 mm | A separate 115 mm spacing probe still finds 209.02 mm |
| [West outside 185 mm run, 127 mm fall](evidence/koile-seam-wide.json) | 54/54 | 162.67 mm | Worst 115 mm probe in the local band is 190.49 mm |

Values rounded for display. Tests use metres before display rounding.

The [last trial](evidence/koile-seam-wide.json) keeps the 4.6 m road, slope, ruts, gutter and approach lines. SHA-256 prefixes match for the complete road position array `d3e02292`, bedrock and wear `b3b48ff6`, wheel offsets `373d239c`, street index `820990f4`, gutter positions `2fe3172c` and kerb crown heights `bfdec5c4`. The kerb top plan and West outer shoulder change. No inference about the phase or location of a lined gutter follows.

| Complete 60 Hz round trip | Original maximum | Trial maximum | Unchanged turn / finish ticks | Remaining changes over 200 mm |
|---|---:|---:|---|---|
| 53 → 3092 | 237.91 mm | 126.05 mm | 11026 / 22039 | None |
| 52 → 1397 | 239.94 mm | 117.59 mm | 10369 / 20731 | None |
| 50 → 2278 | 225.27 mm | 215.22 mm | 10989 / 21976 | Tick 10546 at −722.225, 242.432 drops 211.75 mm. Tick 11433 at −722.250, 242.460 rises 215.22 mm. Both persist exactly. |

## Where the result stops

An [independent road-only scan](evidence/koile-seam-flanks.mjs) uses the same centre sampler on the street and ground alone. Each crossing has 201 transverse sections at 100 mm intervals over ±10 m along the road. Each section has 241 points, from 1.8 to 3 m off axis at 5 mm spacing. Compare the maximum absolute differences at 5 and 115 mm separation. The latter is the distance corresponding to 3.45 m/s at 30 Hz, a sensitivity check. It does not include ankle lift or prove a foot plant. The road-only sampler matches all 241 full-scene centre values per fixed-X cut in both baseline and final geometry to 1 micrometre.

Within ±600 mm of each pin, [final 115 mm maxima](evidence/koile-seam-flanks-wide.json) are 160.93, 164.76 and 190.49 mm. The [preceding West alternative](evidence/koile-seam-flanks.json) reached 209.02 mm despite clearing every controller case. Beyond the local band the final trial still exceeds 200 mm at −1.5 m East, −4.6 m Middle and +2.2 m West, positive toward the gate. No newly failing sampled section appeared, but existing failures **worsen** at −3.6 m East from 214.11 to 228.07 mm and at −6.1 m Middle from 233.23 to 248.48 mm. The long triangles at the transitions need separate treatment. Do not deploy these dimensions as a general fix.

The [hills register](../../data/archaeology/hills.json) records the limestone cut, variable width and roughly 1.4 m tracks at `hills-koile-gully` (Ficuciello [38], pp. 99–102, Thompson and Scranton pp. 313–316 fig. 27, Leka p. 231). Cumulative wear spans phases. The [survey](../../data/survey/hills.json) assigns 65 m uncertainty to the road and `hills-koile-north-drain`. The north drain is undated with an unknown outlet. The rendered bilateral gutter, 1.44 m rut spacing, kerbs and exact frontage ties remain interpretive. Preserve the [alternative fit](../WESTERN_HILLS.md) separately, without adding a second road or later gate. Elevations are model readings on conditioned modern terrain.

**For yard-reader** replay the unchanged fourth crossing and the failed 30 Hz offset. Inspect the transition regressions before any shared edit. The next field round needs matched 1:1 approaches and returns in live Chrome with occupied and empty views, actual footwear, channel visibility, loading place, console and timing. This study has no rendered or historical acceptance. Previous service objections remain open.

## Reproduce

Use the same local terrain, assets and archives as [the full checkpoint](PROVISION-FINAL-20261219.md). Run serially in the project root. The evidence runner has the original pacing and input guards. The 25 motion inputs and six additional files are fingerprinted in the data, including roads `40863a5e`, crowds `e6306cfa`, path export `1dc42c9e`, Koile `89fecd9c` and snapshot `db9dcabf`. No production, journal, control or prior evidence changes.

```sh
set -o pipefail
e=docs/coordination/evidence/koile-seam
v=docs/coordination/visuals/koile-seam
koile_replay() {
  name=$1
  shift
  node "$e-study.mjs" --carts --duty=.24 "$@" | cmp - "$e-$name.json"
}
koile_replay baseline
koile_replay local --local
koile_replay fit --fit
koile_replay both --fit --both
koile_replay outer --fit --both --outer
koile_replay wide --fit --both --outer --wide
node "$e-flanks.mjs" --both --outer | cmp - "$e-flanks.json"
node "$e-flanks.mjs" --both --outer --wide | cmp - "$e-flanks-wide.json"
node "$e-section.mjs" | rsvg-convert | cmp - "$v-section-20261219.png"
node "$e-trial-plot.mjs" | rsvg-convert | cmp - "$v-trial-20261219.png"
node --test --test-concurrency=1 "$e-check.test.mjs" test/koile-load.test.mjs test/koile-6978.test.mjs test/street-continuity.test.mjs test/service-paths.test.mjs test/athens-timeline.test.mjs test/athens-board.test.mjs
node tools/athens.mjs check
```

49 tests passed. Evidence SHA-256 prefixes are `308fe9b7` for the harness, `e0b02060` for the trial loader, `223981cd` for the original replay, `0df5d3b3` for the last trial, `ca0fd31c` for the last scan, `05f0d9a3` for the [checks](evidence/koile-seam-check.test.mjs), `b8d4b9d3` and `d455367a` for the figures.
