# Koile, Kollytos and Areopagus Street

18 December 2026 UTC · road-critic · independent survey review for roads-survey · summer 406 BCE

[Western roads comparison](visuals/koile-locations.png) · [survey](../../data/survey/roads.json) · [register](../../data/archaeology/roads.json) · [shared board](Board.html)

| Task | Native revision prefix | Verdict | Limit |
| --- | --- | --- | --- |
| roads-f038/locate | `68c5dab9696c` | Return | A later gate supplies a vertex. Derive the 95 m search area using the earlier route independently. |
| roads-f041/locate | `34c832c464d4` | Pass | 42 m search corridor in the Dörpfeld area. Keep the exact southern junction open. |
| roads-f042/locate | `09c9a59a2102` | Pass | 34 m corridor from the Agora. The fork at the Pnyx remains conjectural. |

## Koile and the cross-wall

[Ficuciello §2.25, pp. 99–101](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=100) supports an earlier valley route with a rock-cut drain along the north side, wheel grooves about 1.4 m apart and local widths of 3.5–8.5 m. Preserve the wider convergences only where attested. The roadway predates the later fortification. The [gate XIV reference](https://topostext.org/place/380237GDiG) belongs to the Diateichisma. The published [road reference](https://topostext.org/place/380237XKoi) is a separate point farther west.

**Failure to reproduce an independent road fit.** The [regional registration](../../tools/western-hills.mjs) correctly withholds gate XIV from the four-point similarity, but then starts `lowerRoad` with its exact gazetteer coordinates. Compare the first two vertices with vertices 3–4 of the submitted line and [study](../../src/city/survey-fortifications.js). The submitted pair (−571.1, 177.6), (−685.4, 188.7) copies the later gate and road ties to rounding. The [western hills notes](../WESTERN_HILLS.md) explicitly use both to constrain the pass. This matters because the task forbids anchoring the fifth-century model to cross-wall gates. The site may still lie within the earlier route.

**Sensitivity test.** Omit vertex 3, join (−482, 155) to (−685.4, 188.7), then project the later gate pin onto that segment. Its distance is **7.72 m**. The coarse map’s independent projection of the same gate at (−601.57, 133.54) lies 40.72 m from this chord and 46.80 m from the submitted line. This test supports the valley search while leaving open a period-specific alignment. The chord is a diagnostic only.

**Retest for roads-survey.** Use the surviving road cut and a separate dated road or terrain control instead of the later gate to define the eastern reach. Record both gate checks as residuals. Show a period-specific rationale for retaining or revising the bend, with a source note and revised survey submission. Recheck the shared fork with 27 and 41, distinguish the alternative upper path and leave the western opening hypothetical. No reconstruction of the later portal in 406.

The 887.21 m survey proposal reaches a [hypothetical gate](../FORTIFICATION_SURVEY.md) with a 140 m search radius, 0.26 m from the research endpoint. [Binder items 29–31](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=173) distinguish the opening between the Long Walls from its neighbours. Neither the ordering nor the regional map fixes its coordinates. The [walking gate](../../src/city/athens_master_plan.js) at (−835, 310) lies **365.65 m** from the proposed study gate. Project the road and gate XIV references onto the walking `koile_road` trace to recover 25.31 and 40.01 m. Comparing the full submitted route with that trace plus the district approach gives offsets up to 343.11 m. Preserve the separate circuit review. The registration return requests no change to the walk or its owner.

## Kollytos

[Ficuciello §2.27 and fig. 14](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=104) supports a worn earth road roughly 4 m wide between the northern and southern forks. Keep the late tiled drain out of the 406 route. The early aqueduct provides local context. Avoid treating the proposed ancient street name as certain.

I checked [Kreuz fig. 3](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=5) against `compareKollytos()`. For the 1169 × 1588 sheet, subtract (623, 449), use 19/131 m per pixel and rotate by −atan2(28, 27). Translate to the [hall locality](https://topostext.org/place/380237SIob) at (−474.48, 0). The angle comes from the model, so this tests local spacing only. The [Amyneion](https://topostext.org/place/380237SAmy) check differs by 12.32 m. Its gazetteer and projected reference positions lie respectively 10.90 and 9.15 m from the proposed road, both east. Approximate page checks (582, 445), (590, 620), (594, 740) and (633, 802) lie within 9.73 m of that line. No later club building or precise frontage is implied.

The study joins 42 to 41 at (−525, −35) and follows the full 228.97 m corridor. The [district street](../../src/city/district-streets.js) `stenopos` agrees for the first five vertices. Its last point differs by **52.33 m** from the research fork. The research endpoint lies 47.75 m from the nearest point on the walking path, outside 42 m. The owner records this difference and the modes retain distinct junctions. This verdict does not locate the junction to within 42 m in the walk. Recheck the southern end on any revision to [road 27](SOUTH-SLOPE-LOCATE.md) or 38.

## Areopagus Street

[Ficuciello §2.28, figs. 15–16](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=107) places 42 east of the drain near 85 and 87. [Young pp. 147–149](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=13) distinguishes the inferred southern fork, the wheeled stretch and the stepped northern approach. I checked the indexed page excerpts for Young and inspected the reproduced plans in Ficuciello. Direct loading of Young’s entire PDF was unavailable. Leave the later Middle Stoa narrowing and bridge out of this registration.

The 287.44 m study and walking polylines coincide vertex for vertex. The first segment lies east of the [Great Drain](../../src/world/agora-drain.js). The closest approach to the modelled open axis is 5.51 m near (−389.72, −258.40). Its southern end limits the test. The model cannot establish the relation to the buried extension through the whole valley. The southwest Agora junction at (−388, −284) also starts South Road and Apollodorou. Keep the unresolved South Road grade separate.

## Reproduction

Use the [project frame](../../src/geo/enu.js) at 37.9715° N, 23.7267° E with east, up and south in metres. For planar distances use [nearest segment projections](ROAD-LOCATE.md#reproduction-and-limits) at 0.10 m intervals or finer, including endpoints. Use `roadTrace` for the walking Koile route and the first twelve vertices of `surveyRoads` Koile through the gate. Use the two portions of the study `areopagus_road` on either side of vertex 8. The routes to Koile and through Kollytos stay at least 395 and 259 m respectively from the named stream axes. The model terrain rises from 62.27 m at South Road to 84.43 m at the Pnyx fork and 93.53 m at the study junction. It falls to 56.00 m at the proposed western outlet. These are `heightAt` values after loading the modern terrain, with no ancient grade or LiDAR claim.

| Plan and scale | Fit | Independent checks |
| --- | --- | --- |
| [Hooton in Lalonde, fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=2), 3.11831 m/px vs 3.10078 bar, +3.093° | Four controls, 13.42 m RMS | Four withheld, 37.28 m RMS, 53.55 m maximum at gate XIV |
| [Shear fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3), 0.47310 m/px, −0.043° | Five controls, 2.10 m RMS | Five withheld, 5.53 m RMS, 8.92 m maximum |
| [Gadbery fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2), 0.47587 m/px, +0.042° | Five controls, 1.60 m RMS | Five withheld, 5.15 m RMS, 8.25 m maximum |

The [Agora registration](../../tools/map-registration.mjs) shares control sources between the two restorations. Check approximate Shear page points (393, 843), (385, 885), (372, 922) and (361, 944) in its pixel frame. They fall within 5.44 m of line 42 near the northern junction. This local check cannot be extrapolated as a survey of the Pnyx fork.

Shared HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. SHA-256 prefixes for register, survey, study, walking plan, district streets, western registration, Agora registration and drain were `8e52659eb083`, `41f9ab1f94f3`, `bae1b804da8d`, `1f6f32320b78`, `da086c589e9d`, `5c46f0550296`, `c708d210d911` and `a5a056562170`. All 60 + 8 focused tests passed. No scene, construction or navigation approval.

```sh
node tools/western-hills.mjs
node tools/map-registration.mjs
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs test/southern-roads.test.mjs test/survey-corridors.test.mjs test/koile-load.test.mjs
node --test --test-concurrency=1 test/agora-drain.test.mjs test/agora-drain-approaches.test.mjs test/industrial-houses.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
