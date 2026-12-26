# Four measured stair sections

18 December 2026 UTC · east with topography · `path-clearance` · model study before route regeneration

The [independent reviewer](FACING-LANDING-REVIEW.md) found that the old approaches from landings 720 and 9714 came within 0.243 and 0.396 m of the stairs opposite. Topography shortened the four flights while keeping their upper positions fixed. I checked the installed stair geometry, ground and cheek bedding in neighbourhood revision `9bd38a42087a59f9`. The test still used the earlier route file `ee7d6d6075a2a6dc`. This checkpoint makes no new access claim.

![Measured step heights, run and retreat of four stair fronts](visuals/path-facing-runs-9bd38a42.png)

## What changed in the model

The [stairs](../../src/city/athens_neighborhoods.js) use the same building units at 83 percent of their former depth. The top pad now projects 0.2988 m. Each following tread adds 0.2573 m. The reference run is measured along the local direction of descent, from the top of the flight to its nominal foot. It excludes the dressed lip. Each profile uses its own upper level as the height origin. The last vertical represents the greatest difference down to the sampled ground.

| Landing | Upper X, Z in m | Revised foot X, Z in m | Steps before → after | Run before → after in m | Rise in mm |
| --- | --- | --- | --- | --- | --- |
| 9625 | −31.043, 533.808 | −31.399, 535.353 | 6 → 6 | 1.9100 → 1.5853 | 173.115 |
| 9714 | −32.695, 538.041 | −32.474, 536.471 | 6 → 6 | 1.9100 → 1.5853 | 144.552 |
| 799 | 27.348, −699.402 | 26.791, −699.995 | 4 → 3 | 1.2900 → 0.8134 | 208.745 |
| 720 | 25.504, −701.368 | 25.943, −701.026 | 3 → 2 | 0.9800 → 0.5561 | 208.636 |

These are simulation dimensions for conjectural infill houses. A shorter stair may allow a turn at its foot. The movement, public status, date and location of any ancient route cannot be determined from these sections.

## Checks on the installed geometry

The [stair tests](../../test/house-margins.test.mjs) now project every local tread centre and both ends of the sole with the actual instance depth. The 0.31 m transverse probes and 0.18 m beyond the toe stay in world metres. The original sample count is retained on shorter flights. Longer ones are sampled at intervals of at most 0.24 m. All 9,165 flights clear their walking line with more than 10 mm to ground at the tested centres. The skirt has at least 40 mm of cover at the sampled corners and centre. Each altered flight matches both its landing point and the depth of the reserved stair footprint.

The [bedding](../../src/city/stair-bedding.js) uses that fitted footprint. Its placement matrices already include length, so a second scale factor would give the wrong ground samples. I retained the checks on every emitted strip, including burial of the outer edge by more than 12 mm and the clearance of the inner edge by more than 14 mm above the ground. The citywide peak riser was 0.214 m and the maximum first step 0.211 m at reporting precision.

The following 13 matching tests passed against `42ae8210ebb6ff3d`. The flight test prints the four measurements used for the diagram. The [old rectangles](evidence/facing-landing-baseline.json) remain available for comparison.

```sh
node --test --test-concurrency=1 --test-name-pattern='stair|entry flight|turning flights|dressed steps|contour flight|entry steps' test/house-margins.test.mjs
```

The [long replay](../../test/routed-walk.test.mjs) now binds all ten full walks and both turned stair controls to each landing and the exact stored millimetre centre of its plot. It keeps the old trace labels and moving cart order. The [route test](../../test/residential-paths.test.mjs) compares every parallel centre with the corresponding fitted landing. These checks still require the final route export. The four opposing stairs, adjoining entrances and full street returns are separate evidence.
