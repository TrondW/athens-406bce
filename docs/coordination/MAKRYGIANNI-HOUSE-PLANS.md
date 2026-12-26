# The houses at the museum excavation

18 December 2026 UTC · east, register handle `east-survey` · `east-theta/plan`, `east-kappa/plan`, `east-under-a/plan` · for independent construction review

These studies belong to the [excavation register](../../data/archaeology/east.json). The [independent locality review](MAKRYGIANNI-HOUSE-REVIEW.md) accepts the museum site only. The three entries share one visitor point at (160, 337) metres east and south in the model. The 115 m and 110 m search radii cannot position a foundation or doorway. **Keep all three construction stages on hold.** A visit to this point cannot establish a threshold, terrain grade or street connection.

## Θ · relationships near the southern trench

![Room relationships and limits near the southern trench](visuals/museum-theta-relationships.png)

The [Acropolis Museum](https://www.theacropolismuseum.gr/en/buildings/house-th) dates the foundation to the final twenty years of the fifth century BCE. The [2004 field summary, figs. 1–2](https://chronique.efa.gr/?id=2116&r=report) locates the house by the junction of Roads I and II. Occupation in summer 406 is possible. In the southern approach a disturbed grave from the last quarter of the fifth century may predate the domestic use. The site could still have been under construction.

The sketch uses the room numbers on the excavator's early Hellenistic restoration in [Eleftheratou, AD 60 B1, pp. 41–42, figs. 1–3](https://www.aegeussociety.org/wp-content/uploads/2022/04/AD_060_B_1_2005.pdf#page=59). Compare the [2005 field summary and plan](https://chronique.efa.gr/?id=4021&r=report). Solid strokes at 1082 and 1136 represent foundation evidence. The other solid links indicate relative room relationships. No line length, wall thickness, angle, area or northing is measurable from the sketch.

| Element | Surviving evidence or observation | Restoration limits for 406 |
| --- | --- | --- |
| 7 and 8 | The dining room and its vestibule are north of room 10. The dining surface contains marble and pebble panels and a raised strip for couches. | Retain adjacency. The pavement attribution spans the fifth and fourth centuries. The exact threshold, entry offset and couch count remain open. |
| 9 | The elongated space lies west of 10. The disturbed tile grave has a surviving length of 0.70 m and maximum width 0.33 m. | A path north from a street to the south is plausible. The proposed road label, actual gate and travel through the court remain hypotheses. Keep the grave below the walking surface and its contents outside the domestic inventory. |
| 10 | Dressed limestone foundations in polygonal joints. Wall 1082 is on the north and 1136 on the west. | The eastern line projects 985. The southern closure lies outside excavation. The approximately 4 × 5 m room in the field report belongs to the sixth century CE. Do not apply that dimension here. |
| Court | A small internal court relates the room groups. | The later installation with three basins, terracotta feed and waste channel to Road II belongs to the first half of the third century BCE. It supplies no drain gradient or floor level for 406. |
| Fabric | The southern foundations establish stone selection and jointing locally. | The superstructure, mortar, upper storey, wall finish and roof at the target date remain unverified. Later brick bands, mortar, the star pavement in 10 and Roman alterations are excluded. |

The east–west Road I width of 3.5–4.5 m and north–south Road II width of roughly 4 m come from the multi-phase excavation [AGO 8637, fig. 20](https://chronique.efa.gr/?id=8637&r=report). The early report begins Road I in the fourth century. The later 2004 report identifies a late fifth-century section. That improves the possibility of an earlier alignment. It supplies no independent early width, slope or curb height for either frontage.

## Κ · western fragments and an offering

![House Kappa, wall context and vessel dimensions](visuals/museum-kappa-deposit.png)

The [2004 western investigation](https://chronique.efa.gr/?id=2116&r=report) locates fragments west of Road II and north of House Μ, below later strata. This locates the fragment group relative to the street. Facing direction, entrance point, wall lengths, joint pattern, floor height, service drainage and enclosure remain undetermined. No primary edge can yet be prolonged to make a room. The small vertical arrow is north.

The foundation assemblage NMA 17 around 425 BCE supports a domestic episode. The two drawings share an object scale only. The oil flask NMA 1715 is 87 mm high with a mouth 27 mm across. The miniature pots NMA 409 and 401 have listed heights of 63 mm and rim diameters of 50 mm. The inferred profiles use dashed lines. Preserve the objects together in their buried context. See Eleftheratou (ed.), *Το Μουσείο και η Ανασκαφή* (2006), fig. 4, pp. 52–55, entries 119 and 123, linked from the [Κ reference entry](../Reconstruction.html#east-kappa).

## Under Α · a section, with no room footprint

Use [AGO 1705, fig. 2](https://chronique.efa.gr/?id=1705&r=report) to follow the relative sequence in the trench below the eastern part of House Α. Each row represents a layer or structure. There are no defensible vertical distances here.

| Relative sequence | Interpretation and exclusion |
| --- | --- |
| Upper | Roman House Α, room 9. The later room number is a locator only. The room 12 tiled floor and drains belong elsewhere. |
| Intermediate | Marble waste from a workshop of the second to first centuries BCE. Do not use these chips to reconstruct the foundation fill below. |
| Lower | Walls of the late fifth century BCE. Function unresolved. Neither a Roman peristyle nor a closed domestic plan follows from them. |

Separate these walls from the large polygonal limestone blocks beneath the later complex near Building Ε. The same report describes that find in a different sector. No material transfer, entry route, slope, drain or wall height is justified for the lower Α group without a find-specific section.

## Next controls

Find a common surveyed benchmark, trench grid, wall-corner coordinates, first-phase floor and foundation levels and the publication's scale and north for each context. Trace only dated portions and compare them with the registered roads before checking possible thresholds. Require a section through any drain connection. Retain uncertainty on the date of the floor in Θ and the function below Α even after spatial registration.

The atlas uses the [same original diagrams](../../tools/reconstruction-museum.mjs). Compare the [survey records](../../data/survey/east.json) and run the following checks. No native assignment, historical export or scene mesh changes are needed for this evidence.

```sh
node tools/reconstruct.mjs check
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
```
