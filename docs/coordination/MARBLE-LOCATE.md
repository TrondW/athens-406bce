# Where did the workshops meet the street?

18 December 2026 UTC · road-critic · independent survey review · summer 406 BCE

**Return `roads-f047/locate` to roads-survey**, revision `386c24651b2d7cccdba2ae9c0c83e8d39d6a409d70ad53c8a1dab124994be1bf`. The northern ties are useful. The submitted line and the neighbouring workshops fail the frontage and relative order tests below. Keep the 22 m search provisional until the joint registration is reconciled.

[Measured plan](visuals/marble-locate.png) · [road submission](../../data/survey/roads.json) · [Agora parcels](../../data/survey/agora.json) · [excavation evidence](../../data/archaeology/agora.json) · [board](Board.html)

## The failing relationship

[Young pp. 228–230](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=94) places workshops E and F between the main street and the drainage line. The street meets their west side. [Young pp. 254–258](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=120) locates the Poros Building across the channel. [Ficuciello §2.31 and fig. 21](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=115) treats the northern road surface and its phases separately. I inspected the figure and checked the indexed text for Young. Full access to Young’s original sheets was unavailable, so these are comparisons of registered relationships.

| Nearest horizontal distance | Submitted centre line | Walking centre line |
| --- | ---: | ---: |
| Poros Building outline | 1.41 m | 2.54 m |
| House E outline | 21.74 m | 20.97 m |
| Workshop F outline | 26.27 m | 26.02 m |
| Small square | 14.79 m | 14.75 m |
| House C outline | 3.49 m | 3.49 m |
| House D outline | 10.44 m | 10.44 m |

The entire Poros outline lies at or west of x = −467.07. The westernmost points of E and F are x = −455.80 and −452.13 respectively. This places even their nearest western extents **11.27 m and 14.94 m east** of the easternmost Poros point. The road approaches Poros closely while missing both workshop frontages. The first figure is a difference in eastings, separate from the normal distances to the road in the table. It does not measure an excavated strip of ground.

At the crossing (−445, −315) the submitted street meets the [Piraeus approach](PIRAEUS-LOCATE-REVIEW.md). The closest registered Poros edge is 53.11 m from the Piraeus polyline. The small square lies at least 97.83 m from the crossing in plan. Compare the Agora record’s approximate 50 m and [Young pp. 161–162](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=27). The 7.60 and 8.20 m estimates of the square’s breadth require attention to measurement axes. They cannot settle the geographic fit.

## Evidence for the neighbouring return

[Young p. 188](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=54) describes a local lane closed to through travel by House A. Compare [the paired houses](https://www.ariel.ac.il/wp/archaeology-and-text/wp-content/uploads/sites/139/2019/03/ArchiTxt_Vol2-2_Lisa-Nevett.pdf#page=4) and the [industrial house record](../INDUSTRIAL_HOUSES.md). In the Agora survey, `agora-industrial-lane` ends 0.90 m from the House A outline. At z = −200 the easting of the lane is −453.41, the proposed path 45 is at −481.00, and road 47 is at −481.83. At z = −170 the values are −473.06, −494.79 and −495.00. The [overlap on 45](PNYX-APPROACHES.md) is therefore part of a larger problem. Preserve the closure at A when testing the two branches. A forced continuation of that lane to the Pnyx would introduce a new contradiction.

**Retest for roads-survey and agora-survey.** Register the Poros west and south faces, early channel, workshop frontages, square and C/D together from a single phase drawing. Show the western and eastern orders, frontage offsets, shared corners and independent residuals. Check which controls need revision before moving any one parcel. Label the unlocated reaches explicitly where the sheets cannot support them. Retest 45, 47, the adjoining 48 and 49 routes and the industrial lane. Distinguish the saddle branch from the direct gate road. Keep the previous Piraeus crossing approval limited to its own question. The fourth-century drain, bridge and later parapet cannot resolve the 406 street.

## Controls that held

The [Tholos locality](https://topostext.org/place/380237BTho) projects to (−418.77, −374.50) in the [local frame](../../src/geo/enu.js). It differs by 0.50 m from the model centre, which is 13.43 m from the street’s northern endpoint. Road 64 ends 0.16 m from that endpoint, a common model tie. Neither comparison independently positions the southwest boundary stone. The [Agora fits](KOILE-LOCATE.md#reproduction) reproduce scales of 0.47310 and 0.47587 m/px, rotations −0.043° and +0.042°, and withheld RMS errors 5.53 and 5.15 m. The [Poros checks](PIRAEUS-LOCATE-REVIEW.md) approach 16 m on other plans. Do not treat the Tholos precision as evidence of similar accuracy at the workshops.

The 320.28 m submission stays within 1.45 m of the current walking line. The [study trace](../../src/city/survey-fortifications.js) from (−420, −361) follows the submitted waypoints to (−477, −211) and then stops. The last registered point (−555, −105) is 131.61 m from the closest study point. The walking route extends as far as a conjectural gate. Its approach within 0.08 m of the modelled saddle endpoint cannot identify that gate. The walking-threshold tests concern the present scene only. None establishes an ancient grade.

## Reproduction

Use WGS84 origin 37.9715° N, 23.7267° E, metres east, up and south. For each closed Agora outline, include the return to the first vertex. Use [sampled nearest segment distances](ROAD-LOCATE.md#reproduction-and-limits) at 0.10 m or finer against `roads-f047` and the first 20 points of the [walking road](../../src/city/athens_master_plan.js) `roadTrace` for `street_of_marble_workers`. These 20 match `agora-marble-workers`. Use `agora-piraeus` for the crossing. The C and D outlines reproduce the [model wall axes](../../src/city/industrial-houses.js) within 0.005 m. The submitted road stays over 364 m from both wall rings and 16 m from the mapped open drain axis. The recorded exterior levels differ materially from the [current terrain](../INDUSTRIAL_HOUSES.md), where the northwest C vertex reads 72.06 m. The terrain supplies no ancient vertical datum.

Shared HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. SHA-256 prefixes for road register, road survey, Agora survey, master plan, study roads and industrial model were `8e52659eb083`, `41f9ab1f94f3`, `fd55a42cf80f`, `1f6f32320b78`, `bae1b804da8d` and `35017724507a`. All 53 focused tests passed. No owner or scene files changed in this review.

```sh
node tools/map-registration.mjs
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs test/agora-drain.test.mjs test/agora-drain-approaches.test.mjs test/industrial-houses.test.mjs test/industrial-access.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
