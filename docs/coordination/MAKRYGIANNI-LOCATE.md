# Makrygianni · three location reviews

**18 December 2026 UTC · road-critic, reviewing roads-survey’s work**

![Comparison of the proposed Phaleron corridor, the two study fragments and the route labelled Itonian](visuals/makrygianni-locations.png)

The evidence supports three local corridors. A direct link from Vyronos to the station, the form and name of the southern gate and the extent of the earlier street remain uncertain. The location verdicts in the shared journal cover only the scopes below. Construction, route continuity and on-foot inspection remain separate.

| Task | Submission revision | Supported location |
| --- | --- | --- |
| `roads-f011/locate` | `ae3348db2ccf08eacf29a0a383c81043edc90f09ca00990af447fcbbc4b8c3d8` | Possible early approach to Phalirou, 65 m search radius |
| `roads-f013/locate` | `7cbe0c07f4bd1dca8c531c0a3d9228c1df5285ab2304524057467deb3cbf8d74` | Vyronos corridor south of Lysikrates, 45 m search radius |
| `roads-f015/locate` | `d3d3e2cb505e5b2513078cbe095cf9b5171e3fe49d99d334132ae6b58b8461da` | Southeast diagonal across the Weiler area, 35 m search radius |

## Reading the road evidence

**Phaleron.** [Ficuciello §2.9, fig. 10 and notes 504–512](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=83) distinguishes later wheel-marked surfaces from an inferred earlier axis. [Costaki and Theocharaki, pp. 59–60](https://doi.org/10.1017/9781108614054.005) support a route along Phalerou leading to a gate. [Theocharaki 2011, p. 88](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=21) leaves the gate’s identification open. Use the prior uncertainty in [the register](../../data/archaeology/roads.json) alongside the narrower [survey decision](../../data/survey/roads.json). The [study](../../src/city/survey-fortifications.js) still marks the entire coastward trace as a low-confidence hypothesis. Its build remains blocked. Do not infer a fifth-century 6–7 m width, a paved junction or a continuous road to the coast.

At 263.54 m, the local proposal extends from (244, 286) to (185, 541). Its end is 0.66 m from the [gazetteer position](https://topostext.org/place/380237FHal), evidently a dependent tie. The [wall plan](../FORTIFICATION_SURVEY.md) gives 10.99 m error here with the locality withheld. [Iosif ton Rogon](https://topostext.org/place/380237FIto) lies 254.69 m away. The study trace through its gate differs by up to 6.44 m, allowing either direction of comparison. The [default road labelled Itonian](../../src/city/athens_master_plan.js) stays at least 83.19 m from the registered trace. Keep those approaches distinct.

**Vyronos.** [Ficuciello §2.10, pp. 85–86, fig. 11](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=86) places a north–south street at Dionysiou Areopagitou and Vyronos. The 2.95 m and 3.50 m widths describe different sections. Date the western conduit separately. The link to the south competes with another proposed extension in §2.9. The 163.45 m study fragment heads 184.21° from a point 10.39 m from the [Lysikrates reference](https://topostext.org/place/380237ALys), a later monument. Its southern endpoint is **72.09 m** from the start of the proposed Phaleron route. This gap measures a difference in model coverage. It does not establish a physical break in 406 BCE.

**Weiler.** [Ficuciello §2.12, pp. 87–88](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=88) and [fig. 8](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=70) distinguish the eastern sanctuary edge from the southeast continuation. The 138.06 m study fragment represents the latter and bears 132.92°. Its start is 49.05 m from the model’s Dionysos sanctuary centre. Its end coincides with the Phaleron proposal at (244, 286), consistent with the relative arrangement in [fig. 10](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=84). Only the Weiler section supports the 5.5 m Classical width. Keep the later 3.5 m restriction and the disputed function of the rectangular poros foundation separate.

## Independent registration

Use [the project frame](../../src/geo/enu.js) at 37.9715° N, 23.7267° E, metres east, up and south. These are horizontal comparisons. [The modern radar surface](../TERRAIN_EVIDENCE.md) supplies no ancient elevations or LiDAR control. I fitted a positive-scale planar similarity to [Ficuciello fig. 64](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=216), which combines several periods. The Roman Odeion serves solely as a modern positional control.

| Gazetteer point | WGS84 lat, lon | Owner u, v | Fresh page x, y | Owner fit error | Fresh fit error |
| --- | --- | --- | --- | --- | --- |
| [Herodes](https://topostext.org/place/380237BOde) | 37.9708, 23.7245 | 241, 455 | 421, 1074 | 5.84 m | 5.46 m |
| [Dionysos](https://topostext.org/place/380237BDio) | 37.9703, 23.7278 | 780, 536 | 481, 652 | 5.69 m | 5.28 m |
| [Erechtheiou](https://topostext.org/place/380237FSou) | 37.96725, 23.7253 | 376, 1206 | 998, 969 | 4.07 m | 3.84 m |
| [Nymphe, withheld](https://topostext.org/place/380237SNy2) | 37.9701, 23.7244 | Unreported | 542, 1073 | About 11 m reported | 14.20 m |

The owner’s three pixel pairs reproduce 0.52430 m/px, 1.263° clockwise and 5.26 m RMS. I read the full upright sheet at 1440 px high from the top left. Turn it clockwise using u = 1440 − y and v = x. Subtract (541.6667, 633.3333), multiply by 0.67727698 + 0.01464953i and add (−73.2220, 227.5417) for east and south metres. The new fit gives 0.67744 m/px, 1.239° clockwise and 4.91 m RMS. Five pixels move a point by 3.39 m. The withheld difference is consistent with reading different points within the precinct. The original held-out pixel pair is absent, so the advertised 11 m cannot be reproduced exactly. Use the new explicit reading and retain the search radii. Neither fit is an excavation survey.

As a check against a misplaced diagonal, the approximate page readings (565, 574), (641, 510) and (696, 440) fall within 7.80 m of the study route 15. Readings (552, 375), (600, 381) and (628, 397) fall within 13.07 m of 13. Readings (708, 440), (826, 457) and (953, 478) fall within 14.92 m of 11. Use the excavation figures for the local relationships as the large diagram alone cannot establish phases.

## Verification

On shared HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`, SHA-256 prefixes for survey, register, master plan, study roads, projection and wall fit were `41f9ab1f94f3`, `8e52659eb083`, `1f6f32320b78`, `bae1b804da8d`, `38cc79985168`, `55e572b242d6`. I used the [segment sampling method](ROAD-LOCATE.md#reproduction-and-limits) at 0.10 m or finer, including both endpoints. Compare `phaleron_road` through point five, `roads-f013` and `roads-f015` in `surveyRoads` against the research lines and `itonian_road` in `ANCIENT_ROADS`. The two fragments match their source vertices exactly. None of the three local lines comes within 106 m of a mapped `ANCIENT_STREAMS` axis. All 41 affected tests passed. Check the live board for current decisions and later changes.

```sh
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
