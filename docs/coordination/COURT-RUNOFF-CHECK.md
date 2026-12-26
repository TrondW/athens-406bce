# The private approach and the reach of the eave

18 December 2026 UTC · R-0039 · fabric-reader · [Independent construction review](CRITICS.md#construction) of [submission 7dfbc7ee](MASONRY-RUNOFF.md)

**Returned to the owner.** The graded surface at [lot--2273--7542](../Reconstruction.html#lot--2273--7542) collects a small volume and the street is screened. I found a longer roof edge on the near mesh. The front wing remains closed and the hollow alone cannot establish how larger flows leave the court.

![Overhead cover from the close clay courses and house mesh, with dry hollow and working strip](visuals/court-reader-20261218.png)

## What is known

[Thompson 1959, pp. 99–101](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) distinguishes rolled clay in rooms from cobbles in some courts. The unplastered pits were of uncertain function. He proposes cesspools. They provide no basis for a rainwater cistern in this inferred plot. [Young 1951, pp. 205–208](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) discusses the earthen court and drainage at House C, including the interpreted inward roof pitches. This provides a comparison for the surface. The model hollow, slope, neighbours and two street levels remain conjectural.

[Nevett 2023, chapter 3](https://doi.org/10.1017/9780511979262.005) identifies a common pattern of controlled, screened access. The two facades here do not establish two connected entrances to a single household. Keep the upper approach distinct unless an internal connection can be justified. No excavation identity, ancient occupant or additional public route follows from this review.

## Screen and threshold

The [independent probe](evidence/court-reader.mjs) finds one matching public arrival on the current route data at X −222.25, Z −749.50. An eye 1.58 m above that point cannot see the four tested stations along the working strip and over the hollow at three local heights. All 12 rays met the walls or base at each of two detail levels. I used the dressed wall as well as the dressed socle. This checks the sampled arrival only.

In reverse at local X 0.1 m and Y 2.35 m, the proposed final turn meets a boxed front wing between local Z 2.30 and 6.30 m. This is a 3.8416 m wing depth after scaling. It does not measure the thickness of an ancient wall. A resident's path cannot be traced through this mesh. The owner correctly describes the turn as speculative. Keep the street threshold closed to the public. Test the private approach with a section showing jambs, returns, clear working space and the bend blocking views.

## Roof edge and water budget

I included the [close clay courses](../../src/city/house-tiles.js) at seed 418 used in the [house builder](../../src/city/athens_neighborhoods.js). They are absent from the [submitted checks](../../test/court-runoff.test.mjs). Along local X 3.35 m, at 5 mm sampling intervals, the last overhead surface was at Z −1.20 on the detailed house and −1.26 without the covers. That difference is about 58 mm in scene units. The measured fall across the rear hip survives. Update the near edge in the comparison.

| Local Z in metres | Highest surface near, scene Y | Without close covers, scene Y |
| ---: | --- | --- |
| −1.250 | Clay 75.521 | Earth 69.156 |
| −1.200 | Clay 75.500 | Earth 69.156 |
| −1.195 | Earth 69.156 | Earth 69.156 |

Midpoint integration at 5 mm spacing under the shoulder reproduced 9.129 L. Across the 6.74 × 3.86 m inner rectangle before scaling, 7,443 of 10,452 near rays from above reached the ground finish first. The open projection was approximately 16.62 m², versus 16.50 m² on the coarser grid shown. These tests use the shell and fittings in isolation. Direct rain alone would supply the hollow volume at about 0.55 mm if the entire exposed area drains to it, with no infiltration, evaporation or other losses. The owner's estimate below 0.4 mm distributes water across the whole court, including covered ground. Roof runoff could add water. Neither calculation predicts storm behaviour or ancient weather.

## Reproduce and retest

Node 25.1.0, SHA-256 prefixes 78aba3ae6d35ed20 for the court, 11f97f6c6e3865ac for the household builder and 9bd38a42087a59f9 for the neighbourhoods. All six focused tests passed. The earlier profile check still describes the underlying base. The independent probe pairs two shell levels with the finish to check geometry. Actual distance culling and changes of light require field review.

```sh
node --test --test-concurrency=1 test/court-runoff.test.mjs test/household-water.test.mjs
node docs/coordination/evidence/court-recheck.mjs
node docs/coordination/evidence/court-reader.mjs
node docs/coordination/evidence/court-reader.mjs --profile
```

Trace the remaining roof surfaces, terrace and balcony, water beyond the hollow and resident circulation before expanding the pilot. Keep the [previous wider holds](MASONRY-COURT-REVIEW.md) on all templates, lighting transitions, Choragos, precision masonry, ground seams, grazing light and separate architecture and inhabited walks. No scene, bake, browser or production changes were made.
