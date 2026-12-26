# Returning to the quern at 8190

18 December 2026 UTC · R-0039 · rear-court · Supporting investigation for services

**A centred carrier can now walk from the quern to the landing and back at a stroll.** The faster control returns only after touching the house. This concerns one inferred household in summer 406 BCE, [lot--2152-3035](../Reconstruction.html#lot--2152-3035). No resident, occupation or ancient doorway is identified. [The original model](REAR-COURT-8190.md) blocked this crossing completely.

![Measured footsteps in the fitted private entrance, including return through two screened turns](visuals/rear-court-trial-20261218.png)

## What changed at the entrance

The [house variant](../../src/city/kollytos-court.js) now has a private, screened passage. It leaves the exterior plot and access line in place. The generic archetype in the planning data still has closed doors. The [installed probe](../../tools/rear-court-survey.mjs) loads the fitted geometry from the neighbourhood builder and tests with the engine's residential floor sampler and house blockers. It omits traffic, people, animals, exterior scenery, interactive permissions, moving leaves and the rest of the street journey.

At the original doorway axes a horizontal ray at local height 1.50 now reaches the opposing screens at local Z −5.60 and −7.10. Their 1.92 unit lateral offset still exceeds the maximum 1.698 unit line of sight through both frames derived in the baseline. These are model coordinates. They say nothing about sight from upper rooms or alternative apertures.

| Check | Rear | Court |
|---|---:|---:|
| Original inside half-frame | 601 mm | 668 mm |
| Nearest sampled timber to axis with doors open | 585 mm | 653 mm |
| Clearance beside a centred 540 mm radius in the collision model | 43 mm | 110 mm |

The probe casts across both reveals at six heights and 101 depths. The limiting timber sample is at local height 1.30. The collision margins come from progressively offsetting the carrier 0.15 local units inside the leaves until the solver reports a hit. The clay supports the walker at 91.2534 m, both sills at 91.2601 m, and the landing at 91.2149 m. The original isolated terrace ray measured 91.2042 m at its bevel. The installed walkable sampler includes additional support and is the relevant value for movement.

## How the walk was tested

From beside the quern, the [controller](../../src/core/walker_controller.js) moves through the court and turns twice between the doorways. At the landing it reverses using the same controls. Each trip starts once. The steering rule aims for each route point within 40 mm. It uses the same radius on both legs, with 0.42 m as the walking control and 0.54 m as a conservative circular carrying test. This does not simulate a distinct bag, transfer of goods or turning a long vessel.

| Updates per second | Stroll, both radii | Error on return | Frames with contact at normal speed, 0.42 / 0.54 m |
|---:|---:|---:|---:|
| 30 | 30.359 m | 8 mm | 3 / 12 |
| 60 | 30.299 m | 29 mm | 4 / 14 |
| 90 | 30.278 m | 36 mm | 3 / 16 |

At the 1.32 m/s setting all six trips finish with no reported contact, spawn correction or airborne frame. At 3.45 m/s all six finish with contact. The [archive](evidence/rear-court-trial-20261218.json) includes full 60 Hz loaded tracks as local X, local Z and a contact flag. Counts refer to frames at each rate. Consecutive frames can represent a single scrape. Pale green in the plan is the swept circle width. Red points mark the carrier's centre on affected frames.

## Where the route leads

On the saved [atlas](../Reconstruction.html#lot--2152-3035) f5279fab, the nearby [well](../Reconstruction.html#lot--1972-3116) lies 19.7 m away by centre but takes an estimated 59 m by the exterior network. The corresponding assignments include [produce](../Reconstruction.html#lot--2503-2969) at 15 m, [worship](../Reconstruction.html#lot--1932-3338) at 66 m, [bread](../Reconstruction.html#lot--2875-3057) at 83 m, [textiles](../Reconstruction.html#lot--2320-2079) at 122 m and [grain](../Reconstruction.html#lot-2610-3982) at 520 m. These are graph estimates. The [eastern Koile seller](../Reconstruction.html#lot--5582-475) in the [returned review](GRAIN-DOORS-REVIEW.md) is an alternative. Neither the well nor a shorter grain route justifies public passage through this home.

Keep access permission, purchase, transport with a visible load, food handling, privacy in the inhabited scene, washing, disposal and separate field passes open. A walk by a permitted resident would be a stronger check than these isolated controls.

## Reproduction

The [test](../../test/rear-court-survey.test.mjs) covers the baseline, sightline bound, deliberately over-wide and offset controls, the level-floor proposal and the fitted slow return. The commands below replay the proposal and installed runs separately. All 34 focused tests passed. The JSON records the fitted sources, including neighbourhood b020ab88, court 95d2446b, walker 0acd3ae9 and collision solver 7e3b3fe5. No terrain, paths, lighting or atlas were rebuilt.

```sh
node tools/rear-court-survey.mjs --trials > /tmp/rear-court-proposal.json
node tools/rear-court-survey.mjs --installed > /tmp/rear-court-installed.json
node --test --test-concurrency=1 test/rear-court-survey.test.mjs test/house-margins.test.mjs test/merchant-frontage.test.mjs
node tools/athens.mjs check
```
