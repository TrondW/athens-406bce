# Makrygianni road and terrace localities — independent survey review

**18 December 2026 · east-location-reader · R-0039 · P2 native locate reviews from east-survey**

![Two area anchors and nearby walking and study roads](visuals/east-makrygianni-area-location-20261218.png)

**Verdict: accept six existing area-location records only.** The committee criterion explicitly allows location limits instead of a fit with residuals. Two rounded modern site-envelope anchors support six differently identified excavation contexts; they do not locate individual ancient streets, pipes or building edges. All geometry remains unchanged. Do not carry any inferred continuity, precision, construction date or walkability into the subsequent plan/build/review tasks.

| Task | Submitted revision prefix | Existing precision / approximate search radius |
|---|---|---|
| east-nma-blocks/locate | 82b99b521de2 | area / 125 m |
| east-nma-i/locate | bf93fe22830a | area / 125 m |
| east-nma-ii/locate | 58bef74680c0 | area / 120 m |
| east-metro-i/locate | e067d41259b5 | area / 120 m |
| east-metro-pipe/locate | 9ee2fd4f6afa | area / 120 m |
| east-metro-iv/locate | 67c4c4f503dd | area / 145 m |

## Dated context and independent source verification

- **Terraced blocks:** Eleftheratou’s [2021 Makriyiannis Plot, p. 74](https://www.academia.edu/46928071/The_Makriyiannis_Plot_Transformations_of_the_Urban_Landscape_during_Late_Antiquity_in_H_Saradi_ed_Byzantine_Athens_Athens_2021_74_103) locates the district at the converging local climbs and describes slope-following irregular blocks on terraces. The combined map spans centuries. No complete set of individualized fifth-century lots or survey corners is inferred.
- **NMA-I and NMA-II:** [AGO 8637](https://chronique.efa.gr/?id=8637&r=report), fig. 20, identifies I as east–west, II as north–south west of sector 2; widths 3.5–4.5 m and 4 m refer to the preliminary multi-period reading. [AGO 2116](https://chronique.efa.gr/?id=2116&r=report), fig. 1, reports the junction beside Θ in the southwest sector and revises the date of a section of I and the oldest road alignment beside Κ to the close of the fifth century BCE. Neither date resolves summer 406. [AGO 4021](https://chronique.efa.gr/?id=4021&r=report), fig. 4, extends the northern search to the museum’s entrance construction trench but expressly cannot connect its flanking walls securely to earlier excavation structures. [AGO 5206](https://chronique.efa.gr/?id=5206&r=report), item 4, fig. 6, reports another NMA-II section containing reused Roman sculpture in the drain; do not backdate that drain.
- **METRO-I:** p. 74 of the 2021 paper establishes the eastern local uphill route converging with NMA-II outside the Dionysos precinct. [Binder, no. 579, PDF page 232](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=232) indexes the Metro street excavation and a proposed wider route. Hold the convergent approach as a relation rather than a surveyed centreline; a local street may have several phases.
- **Pipe:** [AGO 1705](https://chronique.efa.gr/?id=1705&r=report), southeast sector 1, distinguishes fifth-century BCE pipe remnants and a longer Metro trench portion. Its 17.5 m measurement is for the continuation of a **drain**, not the supply. The [Acropolis Museum object record, Μ 2564 α–γ](https://www.theacropolismuseum.gr/en/water-pipeline-sections) confirms clay, fifth-century BCE, inventory and exhibition-catalogue item 22. It gives 1.61 m total length and 0.12 m diameter, whereas the submitted schematic uses 0.57 m individual length and 0.108 m diameter. A difference between aggregate/joined pieces and individual lengths is possible, but the diameter definition is unresolved; neither infer a bore nor claim identical sizes. The 2006 catalogue pages 26–27 were not directly retrievable in this review. Keep the pipeline location at trench-area scale; the later **plan review must reconcile or explicitly mark both dimensional readings**, including whether 0.108 m refers to another section or different diameter definition, before any metric conduit fabrication.
- **METRO-IV:** the 2021 source confirms the general transverse junction and route direction distinct from the local climbing lanes. [Binder, no. 579B, PDF page 232](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=232) indexes a section near Vyronos and Dionysiou Areopagitou. It does not establish a contiguous fifth-century corridor or gate identity. The [independent Makrygianni road review](MAKRYGIANNI-LOCATE.md) retains a 72.09 m gap between study fragments at Vyronos and the Phaleron proposal; leave the gap and phase caveats. NMA-IV is not METRO-IV.

## Control check, export and neighbouring geometry

Reviewed [museum listing](https://www.religiousgreece.gr/en/attractions/acropolis-museum), which supplies WGS84 37.968461, 23.728522, and [the modern Metro station location](https://en.wikipedia.org/wiki/Acropolis_metro_station), 37.968679, 23.729600. The latter is a modern reference point, not an ancient excavation survey. The coordinate transforms and the independent ECEF local tangent-projection comparison at the Parthenon origin 37.9715 N, 23.7267 E are reproduced in [a read-only script](evidence/east-area-location.mjs). X is east, Z south; metres. The official 2006 museum catalogue full figure sequence is unavailable through this source retrieval, so no figure was falsely said to be digitized. The currently available textual excavation reports and excavator's synthesis support the relative relationships and location limits used in the area records.

| Control | Project local X,Z (m) | Rounded anchor | Rounding difference | Independent tangent difference |
|---|---|---|---:|---:|
| Museum visitor point | 160.093, 337.317 | 160, 337 | 0.330 m | 0.0068 m |
| Metro station point | 254.813, 313.120 | 255, 313 | 0.222 m | 0.0106 m |

This residual is precision of the **modern transform and rounding**, not archaeological precision. All six export as Point, basis area, correct per-record radius, longitude then latitude. Full phase-specific fit residual is unavailable: there are no corresponding early dated trench corners or measured ancient vertical benchmark.

| Locality | Nearest default road, horizontal distance | Nearest separately registered study road | Default / survey wall | Nearest mapped water |
|---|---|---|---|---|
| Museum | south_kollytos_street 42.42 m | phaleron_road 79.90 m | 221.53 / 192.31 m | Ilissos 298.29 m |
| Metro | south_kollytos_street 67.74 m | iosif_ton_rogon 4.56 m | 186.69 / 176.13 m | Ilissos 276.83 m |

The modelled Dionysos sanctuary centres are 184.02 and 212.30 m from the localities respectively. These comparisons use actual current centerlines, wall rings and research roads from the scene declarations, not a match to ancient road edges. There are no dedicated named survey road geometries corresponding to the six east IDs, so **a generic house or neighbouring road does not represent the excavated feature**. Closest road points cannot resolve the two ascents or place a real buried supply conduit. Preserve the distinct broad anchors, phase holds and unknown street level. No geometry or traversal pass is implied; the next stage must obtain an early-phase georeferenced plan and validate grades, door access and continuity as required.

## Reproduction and scope

On the shared checkout (HEAD 63e5d223b9a88793bef6533e6e7d8aeba3b118cd plus local changes) the [survey](../../data/survey/east.json) SHA-256 is ea422ab68cc149800454d4eb2564f934e13ed97b52f4a21f48d70648da9f5c29 and [archaeology register](../../data/archaeology/east.json) SHA-256 is 2de44e792d3715d0d25bdd5720d0619ea2d8a260b0e95bc0d81b617d28f94ac1. Geometry sources and current export fingerprints are emitted by the independent probe. At inspection history export f1c1e891226e, GIS 59a13d89a837, master plan 1f6f32320b78 and study road mesh source bae1b804da8d. The chart is original, based solely on project data. It is not a game capture or archaeological plate.

```sh
node docs/coordination/evidence/east-area-location.mjs
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs test/survey-fortifications.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```

26/26 focused tests passed during independent review. Only the six locate records have been judged. No other critic, source registry or scene was changed. A missing exact plan is acceptable solely for the explicit area-location criterion; city and plan gates remain open.
