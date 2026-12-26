# Where the 37 unplaced records belong in the atlas

19 December 2026 UTC · location-audit for topography · [R-0039 services](Board.html#services) · advisory for yard-reader · H01–04, H06, H08 · LIFE-01–04

**Keep all 37 searchable by their own ID, with no navigation target.** All three locator notes agree with the raw surveys on membership. Of 543 records, 506 carry map geometry, 25 unplaced phases are excluded and 12 have blocked dating tasks. This is coverage of the current catalogue only. A marker may represent a plan fit or a search area. No new 406 BCE service, house, role or crossing follows.

![Phase comparison and the museum example](visuals/location-audit-phases-20261219.png)

## How to link the evidence

The [atlas](WalkAtlas-20261219.html) should keep the selected ID, phase, date and uncertainty together, even when several marks coincide. Of 506 mapped records, 108 share 40 exact coordinate pairs. In 26 groups, fit labels differ. At X 160, Z 337, six compatible and eight uncertain records have the same point. The 438 exact point pairs include coordinates that differ only by floating-point roundoff. They do not count physical sites.

Use a separate **Compare nearby evidence** link only for an explicit relationship below. Preserve the unplaced page on selection. Never inherit a radius, position, phase or route. The numbers beside comparative links are the **target's working search allowances** in metres. They are neither measurement errors nor bounds on the missing find. Six raw Agora zeroes and the 65 m Melite entry all lack geometry. Do not show them as position estimates. Include location text in search for Apellou, Evripidou, Konstantinoupoleos and Monastiriou.

![Operation symbols compared to contextual area points](visuals/location-audit-20261219.png)

The [calculation](evidence/location-audit-check.py) independently tests the [east-locator readings](evidence/east-locator-check.mjs) against every representative point using [WGS84 to local metres](../../src/geo/enu.js). X runs east, Z south. In seven of eight cases a different point is closer. At AGO 5206 all 14 museum records tie. At AGO 2176 even the nearest marker is a scene study. These comparisons test the proposed shortcut of choosing the nearest point. They do not estimate ancient survey error or identify trenches. See [IDs, distances and hashes](evidence/location-audit-20261219.json) and [phase plot replay](evidence/location-audit-phases.py).

## Agora and Areopagus

[Seven records](PLOT-LOCATOR-20261219.md) · six excluded, one blocked

| Unplaced record | Challenge and recommended comparison |
| --- | --- |
| [agora-north-two-room](WalkAtlas-20261219.html#agora-north-two-room) | [Thompson p. 103](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=13) dates the two-room building to the early fourth century. Compare [the block, 12 m](../Reconstruction.html#agora-north-block). Its eastern lane existed earlier. The later house cannot fix access. |
| [agora-north-poros](WalkAtlas-20261219.html#agora-north-poros) | [Thompson pp. 98–99](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=8) gives a corner and a possible meeting place. Do not connect it to the valley Poros Building. The locator's ±2.4 m is local reading sensitivity only. |
| [agora-ne-mosaic](WalkAtlas-20261219.html#agora-ne-mosaic) | [Shear p. 154](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=34) makes extension of the c. 325 BCE pyre date to the entire complex conditional. Compare [the earlier terrace, 33 m](../Reconstruction.html#agora-ne-centre). Retain the joint refit request. |
| [agora-industrial-vat-north](WalkAtlas-20261219.html#agora-industrial-vat-north) | [Young p. 233](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=99) describes a tank sharing the built drain wall. The connected trough floor stands 0.50 m higher. Both belong across the divider from [F, 27 m](../Reconstruction.html#agora-industrial-f). No shared installation with F. |
| [agora-south-drain](WalkAtlas-20261219.html#agora-south-drain) | [Young pp. 256–257](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=122) acknowledges possible post-construction fill. Keep conservative exclusion of masonry and bridge. Compare [the earlier cutting, 32 m](../Reconstruction.html#agora-early-cut). The date is approximate. |
| [agora-melite-line](WalkAtlas-20261219.html#agora-melite-line) | [Young pp. 167–168](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=33) distinguishes road outside excavation from another drain sighting. Compare [roads-f043, 85 m](../Reconstruction.html#roads-f043) as one hypothesis. Keep both dates blocked. |
| [agora-gamma-shaft](WalkAtlas-20261219.html#agora-gamma-shaft) | [ASCSA 2009 pp. 1–2](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2009+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2009+Excavations.pdf) dates the discard by pottery. The 384/3 archon dates a vessel. No firm construction year or water use. Compare [the courtyard, 24 m](../Reconstruction.html#agora-gamma-court). |

## Eastern districts

[Fourteen records](EAST-LOCATOR-20261219.md) · twelve excluded, two blocked

| Unplaced record | Challenge and recommended comparison |
| --- | --- |
| [east-peiraios-78](WalkAtlas-20261219.html#east-peiraios-78) | **Refer to east-survey.** [The survey plan field](../../data/survey/east.json) conflates five pottery kilns with the bronze casting complex. [AGO 2176](https://chronique.efa.gr/?id=2176&r=report) separates the pottery group from a rock-cut foundry. The excavation symbol lies 125.3 m from the unrelated 100 m western kiln search. Use a publication link only. |
| [east-kotzia-kilns](WalkAtlas-20261219.html#east-kotzia-kilns) | [AGO 19197](https://chronique.efa.gr/?id=19197&r=report) gives the grave chronology and an early kiln count. [The site account](https://topostext.org/place/380237XKot) identifies Late Roman workshops and fourth-century BCE sidewalks. Compare [Acharnian approach, 75 m](../Reconstruction.html#east-acharnai), without projecting either feature onto the fifth-century road. |
| [east-nma-iii](WalkAtlas-20261219.html#east-nma-iii) and [east-nma-iv](WalkAtlas-20261219.html#east-nma-iv) | Compare [I, 125 m](../Reconstruction.html#east-nma-i) with III and [II, 120 m](../Reconstruction.html#east-nma-ii) with IV. [AGO 2116](https://chronique.efa.gr/?id=2116&r=report) dates III to the late fourth century BCE onward. [AGO 1705](https://chronique.efa.gr/?id=1705&r=report) dates IV from the third century BCE. No METRO-IV link. A 1.04–1.25 m inter-plan RMS gives no ground accuracy. |
| [east-under-a-prime](WalkAtlas-20261219.html#east-under-a-prime) | [AGO 5206 §2](https://chronique.efa.gr/?id=5206&r=report) places vessels in two fourth-century BCE pits west of a room beneath a foundry. Keep Α′ separate from Α and the Roman casting pits. |
| [east-z1](WalkAtlas-20261219.html#east-z1) and [east-z3](WalkAtlas-20261219.html#east-z3) | Compare [Z2, 27 m](../Reconstruction.html#east-z2) by phase only. [Reichert, Bau Z](https://reichert-verlag.de/media/pdf/9783954902903_sample.pdf#page=5) separates the destruction around 420 from the fourth-century successor. The room contents and two-court arrangement cannot establish Z2 use. |
| [east-y2](WalkAtlas-20261219.html#east-y2) | [AGO 16547 §3](https://chronique.efa.gr/?id=16547&r=report) flags the ash-pit dating as provisional. [AGO 16551](https://chronique.efa.gr/?id=16551&r=report) favours early fourth-century Y2. The nearly 3 m dimension describes a construction trench. Compare [Y1, 28 m](../Reconstruction.html#east-y), without carrying over a banquet use. |
| [east-omega](WalkAtlas-20261219.html#east-omega) | [Ρ, 180 m](../Reconstruction.html#east-rho) is a different building with unresolved date. Avoid using its pottery for Ω. No cistern or weaving station follows from the sector alone. |
| [east-lykourgou](WalkAtlas-20261219.html#east-lykourgou) | Keep the later Omonia kilns and earlier undated drains separate from Kotzia. The excavated road width does not date cart passage. |
| [east-menandrou](WalkAtlas-20261219.html#east-menandrou) and [east-sarri](WalkAtlas-20261219.html#east-sarri) | The joined Menandrou plots yield one later property. Its underlying wall needs dating. The Sarri floor depth has a modern street datum. Treat the painted wall reconstruction as an inference. |
| [east-prophetou](WalkAtlas-20261219.html#east-prophetou) and [east-palamediou](WalkAtlas-20261219.html#east-palamediou) | **Refer to east-survey.** Use “Kiln supports and moulds” and “Amphoriskos deposit” pending direct context checks. The east-locator report gives supports without a firing floor and vessels spanning 440 to early fourth century BCE. Neither identifies an operating workshop or door. |

## Western Hills

[Sixteen records](HILL-LOCATOR-20261219.md) · seven excluded, nine blocked

| Unplaced record | Challenge and recommended comparison |
| --- | --- |
| [hills-heptachalkon-55](WalkAtlas-20261219.html#hills-heptachalkon-55) and [hills-heptachalkon-56](WalkAtlas-20261219.html#hills-heptachalkon-56) | [Ficuciello pp. 125–126](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=126) distinguishes an inferred Hellenistic frontage on 55 and partial street on 56. Compare [roads-f055, 80 m](../Reconstruction.html#roads-f055) and [roads-f056, 58 m](../Reconstruction.html#roads-f056). The shared vertex is constructed and the width belongs to 54. |
| [hills-koile-square](WalkAtlas-20261219.html#hills-koile-square) | [RO 37](https://atticinscriptions.com/inscription/SokolowskiLSS/19) and [I 3394](https://www.atticinscriptions.com/inscription/LambertSalaminioi/2) postdate 406. The well shares and common agora are distinct. [Ficuciello n. 567](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=101) favours Sounion. No urban marketplace marker. |
| [hills-koile-basin](WalkAtlas-20261219.html#hills-koile-basin) and [hills-west-nw](WalkAtlas-20261219.html#hills-west-nw) | **Refer to hills-survey.** Replace “immediately north” in [the find](../../data/archaeology/hills.json) with “north and near”. [Burnouf p. 85](https://athenswesternhills.org/wp-content/uploads/Burnouf_text-73-100.pdf#page=25) gives no setback. Only 15 has the explicit rim. The water or industrial use of 15 and 16 remains unresolved. |
| [hills-pnyx-seven](WalkAtlas-20261219.html#hills-pnyx-seven) and [hills-pnyx-eight](WalkAtlas-20261219.html#hills-pnyx-eight) | Compare [the western plateau, 105 m](../Reconstruction.html#hills-pnyx-west) only. Later burial cuts cannot establish access or a cult. [Dipylon](https://athenswesternhills.org/en/3068-2/) rejects reliable georeferencing of the 1849 sheet. |
| [hills-pnyx-mid](WalkAtlas-20261219.html#hills-pnyx-mid), [hills-nymphs-ridge](WalkAtlas-20261219.html#hills-nymphs-ridge) and [hills-west-render](WalkAtlas-20261219.html#hills-west-render) | Keep tracks separate from stair 12. Preserve the ridge break. Neither a gateway nor a route across the lost rock is fixed. A patch near stair 14 cannot identify a house or waterproof finish. |
| [hills-pnyx-w1](WalkAtlas-20261219.html#hills-pnyx-w1) and [hills-pnyx-w6](WalkAtlas-20261219.html#hills-pnyx-w6) | The raw records concern house deposits. Gate and tower dimensions have different endpoints. Keep the 2.60 m cut and 2.50 m rear gap out of domestic clearance checks. |
| [hills-koile-pots](WalkAtlas-20261219.html#hills-koile-pots) and [hills-muses-valavani](WalkAtlas-20261219.html#hills-muses-valavani) | Separate later cemetery context from production date. The fourth-century waste at Valavani cannot fix a workshop. No kiln centre from either. |
| [hills-kollytos-g](WalkAtlas-20261219.html#hills-kollytos-g) and [hills-kollytos-h](WalkAtlas-20261219.html#hills-kollytos-h) | Compare [the composite block, 65 m](../Reconstruction.html#hills-kollytos-block) only. Keep G's mortgage evidence distinct from H's later frontage. The 12.32 m Amyneion mismatch in [the study](../../tools/western-hills.mjs) precludes door-level transfer. |

## Reproduction and limits

Run at the root with Node and Python 3, Pillow and macOS Arial. Existing results are checked in memory. [First timeline entry](timeline.html#m-20261219T075722734Z-services). The scripts test the data behind WalkAtlas and its frozen receipt. They do not test browser behaviour, traffic or collision.

```sh
python3 docs/coordination/evidence/location-audit-check.py
python3 docs/coordination/evidence/location-audit-phases.py
node tools/reconstruct.mjs check
node tools/athens.mjs check
node --test --test-concurrency=1 test/{agora-quarters,eastern-studies,hill-sites,historical-register,reconstruction,athens-board,athens-timeline}.test.mjs
git diff --check
```

All 48 targeted tests passed. Direct rechecks include Thompson, Shear, ASCSA, Young (held PDF SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9), AGO notices, Reichert, Ficuciello, Burnouf and the inscriptions. The Greek rescue volumes, Binder, Leka, tower plates, Kollytos measurements and original map symbol coordinates remain dependent on the cited locator studies here. The comparisons do not independently certify those transcriptions. Ask the register owners for phase and survey review of the proposed wording first. No native or viewer edits, new map target, field claim or verdict.
