# Northern junction and outer Kerameikos avenue

**18 December 2026 UTC · roads-hills-reader · independent survey critic · R-0039**

![Measured Kotzia junction and the Academy corridor, with geographic and ordinary walking versions separate](visuals/kotzia-academy-location-reader-20261218.png)

**Pass F094, F095 and Academy location stages as bounded hypotheses only.** The research traces and study align with their regional locality controls and the phase-specific relative geometry. The present default routes differ substantially, and actual gate, gap, width and full-route occupation remain open.

[Submission](../../data/survey/roads.json) · [register](../../data/archaeology/roads.json) · [probe](evidence/kotzia-academy-location-reader.mjs) · [measured JSON](evidence/kotzia-academy-location-reader-20261218.json) · [board](Board.html)

## Source and control limits

I inspected [Ficuciello §2.67, pp. 197–199, figs. 62–63](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=199) and the DAI [Space & Time and Aussehen der Straße account](https://www.dainst.org/en/research/projects/noslug/1872?cHash=992901c271f877f71e0e6cf22aae60cb&tx_wfdaiprojects_projects%5Bnav%5D=open&tx_wfdaiprojects_projects%5Bsection%5D=space). The drawings mix different periods and modern excavated boundaries; the route names do not establish every gate or bridge phase. The source supports the relative alignments; no direct trench coordinates or independently measured historical road-edge residual are reported. Preserve the [wall comparison](../FORTIFICATION_SURVEY.md) and [terrain datum caveats](../TERRAIN_EVIDENCE.md). The same origin and WGS84-to-scene transform as the [earlier independent five-road review](NORTH-ROAD-LOCATION-READER.md#independent-planar-reference) apply, in metres X east and Z south. Its independent six-point wall plan calibration reproduces scale 1.734156 m/px, rotation −0.510627°, held-out RMS 6.550 m. This does not provide ancient vertical control. These road ties are locality checks and are dependent on marks used by the submitter.

## F094 route toward Acharnai — pass limited location

Ficuciello fig. 62 shows excavation and later fortification/road arrangements near Aiolou and Sophokleous; fig. 63 and the text place a first-half fifth-century road outside the northern city, with a northwest-oriented branch at the cemetery junction. The current late bridge span and outer ring should not fix the 406 route. The research line begins 0.134 m from the [Acharnian locality](https://topostext.org/place/380237FAch), approaches the mixed-phase [Kotzia excavation reference](https://topostext.org/place/380237XKot) (37.981800° N, 23.728500° E, converted to 158.160 east, 1143.258 north) within 3.235 m. The shared road intersection is 5.261 m from that reference and 85.400 m from the gate locality. The registered overall bearing is 334.156°, with the northern branch from the crossing at 325.222°. This agrees in regional direction with the northern branch on the source figure. The study is within 5.904 m of the research line.

The default named Acharnian road, however, turns northeast elsewhere and lies **171.23–274.29 m** from the submitted trace. That discrepancy is already identified in the [road evidence](../ROAD_EVIDENCE.md#reconstruction-and-remaining-work-by-sector). It is far beyond the 42 m location uncertainty and must remain a separate circuit and construction issue. The source locates a gate hypothesis, not a surveyed threshold or road centre. This verdict is for the bounded research trace only.

## F095 older northeast diagonal — pass outer fragment only

Ficuciello describes the earlier late-sixth-century diagonal through the Kotzia road cemetery, crossed by F094. The two study traces meet at (158,−1138); the F095 line passes within 3.784 m of the same dependent excavation locality. The overall axis bears 53.569° northeast. Outward branches from the shared crossing differ by 82.504°, an approximately right-angle relationship, not an exact registered intersection angle. Every sampled vertex and interval of F095 remains outside the study curtain, minimum 32.998 m from it. No separate second gate or southwest extension through the wall is modeled by this location. Preserve the 40 m radius and defer any new opening to dated evidence. The partial route aligns with fig. 63 at the scale of the relationship, not surveyed road edges.

## Outer Academy — pass area corridor only

DAI's excavators identify a major public strip outside Dipylon, approximately 40 m-plus breadth still attested 70 m from the gate, then narrowing at the approach to the passage. The expansion chronology is argued for the later fifth century and remains a proposal rather than an established 406 configuration. The near-gate road and full public apron differ from the worn route. Do not use the later surviving markers to define the early road.

The area trace is 1,825.379 m long from the [Dipylon](https://topostext.org/place/380237FDip) to the [Academy excavation locality](https://topostext.org/place/380237SAca), with the [Demosion Sema locality](https://topostext.org/place/380237GDem) as intermediary. These dependent reference points are 0.434, 0.418 and 0.136 m away respectively. The Demosion Sema gazetteer entry has medium confidence and gives a possible excavation locality, not the exact road centre. The first segment spans 70.491 m at a bearing of 328.339° northwest, and all segments beyond the first gate approach remain outside the study curtain. The geographic study follows within 1.551 m. The current ordinary 16 m Demosion Sema road is a different approximation: the first 70.5 m research segment lies 5.629–21.444 m from it, and the default line stops much earlier, leaving the research endpoint about 1,002.21 m away. This is not a discrepancy explained by a 105 m uncertainty ellipse. The existing area location should not be used to approve the width, expansion date, near-gate margin, far path or width through occupied graves. The study and default road remain separate until the corridor owners reconcile those differences and do the required walks. No assertion that the Academy institution in its later form existed in 406.

## Reproduction

```sh
node docs/coordination/evidence/kotzia-academy-location-reader.mjs >/tmp/kotzia-academy-location-reader.json
python3 docs/coordination/evidence/kotzia-academy-location-plot.py /tmp/kotzia-academy-location-reader.json /tmp/kotzia-academy-location-reader.png
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/survey-fortifications.test.mjs test/survey-corridors.test.mjs test/sacred-way.test.mjs test/historical-register.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

All 23 affected tests passed. The [recorded JSON](evidence/kotzia-academy-location-reader-20261218.json) includes full hashes and sample measurements. All residuals are in the project planar reference, and no actual grade or historical road-edge survey is established. No live Chrome capture was taken. The location verdicts do not approve visual/navigation or physical construction.
