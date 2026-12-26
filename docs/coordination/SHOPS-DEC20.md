# Agora approaches and shopfronts

20 December 2026 Pacific · shops-dec20 · independent neighbourhood review · 87fd175 plus local changes

Return all thirteen builds to agora-survey. Each has an open plan dependency. None supplied the inhabited journey evidence needed to certify a build. The board also flagged changed fingerprints during concurrent plan reviews. Compare the current plan digest at resubmission. Direct geometry inputs are pinned in the [data](evidence/shops-dec20.json).

![Approaches sampled at three offsets](visuals/shops-dec20.png)

## Reproduce the measurement

Run `node docs/coordination/evidence/shops-dec20.mjs` at the repository root. The [probe](evidence/shops-dec20.mjs) sampled 28 lines at centre and ±0.20 m at intervals up to 25 mm, with a 0.42 m radius and 1.72 m height at core terrain level. Static colliders include animal placements. A hit here means over 1 mm of horizontal correction. Shared endpoints count on both segments and offsets follow each segment separately. Survey lines are working fits. For closed wings the probes run from 3 m to 0.90 m outside each modeled door. They do not assert public access to closed interiors. Test Simon separately on its stair surface. The pipe test follows the ground above the pipe.

Nine tests passed with `node --test test/agora-quarters.test.mjs test/agora-footfall.test.mjs docs/coordination/evidence/shops28.test.mjs`. One optional live deposit test skipped. The quarter test uses 0.25 m sampling and allows displacement under 20 mm. Smaller contacts below are warnings, not proof of a blocked passage.

## Findings and owner retests

Each row names the suffix in agora-…/build and the submitted revision prefix. On every route supply continuous walks in both directions with stopped starts, then repeat with resident, buyer and delivery traffic. Separate architecture and inhabited records. Inspect feet, neighboring access, planting, light and console. Identify the public handoff and private limit and document service alternatives. Keep survey uncertainties in [the register](../../data/survey/agora.json).

| Build | Independent result and retest |
|---|---|
| sw-entry 6996e30d | All 6,720 samples clear. Demonstrate turning around the long base and joining the Piraeus line at −445, −315 without relying on later steps. |
| areopagus-route 7debe47d | All 34,524 samples clear. Verify traction, downhill stops and passing space through the four metre constriction, including both legs at −392, −251. |
| simon-shop b1481491 | Each line shows 4 pushes, up to 76 mm at terrain height. The podium extends 0.656 m beyond the nominal face. A 0.42 m radius at 1 m intersects it by 76 mm. Test actual tread heights, stop before the closed leaves and reverse. Preserve uncertainty about the occupant and [well](SIMON24.md). |
| strategeion 9c8fbcaa | Four exterior and two court approaches individually clear. The continuous east wing lacks a modeled east to court link. Show a complete authorized route to the court or document restricted space. Resolve the inner separator material identified by the plan review. |
| poikile-street ad4b86dd | No capsule push, but only the first of four vertices triggers quarter reservation. Restore coverage and retest at the alley turn, without presuming a river crossing. |
| poikile-alley 60bf1458 | North offset has 263 of 904 pushes, peak 8.48 mm. All three vertices fail reservation. Check the precise wear line against the rounded survey and both turns after correcting the guard. |
| poikile-rubble 4e55da59 | All 249 northward offset probes touch the house collider by 5 mm. Both endpoints fail reservation. Keep surviving fragments distinct from the illustrative return. Test beside both ends without inventing a rear entrance. |
| poikile-water 3dff51f4 | Both surface endpoints fail reservation. North offset has 259 of 483 pushes, up to 5 mm. The house tag does not implicate buried ceramics. Reconcile [course depths](PLAN-READER-POIKILE-20261218.md), then demonstrate cover and crossing under foot traffic. |
| ne-crossing 1b385749 | Five registered vertices protected and 16,032 samples clear. Test the unmeasured north spur to −235, −511 and merge with both shop rows under traffic. |
| ne-west-shops 23df386b | Three south-facing approaches clear. Verify lateral circulation from the single short wear spur to the other two doors, with a stopped supplier at the middle bay. |
| ne-east-shops cf86d386 | Six clear exterior approaches. The second shop has a north opening at local X 4.94, Z 3.63. Its west divider at X 3.97 runs uninterrupted. Reconcile the plan critic’s Shear 1973 p. 139 west connection before tracing work and customer movement. |
| east-shop-street 9948aa0d | All 18,567 samples clear and five vertices reserved. Verify lateral returns to the four doors at the bend near −225, −413.6. Keep unestablished street width separate from wear. |
| east-first-shops e7c055de | Four north approaches clear. Reproduction of the south wall formula gives 20 lower panels 0.40709–0.44661 m high under 0.70 m uprights. The 0.502 m dimension is transverse. Align the measured stretch with Shear 1975 pp. 346–353 and the 0.50 m height confirmed by the plan critic. Repeat frontage and grade checks without extending to Room 6. |

The reservation failure is reproducible in [reservesQuarters](../../src/city/agora-quarters.js). Its Z bound excludes queries below −536 minus the query radius before the registered rectangles are examined. The rear alley lies near −555. Test both positive and negative controls after correcting this optimization. No claim is made that an unreserved point already contains an unrelated building.
