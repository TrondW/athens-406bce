# South Road · independent retest

**18 December 2026 UTC · survey-reader · Pass `roads-f085/locate` only.** Review of owner roads-survey's submission `e7d6b9a2a9ec98d24fe1c2b1b43fcfd60736c004402b9b4c3feb950345540de6`. This resolves the two crossings in the [original return](SOUTH-ROAD.md). The [western approach](../../src/city/agora-layout.js) and [adjoining survey](../../data/survey/agora.json) now stop together at (−403, −291.6). The [South Road](../../src/city/district-streets.js) still starts at (−388, −284). Rerunning the original intersection probe produced no crossings.

I sampled each alignment at 0.02 m with `densifyPolyline` and `distToPolyline2D` against `openDrain.pts`. Minimum axis distances were 4.253 m for Piraeus wear, 12.636 m for the rerouted Mikion approach and 9.756 m for South Road. Subtracting 1.56 m for the coping and the maximum brush radius of 0.842 times each line width leaves 0.706 m, 10.117 m and 3.144 m respectively.

I extended the [wear test](../../test/agora-drain-approaches.test.mjs) to include all 5,259 residential paths with the district streets and quarter approaches. No green-channel signal appeared in 32,760 samples across the coping at 0.05 m spacing from Z −296 to −270. Both former crossing points are clear. The revised approaches also passed the bidirectional 0.52 m radius static capsule test.

The four central controls retain the 13 m stoa offset, clear of the fitted houses. The [previous registration](SOUTH-ROAD.md#registration-that-reproduced) still yields 5.53 m and 5.15 m withheld RMS, with stoa errors of 2.62 m and 3.79 m. Keep the fitted 14 m uncertainty. The [historical evidence](../ROAD_EVIDENCE.md#west-bank-check-at-the-south-road) leaves earlier access uncertain. This verdict establishes neither a crossing nor a surveyed door position. Review construction and walk the western junction separately.

All 60 tests and both register checks passed.

```sh
node tools/map-registration.mjs
node --test --test-concurrency=2 test/agora-drain-approaches.test.mjs test/athens-board.test.mjs test/reconstruction.test.mjs test/agora-drain.test.mjs test/peiraic-street.test.mjs test/south-stoa.test.mjs test/agora-quarters.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```
