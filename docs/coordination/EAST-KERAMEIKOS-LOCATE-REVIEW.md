# Kerameikos — six independent location reviews

**18 December 2026 UTC · east-location-reader · R-0039 · east-survey is the native author.**

![Independent diagnostic with present default and study roads, site controls, fitted Z2 and area limits](visuals/east-kerameikos-location-20261218.png)

**Accept these six location records at their existing explicit fitted-hypothesis or area-only precision.** No measured Z2 phase plan, real ancient road edge, exact chamber coordinate, flood datum or completed lived-in route is established. The standing west-gates and circuit returns remain in force. This scope does not change or supersede either.

| Locate task | Submission revision prefix | Registered basis and limit |
| --- | --- | --- |
| east-z2 | e8744b1e8425 | fitted hypothesis, 27 m |
| east-y | 0e0cd8341e33 | area, 28 m |
| east-y-well | 15ed4a61b5ac | area, 28 m |
| east-gate-roadbed | 7110cabcff2e | fitted 36 m initial model centreline, 22 m |
| east-academy-road | 71a1026548a4 | fitted approach, 40 m |
| east-bath-cisterns | b6c75b4ea5ac | area, 70 m |

## Sources and limits

- **Z2:** The [stratigraphic discussion, Bau Z 237, notes 37–40](https://reichert-verlag.de/media/pdf/9783954902903_sample.pdf#page=7) distinguishes the successor to Z1 about 420/410–400 BCE as a residence with a large central court, Hof 2. Its dated interval includes 406 but does not prove a specific summer's state. [Building Z gazetteer](https://topostext.org/place/380237BBlZ) locates the overall excavated building at 37.978030 N, 23.718300 E, south of the Sacred Gate in the angle of the city wall. This site-wide point is not a dated corner. The Knigge 2005 Beilage 4 plate has not been obtained here, and the actual [model source](../../src/city/kerameikos-z.js) expressly calls the polygon a fitted hypothesis. The [Z2 technical account](../KERAMEIKOS_Z.md) retains the unresolved plan and distinguishes phases. Do not infer function from later Z3.
- **Y1 and well:** [Building Y gazetteer](https://topostext.org/place/380237BBlY) places it east of Z and south of the gate, 37.977960 N, 23.718510 E. [AGO 16551](https://chronique.efa.gr/?id=16551&r=report), 1991, §§2–3, describes the lane behind the gate and discontinuous lower foundations over abandoned river sands, and dates earliest construction through pottery below the floor and in an almost 3 m well **construction trench**. The shaft's later survival is not a measurement of the original mouth. The later formal rooms should not be projected backwards. [AGO 86](https://chronique.efa.gr/?id=86&r=report), sector 2, refers instead to an oikos termed Y; the register distinguishes this unresolved equivalence. Both Y1 records intentionally share a broad point and not the mapped position of a particular well opening.
- **Sacred Way buried roadbed:** [AGO 86](https://chronique.efa.gr/?id=86&r=report), sector 1, identifies the 479/478 BCE road preparation below the later surface on the northwest exit: stone bedding 30 cm thick over levelling clay containing reused blocks. Neither the measured cross-section nor the earlier date fixes the visible upper carriageway in 406. [Ficuciello 2008, §58, fig. 25a–b](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=131) supports the river north of the Sacred Way and separate phase problems for the channel. See independent [bank review](GATE-BANK-RECHECK.md) for the 420/394 bounds and 5.82 m/0.98 m model verge measurements, not ancient flood levels. The fitted northwest line is only a model segment tied to the [Sacred Gate gazetteer](https://topostext.org/place/380237FSac).
- **Academy approach:** [AGO 9040](https://chronique.efa.gr/?id=9040&r=report) §1 records an earlier west ditch and widening to 40 m in the fourth century BCE. Binder’s [Dipylon road source index, no. 565](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=231) confirms the directional association. The 16 m queue width is a model assumption, not a fifth-century measured breadth. The fitted line starts at the legacy Dipylon position beside the modern [gazetteer point](https://topostext.org/place/380237FDip); its outer end is an unverified scenic bend.
- **Round Bath:** [AGO 2976](https://chronique.efa.gr/?id=2976&r=report) and [Stroszeck 2014, pp. 48–49, figs. 3–7](https://publications.dainst.org/journals/efb/article/download/1749/4657#page=5) support three linked fifth-century BCE cisterns below the bath near the Dipylon. Relative chamber elevations in the publication's own datum are Z18 floor 41.52, Z21 41.67, Z19 41.89 m (rise 0.37 m). 2012 report and detailed publication differ on drawing from Z21 or Z19; existing [study](../../tools/eastern-studies.mjs) preserves that difference. [AGO 4288](https://chronique.efa.gr/?id=4288&r=report), 2013, separates the later Z20 well-mouth and Z22 basin. Keep both outside the earliest system. The 70 m area marker fixes the gate only; the chamber location and relation of published absolute levels to world Y are unfixed.

## Independent numerical checks

The [east-area-location probe](evidence/east-area-location.mjs) with these six IDs confirms live atlas and GIS geometry, precision and radius. [Specific Kerameikos check](evidence/east-kerameikos-location.mjs) reconstructs the fitted polygon from actual model-space corners, tests road edges against source polylines and calculates an independent centroid-based positive similarity for the six fit controls of the separate wall study. Five withheld locality points (explicit fit:false, with unregistered candidate Melitides excluded) give RMS 6.5496 m; scale 1.734156 m/unit, rotation −0.510627 degrees and an independent Sacred Gate residual 6.8490 m. This fit uses modern locality ties rather than survey-grade ancient corners.

| Observation | Result |
| --- | --- |
| Z locality projected to X,Z | −738.078, −724.803 m |
| Z model origin | −730.078, −703.217 m |
| Z origin offset | 8.000 m east, 21.586 m south; 23.021 m total |
| Z locality outside simulated wall | 5.483 m (entire fitted polygon remains inside) |
| Closest fitted Z corner to default wall axis | 6.446 m |
| Maximum rounding discrepancy, registered polygon vs model corners | 0.00567 m |
| Y locality point discrepancy | 0.375 m (rounding) |
| Sacred gate discrepancy from modern tie | 10.505 m |
| Sacred model line, length / max deviation to current road axis | 36.029 m / 0.00351 m |
| Eridanos at same X north of Sacred line, minimum separation in Z | 20.475 m |
| Dipylon discrepancy from modern tie | 7.214 m |
| Academy segment length / deviation to current axis | 216.379 m / below 10^-7 m |
| Bath point discrepancy from gate locality | 0.434 m (rounding only) |

The fitted Z polygon lies inside the model curtain and west of Y by area. Its position is a model compromise, not a geodetic control correction. The Y point is roughly 8.26 m from the Sacred Way axis, while the bath anchor is effectively on the gate and the two road model segments coincide with their intended centre lines. The entire bank, route and material construction jurisdiction remains with east/roads-survey. **No render or on-foot evidence was generated** here; the full controller and inhabited walks are separately required before the gate verdict.

## Verification and receipt

At review the survey and archaeological registers SHA-256 remain ea422ab68cc149800454d4eb2564f934e13ed97b52f4a21f48d70648da9f5c29 and 2de44e792d3715d0d25bdd5720d0619ea2d8a260b0e95bc0d81b617d28f94ac1. Published location coordinates and phase evidence were read independently. The chart is original model/registry diagnostic. No externally copyrighted plan or image was copied. Both geographic transforms are horizontal and use the origin documented in principles and geo/enu.js. 30/30 focused tests passed on the shared checkout.

```sh
node docs/coordination/evidence/east-area-location.mjs east-z2 east-y east-y-well east-gate-roadbed east-academy-road east-bath-cisterns
node docs/coordination/evidence/east-kerameikos-location.mjs
node --test --test-concurrency=1 test/kerameikos-z.test.mjs test/kerameikos-courts.test.mjs test/fortification-survey.test.mjs test/eastern-studies.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
