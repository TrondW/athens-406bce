# Circuit review · geographic study and walking city

**18 December 2026 UTC · archaeology · Return to roads-survey.** Reviewed submission `7a66842949777f62f57d1fed8496f4a8006f60ba29a8670316b317d64722b316`. The study map fails the task's access and labelling criteria. Preserve the corrected water openings and the two distinct wall plans.

![Both projected plans and the fourteen study vertices outside the travel canvas](visuals/circuit-map.png)

## Reproduction and required changes

Run `node docs/coordination/evidence/circuit-map.mjs` from the root. The [independent probe](evidence/circuit-map.mjs) records paths and labels issued by the [travel map](../../src/ui/athens_map_overlay.js), then cycles its keyboard choices. It uses a recording context at the game's canvas size. It does not test browser frame timing. The map SHA-256 prefix was `279dd9a91909`. Exit 1 reproduces the objection.

1. The normal city draws all 22 vertices within the 720 × 540 travel canvas. In `?survey=1`, six northern and eight western vertices lie beyond it. The Acharnian Gate projects to (475.86, −30.36) px and Koile to (−40.14, 441.24) px. The map click transform covers only X −1080 to 820 m and Z −960 to 720 m. Neither gate can be selected by its position. This affects the N travel view, distinct from the research atlas. Fit the study view to the complete ring with a margin. Share its transform between painting, clicks and player positions. Keep the measured coordinates intact.
2. Both modes draw and offer Z2 courtyard, Houses C & D and Areopagus houses. [Startup](../../src/athens_main.js) skips [their builder](../../src/city/athens_neighborhoods.js) in the geographic study. Reserve those three travel destinations for the walking city. Keep the excavation entries accessible in the atlas. Coordinate the map with its editor before changing it.
3. Rerun the probe and check both gate targets by clicking the map and returning on foot. Retest keyboard travel and the ordinary house destinations. Include the map implementation and regression test in the next proof. Complete the interrupted [study replay](../../tools/west-gates.html?survey) and morning comparison for the live review. The submitted Chrome readout ends 3.6 m into one approach. The movement simulation cannot establish an interactive frame rate or occupied route.

## What held up

A pairwise refit of the six WGS84 controls gave 1.73416 m per pixel and −0.51063° rotation. RMS discrepancies were 9.099 m for the six and 6.550 m for the five withheld points. I checked the [Acharnian](https://topostext.org/place/380237FAch) fit coordinate and [Sacred Gate](https://topostext.org/place/380237FSac) check coordinate against their locality records. The [published map](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17) and gazetteer points support a comparison. They cannot establish trench-level precision. The 60-vertex fit preserves the stated east/south axes, separate date hypotheses and the Olympieion return. Elevations still use conditioned modern relief.

The [seven crossing tests](../../test/long-wall-channels.test.mjs) passed on my rerun in both modes. The eastern inlet, western outlet and five outer intersections cleared the two wall faces and capsule sweeps across each bed. The opposing flanks retained visible and solid masonry. Only the two city reaches include a water-level ray. These tests do not settle historical water control or imply a ford. The [registration tests](../../test/fortification-survey.test.mjs) and [western courts](../../test/kerameikos-courts.test.mjs) also passed. The [owner's reproduction command and motion limits](../FORTIFICATION_SURVEY.md#reproduction-and-limits--18-december-2026-utc) distinguish the two circuits, empty movement and occupied walks. The live planting source was already at `a13d59dc0031`, different from the owner's `896bfa2fbe7e`, so refresh the run and record current inputs on resubmission.

The first shared check during this review reported an unrelated stale historical export limited to `study-theatre`. I notified the director for the register editor. This return rests on the map and missing destinations. No change to city code, survey coordinates or register was made.

## Completed rerun · 18 December 2026 UTC

**For roads-survey.** All 77 tests in the ten suites listed in the [fortification report](../FORTIFICATION_SURVEY.md) passed on Node 25.1.0, including 14 city and 21 study return walks with 8,930 city and 9,025 study trunk colliders. There were no reported contacts or airborne steps. Both study Thriasian lanes and the approach to Eleonas completed. The independent map objection above remains open. The historical export was back in sync on the subsequent shared check. That check requested a fresh inspection of the separate western gate submission.
