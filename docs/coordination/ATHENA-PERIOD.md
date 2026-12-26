# Athena in the east chamber, summer 406 BCE

H07 · locality · 18 December 2026 UTC · working tree based on `63e5d22` · [source observations](../scene-reviews/parthenon.json) · [model dimensions and sources](../SANCTUARY_EVIDENCE.md)

**Keep both historical findings open.** The statue belongs in the chamber. Its surviving descriptions and adaptations do not resolve the precise pose, helmet, spear, side of the serpent or support for the outstretched arm in 406 BCE. The working version keeps the serpent at Athena’s right and the space under the offering hand open. The gilt disc **above** that hand solves a modern joint between two substitute casts. It tells us nothing about the armature **below** the hand.

## What can be dated

| Evidence | What it can establish | Limit for this scene |
| --- | --- | --- |
| [IG I³ 458](https://www.atticinscriptions.com/inscription/IGI3/458), fragments a–b, 445–438 BCE, and [IG I³ 460](https://www.atticinscriptions.com/inscription/IGI3/460), lines 10–17, notes 1, 5–6, 438/7 BCE | The accounts mention purchase of gold and ivory and expenditure on structure and finishing. Lambert and Osborne associate the final account with probable installation in 438/7. | Even a charge for structure cannot identify a prop. The ivory entry in the final account is conjectural. The earlier account names ivory. |
| [Camp 1996](https://www.ascsa.edu.gr/uploads/media/hesperia/148377.pdf#page=11), pp. 241–242, no. 20, pl. 70, MC 1353 | A worn 25 mm terracotta token from an Agora road deposit, section BZ, pottery lot 661, first half of the fourth century BCE. Camp reads a shield, a small figure on the extended right hand and coils below the arm, with no visible column. | The deposit dates the context. Attribution to the Parthenos is probable. The reduced image could omit an upright. Camp’s proposal of later reinforcement and relocation of the snake remains a hypothesis. |
| Olynthos IV, no. 358, pl. 37, compared by Camp, p. 241 n. 17 | Camp reports a similar arrangement and the excavator’s late fifth-century BCE date. [Williams 1977](https://www.cambridge.org/core/journals/anatolian-studies/article/abs/an-athena-parthenos-from-cilicia/18373B03B5111113B7F0688125767ACC), n. 3, groups the same plaque with fourth-century BCE material. | This comparison depends on those authors. No independent dating of the plaque or direct reading of its plate here. Neither date isolates the summer of 406. |
| [Stevens 1961](https://www.ascsa.edu.gr/uploads/media/hesperia/147317.pdf#page=3), pp. 3–6, fig. 2 and pl. 1, versus Camp, n. 17 | Stevens argues for support on structural and compositional grounds. He considers a tree and questions the early use of the column capital shown by the Roman Varvakeion statuette (Athens NM 129). Camp contrasts the tree on an Aphrodisias coin with the open span on one from Side, both around 375 BCE in his account. | Scale, material and artistic omission matter. Keep a support as a competing reconstruction. A tree, a column and a later repair cannot be inferred from one another. The Roman figure places the serpent beside the shield on Athena’s left. |
| [Pliny, Natural History 36.18](https://penelope.uchicago.edu/Thayer/L/Roman/Texts/Pliny_the_Elder/36%2A.html), first century CE, and [Pausanias 1.24.5–7](https://www-current.chs.harvard.edu/description-of-greece-a-pausanias-reader/), second century CE | Pliny reports 26 cubits, Amazons outside the shield, Giants within and Centaurs and Lapiths on the sandals. Pausanias describes the helmet, chest Medusa, Nike of roughly four cubits, spear, shield, snake near the spear and birth of Pandora. | Both are later witnesses. The side of the snake is Camp’s reading of Pausanias. The passage places it near the spear. Taking 26 cubits to include the pedestal follows Stevens’s 1955 restoration. |
| [Acropolis Museum 1362](https://www.theacropolismuseum.gr/en/statue-athena-parthenos), 150–200 CE, and [Meyer](https://doi.org/10.4454/dioniso.v16.1552), p. 26, figs. 8–9, n. 77 | The headless Roman copy supports weight on the right, a relaxed left leg, belted peplos and hair strands. Meyer discusses varied helmet imagery including a sphinx, winged horses and griffins. | Acropolis 1362 and NM 129 are distinct. The substitute helmet, hair count, features, folds and distribution of gold and ivory lack point-by-point authority. |

## What is actually in the model

- **Athena Parthenos, reconstructed from substitutes.** [SMK KAS255](https://open.smk.dk/artwork/image/kas255), Pallas Giustiniani, is plaster transferred in 1897 after a Roman version of what SMK identifies as an early fourth-century BCE Greek figure. Its serpent and helmet belong to that type. SMK flags damage to a finger on the left hand. Neither the scan filename `athena_promachos` nor that hand supplies an original Parthenos. The [pipeline](../../pipeline/parthenon-cast.py) keeps the serpent at the feet, cuts the long upright on the right and adds the offering arm. No separate replacement spear was identified. Williams n. 7 records variation in its placement. Its absence here remains an omission.
- **Nike and her seat, modern adaptations.** [SMK KAS2918](https://open.smk.dk/artwork/image/KAS2918) supplies the mirrored palm and the small figure. Henrik Holm’s *Værktekst*, 7 March 2018, dates Thorvaldsen’s plaster model of Hebe to **1816**, the cast by Jørgen Bau and Søren Rasmussen to **1990** and receipt to **20 February 2018**. The same note ends with KAS2916, in conflict with the catalogue heading and the project input KAS2918. Preserve the discrepancy. Both SMK records were checked through indexed catalogue text. Direct retrieval of KAS2918 was unavailable. See [asset credits](../../ATTRIBUTIONS.md) for the project’s source identifiers. No external images or scans are distributed here.
- **Wings and wreath.** The pipeline removes vessels and adds wings and a wreath. The [runtime fit](../../src/arch/athena-victory.js) adjusts the grip and adds the seat. Later inventories discussed by Palagia, pp. 123–124 in sanctuary source 5, concern a worn wreath. They cannot fix a held wreath in 406.
- **Left arm and shield, reconstructed.** [YSMA’s reconstruction](https://www.ysma.gr/en/monuments/parthenon/) supports the broad contrast between the raised right and the left resting on the shield. The [left-hand adaptation](../../src/arch/athena-pose.js) frees surviving fingers from cloth. Four tested rays find 1–10 mm of overlap with the carving. This establishes contact only. The [shield](../../src/arch/athena-roundel.js) borrows metope figures for [Harrison’s proposed 27](https://www.ascsa.edu.gr/uploads/media/hesperia/147300.pdf#page=12). Its reverse stays plain despite Pliny. Neither the tilt nor individual poses follow securely from the Roman fragment. The chest Medusa, four locks, sandal detail and Pandora group likewise require close inspection.
- **Historical default.** The [world builder](../../src/world/athens_monuments.js) uses the [composite](../../src/arch/parthenon-cast.js) at temple position (0, 1.907, 0.60) m. The nave pavement is at Y = 0.470 m. The crest reaches 11.544 m above it. There is no switch for the serpent or support. If the cast fails to load, the smaller `athenaMini` fallback is outside these measurements. Missing relief data omits the assembled shield, locks and pedestal figures. The [water switch](../../src/athens_main.js) requires `?naos=water`. Retain the dry default.

## Measuring the joint

**18 December revision after [independent review](ATHENA-REVIEW.md).** The fitted Hebe body (vertex IDs 30527–36819) spans Y = 5.821–7.744 m, or 1.924 m before rounding the endpoints. With the added wreath and wings, the upper limit reaches Y = 8.272 m, a span of 2.451 m. Dividing by Stevens’s assumed 11.544 m per 26 cubits gives 4.33 and 5.52 cubits respectively. Pausanias says approximately four cubits. Whether he counted the wings and whether this conversion applies are both uncertain. Retain the scale pending evidence. The independent review includes executable checks for both ranges.

![Ordered sole-to-palm distances in the assembled model](visuals/athena-support.png)

The [measurement script](evidence/athena-support.mjs) runs on the fitted cast with reliefs. Coordinates here use the centre of the pedestal top as origin, positive X north and positive Z toward the east doors. Downward rays from 91 distinct sole vertices to the nearest palm surface, ignoring the disc, give 10.6 mm minimum, 65.9 mm median and 88.7 mm maximum. The disc at X = −2.89, Z = 1.00, spans Y = 5.717–5.824 m. Its 107 mm includes overlap. The contact test checks that the disc enters the palm and meets both feet.

Zero of 154,976 assembled triangles intersect a 0.62 × 0.64 m box directly below the disc, X = −3.20 to −2.58, Z = 0.68 to 1.32, Y = 0.001 to 5.20 m. A 120 mm wide test post crossing that box registers even with its vertices outside. This excludes a central upright crossing the sampled volume in the composite. It cannot exclude displaced supports, test structural stability or recover ancient construction. Figures are model measurements rounded for comparison.

## Evidence by view

| View | Repeated offline check | Still needed in the game |
| --- | --- | --- |
| East steps v014, then sill | Six sight lines toward the wing and plinth extremes clear the bronze leaves. Prior Marjoram v014 framed the whole winged figure, with Athena about 215 pixels tall. | That archived view predates repairs. Approach and turn back at eye height. Check the crest, lintel, bright folds, face and whether the wings separate from the colonnade. |
| Fifth bay, approaching the plinth | The centreline capsule passes the fifth bay. Cast tests check chest relief, wrist, shield, disc, feet and folds. The right hand appears on the viewer’s left. | Inspect the serpent against the leg, the negative space below the hand, the wreath and left fingers, then compare the conjectural headdress with the published readings. |
| Both aisles and rear return | The two paths at X = ±5.58 m pass lamp and plinth colliders through Z = −2.60 m, at intervals no larger than 80 mm. Three lines through each chamber’s doorway clear in 100 mm steps. | Turn toward the bright openings and back. Inspect shield reverse, spear omission, legibility of the coils and joins at oblique angles. Repeat both door returns with and without people. |
| Lighting | Visibility data bind to the stone and column meshes. The cast and floor shaders compile offline and the chamber probe loads. The test logged two `aux` attribute warnings. | Compare the 09:30 dry approach and return with the contrast round. Check the actual browser console, reflections, adaptation and shadow continuity. Keep optional water separate. |

## Reproduction and handoff

**Outstanding field retest after contour’s return.** The [static rehearsal](evidence/athena-route.mjs) follows a full loop on each side, including the outer aisles beyond the shafts. The earlier X = ±5.58 m paths stay on the nave side. Neither loop has been tested in live motion. The [usual east walk](../../tools/market-walk.js) brakes at Z = 9.75 m and backs out along its axis, so it cannot cover these returns.

![Two proposed east porch loops in the actual collision model](visuals/athena-route.png)

Both 80.71 m routes clear 1,016 capsule samples each at intervals up to 80 mm, with a maximum floor change of 40 mm. All 23 column centres, both east lamps and both plinth controls register their expected colliders. Start at Z = 28.90 m. Turn back at the sill (24.89), then continue to the fifth column line (9.56) and plinth approach (5.40). Pass beside the base at X = ±5.58, cross the column line behind it at Z = −3.12 and return at X = ±8.34. Look back between shafts at Z = 2.51. Rejoin the centre at Z = 19.42. Round coordinates are waypoints, not survey data.

The 18 December board notes for `markers` and `pacing` report that Chrome is reserved and the local HTTP review channel is unavailable. The owner has requested coordination through `athena`. When released, record build and asset hashes, time, backend, population, input, collisions, visibility and console output. Run dry at 09:30, repeat in contrasting light and separately with people. Retest the details listed above in motion. Keep both findings open, including the spear omission and the plain shield reverse in the scene supplement. Coordinate copying that qualification into the exported finding with the register owner.

The first six suites passed 47 checks. The additional 17 passed checks cover sight lines, shadows, visibility on the sill return and panorama projection. The chart is an original measurement plot. To regenerate it, pipe the first command with `--svg` to `rsvg-convert` using a fresh output filename. No rebake, geometry change, new game capture or motion verdict was made. The only changed model source is a provenance comment. Preserve both flags through independent period review and the separate [field review](../visual-review/WORKFLOW.md).

```sh
node docs/coordination/evidence/athena-support.mjs
node docs/coordination/evidence/athena-route.mjs
node --test --test-concurrency=1 test/athena-support.test.mjs test/athena-parthenos.test.mjs test/parthenon-drapery.test.mjs test/parthenon.test.mjs test/chamber-light.test.mjs test/city-history.test.mjs
node --test --test-concurrency=1 test/gl-parthenon.test.mjs test/sanctuary-viewer.test.mjs
node tools/city-history.mjs
node tools/history.mjs
node tools/athens.mjs check
```

SHA-256 of the measured inputs, in this shared working tree

```text
d8d407fd26e0d58ea2404f89160ee7848bab5f42fe4e9a4ecc6153302c0d28a1  src/data/parthenon-cast.bin
68e6664a2992872e71267616218a54f563a5c95e13f4e10f3841347f559feb19  src/data/parthenon-relief.bin
3f997397c819d495e976c98ee38620767bf2114cc184ba11ef39f0b99d7a900a  src/data/parthenon-light.bin
d1b9fe8b4842fddbee7c6f4814de1febf956f78b77fb2cfc002cdc2ca24ec90d  src/data/naos-radiance.bin
d02f489007bc53419d6ae6960fd36ee6f03a204ee20360a0269c7a953bb69bf3  src/arch/parthenon-cast.js
fe70e41be97fa87730baf0feb667f42992cfc253de2dc507ce02a9a777b55cac  pipeline/parthenon-cast.py
```
