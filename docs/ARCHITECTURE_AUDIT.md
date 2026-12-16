# Athens in summer 406 BCE

This audit covers selected structures on the Acropolis and in the Agora, plus named monuments on the south slope and in the Kerameikos. It compares the default city with excavation reports and published reconstructions. Coordinates in `src/data/monuments_406bce.js` locate a site. They do not establish which phase of the building stood there.

**Documented** means surviving fabric, measurements or a dated description support a feature. **Reconstructed** means an identified scholarly interpretation fills a gap. **Interpretive** marks choices made for this scene. A corrected feature can still contain interpretive details. No scene earns historical approval solely by passing its geometry tests.

[Browse the illustrated record](http://localhost:8080/out/city-review/Architecture-latest.html) · [Compare the two column orders](http://localhost:8080/out/parthenon/Parthenon.html#bases)

## Acropolis

### Parthenon

The [Acropolis Restoration Service](https://www.ysma.gr/en/monuments/parthenon/) and its [sculpture guide, p. 8](https://www.ysma.gr/wp-content/uploads/2018/07/ParthenonSculpture_ENG.pdf#page=8) distinguish the two separate chambers. The eastern U was short by two supports per storey in the game. The corrected model in `src/arch/parthenon.js` uses the following count.

| Location | Count | Basis |
| --- | ---: | --- |
| Doric peristyle | 46 | Eight by seventeen, counting each corner once |
| Doric porches | 12 | Six at either end |
| East chamber | 46 | Ten on either side and three more across the return, on each of two levels |
| West chamber | 4 | Four Ionic columns |
| **Total** | **108** | Matches the independent YSMA total |

The [Perseus plan record](https://perseus-aa.github.io/items/aa_62.html) reports competing reconstructions at the two corners of the return. The game follows Travlos in using columns there. The alternative has piers. The low stone bearing surface under the eastern Doric shafts and the molded western Ionic bases respect the [difference in orders](https://resources.metmuseum.org/resources/metpublications/pdf/Greek_Art_From_Prehistoric_to_Classical.pdf#page=42). Four bearing slabs are reported in the [historical survey of Athens](https://en.wikisource.org/wiki/Dictionary_of_Greek_and_Roman_Geography/Athe%27nae_3.). The model's 40 mm aisle rise and 16 mm western slab reveal, joints and base profiles remain interpretive. The treasury contents, lighting and access routes also require that qualification.

The [sanctuary study](SANCTUARY_EVIDENCE.md) records two readings of the pedestal footprint and the range of dates for a possible basin. The model uses the 8.065 × 4.10 m footprint and the proposed 1.437 m height. A 10.107 m composite figure stands above it. The winged Victory and the Pandora group convey subjects described by ancient writers. Their poses and the materials of the relief remain uncertain. The dry pavement reflects the limits of the dating evidence.

#### Roof and terrace review

- **Corrected roof silhouette.** The west approach in `63e5d22` showed repeated gilded palmettes on the gable. The [Restoration Service](https://www.ysma.gr/en/monuments/parthenon/) places winged Victories at the four corners. Each apex now carries a marble palmette over three metres tall, following the [Acropolis Museum reconstruction](https://www.theacropolismuseum.gr/en/parthenon-fragment-akroterion). The figures’ poses, dimensions, plinths and surface finishes are interpretive.
- **Corrected terraces.** The turned double-vase railings in the foreground of view `v010` have [Renaissance parallels](https://www.classicist.org/articles/classical-comments-balusters/) and lack evidence here for 406 BCE. All six runs now require `?fantasy=1`. The separate relief parapet at the Athena Nike bastion remains, supported by a [surviving corner slab dated around 410 BCE](https://www.theacropolismuseum.gr/en/athena-nike-temple-parapet-south-west-corner-slab-athena-and-nike).
- **Corrected long eaves.** The [museum catalogue](https://www.theacropolismuseum.gr/en/parthenon-antefix) records 130 freestanding marble antefixes. Each side now has 65, with thirteen petals and paired scrolls based on object 3392. Following [A. K. Orlandos, pp. 260–266](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_hesperia_supplements/HS8.pdf#page=326), 32 sit on wide cover tiles and 33 alternate between pairs of shorter covers. The 68.425 m span between the outer cover axes gives approximately 1.037 m between ornaments. The carved profiles and bedding are interpretive.
- **Corrected corner bases.** Orlandos also reports four palmettes carved in relief on the corner bases, three surviving in place at the time of his survey. The reconstruction places these four on the outer cover axes facing the long sides, following [Penrose’s corner drawing reproduced by Stevens, fig. 45](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_hesperia_supplements/HS3.pdf#page=63). The [museum’s northeast lion head](https://www.theacropolismuseum.gr/en/node/23901) establishes a decorative lion at each corner. The model now has four solid lions in place of 66 generic spouts. The relief depths, precise block shapes, southeast restoration and lion profiles are interpretive.
#### Carved panels

The [Acropolis Museum catalogue](https://www.theacropolismuseum.gr/en/sculptural-decoration/metopes) distinguishes four narratives. The game and Blender use the same 92 placements. Each side reads from the viewer’s left. The casts are reused pose studies, including later works, and the madder backgrounds, colours, poses and precise overlaps are interpretive. The lost scenes have no secure panel-by-panel reconstruction.

| Side | Evidence used for the grouping | Interpretation in the model |
| --- | --- | --- |
| East | [Gods and Giants](https://www.theacropolismuseum.gr/en/parthenon-east-metope-5) with triples at 4 and 11 and chariots at 5, 7, 10 and 14. See the [metal attachments on 10](https://www.theacropolismuseum.gr/en/parthenon-east-metope-10) and [four horses of Helios on 14](https://www.theacropolismuseum.gr/en/parthenon-east-metope-14). | Bronze wheels and reins, two horses at 5, 7 and 10, four at 14. The attributes and seascape on 14 need further work. |
| West | The [first rider](https://www.theacropolismuseum.gr/en/parthenon-west-metope-1) and [alternation between mounted Amazons and pairs on foot](https://www.theacropolismuseum.gr/en/parthenon-west-metope-14). | Seven riders alternate with pairs on foot. A reclining cast represents the fallen figures. |
| South | The catalogue for [south 1](https://www.theacropolismuseum.gr/en/node/23950) mentions nine different central subjects but prints a range that covers eight. The [individual record for 21](https://www.theacropolismuseum.gr/en/parthenon-south-metope-21) also describes a central scene. | The model sets aside 13–21 as a provisional group. The other panels pair centaurs with figures from the feast. |
| North | [Athena’s arrival](https://www.theacropolismuseum.gr/en/parthenon-north-metope-1), the fall of Troy and [Selene’s departure on 29](https://www.theacropolismuseum.gr/en/parthenon-north-metope-29), followed by the gods. | The intervening pairings are speculative. Eighteen panels are lost. |

The continuous Panathenaic procession around the cella and porches still needs its own reliefs.

### Erechtheion and approach

- **Corrected west front.** The game repeated three windows belonging to a later Roman repair. [Ione Mylonas Shear, p. 414](https://www.ascsa.edu.gr/uploads/media/hesperia/147361.pdf#page=40) describes lower half-columns rising about two metres against the parapet, with fully round shafts above. [Perseus aa_44](https://perseus-aa.github.io/items/aa_44.html) records open grilles and four Ionic columns, 5.61 m high and 0.62 m in diameter at 1.97 m centres. The five spaces in `src/arch/erechtheion.js` admit light between actual bars. Their pattern, bronze finish, bearing profiles and 2.8 m chamber setback are interpretive. The west interior and its lower floor remain incomplete.
- **Corrected Brauroneion.** The wing fronts now read as north-facing doorways. Two engaged columns face the sanctuary on each wing. See the [published plan summary](https://perseus-aa.github.io/items/aa_75.html).
- **Disputed Chalkotheke.** The default omits the hall following [La Follette's re-examination](https://www.ascsa.edu.gr/uploads/media/hesperia/147731.pdf). The earlier dating is available with `?chalkotheke=early`. The date of a dedication does not by itself date its later storage building.
- **Order check only.** The two Doric fronts and twin inner Ionic rows of the [Propylaia](https://acropolisrestoration.ysma.gr/wp-content/uploads/2025/05/08_PROPYLAIA_EN.pdf) and the four Ionic columns at each end of [Athena Nike](https://www.ysma.gr/wp-content/uploads/2018/07/EN_LETS_GO_TO_THE_ACROPOLIS-EKPAID.pdf#page=13) agree at the level of the order and count. The gates, approach, parapet narratives and roof finishes still need detail review.

## Agora

The previous shared stoa generator assigned the front rows by building width and omitted interior supports. `src/arch/agora-stoa.js` now supplies the measured rhythm or an explicit reconstruction to both `buildClassicalStoa` and `AthensCollisionWorld`.

| Building | Correction | Evidence and uncertainty |
| --- | --- | --- |
| Stoa Basileios | Eight exterior and four interior Doric columns with sixteen flutes. The lower diameters are 0.58 and 0.42 m, with centres 1.9205 and 3.20 m apart. | [Shear, 1971, pp. 243–245 and following discussion](https://www.ascsa.edu.gr/uploads/media/hesperia/147527.pdf#page=3). Four reused foundations belong to the fifth-century repair. Two interior tiers are a proposal. The bearing stones and intervening support details are interpretive. |
| Stoa of Zeus Eleutherios | Two six-column wings, courtyard returns, twenty-four-fluted outer Dorics and seven smooth inner Ionics. The fourth-century Euphranor paintings and the rear portal are absent. | [Thompson, pp. 24–36, 72 and 103](https://www.ascsa.edu.gr/uploads/media/hesperia/146486.pdf#page=31), [plan](https://perseus-aa.github.io/items/aa_77.html). The central three-metope arrangement and contracted corners follow a restoration. The Mantineia painting could only follow the battle of 362 BCE. |
| Stoa Poikile | Painted panels retained here. A smooth 0.59 m inner shaft rises on a marble cylinder 0.79 m across and 0.18 m high over a square limestone block. | [Western excavation](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf) and [ASCSA eastern excavation](https://www.ascsa.edu.gr/news/newsDetails/agora-2008-season). Nineteen outer and nine inner positions fit the game's 40 m frontage. Total length, panel arrangement and the exposed height of the limestone block are provisional. |

### Tholos

The east entrance to the round dining hall had a projecting porch in the model, and it faced north. The [architectural history of the building](https://www.athens-agora.gr/project/index.php?lang_id=en&pid=14&view=ktirio) dates the propylon to the Augustan age. The 406 BCE view now has an east door at the circular steps and a low kitchen on the north, following the [Perseus plan](https://perseus-aa.github.io/items/aa_85.html). The width of the entrance is a proposed reconstruction. The annex outline, the roof and the high window placement are interpretive.

## Later monuments removed from the standard city

`src/world/athens_sculptures.js` retains the later monuments in the existing `?fantasy=1` comparison. Their named pedestals and inscriptions disappear with them. Anonymous sculptural stand-ins elsewhere can still reuse later casts.

- The [Sophocles theatre portrait](https://wilcoxcollection.ku.edu/s/wilcox/item/14659) belongs to the fourth century. The playwright's lifetime does not date the monument.
- The [Apollo Lykeios type](https://www.metmuseum.org/art/collection/search/247002) belongs to the mid-fourth century. The cult itself is a separate question.
- Three repeated bull monuments in the Kerameikos borrowed the name of [Dionysios, around 345 BCE](https://pergamos.lib.uoa.gr/uoa/dl/object/2320619/file.pdf#page=63). The model keeps the family enclosures and removes the bull pedestals. Six generic standing-pair reliefs also lost an incorrect identification as [Hegeso and her attendant](https://smarthistory.org/grave-stele-of-hegeso/).

## Assembly and southern sanctuaries

- **Pnyx I.** The [phase summary](https://ime.gr/projects/bouleuterion/en/katopsis/athens_pnyx.html) and [excavation report](https://www.ascsa.edu.gr/uploads/media/hesperia/146476.pdf) place the audience on the natural north-facing slope. The default scene now leaves that slope open. The speaking terrace and retaining wall are schematic. The older marble pulpit, rows of stone seats, tripods and lettering are confined to the fantasy view.
- **Olympieion.** The [project chronology](https://academic.oup.com/edited-volume/61673/chapter-abstract/549687547) places 406 BCE well inside a break in construction. The default scene removes the active work yard, cranes and suspended stone. The incomplete courses, rough drums, height of the platform and approach steps are artistic choices.
- **Odeion of Pericles.** The [excavation discussion](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=117) and [south slope guide](https://www.ysma.gr/wp-content/uploads/2018/07/EN_PERIPATOS-EKPAID.pdf#page=7) provide a starting point for the great roof. The default reconstruction uses one south porch and a continuous pyramidal roof. The pitch and treatment of daylight are conjectural. The wraparound portico and lantern remain in the fantasy view.

### Southeast circuit

The original wall crossed the foundations of the Olympieion. [Fowden, p. 300](https://books.casematepublishing.com/Remembering_and_Forgetting.pdf#page=323) places the precinct at the edge of the circuit. [Theocharaki](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=41) records finds and gaps in the evidence. The model takes the wall east and then south of the platform. This keeps the temple inside the circuit, with open ground around the sanctuary. The bend and the positions, designs and names of the gates remain interpretive. All nine modeled gates use the same dimensions for the visible towers and the player collision checks.

## Remaining flags

| Scene | Evidence to resolve before historical approval |
| --- | --- |
| `council` | The Tholos is an exterior model. Its six interior supports and the junction with the kitchen need a plan before the hall is opened. |
| `stoas` | The Zeus roof follows Thompson’s proposed inclined ceiling and taller inner supports. Coffering and timber joints remain conjectural. Check the generic relief plaques, bench traces and step counts separately. |
| Southern Agora | South Stoa I has two colonnades and models the [fifteen dining rooms plus lateral anteroom](https://www.ascsa.edu.gr/archives/uploads/ASCSA_AR_86_1966-67.pdf#page=23) as the [sixteen spaces](https://perseus-aa.github.io/items/aa_71.html). The [Southeast Fountain House](https://www.ascsa.edu.gr/uploads/media/hesperia/146786.pdf#page=11) identification and nine bronze spouts remain uncertain. |
| Agora square | A fifth-century notice monument is plausible, but [the surviving Eponymous Heroes enclosure occupied a different site](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf#page=60). Treat the current placing and form as hypothetical. |
| `hephaistos` | The six-by-thirteen order and two columns in each porch are in place. The chamber opens without an interior order by default. The [older restoration](https://perseus-aa.github.io/items/aa_82.html) remains selectable. The bronze figures still need purpose-built sculpture. The later planting is excluded from the historical view. |

## Repeat at each location

1. Compare the default walking route, an oblique view and a close detail with a dated plan. Identify which physical phase each cited source describes. Record a source, observed mismatch and confidence for every proposed correction.
2. Check axes and counts, order and column feet, wall and roof sections, entrances, construction material, cult furniture and inscriptions. Distinguish possible reconstructions when the evidence conflicts.
3. Make the best-supported phase the default. Keep interpretation visible in the review. Update geometry, walking surfaces, collision, labels and occlusion together.
4. Run `node --test test/agora-stoa.test.mjs test/erechtheion.test.mjs test/parthenon.test.mjs` and the complete suite. Recapture affected locations at walking height in two lighting conditions. Check sight lines, contact, clearance and repeated decorative motifs.
5. Reopen any unresolved flag in the scene's historical review. Record what the evidence supports and what remains a visual approximation.
