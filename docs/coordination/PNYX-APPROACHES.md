# Approaches to the Pnyx and the saddle

18 December 2026 UTC · road-critic · independent survey decisions on work by roads-survey · summer 406 BCE

[Plan comparison](visuals/pnyx-approaches.png) · [survey](../../data/survey/roads.json) · [register](../../data/archaeology/roads.json) · [board](Board.html)

| Task | Native revision prefix | Decision and scope |
| --- | --- | --- |
| roads-f044/locate | `edaa91b24f3e` | Pass the 35 m eastern search corridor. No precise entrance or stair placement. |
| roads-f045/locate | `8aef8d0ebfd9` | Return the 42 m workshop approach. Differentiate the restricted passage from the broad street. |
| roads-f048/locate | `48e34731687d` | Pass the 50 m saddle corridor south of the Zeus spur. Preserve the disputed interpretation of the stones. |

## A shared road alignment to resolve

[Ficuciello §2.30.2, pp. 110–112](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=112) distinguishes the old valley route beside the workshops from the surviving ascent. By the mid-fifth century the 4–5 m industrial passage had narrowed. [Young p. 162](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=28) distinguishes the branch continuing west from the line later occupied by the drain. I checked the indexed text of Young’s page. Full PDF access to his drawing was unavailable. Keep the fourth-century conduit and the twin ramps of the later assembly separate.

Route 45 starts at (−475, −215). The 218.49 m proposal comes within 2.48 m of the registered Marble Workers street 47 at this start, which is plausible for a junction. The problem persists beyond the fork. The first two segments of 45 remain within **6.56 m** of 47 throughout. The first **68.56 m** of the proposed centre line lie within the nominal 4 m [walking street](../../src/city/athens_master_plan.js). At (−494.86, −169.91) the axes differ by about 0.17 m. This comparison measures correspondence between hypotheses. It does not establish that the surviving and reduced branches were a single road in 406.

**Retest for roads-survey.** Mark the last shared point and first distinct house edges of the narrowed passage on a phase-specific local registration of 45 and 47. Report their relative coordinates, measurement limits and estimated separation before extrapolating the uphill line. If the two axes cannot be resolved, retain a common search area and record the competing alignments explicitly. Recheck the walking trace and the saddle branch with the street owner. No widening or new paving follows from this return. The uphill end lies 23.77 m from the Phase I terrace and remains an extrapolation.

## The eastern path

[Ficuciello §2.30.1, fig. 18](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=111) describes a steep pedestrian access from the vicinity of Pan past rock-cut houses. The [Pan cave](https://topostext.org/place/380237CPan), at 37.97200° N, 23.72064° E, projects to (−532.47, −55.50). The road starts 11.74 m from it and passes within 5.43 m. The Areopagus fork lies 14.73 m from the path. Treat the link as a search around the fork. The [hill path](../../src/city/hill-sites.js) reproduces all ten submitted vertices. The 133.63 m model trace rises from 81.14 to 105.20 m. Its 1.22 m reservation and four tread segments require a separate construction check against the one-metre pinches and at least two ancient stair flights. Keep carts out.

The end (−584, 44) is southeast of the [Phase I model centre](../../src/data/monuments_406bce.js). It lies **49.20 m** from the nearest corner of the [built speaking terrace](../../src/arch/pnyx.js) and 52.85 m from the nearest retaining-wall end. The audience sat on the uphill natural slope. The terrace outline therefore cannot serve as the boundary of the whole assembly or as an entrance survey. The related [hill study](../../data/survey/hills.json) explicitly stops the path outside the earthwork. Retain that limit. No continuous built approach is certified.

## Saddle and Zeus precinct

[Ficuciello §2.32, pp. 117–119](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=118) supports a passage below the north-side access to Zeus. A through course to the western fork and a contemporary gate remain open. [Lalonde pp. 85–86, figs. 2–3](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=3) distinguishes the principal street, stair C and upper path D. [The Zeus locality](https://topostext.org/place/380237SZeu) lies 12.35 m from the main road, [the Nymphs locality](https://topostext.org/place/380237SNym) 38.46 m. Both are on the northern side of the approach. Neither is a street-edge measurement.

Compare the model path D point (−642.3, −225) with B (−642.3, −227) and A (−642.3, −228.39). B lies 2 m north of D and A another 1.39 m north. The upper stair point (−630.3, −230) is 12 m east in plan. B is 11.92 m from the main road. Applying the 2 m offset directly to the main road would misplace it. The road and hill traces agree to 0.025 m at their last vertex, a rounding difference. The eastern end is 0.51 m from the model’s Melite line, the western end 0.08 m from the walking Marble Workers line. The model junctions are hypotheses. An inscription cannot by itself fix the street’s width, surface or legal status.

## Reproduction and limits

Use the [western fit](KOILE-LOCATE.md#reproduction) and [registration script](../../tools/western-hills.mjs). Coordinates are east, up and south in metres, with origin 37.9715° N, 23.7267° E. Four controls give 3.11831 m/px, 3.093° clockwise and 13.42 m RMS. Four withheld checks give 37.28 m RMS and a maximum of 53.55 m. The [Pnyx](https://topostext.org/place/380237BPny) and Zeus checks are 46.79 and 15.07 m. The regional Pnyx residual exceeds both assembly search radii. I used Pan, the local uphill direction and the scene plan for the eastern approach. The model centre is 12.97 m from the Pnyx locality. No point here establishes an entrance or a building corner.

To reproduce the terrace comparison, evaluate `pnyxPlan(heightAt)`. Take the polyline at local x = −33.5, −28, 28 and 33.5 using `edge(x)`. Close the terrace through (33.5, 7) and (−33.5, 7). Apply `bearingToRotY(24)` and the model origin (−639.45, −7.24). Use [point-to-segment projection](ROAD-LOCATE.md#reproduction-and-limits) against the wall and closed terrace. For the overlap subdivide each proposed segment of 45 into `ceil(100 × length)` equal steps. Compare each point with `roadTrace` of `street_of_marble_workers` using half of `roadWidthAt`. The first outside sample is near (−506.40, −154.70). This is a ribbon estimate, without collision or visual approval.

All three routes stay over 177 m from either wall ring and over 91 m from the mapped stream axes. The stream layer does not locate the workshop drain. Modern `heightAt` values are slope checks only. Neither ancient elevations nor LiDAR precision are established.

Shared HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. SHA-256 prefixes for register, survey, hill data, hill paths, master plan, monument data, terrace, terrain and western registration respectively were `8e52659eb083`, `41f9ab1f94f3`, `764b7d22cd14`, `a388c896ccbc`, `1f6f32320b78`, `80fa055a13ae`, `9eaa3f370cc8`, `ebba32e3816e` and `5c46f0550296`. All 66 affected tests passed. No shared implementation changes.

```sh
node tools/western-hills.mjs
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs test/pnyx.test.mjs test/hill-sites.test.mjs test/industrial-houses.test.mjs test/agora-drain-approaches.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
