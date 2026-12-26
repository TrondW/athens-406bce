# House Θ  •  Two plans give different answers at the south approach

19 December 2026 Pacific · topography / theta25 · east-theta/build · isolated drawing study

![House Θ comparison in drawing coordinates](visuals/theta25.png)

**Keep the southern street link and residential occupation open questions.** On a diagram of the early Hellenistic restoration, three trial centre lines connect courtyard to 8 and 7, south through 9, and 8 to 10. On the composite state drawing the latter two cross wall traces. Their contradictory results show why a single extruded plan would mislead. Neither crossing proves an ancient obstruction or a doorway.

## What fits

[Mesh module](evidence/theta25.mjs) and [tests](evidence/theta25.test.mjs) compare two hidden, detached Three.js groups. The state group represents five selected traces at 985, the 1082 line and 1136. Segment 1082a is the adjacent western trace beside the entrance label, without an independent wall attribution. The other group samples ten solid diagram segments. Dashed returns, a southern closure, walls of unknown height, portable finds and surface details are excluded. Each box has one drawing unit of thickness vertically for ray tests only. The illustrated wall widths and centre lines are approximate manual readings.

The [published state drawing](https://chronique.efa.gr/action.php?r=SHOW_IMAGE&id_figure=5616&width=1000&height=1000&watermark=1) is 487 × 657 px. Fit three corners of the surviving mosaic panel and one wall corner to the [restoration](https://chronique.efa.gr/action.php?r=SHOW_IMAGE&id_figure=5617&width=1000&height=1000&watermark=1), 487 × 448 px. Use an orientation-preserving similarity with coordinates right and down from the top left. Scale 0.50292, clockwise rotation 0.471°, maximum control residual 1.26 px. Withheld eastern wall junction and southern cross-wall endpoint differ by 4.63 and 2.66 px. Both sheets come from the same excavation. These residuals measure drawing agreement alone. At the 7/8 divider the drawn opening spans 33 px. Neither a metric width nor a 406 threshold can be derived here.

Every trial vertex falls south of Road I and east of II in the restoration drawing. The [museum study](../../tools/reconstruction-museum.mjs) also treats the court and suite as relative. [Existing holds](evidence/holds25.json) remain. The [survey](../../data/survey/east.json) repeats (160,337) for house, I and II, with area uncertainties of 115, 125 and 120 m. The visitor point cannot fix a parcel, a street intersection or a grade.

## Evidence and limits

- S. Eleftheratou, *Archaiologikon Deltion* 56–59 (2001–04), Chronika, pp. 147–152, [AGO 2116, R. Pitt, figs. 1–2](https://chronique.efa.gr/?id=2116&r=report). Southwest museum site at I × II, andron mosaic. The multi-phase junction on fig. 1 is a context check only. Exclude Hellenistic washing tanks, cistern connection and drain to II, Roman extension and late brickwork.
- S. Eleftheratou, *Archaiologikon Deltion* 60 (2005), B1, pp. 41–45, especially 41–42, via [AGO 4021, R. Pitt, figs. 1–3](https://chronique.efa.gr/?id=4021&r=report). The plan labels the second drawing early Hellenistic. Rooms 9 and 10 lie south of 7 and 8, with polygonal limestone substructure. The southern boundary extends beyond excavation. The passage burial of the last quarter of the fifth century may precede residential use. The reported roughly 4 × 5 m room belongs to the sixth century CE.
- [Acropolis Museum, House Θ](https://www.theacropolismuseum.gr/en/buildings/house-th). Foundation in the final twenty years of the fifth century BCE allows an unfinished site in summer 406. No later plan, mosaic finish or household use is certified for that summer.

## Reproduction and next check

Run `node --test docs/coordination/evidence/theta25.test.mjs test/eastern-studies.test.mjs` from the root. Nine checks passed. Source image hashes, picks and probe paths are in the module. Compare both meshes with the published plates before changing a wall interpretation. Seek a phased foundation plan and surveyed street controls, then test occupied and unfinished variants separately. No live scene, terrain, controller, planting, light or Chrome changes. D09 walk, frame budgets and independent review remain open.
