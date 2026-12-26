# Five road-location checks: the western gates and northwest Agora

**18 December 2026 UTC · roads-hills-reader · independent survey critic · R-0039**

![Plan diagnostic comparing registered lines, study and default routes](visuals/north-road-location-reader-20261218.png)

**Pass the scoped locations of F049 and F065. Return F058, F062 and F064 to roads-survey.** F049 and F065 are bounded research hypotheses with explicit uncertainty, not accepted built streets. The other three research lines contradict their own phase-specific adjacency requirements; the current study has useful local corrections that should not be confused with archaeological proof.

[Register](../../data/archaeology/roads.json) · [submitted lines](../../data/survey/roads.json) · [independent diagnostic](evidence/north-road-location-reader.mjs) · [plot generator](evidence/north-road-location-plot.py) · [board](Board.html)

## Independent planar reference

The project uses WGS84 37.9715° N, 23.7267° E, ordinate X east and Z south in metres, Y up. The [terrain evidence](../TERRAIN_EVIDENCE.md) provides no common ancient vertical datum. The [wall plan](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17) is compared with six gazetteer ties and five withheld ties. I solved an orientation-preserving least squares similarity separately from the production implementation. Scale 1.734156 m/pixel, rotation −0.510627°, fit RMS 9.099 m, withheld RMS 6.550 m. The two [Agora plan registrations](../ROAD_EVIDENCE.md#local-registration-experiment-for-the-agora) reproduce:

| Plan | Scale m/px | Printed bar | Rotation | Fit RMS | Withheld RMS |
|---|---:|---:|---:|---:|---:|
| Shear 1984 fig. 2 | 0.473095 | 0.473934 | −0.043252° | 2.103 m | 5.528 m |
| Gadbery 1992 fig. 1 | 0.475873 | 0.483092 | +0.042252° | 1.599 m | 5.146 m |

Neither supplies excavated road centre lines. I read [Ficuciello, 2008](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf) sections listed below, inspected fig. 65 and the western Agora figure 39, and inspected [Shear fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3). Some PDF figure requests (including fig. 66) failed to render. I did not reread the two pixels for that fit; I repeated the transform from the submitted readings and checked the original gazetteer locations and text. No unpublished survey control, LiDAR or independent road-edge residual is claimed.

## F049 Piraeus Street — pass bounded location hypothesis

[Ficuciello §2.33, pp. 119–120](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=120) places the corridor between the southwest Agora junction and the western gate. The earlier crossing of the Great Drain remains uncertain, rather than backdating Young's later bridge. The previous [independent industrial junction review](PIRAEUS-LOCATE-REVIEW.md) preserves that limitation and the disjoint road wear at the drain.

The submitted pixels (157,724), (557,867) in fig. 66 and [Th108](https://topostext.org/place/380237FPir), [Artemis Aristoboule](https://topostext.org/place/380237SAAb) give 0.624256 m/px and +0.657160°; two anchors necessarily have zero residual, **not** independent accuracy. The route comes within 0.330 m and 0.315 m of the two respective locality points, and within 2.002 m of the corresponding study segments. It reaches the common junction at (−445,−315). It differs from the default western route by up to 122.102 m, outside the 42 m research radius; this distinction is already explicit in the submitted location note. The default gate is south of the research gate. Keep the research path and the default path separate while circuit owners reconcile the gate. Do not use this location pass to approve either gate or the disputed bridge.

## F058 Sacred Way — return bank order

[Ficuciello §§2.36.2–4, pp. 128–133](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=129) separates the early bank route, river alterations and later road crossings. The history does not support shortcutting directly through the water. The [Sacred Gate](https://topostext.org/place/380237FSac) and [Tritopatreion](https://topostext.org/place/380237STri) projected locality points lie 0.001 m and 0.112 m from the submitted line because they were used as ties; a shrine locality is not a surveyed street centre. These controls alone cannot place the connecting segments.

The [existing Eridanos model](../../src/city/athens_master_plan.js) is not an ancient palaeochannel survey. Nonetheless, at X −580.025 the submitted road has Z −638.919, **14.898 m north of the modeled channel at that easting**. Sampling each segment at ≤0.1 m yields 1,694 of 6,184 samples north in the overlapping easting range. The research line also crosses the channel farther west and runs at most 31.474 m from the study. In contrast, both the current study and default road remain south in their respective shared easting ranges (minima 15.870 and 9.381 m in signed southings). These are easting-matched southings, not perpendicular clearances. The [previous bank review](GATE-BANK-RECHECK.md) preserves actual margin and live-walk limitations.

Retest with the dated south-bank corridor, separate modern rail-work gaps and river alterations, and locational search at the shrine distinct from the carriageway. Use the current bank-consistent study as a model comparator, not a historical shortcut. Recheck both approaches and the outside branch, mark unlocated reaches and distinguish phase evidence from the live route.

## F062 Panathenaic Way — return monument conflicts

[Ficuciello §§2.37.4–6, pp. 140–147](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=142) distinguishes the early surface series and subsequent changes to width. Do not impose fourth-century widening or late paving. The restored Agora in [Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) places the Dromos north of the Royal Stoa, diagonally across the public space, then beyond the southeast plaza. The Dipylon tie is 0.349 m from the research trace (dependent anchor); the [Propylaia locality](https://topostext.org/place/380237BPro) is 25.636 m away, not a road endpoint.

The registered centre between (−388,−523) and (−345,−485) **passes through the nominal Royal Stoa footprint**, 76 samples inside over approximately 7.5 m, from (−383.355,−518.895) to (−377.737,−513.930). It also intersects the nominal Mint footprint, 29 samples inside over approximately 2.8 m at (−230.142,−277.338) to (−229.057,−274.759). Its upper endpoint is 82.970 m from the closest current study segment. The research note already marks the upper ascent approximate, but the Agora conflicts are not described there. The [study](../../src/city/survey-fortifications.js) and [default route](../../src/city/athens_master_plan.js) bend around these halls. On the study line the nominal Royal and Mint rectangles are clear by 6.699 m and 7.187 m to the centre line respectively. This does not establish road widths or genuine clearance from porticoes.

Retest the fit at the Royal Stoa, Altar of the Twelve Gods and southeast fields using excavated outlines and the restored plan. Either correct the traced alignment consistently with the adjacent ancient buildings or explicitly restrict the unsupported segments to search areas, retain the upper-ascent uncertainty, separate the support of individual stretches, and test F064 and F065 together.

## F064 West Road — return Royal Stoa frontage

[Ficuciello §2.39, pp. 154–156, fig. 39](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=156) places this north–south route between the western civic buildings and the square. The monument front and fork are more specific than the drainage axis. [Royal Stoa](https://topostext.org/place/380237BRoS) and [Tholos](https://topostext.org/place/380237BTho) are known localities but not road markers.

The submitted line from (−388,−523) to (−380,−494) lies inside the Royal Stoa nominal rectangle at 113 samples, approximately 11.2 m from (−385.449,−513.751) through (−382.472,−502.960). Its northern endpoint is 22.029 m from the current study, above its 17 m uncertainty. The current study avoids that rectangle by 9.097 m from the centre; the F064 line approaches the Zeus nominal rectangle by 7.498 m, and the Tholos locality by 8.677 m. It ties to the start of F047 at 0.160 m, which cannot independently establish the boundary stone.

Retest a frontage outside the Royal Stoa and the junction with F062 using the dated civic plan and independent local ties. Keep the south fork's uncertainty and the existing F047 industrial return. Avoid assuming that the drain gives the road edges.

## F065 Kolonos Hippios route — pass bounded location hypothesis

[Ficuciello §2.40, pp. 156–159](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=157) places the road southwest of Poikile's western corner and along the line of modern Leokoriou. The gate identification and precision remain conditional. The submitted line stays outside the nominal Poikile rectangle, at least 4.883 m from the footprint. Its local segment is within 0.932 m of the [registered Poikile street](../../data/survey/agora.json); the source and model ties may derive from the same reading. The outer line comes within 0.333 m of the dependent Eriai/Hippades locality, and the current survey path lies within 1.415 m. Its first point is 6.415 m from the research F062 line and the actual study makes their junction explicit. Address the F062 return when registering the final junction. The 54 m search radius and uncertain outer trajectory remain; no gate name, ancient road edge, roadway width, building or street-level grade is accepted.

## Reproduce and preserve evidence

Run from repository root:

```sh
node docs/coordination/evidence/north-road-location-reader.mjs >/tmp/north-road-location-reader.json
python3 docs/coordination/evidence/north-road-location-plot.py /tmp/north-road-location-reader.json /tmp/north-road-location-reader.png
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/survey-fortifications.test.mjs test/peiraic-street.test.mjs test/sacred-way.test.mjs test/historical-register.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

All 24 affected tests passed. The diagnostic writes full hashes and measured rows in JSON. Recorded SHA-256 prefixes: survey `41f9ab1f94f3`, excavation `8e52659eb083`, Agora survey `fd55a42cf80f`, study `bae1b804da8d`, master plan `1f6f32320b78`, monuments `65006a8f47a2`, local transform `38cc79985168`, wall fit `55e572b242d6`. Road versus monument rectangles are nominal, oriented using the production bearing conversion, based on registry width and depth. Positive samples concern only model comparison, not ancient surveyed boundaries. All comparisons concern current planar traces, not actual navigation. No Chrome capture or bake was run. Plan, physical construction, pavement phase, thresholds, live grade and on-foot acceptance remain separate.
