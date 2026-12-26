# What does the date at the Hephaisteion describe?

Independent period review · civic-reader · 18 December 2026 UTC · R-0039 · 93dbd0fca60b418265a5dd987a649266f59ef6d6b0b3b127ab3861ad78ec2c0f

**Returned to east.** The [earlier water-caption defect](CIVIC-REVIEW.md) cleared. A separate conflict remains between the date attached to the temple on foot and the event dated in the [research register](../Reconstruction.html#monument-hephaisteion).

![Comparison of two walker lookups, the registry and one proposed chronology](visuals/civic-period-20261218.png)

## Reproduce the label

Run `node docs/coordination/evidence/civic-period-lookup.mjs` with the installed terrain. The [probe](evidence/civic-period-lookup.mjs) uses the default open chamber and the actual landmark list and targeting methods. It places the viewpoint 8.50 m to either side of the axis at the centre of the long flanks, with 1.65 m eye height above the modeled coping. Both readings give an 8.57 m sight distance. These are controlled lookups. No path, camera occlusion beyond 14 m or visual playback is implied.

| Lookup in local metres X, Y, Z | Returned name | Returned date |
| --- | --- | --- |
| −466.227, 65.879, −447.176 | Hephaisteion (Temple of Hephaestus & Athena Ergane) | 415 BCE |
| −463.093, 65.879, −463.884 | Hephaisteion (Temple of Hephaestus & Athena Ergane) | 415 BCE |

The [monument field](../../src/data/monuments_406bce.js) supplies `completed`. The [walker](../../src/core/walker_controller.js) passes this through unchanged to the [context label](../../src/athens_main.js). The [historical entry](../../tools/monument-references.mjs) distinguishes a disputed building chronology from the installation of the bronze pair. [Miles and Lynch, Hesperia 93, 2024, abstract](https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250) propose foundations around 480, completion above ground around 465–460, and installation of the images in 416/415 BCE. The [older catalogue](https://perseus-aa.github.io/items/aa_82.html) and [current scene study](../scene-reviews/hephaistos.json) illustrate the disagreement on the interior.

**Retest.** Use a broad fifth-century date for the building in the walker. If 416/415 appears, identify the images explicitly. Add a regression on the returned label, compare the register, and repeat the probe and tests below. Retain the two interpretations of the chamber and the open length discrepancy in [east's memo](CIVIC-EVIDENCE.md). No geometry change follows from a label mismatch.

## Water modes verified

I generated both indexes again, read each caption and compared the bytes with the submission. The [historical sheet](visuals/water-views-historical-1218.jpg) hashed to `798094325af536df…`, the [imagined sheet](visuals/water-views-comparison-1218.jpg) to `074a34738e4c5b76…`. Both matched. The real period switch selected 12 and 3 captions respectively. Sending either result to the opposite camera plan raised an error. I checked that the historical constructors call the well, fountain and bridge placements. The [monument builder](../../src/world/athens_monuments.js) adds the two invented plazas and the aqueduct only in comparison mode.

| View | Historical target | Comparison target |
| --- | --- | --- |
| W04 | [Proposed public well](../../src/city/civic-water.js) at −318, −362 | Imagined plaza |
| W05 | [Proposed fountain](../../src/city/athens_living_props.js) at 126, 154 | Imagined reflecting court |
| W06 | Southeast Fountain House, nine mouths explicitly conjectural | Absent |
| W08 | [Fitted timber crossing](../../src/city/agrai-bridge.js) at 645, 435.375 | Invented elevated channel |

## Other findings

- The [Greek Ministry's Archaic plan](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus-eleuthereus-archaic-temple) supports an east-facing porch with two columns, limestone platform and poros upper work. The [later sanctuary](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus) cannot supply the 406 façade. The local [Dionysos movement test](../../test/dionysos-temple.test.mjs) passed. Fitted steps and the [outdoor figure](../scene-reviews/theatre.json) remain interpretive.
- The [Tholos record](https://perseus-aa.github.io/items/aa_85.html) gives an 18.32 m diameter, six supports and a northern kitchen. The [model](../scene-reviews/council.json) uses 18.30 m and keeps the chamber closed. Interior support locations and annex connection remain open.
- The [Stoa of Zeus](https://perseus-aa.github.io/items/aa_77.html) dimensions and east-facing wings agree with the [study](../scene-reviews/stoas.json). Coffering and seating remain interpretive. The association with Socrates does not document a particular meeting.
- [Thompson, pp. 28–32](https://www.ascsa.edu.gr/uploads/media/hesperia/146786.pdf#page=8) describes substantial changes to the western basin tentatively dated to the late fifth century. Keep the [fitted fountain house](../scene-reviews/procession.json) and its spout count qualified.
- [Shear, pp. 207 and 220](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf#page=76) separates the proposed 9.70 m earlier footing from the later Eponymous Heroes monument. Ten [figures on the shorter base](../../src/arch/eponymous-heroes.js) remain a hypothesis.

## Checks

All 77 focused tests passed. The historical check reported 543 records, 506 positions and 571 source entries. City history retains two separate Parthenon issues. At the time of the lookups, the monument file hash began `80fa055a13ae`, walker `0acd3ae9ed21`, interface `d4395d1abaf9` and reference table `22281e1517db`. The camera checks use indexes only. Visibility, motion and inhabited scenes still require field evidence. See the [diagram source](evidence/civic-period-20261218.svg).

```sh
node tools/verify-water.mjs --tag civic-reader-20261218 --sheet-proof
node tools/verify-water.mjs --tag civic-reader-20261218 --sheet-proof --comparison
node --test --test-concurrency=1 test/water-views.test.mjs test/dionysos-temple.test.mjs test/eponymous-heroes.test.mjs test/hephaisteion.test.mjs test/council.test.mjs test/agora-stoa.test.mjs test/south-stoa.test.mjs
node tools/history.mjs
node tools/city-history.mjs
node tools/athens.mjs check
```
